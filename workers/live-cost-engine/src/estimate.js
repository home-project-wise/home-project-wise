// Model estimate = published base price x movement of one index series since the base year.
// Returns insufficient_evidence rather than filling any gap.
import { BASE_PRICES } from '../config/base-prices.js';

const MAX_INDEX_AGE_MONTHS = 6;
const MAX_BASE_AGE_YEARS = 2;
const none = (reason) => ({ status: 'insufficient_evidence', reason, confidence: 'none' });

export const findBasePrice = (market, material, table = BASE_PRICES) =>
  table.find((b) => b.market === market && b.material === material) || null;

export function estimatePrice({ base, signal, now = new Date() }) {
  if (!base) return none('no_base_price');
  if (!(base.value > 0) || !/^\d{4}$/.test(base.period || '') || !base.url) return none('invalid_base_price');
  if (signal?.status !== 'index_signal' || signal.market !== base.market) return none('no_index_signal');
  if (signal.material?.id !== base.material || signal.indicator?.seriesId !== base.indexSeriesId) return none('index_mapping_mismatch');
  const baseYear = Number(base.period);
  if (baseYear > now.getUTCFullYear()) return none('invalid_base_price');
  if (now.getUTCFullYear() - baseYear > MAX_BASE_AGE_YEARS) return none('base_price_too_old');

  const baseMonths = (signal.history || []).filter((p) =>
    new RegExp('^' + base.period + '-(0[1-9]|1[0-2])
  const age = (now.getUTCFullYear() - year) * 12 + (now.getUTCMonth() + 1 - month);
  if (age < 0 || age > MAX_INDEX_AGE_MONTHS) return none('index_stale');

  const baseIndex = baseMonths.reduce((sum, p) => sum + p.value, 0) / 12;
  const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
  return {
    status: 'estimate', evidenceType: 'model_estimate', label: 'Reference estimate',
    market: base.market, material: base.material, currency: base.currency, unit: base.unit,
    value: round(base.value * (latest.value / baseIndex)),
    specification: base.specification, basis: base.basis, confidence: 'low',
    method: {
      formula: 'basePrice x (latestIndex / basePeriodAverageIndex)',
      basePrice: base.value, basePeriod: base.period, baseIsEstimated: Boolean(base.baseIsEstimated),
      seriesId: base.indexSeriesId, baseIndex: round(baseIndex, 3), latestIndex: latest.value,
      latestPeriod: latest.period, latestPreliminary: Boolean(latest.preliminary),
    },
    source: { publisher: base.publisher, url: base.url },
    disclosure: 'A modelled national reference, not an observed price or a local quote. ' + base.basis,
  };
}
).test(p.period || '') && Number.isFinite(p.value) && p.value > 0);
  if (new Set(baseMonths.map((p) => p.period)).size !== 12) return none('incomplete_base_period_index');

  const latest = signal.latest;
  if (!latest || !Number.isFinite(latest.value) || !(latest.value > 0)) return none('no_index_signal');
  if (!/^\\d{4}-(0[1-9]|1[0-2])$/.test(latest.period || '')) return none('invalid_index_period');
  const [year, month] = latest.period.split('-').map(Number);
  const age = (now.getUTCFullYear() - year) * 12 + (now.getUTCMonth() + 1 - month);
  if (age < 0 || age > MAX_INDEX_AGE_MONTHS) return none('index_stale');

  const baseIndex = baseMonths.reduce((sum, p) => sum + p.value, 0) / 12;
  const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
  return {
    status: 'estimate', evidenceType: 'model_estimate', label: 'Reference estimate',
    market: base.market, material: base.material, currency: base.currency, unit: base.unit,
    value: round(base.value * (latest.value / baseIndex)),
    specification: base.specification, basis: base.basis, confidence: 'low',
    method: {
      formula: 'basePrice x (latestIndex / basePeriodAverageIndex)',
      basePrice: base.value, basePeriod: base.period, baseIsEstimated: Boolean(base.baseIsEstimated),
      seriesId: base.indexSeriesId, baseIndex: round(baseIndex, 3), latestIndex: latest.value,
      latestPeriod: latest.period, latestPreliminary: Boolean(latest.preliminary),
    },
    source: { publisher: base.publisher, url: base.url },
    disclosure: 'A modelled national reference, not an observed price or a local quote. ' + base.basis,
  };
}
