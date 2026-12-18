// SYNTHETIC fixtures. Fictional sellers and stores on example.test. Never real prices; every offer is flagged synthetic.
export const MOCK_SELLERS = ['a', 'b', 'c', 'd'].map((x) => ({ id: `mock-${x}`, label: `Example Seller ${x.toUpperCase()}`, hosts: ['example.test'] }));

// Two fictional regions so tests can prove ZIP changes the stores used and therefore the prices.
export const MOCK_STORES = [
  ...['a', 'b', 'c', 'd', 'a'].map((x, i) => ({ sellerId: `mock-${x}`, storeId: `W${i + 1}`, zone: 'west' })),
  ...['b', 'c', 'd', 'a', 'b'].map((x, i) => ({ sellerId: `mock-${x}`, storeId: `E${i + 1}`, zone: 'east' })),
];
const ZONE_FACTOR = { west: 1, east: 1.15 };

const CATALOG = {
  'portland-cement': { title: (s) => `Portland Cement ${s.pack_lb || 94} lb. Bag`, ok: (s) => !s.pack_lb || s.pack_lb === '94', prices: [18.98, 19.48, 20.25, 21.0, 22.5, 23.9] },
  'concrete-mix': { title: (s) => `Concrete Mix ${s.pack_lb || 80} lb. Bag`, ok: (s) => !s.pack_lb || s.pack_lb === '80', prices: [5.28, 5.48, 5.95, 6.25, 6.6, 6.9] },
  'drywall-sheet': { title: (s) => `${s.thickness || '1/2'} in. x 4 ft. x 8 ft. Drywall Panel`, ok: (s) => !s.thickness || s.thickness === '1/2', prices: [13.9, 14.5, 15.2, 15.98, 16.4, 17.25] },
  'osb-sheet': { title: (s) => `${s.thickness || '7/16'} in. x 4 ft. x 8 ft. OSB Sheathing`, ok: (s) => !s.thickness || s.thickness === '7/16', prices: [14.2, 14.9, 15.75, 16.5, 17.3, 18.1] },
  'lumber-2x4': { title: (s) => `2 in. x 4 in. x ${s.length_ft || 8} ft. Framing Stud`, ok: (s) => !s.length_ft || s.length_ft === '8', prices: [3.1, 3.3, 3.55, 3.8, 4.1, 4.4] },
};

const common = (now) => ({
  currency: 'USD', availability: 'in_stock', taxBasis: 'excluded', deliveryBasis: 'excluded',
  sourceUpdatedAt: now.toISOString(), retrievedAt: now.toISOString(), sourceType: 'mock', synthetic: true,
});

export function createMockProvider() {
  return {
    name: 'mock',
    sellers: MOCK_SELLERS,
    async find({ material, spec }, { now, stores, scope }) {
      const c = CATALOG[material];
      if (!c || !c.ok(spec)) return { offers: [], issues: [] };
      if (scope === 'local') {
        const wanted = new Set((stores || []).map((s) => `${s.sellerId}|${s.storeId}`));
        const offers = MOCK_STORES.filter((s) => wanted.has(`${s.sellerId}|${s.storeId}`)).map((s, i) => ({
          ...common(now), sellerId: s.sellerId, productId: `MOCK-${material}-${s.storeId}`,
          url: `https://example.test/${material}/${s.storeId}`, title: c.title(spec),
          price: Math.round(c.prices[i % c.prices.length] * ZONE_FACTOR[s.zone] * 100) / 100,
          scope: { kind: 'store', storeId: s.storeId },
        }));
        return { offers, issues: [] };
      }
      const offers = c.prices.map((price, i) => ({
        ...common(now), sellerId: MOCK_SELLERS[i % MOCK_SELLERS.length].id, productId: `MOCK-${material}-${i + 1}`,
        url: `https://example.test/${material}/${i + 1}`, title: c.title(spec), price, scope: { kind: 'national_online' },
      }));
      return { offers, issues: [] };
    },
  };
}

// Fictional ZIP -> stores: ZIPs starting 9 are "west", starting 1 are "east". Everything else has no stores.
export function createMockLocator() {
  return async (zip) => {
    const zone = zip.startsWith('9') ? 'west' : zip.startsWith('1') ? 'east' : null;
    return MOCK_STORES.filter((s) => s.zone === zone).map((s, i) => ({ sellerId: s.sellerId, storeId: s.storeId, distanceMi: 3 + i * 4 }));
  };
}
