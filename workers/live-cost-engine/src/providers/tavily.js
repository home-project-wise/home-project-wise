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

// Only explicit product-price lines count. Accept common retailer formats such as
// "Regular price $18.99" and "$3.95 /each", but never arbitrary prices in prose.
const PRICE_LINE = /^[\s*_#>-]*(?:(?:our|sale|current|regular)\\s+)?price[\s*_]*[:：]?\s*(?:USD\s*)?\$\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?)(?:\s*(?:USD|\/\s*(?:bag|sheet|each|ea|unit|piece)))?[\s*_.]*$/i;
const SIMPLE_PRICE_LINE = /^[\s*_#>-]*\$\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?)(?:\s*(?:USD|\/\s*(?:bag|sheet|each|ea|unit|piece)))?[\s*_.]*$/i;
const GBP_PRICE_LINE = /^[\s*_#>-]*(?:(?:our|sale|current|regular)\\s+)?price[\s*_]*[:：]?\s*£\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?)\s*(?:inc\.?\s*VAT|including VAT|VAT included|VAT inclusive)\s*$/i;
const SIMPLE_GBP_PRICE_LINE = /^[\s*_#>-]*£\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?)\s*(?:inc\.?\s*VAT|including VAT|VAT included|VAT inclusive)\s*$/i;
const DELIVERY_EXCLUDED = /\b(?:delivery charges apply|delivery costs? (?:apply|extra|separate|calculated)|plus delivery|delivery calculated at checkout|delivery charged separately|delivery not included)\b/i;
const FOREIGN_CURRENCY = /\b(?:CAD|AUD|NZD|SGD|HKD|MXN)\b|(?:CA|AU|NZ|HK|C|A)\$/;
const UNAVAILABLE = /\b(?:not (?:currently )?(?:in stock|available)|out[ -]of[ -]stock|sold out|unavailable|back-?order(?:ed)?)\b/i;

// Restrict parsing to the product's own section. Search-provider extraction often
// appends related products, each with its own price and stock status.
function productSection(raw, title) {
  const text = String(raw || '');
  const heading = String(title || '').trim();
  if (!heading) return text;
  const candidates = [
    heading,
    heading.split(/\s+(?:[-–—|])\s+|\s+at\s+/i)[0].trim(),
  ].filter((value, index, all) => value.length >= 8 && all.indexOf(value) === index);
  const lower = text.toLowerCase();
  for (const candidate of candidates) {
    const index = lower.indexOf(candidate.toLowerCase());
    if (index >= 0) {
      const start = text.lastIndexOf('\n', index);
      const window = text.slice(Math.max(0, start), Math.min(text.length, index + 2600));
      const related = /^\s*(?:#{1,6}\s*)?(?:related products?|you may also like|similar items|frequently bought together|related items)\b/im.exec(window);
      return related ? window.slice(0, related.index) : window;
    }
  }
  // If the product title cannot be anchored in the page extraction, fail closed.
  return '';
}

function priceFromPage(raw, title, market) {
  const text = productSection(raw, title);
  const lines = text.split(/\r?\n/);
  if (market === 'US') {
    if (FOREIGN_CURRENCY.test(text)) return null;
    const found = lines.map((line) => {
      const match = PRICE_LINE.exec(line.trim()) || SIMPLE_PRICE_LINE.exec(line.trim());
      return match ? parsePrice(match[1]) : null;
    }).filter((value) => value != null);
    const unique = [...new Set(found)];
    return unique.length === 1 ? unique[0] : null;
  }
  if (market === 'GB') {
    if (/\b(?:USD|CAD|AUD|EUR|NZD)\b|\$|€/i.test(text)) return null;
    const found = lines.map((line) => {
      const match = GBP_PRICE_LINE.exec(line.trim()) || SIMPLE_GBP_PRICE_LINE.exec(line.trim());
      return match ? parsePrice(match[1]) : null;
    }).filter((value) => value != null);
    if (!found.length && /\b(?:all prices|prices) include VAT\b/i.test(text)) {
      const fallback = lines.map((line) => /^\s*£\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?)\s*$/.exec(line.trim()))
        .filter(Boolean).map((match) => parsePrice(match[1])).filter((value) => value != null);
      found.push(...fallback);
    }
    const unique = [...new Set(found)];
    return unique.length === 1 ? unique[0] : null;
  }
  return null;
}

function matchesRequestedSpec(text, spec = {}) {
  const compact = String(text || '').toLowerCase().replace(/\\s+/g, '');
  for (const [key, suffixes] of Object.entries({ pack_lb: ['lb', 'lbs'], pack_kg: ['kg'], thickness_mm: ['mm'], length_m: ['m'], length_ft: ['ft'] })) {
    if (spec[key] == null) continue;
    const value = String(spec[key]).toLowerCase().replace(/\\s+/g, '');
    if (!suffixes.some((suffix) => compact.includes(value + suffix))) return false;
  }
  if (spec.thickness != null) {
    const value = String(spec.thickness).toLowerCase().replace(/\\s+/g, '');
    if (!compact.includes(value + 'in') && !compact.includes(value + 'inch') && !compact.includes(value + 'inches')) return false;
  }
  return true;
}
function isAvailable(raw, title, market) {
  const text = productSection(raw, title);
  if (UNAVAILABLE.test(text)) return false;
  if (market === 'GB') return /\b(?:in stock|available for collection|available for pickup|click\s*(?:&|and)\s*collect available|ready for collection)\b/i.test(text);
  return /\b(?:in stock|available online|available to ship|ready for pickup|ships today|available for collection|available for pickup|pickup available)\b/i.test(text);
}

function foreignHost(host, market) {
  if (!/\.[a-z]{2}$/.test(host)) return false;
  if (market === 'US') return !host.endsWith('.us');
  if (market === 'GB') return !(host.endsWith('.uk') || host.endsWith('.com'));
  return true;
}

const SHARED_PLATFORMS = new Set(['myshopify.com', 'square.site', 'wixsite.com', 'mybigcommerce.com', 'ecwid.com', 'company.site', 'godaddysites.com', 'weebly.com', 'wordpress.com', 'blogspot.com', 'github.io']);
const MULTI_LABEL_SUFFIXES = new Set(['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'net.uk', 'ltd.uk', 'plc.uk', 'me.uk']);
const siteOf = (host) => {
  const labels = host.split('.');
  const suffix = labels.slice(-2).join('.');
  if (MULTI_LABEL_SUFFIXES.has(suffix)) return labels.slice(-3).join('.');
  return SHARED_PLATFORMS.has(suffix) ? labels.slice(-3).join('.') : suffix;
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
    spec.thickness && String(spec.thickness) + ' inch',
    spec.pack_lb && String(spec.pack_lb) + ' lb',
    spec.length_ft && String(spec.length_ft) + ' ft',
    spec.thickness_mm && String(spec.thickness_mm) + ' mm',
    spec.pack_kg && String(spec.pack_kg) + ' kg',
    spec.length_m && String(spec.length_m) + ' m',
    'price buy online',
    market === 'US' ? 'United States USD' : market === 'GB' ? 'United Kingdom GBP including VAT' : market,
  ].filter(Boolean);
  return details.join(' ');
}

export function parseTavilyResults(body, { now = () => new Date(), market = 'US', material = null, spec = {}, minScore = 0.45 } = {}) {
  const results = Array.isArray(body?.results) ? body.results : [];
  const offers = [];
  const sellers = new Map();
  const seen = new Set();
  for (const result of results) {
    if (!result || typeof result.url !== 'string' || typeof result.raw_content !== 'string') continue;
    if (typeof result.score === 'number' && result.score < minScore) continue;
    let url;
    try { url = new URL(result.url); } catch { continue; }
    if (url.protocol !== 'https:' || hostBlocked(url.hostname.toLowerCase()) || foreignHost(url.hostname.toLowerCase(), market)) continue;
    const title = String(result.title || '').trim();
    const raw = result.raw_content;
    if (!title || raw.length < 80) continue;
    const price = priceFromPage(raw, title, market);
    const section = productSection(raw, title);
    if (!section || price == null || !isAvailable(raw, title, market)) continue;
    if (material === 'portland-cement' && /\bwhite\s+cement\b/i.test(title + '\n' + section)) continue;
    if (!matchesRequestedSpec(title + '\n' + section, spec)) continue;
    if (market === 'GB' && !DELIVERY_EXCLUDED.test(section) && !DELIVERY_EXCLUDED.test(raw)) continue;
    const productId = productIdFromUrl(url.href);
    if (!productId) continue;
    const site = siteOf(url.hostname.toLowerCase());
    const sellerId = 'web:' + site;
    const key = sellerId + '|' + productId + '|' + price;
    if (seen.has(key)) continue;
    seen.add(key);
    sellers.set(sellerId, { id: sellerId, label: site, hosts: [site] });
    offers.push({
      sellerId, productId, title, price, currency: market === 'GB' ? 'GBP' : 'USD', url: url.href,
      availability: /\blimited stock\b/i.test(section) ? 'limited_stock' : 'in_stock',
      taxBasis: market === 'GB' ? 'included' : 'excluded', deliveryBasis: 'excluded',
      scope: { kind: 'national_online' }, retrievedAt: now().toISOString(),
      sourceType: 'search_api_observed',
    });
  }
  return { offers, sellers: [...sellers.values()], issues: [] };
}

export async function searchTavily({ apiKey, query, fetchImpl = globalThis.fetch, maxResults = 20, now, market = 'US', material = null, spec = {} }) {
  if (!apiKey) throw err('search_not_configured');
  let response;
  try {
    response = await fetchImpl('https://api.tavily.com/search', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        query, search_depth: 'basic', max_results: Math.min(20, Math.max(1, maxResults)),
        include_raw_content: true, max_age_hours: 0,
        ...(market === 'US' ? { country: 'us' } : market === 'GB' ? { country: 'uk' } : {}),
      }),
      signal: AbortSignal.timeout(12_000),
    });
  } catch { throw err('search_failed'); }
  if (response.status === 429) throw err('rate_limited');
  if (response.status === 401 || response.status === 403) throw err('search_auth');
  if (response.status !== 200) throw err('search_failed');
  let body;
  try { body = await response.json(); } catch { throw err('search_failed'); }
  return parseTavilyResults(body, { now, market, material, spec });
}

export function createTavilyProvider({ apiKey, fetchImpl = globalThis.fetch, maxResults = 20 } = {}) {
  return {
    name: 'public-web-search',
    sellers: [],
    async find({ material, spec = {} }, { now, scope, market = 'US' }) {
      if (scope === 'local') return { offers: [], sellers: [], issues: [{ reason: 'search_is_national_only' }] };
      const query = buildSearchQuery(material, spec, market);
      const result = await searchTavily({ apiKey, query, fetchImpl, maxResults, now: () => now || new Date(), market, material, spec });
      this.sellers = result.sellers;
      return result;
    },
  };
}
