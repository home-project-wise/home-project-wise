import test from 'node:test';
import assert from 'node:assert/strict';
import entry, { collectNext, collectReferenceBatch, JOBS, REFERENCE_JOBS } from '../src/collect.js';

const kv = () => { const m = new Map(); return { get: async (k, t) => (m.has(k) ? (t === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { m.set(k, v); } }; };
const now = () => new Date('2026-12-21T12:00:00.000Z');

test('each verified-price job is searched once per week and visitors never trigger a search', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return { status: 200, json: async () => ({ results: [{ url: 'https://shop.com/products/cement', title: 'Portland Cement 94 lb Bag', score: 0.9, raw_content: 'Portland Cement 94 lb Bag\\nA long enough product description for this page.\\nPrice: $14.99\\nIn Stock' }] }) }; };
  const env = { PRICES: kv(), TAVILY_API_KEY: 'k', ALLOWED_ORIGINS: '' };
  for (let i = 0; i < JOBS.length + 3; i++) await collectNext(env, { fetchImpl, now });
  assert.equal(calls, JOBS.length);
  const res = await entry.fetch(new Request('https://x/api/price?material=portland-cement&zip=10001&scope=national'), env, null, { now });
  const data = await res.json();
  assert.equal(data.offers[0].price, 14.99);
  assert.equal(JSON.stringify(data).includes('shop.com'), false);
  assert.equal(calls, JOBS.length);
});

test('US snapshot drives five reference searches per scheduled batch without promoting benchmarks to offers', async () => {
  let calls = 0;
  const store = kv();
  const env = { PRICES: store, TAVILY_API_KEY: 'k' };
  const fetchImpl = async (_url, options) => {
    calls += 1;
    const body = JSON.parse(options.body);
    assert.match(body.query, /United States USD/);
    return { status: 200, json: async () => ({ results: [{ url: 'https://merchant.example/product', title: 'Product listing', score: 0.9, raw_content: 'Product detail and availability text.' }] }) };
  };
  const results = await collectReferenceBatch(env, { fetchImpl, now });
  assert.equal(REFERENCE_JOBS.length, 63);
  assert.equal(calls, 5);
  assert.equal(results.length, 5);
  assert.equal(results.every((r) => r.pages === 1), true);
  const state = await store.get('state', 'json');
  assert.equal(Object.values(state).filter((v) => v.status === 'reference_pages_collected').length, 5);
  assert.equal(await store.get('price:US:reference:001'), null);
  assert.ok(await store.get('raw:US:reference:001'));
});
