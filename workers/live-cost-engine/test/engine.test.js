import test from 'node:test';
import assert from 'node:assert/strict';
import { getPrices, validateRequest, redact } from '../src/engine.js';
import { dedupe } from '../src/offers.js';
import { parsePrice, parseSheetSqFt, parseWeightLb, parseLengthFt, parseThickness } from '../src/units.js';
import { offer, provider, failing, run, goodSet, iso, NOW } from './helpers.js';

test('range from enough offers across enough sellers; per-unit math is right', async () => {
  const r = await run(getPrices, [provider(goodSet())]);
  assert.equal(r.status, 'range');
  assert.equal(r.unit, 'lb');
  assert.equal(r.range.offerCount, 6);
  assert.equal(r.range.sellerCount, 4);
  assert.equal(r.range.low, Math.round((18.98 / 94) * 10000) / 10000);
  assert.equal(r.range.high, Math.round((23.9 / 94) * 10000) / 10000);
  assert.ok(r.offers.every((o) => o.url.startsWith('https://') && o.retrievedAt));
  assert.ok(r.retrievedAt);
});

test('low sample: 3 offers -> individual offers, never a range', async () => {
  const r = await run(getPrices, [provider(goodSet().slice(0, 3))]);
  assert.equal(r.status, 'individual_offers');
  assert.equal(r.range, undefined);
  assert.match(r.note, /no range/);
});

test('many offers from only two sellers -> no range', async () => {
  const set = goodSet().map((o, i) => ({ ...o, seller: i % 2 ? 'Seller A' : 'Seller B' }));
  const r = await run(getPrices, [provider(set)]);
  assert.equal(r.status, 'individual_offers');
});

test('no offers -> insufficient evidence and no numbers', async () => {
  const r = await run(getPrices, [provider([])]);
  assert.equal(r.status, 'insufficient_evidence');
  assert.deepEqual(r.offers, []);
  assert.equal(r.range, undefined);
});

test('outlier is excluded from the range and flagged', async () => {
  const set = [...goodSet(), offer({ seller: 'Seller E', url: 'https://example.test/p/x', price: 60 })];
  const r = await run(getPrices, [provider(set)]);
  assert.equal(r.status, 'range');
  assert.equal(r.range.excludedOutliers, 1);
  assert.ok(r.offers.find((o) => o.price === 60).outlier);
  assert.equal(r.range.high, Math.round((23.9 / 94) * 10000) / 10000);
});

test('unit/spec mismatch and wrong products are rejected', async () => {
  const set = [
    offer({ title: 'Portland Cement 47 lb. Bag' }, 0),
    offer({ title: 'Rapid Set Cement Mix 94 lb. Bag', url: 'https://example.test/p/2' }),
    offer({ title: 'Portland Cement Bag', url: 'https://example.test/p/3' }),
  ];
  const r = await run(getPrices, [provider(set)], { pack_lb: '94' });
  assert.equal(r.rejected.spec_mismatch, 1);
  assert.equal(r.rejected.wrong_product, 1);
  assert.equal(r.rejected.unit_unparseable, 1);
  assert.equal(r.status, 'insufficient_evidence');
});

test('drywall thickness must match the requested spec', async () => {
  const o = offer({ title: '5/8 in. x 4 ft. x 8 ft. Drywall Panel', price: 18 });
  const r = await run(getPrices, [provider([o])], { material: 'drywall-sheet', thickness: '1/2' });
  assert.equal(r.rejected.spec_mismatch, 1);
  const ok = await run(getPrices, [provider([o])], { material: 'drywall-sheet', thickness: '5/8' });
  assert.equal(ok.offers[0].quantity, 32);
});

test('duplicates collapse (same url, or same seller+title+price)', async () => {
  const a = offer();
  const b = offer({ url: 'https://example.test/p/1/?utm=x', retrievedAt: iso(0.5) });
  const c = offer({ url: 'https://example.test/other', title: a.title });
  const r = await run(getPrices, [provider([a, b, c])]);
  assert.equal(r.offers.length, 1);
  assert.equal(r.rejected.duplicate_offer, 2);
  assert.equal(dedupe([a, a]).duplicates, 1 - 0);
});

