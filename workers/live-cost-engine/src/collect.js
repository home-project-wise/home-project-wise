import base, { toPublicPriceResponse, rateLimited } from './worker.js';
import { getPrices, validateRequest } from './engine.js';
import { createFetcher } from './fetcher.js';
import { extractOffers } from './providers/jsonld.js';
import { createTavilyProvider, hasLocalPriceOnly } from './providers/tavily.js';
import { parseWeightLb } from './units.js';
import { PRODUCTS, SELLERS, CANDIDATE_PRODUCTS, SOURCE_REGISTRY_VERSION } from '../config/verified-products.js';
import { MARKETS } from '../config/markets.js';

const STALE_MS = 48 * 3_600_000;
const REFRESH_MS = 42 * 3_600_000;
export const MONTHLY_SEARCH_CAP = 250;
const SEARCH_BACKOFF_KEY = 'search-backoff-until';
const SEARCH_BACKOFF_MS = 24 * 60 * 60 * 1000;
export const MARKET_SEARCH_CAPS = { US: 150, GB: 100 };
const NATIONAL_POSTAL = { US: '10001', GB: 'SW1A 1AA' };
const BULK = /pallet|skid|case of|pack of|bulk|\b\d+\s*bags\b/i;

const marketOf = (product) => product.market || 'US';
const jobsFor = (products) => [...new Map(products.map((p) => {
  const key = marketOf(p) + ':' + p.material + ':' + p.value;
  return [key, { key, market: marketOf(p), material: p.material, field: p.field, value: p.value }];
})).values()];
export const JOBS = jobsFor(PRODUCTS);

export function shouldPreserveFreshRecord(current, result, now) {
  const age = current?.retrievedAt ? now.getTime() - Date.parse(current.retrievedAt) : Infinity;
  const fresh = Number.isFinite(age) && age >= 0 && age <= STALE_MS;
  if (!fresh) return false;
  const oldOffers = current.offers?.length || 0;
  const newOffers = result.offers?.length || 0;
  if (current.status === 'range') {
    const oldRangeOffers = Number(current.range?.offerCount ?? oldOffers);
    const newRangeOffers = result.status === 'range'
      ? Number(result.range?.offerCount ?? newOffers)
      : 0;
    const sellerCount = (record) => new Set((record.offers || []).map((offer) => offer.sellerId).filter(Boolean)).size;
    const oldRangeSellers = Number(current.range?.sellerCount ?? sellerCount(current));
    const newRangeSellers = result.status === 'range'
      ? Number(result.range?.sellerCount ?? sellerCount(result))
      : 0;
    // Preserve a fresh range if either its offer count or independent-seller count would fall.
    return result.status !== 'range'
      || newRangeOffers < oldRangeOffers
      || newRangeSellers < oldRangeSellers;
  }
  // A sparse individual refresh must not replace a larger fresh observation set.
  return result.status !== 'range' && oldOffers > newOffers;
}

async function savePriceIfBetter(env, key, result, now) {
  const storageKey = 'price:' + key;
  const current = await env.PRICES.get(storageKey, 'json');
  // A record collected under an older/unverified seller registry is never preserved or served.
  const trustedCurrent = current?.sourceRegistryVersion === SOURCE_REGISTRY_VERSION ? current : null;
  const preserveRange = shouldPreserveFreshRecord(trustedCurrent, result, now);
  if (!result.offers?.length || preserveRange) {
    return { saved: false, preserved: preserveRange, currentRetrievedAt: preserveRange ? current.retrievedAt : null };
  }
  await env.PRICES.put(storageKey, JSON.stringify({ ...toPublicPriceResponse(result), sourceRegistryVersion: SOURCE_REGISTRY_VERSION }));
  return { saved: true, preserved: false, currentRetrievedAt: null };
}

