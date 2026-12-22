import { parsePrice } from '../units.js';
import { getMaterial } from '../catalog.js';

const BLOCKED_HOSTS = new Set([
  'homedepot.com', 'menards.com', 'acehardware.com', 'lowes.com',
  'transtools.co.uk', 'weatherwell.com',
]);
const err = (code) => Object.assign(new Error(code), { code });
const hostBlocked = (host) => [...BLOCKED_HOSTS].some((d) => host === d || host.endsWith('.' + d));
const MARKET = {
  US: { currency: 'USD', country: 'united states', queryCountry: 'United States USD', code: 'USD', symbol: String.fromCharCode(92) + '$', taxBasis: 'excluded' },
  GB: { currency: 'GBP', country: 'united kingdom', queryCountry: 'United Kingdom GBP', code: 'GBP', symbol: '£', taxBasis: 'included' },
};
const UNAVAILABLE = /\b(?:not (?:currently )?(?:in stock|available)|out[ -]of[ -]stock|sold out|unavailable|back-?order(?:ed)?)\b/i;
const AVAILABLE = /\b(?:in stock|available online|available to ship|ready for pickup|ships today|available for collection|available for pickup|pickup available)\b/i;
const VAT_INCLUDED = /\b(?:inc(?:luding)?\.?\s*VAT|VAT\s*(?:included|inclusive)|inclusive of VAT|includes VAT)\b/i;
const VAT_EXCLUDED = /\b(?:ex(?:cluding)?\.?\s*VAT|VAT not included|plus VAT)\b/i;
const DELIVERY_EXCLUDED = /\b(?:(?:delivery|shipping)\s+(?:charges?|costs?|fees?)\s+(?:are\s+)?(?:additional|extra|separate)|(?:delivery|shipping)\s+(?:charges?|costs?|fees?)\s+(?:and\s+postcode\s+coverage\s+)?apply|(?:delivery|shipping)\s+(?:calculated|added)\s+(?:at|on)\s+checkout|plus\s+(?:delivery|shipping)|excluding\s+(?:delivery|shipping))\b/i;
const FOREIGN_HOST = {
  US: new RegExp('\\.(?:ca|co\\.uk|org\\.uk|com\\.au|co\\.nz|co\\.za|com\\.sg)$', 'i'),
  GB: new RegExp('\\.(?:ca|com\\.au|co\\.nz|co\\.za|com\\.sg|us)$', 'i'),
};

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
      const window = text.slice(Math.max(0, start), Math.min(text.length, index + 3200));
      const related = /^\s*(?:#{1,6}\s*)?(?:related products?|you may also like|similar items|frequently bought together|related items)\b/im.exec(window);
      return related ? window.slice(0, related.index) : window;
    }
  }
  return text;
}

function priceFromPage(raw, title, market) {
  const policy = MARKET[market];
  if (!policy) return null;
  const text = productSection(raw, title);
  if (market === 'GB' && (VAT_EXCLUDED.test(text) || !VAT_INCLUDED.test(text))) return null;
  const prefix = '(?:(?:our|sale|current|regular)\\s+)?(?:price\\s*[:：]?\\s*)?';
  const amount = '((?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d{2})?)';
  const suffix = '(?:\\s*(?:' + policy.code + '))?(?:\\s*\\(?\\s*(?:inc(?:luding)?\\.?\\s*VAT|VAT\\s*(?:included|inclusive))\\s*\\)?)?';
  const re = new RegExp('^[\\s*_#>-]*' + prefix + policy.symbol + '\\s*' + amount + suffix + '[\\s*_.]*$', 'i');
  const found = text.split(/\r?\n/).map((line) => {
    const match = re.exec(line.trim());
    return match ? parsePrice(match[1]) : null;
  }).filter((value) => value != null);
  const unique = [...new Set(found)];
  return unique.length === 1 ? unique[0] : null;
}

