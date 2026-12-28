import { getPrices, validateRequest } from './engine.js';
import { createMockProvider, createMockLocator } from './providers/mock.js';
import { createLiveProvider } from './providers/live.js';
import { createFeedProvider, ingestFeed } from './providers/feed.js';
import { createLocalPriceProvider, createHttpLookup } from './providers/localprice.js';
import { createSitemapCandidateSearch } from './providers/sitemap.js';
import { createTavilyProvider } from './providers/tavily.js';
import { MERCHANTS } from '../config/merchants.js';
import { createFetcher } from './fetcher.js';
import { createKvStore } from './store.js';
import { activeSources, SOURCES } from '../config/sources.js';
import { fetchBlsMarketSignal } from './providers/bls-ppi.js';
import { fetchOnsMarketSignal } from './providers/ons-ppi.js';
import { estimatePrice, findBasePrice } from './estimate.js';
import { benchmarkFor } from './trade.js';
import { TRADE_VALUES } from '../config/trade-values.js';
import { MIN_OFFERS_FOR_RANGE, MIN_SELLERS_FOR_RANGE } from './stats.js';

const RATE = { limit: 20, windowMs: 60_000 };
const MAX_FEED_BYTES = 40_000_000;
const hits = new Map(); // best-effort, per isolate only. Use a Cloudflare rate-limiting rule for real enforcement.

export function rateLimited(ip, nowMs) {
  const h = hits.get(ip);
  if (!h || nowMs > h.resetAt) { hits.set(ip, { count: 1, resetAt: nowMs + RATE.windowMs }); return false; }
  h.count += 1;
  if (hits.size > 5000) hits.clear();
  return h.count > RATE.limit;
}

function cors(env, origin) {
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return allowed.includes(origin) ? { 'access-control-allow-origin': origin, vary: 'origin' } : null;
}

const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });

const storeFor = (env, deps) => deps.store || (env.OFFERS ? createKvStore(env.OFFERS) : null);

// Verified price evidence is the live path. Synthetic fixtures are never exposed as real public prices.
export function buildProviders(env, deps = {}) {
  const sources = activeSources(deps.sources || SOURCES); // throws on an enabled but invalid source
  const providers = [];
  if (env.TAVILY_API_KEY) providers.push(createTavilyProvider({ apiKey: env.TAVILY_API_KEY, fetchImpl: deps.fetchImpl }));
  if (sources.length) {
    const store = storeFor(env, deps);
    if (!store) throw Object.assign(new Error('offer store not bound'), { code: 'store_not_bound' });
    for (const s of sources) {
      if (s.kind === 'catalog_feed') providers.push(createFeedProvider({ source: s, store }));
      if (s.kind === 'local_price_api') {
        const lookup = deps.lookup || createHttpLookup({ source: s, fetchImpl: deps.fetchImpl, authValue: env[s.credentials && s.credentials.authEnv] });
        providers.push(createLocalPriceProvider({ source: s, store, lookupStorePrices: lookup }));
      }
    }
  }
  const merchants = deps.merchants || MERCHANTS;
  if (env.FREE_DISCOVERY === 'true') {
    const eligible = merchants.filter((m) => m.enabled === true && m.termsReviewed === true && m.automatedUseAllowed === true);
    if (eligible.length) {
      const fetcher = createFetcher({ fetchImpl: deps.fetchImpl });
      const search = createSitemapCandidateSearch({ fetcher, merchants: eligible });
      providers.push(createLiveProvider({ search, fetcher, apiKey: 'free-sitemap', merchants: eligible }));
    }
  }
  if (providers.length === 0) return { mode: 'mock', providers: [createMockProvider()], locator: deps.locator ?? createMockLocator(), maxAgeHours: 24 };
  return { mode: 'live', providers, locator: deps.locator ?? null, maxAgeHours: 36 };
}

// Public API projection: expose attribution only for official government sources; merchant identities and parser diagnostics remain internal.
const PUBLIC_SIGNAL_HOSTS = new Set(['data.bls.gov', 'www.ons.gov.uk', 'api.beta.ons.gov.uk']);

export function toPublicMarketSignal(signal) {
  if (!signal || signal.status !== 'index_signal') return { status: signal?.status || 'signal_unavailable' };
  let source = null;
  try {
    const url = new URL(signal.source?.url || '');
    if (PUBLIC_SIGNAL_HOSTS.has(url.hostname)) source = {
      publisher: signal.source?.name, url: url.href, retrievedAt: signal.source?.retrievedAt,
    };
  } catch {}
  return {
    status: 'index_signal', market: signal.market, material: signal.material,
    indicator: {
      name: signal.indicator?.name || 'Producer Price Index',
      label: signal.indicator?.publicLabel,
      unit: 'index_points',
      scope: signal.indicator?.scope || 'national',
      base: signal.indicator?.base,
    },
    latest: signal.latest, previous: signal.previous,
    monthOverMonthPercent: signal.monthOverMonthPercent, yearOverYearPercent: signal.yearOverYearPercent,
    observations: signal.observations, history: signal.history,
    ...(source ? { source } : {}),
    disclosure: signal.disclosure || 'This is a broad market trend indicator, not a retail price or a local material quote.',
  };
}


