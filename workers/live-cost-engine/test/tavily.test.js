import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSearchQuery, parseTavilyResults, searchTavily, createTavilyProvider, hasLocalPriceOnly } from '../src/providers/tavily.js';
import { getPrices } from '../src/engine.js';

const now = new Date('2026-12-21T10:00:00.000Z');
const approvedSellers = (...domains) => domains.map((domain) => ({ id: 'web:' + domain, label: domain, hosts: [domain], termsReviewed: true, automatedUseAllowed: true }));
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
  const parsed = parseTavilyResults({ results: [page('https://shop.example/products/portland-cement-94lb')] }, { now: () => now, approvedSellers: approvedSellers('shop.example') });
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
  const parsed = parseTavilyResults({ results: [snippet, ambiguous, unavailable] }, { now: () => now, approvedSellers: approvedSellers('shop.example') });
  assert.equal(parsed.offers.length, 0);
});

test('parseTavilyResults excludes known blocked retailer domains and low relevance results', () => {
  const blocked = page('https://www.homedepot.com/p/portland-cement-94lb');
  const aggregate = page('https://materialsmarketplace.co.uk/product/cement-25kg');
  const index = page('https://buildrule.com/material-prices');
  const restricted = page('https://insulationwholesale.co.uk/products/plasterboard');
  const explicitRestrictions = [
    'insulationuk.co.uk', 'roofingoutlet.co.uk', 'huwsgray.co.uk',
    'buildingshop.co.uk', 'builderdepot.co.uk', 'selcobw.com', 'beesleyandfildes.co.uk',
    'theyardnj.com', 'farmstore.com', 'paulbhardware.com', 'screwfix.com', 'wickes.co.uk', 'travisperkins.co.uk',
  ].map((domain) => page('https://' + domain + '/products/material'));
  const low = { ...page('https://shop.example/p/low'), score: 0.1 };
  const parsed = parseTavilyResults({ results: [blocked, aggregate, index, restricted, ...explicitRestrictions, low] }, { now: () => now, approvedSellers: approvedSellers('shop.example') });
  assert.equal(parsed.offers.length, 0);
});

test('searchTavily uses the free basic-search path and forces a live refresh request', async () => {
  let sent;
  const fetchImpl = async (_url, options) => {
    sent = options;
    return { status: 200, json: async () => ({ results: [page('https://shop.example/products/cement-94lb')] }) };
  };
  const result = await searchTavily({ apiKey: 'test-key', query: 'Portland cement price', fetchImpl, now: () => now, approvedSellers: approvedSellers('shop.example') });
  assert.equal(result.offers.length, 1);
  assert.equal(sent.headers.authorization, 'Bearer test-key');
  const body = JSON.parse(sent.body);
  assert.equal(body.search_depth, 'basic');
  assert.equal(body.max_age_hours, 0);
  assert.equal(body.include_raw_content, true);
});

test('searchTavily uses free keyless access when no API key is supplied', async () => {
  let sent;
  const fetchImpl = async (_url, options) => {
    sent = options;
    return { status: 200, json: async () => ({ results: [page('https://shop.example/products/cement-94lb')] }) };
  };
  const result = await searchTavily({ query: 'Portland cement price', fetchImpl, now: () => now, approvedSellers: approvedSellers('shop.example') });
  assert.equal(result.offers.length, 1);
  assert.equal(sent.headers['x-tavily-access-mode'], 'keyless');
  assert.equal(sent.headers.authorization, undefined);
});

test('scheduled Tavily discovery stores unknown sellers as candidates but only approved sellers become offers', async () => {
  const approvedSellers = [{ id: 'web:shop.example', label: 'shop.example', hosts: ['shop.example'], termsReviewed: true, automatedUseAllowed: true }];
  const fetchImpl = async () => ({ status: 200, json: async () => ({ results: [
    page('https://shop.example/products/cement-94lb'),
    page('https://unknown.example/products/cement-94lb'),
  ] }) });
  const provider = createTavilyProvider({ apiKey: 'test-key', fetchImpl, approvedSellers });
  const result = await provider.find({ material: 'portland-cement', spec: { pack_lb: '94' } }, { now, scope: 'national', market: 'US' });
  assert.equal(result.offers.length, 1);
  assert.equal(result.sellers.length, 1);
  assert.equal(result.sellers[0].termsReviewed, true);
  assert.equal(result.candidates.length, 2);
  assert.equal(result.candidates.find((candidate) => candidate.host === 'unknown.example').sellerApproved, false);
  assert.ok(result.issues.some((issue) => issue.reason === 'seller_terms_unreviewed'));
});

