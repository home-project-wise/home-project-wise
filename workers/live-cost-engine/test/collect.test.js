import test from 'node:test';
import assert from 'node:assert/strict';
import entry, { collectNext, collectReferenceBatch, JOBS, REFERENCE_JOBS, US_JOBS, GB_JOBS, US_REFERENCE_JOBS, GB_REFERENCE_JOBS, PARSER_VERSION, loadSearchBudget, reserveSearchCredit } from '../src/collect.js';

const kv = () => { const m = new Map(); return { get: async (k, t) => (m.has(k) ? (t === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { m.set(k, v); }, delete: async (k) => { m.delete(k); } }; };
const now = () => new Date('2026-12-21T12:00:00.000Z');

test('each verified-price job is searched once per week and visitors never trigger a search', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return { status: 200, json: async () => ({ results: [{ url: 'https://shop.com/products/cement', title: 'Portland Cement 94 lb Bag', score: 0.9, raw_content: 'Portland Cement 94 lb Bag\nA long enough product description for this page.\nPrice: $14.99\nIn Stock' }] }) }; };
  const store = kv();
  const env = { PRICES: store, TAVILY_API_KEY: 'k', ALLOWED_ORIGINS: '' };
  for (let i = 0; i < JOBS.length + 3; i++) await collectNext(env, { fetchImpl, now });
  assert.equal(calls, JOBS.length);
  const used = await store.get('search-budget:2026-12', 'json');
  assert.equal(used.total, JOBS.length);
  assert.equal(used.markets.US, US_JOBS.length);
  assert.equal(used.markets.GB, GB_JOBS.length);
  const collectedState = await store.get('state', 'json');
  assert.equal(collectedState['US:portland-cement:94'].offers, 1, JSON.stringify(collectedState['US:portland-cement:94']));
  assert.ok(await store.get('price:US:portland-cement:94', 'json'));
  const res = await entry.fetch(new Request('https://x/api/price?material=portland-cement&zip=10001&scope=national'), env, null, { now });
  const data = await res.json();
  assert.equal(data.offers[0].price, 14.99);
  assert.equal(JSON.stringify(data).includes('shop.com'), false);
  assert.equal(calls, JOBS.length);
});

test('US and UK snapshots drive a five-query batch without promoting benchmarks to offers', async () => {
  let calls = 0;
  const store = kv();
  const env = { PRICES: store, TAVILY_API_KEY: 'k' };
  const fetchImpl = async (_url, options) => {
    calls += 1;
    const body = JSON.parse(options.body);
    assert.match(body.query, /United States USD/);
    assert.equal(body.country, 'us');
    return { status: 200, json: async () => ({ results: [{ url: 'https://merchant.example/product', title: 'Product listing', score: 0.9, raw_content: 'Product detail and availability text.' }] }) };
  };
  const results = await collectReferenceBatch(env, { fetchImpl, now });
  assert.equal(US_REFERENCE_JOBS.length, 63);
  assert.equal(GB_REFERENCE_JOBS.length, 41);
  assert.equal(REFERENCE_JOBS.length, 104);
  assert.equal(calls, 5);
  assert.equal(results.length, 5);
  assert.equal(results.every((r) => r.market === 'US' && r.pages === 1), true);
  const state = await store.get('state', 'json');
  assert.equal(Object.values(state).filter((v) => v.status === 'reference_pages_collected').length, 5);
  assert.equal(await store.get('price:US:reference:001'), null);
  assert.ok(await store.get('raw:US:reference:001'));
  const budget = await store.get('search-budget:2026-12', 'json');
  assert.equal(budget.total, 5);
  assert.equal(budget.markets.US, 5);
});

test('UK reference searches begin after the US snapshot batch is completed', async () => {
  let calls = 0;
  const store = kv();
  const state = Object.fromEntries(US_REFERENCE_JOBS.map((job) => [job.key, { at: now().toISOString(), status: 'reference_pages_collected' }]));
  await store.put('state', JSON.stringify(state));
  const env = { PRICES: store, TAVILY_API_KEY: 'k' };
  const fetchImpl = async (_url, options) => {
    calls += 1;
    const body = JSON.parse(options.body);
    assert.match(body.query, /United Kingdom GBP including VAT/);
    assert.equal(body.country, 'uk');
    return { status: 200, json: async () => ({ results: [{ url: 'https://merchant.co.uk/product', title: 'Product listing', score: 0.9, raw_content: 'Product detail and availability text.' }] }) };
  };
  const results = await collectReferenceBatch(env, { fetchImpl, now });
  assert.equal(calls, 5);
  assert.equal(results.length, 5);
  assert.ok(results.every((r) => r.market === 'GB'));
  assert.ok(await store.get('raw:GB:reference:001'));
  assert.equal(await store.get('price:GB:reference:001'), null);
});

