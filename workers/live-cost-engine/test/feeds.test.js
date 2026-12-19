import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed, parseDelimited, mapRecord, ingestFeed, createFeedProvider } from '../src/providers/feed.js';
import { createLocalPriceProvider, createHttpLookup } from '../src/providers/localprice.js';
import { createMemoryStore } from '../src/store.js';
import { createZipStoreLocator, distanceMi } from '../src/location.js';
import { SOURCES, validateSource, activeSources } from '../config/sources.js';
import { getPrices } from '../src/engine.js';
import { NOW, iso } from './helpers.js';

// SYNTHETIC contract fixtures. Field names are ours, not any retailer's real schema.
const mapping = { format: 'csv', fields: { productId: 'sku', title: 'name', price: 'price', url: 'link', availability: 'stock', sourceUpdatedAt: 'updated' } };
const fixed = { currency: 'USD', taxBasis: 'excluded', deliveryBasis: 'excluded' };
const src = (id, sellerId, extra = {}) => ({ id, kind: 'catalog_feed', sellerId, label: `Feed ${sellerId}`, hosts: [`${sellerId}.example.test`], enabled: true, mapping, fixed, basisDocRef: 'synthetic-contract-fixture', ...extra });
const csv = (rows) => ['sku,name,price,link,stock,updated', ...rows].join('\n');
const row = (sku, name, price, host, stock = 'In Stock', updated = iso(2)) => `${sku},\"${name}\",${price},https://${host}/p/${sku},${stock},${updated}`;

test('delimited parsing: quotes, commas in fields, CRLF, TSV, JSONL', () => {
  assert.deepEqual(parseDelimited('a,b\r\n"x, y",2\r\n', ','), [{ a: 'x, y', b: '2' }]);
  assert.deepEqual(parseDelimited('a\tb\n1\t"q ""z"""', '\t'), [{ a: '1', b: 'q "z"' }]);
  assert.deepEqual(parseFeed('{"a":1}\nnot json\n{"a":2}', 'jsonl'), [{ a: 1 }, { a: 2 }]);
  assert.throws(() => parseFeed('x', 'xml'), { code: 'unsupported_feed_format' });
});

test('record mapping: basis comes only from the declared fixed block; feed Last-Modified is not a price timestamp', () => {
  const s = src('f1', 'sa');
  const o = mapRecord({ sku: 'SKU-1', name: 'Portland Cement 94 lb. Bag', price: '$19.98', link: 'https://sa.example.test/p/1', stock: 'in stock' }, s);
  assert.equal(o.price, 19.98);
  assert.equal(o.taxBasis, 'excluded');
  assert.equal(o.deliveryBasis, 'excluded');
  assert.equal(o.availability, 'in_stock');
  assert.equal(o.sourceUpdatedAt, undefined);
  assert.equal(o.sourceType, 'feed');
  assert.equal(mapRecord({ sku: 'x', name: 'n', price: 'abc', link: '', stock: 'weird' }, s).availability, 'unknown');
});

test('feed-level Last-Modified cannot make a row with no source timestamp look fresh', async () => {
  const store = createMemoryStore();
  const s = src('f1', 'sa');
  const text = csv(['SKU-1,"Portland Cement 94 lb. Bag",19.98,https://sa.example.test/p/1,In Stock,']);
  await ingestFeed({ source: s, store, now: () => NOW, fetchFeed: async () => ({ text, lastModified: iso(0) }) });
  const r = await getPrices({ material: 'portland-cement', zip: '94101' }, {
    providers: [createFeedProvider({ source: s, store })], now: () => NOW,
  });
  assert.equal(r.status, 'insufficient_evidence');
  assert.equal(r.rejected.freshness_unproven, 1);
});

