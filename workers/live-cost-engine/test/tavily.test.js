import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSearchQuery, parseTavilyResults, searchTavily } from '../src/providers/tavily.js';
import { getPrices } from '../src/engine.js';
import { buildProviders } from '../src/worker.js';

const now = new Date('2026-12-21T10:00:00.000Z');
const page = (url, title = 'Portland Cement 94 lb Bag') => ({
  url, title, score: 0.91,
  // This represents page-level extracted content. Search snippets are intentionally not accepted.
  raw_content: [
    title,
    'Product details and specifications for this building material.',
    'Price: $14.99',
    'Availability: In Stock',
    'Online ordering is available for this product.',
  ].join('\n'),
});

test('buildSearchQuery includes material, requested specification and market', () => {
  const q = buildSearchQuery('portland-cement', { pack_lb: '94' }, 'US');
  assert.match(q, /Portland cement/);
  assert.match(q, /94 lb/);
  assert.match(q, /United States USD/);
});

test('parseTavilyResults accepts one clear current page price, not search snippets', () => {
  const parsed = parseTavilyResults({ results: [page('https://shop.example/products/portland-cement-94lb')] }, { now: () => now });
  assert.equal(parsed.offers.length, 1);
  assert.equal(parsed.offers[0].price, 14.99);
  assert.equal(parsed.offers[0].currency, 'USD');
  assert.equal(parsed.offers[0].availability, 'in_stock');
  assert.equal(parsed.sellers[0].id, 'web:shop.example');
  assert.equal(parsed.offers[0].retrievedAt, now.toISOString());
});

test('parseTavilyResults rejects snippet-only, ambiguous-price and unavailable pages', () => {
  const snippet = { url: 'https://shop.example/p/abc', title: 'Portland Cement 94 lb Bag', content: 'Price $14.99 in stock' };
  const ambiguous = page('https://shop.example/p/def');
  ambiguous.raw_content += '\nSale Price: $19.99';
  const unavailable = page('https://shop.example/p/ghi');
  unavailable.raw_content = unavailable.raw_content.replace('In Stock', 'Out of Stock');
  const parsed = parseTavilyResults({ results: [snippet, ambiguous, unavailable] }, { now: () => now });
  assert.equal(parsed.offers.length, 0);
});

test('parseTavilyResults excludes known blocked retailer domains and low relevance results', () => {
  const blocked = page('https://www.homedepot.com/p/portland-cement-94lb');
  const low = { ...page('https://shop.example/p/low'), score: 0.1 };
  const parsed = parseTavilyResults({ results: [blocked, low] }, { now: () => now });
  assert.equal(parsed.offers.length, 0);
});

test('searchTavily uses the free basic-search path and forces a live refresh request', async () => {
  let sent;
  const fetchImpl = async (_url, options) => {
    sent = options;
    return { status: 200, json: async () => ({ results: [page('https://shop.example/products/cement-94lb')] }) };
  };
  const result = await searchTavily({ apiKey: 'test-key', query: 'Portland cement price', fetchImpl, now: () => now });
  assert.equal(result.offers.length, 1);
  assert.equal(sent.headers.authorization, 'Bearer test-key');
  const body = JSON.parse(sent.body);
  assert.equal(body.search_depth, 'basic');
  assert.equal(body.max_age_hours, 0);
  assert.equal(body.include_raw_content, true);
});

test('searchTavily maps rate limits and authentication errors without leaking details', async () => {
  await assert.rejects(() => searchTavily({ apiKey: 'x', query: 'cement', fetchImpl: async () => ({ status: 429 }) }), (e) => e.code === 'rate_limited');
  await assert.rejects(() => searchTavily({ apiKey: 'x', query: 'cement', fetchImpl: async () => ({ status: 401 }) }), (e) => e.code === 'search_auth');
});

test('engine combines independent public-search sellers into a trusted range', async () => {
  const provider = {
    name: 'test-search',
    async find() {
      const offers = [];
      const sellers = [];
      for (let s = 1; s <= 3; s++) {
        const host = `seller${s}.example`;
        sellers.push({ id: `web:${host}`, label: host, hosts: [host] });
        for (let i = 1; i <= 2; i++) offers.push({
          sellerId: `web:${host}`, productId: `cement-${s}-${i}`,
          title: 'Portland Cement 94 lb Bag', price: 14 + s + i / 10,
          currency: 'USD', url: `https://${host}/products/cement-${s}-${i}`,
          availability: 'in_stock', taxBasis: 'excluded', deliveryBasis: 'excluded',
          scope: { kind: 'national_online' }, retrievedAt: now.toISOString(),
          sourceType: 'search_api_observed',
        });
      }
      return { offers, sellers, issues: [] };
    },
  };
  const result = await getPrices({ material: 'portland-cement', zip: '10001', scope: 'national' }, {
    providers: [provider], mode: 'live', now: () => now, maxAgeHours: 1,
  });
  assert.equal(result.status, 'range');
  assert.equal(result.range.offerCount, 6);
  assert.equal(result.range.sellerCount, 3);
});

