import { parsePrice } from '../units.js';

const AVAIL = { instock: 'in_stock', outofstock: 'out_of_stock', discontinued: 'discontinued', preorder: 'preorder', limitedavailability: 'in_stock' };
const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
const isType = (node, t) => arr(node && node['@type']).some((x) => String(x).toLowerCase() === t);

function* nodes(value) {
  for (const v of arr(value)) {
    if (!v || typeof v !== 'object') continue;
    yield v;
    if (v['@graph']) yield* nodes(v['@graph']);
  }
}

// Extract single-price Product offers from schema.org JSON-LD. AggregateOffer (a range) is NOT an offer.
export function extractOffers(html, { sellerLabel, pageUrl }) {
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
        const availKey = String(offer.availability || '').split('/').pop().toLowerCase();
        out.push({
          seller: sellerLabel,
          url: offer.url || node.url || pageUrl,
          title: node.name,
          price,
          currency: offer.priceCurrency,
          availability: AVAIL[availKey] || 'unknown',
          priceValidUntil: offer.priceValidUntil,
          verified: true,
          sourceType: 'merchant_page_jsonld',
        });
      }
    }
  }
  return { offers: out, issues };
}