test('ingestion keeps only catalogue-relevant records and stores small per-material slices', async () => {
  const store = createMemoryStore();
  const s = src('f1', 'sa');
  const text = csv([row('SKU-1', 'Portland Cement 94 lb. Bag', 19.98, 'sa.example.test'), row('SKU-2', 'Garden Gnome', 9.99, 'sa.example.test'),
    row('SKU-3', '1/2 in. x 4 ft. x 8 ft. Drywall Panel', 14.5, 'sa.example.test')]);
  const out = await ingestFeed({ source: s, store, now: () => NOW, fetchFeed: async () => ({ text, lastModified: undefined }) });
  assert.deepEqual(out.perMaterial, { 'portland-cement': 1, 'drywall-sheet': 1 });
  assert.equal(out.records, 3);
  assert.equal((await store.get('f1|portland-cement')).offers.length, 1);
  assert.equal(await store.get('f1|lumber-2x4'), null);
});

test('feed outage: ingestion fails with a code and nothing is stored; provider reports feed_empty and no price is shown', async () => {
  const store = createMemoryStore();
  const s = src('f1', 'sa');
  await assert.rejects(ingestFeed({ source: s, store, fetchFeed: async () => { throw Object.assign(new Error('x'), { code: 'feed_auth' }); } }), { code: 'feed_auth' });
  await assert.rejects(ingestFeed({ source: s, store, fetchFeed: async () => null }), { code: 'feed_unavailable' });
  const r = await getPrices({ material: 'portland-cement', zip: '94101' }, { providers: [createFeedProvider({ source: s, store })], now: () => NOW });
  assert.equal(r.status, 'insufficient_evidence');
  assert.equal(r.issues.feed_empty, 1);
});

async function threeRetailerStore(updated = iso(2), ingestedAt = NOW) {
  const store = createMemoryStore();
  const sources = [src('fa', 'sa'), src('fb', 'sb'), src('fc', 'sc')];
  for (const [i, s] of sources.entries()) {
    const text = csv([row(`SKU-${i}1`, 'Portland Cement 94 lb. Bag', 19 + i, `${s.sellerId}.example.test`, 'In Stock', updated),
      row(`SKU-${i}2`, 'Portland Cement 94 lb. Bag', 21 + i, `${s.sellerId}.example.test`, 'In Stock', updated)]);
    await ingestFeed({ source: s, store, now: () => ingestedAt, fetchFeed: async () => ({ text }) });
  }
  return { store, sources };
}

test('end to end: three retailer feeds give a NATIONAL range; one retailer alone cannot', async () => {
  const { store, sources } = await threeRetailerStore();
  const all = sources.map((s) => createFeedProvider({ source: s, store }));
  const r = await getPrices({ material: 'portland-cement', zip: '94101' }, { providers: all, now: () => NOW, maxAgeHours: 36 });
  assert.equal(r.status, 'range');
  assert.equal(r.marketScope, 'national_online');
  assert.equal(r.range.sellerCount, 3);
  const one = await getPrices({ material: 'portland-cement', zip: '94101' }, { providers: [all[0]], now: () => NOW, maxAgeHours: 36 });
  assert.equal(one.status, 'individual_offers');
});

test('stale feed data is rejected by the source timestamp, even when ingested recently', async () => {
  const { store, sources } = await threeRetailerStore(iso(80));
  const r = await getPrices({ material: 'portland-cement', zip: '94101' }, { providers: sources.map((s) => createFeedProvider({ source: s, store })), now: () => NOW, maxAgeHours: 36 });
  assert.equal(r.rejected.stale_offer, 6);
  assert.equal(r.status, 'insufficient_evidence');
});

test('catalogue prices are never offered as local prices', async () => {
  const { store, sources } = await threeRetailerStore();
  const locator = async () => [{ sellerId: 'sa', storeId: '1', distanceMi: 2 }];
  const r = await getPrices({ material: 'portland-cement', zip: '94101', scope: 'local' }, { providers: sources.map((s) => createFeedProvider({ source: s, store })), now: () => NOW, locator, maxAgeHours: 36 });
  assert.equal(r.issues.catalogue_is_national_only, 3);
  assert.equal(r.offers.length, 0);
  assert.equal(r.status, 'insufficient_evidence');
});

