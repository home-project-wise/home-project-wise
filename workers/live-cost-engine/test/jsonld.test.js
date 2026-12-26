import test from 'node:test';
import assert from 'node:assert/strict';
import { extractOffers } from '../src/providers/jsonld.js';

const baseOffer = {
  '@type': 'Offer',
  price: '6.75',
  priceCurrency: 'USD',
  availability: 'https://schema.org/InStock',
};

const html = (offer) => '<script type="application/ld+json">' + JSON.stringify({
  '@type': 'Product',
  name: 'Concrete Mix 80 lb Bag',
  sku: 'SKU-80LB',
  offers: offer,
}) + '</script>';

test('JSON-LD product offers without location restrictions may be considered national candidates', () => {
  const result = extractOffers(html(baseOffer), {
    sellerId: 'web:example.com',
    pageUrl: 'https://example.com/p/concrete-mix-80lb',
  });
  assert.equal(result.offers.length, 1);
  assert.deepEqual(result.offers[0].scope, { kind: 'national_online' });
});

test('JSON-LD offers tied to a store or eligibility region are not labelled national', () => {
  for (const restricted of [
    { ...baseOffer, availableAtOrFrom: { '@type': 'Place', name: 'Store 17' } },
    { ...baseOffer, eligibleRegion: { '@type': 'State', name: 'New Jersey' } },
  ]) {
    const result = extractOffers(html(restricted), {
      sellerId: 'web:example.com',
      pageUrl: 'https://example.com/p/concrete-mix-80lb',
    });
    assert.equal(result.offers.length, 1);
    assert.deepEqual(result.offers[0].scope, { kind: 'unknown' });
  }
});