const MARKET_SIGNAL_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MARKET_SIGNAL_STALE_MAX_MS = 7 * 24 * 60 * 60 * 1000;

async function loadMarketSignal({ env, deps, market, material, now }) {
  if (market === 'GB') {
    const cacheKey = 'market-signal:' + market + ':' + material;
    let cached = null;
    if (env.PRICES) {
      try { cached = await env.PRICES.get(cacheKey, 'json'); } catch { /* fetch the public source if KV is unavailable */ }
    }
    const cachedAt = Date.parse(cached?.retrievedAt || '');
    if (cached?.body && Number.isFinite(cachedAt) && now.getTime() >= cachedAt && now.getTime() - cachedAt < MARKET_SIGNAL_CACHE_TTL_MS) {
      return { signal: cached.body, cached: true };
    }
    try {
      const signal = await fetchOnsMarketSignal(material, { fetchImpl: deps.fetchImpl });
      if (env.PRICES && signal.status === 'index_signal') {
        try { await env.PRICES.put(cacheKey, JSON.stringify({ retrievedAt: now.toISOString(), body: signal })); } catch {}
      }
      return { signal, cached: false };
    } catch (error) {
      if (cached?.body && Number.isFinite(cachedAt) && now.getTime() >= cachedAt && now.getTime() - cachedAt <= MARKET_SIGNAL_STALE_MAX_MS) {
        return { signal: cached.body, cached: true, stale: true };
      }
      throw error;
    }
  }
  if (market === 'US') {
    const signal = await fetchBlsMarketSignal(material, {
      fetchImpl: deps.fetchImpl, cache: env.PRICES, apiKey: env.BLS_API_KEY, now: () => now.getTime(),
    });
    return { signal, cached: false };
  }
  return { signal: { status: 'invalid_market' }, cached: false };
}

export function toPublicPriceResponse(result) {
  if (!result || typeof result !== 'object') return { status: 'insufficient_evidence', confidence: 'none' };
  const observed = Array.isArray(result.offers) ? result.offers : [];
  const retained = observed.filter((o) => !o.outlier);
  const counts = new Map();
  for (const offer of retained) {
    const seller = String(offer.sellerId || offer.seller || 'unknown').toLowerCase();
    counts.set(seller, (counts.get(seller) || 0) + 1);
  }
  const sellerCount = counts.size;
  const maxShare = retained.length ? Math.max(...counts.values()) / retained.length : 1;
  const trustedRange = !result.synthetic && result.status === 'range' && result.range
    && result.range.offerCount >= MIN_OFFERS_FOR_RANGE
    && result.range.sellerCount >= MIN_SELLERS_FOR_RANGE
    && retained.length >= MIN_OFFERS_FOR_RANGE
    && sellerCount >= MIN_SELLERS_FOR_RANGE
    && maxShare <= 0.5;
  const publicStatus = result.synthetic ? 'insufficient_evidence'
    : result.status === 'range' && !trustedRange ? 'individual_offers' : result.status;
  const base = {
    status: publicStatus, market: result.market, currency: result.currency,
    material: result.material, unit: result.unit, marketScope: result.marketScope,
    locationApplied: result.locationApplied, radiusMi: result.radiusMi, spec: result.spec,
    retrievedAt: result.retrievedAt, basisDisclosure: result.basisDisclosure,
    confidence: trustedRange ? 'high' : publicStatus === 'individual_offers' ? 'limited' : 'none',
  };
  if (result.synthetic) return { ...base, offers: [], message: 'No verified live market prices are available for this request yet.' };
  if (trustedRange) base.range = {
    low: result.range.low, high: result.range.high, median: result.range.median, mean: result.range.mean,
    offerCount: result.range.offerCount, perUnit: result.range.perUnit, newestPriceTimestamp: result.range.newestSourceTimestamp,
  };
  if (Array.isArray(result.offers)) base.offers = result.offers.map((o) => ({
    price: o.price, currency: o.currency, quantity: o.quantity, unit: o.unit,
    unitPrice: o.unitPrice, availability: o.availability, outlier: o.outlier || undefined,
  }));
  if (publicStatus === 'individual_offers') base.message = 'Coverage is limited; these are individual observed prices, not a market range.';
  if (publicStatus === 'insufficient_evidence') base.message = 'There is not enough verified market data to calculate a reliable price yet.';
  if (publicStatus === 'local_unavailable') base.message = 'Local price coverage is not available for this location yet.';
  return base;
}

