import { MARKETS, MATERIAL_FAMILIES, MONTHLY_SEARCH_CAP } from '../../config/discovery-plan.js';

const VARIANTS = [
  (q) => q,
  (q) => `${q} price per unit`,
  (q) => `${q} bulk pack price`,
  (q) => `${q} online building supplies`,
  (q) => `${q} retailer prices`,
  (q) => `${q} contractor trade price`,
  (q) => `${q} economy standard premium`,
  (q) => `${q} local supplier catalogue`,
];

function coverageScore(coverage = {}) {
  const offers = Number(coverage.comparableOffers || 0);
  const sellers = Number(coverage.distinctSellers || 0);
  const age = Number(coverage.ageDays ?? 999);
  // Lowest evidence coverage is searched first; stale data gets a bounded boost.
  return Math.max(0, 5 - Math.min(5, offers)) * 10
    + Math.max(0, 3 - Math.min(3, sellers)) * 8
    + Math.min(45, Math.max(0, age - 30)) / 3;
}

export function buildMonthlyQueryPlan({ coverage = {}, markets = MARKETS, families = MATERIAL_FAMILIES, cap = MONTHLY_SEARCH_CAP } = {}) {
  if (!Number.isInteger(cap) || cap < 0 || cap > MONTHLY_SEARCH_CAP) throw new RangeError('invalid_monthly_search_cap');
  const enabled = Object.entries(markets).filter(([, market]) => market.enabled).sort((a, b) => a[1].priority - b[1].priority);
  const configuredBudget = enabled.reduce((n, [, market]) => n + market.monthlyBudget, 0);
  if (configuredBudget > cap) throw new RangeError('market_budgets_exceed_cap');

  const plan = [];
  for (const [marketId, market] of enabled) {
    const candidates = [];
    for (const family of families) {
      const base = family.terms[marketId]?.[0];
      if (!base) continue;
      const key = `${marketId}:${family.id}`;
      const score = coverageScore(coverage[key]);
      VARIANTS.forEach((makeQuery, variantIndex) => candidates.push({
        market: marketId, country: market.searchCountry, language: market.language,
        currency: market.currency, materialFamily: family.id, calculatorMaterial: family.calculatorMaterial || null,
        variant: variantIndex, query: makeQuery(base), coverageScore: score,
      }));
    }
    // Interleave families: the first pass covers every material before spending on refinements.
    candidates.sort((a, b) => a.variant - b.variant || b.coverageScore - a.coverageScore || a.materialFamily.localeCompare(b.materialFamily));
    const budget = Math.min(market.monthlyBudget, cap - plan.length);
    plan.push(...candidates.slice(0, budget));
  }
  return plan;
}
