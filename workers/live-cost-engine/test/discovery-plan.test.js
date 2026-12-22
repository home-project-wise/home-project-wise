import test from 'node:test';
import assert from 'node:assert/strict';
import { MONTHLY_SEARCH_CAP, MARKETS, MATERIAL_FAMILIES, PROVIDERS, COVERAGE_GATES } from '../config/discovery-plan.js';

test('primary market monthly allocations use the full but never exceed the 250-search ceiling', () => {
  const active = Object.values(MARKETS).filter((m) => m.enabled);
  assert.deepEqual(active.map((m) => m.monthlyBudget), [150, 100]);
  assert.equal(active.reduce((n, m) => n + m.monthlyBudget, 0), MONTHLY_SEARCH_CAP);
  assert.equal(active.length, 2);
  assert.equal(MARKETS.CA.enabled, false);
  assert.equal(MARKETS.CA.monthlyBudget, 0);
});

test('all five requested EU markets are configured but remain deferred in phase one', () => {
  for (const id of ['FR', 'DE', 'IT', 'ES', 'NL']) {
    assert.equal(MARKETS[id].enabled, false);
    assert.equal(MARKETS[id].monthlyBudget, 0);
    assert.equal(MARKETS[id].phase, 3);
  }
});

test('material discovery catalogue covers 20 high-value home-project material families', () => {
  assert.equal(MATERIAL_FAMILIES.length, 20);
  assert.ok(MATERIAL_FAMILIES.every((m) => m.id && m.label && m.terms.US && m.terms.GB && m.terms.CA));
  assert.ok(MATERIAL_FAMILIES.some((m) => m.calculatorMaterial === 'portland-cement'));
});

test('commercial paid search and scraping providers are disabled under the free-only policy', () => {
  assert.equal(PROVIDERS.tavily.enabled, true);
  assert.equal(PROVIDERS.tavily.monthlyHardCap, 250);
  assert.equal(PROVIDERS.tavily.paidFallback, false);
  for (const id of ['serpapi', 'dataforseo', 'brightdata', 'priceapi']) assert.equal(PROVIDERS[id].enabled, false);
  assert.equal(PROVIDERS.priceapi.enabled, false);
  assert.match(PROVIDERS.priceapi.productionStatus, /written_third_party_data_rights/);
});

test('all production provider credentials are environment secret names, never literal values', () => {
  for (const [id, provider] of Object.entries(PROVIDERS)) {
    if (id === 'priceapi') continue;
    assert.equal(typeof provider.env, 'string');
    assert.ok(!provider.env.includes('='));
  }
  assert.equal(COVERAGE_GATES.minimumDistinctSellers, 3);
  assert.equal(COVERAGE_GATES.minimumComparableOffers, 6);
  assert.equal(COVERAGE_GATES.canadaActivationRequiresPrimaryMarketsPass, true);
  assert.equal(COVERAGE_GATES.euActivationRequiresCanadaPass, true);
});