function defaultFetchFeed(env, fetchImpl = globalThis.fetch) {
  return async (source) => {
    const url = env[source.credentials.urlEnv];
    const auth = env[source.credentials.authEnv];
    if (!url || !auth) throw Object.assign(new Error('credentials_missing'), { code: 'credentials_missing' });
    if (!url.startsWith('https://')) throw Object.assign(new Error('insecure_feed_url'), { code: 'insecure_feed_url' });
    const res = await fetchImpl(url, { headers: { authorization: auth }, signal: AbortSignal.timeout(25_000) });
    if (res.status === 401 || res.status === 403) throw Object.assign(new Error('feed_auth'), { code: 'feed_auth' });
    if (res.status !== 200) throw Object.assign(new Error('feed_unavailable'), { code: 'feed_unavailable' });
    const text = await res.text();
    if (text.length > MAX_FEED_BYTES) throw Object.assign(new Error('feed_too_large'), { code: 'feed_too_large' });
    return { text, lastModified: res.headers.get('last-modified') };
  };
}

export default {
  async fetch(request, env = {}, _ctx, deps = {}) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin');
    const corsHeaders = origin ? cors(env, origin) : {};
    if (origin && !corsHeaders) return json({ error: 'origin_not_allowed' }, 403);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...corsHeaders, 'access-control-allow-methods': 'GET, OPTIONS', 'access-control-max-age': '600' } });
    if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, corsHeaders);

    let built;
    try { built = buildProviders(env, deps); } catch { return json({ error: 'misconfigured' }, 500, corsHeaders); }

    if (url.pathname === '/api/market-signal' || url.pathname === '/api/estimate') {
      const material = url.searchParams.get('material') || '';
      const market = (url.searchParams.get('market') || 'US').toUpperCase();
      const now = deps.now ? deps.now() : new Date();
      const isEstimate = url.pathname === '/api/estimate';
      const base = isEstimate ? findBasePrice(market, material) : null;
      if (isEstimate && !base) return json(estimatePrice({ base, now }), 200, corsHeaders);
      try {
        const { signal, cached } = await loadMarketSignal({ env, deps, market, material, now });
        if (isEstimate) return json(estimatePrice({ base, signal, now }), 200, corsHeaders);
        const body = toPublicMarketSignal(signal);
        const status = ['invalid_material', 'invalid_market'].includes(signal.status) ? 400 : 200;
        return json(body, status, cached ? { ...corsHeaders, 'cache-control': 'public, max-age=3600' } : corsHeaders);
      } catch (e) {
        return json({ status: 'signal_error', error: (e && e.code) || 'signal_unavailable' }, 502, corsHeaders);
      }
    }

    if (url.pathname === '/api/benchmark') {
      const market = (url.searchParams.get('market') || '').toUpperCase();
      return json(benchmarkFor(market, url.searchParams.get('material') || '', TRADE_VALUES, deps.now ? deps.now() : new Date()), 200, corsHeaders);
    }

    if (url.pathname === '/api/health') return json({ ok: true, mode: built.mode }, 200, corsHeaders);
    if (url.pathname !== '/api/price') return json({ error: 'not_found' }, 404, corsHeaders);

    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    if (rateLimited(ip, (deps.nowMs ?? Date.now)())) return json({ error: 'rate_limited' }, 429, { ...corsHeaders, 'retry-after': '60' });

    const q = Object.fromEntries(url.searchParams.entries());
    const check = validateRequest(q);
    if (!check.ok) return json({ status: 'invalid_request', errors: check.errors }, 400, corsHeaders);

    try {
      const result = await getPrices(q, { providers: built.providers, mode: built.mode, secrets: deps.secrets || [], now: deps.now, locator: built.locator, maxAgeHours: built.maxAgeHours });
      return json(toPublicPriceResponse(result), 200, corsHeaders);
    } catch (e) {
      return json({ status: 'provider_error', error: 'price_data_temporarily_unavailable' }, 502, corsHeaders);
    }
  },

  // Cloudflare Cron Trigger: daily catalogue ingestion for enabled feed sources.
  async scheduled(_event, env = {}, _ctx, deps = {}) {
    const store = storeFor(env, deps);
    const results = [];
    for (const source of activeSources(deps.sources || SOURCES).filter((s) => s.kind === 'catalog_feed')) {
      try { results.push({ id: source.id, ...(await ingestFeed({ source, store, fetchFeed: deps.fetchFeed || defaultFetchFeed(env, deps.fetchImpl), now: deps.now })) }); }
      catch (e) { results.push({ id: source.id, error: (e && e.code) || 'ingest_failed' }); }
    }
    return results;
  },
};
