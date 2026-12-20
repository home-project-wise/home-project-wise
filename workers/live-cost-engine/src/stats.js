export const MIN_OFFERS_FOR_RANGE = 6;
export const MIN_SELLERS_FOR_RANGE = 3;
export const MAX_SELLER_SHARE_FOR_RANGE = 0.5;

const sorted = (a) => [...a].sort((x, y) => x - y);
export function median(values) {
  const s = sorted(values);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
const round4 = (x) => Math.round(x * 10000) / 10000;
const sellerCounts = (offers) => {
  const counts = new Map();
  for (const offer of offers) {
    const key = String(offer.sellerId || offer.seller || 'unknown').toLowerCase();
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
};
const sellersOf = (offers) => sellerCounts(offers).size;
const maxSellerShare = (offers) => {
  const counts = sellerCounts(offers);
  return offers.length ? Math.max(...counts.values()) / offers.length : 1;
};
const rangeEligible = (offers) => offers.length >= MIN_OFFERS_FOR_RANGE
  && sellersOf(offers) >= MIN_SELLERS_FOR_RANGE
  && maxSellerShare(offers) <= MAX_SELLER_SHARE_FOR_RANGE;

// A market range requires at least six comparable observations, three independent sellers,
// and no seller contributing more than half of the retained sample.
export function summarize(offers) {
  if (offers.length === 0) return { status: 'insufficient_evidence', outliers: [] };
  if (!rangeEligible(offers)) return { status: 'individual_offers', outliers: [] };
  const prices = offers.map((o) => o.unitPrice);
  const med = median(prices);
  const mad = median(prices.map((p) => Math.abs(p - med)));
  const limit = 3 * 1.4826 * mad;
  const kept = mad > 0 ? offers.filter((o) => Math.abs(o.unitPrice - med) <= limit) : offers;
  const outliers = offers.filter((o) => !kept.includes(o));
  if (!rangeEligible(kept)) return { status: 'individual_offers', outliers: [] };
  const kp = kept.map((o) => o.unitPrice);
  return {
    status: 'range', low: Math.min(...kp), high: Math.max(...kp),
    median: round4(median(kp)), mean: round4(kp.reduce((a, b) => a + b, 0) / kp.length),
    offerCount: kept.length, sellerCount: sellersOf(kept), maxSellerShare: round4(maxSellerShare(kept)),
    excludedOutliers: outliers.length, outliers,
  };
}
