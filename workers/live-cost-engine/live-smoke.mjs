import assert from 'node:assert/strict';
import { parseTavilyResults } from './src/providers/tavily.js';
import { fetchOnsMarketSignal } from './src/providers/ons-ppi.js';

// This opt-in CI smoke test uses Tavily's free keyless Search mode and the public ONS API.
// It deliberately prints counts and status only: no page text, URLs, or seller data are logged.
const tavilyResponse = await fetch('https://api.tavily.com/search', {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    accept: 'application/json',
    'x-tavily-access-mode': 'keyless',
  },
  body: JSON.stringify({
    query: 'Portland cement 94 lb bag price United States USD in stock',
    search_depth: 'basic',
    max_results: 5,
    include_raw_content: true,
    max_age_hours: 0,
    country: 'united states',
  }),
  signal: AbortSignal.timeout(20_000),
});
if (tavilyResponse.status === 429) {
  const detail = (await tavilyResponse.text()).slice(0, 240);
  console.log(JSON.stringify({
    provider: 'tavily-keyless',
    status: 'rate_limited',
    retryAfter: tavilyResponse.headers.get('retry-after'),
    detail,
  }));
} else {
  assert.equal(tavilyResponse.status, 200, 'Tavily keyless Search must return HTTP 200 or an explicit 429 rate limit');
  const tavilyBody = await tavilyResponse.json();
  assert.ok(Array.isArray(tavilyBody.results), 'Tavily must return a results array');
  const pagesWithContent = tavilyBody.results.filter((row) => typeof row.raw_content === 'string' && row.raw_content.length >= 80);
  assert.ok(pagesWithContent.length > 0, 'Tavily must provide page-level content, not search snippets only');
  const parsed = parseTavilyResults(tavilyBody, {
    now: () => new Date(),
    market: 'US',
    approvedSellers: [],
  });
  assert.equal(parsed.offers.length, 0, 'Unreviewed domains must never become price offers');
  assert.ok(parsed.candidates.every((candidate) => candidate.sellerApproved === false), 'Discovered domains must remain unapproved candidates');
  console.log(JSON.stringify({
    provider: 'tavily-keyless',
    status: 'ok',
    searchResults: tavilyBody.results.length,
    pagesWithPageContent: pagesWithContent.length,
    unapprovedCandidates: parsed.candidates.length,
    acceptedOffersFromUnreviewedDomains: parsed.offers.length,
  }));
}

for (const material of ['portland-cement', 'concrete-mix', 'drywall-sheet', 'osb-sheet', 'lumber-2x4']) {
  const signal = await fetchOnsMarketSignal(material);
  assert.equal(signal.status, 'index_signal', 'ONS must return a usable index signal for ' + material);
  assert.ok(signal.latest && Number.isFinite(signal.latest.value), 'ONS latest observation must be numeric for ' + material);
  assert.equal(signal.market, 'GB');
  assert.equal(signal.range, undefined, 'An index must never become a retail price range');
  console.log(JSON.stringify({
    provider: 'ons-public-api',
    material,
    status: signal.status,
    latestPeriod: signal.latest.period,
    latestIndex: signal.latest.value,
    provisional: signal.latest.preliminary,
    observations: signal.observations,
  }));
}
