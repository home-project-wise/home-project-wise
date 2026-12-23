import { parsePrice } from '../units.js';

const AVAIL = { instock: 'in_stock', limitedavailability: 'limited_stock', outofstock: 'out_of_stock', discontinued: 'discontinued', soldout: 'out_of_stock' };
const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
const isType = (node, t) => arr(node && node['@type']).some((x) => String(x).toLowerCase() === t);

function* nodes(value) {
  for (const v of arr(value)) {
    if (!v || typeof v !== 'object') continue;
    yield v;
    if (v['@graph']) yield* nodes(v['@graph']);
  }
}

// Single-price schema.org Offers only. Tax basis is set ONLY when the page states it
// (priceSpecification.valueAddedTaxIncluded); delivery basis is never inferred. Unknown basis => offer rejected downstream.
export function extractOffers(html, { sellerId, pageUrl }) {
  const out = [];
  const issues = [];
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    let json;
    try { json = JSON.parse(m[1]); } catch { issues.push({ reason: 'invalid_jsonld' }); continue; }
    for (const node of nodes(json)) {
      if (!isType(node, 'product')) continue;
      for (const offer of arr(node.offers)) {
        if (isType(offer, 'aggregateoffer')) { issues.push({ reason: 'aggregate_offer_ignored' }); continue; }
        const price = parsePrice(offer.price);
        if (price == null) { issues.push({ reason: 'jsonld_price_invalid' }); continue; }
        const vat = offer.priceSpecification && offer.priceSpecification.valueAddedTaxIncluded;
        const availKey = String(offer.availability || '').split('/').pop().toLowerCase();
        out.push({
          sellerId,
          productId: String(node.sku || node.gtin13 || node.gtin || node.mpn || ''),
          url: offer.url || node.url || pageUrl,
          title: node.name,
          price,
          currency: offer.priceCurrency,
          availability: AVAIL[availKey] || 'unknown',
          priceValidUntil: offer.priceValidUntil,
          taxBasis: vat === true ? 'included' : vat === false ? 'excluded' : undefined,
          deliveryBasis: undefined,
          // A schema.org Offer tied to a place or eligibility region is not national evidence.
          scope: offer.availableAtOrFrom || offer.eligibleRegion ? { kind: 'unknown' } : { kind: 'national_online' },
          sourceType: 'merchant_page_jsonld',
        });
      }
    }
  }
  return { offers: out, issues };
}