test('stale, expired, unavailable and unverified offers are rejected', async () => {
  const set = [
    offer({ retrievedAt: iso(30) }),
    offer({ url: 'https://example.test/e', priceValidUntil: '2026-12-01' }),
    offer({ url: 'https://example.test/u', availability: 'out_of_stock' }),
    offer({ url: 'https://example.test/v', verified: false }),
    offer({ url: 'https://example.test/f', retrievedAt: '2027-01-01T00:00:00Z' }),
  ];
  const r = await run(getPrices, [provider(set)]);
  assert.deepEqual(r.rejected, { stale_offer: 1, expired_offer: 1, unavailable: 1, unverified_offer: 1, future_timestamp: 1 });
  assert.equal(r.status, 'insufficient_evidence');
});

test('currency, tax and delivery basis must be comparable', async () => {
  const set = [
    offer({ currency: 'CAD' }),
    offer({ url: 'https://example.test/t', taxIncluded: true }),
    offer({ url: 'https://example.test/d', deliveryIncluded: true }),
  ];
  const r = await run(getPrices, [provider(set)]);
  assert.deepEqual(r.rejected, { currency_mismatch: 1, tax_basis_mismatch: 1, delivery_basis_mismatch: 1 });
});

test('malformed values never become prices', async () => {
  const bad = ['$1,0x', 'free', '', NaN, -5, 0, Infinity, 1e9, null, undefined, '12..5', '1,23'];
  const set = bad.map((price, i) => offer({ price, url: `https://example.test/b${i}` }));
  set.push(offer({ url: 'http://example.test/insecure' }), offer({ url: 'not a url' }), offer({ seller: '  ' }), offer({ title: '' }), null, 'x');
  const r = await run(getPrices, [provider(set)]);
  assert.equal(r.offers.length, 0);
  assert.equal(r.rejected.malformed_price, bad.length);
  assert.equal(r.status, 'insufficient_evidence');
});

test('implausible unit price is rejected', async () => {
  const r = await run(getPrices, [provider([offer({ price: 900 })])]);
  assert.equal(r.rejected.implausible_unit_price, 1);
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

test('request validation', () => {
  assert.deepEqual(validateRequest({ material: 'nope', zip: '1234' }).errors, ['unknown_material', 'invalid_zip']);
  assert.equal(validateRequest({ material: '__proto__', zip: '94101' }).ok, false);
  assert.ok(validateRequest({ material: 'drywall-sheet', zip: '94101', thickness: 'abc' }).errors.includes('invalid_thickness'));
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

test('markets are configuration: unsupported market rejected; a config-only market works without engine changes', async () => {
  assert.deepEqual(validateRequest({ material: 'portland-cement', zip: '94101', market: 'UK' }).errors, ['unsupported_market']);
  const markets = { GB: { id: 'GB', currency: 'GBP', postal: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i, postalError: 'invalid_postcode', taxPolicy: 'include_tax', enabled: true } };
  const gb = (o) => offer({ currency: 'GBP', taxIncluded: true, ...o });
  const set = goodSet().map((o, i) => gb({ seller: o.seller, url: o.url, price: o.price }));
  const r = await getPrices({ material: 'portland-cement', zip: 'SW1A 1AA', market: 'GB' }, { providers: [provider(set)], now: () => NOW, markets });
  assert.equal(r.status, 'range');
  assert.equal(r.currency, 'GBP');
  const usd = await getPrices({ material: 'portland-cement', zip: 'SW1A 1AA', market: 'GB' }, { providers: [provider(goodSet())], now: () => NOW, markets });
  assert.equal(usd.rejected.currency_mismatch, 6);
  const bad = await getPrices({ material: 'portland-cement', zip: '94101', market: 'GB' }, { providers: [], now: () => NOW, markets });
  assert.deepEqual(bad.errors, ['invalid_postcode']);
  const noTax = await getPrices({ material: 'portland-cement', zip: 'SW1A 1AA', market: 'GB' }, { providers: [provider([gb({ taxIncluded: undefined })])], now: () => NOW, markets });
  assert.equal(noTax.rejected.tax_basis_mismatch, 1);
});
