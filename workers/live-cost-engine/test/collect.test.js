import test from 'node:test';
import assert from 'node:assert/strict';
import entry, { collectNext, JOBS } from '../src/collect.js';

const kv = () => { const m = new Map(); return { get: async (k, t) => (m.has(k) ? (t === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { m.set(k, v); } }; };
const now = () => new Date('2026-12-21T12:00:00.000Z');

test('each job is searched once per week and visitors never trigger a search', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return { status: 200, json: async () => ({ results: [{ url: 'https://shop.com/products/cement', title: 'Portland Cement 94 lb Bag', score: 0.9, raw_content: 'Portland Cement 94 lb Bag\nA long enough product description for this page.\nPrice: $14.99\nIn Stock' }] }) }; };
  const env = { PRICES: kv(), TAVILY_API_KEY: 'k', ALLOWED_ORIGINS: '' };
  for (let i = 0; i < JOBS.length + 3; i++) await collectNext(env, { fetchImpl, now });
  assert.equal(calls, JOBS.length);
  const res = await entry.fetch(new Request('https://x/api/price?material=portland-cement&zip=10001&scope=national'), env, null, { now });
  const data = await res.json();
  assert.equal(data.offers[0].price, 14.99);
  assert.equal(JSON.stringify(data).includes('shop.com'), false);
  assert.equal(calls, JOBS.length);
});
