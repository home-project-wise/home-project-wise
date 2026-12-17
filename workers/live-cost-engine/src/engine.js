import { getMaterial } from './catalog.js';
import { normalizeOffer, dedupe } from './offers.js';
import { summarize, MIN_OFFERS_FOR_RANGE, MIN_SELLERS_FOR_RANGE } from './stats.js';
import { MARKETS } from '../config/markets.js';

const SPEC_RULES = { thickness: /^\d{1,2}\/\d{1,2}$/, pack_lb: /^\d{1,3}(\.\d{1,2})?$/, length_ft: /^\d{1,2}(\.\d{1,2})?$/ };

export function validateRequest(q = {}, markets = MARKETS) {
  const errors = [];
  const market = Object.hasOwn(markets, String(q.market ?? 'US')) ? markets[String(q.market ?? 'US')] : null;
  if (!market || market.enabled !== true) errors.push('unsupported_market');
  const material = getMaterial(q.material);
  if (!material) errors.push('unknown_material');
  const zip = String(q.zip ?? '').trim();
  if (market && !market.postal.test(zip)) errors.push(market.postalError);
  const spec = {};
  for (const [k, re] of Object.entries(SPEC_RULES)) {
    if (q[k] == null || q[k] === '') continue;
    if (!re.test(String(q[k]))) errors.push(`invalid_${k}`);
    else spec[k] = String(q[k]);
  }
  return { ok: errors.length === 0, errors, value: { material, zip, spec, market } };
}

export function redact(text, secrets = []) {
  let out = String(text ?? '');
  for (const s of secrets) if (s && s.length >= 6) out = out.split(s).join('[redacted]');
  return out;
}

const DISCLOSURES = [
  'Prices are online listing prices read from the linked pages at the retrieval time shown.',
  'Pre-tax and excluding delivery. Local store price and stock may differ.',
  'Search snippets are never used as prices; only opened and parsed pages count.',
];

export async function getPrices(request, { providers, now = () => new Date(), maxAgeHours = 24, mode = 'mock', secrets = [], markets = MARKETS }) {
  const v = validateRequest(request, markets);
  if (!v.ok) return { status: 'invalid_request', errors: v.errors };
  const { material, zip, spec, market } = v.value;
  const at = now();
  const rawOffers = [];
  const issueCounts = {};
  const providerErrors = [];

  for (const p of providers) {
    try {
      const r = await p.find({ material: material.id, zip, spec }, { now: at });
      rawOffers.push(...(r.offers || []));
      for (const i of r.issues || []) issueCounts[i.reason] = (issueCounts[i.reason] || 0) + 1;
    } catch (e) {
      providerErrors.push({ provider: p.name, code: (e && e.code) || 'provider_failed' });
    }
  }

  const rejected = {};
  const accepted = [];
  for (const raw of rawOffers) {
    const r = normalizeOffer(raw, material, { now: at, maxAgeHours, spec, market });
    if (r.ok) accepted.push(r.offer);
    else rejected[r.reason] = (rejected[r.reason] || 0) + 1;
  }
  const dd = dedupe(accepted);
  if (dd.duplicates) rejected.duplicate_offer = dd.duplicates;

  const base = {
    mode,
    market: market.id,
    currency: market.currency,
    synthetic: dd.offers.some((o) => o.synthetic),
    material: { id: material.id, label: material.label },
    unit: material.unit,
    zip,
    spec,
    retrievedAt: at.toISOString(),
    rejected,
    issues: issueCounts,
    providerErrors,
    disclosures: DISCLOSURES,
    thresholds: { minOffersForRange: MIN_OFFERS_FOR_RANGE, minSellersForRange: MIN_SELLERS_FOR_RANGE },
  };

  if (dd.offers.length === 0 && providerErrors.length === providers.length && providers.length > 0) {
    const limited = providerErrors.every((e) => e.code === 'rate_limited');
    return { ...base, status: limited ? 'rate_limited' : 'provider_error', offers: [] };
  }

  const s = summarize(dd.offers);
  const sortedOffers = [...dd.offers].sort((a, b) => a.unitPrice - b.unitPrice)
    .map((o) => ({ ...o, outlier: s.outliers.includes(o) || undefined }));
  const out = { ...base, status: s.status, offers: sortedOffers };
  if (s.status === 'range') {
    out.range = { low: s.low, high: s.high, median: s.median, mean: s.mean, offerCount: s.offerCount, sellerCount: s.sellerCount, excludedOutliers: s.excludedOutliers, perUnit: material.unit };
  }
  if (s.status === 'individual_offers') out.note = `Fewer than ${MIN_OFFERS_FOR_RANGE} comparable offers or ${MIN_SELLERS_FOR_RANGE} sellers: showing individual offers, no range.`;
  if (s.status === 'insufficient_evidence') out.note = 'No verified comparable offers were found. No price is shown.';
  return out;
}
