import test from 'node:test';
import assert from 'node:assert/strict';
import { getPrices, validateRequest, redact } from '../src/engine.js';
import { dedupe } from '../src/offers.js';
import { parsePrice, parseSheetSqFt, parseWeightLb, parseLengthFt, parseThickness } from '../src/units.js';
import { offer, offerFor, provider, failing, run, goodSet, iso, NOW } from './helpers.js';

const r4 = (x) => Math.round(x * 10000) / 10000;

test('national range: enough offers across enough sellers; per-unit maths; labelled national', async () => {
  const r = await run(getPrices, [provider(goodSet())]);
  assert.equal(r.status, 'range');
  assert.equal(r.unit, 'lb');
  assert.equal(r.marketScope, 'national_online');
  assert.equal(r.locationApplied, false);
  assert.equal(r.requestedZip, '94101');
  assert.match(r.disclosures[0], /National market estimate/);
  assert.equal(r.range.offerCount, 6);
  assert.equal(r.range.sellerCount, 4);
  assert.equal(r.range.low, r4(18.98 / 94));
  assert.equal(r.range.high, r4(23.9 / 94));
  assert.ok(r.range.newestSourceTimestamp);
  assert.ok(r.offers.every((o) => o.url.startsWith('https://') && o.retrievedAt && o.sourceUpdatedAt && o.productId));
});

test('low sample, two sellers, no offers', async () => {
  const few = await run(getPrices, [provider(goodSet().slice(0, 3))]);
  assert.equal(few.status, 'individual_offers');
  assert.equal(few.range, undefined);
  const two = await run(getPrices, [provider(goodSet().map((o, i) => ({ ...o, sellerId: i % 2 ? 'sa' : 'sb', url: `https://${i % 2 ? 'sa' : 'sb'}.example.test/p/${i}` })))]);
  assert.equal(two.status, 'individual_offers');
  const none = await run(getPrices, [provider([])]);
  assert.equal(none.status, 'insufficient_evidence');
  assert.deepEqual(none.offers, []);
});

test('range is withheld when one seller contributes more than half the observations', async () => {
  const set = goodSet().map((o, i) => {
    const sellerId = i < 4 ? 'sa' : i === 4 ? 'sb' : 'sc';
    const host = sellerId.slice(1);
    return { ...o, sellerId, url: `https://s${host}.example.test/p/${i}` };
  });
  const sellers = [
    { id: 'sa', label: 'Seller A', hosts: ['sa.example.test'] },
    { id: 'sb', label: 'Seller B', hosts: ['sb.example.test'] },
    { id: 'sc', label: 'Seller C', hosts: ['sc.example.test'] },
  ];
  const r = await run(getPrices, [provider(set, [], sellers)]);
  assert.equal(r.status, 'individual_offers');
  assert.equal(r.range, undefined);
});

test('outlier excluded from the range and flagged', async () => {
  const set = [...goodSet(), offerFor('e', { productId: 'SKU-x', url: 'https://se.example.test/p/x', price: 60 })];
  const r = await run(getPrices, [provider(set)]);
  assert.equal(r.status, 'range');
  assert.equal(r.range.excludedOutliers, 1);
  assert.ok(r.offers.find((o) => o.price === 60).outlier);
  assert.equal(r.range.high, r4(23.9 / 94));
});

test('unknown tax or delivery basis is rejected, not assumed (missing is unknown, not false)', async () => {
  const set = [
    offerFor('a', { taxBasis: undefined, productId: 'SKU-1' }),
    offerFor('b', { deliveryBasis: undefined, productId: 'SKU-2' }),
    offerFor('c', { taxBasis: 'included', productId: 'SKU-3' }),
    offerFor('d', { deliveryBasis: 'included', productId: 'SKU-4' }),
    offerFor('e', { taxBasis: 'maybe', productId: 'SKU-5' }),
  ];
  const r = await run(getPrices, [provider(set)]);
  assert.deepEqual(r.rejected, { tax_basis_unknown: 2, delivery_basis_unknown: 1, tax_basis_mismatch: 1, delivery_basis_mismatch: 1 });
  assert.equal(r.status, 'insufficient_evidence');
  const ok = await run(getPrices, [provider([offerFor('a', { deliveryBasis: 'not_applicable' })])]);
  assert.equal(ok.offers.length, 1);
});

