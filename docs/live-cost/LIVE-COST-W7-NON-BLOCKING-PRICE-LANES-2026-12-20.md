# Live Cost W7: a price engine that never stops on one store's policy

Date: 2026-12-20. Lane: technical design (Claude). Status: proposal for owner decision, no code, no source approved, no price collected.

## 1. The request, split in two
The owner asked for an engine that keeps collecting prices, does not stop because of store policies, and shows a reliable, current price range per place without naming a source.

- **Part A, no visible source: yes.** Visitors see a calculated range, never a retailer, URL or SKU. PR #666 already does this in its public projection. Nothing here changes it.
- **Part B, "do not stop because of store policies": the engine must not depend on any single store.** It must not get around a store's terms, robots rules or blocks. A store that forbids automated extraction (or answers 403) is simply a lane that is off. The engine keeps going on the other lanes.

Why not drop internal provenance as well: a range nobody can trace is a guess with a number on it. Internal evidence (source, time, unit, geography, licence) is what makes "reliable" true, and it is needed for dedupe, refresh and audits. It stays internal; it is just not displayed.

## 2. What "never stops" means technically
The engine answers every request with the best evidence tier it has, and says honestly which one.

| Lane | Evidence | Needs | Visible to visitor |
|---|---|---|---|
| L1 Licensed feeds and APIs | Observed offers | Affiliate product feeds (the repo already tracks Awin in `docs/AWIN_AFFILIATE_CATALOG.md`), official merchant APIs, partner data with written display rights | Range, "market estimate" |
| L2 Terms-reviewed merchant pages | Observed offers | Per merchant: terms reviewed, robots allow, `termsReviewed: true` in a reviewed PR | Range |
| L3 Open official data | Officially derived | USCCDB rows, UK DBT, DOSM, BLS (trend only) with row-level licence | Benchmark or trend, labelled |
| L4 Visitor-entered receipts and quotes | Visitor-entered | Consent, outlier rules, aggregation only | Range only after the sample gate |
| L5 Anchored model (anchor price x index ratio) | Modelled | **Owner approval of Tier C**, a licensed anchor and an approved index | Labelled "estimate", never "observed" |

Rules that make it safe:
1. **Per-merchant circuit breaker.** Terms flag false, robots disallow, HTTP 403/429 or repeated parse failure opens the breaker for that merchant for a cool-off period and logs the reason internally. No retry storms, no alternate routes around the block.
2. **Range gate, unchanged from the D-PRICE contract.** A public range needs at least 6 observations, 3 independent sellers, and no seller above 50 percent. Below that: individual observations flagged as limited, or "insufficient evidence". Never a padded range.
3. **Freshness per lane.** Each lane has its own maximum age; the response carries the newest observation time, not a source name.
4. **Basis line without a source.** Every public result keeps "excludes sales tax and delivery" (or the market's tax basis) and the scope (national or local).
5. **Fail-closed defaults.** `FREE_DISCOVERY` stays false, every merchant stays `enabled: false` until its own reviewed PR.

## 3. What this design will not do
- No scraping of merchants whose terms prohibit it, no ignoring robots.txt, no proxy or fingerprint rotation to reach blocked pages, no using a hosted scraper to do the same thing indirectly.
- No flipping `termsReviewed` without an actual terms review recorded in the room.
- No presenting modelled or index-derived numbers as observed prices.

## 4. Owner decisions needed
1. Approve building L1 first (feeds and official APIs). It is the only lane that scales across merchants without a policy conflict.
2. Approve or reject Tier C (L5). Without it, markets with no licensed offers return a benchmark or "insufficient evidence", not a range.
3. Confirm that merchants whose terms forbid extraction stay off, and that coverage grows by adding lanes, not by pushing harder on a blocked one.

## 5. Next technical steps (not started)
1. Rebase #666 on main and address its review points (see the review comment on #666).
2. Add the circuit-breaker and lane-status record to the worker with tests (a blocked merchant must not stop other lanes).
3. Add an L1 adapter behind a feature flag once a feed source passes the source dual-review (#623 packet pattern).
4. Add an internal-only evidence log so every public range can be traced without exposing sources.
