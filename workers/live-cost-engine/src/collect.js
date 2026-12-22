import base, { toPublicPriceResponse } from './worker.js';
import { getPrices, validateRequest } from './engine.js';
import { createTavilyProvider, parseTavilyResults } from './providers/tavily.js';
import snapshot from '../data/reference/us-materials-snapshot-2026-12-21.json' with { type: 'json' };
import ukSnapshot from '../data/reference/uk-materials-snapshot-2026-12-21.json' with { type: 'json' };
import { MARKETS as DISCOVERY_MARKETS, MONTHLY_SEARCH_CAP } from '../config/discovery-plan.js';

// Verified-price jobs currently supported by the normalised offer engine.
export const US_JOBS = [
  ['portland-cement', 'pack_lb', '94'], ['concrete-mix', 'pack_lb', '80'], ['concrete-mix', 'pack_lb', '60'],
  ['drywall-sheet', 'thickness', '1/2'], ['drywall-sheet', 'thickness', '5/8'],
  ['osb-sheet', 'thickness', '7/16'], ['osb-sheet', 'thickness', '1/2'],
  ['lumber-2x4', 'length_ft', '8'], ['lumber-2x4', 'length_ft', '10'],
].map(([material, field, value]) => ({ material, field, value, market: 'US', zip: '10001', key: 'US:' + material + ':' + value }));

export const GB_JOBS = [
  ['uk-cement-25kg', 'pack_kg', '25'], ['uk-plasterboard-125mm', 'thickness_mm', '12.5'],
  ['uk-osb3-18mm', 'thickness_mm', '18'], ['uk-cls-75x50-24m', 'length_m', '2.4'],
  ['uk-loft-roll-100mm-11m2', 'thickness_mm', '100'],
].map(([material, field, value]) => ({ material, field, value, market: 'GB', zip: 'SW1A 1AA', key: 'GB:' + material + ':' + value }));

export const JOBS = [...US_JOBS, ...GB_JOBS];

// The 63-row snapshot expands discovery beyond the initial five material types.
// These searches store raw evidence for later SKU-aware parsing; they are NOT offers.
const referenceJobs = (records, market, country, currency) => records.map((record, index) => ({
  key: market + ':reference:' + String(index + 1).padStart(3, '0'),
  market, country, currency,
  category: record[0], material: record[1], unit: record[2],
  snapshotLow: record[3], snapshotHigh: record[4], observedAt: record[5],
}));
export const US_REFERENCE_JOBS = referenceJobs(snapshot.records, 'US', 'us', 'USD');
export const GB_REFERENCE_JOBS = referenceJobs(ukSnapshot.records, 'GB', 'uk', 'GBP');
export const REFERENCE_JOBS = [...US_REFERENCE_JOBS, ...GB_REFERENCE_JOBS];
const REFERENCE_BATCH_SIZE = 5;
const REFERENCE_REFRESH_MS = 30 * 86_400_000;
const ERROR_RETRY_MS = 24 * 60 * 60_000;
const REFRESH_MS = 7 * 86_400_000;
export const PARSER_VERSION = 'live-cost-parser-v2';
const STALE_MS = 36 * 60 * 60_000;

const MARKET_CAPS = {
  US: DISCOVERY_MARKETS.US.monthlyBudget,
  GB: DISCOVERY_MARKETS.GB.monthlyBudget,
  CA: DISCOVERY_MARKETS.CA.monthlyBudget,
};

export async function loadSearchBudget(env, now = new Date()) {
  const month = now.toISOString().slice(0, 7);
  const key = 'search-budget:' + month;
  const saved = await env.PRICES.get(key, 'json');
  if (saved) {
    return {
      month, total: Number(saved.total || 0),
      markets: {
        US: Number(saved.markets?.US || 0),
        GB: Number(saved.markets?.GB || 0),
        CA: Number(saved.markets?.CA || 0),
      },
      updatedAt: saved.updatedAt || null,
    };
  }

  // One-time migration: count current-month searches already recorded by the
  // pre-budget Worker state, so deployment does not reset the month's allowance.
  const state = (await env.PRICES.get('state', 'json')) || {};
  const monthStart = Date.parse(month + '-01T00:00:00.000Z');
  const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).getTime();
  const markets = { US: 0, GB: 0, CA: 0 };
  for (const [jobKey, record] of Object.entries(state)) {
    const at = Date.parse(record?.at || '');
    if (!Number.isFinite(at) || at < monthStart || at >= nextMonth || record?.status === 'budget_exhausted') continue;
    const inferredMarket = jobKey.startsWith('GB:') ? 'GB' : jobKey.startsWith('US:') ? 'US' : null;
    const market = record.market || inferredMarket;
    if (market && Object.hasOwn(markets, market) && MARKET_CAPS[market]) markets[market] += 1;
  }
  const migrated = { month, total: Object.values(markets).reduce((sum, count) => sum + count, 0), markets, updatedAt: now.toISOString() };
  await env.PRICES.put(key, JSON.stringify(migrated));
  return migrated;
}

