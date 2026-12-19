// Merchant allowlist for LIVE mode. Every entry is disabled until its terms of use have been
// reviewed and the Owner (or the review flow) sets enabled: true in a reviewed PR.
// robots.txt notes are from a check on 2026-12-17 and must be re-read at activation.
export const MERCHANTS = [
  { id: 'homedepot', label: 'The Home Depot', host: 'www.homedepot.com', enabled: false,
    note: 'robots.txt (2026-12-17) disallows search pages; product pages not disallowed. Terms of use NOT reviewed.' },
  { id: 'menards', label: 'Menards', host: 'www.menards.com', enabled: false,
    note: 'robots.txt (2026-12-17) disallows search pages. Terms of use NOT reviewed.' },
  { id: 'acehardware', label: 'Ace Hardware', host: 'www.acehardware.com', enabled: false,
    note: 'robots.txt (2026-12-17) disallows /search. Terms of use NOT reviewed.' },
  { id: 'lowes', label: "Lowe's", host: 'www.lowes.com', enabled: false,
    note: 'robots.txt returned HTTP 403 to an unauthenticated polite client (2026-12-17). Treated as blocked; do not enable without an official feed.' },
];

export function enabledMerchants(list = MERCHANTS) {
  return list.filter((m) => m.enabled === true);
}
