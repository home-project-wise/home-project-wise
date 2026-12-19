import { getMaterial } from '../catalog.js';

const err = (code) => Object.assign(new Error(code), { code });
const getPath = (obj, path) => String(path).split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
const MAX_CALLS = 50;

// Contract: lookupStorePrices({ productIds, storeIds }) -> [{ productId, storeId, price, availability, sourceUpdatedAt }]
// Product identities come from the ingested catalogue; stores come from the ZIP locator. Store prices are never inferred
// from national prices.
export function createLocalPriceProvider({ source, store, lookupStorePrices, maxStores = 10, maxProducts = 5 }) {
  return {
    name: source.id,
    sellers: [{ id: source.sellerId, label: source.label, hosts: source.hosts }],
    async find({ material, spec }, { now, stores, scope }) {
      if (scope !== 'local') return { offers: [], issues: [] };
      const mine = (stores || []).filter((s) => s.sellerId === source.sellerId).slice(0, maxStores);
      if (mine.length === 0) return { offers: [], issues: [{ reason: 'no_stores_for_seller' }] };
      const slice = await store.get(`${source.catalogSourceId}|${material}`);
      if (!slice) return { offers: [], issues: [{ reason: 'catalogue_empty' }] };
      const mat = getMaterial(material);
      const items = slice.offers.filter((o) => !mat.quantity(o.title, spec).error)
        .sort((a, b) => Date.parse(b.sourceUpdatedAt || 0) - Date.parse(a.sourceUpdatedAt || 0)).slice(0, maxProducts);
      if (items.length === 0) return { offers: [], issues: [{ reason: 'no_matching_catalogue_items' }] };
      const byId = new Map(items.map((i) => [i.productId, i]));
      const records = await lookupStorePrices({ productIds: [...byId.keys()], storeIds: mine.map((s) => s.storeId) });
      const offers = [];
      const issues = [];
      for (const r of records || []) {
        const item = byId.get(r && r.productId);
        if (!item) { issues.push({ reason: 'unknown_product_in_response' }); continue; }
        offers.push({
          sellerId: source.sellerId, productId: item.productId, title: item.title, url: item.url,
          price: r.price, currency: source.fixed.currency, availability: r.availability,
          sourceUpdatedAt: r.sourceUpdatedAt, retrievedAt: now.toISOString(),
          taxBasis: source.fixed.taxBasis, deliveryBasis: source.fixed.deliveryBasis,
          scope: { kind: 'store', storeId: String(r.storeId) }, sourceType: 'partner_api',
        });
      }
      return { offers, issues };
    },
  };
}

// Generic HTTP lookup driven by config; path and field names come from the partner's docs (source.api), nothing is hard-coded.
// api = { baseUrl, path: '/items/{productId}/price', storeParam: 'storeId', authHeader: 'x-api-key',
//         fields: { price, availability, sourceUpdatedAt }, recordPath? }
export function createHttpLookup({ source, fetchImpl = globalThis.fetch, authValue }) {
  const api = source.api;
  return async function lookupStorePrices({ productIds, storeIds }) {
    if (!authValue) throw err('credentials_missing');
    const out = [];
    let calls = 0;
    for (const productId of productIds) {
      for (const storeId of storeIds) {
        if (++calls > MAX_CALLS) return out;
        const u = new URL(api.baseUrl + api.path.replace('{productId}', encodeURIComponent(productId)));
        u.searchParams.set(api.storeParam, storeId);
        let res;
        try { res = await fetchImpl(u, { headers: { accept: 'application/json', [api.authHeader]: authValue }, signal: AbortSignal.timeout(8000) }); }
        catch { throw err('api_unavailable'); }
        if (res.status === 429) throw err('rate_limited');
        if (res.status === 401 || res.status === 403) throw err('api_auth');
        if (res.status === 404) continue;
        if (res.status !== 200) throw err('api_unavailable');
        let body;
        try { body = await res.json(); } catch { throw err('api_unavailable'); }
        const rec = api.recordPath ? getPath(body, api.recordPath) : body;
        out.push({
          productId, storeId,
          price: getPath(rec, api.fields.price),
          availability: String(getPath(rec, api.fields.availability) ?? '').toLowerCase().replace(/\s+/g, '_'),
          sourceUpdatedAt: getPath(rec, api.fields.sourceUpdatedAt),
        });
      }
    }
    return out;
  };
}
