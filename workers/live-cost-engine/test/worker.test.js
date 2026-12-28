import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { buildProviders, toPublicPriceResponse, toPublicMarketSignal } from '../src/worker.js';
import { createMemoryStore } from '../src/store.js';
import { NOW, iso } from './helpers.js';

const ORIGIN = 'https://home-project-wise.github.io';
const env = { ALLOWED_ORIGINS: ORIGIN };
const req = (path, init = {}) => new Request(`https://engine.test${path}`, init);
let ipn = 0;
const call = (path, init = {}, e = env, deps = {}) => worker.fetch(req(path, { ...init, headers: { 'cf-connecting-ip': `10.0.0.${++ipn}`, ...(init.headers || {}) } }), e, null, { now: () => NOW, ...deps });

test('mock fixtures are never exposed as real public market prices', async () => {
  assert.equal(buildProviders({}).mode, 'mock');
  const b = await (await call('/api/price?material=portland-cement&zip=94101')).json();
  assert.equal(b.status, 'insufficient_evidence');
  assert.equal(b.confidence, 'none');
  assert.deepEqual(b.offers, []);
  assert.equal(b.range, undefined);
  assert.deepEqual(await (await call('/api/health')).json(), { ok: true, mode: 'mock' });
});

test('local synthetic store fixtures are never exposed as real local prices', async () => {
  const west = await (await call('/api/price?material=portland-cement&zip=94101&scope=local')).json();
  assert.equal(west.status, 'insufficient_evidence');
  assert.equal(west.confidence, 'none');
  assert.deepEqual(west.offers, []);
  const none = await (await call('/api/price?material=portland-cement&zip=60601&scope=local')).json();
  assert.equal(none.status, 'local_unavailable');
  assert.deepEqual(none.offers, []);
});

test('live mode has no locator unless one is supplied: scope=local is unavailable, never faked', async () => {
  const e = { ...env, FREE_DISCOVERY: 'true' };
  const merchants = [{ id: 'shop', label: 'Shop', host: 'shop.test', enabled: true, termsReviewed: true, automatedUseAllowed: true }];
  const b = await (await call('/api/price?material=portland-cement&zip=94101&scope=local', {}, e, { sources: [], merchants, fetchImpl: async () => ({ status: 404, text: async () => '' }) })).json();
  assert.equal(b.status, 'local_unavailable');
  assert.match(b.message, /Local price coverage is not available/);
  assert.equal(buildProviders({ FREE_DISCOVERY: 'true' }, { sources: [], merchants: [{ id: 'shop', host: 'shop.test', enabled: true, termsReviewed: false }] }).mode, 'mock');
});

test('validation errors 400; unknown routes 404; non-GET 405; invalid scope 400', async () => {
  assert.equal((await call('/api/price?material=x&zip=1')).status, 400);
  assert.equal((await call('/api/price?material=osb-sheet&zip=10001&scope=weird')).status, 400);
  assert.equal((await call('/nope')).status, 404);
  assert.equal((await call('/api/price', { method: 'POST' })).status, 405);
});

