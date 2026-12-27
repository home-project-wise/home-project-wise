import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeIndex, fetchBlsMarketSignal } from '../src/providers/bls-ppi.js';

const p = (year, period, value, code = '') => ({ year: String(year), period, value: String(value), footnotes: code ? [{ code }] : [] });

test('BLS index parser sorts monthly observations, ignores annual/malformed rows and computes changes', () => {
  const r = summarizeIndex([p(2025, 'M01', 100), p(2026, 'M01', 110, 'P'), p(2025, 'M02', 101), p(2026, 'M02', 111), p(2026, 'M13', 999), p(2026, 'M03', 'bad')]);
  assert.equal(r.latest.period, '2026-02');
  assert.equal(r.latest.value, 111);
  assert.equal(r.monthOverMonthPercent, 0.91);
  assert.equal(r.yearOverYearPercent, 9.9);
  assert.equal(r.latest.preliminary, false);
  assert.equal(r.observations, 4);
});

test('BLS adapter fetches a real public series and labels it as an index, never a dollar price', async () => {
  let requested = '';
  const result = await fetchBlsMarketSignal('portland-cement', { fetchImpl: async (url) => {
    requested = String(url);
    return { status: 200, json: async () => ({ status: 'REQUEST_SUCCEEDED', Results: { series: [{ seriesID: 'WPU1322', data: [p(2026, 'M01', 150), p(2026, 'M02', 152)] }] } }) };
  } });
  assert.match(requested, /WPU1322$/);
  assert.equal(result.status, 'index_signal');
  assert.equal(result.indicator.unit, 'index_points');
  assert.equal(result.latest.value, 152);
  assert.equal(result.range, undefined);
  assert.match(result.disclosure, /not a retail price/);
});

test('BLS ready-mix series is benchmark-only and cannot be confused with bagged concrete mix', async () => {
  let requested = '';
  const result = await fetchBlsMarketSignal('ready-mix-concrete', { fetchImpl: async (url) => {
    requested = String(url);
    return { status: 200, json: async () => ({ status: 'REQUEST_SUCCEEDED', Results: { series: [{ seriesID: 'WPU1333', data: [p(2026, 'M01', 390), p(2026, 'M02', 392)] }] } }) };
  } });
  assert.match(requested, /WPU1333$/);
  assert.equal(result.material.id, 'ready-mix-concrete');
  assert.match(result.material.label, /not bagged concrete mix/);
  assert.equal(result.indicator.unit, 'index_points');
  assert.equal(result.range, undefined);
  assert.equal((await fetchBlsMarketSignal('concrete-mix')).status, 'signal_unavailable');
});

test('BLS adapter fails closed on unknown series, bad status and HTTP failure', async () => {
  assert.equal((await fetchBlsMarketSignal('osb-sheet')).status, 'signal_unavailable');
  const noFetch = async () => { throw new Error('unexpected request'); };
  for (const id of ['constructor', 'toString', '__proto__', 'no-such-material']) {
    assert.equal((await fetchBlsMarketSignal(id, { fetchImpl: noFetch })).status, 'invalid_material');
  }
  await assert.rejects(() => fetchBlsMarketSignal('portland-cement', { fetchImpl: async () => ({ status: 503 }) }), { code: 'bls_unavailable' });
  await assert.rejects(() => fetchBlsMarketSignal('portland-cement', { fetchImpl: async () => ({ status: 200, json: async () => ({ status: 'REQUEST_FAILED' }) }) }), { code: 'bls_response_invalid' });
});
