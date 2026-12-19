import test from 'node:test';
import assert from 'node:assert/strict';
import { PUBLIC_PRICE_SOURCES, COMMERCIAL_PROVIDER_GATES } from '../config/public-sources.js';

test('public datasets are classified by evidence level rather than all treated as retail offers', () => {
  const usccdb = PUBLIC_PRICE_SOURCES.find((s) => s.id === 'usccdb-v1');
  const canada = PUBLIC_PRICE_SOURCES.find((s) => s.id === 'canada-construction-material-index');
  const eu = PUBLIC_PRICE_SOURCES.find((s) => s.id === 'eu-construction-producer-prices');
  assert.equal(usccdb.use, 'candidate_unit_price_observations');
  assert.equal(canada.use, 'market_trend_context_only');
  assert.equal(eu.use, 'market_trend_context_only');
});

test('PriceAPI remains blocked until written permission covers public third-party use', () => {
  assert.equal(COMMERCIAL_PROVIDER_GATES.priceapi.status, 'blocked_pending_written_permission');
  assert.match(COMMERCIAL_PROVIDER_GATES.priceapi.productionGate, /Written permission/);
});

test('commercial providers have explicit cost and credential controls', () => {
  for (const id of ['dataforseo', 'brightdata', 'serpapi', 'priceapi']) {
    assert.ok(COMMERCIAL_PROVIDER_GATES[id].costControl);
    assert.ok(COMMERCIAL_PROVIDER_GATES[id].credential);
  }
});
