// Free, retailer-origin discovery. No search API, account, key, trial credit, or third-party SERP.
// Sitemap URLs are discovery leads only; the live provider must fetch and parse each retailer page.
const decodeXml = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
const locs = (xml) => [...String(xml).matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi)].map((m) => decodeXml(m[1].trim()));

export function parseSitemap(xml, { host, maxUrls = 500 } = {}) {
  if (typeof xml !== 'string' || !xml.trim()) return { sitemaps: [], productUrls: [] };
  const sitemaps = [];
  const productUrls = [];
  for (const raw of locs(xml).slice(0, maxUrls)) {
    let u;
    try { u = new URL(raw); } catch { continue; }
    if (u.protocol !== 'https:' || u.hostname.toLowerCase() !== String(host).toLowerCase()) continue;
    if (/\.xml(?:\.gz)?$/i.test(u.pathname)) sitemaps.push(u.href);
    else if (/(?:\/p\/|\/product\/|\/products\/|\/item\/)/i.test(u.pathname)) productUrls.push(u.href);
  }
  return { sitemaps, productUrls };
}

export function createSitemapCandidateSearch({ fetcher, merchants, maxSitemapsPerMerchant = 3, maxCandidates = 24 } = {}) {
  const enabled = (merchants || []).filter((m) => m.enabled === true && m.termsReviewed === true);
  return async () => {
    const found = [];
    for (const merchant of enabled) {
      const base = `https://${merchant.host}/sitemap.xml`;
      let root;
      try { root = await fetcher.fetchPage(base); } catch { continue; }
      const parsed = parseSitemap(root, { host: merchant.host });
      const maps = parsed.sitemaps.slice(0, maxSitemapsPerMerchant);
      found.push(...parsed.productUrls.map((href) => ({ href, merchant })));
      for (const map of maps) {
        if (found.length >= maxCandidates) break;
        let xml;
        try { xml = await fetcher.fetchPage(map); } catch { continue; }
        const child = parseSitemap(xml, { host: merchant.host, maxUrls: 1000 });
        found.push(...child.productUrls.map((href) => ({ href, merchant })));
      }
      if (found.length >= maxCandidates) break;
    }
    const seen = new Set();
    return found.filter(({ href }) => !seen.has(href) && seen.add(href)).slice(0, maxCandidates).map(({ href }) => href);
  };
}
