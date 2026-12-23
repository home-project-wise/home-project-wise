import test from 'node:test';
import assert from 'node:assert/strict';
import entry, { collectAll, collectNext, observe } from '../src/collect.js';
import { PRODUCTS, SELLERS, CANDIDATE_PRODUCTS, SOURCE_REGISTRY_VERSION } from '../config/verified-products.js';

const kv = () => { const m = new Map(); return { get: async (k, t) => (m.has(k) ? (t === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { m.set(k, v); } }; };
const now = () => new Date('2026-12-21T12:00:00.000Z');
const page = (offers) => `<script type="application/ld+json">${JSON.stringify(offers)}</script>`;
const item = (name, price, availability = 'InStock') => ({ '@type': 'Product', name, offers: { '@type': 'Offer', price, priceCurrency: 'USD', availability: `https://schema.org/${availability}` } });
const site = (body) => async (url) => (url.endsWith('/robots.txt') ? new Response('', { status: 404 }) : new Response(body));
const fixtureSeller = { id: 'web:fixture-retailer.example', label: 'fixture-retailer.example', hosts: ['fixture-retailer.example'], termsReviewed: true, automatedUseAllowed: true };
const fixtureProduct = { material: 'concrete-mix', field: 'pack_lb', value: '80', sellerId: fixtureSeller.id, url: 'https://fixture-retailer.example/products/concrete-mix-80lb', id: 'concrete-mix-80lb' };
const ask = async (env, at = now) => (await entry.fetch(new Request('https://x/api/price?material=concrete-mix&zip=10001&scope=national&pack_lb=80'), env, null, { now: at })).json();

test('stores exact single-bag prices, hides sellers, keeps last good data until stale', async () => {
  const env = { PRICES: kv(), ALLOWED_ORIGINS: '' };
  await collectAll(env, { now, fetchImpl: site(page([item('Concrete Mix 80 lb - Pallet', '283.50'), item('Concrete Mix 80 lb Bag', '6.75')])), products: [fixtureProduct], sellers: [fixtureSeller] });
  const data = await ask(env);
  assert.equal(data.offers.length, 1);
  assert.equal(data.offers[0].price, 6.75);
  assert.equal(JSON.stringify(data).includes(new URL(fixtureProduct.url).hostname), false);
  await collectAll(env, { now, fetchImpl: site('<html></html>'), products: [fixtureProduct], sellers: [fixtureSeller] });
  assert.equal((await ask(env)).offers[0].price, 6.75);
  assert.equal((await ask(env, () => new Date('2026-12-24T00:00:00.000Z'))).offers.length, 0);
});

test('no unverified legacy retailer is enabled for live national price collection', () => {
  assert.deepEqual(SELLERS, []);
  assert.deepEqual(PRODUCTS, []);
  assert.deepEqual(CANDIDATE_PRODUCTS.map((candidate) => candidate.status), [
    'spec_and_scope_mismatch', 'permission_pending', 'product_mismatch', 'local_service_area', 'terms_restricted', 'store_specific_pricing',
  ]);
});

test('direct product-page collection rejects branch-specific prices from national evidence', async () => {
  const product = {
    material: 'concrete-mix', value: '80', sellerId: 'web:builderexpress.com',
    url: 'https://builderexpress.com/products/80lb-concrete-mix', id: '80lb-concrete-mix',
  };
  const html = page(item('Concrete Mix 80 lb Bag', '6.75'))
    + '<p>Prices and availability vary by store. Enter your ZIP code for local pricing.</p>';
  await assert.rejects(
    () => observe(product, { fetchPage: async () => html }, now()),
    { code: 'price_scope_not_national' },
  );
});

test('rejects ambiguous and out-of-stock pages', async () => {
  for (const body of [page([item('Concrete Mix 80 lb', '6.75'), item('Concrete Mix 80 lb', '9.00')]), page(item('Concrete Mix 80 lb', '6.75', 'OutOfStock'))]) {
    const env = { PRICES: kv(), ALLOWED_ORIGINS: '' };
    await collectAll(env, { now, fetchImpl: site(body), products: [fixtureProduct], sellers: [fixtureSeller] });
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


import { DISCOVERY_JOBS, MONTHLY_SEARCH_CAP, MARKET_SEARCH_CAPS } from '../src/collect.js';

const testSellers = [
  'seller1.com', 'seller2.com', 'seller3.com',
  'seller1.co.uk', 'seller2.co.uk', 'seller3.co.uk',
  'single-seller.com',
].map((domain) => ({ id: 'web:' + domain, label: domain, hosts: [domain], termsReviewed: true, automatedUseAllowed: true }));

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
  const env = { PRICES: store, ALLOWED_ORIGINS: '' };
  let calls = 0;
  const fetchImpl = async (_url, options) => {
    calls += 1;
    const body = JSON.parse(options.body);
    assert.equal(body.country, 'united states');
    assert.equal(options.headers['x-tavily-access-mode'], 'keyless');
    assert.equal(options.headers.authorization, undefined);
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
  const result = await collectNext(env, { fetchImpl, now, sellers: testSellers });
  assert.equal(calls, 1);
  assert.equal(result.status, 'range');
  assert.equal(result.offers, 6);
  assert.equal(result.sellers, 3);
  const candidates = await store.get('discovery-candidates:US:portland-cement:94', 'json');
  assert.equal(candidates.candidates.length, 6);
  assert.ok(candidates.candidates.every((candidate) => candidate.sellerApproved === true));
  assert.equal((await store.get('search-budget:2026-12', 'json')).used, 1);
  const saved = await store.get('price:US:portland-cement:94', 'json');
  assert.equal(saved.status, 'range');
  assert.equal(saved.currency, 'USD');
  assert.equal(JSON.stringify(saved).includes('seller1.com'), false);
});

test('scheduled discovery retains unapproved retailer URLs but never counts them as price evidence', async () => {
  const store = kv();
  const env = { PRICES: store, ALLOWED_ORIGINS: '' };
  const fetchImpl = async () => ({
    status: 200,
    json: async () => ({
      results: Array.from({ length: 6 }, (_, i) => searchResult(
        'https://new-seller-' + (i + 1) + '.example/products/portland-cement-94lb',
        'Portland Cement 94 lb Bag',
        '19.99',
      )),
    }),
  });
  const result = await collectNext(env, { fetchImpl, now, products: [], sellers: [] });
  assert.equal(result.status, 'insufficient_evidence');
  assert.equal(result.offers, 0);
  assert.equal(result.candidates, 6);
  assert.equal((await store.get('price:US:portland-cement:94', 'json')), null);
  const saved = await store.get('discovery-candidates:US:portland-cement:94', 'json');
  assert.equal(saved.candidates.length, 6);
  assert.ok(saved.candidates.every((candidate) => candidate.sellerApproved === false));
});

test('scheduled discovery targets GB metric specs and stores only VAT and delivery-qualified offers', async () => {
  const store = kv();
  const env = { PRICES: store, ALLOWED_ORIGINS: '' };
  await store.put('search-budget:2026-12', JSON.stringify({ used: 150, byMarket: { US: 150, GB: 0 }, cap: MONTHLY_SEARCH_CAP }));
  let requestBody;
  const fetchImpl = async (_url, options) => {
    requestBody = JSON.parse(options.body);
    assert.equal(options.headers['x-tavily-access-mode'], 'keyless');
    assert.equal(options.headers.authorization, undefined);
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
  const result = await collectNext(env, { fetchImpl, now, sellers: testSellers });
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

test('stored API refuses legacy price records without the current source registry version', async () => {
  const store = kv();
  await store.put('price:US:concrete-mix:80', JSON.stringify({
    status: 'range', market: 'US', currency: 'USD', retrievedAt: now().toISOString(),
    offers: [{ price: 6.75, currency: 'USD', quantity: 80, unit: 'lb', unitPrice: 0.0844 }],
    range: { low: 6.75, high: 6.75, median: 6.75, mean: 6.75, offerCount: 1 },
  }));
  const result = await ask({ PRICES: store });
  assert.equal(result.status, 'insufficient_evidence');
  assert.deepEqual(result.offers, []);
});

test('a new approved observation replaces an old unversioned range instead of preserving it', async () => {
  const store = kv();
  await store.put('price:US:concrete-mix:80', JSON.stringify({
    status: 'range', market: 'US', currency: 'USD', retrievedAt: now().toISOString(),
    offers: Array.from({ length: 6 }, (_, i) => ({ price: 6 + i / 10, sellerId: 'old-' + i })),
    range: { low: 6, high: 6.5, median: 6.25, mean: 6.25, offerCount: 6, sellerCount: 6 },
  }));
  await collectAll({ PRICES: store }, {
    now,
    fetchImpl: site(page(item('Concrete Mix 80 lb Bag', '6.75'))),
    products: [fixtureProduct],
    sellers: [fixtureSeller],
  });
  const saved = await store.get('price:US:concrete-mix:80', 'json');
  assert.equal(saved.sourceRegistryVersion, SOURCE_REGISTRY_VERSION);
  assert.equal(saved.status, 'individual_offers');
  assert.equal(saved.offers.length, 1);
});

test('free-search 429 triggers a global backoff before the next discovery job can spend budget', async () => {
  const store = kv();
  const env = { PRICES: store };
  const fetchImpl = async () => new Response('rate limited', { status: 429 });
  await collectNext(env, { now, fetchImpl });
  const firstBudget = await store.get('search-budget:2026-12', 'json');
  assert.equal(firstBudget.used, 1);
  const backoffUntil = await store.get('search-backoff-until');
  assert.equal(backoffUntil, new Date(now().getTime() + 24 * 60 * 60 * 1000).toISOString());
  const second = await collectNext(env, { now, fetchImpl });
  assert.equal(second.status, 'rate_limited');
  assert.equal(second.retryAt, backoffUntil);
  const secondBudget = await store.get('search-budget:2026-12', 'json');
  assert.equal(secondBudget.used, 1);
});

test('keyless-search backoff honors the provider Retry-After header', async () => {
  const store = kv();
  const env = { PRICES: store };
  const fetchImpl = async () => new Response('rate limited', { status: 429, headers: { 'retry-after': '600' } });
  await collectNext(env, { now, fetchImpl });
  const backoffUntil = await store.get('search-backoff-until');
  assert.equal(backoffUntil, new Date(now().getTime() + 600_000).toISOString());
});

test('scheduled batch stops after its first keyless-search 429', async () => {
  const store = kv();
  const env = { PRICES: store };
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return new Response('rate limited', { status: 429 });
  };
  await entry.scheduled({ cron: '17 */6 * * *' }, env, null, { now, fetchImpl });
  assert.equal(calls, 1);
  const budget = await store.get('search-budget:2026-12', 'json');
  assert.equal(budget.used, 1);
  const backoffUntil = await store.get('search-backoff-until');
  assert.equal(backoffUntil, new Date(now().getTime() + 24 * 60 * 60 * 1000).toISOString());
  const candidates = await store.get('source-review-candidates', 'json');
  assert.equal(candidates.candidates.length, CANDIDATE_PRODUCTS.length);
  assert.ok(candidates.candidates.some((candidate) => candidate.status === 'permission_pending'));
});

test('monthly search budget is a hard stop and counts failed calls before retry', async () => {
  const store = kv();
  await store.put('search-budget:2026-12', JSON.stringify({ used: MONTHLY_SEARCH_CAP, cap: MONTHLY_SEARCH_CAP }));
  let calls = 0;
  const result = await collectNext({ PRICES: store }, {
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
    status: 'range', market: 'US', currency: 'USD', retrievedAt: now().toISOString(), sourceRegistryVersion: SOURCE_REGISTRY_VERSION,
    offers: [{ price: 6.5, currency: 'USD', quantity: 80, unit: 'lb', unitPrice: 0.08125 }],
    range: { low: 0.07, high: 0.09, median: 0.08, mean: 0.08, offerCount: 6, perUnit: 'lb', newestPriceTimestamp: now().toISOString() },
  };
  await store.put(key, JSON.stringify(existing));
  await collectAll({ PRICES: store }, { now, fetchImpl: site(page(item('Concrete Mix 80 lb Bag', '6.75'))), products: [fixtureProduct], sellers: [fixtureSeller] });
  const saved = await store.get(key, 'json');
  assert.equal(saved.status, 'range');
  assert.equal(saved.range.offerCount, 6);
  assert.equal(saved.retrievedAt, existing.retrievedAt);
});


test('six-hour scheduled trigger advances two distinct market jobs within the shared budget', async () => {
  const store = kv();
  const env = { PRICES: store, ALLOWED_ORIGINS: '' };
  const queries = [];
  const fetchImpl = async (_url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(options.headers['x-tavily-access-mode'], 'keyless');
    assert.equal(options.headers.authorization, undefined);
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
  await entry.scheduled({ scheduledTime: now().getTime() }, env, null, { now, fetchImpl, products: [], sellers: testSellers });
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
    status: 'range', market: 'US', currency: 'USD', retrievedAt: oldAt, sourceRegistryVersion: SOURCE_REGISTRY_VERSION,
    offers: [{ price: 19, currency: 'USD', quantity: 94, unit: 'lb', unitPrice: 19 / 94 }],
    range: { low: 0.19, high: 0.22, median: 0.2, mean: 0.2, offerCount: 6, perUnit: 'lb', newestPriceTimestamp: oldAt },
  }));
  const env = { PRICES: store };
  const fetchImpl = async (_url, options) => ({
    status: 200,
    json: async () => ({
      results: [searchResult('https://single-seller.com/products/portland-cement-94lb', 'Portland Cement 94 lb Bag', '19.99')],
    }),
  });
  const result = await collectNext(env, { fetchImpl, now, sellers: testSellers });
  assert.equal(result.status, 'preserved_previous_range');
  assert.equal(result.observedStatus, 'individual_offers');
  assert.equal(Date.parse(result.nextAt) - now().getTime(), 6 * 3_600_000);
  const saved = await store.get('price:US:portland-cement:94', 'json');
  assert.equal(saved.status, 'range');
  assert.equal(saved.retrievedAt, oldAt);
});
