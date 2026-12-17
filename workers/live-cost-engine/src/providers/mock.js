// SYNTHETIC fixtures. Fictional sellers on example.test. Never real prices; every offer is flagged synthetic.
const SELLERS = ['Example Home Supply', 'Sample Lumber Co', 'Demo Builders Depot', 'Fixture Hardware'];

const CATALOG = {
  'portland-cement': { title: (s) => `Portland Cement ${s.pack_lb || 94} lb. Bag`, ok: (s) => !s.pack_lb || s.pack_lb === '94', prices: [18.98, 19.48, 20.25, 21.0, 22.5, 23.9] },
  'concrete-mix': { title: (s) => `Concrete Mix ${s.pack_lb || 80} lb. Bag`, ok: (s) => !s.pack_lb || s.pack_lb === '80', prices: [5.28, 5.48, 5.95, 6.25, 6.6, 6.9] },
  'drywall-sheet': { title: (s) => `${s.thickness || '1/2'} in. x 4 ft. x 8 ft. Drywall Panel`, ok: (s) => !s.thickness || s.thickness === '1/2', prices: [13.9, 14.5, 15.2, 15.98, 16.4, 17.25] },
  'osb-sheet': { title: (s) => `${s.thickness || '7/16'} in. x 4 ft. x 8 ft. OSB Sheathing`, ok: (s) => !s.thickness || s.thickness === '7/16', prices: [14.2, 14.9, 15.75, 16.5, 17.3, 18.1] },
  'lumber-2x4': { title: (s) => `2 in. x 4 in. x ${s.length_ft || 8} ft. Framing Stud`, ok: (s) => !s.length_ft || s.length_ft === '8', prices: [3.1, 3.3, 3.55, 3.8, 4.1, 4.4] },
};

export function createMockProvider() {
  return {
    name: 'mock',
    async find({ material, spec }, { now }) {
      const c = CATALOG[material];
      if (!c || !c.ok(spec)) return { offers: [], issues: [] };
      const offers = c.prices.map((price, i) => ({
        seller: SELLERS[i % SELLERS.length],
        url: `https://example.test/${material}/${i + 1}`,
        title: c.title(spec),
        price,
        currency: 'USD',
        availability: 'in_stock',
        retrievedAt: now.toISOString(),
        verified: true,
        synthetic: true,
        sourceType: 'mock',
      }));
      return { offers, issues: [] };
    },
  };
}
