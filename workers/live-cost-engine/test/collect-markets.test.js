import test from 'node:test';
import assert from 'node:assert/strict';
import entry, { collectAll } from '../src/collect.js';
import { MARKETS } from '../config/markets.js';

// Synthetic fixtures on example.test; they prove the rules, not real GB coverage.
const kv = () => { const m = new Map(); return { get: async (k, t) => (m.has(k) ? (t === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { m.set(k, v); } }; };
const now = () => new Date('2026-12-22T12:00:00.000Z');
const enabled = { ...MARKETS, GB: { ...MARKETS.GB, enabled: true } };
const sellers = [{ id: 'web:example.test', label: 'example.test', hosts: ['example.test'], termsReviewed: true, automatedUseAllowed: true }];
const products = [{ market: 'GB', material: 'concrete-mix', field: 'pack_kg', value: '25', sellerId: 'web:example.test', url: 'https://example.test/concrete-mix-25kg', id: 'concrete-mix-25kg' }];
const page = ({ name = 'General Purpose Concrete Mix 25kg', currency = 'GBP', vat = true } = {}) => `<script type="application/ld+json">${JSON.stringify({ '@type': 'Product', name, offers: { '@type': 'Offer', price: '6.00', priceCurrency: currency, availability: 'https://schema.org/InStock', ...(vat === null ? {} : { priceSpecification: { valueAddedTaxIncluded: vat } }) } })}</script>`;
const run = async (body, markets = enabled) => {
  const env = { PRICES: kv(), ALLOWED_ORIGINS: '' };
  const fetched = [];
  const fetchImpl = async (url) => { fetched.push(url); return url.endsWith('/robots.txt') ? new Response('', { status: 404 }) : new Response(body); };
  const report = await collectAll(env, { now, markets, products, sellers, fetchImpl });
  return { env, report, fetched };
};

test('GB is disabled by default and is never fetched', async () => {
  assert.equal(MARKETS.GB.enabled, false);
  const { fetched, report } = await run(page(), MARKETS);
  assert.deepEqual(fetched, []);
  assert.deepEqual(report, {});
});

test('GB accepts only GBP, VAT-inclusive offers that state the pack size', async () => {
  const good = await run(page());
  assert.equal(good.report['GB:concrete-mix:25'].offers, 1, JSON.stringify(good.report));
  for (const bad of [{ vat: null }, { vat: false }, { currency: 'USD' }, { name: 'Concrete Mix' }]) {
    const { report } = await run(page(bad));
    assert.equal(report['GB:concrete-mix:25'].offers, 0, JSON.stringify(bad));
  }
});

test('GB records stay separate from US and carry GBP tax-inclusive wording', async () => {
  const { env } = await run(page());
  const ask = async (query) => (await entry.fetch(new Request(`https://x/api/price?material=concrete-mix&scope=national&pack_kg=25&${query}`), env, null, { now, markets: enabled, products })).json();
  const gb = await ask('market=GB&zip=SW1A%201AA');
  assert.equal(gb.currency, 'GBP');
  assert.equal(gb.offers.length, 1);
  assert.equal(JSON.stringify(gb).includes('Pre-tax'), false);
  const us = await ask('zip=10001');
  assert.equal(us.status, 'invalid_request');
  assert.ok(us.errors.includes('metric_spec_not_supported_for_market'));
});
