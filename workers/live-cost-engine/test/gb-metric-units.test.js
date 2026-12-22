import test from 'node:test';
import assert from 'node:assert/strict';
import { parseWeightKg, parseSheetSqM, parseThicknessMm, parseLengthM } from '../src/units.js';
import { getMaterial } from '../src/catalog.js';
import { getPrices, validateRequest } from '../src/engine.js';
import { MARKETS } from '../config/markets.js';

const GB = { ...MARKETS, GB: { ...MARKETS.GB, enabled: true } };

test('parses metric pack weights, sheet areas, thicknesses and timber lengths', () => {
  assert.equal(parseWeightKg('General Purpose Cement 25kg Bag'), 25);
  assert.equal(parseSheetSqM('Standard Plasterboard 2400 x 1200 x 12.5mm Tapered Edge Sheet'), 2.88);
  assert.equal(parseSheetSqM('Sterling 11mm OSB3 Board 2440 x 1220mm Sheet'), 2.9768);
  assert.equal(parseThicknessMm('Sterling 11mm OSB3 Board 2440 x 1220mm Sheet'), 11);
  assert.equal(parseThicknessMm('Plasterboard 2400 x 1200 x 12.5mm'), 12.5);
  assert.equal(parseLengthM('Sawn Treated Timber (95 x 47mm) 3m Length'), 3);
});

test('unspecified cement remains distinct from Portland and requires exact 25kg pack', () => {
  const cement = getMaterial('general-cement');
  assert.deepEqual(cement.quantity('Cement 25kg Bag (Paper Bag)', { pack_kg: '25' }, { id: 'GB' }), { qty: 25, unit: 'kg' });
  assert.equal(cement.quantity('Cement 25kg Bag', {}, { id: 'GB' }).error, 'spec_required');
  assert.equal(cement.quantity('White Cement 25kg', { pack_kg: '25' }, { id: 'GB' }).error, 'wrong_product');
  assert.equal(getMaterial('portland-cement').quantity('Cement 25kg Bag', { pack_kg: '25' }, { id: 'GB' }).error, 'wrong_product');
  assert.equal(cement.quantity('Portland Cement 25kg Bag', { pack_kg: '25' }, { id: 'GB' }).error, 'wrong_product');
  assert.equal(getMaterial('portland-cement').quantity('White Portland Cement 25kg Bag', { pack_kg: '25' }, { id: 'GB' }).error, 'wrong_product');
});

test('metric plasterboard and OSB require exact thickness and return square metres', () => {
  const drywall = getMaterial('drywall-sheet');
  const osb = getMaterial('osb-sheet');
  assert.deepEqual(drywall.quantity('Standard Plasterboard 2400 x 1200 x 12.5mm Tapered Edge Sheet', { thickness_mm: '12.5' }, { id: 'GB' }), { qty: 2.88, unit: 'sqm' });
  assert.equal(drywall.quantity('Standard Plasterboard 2400 x 1200 x 12.5mm Tapered Edge Sheet', { thickness_mm: '9.5' }, { id: 'GB' }).error, 'spec_mismatch');
  assert.deepEqual(osb.quantity('Sterling 11mm OSB3 Board 2440 x 1220mm Sheet', { thickness_mm: '11' }, { id: 'GB' }), { qty: 2.9768, unit: 'sqm' });
  assert.equal(osb.quantity('Sterling 11mm OSB3 Board 2440 x 1220mm Sheet', { thickness_mm: '18' }, { id: 'GB' }).error, 'spec_mismatch');
  assert.equal(osb.quantity('Sterling 11mm OSB3 Board 2440 x 1220mm Sheet', {}, { id: 'GB' }).error, 'spec_required');
});

test('metric 95x47mm timber is not confused with another cross-section or length', () => {
  const lumber = getMaterial('lumber-2x4');
  assert.deepEqual(lumber.quantity('C16 Sawn Timber 4 x 2 (95 x 47mm) 3m Length', { length_m: '3' }, { id: 'GB' }), { qty: 3, unit: 'm' });
  assert.equal(lumber.quantity('C16 Sawn Timber 95 x 45mm 3m Length', { length_m: '3' }, { id: 'GB' }).error, 'wrong_product');
  assert.equal(lumber.quantity('C16 Sawn Timber (95 x 47mm) 3m Length', {}, { id: 'GB' }).error, 'spec_required');
});

