// Active national-price evidence sources are deliberately narrow.
// Builder Express is the only current US direct-page candidate retained after source review.
// The other previously tested sellers are excluded: Paul B. Zimmerman prohibits commercial
// use/duplication of site information; The Yard is a New Jersey service-area retailer whose
// delivery is distance-based; Wilco/Farmstore states that displayed inventory and pricing are
// based on the nearest store. None of those observations is suitable for a national-online range.
// Re-check current terms, robots rules, price scope, stock, and product specifications before adding a seller.
const seller = (domain) => ({ id: `web:${domain}`, label: domain, hosts: [domain], termsReviewed: true, automatedUseAllowed: true });

export const SELLERS = ['builderexpress.com'].map(seller);

const product = (material, value, domain, url) => ({ material, field: 'pack_lb', value, sellerId: `web:${domain}`, url, id: url.split('/').filter(Boolean).pop().slice(-64) });

export const PRODUCTS = [
  product('concrete-mix', '80', 'builderexpress.com', 'https://builderexpress.com/products/80lb-concrete-mix'),
];