test('CORS: only the configured origin; preflight works', async () => {
  const ok = await call('/api/price?material=osb-sheet&zip=10001', { headers: { origin: ORIGIN } });
  assert.equal(ok.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal((await call('/api/price?material=osb-sheet&zip=10001', { headers: { origin: 'https://evil.test' } })).status, 403);
  assert.equal((await call('/api/price', { method: 'OPTIONS', headers: { origin: ORIGIN } })).status, 204);
});

test('best-effort rate limit returns 429', async () => {
  let last;
  for (let i = 0; i < 25; i++) last = await worker.fetch(req('/api/price?material=osb-sheet&zip=10001', { headers: { 'cf-connecting-ip': '9.9.9.9' } }), env, null, { now: () => NOW });
  assert.equal(last.status, 429);
  assert.equal(last.headers.get('retry-after'), '60');
});

const mapping = { format: 'csv', fields: { productId: 'sku', title: 'name', price: 'price', url: 'link', availability: 'stock', sourceUpdatedAt: 'updated' } };
const fixed = { currency: 'USD', taxBasis: 'excluded', deliveryBasis: 'excluded' };
const feedSource = (id, sellerId) => ({ id, kind: 'catalog_feed', sellerId, label: sellerId, hosts: [`${sellerId}.example.test`], enabled: true, mapping, fixed, basisDocRef: 'synthetic', credentials: { urlEnv: `${id}_URL`, authEnv: `${id}_AUTH` } });

test('scheduled ingestion then request-time read through the Worker (feed source, memory store)', async () => {
  const sources = ['sa', 'sb', 'sc'].map((x) => feedSource(`feed_${x}`, x));
  const store = createMemoryStore();
  const secretAuth = 'Bearer SUPER-SECRET-TOKEN';
  const e = { ...env };
  for (const s of sources) { e[s.credentials.urlEnv] = `https://feeds.example.test/${s.id}.csv`; e[s.credentials.authEnv] = secretAuth; }
  const fetchImpl = async (url, init) => {
    assert.equal(init.headers.authorization, secretAuth);
    const x = String(url).match(/feed_(s.)/)[1];
    const text = ['sku,name,price,link,stock,updated', ...[0, 1].map((i) => `${x}-${i},Portland Cement 94 lb. Bag,${19 + i + (x.charCodeAt(1) % 3)},https://${x}.example.test/p/${i},In Stock,${iso(2)}`)].join('\n');
    return { status: 200, text: async () => text, headers: { get: () => null } };
  };
  const out = await worker.scheduled({}, e, null, { sources, store, fetchImpl, now: () => NOW });
  assert.ok(out.every((r) => r.kept === 2), JSON.stringify(out));
  const b = await (await call('/api/price?material=portland-cement&zip=94101', {}, e, { sources, store })).json();
  assert.equal(b.status, 'range');
  assert.equal(b.marketScope, 'national_online');
  assert.ok(!JSON.stringify(b).includes('SUPER-SECRET-TOKEN'));
  assert.ok(!JSON.stringify(b).includes('sa.example.test'));
  assert.ok(!JSON.stringify(b).includes('sellerId'));
});

test('scheduled ingestion reports failures by code only; missing credentials and bad feeds do not crash', async () => {
  const sources = [feedSource('feed_sa', 'sa')];
  const store = createMemoryStore();
  assert.deepEqual(await worker.scheduled({}, env, null, { sources, store, now: () => NOW }), [{ id: 'feed_sa', error: 'credentials_missing' }]);
  const e = { ...env, feed_sa_URL: 'https://feeds.example.test/a.csv', feed_sa_AUTH: 'tok' };
  assert.deepEqual(await worker.scheduled({}, e, null, { sources, store, now: () => NOW, fetchImpl: async () => ({ status: 503 }) }), [{ id: 'feed_sa', error: 'feed_unavailable' }]);
  assert.equal((await worker.scheduled({}, e, null, { sources, store, now: () => NOW, fetchImpl: async () => ({ status: 403 }) }))[0].error, 'feed_auth');
  assert.equal((await worker.scheduled({}, { ...e, feed_sa_URL: 'http://x.test/a' }, null, { sources, store, now: () => NOW }))[0].error, 'insecure_feed_url');
});

test('misconfiguration is a generic 500: enabled-but-invalid source, or a source with no offer store', async () => {
  const bad = [{ ...feedSource('feed_sa', 'sa'), fixed: null }];
  const r = await call('/api/health', {}, env, { sources: bad, store: createMemoryStore() });
  assert.equal(r.status, 500);
  assert.deepEqual(await r.json(), { error: 'misconfigured' });
  assert.equal((await call('/api/health', {}, env, { sources: [feedSource('feed_sa', 'sa')] })).status, 500);
});

test('public BLS market signal endpoint returns index context separately from retail price ranges', async () => {
  const fetchImpl = async (url) => {
    assert.match(String(url), /WPU1322$/);
    return { status: 200, json: async () => ({ status: 'REQUEST_SUCCEEDED', Results: { series: [{ seriesID: 'WPU1322', data: [
      { year: '2026', period: 'M01', value: '150', footnotes: [] },
      { year: '2026', period: 'M02', value: '153', footnotes: [{ code: 'P' }] },
    ] }] } }) };
  };
  const response = await call('/api/market-signal?material=portland-cement', {}, env, { fetchImpl });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.status, 'index_signal');
  assert.equal(body.latest.value, 153);
  assert.equal(body.indicator.unit, 'index_points');
  assert.equal(body.range, undefined);
  assert.match(body.disclosure, /not a retail price/);
  assert.equal(body.source.publisher, 'U.S. Bureau of Labor Statistics');
  assert.match(body.source.url, /^https:\/\/data\.bls\.gov\//);
  assert.equal(body.source.retrievedAt, '2026-12-17T12:00:00.000Z');
  assert.equal(body.indicator.seriesId, undefined);
  assert.equal((await call('/api/market-signal?material=not-a-material')).status, 400);
});


test('public price projection hides merchant names, URLs, product IDs and parser diagnostics', () => {
  const body = toPublicPriceResponse({
    status: 'range', market: 'US', currency: 'USD', material: { id: 'cement', label: 'Cement' }, unit: 'lb',
    marketScope: 'national_online', locationApplied: false, retrievedAt: iso(0),
    range: { low: 0.18, high: 0.24, median: 0.21, mean: 0.21, offerCount: 6, sellerCount: 3, perUnit: 'lb', newestSourceTimestamp: iso(0) },
    offers: Array.from({ length: 6 }, (_, i) => ({ seller: 'Private Store', sellerId: ['a', 'b', 'c'][i % 3], url: 'https://private.test/item', productId: 'SKU-SECRET', title: 'Cement 80 lb bag', price: 18, currency: 'USD', quantity: 80, unit: 'lb', unitPrice: 0.225, availability: 'in_stock', sourceType: 'merchant_page_jsonld' })),
    rejected: { unknown_seller: 1 }, issues: { parser: 1 }, providerErrors: [{ provider: 'private', code: 'blocked' }], disclosures: ['sources'],
  });
  const serialized = JSON.stringify(body);
  for (const forbidden of ['Private Store', 'private.test', 'SKU-SECRET', 'merchant_page_jsonld', 'sources', 'sellerId', 'rejected', 'providerErrors']) assert.equal(serialized.includes(forbidden), false);
  assert.equal(body.range.median, 0.21);
  assert.equal(body.offers[0].unitPrice, 0.225);
  assert.equal(body.offers[0].title, undefined);
});

test('public confidence requires six observations, three sellers and no seller above half', () => {
  const offers = Array.from({ length: 6 }, (_, i) => ({
    sellerId: i < 4 ? 'seller-a' : i === 4 ? 'seller-b' : 'seller-c',
    price: 20, currency: 'USD', quantity: 94, unit: 'lb', unitPrice: 20 / 94,
    availability: 'in_stock',
  }));
  const body = toPublicPriceResponse({
    status: 'range', market: 'US', currency: 'USD', material: { id: 'cement', label: 'Cement' }, unit: 'lb',
    range: { low: 0.2, high: 0.3, median: 0.25, mean: 0.25, offerCount: 6, sellerCount: 3, perUnit: 'lb' },
    offers,
  });
  assert.equal(body.status, 'individual_offers');
  assert.equal(body.confidence, 'limited');
  assert.equal(body.range, undefined);
});

test('public projection suppresses synthetic values even when internal engine has a range', () => {
  const body = toPublicPriceResponse({ status: 'range', synthetic: true, market: 'US', currency: 'USD', range: { low: 1, high: 2 }, offers: [{ price: 1 }] });
  assert.equal(body.status, 'insufficient_evidence');
  assert.equal(body.confidence, 'none');
  assert.equal(body.range, undefined);
  assert.deepEqual(body.offers, []);
});


test('public market signal projection removes source names, links and series identifiers', () => {
  const body = toPublicMarketSignal({ status: 'index_signal', market: 'US', material: { id: 'cement' }, indicator: { name: 'PPI', seriesId: 'WPU123', seriesLabel: 'secret label', unit: 'index_points', scope: 'US' }, latest: { period: '2026-10', value: 120 }, source: { name: 'Private Source', url: 'https://private.test' }, disclosure: 'raw' });
  const serialized = JSON.stringify(body);
  assert.equal(serialized.includes('Private Source'), false);
  assert.equal(serialized.includes('private.test'), false);
  assert.equal(serialized.includes('WPU123'), false);
  assert.equal(serialized.includes('secret label'), false);
});


test('free sitemap discovery is available without paid search keys and fails closed without terms review', () => {
  const merchants = [{ id: 'shop', label: 'Shop', host: 'shop.test', enabled: true, termsReviewed: true, automatedUseAllowed: true }];
  const live = buildProviders({ FREE_DISCOVERY: 'true' }, { sources: [], merchants, fetchImpl: async () => ({ status: 404, text: async () => '' }) });
  assert.equal(live.mode, 'live');
  assert.equal(live.providers[0].name, 'page-discovery');
  const blocked = buildProviders({ FREE_DISCOVERY: 'true' }, { sources: [], merchants: [{ ...merchants[0], termsReviewed: false }] });
  assert.equal(blocked.mode, 'mock');
});


test('public GB market signal uses ONS indexes without converting them to retail prices', async () => {
  let requested = '';
  const response = await call('/api/market-signal?market=GB&material=osb-sheet', {}, env, {
    fetchImpl: async (url) => {
      requested = String(url);
      return { status: 200, json: async () => ({ months: [
        { date: '2025 NOV', value: '100' },
        { date: '2026 OCT', value: '109' },
        { date: '2026 NOV', value: '110' },
      ] }) };
    },
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.match(requested, /errf/);
  assert.equal(body.market, 'GB');
  assert.equal(body.indicator.name, 'Import Producer Price Index');
  assert.match(body.indicator.label, /not OSB-only/);
  assert.equal(body.indicator.unit, 'index_points');
  assert.equal(body.latest.value, 110);
  assert.equal(body.range, undefined);
  assert.match(body.disclosure, /not a retail price/);
});


test('ONS market signal uses a bounded stale cache when the public endpoint is unavailable', async () => {
  const values = new Map();
  const store = {
    get: async (key, type) => values.has(key) ? (type === 'json' ? JSON.parse(values.get(key)) : values.get(key)) : null,
    put: async (key, value) => values.set(key, value),
  };
  const cachedEnv = { ...env, PRICES: store };
  const start = new Date('2026-12-20T00:00:00Z');
  let calls = 0;
  const first = await worker.fetch(req('/api/market-signal?market=GB&material=portland-cement'), cachedEnv, null, {
    now: () => start,
    fetchImpl: async () => {
      calls += 1;
      return { status: 200, json: async () => ({ months: [
        { date: '2025 NOV', value: '100' },
        { date: '2026 NOV', value: '110' },
      ] }) };
    },
  });
  assert.equal(first.status, 200);
  const later = new Date(start.getTime() + 25 * 60 * 60 * 1000);
  const second = await worker.fetch(req('/api/market-signal?market=GB&material=portland-cement'), cachedEnv, null, {
    now: () => later,
    fetchImpl: async () => { calls += 1; throw new Error('ONS unavailable'); },
  });
  const body = await second.json();
  assert.equal(second.status, 200);
  assert.equal(body.latest.value, 110);
  assert.equal(calls, 2);
});


test('public market signal exposes attribution only for allowlisted official government sources', () => {
  const signal = {
    status: 'index_signal', market: 'GB', material: { id: 'portland-cement' },
    indicator: { name: 'Import PPI', publicLabel: 'Cement and related products proxy', seriesId: 'PRIVATE-SERIES', scope: 'national' },
    latest: { period: '2026-11', value: 110 }, observations: 2, history: [],
    source: { name: 'UK Office for National Statistics', url: 'https://www.ons.gov.uk/economy/example', retrievedAt: '2026-12-28T00:00:00Z' },
    disclosure: 'Index only.',
  };
  const body = toPublicMarketSignal(signal);
  assert.equal(body.source.publisher, 'UK Office for National Statistics');
  assert.equal(body.source.url, signal.source.url);
  assert.equal(body.source.retrievedAt, signal.source.retrievedAt);
  assert.equal(body.indicator.seriesId, undefined);
  const privateSource = toPublicMarketSignal({ ...signal, source: { name: 'Private Merchant', url: 'https://private.example/price', retrievedAt: '2026-12-28T00:00:00Z' } });
  assert.equal(privateSource.source, undefined);
});
