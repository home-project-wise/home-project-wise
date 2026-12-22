import test from 'node:test';
import assert from 'node:assert/strict';
import entry, { collectAll } from '../src/collect.js';
import { PRODUCTS } from '../config/verified-products.js';

const kv = () => { const m = new Map(); return { get: async (k, t) => (m.has(k) ? (t === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { m.set(k, v); } }; };
const now = () => new Date('2026-12-21T12:00:00.000Z');
const page = (offers) => `<script type="application/ld+json">${JSON.stringify(offers)}</script>`;
const item = (name, price, availability = 'InStock') => ({ '@type': 'Product', name, offers: { '@type': 'Offer', price, priceCurrency: 'USD', availability: `https://schema.org/${availability}` } });
const site = (body) => async (url) => (url.endsWith('/robots.txt') ? new Response('', { status: 404 }) : new Response(body));
const ask = async (env, at = now) => (await entry.fetch(new Request('https://x/api/price?material=concrete-mix&zip=10001&scope=national&pack_lb=80'), env, null, { now: at })).json();

test('stores exact single-bag prices, hides sellers, keeps last good data until stale', async () => {
  const env = { PRICES: kv(), ALLOWED_ORIGINS: '' };
  await collectAll(env, { now, fetchImpl: site(page([item('Concrete Mix 80 lb - Pallet', '283.50'), item('Concrete Mix 80 lb Bag', '6.75')])) });
  const data = await ask(env);
  assert.equal(data.offers.length, PRODUCTS.filter((p) => p.value === '80').length);
  assert.equal(data.offers[0].price, 6.75);
  for (const p of PRODUCTS) assert.equal(JSON.stringify(data).includes(new URL(p.url).hostname.replace('www.', '')), false);
  await collectAll(env, { now, fetchImpl: site('<html></html>') });
  assert.equal((await ask(env)).offers[0].price, 6.75);
  assert.equal((await ask(env, () => new Date('2026-12-24T00:00:00.000Z'))).offers.length, 0);
});

test('rejects ambiguous and out-of-stock pages', async () => {
  for (const body of [page([item('Concrete Mix 80 lb', '6.75'), item('Concrete Mix 80 lb', '9.00')]), page(item('Concrete Mix 80 lb', '6.75', 'OutOfStock'))]) {
    const env = { PRICES: kv(), ALLOWED_ORIGINS: '' };
    await collectAll(env, { now, fetchImpl: site(body) });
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