function hasSearchCredit(budget, market) {
  const marketCap = MARKET_CAPS[market] || 0;
  return budget.total < MONTHLY_SEARCH_CAP && (budget.markets[market] || 0) < marketCap;
}

// Cron collection is sequential and each upstream request has a 12-second timeout.
// The in-memory budget object is shared across both collectors in one scheduled event;
// the monthly KV record persists the counter between events.
export async function reserveSearchCredit(env, now, market, budget = null) {
  const current = budget || await loadSearchBudget(env, now);
  if (current.month !== now.toISOString().slice(0, 7) || !hasSearchCredit(current, market)) return false;
  current.total += 1;
  current.markets[market] = (current.markets[market] || 0) + 1;
  current.updatedAt = now.toISOString();
  await env.PRICES.put('search-budget:' + current.month, JSON.stringify(current));
  return true;
}

export async function collectReferenceBatch(env, deps = {}) {
  const now = deps.now ? deps.now() : new Date();
  const state = (await env.PRICES.get('state', 'json')) || {};
  const budget = deps.budget || await loadSearchBudget(env, now);
  const fetchImpl = deps.fetchImpl || fetch;
  const results = [];
  for (const job of REFERENCE_JOBS) {
    if (results.length >= REFERENCE_BATCH_SIZE) break;
    const previous = state[job.key];
    const wait = previous?.status === 'error' ? ERROR_RETRY_MS : REFERENCE_REFRESH_MS;
    if (previous && now - Date.parse(previous.at) < wait) continue;
    if (!hasSearchCredit(budget, job.market)) continue;
    if (!await reserveSearchCredit(env, now, job.market, budget)) continue;
    const marketLabel = job.market === 'US'
      ? 'United States USD'
      : 'United Kingdom GBP including VAT';
    const query = job.material + ' ' + job.unit + ' price buy online ' + marketLabel;
    try {
      const response = await fetchImpl('https://api.tavily.com/search', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + env.TAVILY_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ query, country: job.country, search_depth: 'basic', max_results: 10, include_raw_content: true, max_age_hours: 0 }),
        signal: AbortSignal.timeout(12_000),
      });
      if (response.status !== 200) throw new Error(response.status === 429 ? 'rate_limited' : 'search_failed');
      const body = await response.json();
      const pages = (body.results || []).map((r) => ({
        url: r.url, title: r.title, score: r.score,
        raw: String(r.raw_content || r.content || '').slice(0, 20000),
      })).filter((r) => r.url && r.raw);
      if (pages.length) await env.PRICES.put('raw:' + job.key, JSON.stringify(pages));
      else if (env.PRICES.delete) await env.PRICES.delete('raw:' + job.key);
      state[job.key] = {
        at: now.toISOString(), market: job.market, currency: job.currency,
        status: pages.length ? 'reference_pages_collected' : 'no_pages', pages: pages.length, offers: 0,
      };
      results.push({ key: job.key, market: job.market, pages: pages.length, status: state[job.key].status });
    } catch (error) {
      state[job.key] = { at: now.toISOString(), market: job.market, currency: job.currency, status: 'error', pages: 0, offers: 0, error: error?.message || 'search_failed' };
      results.push({ key: job.key, market: job.market, pages: 0, status: 'error' });
    }
    await env.PRICES.put('state', JSON.stringify(state));
  }
  return results;
}