test('seller identity and canonical host are validated', async () => {
  const set = [
    offerFor('a', { sellerId: 'ghost', productId: 'SKU-1' }),
    offerFor('a', { url: 'https://evil.example.test/p/1', productId: 'SKU-2' }),
    offerFor('a', { url: 'https://deals.sa.example.test/p/1', productId: 'SKU-3' }),
    offerFor('a', { url: 'https://notsa.example.test/p/1', productId: 'SKU-4' }),
    offerFor('a', { productId: '' }),
  ];
  const r = await run(getPrices, [provider(set)]);
  assert.deepEqual(r.rejected, { unknown_seller: 1, host_mismatch: 2, missing_product_id: 1 });
  assert.equal(r.offers.length, 1);
  assert.equal(r.offers[0].seller, 'Seller A');
});

test('freshness: stale feed record, fetch time alone, expired price, future timestamps', async () => {
  const set = [
    offerFor('a', { productId: 'SKU-1', sourceUpdatedAt: iso(40), retrievedAt: iso(1) }),
    offerFor('b', { productId: 'SKU-2', sourceUpdatedAt: undefined }),
    offerFor('c', { productId: 'SKU-3', priceValidUntil: '2026-12-01' }),
    offerFor('d', { productId: 'SKU-4', retrievedAt: '2027-01-01T00:00:00Z' }),
    offerFor('e', { productId: 'SKU-5', sourceUpdatedAt: '2027-01-01T00:00:00Z' }),
    offerFor('a', { productId: 'SKU-6', retrievedAt: iso(30) }),
  ];
  const r = await run(getPrices, [provider(set)]);
  assert.deepEqual(r.rejected, { stale_offer: 2, freshness_unproven: 1, expired_offer: 1, future_timestamp: 2 });
  const viaValidity = await run(getPrices, [provider([offerFor('a', { sourceUpdatedAt: undefined, priceValidUntil: '2026-12-31' })])]);
  assert.equal(viaValidity.offers.length, 1);
});

test('availability must be explicit; unavailable offers rejected', async () => {
  const set = [
    offerFor('a', { productId: 'SKU-1', availability: 'out_of_stock' }),
    offerFor('b', { productId: 'SKU-2', availability: 'unknown' }),
    offerFor('c', { productId: 'SKU-3', availability: undefined }),
    offerFor('d', { productId: 'SKU-4', availability: 'limited_stock' }),
  ];
  const r = await run(getPrices, [provider(set)]);
  assert.deepEqual(r.rejected, { unavailable: 1, availability_unknown: 2 });
  assert.equal(r.offers.length, 1);
});

test('unverified source types, currency and malformed values never become prices', async () => {
  const bad = ['$1,0x', 'free', '', NaN, -5, 0, Infinity, 1e9, null, undefined, '12..5', '1,23'];
  const set = bad.map((price, i) => offer({ price, productId: `SKU-${i}`, url: `https://sa.example.test/b${i}` }));
  set.push(offer({ sourceType: 'scraped_snippet', productId: 'SKU-s' }), offer({ currency: 'CAD', productId: 'SKU-c' }),
    offer({ url: 'http://sa.example.test/x', productId: 'SKU-h' }), offer({ url: 'not a url', productId: 'SKU-u' }),
    offer({ title: '', productId: 'SKU-t' }), null, 'x');
  const r = await run(getPrices, [provider(set)]);
  assert.equal(r.offers.length, 0);
  assert.equal(r.rejected.malformed_price, bad.length);
  assert.equal(r.rejected.unverified_offer, 1);
  assert.equal(r.rejected.currency_mismatch, 1);
  assert.equal(r.rejected.insecure_url, 1);
  assert.equal(r.rejected.malformed_url, 1);
  assert.equal(r.rejected.malformed_offer, 2);
});

