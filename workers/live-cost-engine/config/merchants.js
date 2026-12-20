// Merchant allowlist for LIVE mode.
// A merchant is eligible only when enabled, its terms have been reviewed, and automated commercial
// collection is explicitly permitted by those terms. Public visibility alone is not permission.
// Terms/robots were checked on 2026-12-20; re-check before any future activation.
export const MERCHANTS = [
  { id: 'homedepot', label: 'The Home Depot', host: 'www.homedepot.com', enabled: false, termsReviewed: true, automatedUseAllowed: false,
    note: 'Terms restrict copying/reuse to personal non-commercial use and prohibit scraping/mining for downstream commercial sales.' },
  { id: 'menards', label: 'Menards', host: 'www.menards.com', enabled: false, termsReviewed: true, automatedUseAllowed: false,
    note: 'Terms restrict website use to personal non-commercial use and prohibit commercial/public reuse.' },
  { id: 'acehardware', label: 'Ace Hardware', host: 'www.acehardware.com', enabled: false, termsReviewed: true, automatedUseAllowed: false,
    note: 'Terms prohibit robots/spiders/automated information collection and scraping/harvesting.' },
  { id: 'lowes', label: "Lowe's", host: 'www.lowes.com', enabled: false, termsReviewed: false, automatedUseAllowed: false,
    note: 'robots.txt returned HTTP 403 to a polite unauthenticated client on 2026-12-17; remain disabled.' },
];

export function enabledMerchants(list = MERCHANTS) {
  return list.filter((m) => m.enabled === true && m.termsReviewed === true && m.automatedUseAllowed === true);
}
