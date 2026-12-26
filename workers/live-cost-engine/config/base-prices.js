// Documented base prices for model estimates. Add an entry only with a published absolute price,
// its reference period, and a matching price index for the same material.
export const BASE_PRICES = [
  {
    market: 'US', material: 'portland-cement', value: 160, currency: 'USD', unit: 'metric_tonne',
    specification: 'Portland and blended cement, national average mill unit value, bulk',
    basis: 'Ex-mill value. Excludes delivery, tax and retail margin. Not a bagged retail price.',
    period: '2025', baseIsEstimated: true, indexSeriesId: 'WPU1322',
    publisher: 'U.S. Geological Survey, Mineral Commodity Summaries, February 2026',
    url: 'https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-cement.pdf',
  },
];
