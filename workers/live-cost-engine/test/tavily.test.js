import { parsePrice } from '../units.js';
import { getMaterial } from '../catalog.js';

// Search-provider page content is used only as a lead for factual offer extraction.
// Search snippets are never prices. We require page-level extracted content, a single
// unambiguous USD price, a matching product title and an explicit availability signal.
const BLOCKED_HOSTS = new Set([
  'homedepot.com', 'menards.com', 'acehardware.com', 'lowes.com',
]);
const err = (code) => Object.assign(new Error(code), { code });
const hostBlocked = (host) => [...BLOCKED_HOSTS].some((d) => host === d || host.endsWith('.' + d));

// Only a whole line that is exactly a labelled unit price counts. Anything else
// (price match, per pallet, was/now, foreign currency symbols) is ignored.
const PRICE_LINE = /^[\s*_#>-]*(?:(?:our|sale|current)\s+)?price[\s*_]*[:：][\s*_]*(?:USD\s*)?\$\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?)(?:\s*USD)?(?:\s*(?:\/|per\s+)\s*(?:bag|sheet|each|ea))?[\s*_.]*$/i;
const FOREIGN_CURRENCY = /\b(?:CAD|AUD|NZD|SGD|HKD|MXN)\b|(?:CA|AU|NZ|HK|C|A)\$/;
const UNAVAILABLE = /\b(?:not (?:currently )?(?:in stock|available)|out[ -]of[ -]stock|sold out|unavailable|back-?order(?:ed)?)\b/i;

function priceFromPage(raw) {
  const text = String(raw || '');
  if (FOREIGN_CURRENCY.test(text)) return null;
  const found = text.split(/\r?\n/).map((line) => PRICE_LINE.exec(line.trim())).filter(Boolean)
    .map((m) => parsePrice(m[1])).filter((v) => v != null);
  const unique = [...new Set(found)];
  return unique.length === 1 ? unique[0] : null;
}

function isAvailable(raw) {
  const text = String(raw || '');
  if (UNAVAILABLE.test(text)) return false;
  return /\b(in stock|available online|available to ship|ready for pickup|ships today)\b/i.test(text);
}

// Country-code domains (other than .us) are not treated as US sellers.
const foreignHost = (host) => /\.[a-z]{2}$/.test(host) && !host.endsWith('.us');
// Subdomains of one site are one seller, not independent sellers.
// On shared hosting platforms each subdomain is a separate shop, so keep one more label.
const SHARED_PLATFORMS = new Set(['myshopify.com', 'square.site', 'wixsite.com', 'mybigcommerce.com', 'ecwid.com', 'company.site', 'godaddysites.com', 'weebly.com', 'wordpress.com', 'blogspot.com', 'github.io']);
const siteOf = (host) => {
  const labels = host.split('.');
  const base = labels.slice(-2).join('.');
  return SHARED_PLATFORMS.has(base) ? labels.slice(-3).join('.') : base;
};

function productIdFromUrl(href) {
  try {
    const u = new URL(href);
    const slug = u.pathname.split('/').filter(Boolean).pop() || '';
    const id = slug.replace(/[^a-z0-9_-]/gi, '').slice(0, 64);
    return id.length >= 3 ? id : '';
  } catch { return ''; }
}

export function buildSearchQuery(material, spec = {}, market = 'US') {
  const item = getMaterial(material);
  if (!item) throw err('unknown_material');
  const details = [
    item.label,
    spec.thickness && `${spec.thickness} inch`,
    spec.pack_lb && `${spec.pack_lb} lb`,
    spec.length_ft && `${spec.length_ft} ft`,
    'price buy online',
    market === 'US' ? 'United States USD' : market,
  ].filter(Boolean);
  return details.join(' ');
}

export function parseTavilyResults(body, { now = () => new Date(), market = 'US', minScore = 0.45 } = {}) {
  const results = Array.isArray(body?.results) ? body.results : [];
  const offers = [];
  const sellers = new Map();
  const seen = new Set();
  for (const result of results) {
    if (!result || typeof result.url !== 'string' || typeof result.raw_content !== 'string') continue;
    if (typeof result.score === 'number' && result.score < minScore) continue;
    let url;
    try { url = new URL(result.url); } catch { continue; }
    if (url.protocol !== 'https:' || hostBlocked(url.hostname.toLowerCase()) || foreignHost(url.hostname.toLowerCase())) continue;
    const title = String(result.title || '').trim();
    const raw = result.raw_content;
    if (!title || raw.length < 80) continue;
    const price = market === 'US' ? priceFromPage(raw) : null;
    if (price == null || !isAvailable(raw)) continue;
    const productId = productIdFromUrl(url.href);
    if (!productId) continue;
    const site = siteOf(url.hostname.toLowerCase());
    const sellerId = `web:${site}`;
    const key = `${sellerId}|${productId}|${price}`;
    if (seen.has(key)) continue;
    seen.add(key);
    sellers.set(sellerId, { id: sellerId, label: site, hosts: [site] });
    offers.push({
      sellerId, productId, title, price, currency: 'USD', url: url.href,
      availability: 'in_stock', taxBasis: 'excluded', deliveryBasis: 'excluded',
      scope: { kind: 'national_online' }, retrievedAt: now().toISOString(),
      sourceType: 'search_api_observed',
    });
  }
  return { offers, sellers: [...sellers.values()], issues: [] };
}

export async function searchTavily({ apiKey, query, fetchImpl = globalThis.fetch, maxResults = 20, now, market = 'US' }) {
  if (!apiKey) throw err('search_not_configured');
  let response;
  try {
    response = await fetchImpl('https://api.tavily.com/search', {
      method: 'POST',
      headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        query, search_depth: 'basic', max_results: Math.min(20, Math.max(1, maxResults)),
        include_raw_content: true, max_age_hours: 0,
      }),
      signal: AbortSignal.timeout(12_000),
    });
  } catch { throw err('search_failed'); }
  if (response.status === 429) throw err('rate_limited');
  if (response.status === 401 || response.status === 403) throw err('search_auth');
  if (response.status !== 200) throw err('search_failed');
  let body;
  try { body = await response.json(); } catch { throw err('search_failed'); }
  return parseTavilyResults(body, { now, market });
}