test('GB request validation accepts metric spec fields and rejects malformed values', () => {
  const valid = validateRequest({ market: 'GB', material: 'drywall-sheet', zip: 'SW1A 1AA', thickness_mm: '12.5' }, GB);
  assert.equal(valid.ok, true);
  assert.equal(valid.value.spec.thickness_mm, '12.5');
  const invalid = validateRequest({ market: 'GB', material: 'drywall-sheet', zip: 'SW1A 1AA', thickness_mm: '12.5mm' }, GB);
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.includes('invalid_thickness_mm'));
});

test('live GB offers are normalized to a metric price per square metre', async () => {
  const provider = {
    name: 'test',
    sellers: [{ id: 'web:example.test', label: 'Example', hosts: ['example.test'], termsReviewed: true, automatedUseAllowed: true }],
    find: async () => ({
      sellers: [],
      issues: [],
      offers: [{
        sellerId: 'web:example.test',
        productId: 'sku-10866',
        url: 'https://example.test/plasterboard-12-5mm',
        title: 'Standard Plasterboard 2400 x 1200 x 12.5mm Tapered Edge Sheet',
        price: 11.4,
        currency: 'GBP',
        availability: 'in_stock',
        taxBasis: 'included',
        deliveryBasis: 'excluded',
        scope: { kind: 'national_online' },
        sourceType: 'merchant_page_jsonld',
        retrievedAt: '2026-12-22T12:00:00.000Z',
      }],
    }),
  };
  const result = await getPrices(
    { market: 'GB', material: 'drywall-sheet', zip: 'SW1A 1AA', scope: 'national', thickness_mm: '12.5' },
    { providers: [provider], now: () => new Date('2026-12-22T12:05:00.000Z'), markets: GB },
  );
  assert.equal(result.status, 'individual_offers');
  assert.equal(result.unit, 'sqm');
  assert.equal(result.offers[0].unit, 'sqm');
  assert.equal(result.offers[0].quantity, 2.88);
  assert.equal(result.offers[0].unitPrice, 3.9583);
});

test('request validation rejects imperial specifications in GB and metric specifications in US', () => {
  const gbImperial = validateRequest({ market: 'GB', material: 'drywall-sheet', zip: 'SW1A 1AA', thickness: '1/2' }, GB);
  assert.equal(gbImperial.ok, false);
  assert.ok(gbImperial.errors.includes('imperial_spec_not_supported_for_market'));
  const usMetric = validateRequest({ market: 'US', material: 'drywall-sheet', zip: '10001', thickness_mm: '12.5' });
  assert.equal(usMetric.ok, false);
  assert.ok(usMetric.errors.includes('metric_spec_not_supported_for_market'));
});

test('GB sheet and timber grades/edge types are not cross-matched', () => {
  const drywall = getMaterial('drywall-sheet');
  const osb = getMaterial('osb-sheet');
  const lumber = getMaterial('lumber-2x4');
  assert.equal(drywall.quantity('Standard Plasterboard 2400 x 1200 x 12.5mm Square Edge Sheet', { thickness_mm: '12.5' }, { id: 'GB' }).error, 'wrong_product');
  assert.equal(osb.quantity('Sterling 11mm OSB2 Board 2440 x 1220mm Sheet', { thickness_mm: '11' }, { id: 'GB' }).error, 'wrong_product');
  assert.equal(lumber.quantity('Sawn Timber 95 x 47mm 3m Length', { length_m: '3' }, { id: 'GB' }).error, 'wrong_product');
});

test('GB general concrete mix excludes the separate Postcrete product type', () => {
  const concrete = getMaterial('concrete-mix');
  assert.deepEqual(concrete.quantity('General Purpose Concrete Mix 25kg Bag', { pack_kg: '25' }, { id: 'GB' }), { qty: 25, unit: 'kg' });
  assert.equal(concrete.quantity('Postcrete Concrete Mix 25kg Bag', { pack_kg: '25' }, { id: 'GB' }).error, 'wrong_product');
});
