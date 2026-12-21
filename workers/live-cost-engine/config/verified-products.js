// Hand-verified product pages: exact SKU, price published as schema.org Product/Offer, robots.txt allows the page.
// Terms check (2026-12-21): automated keyword review found no scraping/crawling ban. That is not written permission
// and not legal advice; remove a seller here if it objects. Sites whose terms ban scraping are deliberately absent.
const seller = (domain) => ({ id: `web:${domain}`, label: domain, hosts: [domain], termsReviewed: true, automatedUseAllowed: true });

export const SELLERS = ['builderexpress.com', 'theyardnj.com', 'sutherlands.com', 'paulbhardware.com', 'farmstore.com'].map(seller);

const product = (material, value, domain, url) => ({ material, field: 'pack_lb', value, sellerId: `web:${domain}`, url, id: url.split('/').pop().slice(-64) });

export const PRODUCTS = [
  product('concrete-mix', '80', 'builderexpress.com', 'https://builderexpress.com/products/80lb-concrete-mix'),
  product('concrete-mix', '80', 'theyardnj.com', 'https://theyardnj.com/product/sakrete-80lb-concrete-mix'),
  product('concrete-mix', '80', 'sutherlands.com', 'https://sutherlands.com/products/item/471474/quikrete-quikrete-concrete-mix-80-pound-bag'),
  product('concrete-mix', '80', 'paulbhardware.com', 'https://paulbhardware.com/gravel-mix-80lb-4000psi-65200390'),
  product('concrete-mix', '60', 'farmstore.com', 'https://www.farmstore.com/product/fencing/fencing-concrete/quikrete-concrete-mix-60-lb-4154'),
];