test('Worker enables web search only when a server-side Tavily secret is present', () => {
  const enabled = buildProviders({ TAVILY_API_KEY: 'secret' });
  assert.equal(enabled.mode, 'live');
  assert.ok(enabled.providers.some((p) => p.name === 'public-web-search'));
  const disabled = buildProviders({});
  assert.equal(disabled.mode, 'mock');
});

test('parseTavilyResults rejects misleading stock, price and currency signals', () => {
  const cases = [
    ['In Stock', 'Not in stock'],
    ['Price: $14.99', 'Price match guarantee on orders over $50'],
    ['Price: $14.99', 'Price per pallet: $499.00'],
    ['Price: $14.99', 'Price: C$18.99'],
  ];
  for (const [from, to] of cases) {
    const p = page('https://shop.example/products/cement-94lb');
    p.raw_content = p.raw_content.replace(from, to);
    assert.equal(parseTavilyResults({ results: [p] }, { now: () => now }).offers.length, 0, to);
  }
  const foreign = page('https://shop.example.ca/products/cement-94lb');
  assert.equal(parseTavilyResults({ results: [foreign] }, { now: () => now }).offers.length, 0);
});

test('parseTavilyResults counts subdomains of one site as one seller', () => {
  const results = ['www', 'store'].map((s) => page(`https://${s}.seller.com/products/cement-${s}`));
  assert.equal(parseTavilyResults({ results }, { now: () => now }).sellers.length, 1);
});

test('parseTavilyResults keeps separate shops on a shared platform as separate sellers', () => {
  const results = ['alpha', 'beta'].map((s) => page(`https://${s}.myshopify.com/products/cement-${s}`));
  const ids = parseTavilyResults({ results }, { now: () => now }).sellers.map((s) => s.id);
  assert.deepEqual(ids, ['web:alpha.myshopify.com', 'web:beta.myshopify.com']);
});


test('parses common live US retailer price formats within the matching product section', () => {
  const shell = {
    url: 'https://www.shelllumber.com/products/drywall-5-8-in-reg-type-x-4-ft-x-8-ft',
    title: 'Drywall 5/8 In. Reg Type-X 4 Ft. x 8 Ft. – Shell Lumber and Hardware',
    score: 0.96,
    raw_content: [
      '# Drywall 5/8 In. Reg Type-X 4 Ft. x 8 Ft.',
      'Our Item #: VSHE5848RD',
      'Store Pickup Today',
      '317 in stock',
      'Regular price $18.99',
      'Unit: EA',
      'Related product',
      'Regular price $12.99',
      'In stock',
    ].join('\n'),
  };
  const lumber = {
    url: 'https://mbspbs.com/p/2-in-x-4-in-x-8-ft-2-btr-douglas-fir/2408FL',
    title: '2 in. x 4 in. x 8 ft. #2 & btr. Douglas Fir at Moscow & Pullman Building Supply | Framing Lumber',
    score: 0.95,
    raw_content: [
      '# 2 in. x 4 in. x 8 ft. #2 & btr. Douglas Fir',
      'SKU: 2408FL',
      '## $3.95 /each',
      '3342 In Stock',
      'In-Store Pick-Up',
      'Delivery Available',
      'Related product',
      '$18.99',
    ].join('\n'),
  };
  const parsed = parseTavilyResults({ results: [shell, lumber] }, { now: () => now });
  assert.equal(parsed.offers.length, 2);
  assert.deepEqual(parsed.offers.map((offer) => offer.price), [18.99, 3.95]);
  assert.deepEqual(parsed.sellers.map((seller) => seller.id), ['web:shelllumber.com', 'web:mbspbs.com']);
});

test('product-section parser still rejects conflicting prices and explicit unavailable status', () => {
  const conflicting = {
    ...page('https://shop.example/products/cement-94lb'),
    raw_content: [
      'Portland Cement 94 lb Bag',
      'Regular price $14.99',
      'Sale price $12.99',
      'In Stock',
    ].join('\n'),
  };
  const soldOut = {
    ...page('https://shop.example/products/cement-94lb-sold'),
    raw_content: [
      'Portland Cement 94 lb Bag',
      'Regular price $14.99',
      'Currently unavailable',
    ].join('\n'),
  };
  const parsed = parseTavilyResults({ results: [conflicting, soldOut] }, { now: () => now });
  assert.equal(parsed.offers.length, 0);
});



