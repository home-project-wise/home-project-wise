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

function priceFromPage(raw) {
  const lines = String(raw || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  const pricePattern = /(?:USD\s*)?\$\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?)/g;
  const labelled = lines.filter((line) => /(?:our\s+)?(?:sale\s+)?price\s*[:：-]?/i.test(line));
  if (labelled.length === 0) return null;
  const scan = labelled;
  const found = [];
  for (const line of scan) {
    for (const match of line.matchAll(pricePattern)) {
      const value = parsePrice(match[1]);
      if (value != null) found.push(value);
    }
  }
  const unique = [...new Set(found)];
  return unique.length === 1 ? unique[0] : null;
}

function isAvailable(raw) {
  return /\b(in stock|available online|available to ship|ready for pickup|ships today)\b/i.test(String(raw || ''));
}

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
    if (url.protocol !== 'https:' || hostBlocked(url.hostname.toLowerCase())) continue;
    const title = String(result.title || '').trim();
    const raw = result.raw_content;
    if (!title || raw.length < 80) continue;
    const price = market === 'US' ? priceFromPage(raw) : null;
    if (price == null || !isAvailable(raw)) continue;
    const productId = productIdFromUrl(url.href);
    if (!productId) continue;
    const sellerId = `web:${url.hostname.toLowerCase()}`;
    const key = `${sellerId}|${productId}|${price}`;
    if (seen.has(key)) continue;
    seen.add(key);
    sellers.set(sellerId, { id: sellerId, label: url.hostname.toLowerCase(), hosts: [url.hostname.toLowerCase()] });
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