// One search query per scheduled tick. The shared monthly cap includes all current and future markets.
export const DISCOVERY_JOBS = [
  { key: 'US:portland-cement:94', market: 'US', material: 'portland-cement', field: 'pack_lb', value: '94', default: true },
  { key: 'US:concrete-mix:80', market: 'US', material: 'concrete-mix', field: 'pack_lb', value: '80', default: true },
  { key: 'US:concrete-mix:60', market: 'US', material: 'concrete-mix', field: 'pack_lb', value: '60' },
  { key: 'US:drywall-sheet:1/2', market: 'US', material: 'drywall-sheet', field: 'thickness', value: '1/2', default: true },
  { key: 'US:drywall-sheet:5/8', market: 'US', material: 'drywall-sheet', field: 'thickness', value: '5/8' },
  { key: 'US:osb-sheet:7/16', market: 'US', material: 'osb-sheet', field: 'thickness', value: '7/16', default: true },
  { key: 'US:osb-sheet:1/2', market: 'US', material: 'osb-sheet', field: 'thickness', value: '1/2' },
  { key: 'US:lumber-2x4:8', market: 'US', material: 'lumber-2x4', field: 'length_ft', value: '8', default: true },
  { key: 'US:lumber-2x4:10', market: 'US', material: 'lumber-2x4', field: 'length_ft', value: '10' },
  { key: 'GB:general-cement:25', market: 'GB', material: 'general-cement', field: 'pack_kg', value: '25', default: true },
  { key: 'GB:concrete-mix:25', market: 'GB', material: 'concrete-mix', field: 'pack_kg', value: '25', default: true },
  { key: 'GB:drywall-sheet:12.5', market: 'GB', material: 'drywall-sheet', field: 'thickness_mm', value: '12.5', default: true },
  { key: 'GB:osb-sheet:11', market: 'GB', material: 'osb-sheet', field: 'thickness_mm', value: '11', default: true },
  { key: 'GB:lumber-2x4:3', market: 'GB', material: 'lumber-2x4', field: 'length_m', value: '3', default: true },
];

export async function observe(product, fetcher, now) {
  const html = await fetcher.fetchPage(product.url);
  if (hasLocalPriceOnly(html)) throw Object.assign(new Error('price_scope_not_national'), { code: 'price_scope_not_national' });
  const offers = extractOffers(html, { sellerId: product.sellerId, pageUrl: product.url }).offers
    .filter((o) => !BULK.test(String(o.title || '')));
  if (new Set(offers.map((o) => o.price + '|' + o.availability)).size !== 1) throw new Error('missing_or_ambiguous_price');
  const name = String(offers[0].title || '');
  const title = parseWeightLb(name) || marketOf(product) !== 'US' ? name : name + ' ' + product.value + ' lb';
  return { ...offers[0], title, url: product.url, productId: product.id, retrievedAt: now.toISOString() };
}

async function seedSourceReviewCandidates(env, now) {
  if (!env.PRICES || !CANDIDATE_PRODUCTS.length) return;
  const previous = (await env.PRICES.get('source-review-candidates', 'json')) || { candidates: [] };
  const merged = new Map([...(previous.candidates || []), ...CANDIDATE_PRODUCTS].map((candidate) => [candidate.url, candidate]));
  await env.PRICES.put('source-review-candidates', JSON.stringify({
    at: now.toISOString(),
    candidates: [...merged.values()].slice(-100),
  }));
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
    await savePriceIfBetter(env, job.key, result, now);
    report[job.key] = { status: result.status, offers: result.offers?.length || 0, failures, rejected: result.rejected };
  }
  await env.PRICES.put('verified-state', JSON.stringify({ at: now.toISOString(), report }));
  return report;
}

function discoveryMarkets(markets) {
  return {
    ...markets,
    GB: markets.GB ? { ...markets.GB, enabled: true, itemPriceExcludesDelivery: true } : markets.GB,
  };
}

