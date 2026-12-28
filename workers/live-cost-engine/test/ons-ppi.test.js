import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOnsMonths, fetchOnsMarketSignal } from '../src/providers/ons-ppi.js';

const month = (date, value, footnotes = []) => ({ date, value: String(value), footnotes });

test('ONS month normalizer sorts observations and preserves only source-supplied provisional footnotes', () => {
  const rows = normalizeOnsMonths([
    month('2026 NOV', 110, [{ code: 'P' }]),
    month('2025 NOV', 100),
    month('2026 OCT', 109),
    month('2026-13', 999),
    month('2026 SEP', ''),
    { year: '2026', month: 'September', value: '108' },
  ]);
  assert.deepEqual(rows.map((row) => row.period), ['M11', 'M09', 'M10', 'M11']);
  assert.equal(rows.at(-1).year, '2026');
  assert.equal(rows.at(-1).footnotes[0].code, 'P');
  assert.deepEqual(rows.at(-2).footnotes, []);
});

test('ONS adapter fetches free public series data and labels the result as an index, not a retail price', async () => {
  let requested = '';
  let headers;
  const result = await fetchOnsMarketSignal('portland-cement', {
    fetchImpl: async (url, options) => {
      requested = String(url);
      headers = options.headers;
      return {
        status: 200,
        json: async () => ({
          months: [month('2025 NOV', 100), month('2026 OCT', 109), month('2026 NOV', 110)],
        }),
      };
    },
  });
  assert.match(requested, /api\.beta\.ons\.gov\.uk\/v1\/data\?uri=/);
  assert.match(requested, /ew6i/);
  assert.match(headers['user-agent'], /HomeProjectWiseLiveCostEngine/);
  assert.equal(result.status, 'index_signal');
  assert.equal(result.market, 'GB');
  assert.equal(result.indicator.seriesId, 'EW6I');
  assert.equal(result.indicator.unit, 'index_points');
  assert.equal(result.latest.period, '2026-11');
  assert.equal(result.latest.value, 110);
  assert.equal(result.latest.preliminary, false);
  assert.equal(result.monthOverMonthPercent, 0.92);
  assert.equal(result.yearOverYearPercent, 10);
  assert.equal(result.range, undefined);
  assert.match(result.disclosure, /not a retail price/);
});

test('ONS adapter marks an observation provisional only when the API supplies the P footnote', async () => {
  const result = await fetchOnsMarketSignal('portland-cement', {
    fetchImpl: async () => ({
      status: 200,
      json: async () => ({
        months: [month('2026 OCT', 109), month('2026 NOV', 110, [{ code: 'P' }])],
      }),
    }),
  });
  assert.equal(result.latest.preliminary, true);
  assert.equal(result.history.at(-2).preliminary, false);
});

test('ONS adapter maps only documented material indexes and labels proxies explicitly', async () => {
  const ids = [];
  for (const material of ['portland-cement', 'concrete-mix', 'drywall-sheet', 'osb-sheet', 'lumber-2x4']) {
    const result = await fetchOnsMarketSignal(material, {
      fetchImpl: async (url) => {
        ids.push(String(url));
        return { status: 200, json: async () => ({ months: [month('2026 OCT', 109), month('2026 NOV', 110)] }) };
      },
    });
    assert.equal(result.status, 'index_signal');
  }
  assert.ok(ids.some((url) => url.includes('ew6i')));
  assert.ok(ids.some((url) => url.includes('ew6k')));
  assert.ok(ids.some((url) => url.includes('ew6l')));
  assert.ok(ids.some((url) => url.includes('errf')));
  assert.ok(ids.some((url) => url.includes('g2zt')));
  assert.equal((await fetchOnsMarketSignal('not-a-material')).status, 'invalid_material');
});

test('ONS adapter fails closed on unavailable or malformed data', async () => {
  await assert.rejects(() => fetchOnsMarketSignal('portland-cement', {
    fetchImpl: async () => ({ status: 503 }),
  }), { code: 'ons_unavailable' });
  const empty = await fetchOnsMarketSignal('portland-cement', {
    fetchImpl: async () => ({ status: 200, json: async () => ({ months: [] }) }),
  });
  assert.equal(empty.status, 'signal_unavailable');
});
