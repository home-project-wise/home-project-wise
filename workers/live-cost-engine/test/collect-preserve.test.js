import test from 'node:test';
import assert from 'node:assert/strict';
import { collectAll, shouldPreserveFreshRecord } from '../src/collect.js';
import { SOURCE_REGISTRY_VERSION } from '../config/verified-products.js';

// Synthetic fixtures on example.test.
const now = () => new Date('2026-12-22T12:00:00.000Z');
const sellers = [{ id: 'web:example.test', label: 'example.test', hosts: ['example.test'], termsReviewed: true, automatedUseAllowed: true }];
const products = [{ material: 'concrete-mix', field: 'pack_lb', value: '80', sellerId: 'web:example.test', url: 'https://example.test/p', id: 'concrete-mix-80' }];
const ld = { '@type': 'Product', name: 'Concrete Mix 80 lb', offers: { '@type': 'Offer', price: '6.00', priceCurrency: 'USD', availability: 'https://schema.org/InStock' } };
const page = '<script type="application/ld+json">' + JSON.stringify(ld) + '</scr' + 'ipt>';
const run = async (retrievedAt) => {
  const m = new Map([['price:US:concrete-mix:80', JSON.stringify({ status: 'individual_offers', retrievedAt, sourceRegistryVersion: SOURCE_REGISTRY_VERSION, offers: [{}, {}, {}] })]]);
  const env = { PRICES: { get: async (k, t) => (m.has(k) ? (t === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { m.set(k, v); } } };
  const fetchImpl = async (url) => (url.endsWith('/robots.txt') ? new Response('', { status: 404 }) : new Response(page));
  const report = await collectAll(env, { now, products, sellers, fetchImpl });
  assert.equal(report['US:concrete-mix:80'].offers, 1, JSON.stringify(report));
  return JSON.parse(m.get('price:US:concrete-mix:80'));
};

test('a one-offer run keeps a fresh richer record', async () => {
  assert.equal((await run('2026-12-22T06:00:00.000Z')).offers.length, 3);
});

test('a stale richer record is replaced', async () => {
  assert.equal((await run('2026-12-19T06:00:00.000Z')).offers.length, 1);
});

test('a smaller fresh qualified range cannot replace a richer fresh range', () => {
  const at = new Date('2026-12-22T12:00:00.000Z');
  const current = {
    status: 'range', retrievedAt: '2026-12-22T06:00:00.000Z',
    range: { offerCount: 10, sellerCount: 4 }, offers: Array.from({ length: 10 }, () => ({})),
  };
  const weakerRange = {
    status: 'range', range: { offerCount: 6, sellerCount: 3 },
    offers: Array.from({ length: 6 }, () => ({})),
  };
  const fewerSellerRange = {
    status: 'range', range: { offerCount: 10, sellerCount: 3 },
    offers: Array.from({ length: 10 }, () => ({})),
  };
  const moreOffersButFewerSellers = {
    status: 'range', range: { offerCount: 12, sellerCount: 3 },
    offers: Array.from({ length: 12 }, () => ({})),
  };
  const strongerRange = {
    status: 'range', range: { offerCount: 11, sellerCount: 5 },
    offers: Array.from({ length: 11 }, () => ({})),
  };
  assert.equal(shouldPreserveFreshRecord(current, weakerRange, at), true);
  assert.equal(shouldPreserveFreshRecord(current, fewerSellerRange, at), true);
  assert.equal(shouldPreserveFreshRecord(current, moreOffersButFewerSellers, at), true);
  assert.equal(shouldPreserveFreshRecord(current, { status: 'individual_offers', offers: [{}] }, at), true);
  assert.equal(shouldPreserveFreshRecord(current, strongerRange, at), false);
  const stale = { ...current, retrievedAt: '2026-12-19T06:00:00.000Z' };
  assert.equal(shouldPreserveFreshRecord(stale, weakerRange, at), false);
});
