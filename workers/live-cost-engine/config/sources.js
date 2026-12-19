// Official offer sources (the PRIMARY live path). Every source ships DISABLED: partner access, terms, field mapping
// and the declared tax/delivery basis must come from the partner's own documentation, which is not public.
// The shape of an enabled source is enforced by validateSource().
export const SOURCES = [
  { id: 'homedepot-affiliate-feed', kind: 'catalog_feed', sellerId: 'homedepot', label: 'The Home Depot', hosts: ['homedepot.com'],
    enabled: false, status: 'awaiting_partner_access', mapping: null, fixed: null, basisDocRef: null,
    credentials: { urlEnv: 'HOMEDEPOT_FEED_URL', authEnv: 'HOMEDEPOT_FEED_AUTH' },
    note: 'Daily product data feed for accepted affiliate-programme members (application required).' },
  { id: 'lowes-catalog-feed', kind: 'catalog_feed', sellerId: 'lowes', label: "Lowe's", hosts: ['lowes.com'],
    enabled: false, status: 'awaiting_partner_access', mapping: null, fixed: null, basisDocRef: null,
    credentials: { urlEnv: 'LOWES_FEED_URL', authEnv: 'LOWES_FEED_AUTH' },
    note: 'Developer Hub registration, credentials and feed subscription required. Catalogue is national by default.' },
  { id: 'lowes-local-price-api', kind: 'local_price_api', sellerId: 'lowes', label: "Lowe's", hosts: ['lowes.com'], catalogSourceId: 'lowes-catalog-feed',
    enabled: false, status: 'awaiting_partner_access', mapping: null, fixed: null, basisDocRef: null, api: null,
    credentials: { authEnv: 'LOWES_API_KEY' },
    note: "Store-level price needs a store ID. Use only after Lowe's confirms terms and limits." },
  { id: 'walmart-affiliate-api', kind: 'catalog_feed', sellerId: 'walmart', label: 'Walmart', hosts: ['walmart.com'],
    enabled: false, status: 'to_assess', mapping: null, fixed: null, basisDocRef: null,
    credentials: { urlEnv: 'WALMART_FEED_URL', authEnv: 'WALMART_FEED_AUTH' },
    note: 'Secondary source; assess after the first two.' },
];

// Returns a list of problems. An enabled source with ANY problem must never be used.
export function validateSource(s) {
  const errs = [];
  if (!s.enabled) return errs;
  if (!s.mapping || typeof s.mapping !== 'object') errs.push('missing_mapping');
  else {
    const f = s.mapping.fields;
    if (!f || !f.productId || !f.title || !f.price || !f.url) errs.push('incomplete_field_mapping');
    if (s.kind === 'catalog_feed' && !['csv', 'tsv', 'jsonl'].includes(s.mapping.format)) errs.push('unsupported_feed_format');
  }
  const f = s.fixed || {};
  if (!f.currency) errs.push('missing_currency');
  if (!['excluded', 'included'].includes(f.taxBasis)) errs.push('tax_basis_not_declared');
  if (!['excluded', 'included', 'not_applicable'].includes(f.deliveryBasis)) errs.push('delivery_basis_not_declared');
  if (typeof s.basisDocRef !== 'string' || !s.basisDocRef.trim()) errs.push('basis_not_sourced_to_partner_docs');
  if (!Array.isArray(s.hosts) || s.hosts.length === 0) errs.push('missing_hosts');
  if (s.kind === 'local_price_api') {
    if (!s.api || !s.api.baseUrl || !s.api.path || !s.api.storeParam || !s.api.authHeader || !s.api.fields) errs.push('missing_api_config');
    if (!s.catalogSourceId) errs.push('missing_catalog_source');
  }
  return errs;
}

export function activeSources(list = SOURCES) {
  const out = [];
  for (const s of list) {
    if (!s.enabled) continue;
    const errs = validateSource(s);
    if (errs.length) throw Object.assign(new Error(`source ${s.id} invalid: ${errs.join(',')}`), { code: 'invalid_source' });
    out.push(s);
  }
  return out;
}
