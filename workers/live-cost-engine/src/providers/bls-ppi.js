// Public U.S. Bureau of Labor Statistics Producer Price Index signals.
// These are producer-price INDEXES, not retail prices or consumer price quotes.
// Never convert an index point into a dollar offer or feed it to the range engine.
import { getMaterial } from '../catalog.js';

const SERIES = {
  'portland-cement': { id: 'WPU1322', label: 'Portland cement', scope: 'US national producer prices' },
  'drywall-sheet': { id: 'WPU137', label: 'Gypsum products (industry-level proxy)', scope: 'US national producer prices' },
  'lumber-2x4': { id: 'WPU081106013', label: 'Softwood dressed 2-inch lumber (industry-level proxy)', scope: 'US national producer prices' },
  'ready-mix-concrete': { id: 'WPU1333', label: 'Ready-mix concrete (producer-price proxy; not bagged concrete mix)', scope: 'US national producer prices' },
};
const API = 'https://api.bls.gov/publicAPI/v2/timeseries/data/';
// BLS can respond slowly under public, unauthenticated access. Keep the timeout
// bounded, but leave enough room for a slow monthly-series response in Workers.
const BLS_TIMEOUT_MS = 30_000;

function parseMonth(point) {
  if (!/^M(?:0[1-9]|1[0-2])$/.test(point.period || '') || !/^\\d{4}$/.test(point.year || '')) return null;
  const value = Number(point.value);
  if (!Number.isFinite(value) || value <= 0) return null;
  return { period: `${point.year}-${point.period.slice(1)}`, value, preliminary: (point.footnotes || []).some((f) => f.code === 'P') };
}

export function summarizeIndex(points) {
  const byPeriod = new Map();
  for (const point of points || []) {
    const parsed = parseMonth(point);
    if (parsed) byPeriod.set(parsed.period, parsed);
  }
  const observations = [...byPeriod.values()].sort((a, b) => a.period.localeCompare(b.period));
  if (!observations.length) return null;
  const latest = observations.at(-1);
  const previous = observations.length > 1 ? observations.at(-2) : null;
  const yearAgo = observations.find((p) => p.period === `${Number(latest.period.slice(0, 4)) - 1}${latest.period.slice(4)}`);
  const change = (base) => base ? Math.round(((latest.value / base.value) - 1) * 10000) / 100 : null;
  return {
    latest,
    monthOverMonthPercent: change(previous),
    yearOverYearPercent: change(yearAgo),
    observations: observations.length,
    history: observations.slice(-24),
  };
}

const FRESH_MS = 24 * 3_600_000; // PPI is monthly: one BLS request per series per day is enough.
const KEEP_SECONDS = 7 * 24 * 3600; // fallback window when BLS refuses a refresh

export async function fetchBlsMarketSignal(materialId, { fetchImpl = globalThis.fetch, cache, apiKey, now = Date.now } = {}) {
  const material = getMaterial(materialId);
  // Own keys only: names such as "constructor" must never reach the BLS request.
  const source = Object.hasOwn(SERIES, materialId) ? SERIES[materialId] : null;
  if (!source) {
    return material ? { status: 'signal_unavailable', reason: 'no_mapped_public_index' } : { status: 'invalid_material' };
  }
  // Benchmark-only IDs (ready-mix) intentionally live outside the retail material catalogue.
  const key = `bls:${materialId}`;
  let saved = null;
  try { saved = (await cache?.get(key, 'json')) || null; } catch {}
  if (saved && now() - Date.parse(saved.source.retrievedAt) < FRESH_MS) return saved;
  try {
    const signal = await requestSignal(materialId, material, source, fetchImpl, apiKey, now);
    if (signal.status === 'index_signal') {
      try { await cache?.put(key, JSON.stringify(signal), { expirationTtl: KEEP_SECONDS }); } catch {}
    }
    return signal;
  } catch (error) {
    // source.retrievedAt still tells the reader how old this copy is.
    if (saved) return saved;
    throw error;
  }
}

async function requestSignal(materialId, material, source, fetchImpl, apiKey, now) {
  const query = apiKey ? `?registrationkey=${encodeURIComponent(apiKey)}` : '';
  const response = await fetchImpl(`${API}${source.id}${query}`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(BLS_TIMEOUT_MS),
  });
  if (!response || response.status !== 200) console.warn('bls_http_error', source.id, response?.status);
  if (!response || response.status !== 200) throw Object.assign(new Error('bls_unavailable'), { code: 'bls_unavailable' });
  const payload = await response.json();
  if (payload.status !== 'REQUEST_SUCCEEDED') {
    const detail = [payload.status, ...(payload.message || [])].join(' | ');
    console.warn('bls_rejected', source.id, (apiKey ? detail.replaceAll(apiKey, '[key]') : detail).slice(0, 300));
  }
  if (payload.status !== 'REQUEST_SUCCEEDED') throw Object.assign(new Error('bls_response_invalid'), { code: 'bls_response_invalid' });
  const series = payload.Results?.series?.find((s) => s.seriesID === source.id);
  const summary = summarizeIndex(series?.data);
  if (!summary) return { status: 'signal_unavailable', reason: 'no_observations' };
  return {
    status: 'index_signal',
    market: 'US',
    material: { id: materialId, label: material ? material.label : source.label },
    indicator: { name: 'Producer Price Index', seriesId: source.id, seriesLabel: source.label, unit: 'index_points', scope: source.scope },
    ...summary,
    source: { name: 'U.S. Bureau of Labor Statistics', url: `https://data.bls.gov/timeseries/${source.id}`, retrievedAt: new Date(now()).toISOString() },
    disclosure: 'This is a national producer-price index trend, not a retail price, local quote, or material price range. It is shown as market context only.',
  };
}