test('search-derived offers are rejected unless the seller registry confirms automated-use review', async () => {
  const provider = {
    name: 'unreviewed-search',
    sellers: [{ id: 'web:unreviewed.example', label: 'unreviewed.example', hosts: ['unreviewed.example'] }],
    async find() {
      return { offers: [{
        sellerId: 'web:unreviewed.example', productId: 'cement-94lb', title: 'Portland Cement 94 lb Bag',
        price: 14.99, currency: 'USD', url: 'https://unreviewed.example/products/cement-94lb',
        availability: 'in_stock', taxBasis: 'excluded', deliveryBasis: 'excluded',
        scope: { kind: 'national_online' }, retrievedAt: now.toISOString(), sourceType: 'search_api_observed',
      }] };
    },
  };
  const result = await getPrices({ material: 'portland-cement', zip: '10001', scope: 'national' }, {
    providers: [provider], mode: 'live', now: () => now, maxAgeHours: 1,
  });
  assert.equal(result.status, 'insufficient_evidence');
  assert.equal(result.rejected.merchant_terms_not_eligible, 1);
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
        sellers.push({ id: `web:${host}`, label: host, hosts: [host], termsReviewed: true, automatedUseAllowed: true });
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
    assert.equal(parseTavilyResults({ results: [p] }, { now: () => now, approvedSellers: approvedSellers('shop.example') }).offers.length, 0, to);
  }
  const foreign = page('https://shop.example.ca/products/cement-94lb');
  assert.equal(parseTavilyResults({ results: [foreign] }, { now: () => now }).offers.length, 0);
});

test('local-price detector recognizes store-scoped cues in text and HTML', () => {
  assert.equal(hasLocalPriceOnly('Prices and availability vary by store. Enter your ZIP code for local pricing.'), true);
  assert.equal(hasLocalPriceOnly('<p>Pricing is based on your location.</p>'), true);
  assert.equal(hasLocalPriceOnly('<script>var note = "local store pricing";</script><p>Price: $19.99</p>'), false);
  assert.equal(hasLocalPriceOnly('<p>Price: $19.99. In Stock.</p>'), false);
});

test('Tavily rejects branch-specific prices from national online evidence', () => {
  const local = page('https://shop.example/products/cement-94lb');
  local.raw_content += '\nLocal store prices may vary by location. Enter your ZIP code for local pricing.';
  const parsed = parseTavilyResults({ results: [local] }, { now: () => now, approvedSellers: approvedSellers('shop.example') });
  assert.equal(parsed.offers.length, 0);
  assert.ok(parsed.issues.some((issue) => issue.reason === 'price_scope_not_national'));
});

test('parseTavilyResults counts subdomains of one site as one seller', () => {
  const results = ['www', 'store'].map((s) => page(`https://${s}.seller.com/products/cement-${s}`));
  assert.equal(parseTavilyResults({ results }, { now: () => now, approvedSellers: approvedSellers('seller.com') }).sellers.length, 1);
});

test('parseTavilyResults keeps separate shops on a shared platform as separate sellers', () => {
  const results = ['alpha', 'beta'].map((s) => page(`https://${s}.myshopify.com/products/cement-${s}`));
  const ids = parseTavilyResults({ results }, { now: () => now, approvedSellers: approvedSellers('alpha.myshopify.com', 'beta.myshopify.com') }).sellers.map((s) => s.id);
  assert.deepEqual(ids, ['web:alpha.myshopify.com', 'web:beta.myshopify.com']);
});