test('monthly total and per-market budgets stop retries before 250 searches', async () => {
  let calls = 0;
  const store = kv();
  await store.put('search-budget:2026-12', JSON.stringify({
    month: '2026-12', total: 249, markets: { US: 124, GB: 0, CA: 0 },
  }));
  const env = { PRICES: store, TAVILY_API_KEY: 'k' };
  const fetchImpl = async () => {
    calls += 1;
    return { status: 200, json: async () => ({ results: [] }) };
  };
  const results = await collectReferenceBatch(env, { fetchImpl, now });
  assert.equal(calls, 1);
  assert.equal(results.length, 1);
  const budget = await store.get('search-budget:2026-12', 'json');
  assert.equal(budget.total, 250);
  assert.equal(budget.markets.US, 125);
  const next = await collectNext(env, { fetchImpl, now });
  assert.equal(next.status, 'budget_exhausted');
  assert.equal(calls, 1);
});

test('an exhausted US allocation does not starve the remaining UK allocation', async () => {
  let calls = 0;
  const store = kv();
  await store.put('search-budget:2026-12', JSON.stringify({
    month: '2026-12', total: 125, markets: { US: 125, GB: 0, CA: 0 },
  }));
  const env = { PRICES: store, TAVILY_API_KEY: 'k' };
  const fetchImpl = async (_url, options) => {
    calls += 1;
    assert.equal(JSON.parse(options.body).country, 'uk');
    return { status: 200, json: async () => ({ results: [] }) };
  };
  const results = await collectReferenceBatch(env, { fetchImpl, now });
  assert.equal(calls, 5);
  assert.ok(results.every((r) => r.market === 'GB'));
  const budget = await store.get('search-budget:2026-12', 'json');
  assert.equal(budget.total, 130);
  assert.equal(budget.markets.US, 125);
  assert.equal(budget.markets.GB, 5);
});

test('monthly search budget resets by UTC month', async () => {
  const store = kv();
  await store.put('search-budget:2026-12', JSON.stringify({
    month: '2026-12', total: 250, markets: { US: 125, GB: 75, CA: 50 },
  }));
  const env = { PRICES: store };
  const january = new Date('2027-01-01T00:00:00.000Z');
  const budget = await loadSearchBudget(env, january);
  assert.equal(budget.total, 0);
  assert.equal(await reserveSearchCredit(env, january, 'GB', budget), true);
  const saved = await store.get('search-budget:2027-01', 'json');
  assert.equal(saved.total, 1);
  assert.equal(saved.markets.GB, 1);
});


test('UK verified-price collection uses GBP with VAT included and hides the collector postcode', async () => {
  let calls = 0;
  const store = kv();
  const state = Object.fromEntries(US_JOBS.map((job) => [job.key, { at: now().toISOString(), status: 'individual_offers', parserVersion: PARSER_VERSION }]));
  await store.put('state', JSON.stringify(state));
  const env = { PRICES: store, TAVILY_API_KEY: 'k', ALLOWED_ORIGINS: '' };
  const fetchImpl = async (_url, options) => {
    calls += 1;
    assert.equal(JSON.parse(options.body).country, 'uk');
    return { status: 200, json: async () => ({ results: [{
      url: 'https://example.co.uk/products/general-purpose-cement-25kg',
      title: 'General purpose cement 25kg bag',
      score: 0.96,
      raw_content: [
        '# General purpose cement 25kg bag',
        'Regular price £8.49 inc VAT',
        'In Stock',
        'Delivery charges apply',
      ].join('\n'),
    }] }) };
  };
  await collectNext(env, { fetchImpl, now });
  const collected = await store.get('state', 'json');
  assert.equal(collected['GB:uk-cement-25kg:25'].offers, 1);
  assert.ok(await store.get('price:GB:uk-cement-25kg:25', 'json'));
  const response = await entry.fetch(new Request('https://x/api/price?material=uk-cement-25kg&market=GB&zip=SW1A%201AA&scope=national&pack_kg=25'), env, null, { now });
  const data = await response.json();
  assert.equal(data.offers[0].price, 8.49);
  assert.equal(data.currency, 'GBP');
  assert.equal(data.requestedZip, undefined);
  assert.equal(JSON.stringify(data).includes('example.co.uk'), false);
  assert.equal(calls, 1);
});


