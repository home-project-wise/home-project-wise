import { extractOffers } from './jsonld.js';
import { enabledMerchants, MERCHANTS } from '../../config/merchants.js';
import { getMaterial } from '../catalog.js';

const MAX_PAGES = 8;

// Query-driven sitemap discovery. Search snippets and sitemap metadata are never treated as prices.
// Only explicitly eligible merchant hosts are fetched; robots and evidence checks still apply.
export function createLiveProvider({ search, fetcher, merchants = MERCHANTS }) {
  const allowed = enabledMerchants(merchants);
  return {
    name: 'page-discovery',
    sellers: allowed.map((m) => ({ id: m.id, label: m.label, hosts: [m.host], termsReviewed: m.termsReviewed, automatedUseAllowed: m.automatedUseAllowed })),
    async find({ material, spec }, { now, scope }) {
      if (scope === 'local') return { offers: [], issues: [{ reason: 'local_scope_not_supported' }] };
      if (allowed.length === 0) return { offers: [], issues: [{ reason: 'no_merchants_enabled' }] };
      const label = getMaterial(material).label;
      const query = [label, spec.thickness, spec.pack_lb && `${spec.pack_lb} lb`, spec.length_ft && `${spec.length_ft} ft`].filter(Boolean).join(' ');
      const urls = await search({ query });
      const byHost = new Map(allowed.map((m) => [m.host, m])), picks = [];
      for (const href of urls) {
        let u; try { u = new URL(href); } catch { continue; }
        const m = byHost.get(u.host);
        if (m && u.protocol === 'https:') picks.push({ href: u.href, merchant: m });
        if (picks.length >= MAX_PAGES) break;
      }
      const offers = [], issues = []; let failed = 0;
      for (const { href, merchant } of picks) {
        let html;
        try { html = await fetcher.fetchPage(href); }
        catch (e) { issues.push({ reason: `fetch_${(e && e.code) || 'failed'}` }); failed += 1; if (e && e.code === 'rate_limited') break; continue; }
        const r = extractOffers(html, { sellerId: merchant.id, pageUrl: href });
        issues.push(...r.issues);
        for (const o of r.offers) offers.push({ ...o, retrievedAt: now.toISOString() });
      }
      if (picks.length > 0 && failed === picks.length && issues.every((i) => i.reason === 'fetch_rate_limited')) throw Object.assign(new Error('rate_limited'), { code: 'rate_limited' });
      return { offers, issues };
    },
  };
}