// Search budget is reserved before the network call, so errors and retries cannot exceed the hard cap.
export async function collectNext(env, deps = {}) {
  if (!env.PRICES) return { status: 'store_not_configured' };
  const now = deps.now ? deps.now() : new Date();
  const backoffUntil = Date.parse(await env.PRICES.get(SEARCH_BACKOFF_KEY));
  if (Number.isFinite(backoffUntil) && now.getTime() < backoffUntil) {
    return { status: 'rate_limited', retryAt: new Date(backoffUntil).toISOString() };
  }
  const month = now.toISOString().slice(0, 7);
  const budgetKey = 'search-budget:' + month;
  const budget = (await env.PRICES.get(budgetKey, 'json')) || { used: 0, byMarket: {}, cap: MONTHLY_SEARCH_CAP };
  budget.byMarket = budget.byMarket || {};
  if (Number(budget.used || 0) >= MONTHLY_SEARCH_CAP) return { status: 'monthly_search_cap_reached', used: budget.used, cap: MONTHLY_SEARCH_CAP };

  const state = (await env.PRICES.get('discovery-state', 'json')) || {};
  const due = (candidate) => {
    const previous = state[candidate.key];
    if (!previous) return true;
    const scheduled = Date.parse(previous.nextAt || '');
    if (Number.isFinite(scheduled)) return now.getTime() >= scheduled;
    const last = Date.parse(previous.at || '');
    return !Number.isFinite(last) || now.getTime() - last >= REFRESH_MS;
  };
  const job = DISCOVERY_JOBS.filter((candidate) => due(candidate)
    && Number(budget.byMarket[candidate.market] || 0) < Number(MARKET_SEARCH_CAPS[candidate.market] || 0))
    .sort((a, b) => (Date.parse(state[a.key]?.at || '') || 0) - (Date.parse(state[b.key]?.at || '') || 0))[0];
  if (!job) {
    const anyDue = DISCOVERY_JOBS.some(due);
    return { status: anyDue ? 'market_search_cap_reached' : 'no_due_discovery_jobs', used: budget.used, cap: MONTHLY_SEARCH_CAP, byMarket: budget.byMarket };
  }

  budget.used = Number(budget.used || 0) + 1;
  budget.byMarket[job.market] = Number(budget.byMarket[job.market] || 0) + 1;
  budget.cap = MONTHLY_SEARCH_CAP;
  budget.updatedAt = now.toISOString();
  await env.PRICES.put(budgetKey, JSON.stringify(budget));
  state[job.key] = { at: now.toISOString(), status: 'started' };
  await env.PRICES.put('discovery-state', JSON.stringify(state));

  const markets = discoveryMarkets(deps.markets || MARKETS);
  const fetcher = createFetcher({ fetchImpl: deps.fetchImpl || ((...a) => fetch(...a)) });
  const products = deps.products || PRODUCTS;
  const sellers = deps.sellers || SELLERS;
  const directOffers = [];
  const failures = {};
  for (const product of products.filter((p) => marketOf(p) === job.market && p.material === job.material && p.value === job.value)) {
    try { directOffers.push(await observe(product, fetcher, now)); }
    catch (error) { failures[product.sellerId] = error.code || error.message; }
  }
  const directProvider = {
    name: 'verified-pages', sellers,
    find: async () => ({ offers: directOffers, sellers, issues: [] }),
  };
  // Scheduled collection uses Tavily's free keyless Search mode by default; no paid account key is required.
  const searchProvider = createTavilyProvider({ apiKey: deps.apiKey || null, fetchImpl: deps.fetchImpl, approvedSellers: sellers });
  const result = await getPrices({
    market: job.market, material: job.material, zip: NATIONAL_POSTAL[job.market],
    scope: 'national', [job.field]: job.value,
  }, { providers: [directProvider, searchProvider], mode: 'live', now: () => now, maxAgeHours: 48, markets });

  const candidates = searchProvider.candidates || [];
  if (candidates.length) {
    const candidateKey = 'discovery-candidates:' + job.key;
    const previous = (await env.PRICES.get(candidateKey, 'json')) || { candidates: [] };
    const merged = new Map([...(previous.candidates || []), ...candidates].map((candidate) => [candidate.url, candidate]));
    await env.PRICES.put(candidateKey, JSON.stringify({ at: now.toISOString(), candidates: [...merged.values()].slice(-40) }));
  }
  const rateLimitError = (result.providerErrors || []).find((error) => error.code === 'rate_limited');
  const providerRateLimited = Boolean(rateLimitError);
  if (providerRateLimited) {
    const hintedMs = Number(rateLimitError.retryAfterMs);
    const backoffMs = Number.isFinite(hintedMs) && hintedMs > 0 ? Math.min(SEARCH_BACKOFF_MS, Math.max(60_000, hintedMs)) : SEARCH_BACKOFF_MS;
    const retryAt = new Date(now.getTime() + backoffMs).toISOString();
    await env.PRICES.put(SEARCH_BACKOFF_KEY, retryAt);
  }
  const saved = await savePriceIfBetter(env, job.key, result, now);
  const previousRangeAt = saved.preserved && saved.currentRetrievedAt ? Date.parse(saved.currentRetrievedAt) : NaN;
  const nextAttempt = saved.preserved && Number.isFinite(previousRangeAt)
    ? Math.max(now.getTime() + 6 * 3_600_000, previousRangeAt + REFRESH_MS)
    : now.getTime() + REFRESH_MS;
  state[job.key] = {
    at: now.toISOString(), nextAt: new Date(nextAttempt).toISOString(),
    status: saved.preserved ? 'preserved_previous_range' : providerRateLimited ? 'rate_limited' : result.status, observedStatus: result.status,
    offers: result.offers?.length || 0,
    sellers: new Set((result.offers || []).map((offer) => offer.sellerId)).size,
    candidates: candidates.length,
    rejected: result.rejected || {}, issues: result.issues || {}, providerErrors: result.providerErrors || [], failures,
    budgetUsed: budget.used, budgetCap: MONTHLY_SEARCH_CAP, marketBudgetUsed: budget.byMarket[job.market], marketBudgetCap: MARKET_SEARCH_CAPS[job.market],
  };
  await env.PRICES.put('discovery-state', JSON.stringify(state));
  return state[job.key];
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
  const discoveryJobs = DISCOVERY_JOBS.filter((j) => j.market === market);
  const job = [...jobsFor(deps.products || PRODUCTS), ...discoveryJobs].find((j) =>
    j.market === market && j.material === q.material && (q[j.field] ? q[j.field] === j.value : j.default === true));
  const saved = job && q.scope !== 'local' ? await env.PRICES.get('price:' + job.key, 'json') : null;
  const now = deps.now ? deps.now() : new Date();
  if (!saved || saved.sourceRegistryVersion !== SOURCE_REGISTRY_VERSION || now - Date.parse(saved.retrievedAt) > STALE_MS) {
    return reply({ status: 'insufficient_evidence', confidence: 'none', offers: [], message: 'There is not enough verified market data to calculate a reliable price yet.' });
  }
  const { requestedZip, sourceRegistryVersion, ...data } = saved;
  return reply(data);
}

export default {
  async fetch(request, env = {}, ctx, deps = {}) {
    if (env.PRICES && request.method === 'GET' && new URL(request.url).pathname === '/api/price') return stored(request, env, deps);
    return base.fetch(request, env, ctx, deps);
  },
  async scheduled(event, env = {}, ctx, deps = {}) {
    if (!env.PRICES) return;
    await seedSourceReviewCandidates(env, deps.now ? deps.now() : new Date());
    await collectAll(env, deps);
    const first = await collectNext(env, deps);
    // Do not make a second provider request in the same cron tick after a 429.
    if (first?.status !== 'rate_limited') await collectNext(env, deps);
  },
};
