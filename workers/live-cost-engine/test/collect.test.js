import test from 'node:test';
import assert from 'node:assert/strict';
import entry, { collectAll } from '../src/collect.js';
import { PRODUCTS, SOURCE_REGISTRY_VERSION } from '../config/verified-products.js';

const kv = () => { const m = new Map(); return { get: async (k, t) => (m.has(k) ? (t === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { m.set(k, v); } }; };
const now = () => new Date('2026-12-21T12:00:00.000Z');
const page = (offers) => `<script type="application/ld+json">${JSON.stringify(offers)}</script>`;
const item = (name, price, availability = 'InStock') => ({ '@type': 'Product', name, offers: { '@type': 'Offer', price, priceCurrency: 'USD', availability: `https://schema.org/${availability}` } });
const site = (body) => async (url) => (url.endsWith('/robots.txt') ? new Response('', { status: 404 }) : new Response(body));
const ask = async (env, at = now) => (await entry.fetch(new Request('https://x/api/price?material=concrete-mix&zip=10001&scope=national&pack_lb=80'), env, null, { now: at })).json();

test('unapproved legacy product observations are not collected or served', async () => {
  assert.deepEqual(PRODUCTS, []);
  const env = { PRICES: kv(), ALLOWED_ORIGINS: '' };
  let fetches = 0;
  await collectAll(env, { now, fetchImpl: async () => { fetches += 1; return new Response(''); } });
  assert.equal(fetches, 0);
  assert.equal((await ask(env)).status, 'insufficient_evidence');
});

test('stored observations require the current approved source registry version', async () => {
  const store = kv();
  await store.put('price:US:concrete-mix:80', JSON.stringify({
    status: 'range', market: 'US', currency: 'USD', retrievedAt: now().toISOString(),
    offers: [{ price: 6.5, currency: 'USD', quantity: 80, unit: 'lb', unitPrice: 0.08125 }],
    range: { low: 0.07, high: 0.09, median: 0.08, mean: 0.08, offerCount: 6, perUnit: 'lb' },
  }));
  const data = await ask({ PRICES: store, ALLOWED_ORIGINS: '' });
  assert.equal(data.status, 'insufficient_evidence');
  assert.equal(data.range, undefined);
  assert.equal(typeof SOURCE_REGISTRY_VERSION, 'string');
});

test('rejects ambiguous and out-of-stock pages', async () => {
  for (const body of [page([item('Concrete Mix 80 lb', '6.75'), item('Concrete Mix 80 lb', '9.00')]), page(item('Concrete Mix 80 lb', '6.75', 'OutOfStock'))]) {
    const env = { PRICES: kv(), ALLOWED_ORIGINS: '' };
    await collectAll(env, {
      now,
      products: [{ material: 'concrete-mix', field: 'pack_lb', value: '80', sellerId: 'seller', url: 'https://seller.test/p', id: 'p' }],
      sellers: [{ id: 'seller', label: 'Seller', hosts: ['seller.test'], termsReviewed: true, automatedUseAllowed: true }],
      fetchImpl: site(body),
    });
    assert.equal((await ask(env)).offers.length, 0);
  }
});


test('stored price route preserves the 20 requests/minute limit and Retry-After', async () => {
  const env = { PRICES: kv(), ALLOWED_ORIGINS: '' };
  const request = () => new Request('https://x/api/price?material=concrete-mix&zip=10001&scope=national&pack_lb=80', { headers: { 'cf-connecting-ip': '198.51.100.77' } });
  let last;
  for (let i = 0; i < 21; i += 1) {
    last = await entry.fetch(request(), env, null, { nowMs: () => 1_800_000_000_000 });
  }
  assert.equal(last.status, 429);
  assert.equal(last.headers.get('retry-after'), '60');
  assert.deepEqual(await last.json(), { error: 'rate_limited' });
});


import { collectNext, DISCOVERY_JOBS, MONTHLY_SEARCH_CAP, MARKET_SEARCH_CAPS } from '../src/collect.js';

const searchResult = (url, title, price, currencyLine = '') => ({
  url, title, score: 0.95,
  raw_content: [
    title,
    'Product specification and item details for this building material.',
    currencyLine || ('Price: $' + price),
    'Availability: In Stock',
    'Delivery charges are additional and calculated separately.',
  ].join('\n'),
});

test('scheduled discovery reserves at most one search and stores a qualified US result', async () => {
  const store = kv();
  const env = { PRICES: store, TAVILY_API_KEY: 'test-key', ALLOWED_ORIGINS: '' };
  let calls = 0;
  const fetchImpl = async (_url, options) => {
    calls += 1;
    const body = JSON.parse(options.body);
    assert.equal(body.country, 'united states');
    return {
      status: 200,
      json: async () => ({
        results: Array.from({ length: 6 }, (_, i) => {
          const seller = Math.floor(i / 2) + 1;
          return searchResult(
            'https://seller' + seller + '.com/products/portland-cement-94lb-' + i,
            'Portland Cement 94 lb Bag',
            (19 + seller).toFixed(2),
          );
        }),
      }),
    };
  };
  const result = await collectNext(env, { fetchImpl, now, sellers: [1,2,3].map((i) => ({ id: 'web:seller'+i+'.com', label: 'seller'+i, hosts: ['seller'+i+'.com'], termsReviewed: true, automatedUseAllowed: true })) });
  assert.equal(calls, 1);
  assert.equal(result.status, 'range');
  assert.equal(result.offers, 6);
  assert.equal(result.sellers, 3);
  assert.equal((await store.get('search-budget:2026-12', 'json')).used, 1);
  const saved = await store.get('price:US:portland-cement:94', 'json');
  assert.equal(saved.status, 'range');
  assert.equal(saved.currency, 'USD');
  assert.equal(JSON.stringify(saved).includes('seller1.com'), false);
});

test('scheduled discovery targets GB metric specs and stores only VAT and delivery-qualified offers', async () => {
  const store = kv();
  const env = { PRICES: store, TAVILY_API_KEY: 'test-key', ALLOWED_ORIGINS: '' };
  await store.put('search-budget:2026-12', JSON.stringify({ used: 150, byMarket: { US: 150, GB: 0 }, cap: MONTHLY_SEARCH_CAP }));
  let requestBody;
  const fetchImpl = async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return {
      status: 200,
      json: async () => ({
        results: Array.from({ length: 6 }, (_, i) => {
          const seller = Math.floor(i / 2) + 1;
          return {
            url: 'https://seller' + seller + '.co.uk/products/general-cement-25kg-' + i,
            title: 'General Purpose Cement 25kg Bag',
            score: 0.95,
            raw_content: [
              'General Purpose Cement 25kg Bag',
              'Product specification and details for general purpose cement.',
              'Price: £' + (8 + seller).toFixed(2) + ' inc VAT',
              'Availability: In Stock',
              'Delivery charges are additional and calculated separately.',
            ].join('\n'),
          };
        }),
      }),
    };
  };
  const result = await collectNext(env, { fetchImpl, now, sellers: [1,2,3].map((i) => ({ id: 'web:seller'+i+'.co.uk', label: 'seller'+i, hosts: ['seller'+i+'.co.uk'], termsReviewed: true, automatedUseAllowed: true })) });
  assert.equal(requestBody.country, 'united kingdom');
  assert.match(requestBody.query, /25 kg/);
  assert.equal(result.status, 'range');
  assert.equal(result.offers, 6);
  assert.equal(result.sellers, 3);
  const budget = await store.get('search-budget:2026-12', 'json');
  assert.equal(budget.byMarket.US, MARKET_SEARCH_CAPS.US);
  assert.equal(budget.byMarket.GB, 1);
  const saved = await store.get('price:GB:general-cement:25', 'json');
  assert.equal(saved.currency, 'GBP');
  assert.equal(saved.unit, 'kg');
  assert.equal(saved.basisDisclosure.includes('include'), true);
});

test('monthly search budget is a hard stop and counts failed calls before retry', async () => {
  const store = kv();
  await store.put('search-budget:2026-12', JSON.stringify({ used: MONTHLY_SEARCH_CAP, cap: MONTHLY_SEARCH_CAP }));
  let calls = 0;
  const result = await collectNext({ PRICES: store, TAVILY_API_KEY: 'test-key' }, {
    now, fetchImpl: async () => { calls += 1; throw new Error('must not run'); },
  });
  assert.equal(result.status, 'monthly_search_cap_reached');
  assert.equal(calls, 0);
});

test('discovery job catalogue covers US and GB without enabling Canada or EU collection', () => {
  assert.ok(DISCOVERY_JOBS.some((j) => j.market === 'US' && j.material === 'osb-sheet'));
  assert.ok(DISCOVERY_JOBS.some((j) => j.market === 'GB' && j.material === 'drywall-sheet' && j.value === '12.5'));
  assert.equal(DISCOVERY_JOBS.some((j) => ['CA','FR','DE','IT','ES','NL'].includes(j.market)), false);
  assert.deepEqual(MARKET_SEARCH_CAPS, { US: 150, GB: 100 });
});

test('sparse direct-page refresh does not downgrade a fresh multi-seller range', async () => {
  const store = kv();
  const key = 'price:US:concrete-mix:80';
  const existing = {
    status: 'range', market: 'US', currency: 'USD', sourceRegistryVersion: SOURCE_REGISTRY_VERSION, retrievedAt: now().toISOString(),
    offers: [{ price: 6.5, currency: 'USD', quantity: 80, unit: 'lb', unitPrice: 0.08125 }],
    range: { low: 0.07, high: 0.09, median: 0.08, mean: 0.08, offerCount: 6, perUnit: 'lb', newestPriceTimestamp: now().toISOString() },
  };
  await store.put(key, JSON.stringify(existing));
  await collectAll({ PRICES: store }, {
    now,
    products: [{ material: 'concrete-mix', field: 'pack_lb', value: '80', sellerId: 'seller', url: 'https://seller.test/p', id: 'p' }],
    sellers: [{ id: 'seller', label: 'Seller', hosts: ['seller.test'], termsReviewed: true, automatedUseAllowed: true }],
    fetchImpl: site(page(item('Concrete Mix 80 lb Bag', '6.75'))),
  });
  const saved = await store.get(key, 'json');
  assert.equal(saved.status, 'range');
  assert.equal(saved.range.offerCount, 6);
  assert.equal(saved.retrievedAt, existing.retrievedAt);
});





test('scheduled collection stays disabled even when a product is injected until master gate is enabled', async () => {
  const store = kv();
  let calls = 0;
  const result = await entry.scheduled({}, { PRICES: store, TAVILY_API_KEY: 'test-key' }, null, {
    now,
    products: [{ id: 'test-cement', market: 'US', material: 'portland-cement', value: '94', field: 'pack_lb', url: 'https://seller.example/cement', sellerId: 'web:seller.example' }],
    sellers: [{ id: 'web:seller.example', label: 'seller.example', hosts: ['seller.example'], termsReviewed: true, automatedUseAllowed: true }],
    fetchImpl: async () => { calls += 1; throw new Error('collection must remain disabled'); },
  });
  assert.equal(result.status, 'collection_disabled');
  assert.equal(calls, 0);
  assert.equal(await store.get('verified-state', 'json'), null);
});


test('verified-page collection can be enabled while public discovery remains disabled', async () => {
  const store = kv();
  const result = await entry.scheduled({}, { PRICES: store, COLLECTION_ENABLED: 'true' }, null, {
    now, products: [], fetchImpl: async () => { throw new Error('no network expected'); },
  });
  assert.equal(result.status, 'discovery_disabled');
  assert.ok(await store.get('verified-state', 'json'));
  assert.equal(await store.get('search-budget:2026-12', 'json'), null);
});

test('scheduled collector does not run public search when no seller is approved', async () => {
  const store = kv();
  const env = { PRICES: store, TAVILY_API_KEY: 'test-key', ALLOWED_ORIGINS: '', COLLECTION_ENABLED: 'true', DISCOVERY_ENABLED: 'true' };
  let calls = 0;
  const result = await entry.scheduled({ scheduledTime: now().getTime() }, env, null, {
    now, fetchImpl: async () => { calls += 1; throw new Error('must not run'); },
  });
  assert.equal(result.status, 'no_approved_sellers');
  assert.equal(calls, 0);
});


test('scheduled trigger spends no search credit unless discovery is explicitly enabled', async () => {
  const fetchImpl = async () => { throw new Error('unexpected search'); };
  const store = kv();
  const result = await entry.scheduled({}, { PRICES: store, TAVILY_API_KEY: 'test-key' }, null, { now, fetchImpl, products: [] });
  assert.equal(result.status, 'collection_disabled');
  assert.equal(await store.get('search-budget:2026-12', 'json'), null);
});

test('six-hour scheduled trigger advances two distinct market jobs within the shared budget', async () => {
  const store = kv();
  const env = { PRICES: store, TAVILY_API_KEY: 'test-key', ALLOWED_ORIGINS: '', COLLECTION_ENABLED: 'true', DISCOVERY_ENABLED: 'true' };
  const queries = [];
  const fetchImpl = async (_url, options) => {
    const body = JSON.parse(options.body);
    queries.push(body.query);
    const isCement = /Portland cement/i.test(body.query);
    const title = isCement ? 'Portland Cement 94 lb Bag' : 'Concrete Mix 80 lb Bag';
    const prefix = isCement ? 'portland-cement-94lb-' : 'concrete-mix-80lb-';
    const basePrice = isCement ? 19 : 6;
    return {
      status: 200,
      json: async () => ({
        results: Array.from({ length: 6 }, (_, i) => {
          const seller = Math.floor(i / 2) + 1;
          return searchResult(
            'https://seller' + seller + '.com/products/' + prefix + i,
            title,
            (basePrice + seller / 10).toFixed(2),
          );
        }),
      }),
    };
  };
  await entry.scheduled({ scheduledTime: now().getTime() }, env, null, { now, fetchImpl, products: [], sellers: [1,2,3].map((i) => ({ id: 'web:seller'+i+'.com', label: 'seller'+i, hosts: ['seller'+i+'.com'], termsReviewed: true, automatedUseAllowed: true })) });
  assert.equal(queries.length, 2);
  assert.match(queries[0], /Portland cement/);
  assert.match(queries[1], /concrete mix/);
  const budget = await store.get('search-budget:2026-12', 'json');
  assert.equal(budget.used, 2);
  const state = await store.get('discovery-state', 'json');
  assert.equal(state['US:portland-cement:94'].status, 'range');
  assert.equal(state['US:concrete-mix:80'].status, 'range');
});

test('sparse discovery preserves a fresh range and schedules retry before its expiry', async () => {
  const store = kv();
  const oldAt = new Date(now().getTime() - 40 * 3_600_000).toISOString();
  await store.put('price:US:portland-cement:94', JSON.stringify({
    status: 'range', market: 'US', currency: 'USD', sourceRegistryVersion: SOURCE_REGISTRY_VERSION, retrievedAt: oldAt,
    offers: [{ price: 19, currency: 'USD', quantity: 94, unit: 'lb', unitPrice: 19 / 94 }],
    range: { low: 0.19, high: 0.22, median: 0.2, mean: 0.2, offerCount: 6, perUnit: 'lb', newestPriceTimestamp: oldAt },
  }));
  const env = { PRICES: store, TAVILY_API_KEY: 'test-key' };
  const fetchImpl = async (_url, options) => ({
    status: 200,
    json: async () => ({
      results: [searchResult('https://single-seller.com/products/portland-cement-94lb', 'Portland Cement 94 lb Bag', '19.99')],
    }),
  });
  const result = await collectNext(env, { fetchImpl, now, sellers: [{ id: 'web:single-seller.com', label: 'single', hosts: ['single-seller.com'], termsReviewed: true, automatedUseAllowed: true }] });
  assert.equal(result.status, 'preserved_previous_range');
  assert.equal(result.observedStatus, 'individual_offers');
  assert.equal(Date.parse(result.nextAt) - now().getTime(), 6 * 3_600_000);
  const saved = await store.get('price:US:portland-cement:94', 'json');
  assert.equal(saved.status, 'range');
  assert.equal(saved.retrievedAt, oldAt);
});