function siteOf(host) {
  const labels = host.toLowerCase().split('.');
  const last2 = labels.slice(-2).join('.');
  const compound = new Set(['co.uk','org.uk','ac.uk','com.au','net.au','org.au','co.nz','com.ca','co.za','com.sg','com.my','com.br','com.mx','com.tr','com.pl']);
  const shared = new Set(['myshopify.com','square.site','wixsite.com','mybigcommerce.com','ecwid.com','company.site','godaddysites.com','weebly.com','wordpress.com','blogspot.com','github.io']);
  return labels.length >= 3 && (compound.has(last2) || shared.has(last2)) ? labels.slice(-3).join('.') : last2;
}

function productIdFromUrl(href) {
  try {
    const url = new URL(href);
    const slug = url.pathname.split('/').filter(Boolean).pop() || '';
    const id = slug.replace(/[^a-z0-9_-]/gi, '').slice(0, 64);
    return id.length >= 3 ? id : '';
  } catch { return ''; }
}

const MARKET_TERMS = {
  US: {
    'portland-cement': 'Portland cement bag',
    'concrete-mix': 'bagged concrete mix',
    'drywall-sheet': 'drywall sheet',
    'osb-sheet': 'OSB sheathing board',
    'lumber-2x4': '2x4 framing lumber',
  },
  GB: {
    'portland-cement': 'Portland cement bag',
    'general-cement': 'general purpose cement bag',
    'concrete-mix': 'postcrete concrete mix',
    'drywall-sheet': 'plasterboard',
    'osb-sheet': 'OSB3 board',
    'lumber-2x4': 'C16 timber 95x47mm',
  },
};

export function buildSearchQuery(material, spec = {}, market = 'US') {
  const item = getMaterial(material);
  const policy = MARKET[market];
  if (!item || !policy || !MARKET_TERMS[market]?.[material]) throw err('unsupported_market_material');
  return [
    MARKET_TERMS[market][material],
    spec.pack_lb && spec.pack_lb + ' lb',
    spec.pack_kg && spec.pack_kg + ' kg',
    spec.thickness && spec.thickness + ' inch',
    spec.thickness_mm && spec.thickness_mm + 'mm',
    spec.length_ft && spec.length_ft + ' ft',
    spec.length_m && spec.length_m + 'm length',
    policy.queryCountry,
    market === 'GB' ? 'price inc VAT in stock delivery separate' : 'online price in stock',
  ].filter(Boolean).join(' ');
}

export function parseTavilyResults(body, { now = () => new Date(), market = 'US', minScore = 0.45 } = {}) {
  const policy = MARKET[market];
  if (!policy) return { offers: [], sellers: [], issues: [{ reason: 'unsupported_market' }] };
  const results = Array.isArray(body?.results) ? body.results : [];
  const offers = [];
  const sellers = new Map();
  const seen = new Set();
  for (const result of results) {
    if (!result || typeof result.url !== 'string' || typeof result.raw_content !== 'string') continue;
    if (typeof result.score === 'number' && result.score < minScore) continue;
    let url;
    try { url = new URL(result.url); } catch { continue; }
    const host = url.hostname.toLowerCase();
    if (url.protocol !== 'https:' || hostBlocked(host)) continue;
    if (FOREIGN_HOST[market].test(host)) continue;
    const title = String(result.title || '').trim();
    const raw = productSection(result.raw_content, title);
    if (!title || raw.length < 80) continue;
    const price = priceFromPage(raw, title, market);
    if (price == null || UNAVAILABLE.test(raw) || !AVAILABLE.test(raw)) continue;
    if (market === 'GB' && !DELIVERY_EXCLUDED.test(raw)) continue;
    if (market === 'US' && /£|€|\b(?:GBP|EUR|CAD)\b|C\$/i.test(raw)) continue;
    const productId = productIdFromUrl(url.href);
    if (!productId) continue;
    const site = siteOf(host);
    const sellerId = 'web:' + site;
    const key = sellerId + '|' + productId + '|' + price;
    if (seen.has(key)) continue;
    seen.add(key);
    sellers.set(sellerId, { id: sellerId, label: site, hosts: [site] });
    offers.push({
      sellerId, productId, title, price, currency: policy.currency, url: url.href,
      availability: 'in_stock', taxBasis: policy.taxBasis,
      deliveryBasis: 'excluded', scope: { kind: 'national_online' },
      retrievedAt: now().toISOString(), sourceType: 'search_api_observed',
    });
  }
  return { offers, sellers: [...sellers.values()], issues: [] };
}