test('unit/spec mismatch, wrong product, implausible price', async () => {
  const set = [
    offer({ title: 'Portland Cement 47 lb. Bag', productId: 'SKU-1' }),
    offer({ title: 'Rapid Set Cement Mix 94 lb. Bag', productId: 'SKU-2' }),
    offer({ title: 'Portland Cement Bag', productId: 'SKU-3' }),
    offer({ price: 900, productId: 'SKU-4' }),
  ];
  const r = await run(getPrices, [provider(set)], { pack_lb: '94' });
  assert.deepEqual(r.rejected, { spec_mismatch: 1, wrong_product: 1, unit_unparseable: 1, implausible_unit_price: 1 });
  const dw = offer({ title: '5/8 in. x 4 ft. x 8 ft. Drywall Panel', price: 18 });
  const bad = await run(getPrices, [provider([dw])], { material: 'drywall-sheet', thickness: '1/2' });
  assert.equal(bad.rejected.spec_mismatch, 1);
  const good = await run(getPrices, [provider([dw])], { material: 'drywall-sheet', thickness: '5/8' });
  assert.equal(good.offers[0].quantity, 32);
});

test('regression: sheet goods are never classified as 2x4 lumber ("1/2 in. x 4 ft." contains "2 in. x 4")', async () => {
  const sheets = ['1/2 in. x 4 ft. x 8 ft. Drywall Panel', '7/16 in. x 4 ft. x 8 ft. OSB Sheathing', '1/2 in. x 4 ft. x 8 ft. Plywood'];
  const r = await run(getPrices, [provider(sheets.map((title, i) => offerFor('a', { title, price: 14.5, productId: `SKU-${i}`, url: `https://sa.example.test/${i}` })))], { material: 'lumber-2x4' });
  assert.equal(r.rejected.wrong_product, 3);
  assert.equal(r.offers.length, 0);
  const ok = await run(getPrices, [provider([offerFor('a', { title: '2 in. x 4 in. x 8 ft. Framing Stud', price: 3.5 }), offerFor('b', { title: '2x4x8 Stud', price: 3.6 })])], { material: 'lumber-2x4' });
  assert.equal(ok.offers.length, 1);
  assert.equal(ok.offers[0].unitPrice, 0.4375);
});

test('duplicate SKUs collapse to the freshest record (same seller + product + store)', async () => {
  const old = offer({ price: 21, sourceUpdatedAt: iso(5) });
  const fresh = offer({ price: 19, sourceUpdatedAt: iso(1), url: 'https://sa.example.test/p/1?utm=x' });
  const other = offerFor('a', { productId: 'SKU-other', url: 'https://sa.example.test/p/2' });
  const r = await run(getPrices, [provider([old, fresh, other])]);
  assert.equal(r.offers.length, 2);
  assert.equal(r.rejected.duplicate_offer, 1);
  assert.equal(r.offers.find((o) => o.productId === 'SKU-a1').price, 19);
  assert.equal(dedupe([]).duplicates, 0);
});