test('first monthly budget load migrates prior Worker searches from current-month state', async () => {
  const store = kv();
  await store.put('state', JSON.stringify({
    'US:portland-cement:94': { at: '2026-12-21T12:00:00.000Z', status: 'insufficient_evidence' },
    'US:concrete-mix:80': { at: '2026-12-21T12:10:00.000Z', status: 'insufficient_evidence' },
    'US:concrete-mix:60': { at: '2026-12-21T12:20:00.000Z', status: 'insufficient_evidence' },
    'US:drywall-sheet:1/2': { at: '2026-12-21T12:30:00.000Z', status: 'insufficient_evidence' },
    'US:drywall-sheet:5/8': { at: '2026-12-21T12:40:00.000Z', status: 'insufficient_evidence' },
    'US:old-month': { at: '2026-11-30T23:59:00.000Z', status: 'insufficient_evidence' },
  }));
  const budget = await loadSearchBudget({ PRICES: store }, now());
  assert.equal(budget.total, 5);
  assert.equal(budget.markets.US, 5);
  assert.equal(budget.markets.GB, 0);
  assert.equal((await store.get('search-budget:2026-12', 'json')).total, 5);
});


test('new parser version immediately rechecks legacy jobs instead of waiting a week', async () => {
  let calls = 0;
  const store = kv();
  const state = Object.fromEntries(JOBS.map((job) => [job.key, {
    at: now().toISOString(), status: 'insufficient_evidence', parserVersion: PARSER_VERSION,
  }]));
  delete state[US_JOBS[0].key];
  state[US_JOBS[0].key] = { at: now().toISOString(), status: 'insufficient_evidence' };
  await store.put('state', JSON.stringify(state));
  const env = { PRICES: store, TAVILY_API_KEY: 'k' };
  const fetchImpl = async () => {
    calls += 1;
    return { status: 200, json: async () => ({ results: [] }) };
  };
  await collectNext(env, { fetchImpl, now });
  assert.equal(calls, 1);
  const saved = await store.get('state', 'json');
  assert.equal(saved[US_JOBS[0].key].parserVersion, PARSER_VERSION);
});

test('parser upgrades replay stored raw pages without another Tavily search or budget charge', async () => {
  let calls = 0;
  const store = kv();
  const timestamp = now().toISOString();
  const state = Object.fromEntries(JOBS.map((job) => [job.key, {
    at: timestamp, status: 'insufficient_evidence', parserVersion: PARSER_VERSION,
  }]));
  state[US_JOBS[0].key] = { at: timestamp, status: 'insufficient_evidence' };
  await store.put('state', JSON.stringify(state));
  await store.put('search-budget:2026-12', JSON.stringify({
    month: '2026-12', total: 1, markets: { US: 1, GB: 0, CA: 0 },
  }));
  await store.put('raw:' + US_JOBS[0].key, JSON.stringify([{
    url: 'https://merchant.com/products/portland-cement-94lb',
    title: 'Portland Cement 94 lb Bag',
    score: 0.96,
    raw: [
      '# Portland Cement 94 lb Bag',
      'Product specifications: Type I/II Portland cement, 94 lb bag.',
      'Price: $14.99',
      'In Stock',
    ].join('\n'),
  }]));
  const env = { PRICES: store, ALLOWED_ORIGINS: '' };
  const fetchImpl = async () => { calls += 1; throw new Error('unexpected_search'); };

  const result = await collectNext(env, { fetchImpl, now });
  assert.equal(calls, 0);
  assert.equal(result.replayed, true);
  assert.equal(result.offers, 1);
  assert.equal(result.status, 'individual_offers');
  const saved = await store.get('price:' + US_JOBS[0].key, 'json');
  assert.equal(saved.offers[0].price, 14.99);
  assert.equal((await store.get('search-budget:2026-12', 'json')).total, 1);
  assert.equal((await store.get('state', 'json'))[US_JOBS[0].key].parserVersion, PARSER_VERSION);
});


test('parser replay does not advance the original observation timestamp', async () => {
  const store = kv();
  const observedAt = new Date(now().getTime() - 2 * 60 * 60 * 1000);
  const state = Object.fromEntries(JOBS.map((job) => [job.key, {
    at: now().toISOString(), status: 'individual_offers', parserVersion: PARSER_VERSION,
  }]));
  state[US_JOBS[0].key] = { at: observedAt.toISOString(), status: 'individual_offers' };
  await store.put('state', JSON.stringify(state));
  await store.put('raw:' + US_JOBS[0].key, JSON.stringify([{
    url: 'https://merchant.com/products/portland-cement-94lb',
    title: 'Portland Cement 94 lb Bag', score: 0.96,
    raw: '# Portland Cement 94 lb Bag\\nProduct specifications: Type I/II Portland cement, 94 lb bag.\\nPrice: $14.99\\nIn Stock',
  }]));
  const env = { PRICES: store };
  const result = await collectNext(env, { now, fetchImpl: async () => { throw new Error('search must not run'); } });
  assert.equal(result.replayed, true);
  const saved = await store.get('price:' + US_JOBS[0].key, 'json');
  assert.equal(saved.retrievedAt, observedAt.toISOString());
  assert.equal(result.offers, 1);
});