// One verified-price job per tick; the shared monthly credit budget covers both searches and retries.
export async function collectNext(env, deps = {}) {
  const now = deps.now ? deps.now() : new Date();
  const state = (await env.PRICES.get('state', 'json')) || {};
  const job = JOBS.find((j) => {
    const previous = state[j.key];
    if (!previous || previous.parserVersion !== PARSER_VERSION) return true;
    const wait = previous.status === 'error' ? ERROR_RETRY_MS : REFRESH_MS;
    const at = Date.parse(previous.at);
    return !Number.isFinite(at) || now - at >= wait;
  });
  if (!job) return null;

  // Re-parse already stored pages after parser changes before spending another search credit.
  // Their original observation time is retained; replay is not a new price observation.
  const previous = state[job.key];
  const storedPages = await env.PRICES.get('raw:' + job.key, 'json');
  const replay = Boolean(previous && previous.parserVersion !== PARSER_VERSION
    && Array.isArray(storedPages) && storedPages.length > 0);

  const budget = deps.budget || await loadSearchBudget(env, now);
  if (!replay && !await reserveSearchCredit(env, now, job.market, budget)) {
    return { status: 'budget_exhausted', market: job.market, key: job.key };
  }

  state[job.key] = { at: now.toISOString(), status: 'started', replayed: replay || undefined };
  await env.PRICES.put('state', JSON.stringify(state));

  let body = null;
  let result;
  if (replay) {
    const observedAt = new Date(previous.at);
    const parsed = parseTavilyResults({
      results: storedPages.map((page) => ({
        url: page.url, title: page.title, score: page.score, raw_content: page.raw,
      })),
    }, { now: () => observedAt, market: job.market, material: job.material, spec: { [job.field]: job.value } });
    const provider = {
      name: 'stored-evidence-replay',
      sellers: parsed.sellers,
      async find() { return { offers: parsed.offers, sellers: parsed.sellers, issues: [] }; },
    };
    result = await getPrices(
      { material: job.material, zip: job.zip, market: job.market, scope: 'national', [job.field]: job.value },
      { providers: [provider], mode: 'live', now: () => now, maxAgeHours: 36 },
    );
  } else {
    const fetchImpl = async (url, options) => {
      const res = await (deps.fetchImpl || fetch)(url, options);
      body = res.status === 200 ? await res.json() : null;
      return { status: res.status, json: async () => body };
    };
    const provider = createTavilyProvider({ apiKey: env.TAVILY_API_KEY, fetchImpl });
    result = await getPrices(
      { material: job.material, zip: job.zip, market: job.market, scope: 'national', [job.field]: job.value },
      { providers: [provider], mode: 'live', now: () => now, maxAgeHours: 36 },
    );
  }

  const pages = replay ? storedPages : (body?.results || []).map((r) => ({
    url: r.url, title: r.title, score: r.score, raw: String(r.raw_content || '').slice(0, 20000),
  }));
  const providerFailed = Boolean(result.providerErrors?.length);
  if (pages.length) await env.PRICES.put('raw:' + job.key, JSON.stringify(pages));
  // Keep last-good evidence and price when a refresh is empty or parsing is inconclusive.
  // The public API independently expires the last-good price after 36 hours.
  if (result.offers?.length) {
    const publicResult = toPublicPriceResponse(result);
    const newestObservedAt = result.offers.reduce((latest, offer) => {
      const timestamp = Date.parse(offer.retrievedAt || '');
      return Number.isFinite(timestamp) ? Math.max(latest, timestamp) : latest;
    }, 0);
    if (newestObservedAt) publicResult.retrievedAt = new Date(newestObservedAt).toISOString();
    await env.PRICES.put('price:' + job.key, JSON.stringify(publicResult));
  }
  state[job.key] = {
    at: now.toISOString(), parserVersion: PARSER_VERSION,
    status: providerFailed ? 'error' : result.status,
    pages: pages.length, offers: result.offers?.length || 0,
    rejected: result.rejected, errors: result.providerErrors,
    replayed: replay || undefined,
  };
  await env.PRICES.put('state', JSON.stringify(state));
  return state[job.key];
}
async function stored(request, env, deps) {
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim());
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600', vary: 'origin' };
  const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
  if (origin) {
    if (!allowed.includes(origin)) return reply({ error: 'origin_not_allowed' }, 403);
    headers['access-control-allow-origin'] = origin;
  }
  const q = Object.fromEntries(url.searchParams.entries());
  const check = validateRequest(q);
  if (!check.ok) return reply({ status: 'invalid_request', errors: check.errors }, 400);
  const market = q.market || 'US';
  const job = JOBS.find((j) => j.material === q.material && j.market === market
    && (!q[j.field] || String(q[j.field]) === j.value));
  const saved = job && q.scope !== 'local' ? await env.PRICES.get('price:' + job.key, 'json') : null;
  const now = deps.now ? deps.now() : new Date();
  if (!saved || now - Date.parse(saved.retrievedAt) > STALE_MS) {
    return reply({ status: 'insufficient_evidence', confidence: 'none', offers: [], message: 'There is not enough verified market data to calculate a reliable price yet.' });
  }
  // Cron uses a representative valid postcode for national collection; do not leak it to visitors.
  const { requestedZip, ...publicSaved } = saved;
  return reply(publicSaved);
}

export default {
  async fetch(request, env = {}, ctx, deps = {}) {
    if (env.PRICES && request.method === 'GET' && new URL(request.url).pathname === '/api/price') return stored(request, env, deps);
    return base.fetch(request, env, ctx, deps);
  },
  async scheduled(event, env = {}, ctx, deps = {}) {
    if (env.PRICES && env.TAVILY_API_KEY) {
      const now = deps.now ? deps.now() : new Date();
      const budget = await loadSearchBudget(env, now);
      const runDeps = { ...deps, now: () => now, budget };
      await collectReferenceBatch(env, runDeps);
      await collectNext(env, runDeps);
    }
  },
};