test('local scope: ZIP -> stores selects offers; store outside the radius is rejected', async () => {
  const stores = [{ sellerId: 'sa', storeId: '1', distanceMi: 3 }, { sellerId: 'sb', storeId: '2', distanceMi: 8 }, { sellerId: 'sc', storeId: '3', distanceMi: 9 },
    { sellerId: 'sd', storeId: '4', distanceMi: 9 }, { sellerId: 'se', storeId: '5', distanceMi: 10 }, { sellerId: 'sa', storeId: '6', distanceMi: 11 }];
  const locator = async (zip, radius) => { assert.equal(zip, '94101'); assert.equal(radius, 25); return stores; };
  const mk = (l, id, st, price) => offerFor(l, { productId: `SKU-${id}`, url: `https://s${l}.example.test/${id}`, price, scope: { kind: 'store', storeId: st } });
  const set = [mk('a', 1, '1', 19), mk('b', 2, '2', 20), mk('c', 3, '3', 21), mk('d', 4, '4', 22), mk('e', 5, '5', 23),
    mk('a', 9, '99', 5), mk('a', 6, '6', 24), offerFor('b', { productId: 'SKU-nat' })];
  const r = await run(getPrices, [provider(set)], { scope: 'local' }, { locator });
  assert.equal(r.status, 'range');
  assert.equal(r.marketScope, 'zip_radius');
  assert.equal(r.locationApplied, true);
  assert.equal(r.radiusMi, 25);
  assert.equal(r.storesInRadius, 6);
  assert.equal(r.rejected.store_not_in_radius, 1);
  assert.equal(r.rejected.scope_mismatch, 1);
  assert.ok(r.offers.every((o) => o.scope.kind === 'store'));
  assert.match(r.disclosures[0], /Local market estimate within 25 miles/);
});

test('local scope never silently downgrades: no locator, locator failure, no stores', async () => {
  const p = [provider(goodSet())];
  const noLoc = await run(getPrices, p, { scope: 'local' });
  assert.equal(noLoc.status, 'local_unavailable');
  assert.equal(noLoc.reason, 'no_store_locator');
  assert.deepEqual(noLoc.offers, []);
  assert.equal(noLoc.range, undefined);
  const boom = await run(getPrices, p, { scope: 'local' }, { locator: async () => { throw new Error('x'); } });
  assert.equal(boom.reason, 'store_locator_failed');
  const none = await run(getPrices, p, { scope: 'local' }, { locator: async () => [] });
  assert.equal(none.reason, 'no_stores_in_radius');
});

test('national scope excludes store-level offers (scopes are never mixed)', async () => {
  const st = offerFor('a', { productId: 'SKU-st', scope: { kind: 'store', storeId: '1' } });
  const r = await run(getPrices, [provider([st])]);
  assert.equal(r.rejected.scope_mismatch, 1);
  assert.equal(r.offers.length, 0);
});

test('provider failure and rate limit are explicit, with no numbers', async () => {
  const f = await run(getPrices, [failing('search_failed')]);
  assert.equal(f.status, 'provider_error');
  assert.deepEqual(f.offers, []);
  const l = await run(getPrices, [failing('rate_limited')]);
  assert.equal(l.status, 'rate_limited');
  const mixed = await run(getPrices, [failing('search_failed'), provider(goodSet().slice(0, 2))]);
  assert.equal(mixed.status, 'individual_offers');
  assert.equal(mixed.providerErrors.length, 1);
});

test('request validation incl. scope and radius', () => {
  assert.deepEqual(validateRequest({ material: 'nope', zip: '1234' }).errors, ['unknown_material', 'invalid_zip']);
  assert.equal(validateRequest({ material: '__proto__', zip: '94101' }).ok, false);
  assert.ok(validateRequest({ material: 'drywall-sheet', zip: '94101', thickness: 'abc' }).errors.includes('invalid_thickness'));
  assert.ok(validateRequest({ material: 'portland-cement', zip: '94101', scope: 'x' }).errors.includes('invalid_scope'));
  assert.ok(validateRequest({ material: 'portland-cement', zip: '94101', radius_mi: '500' }).errors.includes('invalid_radius'));
  assert.equal(validateRequest({ material: 'portland-cement', zip: '94101', scope: 'local', radius_mi: '40' }).value.radiusMi, 40);
});