test('successful empty reference refresh removes stale raw discovery pages', async () => {
  const store = kv();
  await store.put('raw:US:reference:001', JSON.stringify([{ url: 'https://old.example/product', raw: 'old page' }]));
  const env = { PRICES: store, TAVILY_API_KEY: 'k' };
  const fetchImpl = async () => ({ status: 200, json: async () => ({ results: [] }) });
  const results = await collectReferenceBatch(env, { fetchImpl, now });
  assert.equal(results[0].status, 'no_pages');
  assert.equal(await store.get('raw:US:reference:001'), null);
});

test('successful but inconclusive out-of-stock refresh preserves last-good price with bounded freshness', async () => {
  const store = kv();
  const state = Object.fromEntries(JOBS.slice(1).map((job) => [job.key, {
    at: now().toISOString(), status: 'individual_offers', parserVersion: PARSER_VERSION,
  }]));
  await store.put('state', JSON.stringify(state));
  await store.put('price:US:portland-cement:94', JSON.stringify({ retrievedAt: now().toISOString(), offers: [{ price: 14.99 }] }));
  await store.put('raw:US:portland-cement:94', JSON.stringify([{ url: 'https://old.example/product', raw: 'old page' }]));
  const env = { PRICES: store, TAVILY_API_KEY: 'k' };
  const fetchImpl = async () => ({ status: 200, json: async () => ({ results: [{
    url: 'https://shop.com/products/cement', title: 'Portland Cement 94 lb Bag', score: 0.9,
    raw_content: 'Portland Cement 94 lb Bag\nPrice: $14.99\nOut of Stock',
  }] }) });
  const result = await collectNext(env, { fetchImpl, now });
  assert.equal(result.offers, 0);
  assert.deepEqual(await store.get('price:US:portland-cement:94', 'json'), { retrievedAt: now().toISOString(), offers: [{ price: 14.99 }] });
  const raw = await store.get('raw:US:portland-cement:94', 'json');
  assert.equal(raw[0].title, 'Portland Cement 94 lb Bag');
});

test('provider failures preserve the last good price and raw evidence', async () => {
  const store = kv();
  const state = Object.fromEntries(JOBS.slice(1).map((job) => [job.key, {
    at: now().toISOString(), status: 'individual_offers', parserVersion: PARSER_VERSION,
  }]));
  state[US_JOBS[0].key] = { at: new Date(now().getTime() - 8 * 24 * 60 * 60 * 1000).toISOString(), status: 'individual_offers', parserVersion: PARSER_VERSION };
  await store.put('state', JSON.stringify(state));
  const lastGood = { retrievedAt: new Date(now().getTime() - 60 * 60 * 1000).toISOString(), offers: [{ price: 14.99 }] };
  const oldRaw = [{ url: 'https://old.example/product', raw: 'last good page' }];
  await store.put('price:US:portland-cement:94', JSON.stringify(lastGood));
  await store.put('raw:US:portland-cement:94', JSON.stringify(oldRaw));
  const env = { PRICES: store, TAVILY_API_KEY: 'k' };
  const fetchImpl = async () => ({ status: 429, json: async () => ({}) });
  const result = await collectNext(env, { fetchImpl, now });
  assert.equal(result.status, 'error');
  assert.ok((result.errors || []).length > 0);
  assert.deepEqual(await store.get('price:US:portland-cement:94', 'json'), lastGood);
  assert.deepEqual(await store.get('raw:US:portland-cement:94', 'json'), oldRaw);
});

test('one scheduled event shares a single budget across reference and price collection', async () => {
  let calls = 0;
  const store = kv();
  await store.put('search-budget:2026-12', JSON.stringify({
    month: '2026-12', total: 249, markets: { US: 124, GB: 0, CA: 0 },
  }));
  const env = { PRICES: store, TAVILY_API_KEY: 'k' };
  const fetchImpl = async () => {
    calls += 1;
    return { status: 200, json: async () => ({ results: [] }) };
  };
  await entry.scheduled({}, env, null, { fetchImpl, now });
  const budget = await store.get('search-budget:2026-12', 'json');
  assert.equal(calls, 1);
  assert.equal(budget.total, 250);
  assert.equal(budget.markets.US, 125);
});