export function createTavilyProvider({ apiKey, fetchImpl = globalThis.fetch, maxResults = 20 } = {}) {
  return {
    name: 'public-web-search',
    sellers: [],
    async find({ material, spec = {} }, { now, scope, market = 'US' }) {
      if (scope === 'local') return { offers: [], sellers: [], issues: [{ reason: 'search_is_national_only' }] };
      const query = buildSearchQuery(material, spec, market);
      const result = await searchTavily({ apiKey, query, fetchImpl, maxResults, now: () => now || new Date(), market });
      this.sellers = result.sellers;
      return result;
    },
  };
}


test('parses common live US retailer price formats within the matching product section', () => {
  const shell = {
    url: 'https://www.shelllumber.com/products/drywall-5-8-in-reg-type-x-4-ft-x-8-ft',
    title: 'Drywall 5/8 In. Reg Type-X 4 Ft. x 8 Ft. – Shell Lumber and Hardware',
    score: 0.96,
    raw_content: [
      '# Drywall 5/8 In. Reg Type-X 4 Ft. x 8 Ft.',
      'Our Item #: VSHE5848RD',
      'Store Pickup Today',
      '317 in stock',
      'Regular price $18.99',
      'Unit: EA',
      'Related product',
      'Regular price $12.99',
      'In stock',
    ].join('\n'),
  };
  const lumber = {
    url: 'https://mbspbs.com/p/2-in-x-4-in-x-8-ft-2-btr-douglas-fir/2408FL',
    title: '2 in. x 4 in. x 8 ft. #2 & btr. Douglas Fir at Moscow & Pullman Building Supply | Framing Lumber',
    score: 0.95,
    raw_content: [
      '# 2 in. x 4 in. x 8 ft. #2 & btr. Douglas Fir',
      'SKU: 2408FL',
      '## $3.95 /each',
      '3342 In Stock',
      'In-Store Pick-Up',
      'Delivery Available',
      'Related product',
      '$18.99',
    ].join('\n'),
  };
  const parsed = parseTavilyResults({ results: [shell, lumber] }, { now: () => now });
  assert.equal(parsed.offers.length, 2);
  assert.deepEqual(parsed.offers.map((offer) => offer.price), [18.99, 3.95]);
  assert.deepEqual(parsed.sellers.map((seller) => seller.id), ['web:shelllumber.com', 'web:mbspbs.com']);
});

test('product-section parser still rejects conflicting prices and explicit unavailable status', () => {
  const conflicting = {
    ...page('https://shop.example/products/cement-94lb'),
    raw_content: [
      'Portland Cement 94 lb Bag',
      'Regular price $14.99',
      'Sale price $12.99',
      'In Stock',
    ].join('\n'),
  };
  const soldOut = {
    ...page('https://shop.example/products/cement-94lb-sold'),
    raw_content: [
      'Portland Cement 94 lb Bag',
      'Regular price $14.99',
      'Currently unavailable',
    ].join('\n'),
  };
  const parsed = parseTavilyResults({ results: [conflicting, soldOut] }, { now: () => now });
  assert.equal(parsed.offers.length, 0);
});
