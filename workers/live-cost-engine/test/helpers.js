export const NOW = new Date('2026-12-17T12:00:00Z');
export const iso = (h = 0) => new Date(NOW.getTime() - h * 3_600_000).toISOString();

export const SELLERS = ['a', 'b', 'c', 'd', 'e'].map((x) => ({ id: `s${x}`, label: `Seller ${x.toUpperCase()}`, hosts: [`s${x}.example.test`] }));

export function offerFor(letter = 'a', over = {}) {
  return {
    sellerId: `s${letter}`, productId: `SKU-${letter}1`, url: `https://s${letter}.example.test/p/1`,
    title: 'Portland Cement 94 lb. Bag', price: 20, currency: 'USD', availability: 'in_stock',
    taxBasis: 'excluded', deliveryBasis: 'excluded', scope: { kind: 'national_online' },
    sourceUpdatedAt: iso(1), retrievedAt: iso(1), sourceType: 'feed', ...over,
  };
}
export const offer = (over = {}) => offerFor('a', over);

export const provider = (offers, issues = [], sellers = SELLERS) => ({ name: 't', sellers, async find() { return { offers, issues }; } });
export const failing = (code) => ({ name: 'f', sellers: SELLERS, async find() { throw Object.assign(new Error('boom'), { code }); } });
export const run = (getPrices, providers, req = {}, extra = {}) =>
  getPrices({ material: 'portland-cement', zip: '94101', ...req }, { providers, now: () => NOW, ...extra });

// 6 offers across 4 sellers, distinct SKUs, prices per 94 lb bag
export function goodSet() {
  const letters = ['a', 'b', 'c', 'd', 'a', 'b'];
  return [18.98, 19.48, 20.25, 21, 22.5, 23.9].map((price, i) =>
    offerFor(letters[i], { productId: `SKU-${i}`, url: `https://s${letters[i]}.example.test/p/${i}`, price }));
}