const localSource = { id: 'lp', kind: 'local_price_api', sellerId: 'sa', label: 'Feed sa', hosts: ['sa.example.test'], catalogSourceId: 'fa', fixed, enabled: true };

test('local price provider: ZIP-resolved stores drive the lookup; results are store-scoped', async () => {
  const { store } = await threeRetailerStore();
  const calls = [];
  const lookup = async ({ productIds, storeIds }) => { calls.push({ productIds, storeIds }); return productIds.flatMap((p) => storeIds.map((s, i) => ({ productId: p, storeId: s, price: 20 + i, availability: 'in_stock', sourceUpdatedAt: iso(1) }))); };
  const lp = createLocalPriceProvider({ source: localSource, store, lookupStorePrices: lookup });
  const locator = async (zip) => (zip === '94101' ? [{ sellerId: 'sa', storeId: 'S1', distanceMi: 2 }, { sellerId: 'sa', storeId: 'S2', distanceMi: 5 }, { sellerId: 'other', storeId: 'X', distanceMi: 1 }] : [{ sellerId: 'sa', storeId: 'S9', distanceMi: 3 }]);
  const a = await getPrices({ material: 'portland-cement', zip: '94101', scope: 'local' }, { providers: [lp], now: () => NOW, locator });
  assert.deepEqual(calls[0].storeIds, ['S1', 'S2']);
  assert.equal(a.marketScope, 'zip_radius');
  assert.deepEqual(a.offers.map((o) => o.scope.storeId).sort(), ['S1', 'S1', 'S2', 'S2']);
  assert.ok(a.offers.every((o) => o.sourceType === 'partner_api'));
  const b = await getPrices({ material: 'portland-cement', zip: '60601', scope: 'local' }, { providers: [lp], now: () => NOW, locator });
  assert.deepEqual(calls[1].storeIds, ['S9']);
  assert.deepEqual(b.offers.map((o) => o.scope.storeId), ['S9', 'S9']);
});

test('local price provider: seller without stores, empty catalogue, outage, store cap, unknown product', async () => {
  const { store } = await threeRetailerStore();
  const none = createLocalPriceProvider({ source: localSource, store, lookupStorePrices: async () => [] });
  assert.equal((await none.find({ material: 'portland-cement', spec: {} }, { now: NOW, scope: 'local', stores: [{ sellerId: 'zzz', storeId: '1' }] })).issues[0].reason, 'no_stores_for_seller');
  assert.equal((await none.find({ material: 'osb-sheet', spec: {} }, { now: NOW, scope: 'local', stores: [{ sellerId: 'sa', storeId: '1' }] })).issues[0].reason, 'catalogue_empty');
  const down = createLocalPriceProvider({ source: localSource, store, lookupStorePrices: async () => { throw Object.assign(new Error('x'), { code: 'api_unavailable' }); } });
  const r = await getPrices({ material: 'portland-cement', zip: '94101', scope: 'local' }, { providers: [down], now: () => NOW, locator: async () => [{ sellerId: 'sa', storeId: '1', distanceMi: 1 }] });
  assert.equal(r.status, 'provider_error');
  assert.deepEqual(r.offers, []);
  let seen;
  const capped = createLocalPriceProvider({ source: localSource, store, maxStores: 2, lookupStorePrices: async (a) => { seen = a; return [{ productId: 'ghost', storeId: '1', price: 20, availability: 'in_stock' }]; } });
  const out = await capped.find({ material: 'portland-cement', spec: {} }, { now: NOW, scope: 'local', stores: ['1', '2', '3', '4'].map((s) => ({ sellerId: 'sa', storeId: s })) });
  assert.equal(seen.storeIds.length, 2);
  assert.equal(out.issues[0].reason, 'unknown_product_in_response');
});