test('rejects original price, unanchored pages, wrong pack size and white cement', () => {
  const originalOnly = page('https://shop.example/products/cement-94lb');
  originalOnly.raw_content = originalOnly.raw_content.replace('Price: $14.99', 'Original price: $14.99');
  const unanchored = page('https://shop.example/products/cement-94lb');
  unanchored.raw_content = 'Unrelated masonry product details and specifications for a different item with a complete descriptive paragraph.\\nPrice: $14.99\\nIn Stock';
  const wrongPack = page('https://shop.example/products/cement-94lb');
  const white = page('https://shop.example/products/white-portland-cement-94lb', 'White Portland Cement 94 lb Bag');
  white.raw_content = white.raw_content.replace('Portland Cement 94 lb Bag', 'White Portland Cement 94 lb Bag');
  assert.equal(parseTavilyResults({ results: [originalOnly] }, { now: () => now }).offers.length, 0);
  assert.equal(parseTavilyResults({ results: [unanchored] }, { now: () => now }).offers.length, 0);
  assert.equal(parseTavilyResults({ results: [wrongPack] }, { now: () => now, spec: { pack_lb: '80' } }).offers.length, 0);
  assert.equal(parseTavilyResults({ results: [white] }, { now: () => now, material: 'portland-cement', spec: { pack_lb: '94' } }).offers.length, 0);
});

test('parses UK product prices only when VAT and separate delivery are explicit', () => {
  const sheet = {
    url: 'https://sheetmaterialswholesale.co.uk/12-5mm-standard-plasterboard-square-edge-2400-x-1200mm',
    title: '12.5mm Standard Plasterboard Square Edge 2400 x 1200mm',
    score: 0.96,
    raw_content: [
      '# 12.5mm Standard Plasterboard Square Edge 2400 x 1200mm',
      '£10.20 Inc VAT',
      'In Stock',
      'Delivery charges apply',
      'Related product',
      '£12.30 Inc VAT',
      'In Stock',
    ].join('\n'),
  };
  const second = {
    url: 'https://northernbuildingmaterials.co.uk/products/standard-plasterboard-12-5mm-2400x1200',
    title: 'Standard Plasterboard 12.5mm 2400 x 1200mm',
    score: 0.94,
    raw_content: [
      '# Standard Plasterboard 12.5mm 2400 x 1200mm',
      'Regular price £11.05 inc VAT',
      'In stock',
      'Delivery costs calculated at checkout',
    ].join('\n'),
  };
  const exVatOnly = {
    ...sheet,
    url: 'https://trade.example.co.uk/products/plasterboard-ex-vat',
    raw_content: [
      '# 12.5mm Standard Plasterboard Square Edge 2400 x 1200mm',
      '£8.50 ex VAT',
      'In Stock',
      'Delivery charges apply',
    ].join('\n'),
  };
  const noDeliveryBasis = {
    ...sheet,
    url: 'https://another.example.co.uk/products/plasterboard',
    raw_content: [
      '# 12.5mm Standard Plasterboard Square Edge 2400 x 1200mm',
      '£10.20 Inc VAT',
      'In Stock',
    ].join('\n'),
  };
  const sitewideDelivery = {
    ...sheet,
    url: 'https://sitewide.example.co.uk/products/plasterboard',
    raw_content: [
      '# 12.5mm Standard Plasterboard Square Edge 2400 x 1200mm',
      '£10.20 Inc VAT',
      'In Stock',
      'Related product',
      'Delivery charges apply across the site.',
    ].join('\n'),
  };
  const soldOut = {
    ...sheet,
    url: 'https://soldout.example.co.uk/products/plasterboard',
    raw_content: [
      '# 12.5mm Standard Plasterboard Square Edge 2400 x 1200mm',
      '£10.20 Inc VAT',
      'Sold out',
      'Delivery charges apply',
    ].join('\n'),
  };
  const foreign = {
    ...sheet,
    url: 'https://merchant.ca/products/plasterboard',
  };
  const parsed = parseTavilyResults({ results: [sheet, second, exVatOnly, noDeliveryBasis, sitewideDelivery, soldOut, foreign] }, { now: () => now, market: 'GB' });
  assert.equal(parsed.offers.length, 3);
  assert.deepEqual(parsed.offers.map((offer) => offer.price), [10.2, 11.05, 10.2]);
  assert.deepEqual(parsed.offers.map((offer) => offer.currency), ['GBP', 'GBP', 'GBP']);
  assert.deepEqual(parsed.offers.map((offer) => offer.taxBasis), ['included', 'included', 'included']);
  assert.deepEqual(parsed.sellers.map((seller) => seller.id), [
    'web:sheetmaterialswholesale.co.uk',
    'web:northernbuildingmaterials.co.uk',
    'web:example.co.uk',
  ]);
});

test('UK search queries include metric specification and GBP VAT context', () => {
  const query = buildSearchQuery('uk-plasterboard-125mm', { thickness_mm: 12.5 }, 'GB');
  assert.match(query, /12\.5 mm/);
  assert.match(query, /United Kingdom GBP including VAT/);
});
