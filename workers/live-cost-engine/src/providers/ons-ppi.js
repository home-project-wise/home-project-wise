// UK Office for National Statistics Producer Price Index signals.
// These are producer-price indexes, never retail prices or unit-price offers.
import { getMaterial } from '../catalog.js';
import { summarizeIndex } from './bls-ppi.js';

const SERIES = {
  'portland-cement': {
    id: 'EW6I',
    uri: '/economy/inflationandpriceindices/timeseries/ew6i/ppi',
    label: 'Cement (domestic output)',
    scope: 'UK domestic producer prices',
    kind: 'output',
  },
  'concrete-mix': {
    id: 'EW6K',
    uri: '/economy/inflationandpriceindices/timeseries/ew6k/ppi',
    label: 'Concrete products for construction purposes (industry-level proxy; not bagged concrete mix)',
    scope: 'UK domestic producer prices',
    kind: 'output',
  },
  'drywall-sheet': {
    id: 'EW6L',
    uri: '/economy/inflationandpriceindices/timeseries/ew6l/ppi',
    label: 'Plaster products for construction purposes (industry-level proxy for plasterboard)',
    scope: 'UK domestic producer prices',
    kind: 'output',
  },
  'osb-sheet': {
    id: 'ERRF',
    uri: '/economy/inflationandpriceindices/timeseries/errf/ppi',
    label: 'Imported veneer sheets and wood-based panels (industry-level proxy; not OSB-only)',
    scope: 'UK import prices',
    kind: 'import',
  },
  'lumber-2x4': {
    id: 'G2ZT',
    uri: '/economy/inflationandpriceindices/timeseries/g2zt/ppi',
    label: 'Wood, sawn and planed (industry-level proxy for framing lumber)',
    scope: 'UK domestic producer prices',
    kind: 'output',
  },
};

const API = 'https://api.beta.ons.gov.uk/v1/data?uri=';
const MONTHS = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' };

export function normalizeOnsMonths(months) {
  const normalized = [];
  for (const point of Array.isArray(months) ? months : []) {
    const date = String(point?.date || '').trim().toUpperCase();
    let match = /^(\d{4})[ -](JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)$/.exec(date);
    if (!match) match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(date);
    if (!match && point?.year && point?.month) {
      const monthName = String(point.month).slice(0, 3).toUpperCase();
      const month = MONTHS[monthName] || String(point.month).padStart(2, '0');
      if (/^(0[1-9]|1[0-2])$/.test(month)) match = [date, String(point.year), month];
    }
    if (!match) continue;
    const year = match[1];
    const month = MONTHS[match[2]] || match[2];
    const value = Number(point.value);
    if (!/^(0[1-9]|1[0-2])$/.test(month) || !Number.isFinite(value) || value <= 0) continue;
    const footnotes = Array.isArray(point.footnotes)
      ? point.footnotes.filter((footnote) => footnote && typeof footnote.code === 'string').map((footnote) => ({ code: footnote.code }))
      : [];
    normalized.push({ year, period: 'M' + month, value: String(value), footnotes });
  }
  normalized.sort((a, b) => (a.year + a.period).localeCompare(b.year + b.period));
  return normalized;
}

export async function fetchOnsMarketSignal(materialId, { fetchImpl = globalThis.fetch } = {}) {
  const material = getMaterial(materialId);
  if (!material) return { status: 'invalid_material' };
  const source = SERIES[materialId];
  if (!source) return { status: 'signal_unavailable', reason: 'no_mapped_public_index' };
  const uri = encodeURIComponent(source.uri);
  const response = await fetchImpl(API + uri, {
    headers: {
      accept: 'application/json',
      'user-agent': 'HomeProjectWiseLiveCostEngine/1.0 (+https://github.com/home-project-wise/home-project-wise/issues)',
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!response || response.status !== 200) throw Object.assign(new Error('ons_unavailable'), { code: 'ons_unavailable' });
  const payload = await response.json();
  const observations = normalizeOnsMonths(payload.months);
  const summary = summarizeIndex(observations);
  if (!summary) return { status: 'signal_unavailable', reason: 'no_observations' };
  return {
    status: 'index_signal',
    market: 'GB',
    material: { id: material.id, label: material.label },
    indicator: {
      name: source.kind === 'import' ? 'Import Producer Price Index' : 'Producer Price Index',
      seriesId: source.id,
      seriesLabel: source.label,
      publicLabel: source.label,
      unit: 'index_points',
      scope: source.scope,
      base: '2015=100',
    },
    ...summary,
    source: { name: 'UK Office for National Statistics', url: 'https://www.ons.gov.uk' + source.uri, retrievedAt: new Date().toISOString() },
    disclosure: 'This is a UK producer-price index, not a retail price, local quote, or unit-price range. ' + source.label + '. Only provisional flags supplied by the ONS series are propagated; no provisional status is inferred from recency. ONS states the latest 12 months may be revised, and its accredited official-statistics status is suspended pending compliance review.',
  };
}