export async function searchTavily({ apiKey, query, fetchImpl = globalThis.fetch, maxResults = 20, now, market = 'US' }) {
  if (!apiKey) throw err('search_not_configured');
  const policy = MARKET[market];
  if (!policy) throw err('unsupported_market');
  let response;
  try {
    response = await fetchImpl('https://api.tavily.com/search', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        query, search_depth: 'basic', max_results: Math.min(20, Math.max(1, maxResults)),
        include_raw_content: true, max_age_hours: 0, country: market === 'GB' ? 'united kingdom' : 'united states',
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
, taxBasis: 'excluded' },
  GB: { currency: 'GBP', country: 'united kingdom', code: 'GBP', symbol: '£', taxBasis: 'included' },
};
const UNAVAILABLE = /\b(?:not (?:currently )?(?:in stock|available)|out[ -]of[ -]stock|sold out|unavailable|back-?order(?:ed)?)\b/i;
const AVAILABLE = /\b(?:in stock|available online|available to ship|ready for pickup|ships today|available for collection|available for pickup|pickup available)\b/i;
const VAT_INCLUDED = /\b(?:inc(?:luding)?\.?\s*VAT|VAT\s*(?:included|inclusive)|inclusive of VAT|includes VAT)\b/i;
const VAT_EXCLUDED = /\b(?:ex(?:cluding)?\.?\s*VAT|VAT not included|plus VAT)\b/i;
const DELIVERY_EXCLUDED = /\b(?:(?:delivery|shipping)\s+(?:charges?|costs?|fees?)\s+(?:are\s+)?(?:additional|extra|separate)|(?:delivery|shipping)\s+(?:calculated|added)\s+(?:at|on)\s+checkout|plus\s+(?:delivery|shipping)|excluding\s+(?:delivery|shipping))\b/i;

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
      const window = text.slice(Math.max(0, start), Math.min(text.length, index + 3200));
      const related = /^\s*(?:#{1,6}\s*)?(?:related products?|you may also like|similar items|frequently bought together|related items)\b/im.exec(window);
      return related ? window.slice(0, related.index) : window;
    }
  }
  return text;
}

function priceFromPage(raw, title, market) {
  const policy = MARKET[market];
  if (!policy) return null;
  const text = productSection(raw, title);
  if (market === 'GB' && (VAT_EXCLUDED.test(text) || !VAT_INCLUDED.test(text))) return null;
  const prefix = '(?:(?:our|sale|current|regular)\\s+)?(?:price\\s*[:：]?\\s*)?';
  const amount = '((?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d{2})?)';
  const suffix = '(?:\\s*(?:' + policy.code + '))?(?:\\s*\\(?\\s*(?:inc(?:luding)?\\.?\\s*VAT|VAT\\s*(?:included|inclusive))\\s*\\)?)?';
  const re = new RegExp('^[\\s*_#>-]*' + prefix + policy.symbol + '\\s*' + amount + suffix + '[\\s*_.]*$', 'i');
  const found = text.split(/\r?\n/).map((line) => {
    const match = re.exec(line.trim());
    return match ? parsePrice(match[1]) : null;
  }).filter((value) => value != null);
  const unique = [...new Set(found)];
  return unique.length === 1 ? unique[0] : null;
}

function siteOf(host) {
  const labels = host.toLowerCase().split('.');
  const compound = new Set(['co.uk','org.uk','ac.uk','com.au','net.au','org.au','co.nz','com.ca','co.za','com.sg','com.my','com.br','com.mx','com.tr','com.pl']);
  const last2 = labels.slice(-2).join('.');
  return labels.length >= 3 && compound.has(last2) ? labels.slice(-3).join('.') : last2;
}

function productIdFromUrl(href) {
  try {
    const url = new URL(href);
    const slug = url.pathname.split('/').filter(Boolean).pop() || '';
    const id = slug.replace(/[^a-z0-9_-]/gi, '').slice(0, 64);
    return id.length >= 3 ? id : '';
  } catch { return ''; }
}

