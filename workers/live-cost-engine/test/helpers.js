export const NOW = new Date('2026-12-17T12:00:00Z');
export const iso = (h = 0) => new Date(NOW.getTime() - h * 3_600_000).toISOString();

export function offer(over = {}) {
  return {
    seller: 'Seller A', url: 'https://example.test/p/1', title: 'Portland Cement 94 lb. Bag', price: 20,
    currency: 'USD', availability: 'in_stock', retrievedAt: iso(1), verified: true, sourceType: 'merchant_page_jsonld', ...over,
  };
}

export const provider = (offers, issues = []) => ({ name: 't', async find() { return { offers, issues }; } });
export const failing = (code) => ({ name: 'f', async find() { throw Object.assign(new Error('boom'), { code }); } });
export const run = (getPrices, providers, req = {}, extra = {}) =>
  getPrices({ material: 'portland-cement', zip: '94101', ...req }, { providers, now: () => NOW, ...extra });

// 6 offers across 4 sellers with prices per 94 lb bag
export function goodSet() {
  const sellers = ['A', 'B', 'C', 'D', 'A', 'B'];
  return [18.98, 19.48, 20.25, 21, 22.5, 23.9].map((price, i) =>
    offer({ seller: `Seller ${sellers[i]}`, url: `https://example.test/p/${i}`, price }));
}