const ukPage = (url, title = '12.5mm Plasterboard 2400 x 1200mm Tapered Edge') => ({
  url, title, score: 0.93,
  raw_content: [
    title,
    'Product dimensions and specifications for this plasterboard panel.',
    'Price: £11.40 inc VAT',
    'Availability: In Stock',
    'Delivery charges are additional and calculated separately.',
  ].join('\n'),
});

test('GB search query uses metric specifications and country-specific language', () => {
  const q = buildSearchQuery('drywall-sheet', { thickness_mm: '12.5' }, 'GB');
  assert.match(q, /plasterboard/);
  assert.match(q, /12.5mm/);
  assert.match(q, /united kingdom/);
  assert.match(q, /inc VAT/);
});

test('GB parser accepts GBP only with explicit VAT-inclusive price, stock and separate delivery', () => {
  const parsed = parseTavilyResults({ results: [ukPage('https://shop.example.co.uk/products/12-5mm-plasterboard')] }, { now: () => now, market: 'GB', approvedSellers: approvedSellers('example.co.uk') });
  assert.equal(parsed.offers.length, 1);
  assert.equal(parsed.offers[0].price, 11.4);
  assert.equal(parsed.offers[0].currency, 'GBP');
  assert.equal(parsed.offers[0].taxBasis, 'included');
  assert.equal(parsed.offers[0].deliveryBasis, 'excluded');
  assert.equal(parsed.sellers[0].id, 'web:example.co.uk');
});

test('GB parser rejects VAT-unknown, ex-VAT, delivery-bundled and ambiguous pages', () => {
  const noVat = ukPage('https://a.example.co.uk/products/board');
  noVat.raw_content = noVat.raw_content.replace('inc VAT', 'ex VAT');
  const noDelivery = ukPage('https://b.example.co.uk/products/board');
  noDelivery.raw_content = noDelivery.raw_content.replace('Delivery charges are additional and calculated separately.', 'Free delivery included in the price.');
  const ambiguous = ukPage('https://c.example.co.uk/products/board');
  ambiguous.raw_content += '\nSale price: £9.99 inc VAT';
  const parsed = parseTavilyResults({ results: [noVat, noDelivery, ambiguous] }, { now: () => now, market: 'GB', approvedSellers: approvedSellers('example.co.uk') });
  assert.equal(parsed.offers.length, 0);
});

test('GB search requests target the UK and reject unsupported markets', async () => {
  let sent;
  const fetchImpl = async (_url, options) => {
    sent = JSON.parse(options.body);
    return { status: 200, json: async () => ({ results: [ukPage('https://seller.co.uk/products/plasterboard-125')] }) };
  };
  const result = await searchTavily({ apiKey: 'test-key', query: 'plasterboard 12.5mm', fetchImpl, now: () => now, market: 'GB', approvedSellers: approvedSellers('seller.co.uk') });
  assert.equal(sent.country, 'united kingdom');
  assert.equal(result.offers.length, 1);
  await assert.rejects(() => searchTavily({ apiKey: 'x', query: 'cement', market: 'CA' }), (e) => e.code === 'unsupported_market');
});


test('GB parser recognizes explicit delivery-charge wording without accepting bundled delivery', () => {
  const pageWithSeparateDelivery = ukPage('https://separate.example.co.uk/products/board');
  pageWithSeparateDelivery.raw_content = pageWithSeparateDelivery.raw_content.replace(
    'Delivery charges are additional and calculated separately.',
    'Delivery charges and postcode coverage apply.',
  );
  const bundled = ukPage('https://bundled.example.co.uk/products/board');
  bundled.raw_content = bundled.raw_content.replace(
    'Delivery charges are additional and calculated separately.',
    'Delivery is included in the product price.',
  );
  const parsed = parseTavilyResults({ results: [pageWithSeparateDelivery, bundled] }, { now: () => now, market: 'GB', approvedSellers: approvedSellers('example.co.uk') });
  assert.equal(parsed.offers.length, 1);
  assert.equal(parsed.offers[0].sellerId, 'web:example.co.uk');
});
