import { extractOffers } from './jsonld.js';
import { enabledMerchants, MERCHANTS } from '../../config/merchants.js';
import { getMaterial } from '../catalog.js';

const MAX_PAGES = 8; // cost and politeness cap per request

// OPTIONAL discovery path. Candidate URLs from a search API, then allowlisted merchant pages. National/online evidence only:
// ZIP is never used here, so scope=local requests get no offers from this provider.
export function createLiveProvider({ search, fetcher, apiKey, merchants = MERCHANTS }) {
  const allowed = enabledMerchants(merchants);
  return {
    name: 'page-discovery',
    sellers: allowed.map((m) => ({ id: m.id, label: m.label, hosts: [m.host], termsReviewed: m.termsReviewed, automatedUseAllowed: m.automatedUseAllowed })),
    async find({ material, spec }, { now, scope }) {
      if (scope === 'local') return { offers: [], issues: [{ reason: 'local_scope_not_supported' }] };
      if (allowed.length === 0) return { offers: [], issues: [{ reason: 'no_merchants_enabled' }] };
      const label = getMaterial(material).label;
      const sites = allowed.map((m) => `site:${m.host}`).join(' OR ');
      const q = `${label} ${spec.thickness || ''} ${spec.pack_lb ? spec.pack_lb + ' lb' : ''} (${sites})`.replace(/\s+/g, ' ').trim();
      const urls = await search({ apiKey, query: q });
      const byHost = new Map(allowed.map((m) => [m.host, m]));
      const picks = [];
      for (const href of urls) {
        let u; try { u = new URL(href); } catch { continue; }
        const m = byHost.get(u.host);
        if (m && u.protocol === 'https:') picks.push({ href: u.href, merchant: m });
        if (picks.length >= MAX_PAGES) break;
      }
      const offers = [];
      const issues = [];
      let failed = 0;
      for (const { href, merchant } of picks) {
        let html;
        try { html = await fetcher.fetchPage(href); }
        catch (e) { issues.push({ reason: `fetch_${(e && e.code) || 'failed'}` }); failed += 1; if (e && e.code === 'rate_limited') break; continue; }
        const r = extractOffers(html, { sellerId: merchant.id, pageUrl: href });
        issues.push(...r.issues);
        for (const o of r.offers) offers.push({ ...o, retrievedAt: now.toISOString() });
      }
      if (picks.length > 0 && failed === picks.length && issues.every((i) => i.reason === 'fetch_rate_limited')) {
        throw Object.assign(new Error('rate_limited'), { code: 'rate_limited' });
      }
      return { offers, issues };
    },
  };
}
