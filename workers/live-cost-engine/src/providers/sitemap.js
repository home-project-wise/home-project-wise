// Free, retailer-origin discovery. No paid search API, account, key, trial credit, or third-party SERP.
// Sitemaps are discovery leads only; candidate pages are fetched separately and must pass all evidence checks.
const decodeXml = (s) => String(s)
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const locs = (xml) => [...String(xml).matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi)].map((m) => decodeXml(m[1].trim()));
const EXCLUDED_PATH = /\/(?:search|category|categories|collections|brands?|departments?|blog|blogs|articles?|help|account|cart|checkout)(?:\/|$)/i;
const PRODUCT_PATH = /\/(?:p|dp|product|products|item|items|sku|ip)\//i;
const SKU_PATH = /\/(?:sku[-_ ]?)?[a-z0-9]{5,}(?:\.html?)?$/i;

export function parseSitemap(xml, { host, maxUrls = 1000 } = {}) {
  if (typeof xml !== 'string' || !xml.trim()) return { sitemaps: [], productUrls: [] };
  const sitemaps = [], productUrls = [];
  for (const raw of locs(xml).slice(0, maxUrls)) {
    let u; try { u = new URL(raw); } catch { continue; }
    if (u.protocol !== 'https:' || u.hostname.toLowerCase() !== String(host).toLowerCase()) continue;
    if (/\.xml(?:\.gz)?$/i.test(u.pathname)) sitemaps.push(u.href);
    else if (!EXCLUDED_PATH.test(u.pathname) && (PRODUCT_PATH.test(u.pathname) || SKU_PATH.test(u.pathname))) productUrls.push(u.href);
  }
  return { sitemaps, productUrls };
}

const STOP = new Set(['the','and','for','with','price','prices','per','bag','sheet','each','inch','inches','feet','foot','pound','pounds','lb','lbs','site','com','www']);
const ALIASES = {
  cement: ['cement','portland'], 'portland-cement': ['cement','portland'],
  'concrete-mix': ['concrete','mix'], 'drywall-sheet': ['drywall','gypsum','sheetrock'],
  'osb-sheet': ['osb','oriented','strand','board'], 'lumber-2x4': ['lumber','stud','2x4','softwood'],
};
function queryTerms(query) {
  const raw = String(query || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  const expanded = new Set(raw.filter((t) => t.length >= 2 && !STOP.has(t)));
  for (const [key, values] of Object.entries(ALIASES)) if (raw.includes(key) || raw.join('-').includes(key)) for (const v of values) expanded.add(v);
  return [...expanded];
}
function candidateScore(href, terms) {
  let path = '';
  try { path = decodeURIComponent(new URL(href).pathname).toLowerCase().replace(/[^a-z0-9]+/g, ' '); } catch { return 0; }
  if (!terms.length) return 1;
  const words = new Set(path.split(/\s+/).filter(Boolean));
  let score = 0;
  for (const term of terms) if (words.has(term)) score += 3; else if (term.length >= 4 && path.includes(term)) score += 1;
  return score;
}

export function createSitemapCandidateSearch({ fetcher, merchants, maxSitemapsPerMerchant = 12, maxCandidates = 24, maxDepth = 2 } = {}) {
  const enabled = (merchants || []).filter((m) => m.enabled === true && m.termsReviewed === true && m.automatedUseAllowed === true);
  return async ({ query = '' } = {}) => {
    const terms = queryTerms(query), found = [];
    for (const merchant of enabled) {
      const queue = [{ href: 'https://' + merchant.host + '/sitemap.xml', depth: 0 }];
      const visited = new Set(); let mapsRead = 0;
      while (queue.length && mapsRead < maxSitemapsPerMerchant) {
        const current = queue.shift();
        if (visited.has(current.href) || current.depth > maxDepth) continue;
        visited.add(current.href);
        let xml; try { xml = await fetcher.fetchPage(current.href); } catch { continue; }
        mapsRead += 1;
        const parsed = parseSitemap(xml, { host: merchant.host, maxUrls: 2000 });
        for (const href of parsed.productUrls) found.push({ href, merchant });
        for (const href of parsed.sitemaps) if (!visited.has(href) && current.depth < maxDepth && queue.length < maxSitemapsPerMerchant) queue.push({ href, depth: current.depth + 1 });
      }
    }
    const seen = new Set();
    return found.filter(({ href }) => !seen.has(href) && seen.add(href))
      .map((item) => ({ ...item, score: candidateScore(item.href, terms) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.href.localeCompare(b.href))
      .slice(0, maxCandidates).map(({ href }) => href);
  };
}
