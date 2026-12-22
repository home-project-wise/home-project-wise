import { parsePrice, round4 } from './units.js';

const reject = (reason) => ({ ok: false, reason });
const ACCEPT_AVAILABILITY = new Set(['in_stock', 'limited_stock']);
const SOURCE_TYPES = new Set(['feed', 'partner_api', 'merchant_page_jsonld', 'search_api_observed', 'mock']);

export const hostMatches = (host, hosts) => hosts.some((h) => host === h || host.endsWith(`.${h}`));

function ts(value) {
  const t = Date.parse(value);
  return Number.isFinite(t) ? t : null;
}

// Every comparable fact must be source-backed. "Missing" is UNKNOWN, never assumed false.
export function normalizeOffer(raw, material, { now, maxAgeHours = 24, spec = {}, market, sellers = new Map() }) {
  if (!raw || typeof raw !== 'object') return reject('malformed_offer');
  if (!SOURCE_TYPES.has(raw.sourceType)) return reject('unverified_offer');
  const price = parsePrice(raw.price);
  if (price == null) return reject('malformed_price');
  if (raw.currency !== market.currency) return reject('currency_mismatch');
  const retailerPage = raw.sourceType === 'merchant_page_jsonld';
  const livePageObservation = retailerPage || raw.sourceType === 'search_api_observed';

  const seller = sellers.get(raw.sellerId);
  if (!seller) return reject('unknown_seller');
  // Page-fetch freshness is valid only for merchants whose terms explicitly permit this collection.
  if ((retailerPage || raw.sourceType === 'search_api_observed') && (seller.termsReviewed !== true || seller.automatedUseAllowed !== true)) return reject('merchant_terms_not_eligible');
  let url;
  try { url = new URL(raw.url); } catch { return reject('malformed_url'); }
  if (url.protocol !== 'https:') return reject('insecure_url');
  if (!hostMatches(url.hostname.toLowerCase(), seller.hosts)) return reject('host_mismatch');

  const productId = typeof raw.productId === 'string' ? raw.productId.trim() : '';
  if (productId.length < 3 || productId.length > 64) return reject('missing_product_id');

  const retrieved = ts(raw.retrievedAt);
  if (retrieved == null) return reject('malformed_timestamp');
  if (retrieved > now.getTime() + 60_000) return reject('future_timestamp');
  if (now.getTime() - retrieved > maxAgeHours * 3_600_000) return reject('stale_offer');

  // Prefer a retailer-supplied price timestamp/validity date. When absent, a fresh fetch of
  // the retailer's own Product/Offer page is accepted as a time-stamped price observation.
  const srcRaw = raw.sourceUpdatedAt;
  const validRaw = raw.priceValidUntil;
  if (validRaw) {
    const pv = ts(validRaw);
    if (pv != null && pv < now.getTime()) return reject('expired_offer');
  }
  if (srcRaw) {
    const s = ts(srcRaw);
    if (s == null) return reject('malformed_timestamp');
    if (s > now.getTime() + 60_000) return reject('future_timestamp');
    if (now.getTime() - s > maxAgeHours * 3_600_000) return reject('stale_offer');
  } else if (!(validRaw && ts(validRaw) != null) && !livePageObservation) {
    // A live fetch of the retailer's own Product/Offer page is itself a timestamped
    // observation of the displayed price. retrievedAt above is freshness-gated.
    return reject('freshness_unproven');
  }

  if (!ACCEPT_AVAILABILITY.has(raw.availability)) {
    return reject(raw.availability === 'out_of_stock' || raw.availability === 'discontinued' ? 'unavailable' : 'availability_unknown');
  }

  // US shelf-price policy is configured as pre-sales-tax. A Product/Offer price is the
  // item price; delivery is separate unless the page explicitly says otherwise.
  const taxBasis = raw.taxBasis || (livePageObservation && market.taxPolicy === 'exclude_tax' ? 'excluded' : undefined);
  const deliveryBasis = raw.deliveryBasis || (livePageObservation && market.itemPriceExcludesDelivery === true ? 'excluded' : undefined);
  if (taxBasis !== 'excluded' && taxBasis !== 'included') return reject('tax_basis_unknown');
  if (market.taxPolicy === 'exclude_tax' && taxBasis !== 'excluded') return reject('tax_basis_mismatch');
  if (market.taxPolicy === 'include_tax' && taxBasis !== 'included') return reject('tax_basis_mismatch');
  if (!['excluded', 'included', 'not_applicable'].includes(deliveryBasis)) return reject('delivery_basis_unknown');
  if (deliveryBasis === 'included') return reject('delivery_basis_mismatch');

  const kind = raw.scope && raw.scope.kind;
  if (kind !== 'national_online' && kind !== 'store') return reject('scope_unknown');
  if (kind === 'store' && !(typeof raw.scope.storeId === 'string' && raw.scope.storeId.trim())) return reject('scope_unknown');

  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 200) : '';
  if (!title) return reject('missing_title');
  const q = material.quantity(title, spec, market);
  if (q.error) return reject(q.error);
  const unitPrice = round4(price / q.qty);
  const sanity = market.id === 'GB' && material.metricSanity ? material.metricSanity : material.sanity;
  if (unitPrice < sanity.min || unitPrice > sanity.max) return reject('implausible_unit_price');

  return {
    ok: true,
    offer: {
      seller: seller.label,
      sellerId: raw.sellerId,
      productId,
      url: url.href,
      title,
      price,
      currency: market.currency,
      quantity: q.qty,
      unit: q.unit,
      unitPrice,
      availability: raw.availability,
      taxBasis,
      deliveryBasis,
      scope: kind === 'store' ? { kind, storeId: raw.scope.storeId.trim() } : { kind },
      retrievedAt: new Date(retrieved).toISOString(),
      sourceUpdatedAt: srcRaw ? new Date(ts(srcRaw)).toISOString() : undefined,
      priceValidUntil: validRaw || undefined,
      sourceType: raw.sourceType,
      synthetic: raw.synthetic === true,
    },
  };
}

const freshest = (o) => Date.parse(o.sourceUpdatedAt || o.retrievedAt);

// Duplicate = same seller + same product id + same store. Keep the most recently updated record.
export function dedupe(offers) {
  const byKey = new Map();
  let duplicates = 0;
  for (const o of offers) {
    const key = `${o.sellerId}|${o.scope.storeId || '-'}|${o.productId.toLowerCase()}`;
    const hit = byKey.get(key);
    if (!hit) { byKey.set(key, o); continue; }
    duplicates += 1;
    if (freshest(o) > freshest(hit)) byKey.set(key, o);
  }
  return { offers: [...byKey.values()], duplicates };
}