test('http lookup: config-driven mapping, auth header, status handling, call cap', async () => {
  const api = { baseUrl: 'https://api.example.test', path: '/items/{productId}/price', storeParam: 'storeId', authHeader: 'x-key', fields: { price: 'price.current', availability: 'stock', sourceUpdatedAt: 'asOf' }, recordPath: 'data' };
  const s = { ...localSource, api };
  const seen = [];
  const ok = async (u, o) => { seen.push([String(u), o.headers['x-key']]); return { status: 200, json: async () => ({ data: { price: { current: 19.5 }, stock: 'In Stock', asOf: iso(1) } }) }; };
  const out = await createHttpLookup({ source: s, fetchImpl: ok, authValue: 'SECRET-VALUE-1' })({ productIds: ['P 1'], storeIds: ['7'] });
  assert.equal(out[0].price, 19.5);
  assert.equal(out[0].availability, 'in_stock');
  assert.equal(seen[0][0], 'https://api.example.test/items/P%201/price?storeId=7');
  assert.equal(seen[0][1], 'SECRET-VALUE-1');
  const st = (status, body) => createHttpLookup({ source: s, fetchImpl: async () => ({ status, json: async () => { if (body === 'bad') throw new Error('x'); return {}; } }), authValue: 'k' })({ productIds: ['p'], storeIds: ['1'] });
  await assert.rejects(st(429), { code: 'rate_limited' });
  await assert.rejects(st(401), { code: 'api_auth' });
  await assert.rejects(st(500), { code: 'api_unavailable' });
  await assert.rejects(st(200, 'bad'), { code: 'api_unavailable' });
  assert.deepEqual(await st(404), []);
  await assert.rejects(createHttpLookup({ source: s, authValue: '' })({ productIds: ['p'], storeIds: ['1'] }), { code: 'credentials_missing' });
  let n = 0;
  const many = await createHttpLookup({ source: s, fetchImpl: async () => { n++; return { status: 404 }; }, authValue: 'k' })({ productIds: Array.from({ length: 20 }, (_, i) => `p${i}`), storeIds: ['1', '2', '3'] });
  assert.equal(n, 50);
  assert.deepEqual(many, []);
});

test('sources: every shipped source is disabled; an enabled source must be fully declared and sourced', () => {
  assert.ok(SOURCES.every((s) => s.enabled === false && s.mapping === null));
  assert.deepEqual(activeSources(), []);
  assert.deepEqual(validateSource(src('ok', 'sa')), []);
  const errs = validateSource({ id: 'x', kind: 'catalog_feed', enabled: true, hosts: [], mapping: null, fixed: null, basisDocRef: '' });
  assert.deepEqual(errs.sort(), ['basis_not_sourced_to_partner_docs', 'delivery_basis_not_declared', 'missing_currency', 'missing_hosts', 'missing_mapping', 'tax_basis_not_declared'].sort());
  assert.throws(() => activeSources([{ ...src('bad', 'sa'), fixed: { currency: 'USD', taxBasis: 'excluded' } }]), { code: 'invalid_source' });
  assert.deepEqual(validateSource({ ...localSource, api: null, catalogSourceId: null, mapping, basisDocRef: 'doc' }).filter((e) => e.startsWith('missing_')).sort(), ['missing_api_config', 'missing_catalog_source']);
});

test('zip locator: haversine distance, radius filter, unknown ZIP', async () => {
  const sf = { lat: 37.7749, lon: -122.4194 };
  assert.ok(Math.abs(distanceMi(sf, { lat: 34.0522, lon: -118.2437 }) - 347) < 5);
  const locate = createZipStoreLocator({ zipCentroids: { '94101': sf }, stores: [
    { sellerId: 'sa', storeId: 'near', lat: 37.78, lon: -122.41 }, { sellerId: 'sa', storeId: 'far', lat: 34.05, lon: -118.24 }] });
  assert.deepEqual((await locate('94101', 25)).map((s) => s.storeId), ['near']);
  assert.equal((await locate('94101', 500)).length, 2);
  assert.deepEqual(await locate('00000', 25), []);
});
