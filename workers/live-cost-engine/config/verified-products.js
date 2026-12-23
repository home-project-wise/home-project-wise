// No retailer currently meets all source, product, scope and terms checks for national price evidence.
// Bump this version whenever the approved source/product registry changes; old unversioned KV observations must not be served.
export const SOURCE_REGISTRY_VERSION = '2026-12-23-source-review-1';
// Keep historical links as candidates for manual review only; they never enter the live collector.
// Re-approve a seller only after verifying current terms, robots.txt, a valid exact SKU page,
// national price scope, stock, unit/specification, tax basis and delivery basis.

export const SELLERS = [];
export const PRODUCTS = [];

export const CANDIDATE_PRODUCTS = [
  {
    material: 'concrete-mix', market: 'GB', value: '5kg',
    url: 'https://www.toolstation.com/blue-circle-multi-purpose-concrete-mix/p12528',
    status: 'spec_and_scope_mismatch',
    reason: 'Listing calls this 5 kg but its pack-contents field says 1 x 20 kg; current product result shows local collection rather than nationwide delivery. Do not normalize until the seller confirms the SKU and pack.',
  },
  {
    material: 'drywall-sheet', market: 'GB', value: '12.5',
    url: 'https://www.toolstation.com/british-gypsum-gyproc-wallboard-tapered-edge/pAM006',
    status: 'permission_pending',
    reason: 'Exact 2400 x 1200 x 12.5 mm SKU AM006 is listed at £14.49 including VAT and in stock for delivery; the general terms confirm real-time website prices and UK delivery, and robots.txt does not disallow this direct product path. No explicit commercial data-reuse permission was found, so it remains candidate-only pending written approval.',
  },
  {
    material: 'concrete-mix', value: '80',
    url: 'https://builderexpress.com/products/80lb-concrete-mix',
    status: 'product_mismatch',
    reason: 'Current BuilderExpress catalogue is focused on decking, cladding, hardwood and framing; this legacy concrete-mix URL could not be verified.',
  },
  {
    material: 'concrete-mix', value: '80',
    url: 'https://theyardnj.com/product/sakrete-80lb-concrete-mix/',
    status: 'local_service_area',
    reason: 'Single New Jersey yard; delivery pricing and service are location-dependent, so it is not national online evidence.',
  },
  {
    material: 'concrete-mix', value: '80',
    url: 'https://paulbhardware.com/gravel-mix-80lb-4000psi-65200390',
    status: 'terms_restricted',
    reason: 'Published Terms of Use prohibit commercial use, resale or duplication of website information without prior written permission.',
  },
  {
    material: 'concrete-mix', value: '60',
    url: 'https://farmstore.com/product/fencing/fencing-concrete/quikrete-concrete-mix-60-lb-4154',
    status: 'store_specific_pricing',
    reason: 'Wilco/Farmstore says nearest-store inventory and pricing may be displayed; this is not national price evidence.',
  },
];
