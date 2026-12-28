// Import unit value = total customs value / total quantity. A national border benchmark,
// never a retail price and never part of the offer range.
// All values are per metric tonne of net mass: supplementary units (m2, m3) are missing or inconsistent in the sources.
export const TRADE_MATERIALS = {
  'portland-cement': { codes: ['252329'], bounds: [30, 600], proxy: false },
  'concrete-mix': { codes: ['382450'], bounds: [30, 3000], proxy: true },
  'drywall-sheet': { codes: ['680911'], bounds: [80, 1500], proxy: false },
  'osb-sheet': { codes: ['441012'], bounds: [100, 1500], proxy: false },
  'lumber-2x4': { codes: ['440711', '440712', '440713', '440714'], bounds: [100, 2000], proxy: true },
};

export function unitValue(material, rows) {
  const spec = TRADE_MATERIALS[material];
  // A code counts only when both its value and its quantity are published.
  const usable = rows.filter((r) => r.value > 0 && r.tonnes > 0);
  const allValue = rows.reduce((s, r) => s + Math.max(r.value, 0), 0);
  const value = usable.reduce((s, r) => s + r.value, 0);
  if (!usable.length || value / allValue < 0.8) return null;
  const perUnit = value / usable.reduce((s, r) => s + r.tonnes, 0);
  if (perUnit < spec.bounds[0] || perUnit > spec.bounds[1]) return null;
  return { value: Math.round(perUnit * 100) / 100, unit: 'metric_tonne', codes: usable.map((r) => r.code), proxy: spec.proxy };
}

export function benchmarkFor(market, material, table, now = new Date()) {
  const row = table.find((r) => r.market === market && r.material === material);
  if (!row || now.getUTCFullYear() - row.year > 2) return { status: 'insufficient_evidence', reason: row ? 'data_too_old' : 'no_benchmark', confidence: 'none' };
  const source = market === 'GB'
    ? { publisher: 'HM Revenue & Customs, UK Trade Info (Open Government Licence)', url: 'https://www.uktradeinfo.com' }
    : { publisher: 'Eurostat Comext DS-045409', url: 'https://ec.europa.eu/eurostat/web/international-trade-in-goods' };
  return {
    status: 'benchmark', evidenceType: 'trade_unit_value', label: 'Import value benchmark, not a retail price',
    market, material, currency: row.currency, unit: row.unit, value: row.value, period: String(row.year),
    hsCodes: row.codes, confidence: 'low', proxy: row.proxy, source,
    disclosure: 'Average customs value of imports, not a retail price. Excludes domestic distribution, VAT and retail margin.' + (row.proxy ? ' The customs category is broader than this material.' : ''),
  };
}