test('parsers', () => {
  assert.equal(parsePrice('$1,299.99'), 1299.99);
  assert.equal(parsePrice('1.234'), null);
  assert.equal(parseSheetSqFt('1/2 in. x 4 ft. x 8 ft. Drywall'), 32);
  assert.equal(parseSheetSqFt('OSB 4x8 sheet'), 32);
  assert.equal(parseSheetSqFt('4 ft. x 12 ft.'), 48);
  assert.equal(parseWeightLb('Cement 94-lb bag'), 94);
  assert.equal(parseWeightLb('Cement 25 kg bag'), 55.116);
  assert.equal(parseLengthFt('2 in. x 4 in. x 8 ft.'), 8);
  assert.equal(parseThickness('7/16 in. x 4 ft.'), '7/16');
  assert.equal(parseWeightLb('Cement bag'), null);
});

test('redact removes secrets from error text', () => {
  assert.equal(redact('failed with KEY-ABCDEF-123 now', ['KEY-ABCDEF-123']), 'failed with [redacted] now');
  assert.equal(redact('abc', ['', 'x']), 'abc');
});

test('markets are configuration: unsupported market rejected; a config-only VAT-inclusive GBP market works', async () => {
  assert.deepEqual(validateRequest({ material: 'portland-cement', zip: '94101', market: 'UK' }).errors, ['unsupported_market']);
  const markets = { GB: { id: 'GB', currency: 'GBP', postal: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i, postalError: 'invalid_postcode', taxPolicy: 'include_tax', enabled: true } };
  const gb = (o) => ({ ...o, currency: 'GBP', taxBasis: 'included' });
  const req = { material: 'portland-cement', zip: 'SW1A 1AA', market: 'GB' };
  const r = await getPrices(req, { providers: [provider(goodSet().map(gb))], now: () => NOW, markets });
  assert.equal(r.status, 'range');
  assert.equal(r.currency, 'GBP');
  const usd = await getPrices(req, { providers: [provider(goodSet())], now: () => NOW, markets });
  assert.equal(usd.rejected.currency_mismatch, 6);
  const bad = await getPrices({ ...req, zip: '94101' }, { providers: [], now: () => NOW, markets });
  assert.deepEqual(bad.errors, ['invalid_postcode']);
  const excl = await getPrices(req, { providers: [provider([{ ...gb(offer()), taxBasis: 'excluded' }])], now: () => NOW, markets });
  assert.equal(excl.rejected.tax_basis_mismatch, 1);
});


test('UK market validates postcodes and produces a VAT-inclusive per-sheet range', async () => {
  const offers = goodSet().map((o, i) => ({
    ...o,
    title: 'Standard plasterboard 12.5mm 2400 x 1200mm',
    price: [10.2, 11.05, 10.75, 12.0, 9.99, 10.5][i],
    currency: 'GBP',
    taxBasis: 'included',
    deliveryBasis: 'excluded',
  }));
  const result = await getPrices({
    material: 'uk-plasterboard-125mm', market: 'GB', zip: 'SW1A 1AA',
    scope: 'national', thickness_mm: '12.5',
  }, { providers: [provider(offers)], mode: 'live', now: () => NOW });
  assert.equal(result.status, 'range');
  assert.equal(result.currency, 'GBP');
  assert.equal(result.unit, 'sheet');
  assert.equal(result.range.offerCount, 6);
  assert.equal(result.range.sellerCount, 4);
  assert.match(result.basisDisclosure, /include applicable VAT/i);
  assert.equal(result.locationApplied, false);

  const invalidPostcode = await getPrices({
    material: 'uk-plasterboard-125mm', market: 'GB', zip: '10001',
    scope: 'national', thickness_mm: '12.5',
  }, { providers: [provider(offers)], mode: 'live', now: () => NOW });
  assert.equal(invalidPostcode.status, 'invalid_request');
  assert.ok(invalidPostcode.errors.includes('invalid_postcode'));
});
