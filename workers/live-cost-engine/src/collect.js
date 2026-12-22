import base, { toPublicPriceResponse, rateLimited } from './worker.js';
import { getPrices, validateRequest } from './engine.js';
import { createFetcher } from './fetcher.js';
import { extractOffers } from './providers/jsonld.js';
import { parseWeightLb } from './units.js';
import { PRODUCTS, SELLERS } from '../config/verified-products.js';
import { MARKETS } from '../config/markets.js';

const STALE_MS = 36 * 3_600_000;
// Only used to satisfy request validation for national (non-local) collection.
const NATIONAL_POSTAL = { US: '10001', GB: 'SW1A 1AA' };
const BULK = /pallet|skid|case of|pack of|bulk|\b\d+\s*bags\b/i;

const marketOf = (product) => product.market || 'US';
const jobsFor = (products) => [...new Map(products.map((p) => {
  const key = `${marketOf(p)}:${p.material}:${p.value}`;
  return [key, { key, market: marketOf(p), material: p.material, field: p.field, value: p.value }];
})).values()];
export const JOBS = jobsFor(PRODUCTS);

// One page, one unambiguous single-unit price, or nothing.
export async function observe(product, fetcher, now) {
  const html = await fetcher.fetchPage(product.url);
  const offers = extractOffers(html, { sellerId: product.sellerId, pageUrl: product.url }).offers
    .filter((o) => !BULK.test(String(o.title || '')));
  if (new Set(offers.map((o) => `${o.price}|${o.availability}`)).size !== 1) throw new Error('missing_or_ambiguous_price');
  // The pack size of each listed SKU was checked by hand; add it when the page name omits it.
  const name = String(offers[0].title || '');
  // Outside the US the page itself must state the pack size.
  const title = parseWeightLb(name) || marketOf(product) !== 'US' ? name : `${name} ${product.value} lb`;
  return { ...offers[0], title, url: product.url, productId: product.id, retrievedAt: now.toISOString() };
}

export async function collectAll(env, deps = {}) {
  const now = deps.now ? deps.now() : new Date();
  const fetcher = createFetcher({ fetchImpl: deps.fetchImpl || ((...a) => fetch(...a)) });
  const markets = deps.markets || MARKETS;
  const products = deps.products || PRODUCTS;
  const sellers = deps.sellers || SELLERS;
  const report = {};
  for (const job of jobsFor(products)) {
    if (markets[job.market]?.enabled !== true) continue;
    const offers = [];
    const failures = {};
    for (const product of products.filter((p) => marketOf(p) === job.market && p.material === job.material && p.value === job.value)) {
      try { offers.push(await observe(product, fetcher, now)); }
      catch (error) { failures[product.sellerId] = error.message; }
    }
    const provider = { name: 'verified-pages', sellers, find: async () => ({ offers, sellers, issues: [] }) };
    const result = await getPrices({ material: job.material, market: job.market, zip: NATIONAL_POSTAL[job.market], scope: 'national', [job.field]: job.value },
      { providers: [provider], mode: 'live', now: () => now, maxAgeHours: 36, markets });
    // A failed run keeps the last good record; it expires through STALE_MS.
    if (result.offers?.length) await env.PRICES.put(`price:${job.key}`, JSON.stringify(toPublicPriceResponse(result)));
    report[job.key] = { status: result.status, offers: result.offers?.length || 0, failures, rejected: result.rejected };
  }
  await env.PRICES.put('verified-state', JSON.stringify({ at: now.toISOString(), report }));
  return report;
}

async function stored(request, env, deps) {
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim());
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600', vary: 'origin' };
  const reply = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { ...headers, ...extra } });
  if (origin) {
    if (!allowed.includes(origin)) return reply({ error: 'origin_not_allowed' }, 403);
    headers['access-control-allow-origin'] = origin;
  }
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const nowMs = deps.nowMs ? deps.nowMs() : Date.now();
  if (rateLimited(ip, nowMs)) return reply({ error: 'rate_limited' }, 429, { 'retry-after': '60' });
  const q = Object.fromEntries(url.searchParams.entries());
  const markets = deps.markets || MARKETS;
  const check = validateRequest(q, markets);
  if (!check.ok) return reply({ status: 'invalid_request', errors: check.errors }, 400);
  const market = q.market || 'US';
  const job = jobsFor(deps.products || PRODUCTS).find((j) => j.market === market && j.material === q.material && (!q[j.field] || q[j.field] === j.value));
  const saved = job && q.scope !== 'local' ? await env.PRICES.get(`price:${job.key}`, 'json') : null;
  const now = deps.now ? deps.now() : new Date();
  if (!saved || now - Date.parse(saved.retrievedAt) > STALE_MS) {
    return reply({ status: 'insufficient_evidence', confidence: 'none', offers: [], message: 'There is not enough verified market data to calculate a reliable price yet.' });
  }
  const { requestedZip, ...data } = saved;
  return reply(data);
}

export default {
  async fetch(request, env = {}, ctx, deps = {}) {
    if (env.PRICES && request.method === 'GET' && new URL(request.url).pathname === '/api/price') return stored(request, env, deps);
    return base.fetch(request, env, ctx, deps);
  },
  async scheduled(event, env = {}, ctx, deps = {}) {
    if (env.PRICES) await collectAll(env, deps);
  },
};
