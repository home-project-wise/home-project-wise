import test from 'node:test';
import assert from 'node:assert/strict';
import { estimatePrice, findBasePrice } from '../src/estimate.js';
import worker from '../src/worker.js';

const now = new Date('2026-12-23T00:00:00Z');
const base = findBasePrice('US', 'portland-cement');
const months = Array.from({ length: 12 }, (_, i) => ({ period: `2025-${String(i + 1).padStart(2, '0')}`, value: 200 }));
const signal = { status: 'index_signal', market: 'US', material: { id: 'portland-cement' }, indicator: { seriesId: 'WPU1322' }, history: months, latest: { period: '2026-11', value: 210 } };

test('scales the base price by movement within one series', () => {
  const out = estimatePrice({ base, signal, now });
  assert.equal(out.value, 168);
  assert.equal(out.evidenceType, 'model_estimate');
  assert.equal(out.confidence, 'low');
});

test('rejects non-finite base values and incomplete source metadata', () => {
  const invalidBases = [
    { ...base, value: Infinity },
    { ...base, value: NaN },
    { ...base, value: 0 },
    { ...base, currency: '' },
    { ...base, unit: '' },
    { ...base, specification: '' },
    { ...base, basis: '' },
    { ...base, publisher: '' },
    { ...base, url: 'javascript:alert(1)' },
  ];
  for (const invalid of invalidBases) {
    const out = estimatePrice({ base: invalid, signal, now });
    assert.equal(out.status, 'insufficient_evidence');
    assert.equal(out.reason, 'invalid_base_price');
    assert.equal(out.value, undefined);
  }
});

test('returns no number when any input is missing or stale', () => {
  const cases = [
    { base: null, signal },
    { base, signal: null },
    { base, signal: { ...signal, market: 'GB' } },
    { base, signal: { ...signal, history: months.slice(1) } },
    { base, signal: { ...signal, latest: { period: '2026-01', value: 210 } } },
    { base: { ...base, period: '2020' }, signal },
    { base, signal: { ...signal, material: { id: 'drywall-sheet' } } },
    { base, signal: { ...signal, indicator: { seriesId: 'WPU137' } } },
    { base, signal: { ...signal, latest: { period: '2026-13', value: 210 } } },
    { base: { ...base, period: '2027' }, signal },
  ];
  for (const c of cases) {
    const out = estimatePrice({ ...c, now });
    assert.equal(out.status, 'insufficient_evidence');
    assert.equal(out.value, undefined);
  }
});

test('/api/estimate without a base price makes no upstream call', async () => {
  let calls = 0;
  const res = await worker.fetch(new Request('https://x/api/estimate?material=osb-sheet&market=US'), {}, {}, { fetchImpl: async () => { calls += 1; } });
  assert.equal((await res.json()).reason, 'no_base_price');
  assert.equal(calls, 0);
});


test('/api/estimate returns a separately labelled US cement reference estimate', async () => {
  const data = [
    ...months.map((point) => ({ year: '2025', period: 'M' + point.period.slice(5), value: String(point.value), footnotes: [] })),
    { year: '2026', period: 'M11', value: '210', footnotes: [] },
  ];
  const response = await worker.fetch(new Request('https://x/api/estimate?market=US&material=portland-cement'), {}, {}, {
    now: () => now,
    fetchImpl: async () => ({ status: 200, json: async () => ({ status: 'REQUEST_SUCCEEDED', Results: { series: [{ seriesID: 'WPU1322', data }] } }) }),
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.evidenceType, 'model_estimate');
  assert.equal(body.value, 168);
  assert.equal(body.currency, 'USD');
  assert.equal(body.unit, 'metric_tonne');
  assert.equal(body.source.publisher, 'U.S. Geological Survey, Mineral Commodity Summaries, February 2026');
  assert.equal(body.indexSource.publisher, 'U.S. Bureau of Labor Statistics');
  assert.ok(body.indexSource.url.includes('data.bls.gov'));
  assert.match(body.disclosure, /not an observed price/);
});