const MARKET_TERMS = {
  US: {
    'portland-cement': 'Portland cement bag',
    'concrete-mix': 'bagged concrete mix',
    'drywall-sheet': 'drywall sheet',
    'osb-sheet': 'OSB sheathing board',
    'lumber-2x4': '2x4 framing lumber',
  },
  GB: {
    'portland-cement': 'Portland cement bag',
    'general-cement': 'general purpose cement bag',
    'concrete-mix': 'postcrete concrete mix',
    'drywall-sheet': 'plasterboard',
    'osb-sheet': 'OSB3 board',
    'lumber-2x4': 'C16 timber 95x47mm',
  },
};

export function buildSearchQuery(material, spec = {}, market = 'US') {
  const item = getMaterial(material);
  const policy = MARKET[market];
  if (!item || !policy || !MARKET_TERMS[market]?.[material]) throw err('unsupported_market_material');
  return [
    MARKET_TERMS[market][material],
    spec.pack_lb && spec.pack_lb + ' lb',
    spec.pack_kg && spec.pack_kg + ' kg',
    spec.thickness && spec.thickness + ' inch',
    spec.thickness_mm && spec.thickness_mm + 'mm',
    spec.length_ft && spec.length_ft + ' ft',
    spec.length_m && spec.length_m + 'm length',
    policy.country,
    market === 'GB' ? 'price inc VAT in stock delivery separate' : 'online price in stock',
  ].filter(Boolean).join(' ');
}

export function parseTavilyResults(body, { now = () => new Date(), market = 'US', minScore = 0.45 } = {}) {
  const policy = MARKET[market];
  if (!policy) return { offers: [], sellers: [], issues: [{ reason: 'unsupported_market' }] };
  const results = Array.isArray(body?.results) ? body.results : [];
  const offers = [];
  const sellers = new Map();
  const seen = new Set();
  for (const result of results) {
    if (!result || typeof result.url !== 'string' || typeof result.raw_content !== 'string') continue;
    if (typeof result.score === 'number' && result.score < minScore) continue;
    let url;
    try { url = new URL(result.url); } catch { continue; }
    const host = url.hostname.toLowerCase();
    if (url.protocol !== 'https:' || hostBlocked(host)) continue;
    const title = String(result.title || '').trim();
    const raw = productSection(result.raw_content, title);
    if (!title || raw.length < 80) continue;
    const price = priceFromPage(raw, title, market);
    if (price == null || UNAVAILABLE.test(raw) || !AVAILABLE.test(raw)) continue;
    if (market === 'GB' && !DELIVERY_EXCLUDED.test(raw)) continue;
    if (market === 'US' && /£|€|\b(?:GBP|EUR|CAD)\b|C\$/i.test(raw)) continue;
    const productId = productIdFromUrl(url.href);
    if (!productId) continue;
    const site = siteOf(host);
    const sellerId = 'web:' + site;
    const key = sellerId + '|' + productId + '|' + price;
    if (seen.has(key)) continue;
    seen.add(key);
    sellers.set(sellerId, { id: sellerId, label: site, hosts: [site] });
    offers.push({
      sellerId, productId, title, price, currency: policy.currency, url: url.href,
      availability: 'in_stock', taxBasis: policy.taxBasis,
      deliveryBasis: 'excluded', scope: { kind: 'national_online' },
      retrievedAt: now().toISOString(), sourceType: 'search_api_observed',
    });
  }
  return { offers, sellers: [...sellers.values()], issues: [] };
}

export async function searchTavily({ apiKey, query, fetchImpl = globalThis.fetch, maxResults = 20, now, market = 'US' }) {
  if (!apiKey) throw err('search_not_configured');
  const policy = MARKET[market];
  if (!policy) throw err('unsupported_market');
  let response;
  try {
    response = await fetchImpl('https://api.tavily.com/search', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        query, search_depth: 'basic', max_results: Math.min(20, Math.max(1, maxResults)),
        include_raw_content: true, max_age_hours: 0, country: market === 'GB' ? 'united kingdom' : 'united states',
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
