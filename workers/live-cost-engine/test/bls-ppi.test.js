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
    return { status: 200, json: async () => ({ status: 'REQUEST_SUCCEEDED', Results: [{ series: [{ seriesID: 'WPU1322', data: [p(2026, 'M01', 150), p(2026, 'M02', 152)] }] }] }) };
  } });
  assert.ok(requested.endsWith('/publicAPI/v1/timeseries/data/WPU1322'));
  assert.equal(result.status, 'index_signal');
  assert.equal(result.indicator.unit, 'index_points');
  assert.equal(result.indicator.publicLabel, 'Portland cement');
  assert.equal(result.indicator.base, '1982=100');
  assert.match(result.disclosure, /different base periods/);
  assert.equal(result.latest.value, 152);
  assert.equal(result.range, undefined);
  assert.match(result.disclosure, /not a retail price/);
});

test('BLS adapter also accepts the object-shaped Results payload returned by batch requests', async () => {
  const result = await fetchBlsMarketSignal('concrete-mix', {
    fetchImpl: async () => ({
      status: 200,
      json: async () => ({
        status: 'REQUEST_SUCCEEDED',
        Results: { series: [{ seriesID: 'WPU13330101', data: [p(2026, 'M01', 100), p(2026, 'M02', 101)] }] },
      }),
    }),
  });
  assert.equal(result.status, 'index_signal');
  assert.equal(result.indicator.seriesId, 'WPU13330101');
  assert.equal(result.latest.value, 101);
});

test('BLS adapter maps concrete and OSB market signals as labelled non-retail proxies', async () => {
  for (const [material, seriesId] of [['concrete-mix', 'WPU13330101'], ['osb-sheet', 'PCU321219321219']]) {
    const result = await fetchBlsMarketSignal(material, {
      fetchImpl: async (url) => ({
        status: 200,
        json: async () => ({ status: 'REQUEST_SUCCEEDED', Results: [{ series: [{ seriesID: seriesId, data: [p(2026, 'M01', 100), p(2026, 'M02', 101)] }] }] }),
      }),
    });
    assert.equal(result.status, 'index_signal');
    assert.equal(result.indicator.seriesId, seriesId);
    assert.match(result.indicator.publicLabel, /proxy/);
    assert.equal(result.range, undefined);
  }
});

test('BLS adapter fails closed on unknown series, bad status and HTTP failure', async () => {
  assert.equal((await fetchBlsMarketSignal('general-cement')).status, 'signal_unavailable');
  await assert.rejects(() => fetchBlsMarketSignal('portland-cement', { fetchImpl: async () => ({ status: 503 }) }), { code: 'bls_unavailable' });
  await assert.rejects(() => fetchBlsMarketSignal('portland-cement', { fetchImpl: async () => ({ status: 200, json: async () => ({ status: 'REQUEST_FAILED' }) }) }), { code: 'bls_response_invalid' });
});
