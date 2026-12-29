import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchBlsMarketSignal } from '../src/providers/bls-ppi.js';

test('BLS request carries a bounded abort signal', async () => {
  let signal;
  const result = await fetchBlsMarketSignal('portland-cement', {
    fetchImpl: async (_url, init) => {
      signal = init.signal;
      return {
        status: 200,
        json: async () => ({
          status: 'REQUEST_SUCCEEDED',
          Results: { series: [{ seriesID: 'WPU1322', data: [
            { year: '2026', period: 'M10', value: '355.2', footnotes: [] },
            { year: '2026', period: 'M11', value: '356.34', footnotes: [{ code: 'P' }] },
          ] }] },
        }),
      };
    },
  });
  assert.ok(signal instanceof AbortSignal);
  assert.equal(signal.aborted, false);
  assert.equal(result.status, 'index_signal');
  assert.equal(result.latest.value, 356.34);
  assert.equal(result.range, undefined);
});

test('BLS refresh failure falls back to its cached official index observation', async () => {
  const now = Date.parse('2026-12-17T12:00:00.000Z');
  const saved = {
    status: 'index_signal',
    market: 'US',
    material: { id: 'portland-cement', label: 'Portland cement' },
    indicator: { name: 'Producer Price Index', unit: 'index_points' },
    latest: { period: '2026-11', value: 356.34, preliminary: true },
    source: {
      name: 'U.S. Bureau of Labor Statistics',
      url: 'https://data.bls.gov/timeseries/WPU1322',
      retrievedAt: '2026-12-15T12:00:00.000Z',
    },
  };
  const cache = {
    get: async (key, type) => {
      assert.equal(key, 'bls:portland-cement');
      assert.equal(type, 'json');
      return saved;
    },
  };
  const result = await fetchBlsMarketSignal('portland-cement', {
    cache,
    now: () => now,
    fetchImpl: async () => { throw Object.assign(new Error('timeout'), { code: 'bls_unavailable' }); },
  });
  assert.equal(result, saved);
  assert.equal(result.latest.value, 356.34);
});
