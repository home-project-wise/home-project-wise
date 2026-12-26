import { getMaterial } from './catalog.js';
import { normalizeOffer, dedupe } from './offers.js';
import { summarize, MIN_OFFERS_FOR_RANGE, MIN_SELLERS_FOR_RANGE } from './stats.js';
import { MARKETS } from '../config/markets.js';

const SPEC_RULES = {
  thickness: /^\d{1,2}\/\d{1,2}$/,
  pack_lb: /^\d{1,3}(?:\.\d{1,2})?$/,
  length_ft: /^\d{1,2}(?:\.\d{1,2})?$/,
  thickness_mm: /^\d{1,2}(?:\.\d{1,2})?$/,
  pack_kg: /^\d{1,3}(?:\.\d{1,2})?$/,
  length_m: /^\d{1,2}(?:\.\d{1,2})?$/,
};
export const DEFAULT_RADIUS_MI = 25;
export const MAX_RADIUS_MI = 100;

export function validateRequest(q = {}, markets = MARKETS) {
  const errors = [];
  const market = Object.hasOwn(markets, String(q.market ?? 'US')) ? markets[String(q.market ?? 'US')] : null;
  if (!market || market.enabled !== true) errors.push('unsupported_market');
  const material = getMaterial(q.material);
  if (!material) errors.push('unknown_material');
  const zip = String(q.zip ?? '').trim();
  if (market && !market.postal.test(zip)) errors.push(market.postalError);
  const scope = q.scope == null || q.scope === '' ? 'national' : String(q.scope);
  if (scope !== 'national' && scope !== 'local') errors.push('invalid_scope');
  let radiusMi = DEFAULT_RADIUS_MI;
  if (q.radius_mi != null && q.radius_mi !== '') {
    radiusMi = Number(q.radius_mi);
    if (!Number.isFinite(radiusMi) || radiusMi < 1 || radiusMi > MAX_RADIUS_MI) errors.push('invalid_radius');
  }
  const spec = {};
  for (const [k, re] of Object.entries(SPEC_RULES)) {
    if (q[k] == null || q[k] === '') continue;
    if (!re.test(String(q[k]))) errors.push(`invalid_${k}`);
    else spec[k] = String(q[k]);
  }
  if (market?.id === 'GB' && (spec.pack_lb || spec.thickness || spec.length_ft)) errors.push('imperial_spec_not_supported_for_market');
  if (market?.id === 'US' && (spec.pack_kg || spec.thickness_mm || spec.length_m)) errors.push('metric_spec_not_supported_for_market');
  return { ok: errors.length === 0, errors, value: { material, zip, spec, market, scope, radiusMi } };
}

export function redact(text, secrets = []) {
  let out = String(text ?? '');
  for (const s of secrets) if (s && s.length >= 6) out = out.split(s).join('[redacted]');
  return out;
}

const NATIONAL_DISCLOSURE = 'National market estimate; actual local prices and availability may differ.';
const common = (market) => [
  `Prices are read from the cited sources at the times shown. ${market.taxPolicy === 'include_tax' ? 'Tax-inclusive' : 'Pre-tax'} and excluding delivery.`,
  'Search snippets are never used as prices; only source-backed offers count.',
];

const bump = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

