import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMonthlyQueryPlan } from '../src/discovery/planner.js';
import { MONTHLY_SEARCH_CAP, MARKETS } from '../config/discovery-plan.js';

test('monthly planner spends the configured 250-query primary-market budget without exceeding it', () => {
  const plan = buildMonthlyQueryPlan();
  assert.equal(plan.length, MONTHLY_SEARCH_CAP);
  assert.equal(plan.filter((q) => q.market === 'US').length, 150);
  assert.equal(plan.filter((q) => q.market === 'GB').length, 100);
  assert.equal(plan.filter((q) => q.market === 'CA').length, 0);
  assert.ok(plan.every((q) => q.query && q.currency && q.country));
});

test('query plan covers every material family before repeating query variants', () => {
  const plan = buildMonthlyQueryPlan();
  for (const market of ['US', 'GB']) {
    const ids = new Set(plan.filter((q) => q.market === market && q.variant === 0).map((q) => q.materialFamily));
    assert.equal(ids.size, 20);
  }
});

test('planner prioritizes material families with missing/stale evidence', () => {
  const coverage = { 'US:cement': { comparableOffers: 5, distinctSellers: 3, ageDays: 5 } };
  const plan = buildMonthlyQueryPlan({ coverage });
  const firstRefinement = plan.filter((q) => q.market === 'US' && q.variant === 1);
  assert.notEqual(firstRefinement[0].materialFamily, 'cement');
});

test('EU markets are not searched before phase-one coverage gate is implemented and passed', () => {
  const plan = buildMonthlyQueryPlan();
  assert.ok(plan.every((q) => !['FR', 'DE', 'IT', 'ES', 'NL'].includes(q.market)));
  assert.equal(Object.values(MARKETS).filter((m) => m.enabled).length, 2);
  assert.equal(MARKETS.CA.enabled, false);
});

test('invalid caps and overallocated market budgets fail closed', () => {
  assert.throws(() => buildMonthlyQueryPlan({ cap: 251 }), /invalid_monthly_search_cap/);
  const tooMuch = { ...MARKETS, US: { ...MARKETS.US, monthlyBudget: 200 } };
  assert.throws(() => buildMonthlyQueryPlan({ markets: tooMuch }), /market_budgets_exceed_cap/);
});
