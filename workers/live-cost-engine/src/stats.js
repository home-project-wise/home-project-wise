export const MIN_OFFERS_FOR_RANGE = 5;
export const MIN_SELLERS_FOR_RANGE = 3;

const sorted = (a) => [...a].sort((x, y) => x - y);
export function median(values) {
  const s = sorted(values);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
const round4 = (x) => Math.round(x * 10000) / 10000;
const sellersOf = (offers) => new Set(offers.map((o) => o.seller.toLowerCase())).size;

// Returns { status, ... }. A range is produced ONLY from enough offers across enough distinct sellers.
export function summarize(offers) {
  const n = offers.length;
  if (n === 0) return { status: 'insufficient_evidence', outliers: [] };
  if (n < MIN_OFFERS_FOR_RANGE || sellersOf(offers) < MIN_SELLERS_FOR_RANGE) {
    return { status: 'individual_offers', outliers: [] };
  }
  const prices = offers.map((o) => o.unitPrice);
  const med = median(prices);
  const mad = median(prices.map((p) => Math.abs(p - med)));
  const limit = 3 * 1.4826 * mad;
  const kept = mad > 0 ? offers.filter((o) => Math.abs(o.unitPrice - med) <= limit) : offers;
  const outliers = offers.filter((o) => !kept.includes(o));
  if (kept.length < MIN_OFFERS_FOR_RANGE || sellersOf(kept) < MIN_SELLERS_FOR_RANGE) {
    return { status: 'individual_offers', outliers: [] };
  }
  const kp = kept.map((o) => o.unitPrice);
  return {
    status: 'range',
    low: Math.min(...kp),
    high: Math.max(...kp),
    median: round4(median(kp)),
    mean: round4(kp.reduce((a, b) => a + b, 0) / kp.length),
    offerCount: kept.length,
    sellerCount: sellersOf(kept),
    excludedOutliers: outliers.length,
    outliers,
  };
}