export async function getPrices(request, { providers, now = () => new Date(), maxAgeHours = 24, mode = 'mock', secrets = [], markets = MARKETS, locator = null }) {
  const v = validateRequest(request, markets);
  if (!v.ok) return { status: 'invalid_request', errors: v.errors };
  const { material, zip, spec, market, scope, radiusMi } = v.value;
  const at = now();

  const base = {
    mode,
    market: market.id,
    currency: market.currency,
    material: { id: material.id, label: material.label },
    unit: market.id === 'GB' && material.metricUnit && (spec.pack_kg || spec.thickness_mm || spec.length_m) ? material.metricUnit : material.unit,
    requestedZip: zip,
    marketScope: scope === 'local' ? 'zip_radius' : 'national_online',
    locationApplied: scope === 'local',
    radiusMi: scope === 'local' ? radiusMi : undefined,
    spec,
    retrievedAt: at.toISOString(),
    thresholds: { minOffersForRange: MIN_OFFERS_FOR_RANGE, minSellersForRange: MIN_SELLERS_FOR_RANGE },
    basisDisclosure: market.taxPolicy === 'exclude_tax'
      ? 'Prices exclude sales tax; delivery is excluded from the material price.'
      : market.taxPolicy === 'include_tax'
        ? 'Prices include applicable VAT or sales tax; delivery is excluded from the material price.'
        : 'Tax treatment follows the observed offer; delivery is excluded from the material price.',
  };

  // Local pricing requires real store resolution. Never silently downgrade to national.
  let stores = null;
  if (scope === 'local') {
    const unavailable = (reason) => ({ ...base, status: 'local_unavailable', reason, offers: [], disclosures: common(market),
      note: 'Local store pricing is not available for this request. No price is shown. Request scope=national for clearly labelled national prices.' });
    if (!locator) return unavailable('no_store_locator');
    try { stores = await locator(zip, radiusMi); } catch { return unavailable('store_locator_failed'); }
    if (!Array.isArray(stores) || stores.length === 0) return unavailable('no_stores_in_radius');
  }

  const registry = new Map();
  for (const p of providers) for (const s of p.sellers || []) registry.set(s.id, s);
  const storeKeys = stores ? new Set(stores.map((s) => `${s.sellerId}|${s.storeId}`)) : null;

  const rawOffers = [];
  const issues = {};
  const providerErrors = [];
  for (const p of providers) {
    try {
      const r = await p.find({ material: material.id, zip, spec }, { now: at, stores, scope, radiusMi, market: market.id });
      for (const seller of r.sellers || []) registry.set(seller.id, seller);
      rawOffers.push(...(r.offers || []));
      for (const i of r.issues || []) bump(issues, i.reason);
    } catch (e) {
      providerErrors.push({ provider: p.name, code: (e && e.code) || 'provider_failed', retryAfterMs: Number.isFinite(e?.retryAfterMs) ? e.retryAfterMs : undefined });
    }
  }

  const rejected = {};
  const accepted = [];
  for (const raw of rawOffers) {
    const r = normalizeOffer(raw, material, { now: at, maxAgeHours, spec, market, sellers: registry });
    if (!r.ok) { bump(rejected, r.reason); continue; }
    const o = r.offer;
    if (scope === 'national') {
      if (o.scope.kind !== 'national_online') { bump(rejected, 'scope_mismatch'); continue; }
    } else {
      if (o.scope.kind !== 'store') { bump(rejected, 'scope_mismatch'); continue; }
      if (!storeKeys.has(`${o.sellerId}|${o.scope.storeId}`)) { bump(rejected, 'store_not_in_radius'); continue; }
    }
    accepted.push(o);
  }
  const dd = dedupe(accepted);
  if (dd.duplicates) rejected.duplicate_offer = dd.duplicates;

  const out0 = {
    ...base,
    synthetic: dd.offers.some((o) => o.synthetic),
    rejected,
    issues,
    providerErrors,
    disclosures: [scope === 'local' ? `Local market estimate within ${radiusMi} miles.` : NATIONAL_DISCLOSURE, ...common(market)],
    storesInRadius: stores ? stores.length : undefined,
  };

  if (dd.offers.length === 0 && providerErrors.length === providers.length && providers.length > 0) {
    const limited = providerErrors.every((e) => e.code === 'rate_limited');
    return { ...out0, status: limited ? 'rate_limited' : 'provider_error', offers: [] };
  }

  const s = summarize(dd.offers);
  const offers = [...dd.offers].sort((a, b) => a.unitPrice - b.unitPrice).map((o) => ({ ...o, outlier: s.outliers.includes(o) || undefined }));
  const out = { ...out0, status: s.status, offers };
  if (s.status === 'range') {
    const kept = dd.offers.filter((o) => !s.outliers.includes(o));
    const newest = Math.max(...kept.map((o) => Date.parse(o.sourceUpdatedAt || o.retrievedAt)));
    out.range = { low: s.low, high: s.high, median: s.median, mean: s.mean, offerCount: s.offerCount, sellerCount: s.sellerCount,
      excludedOutliers: s.excludedOutliers, perUnit: offers[0]?.unit || material.unit, newestSourceTimestamp: new Date(newest).toISOString() };
  }
  if (s.status === 'individual_offers') out.note = `Fewer than ${MIN_OFFERS_FOR_RANGE} comparable offers or ${MIN_SELLERS_FOR_RANGE} sellers: showing individual offers, no range.`;
  if (s.status === 'insufficient_evidence') out.note = 'No verified comparable offers were found. No price is shown.';
  return out;
}
