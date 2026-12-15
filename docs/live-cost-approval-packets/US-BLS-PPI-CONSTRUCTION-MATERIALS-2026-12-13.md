# Proposed source approval packet — U.S. BLS PPI construction materials

**Packet status:** proposed candidate dossier only — **NO APPROVAL GRANTED**. The source-register entry remains `pending`. This packet does not authorize importing observations, creating snapshots, publishing derived prices, or enabling Live Cost.

## 1. Candidate and intended role

Candidate source: U.S. Bureau of Labor Statistics (BLS), Producer Price Index (PPI), Commodity Data.

BLS PPI measures average changes over time in prices received by domestic producers. It is a producer-side price-change index, not a merchant quote, consumer/retail price, delivered price, installation price, or local market survey. It may only be considered as an index-ratio input for adjusting a separately sourced, dated material-price anchor that has its own valid commercial storage, display and redistribution rights. Because this is a producer-price series, the dated anchor must also be explicitly producer-stage and match the same material/product definition and sale basis. It must not be applied to a retail hardware-store quote, wholesale quote, delivered price, or installed price unless a separate series demonstrably measures that exact stage and receives its own approval.

Geographic scope proposed for this first packet: **United States, national producer series only**. Do not label the result as state-, city-, county-, retailer- or neighbourhood-specific. The source is not a proxy for local market price levels.

## 2. Exact candidate series and code hierarchy

BLS's commodity-series identifier list (June 2026) gives the following exact unadjusted monthly series identifiers:

| Proposed material family | Commodity item code shown in PPI tables | Exact BLS series ID | BLS series description |
|---|---:|---|---|
| Construction sand and gravel | `210120` | `WPU13210120` | Construction sand and gravel (run of pit/bank, washed, screened, etc.) |
| Hydraulic cement | `220161` | `WPU13220161` | Cement, hydraulic |

**Important code distinction:** `2201` is the hydraulic-cement parent grouping shown in detailed tables; the series list identifies `220161` / `WPU13220161` as the more specific published series. Do not silently substitute the parent grouping for the detailed series. The October 2026 PPI Detailed Report still lists item `210120` and cement items `2201` / `220161`.

The sand-and-gravel commodity hierarchy also lists regional variants (Northeast, Midwest, South and West). They are not included in this national-only first packet. Do not mix national and regional series or imply that these producer regions are local retail markets. Any regional expansion requires its own comparability and coverage review.

## 3. Retrieval and observation handling

**Approved candidate retrieval route for review:** manual retrieval only, using the BLS PPI Data Retrieval Guide and Series Report. Enter one exact series ID per line, select a monthly date range, and preserve the returned series ID, title, period, index value, status/revision evidence, retrieval timestamp and source URL. Cross-check the item description and latest available observations against the BLS PPI Detailed Report and the current Commodity Data Series ID Codes list.

- Use `WPU` (not seasonally adjusted) for both candidate series. Do not mix `WPU` and `WPS` versions.
- Store index levels as non-monetary `index_points`, not USD prices.
- Preserve the published reference month, the final calendar date of that month as the observation date where the source's release format supports it, the release date, and the actual retrieval timestamp.
- Preserve `final` versus `revised` status. A revised observation must identify the superseded record and must not coexist with it as an active duplicate in one snapshot.
- BLS states that PPI data are released monthly and may be revised; the source register currently records a 35-day expected refresh and a 150-day stale threshold. Those values remain proposals until reviewers confirm the series-specific revision and release behaviour.
- No scraping, automated fetching, API integration, scheduled jobs or network access is authorized by this packet. Verify any future API terms, rate limits and technical conditions separately before automation.

## 4. Terms, version and attribution

**Terms reference:** BLS Copyright Information, https://www.bls.gov/opub/copyright-information.htm — page checked **2026-12-13**. The page states that BLS-published material, in print and electronically, is public domain except previously copyrighted photographs and illustrations; it asks users to cite BLS. It also identifies the BLS emblem as a protected registered trademark.

**Terms version recorded for the current register candidate:** `BLS copyright policy; inspected 2026-12-04.` This is a dated capture label, not a numbered licence release. Before approval, the reviewers must re-open the current terms page, record the exact access date and confirm that no relevant notice or exception has changed.

Proposed attribution for displayed source values:

> Source: U.S. Bureau of Labor Statistics, Producer Price Index, Commodity Data, [series title] ([series ID]), [reference month], accessed [access date].

Proposed attribution for an adjusted material-price estimate:

> Adjusted using the U.S. Bureau of Labor Statistics Producer Price Index, [series title] ([series ID]), from [anchor reference month] to [current reference month]; source accessed [access date]. This is an index-based budgeting adjustment, not a local retail quote or a BLS endorsement.

Do not reproduce BLS photographs, illustrations, seals or emblem. The packet authorizes no image reuse.

## 5. Proposed exposure and exclusions

If the candidate later receives explicit approval, the only BLS-derived fields proposed for storage/display are:

- BLS series ID and official series title;
- commodity item code and hierarchy level;
- national geography identifier;
- index value and `index_points` unit;
- reference month, observation date, release date and final/revised status;
- source URL, access/retrieval timestamp and terms/attribution reference.

The BLS index itself must never be displayed as a dollar price. A derived material-price record may expose only the separately licensed anchor's material identity, specification, sale basis, geography, currency/unit, the applied index series and periods, calculation method/version, adjusted value/range, provenance and required caveat. It must not inherit unsupported BLS retail, local, tax, delivery, labour or installation claims.

No BLS-derived market range, economy/mid/premium tier, seller count, seller identity or observed retail minimum/maximum/median/mean may be fabricated from an index series. Those require separate observed seller-price data and their own licensing/comparability review.

## 6. Scope proposed for a dual-review decision

The candidate could be considered only for these source-scope tokens:

`store_derived_facts; display_values; redistribute; commercial_use; fact_type=price_index; fact_type=material_price; country_code=US`

This scope does not approve any specific anchor-price source. Each anchor source must be independently approved for the exact material, geography, storage, display, caching, redistribution and commercial uses.

## 7. Independent reviewer checklist

Two different, accountable human reviewers must each independently confirm all five checks in the review record:

1. **Source identity:** publisher, official BLS domain, exact series IDs, series titles and code hierarchy.
2. **Terms and reuse:** current BLS copyright page, public-domain statement, photo/illustration exception, protected emblem and any later notices.
3. **Series and retrieval:** monthly frequency, unadjusted `WPU` series, index-point units, reference month, release/revision metadata, exact code availability and manual retrieval reproducibility.
4. **Geography and comparability:** national US producer scope only; the series product definition matches the separately licensed dated anchor; no unsupported local/retail equivalence.
5. **Attribution and display:** approved source and adapted-data attribution, caveat, permitted fields, and no BLS endorsement implication.

A single reviewer, duplicate identity, abstention, rejection, missing check, unknown/denied permission, unresolved question, expired review, mismatched terms version or incomplete scope must fail closed. The source register's singular `reviewer` string must preserve both reviewer identities in the same order as the dual-review record (joined by `; `).

## 8. Approval boundary and outstanding owner action

This is a technical and documentary preparation only. The BLS source-register record remains `pending`; no permission or approval state is changed by creating or validating a synthetic review fixture.

Before a real approval record can be completed, the owner must confirm that BLS PPI is the first candidate and nominate the two reviewers. The reviewers must then complete the checklist independently against the current BLS materials. Until that human decision and the existing source-register approval process are completed, the source is not eligible for production use.

## 9. Official references

- BLS PPI Data Retrieval Guide: https://www.bls.gov/ppi/data-retrieval-guide/
- BLS Commodity Data Series ID Codes (June 2026): https://www.bls.gov/ppi/data-retrieval-guide/producer-price-index-commodity-data-series-id-codes.txt
- BLS PPI Detailed Report, October 2026: https://www.bls.gov/ppi/detailed-report/ppi-detailed-report-october-2026.pdf
- BLS PPI Copyright Information: https://www.bls.gov/opub/copyright-information.htm
- BLS PPI program page: https://www.bls.gov/ppi/


## 10. Dual-review identity and expiry hardening (2026-12-15)

The dual-review validator requires an explicit `allowedReviewerIds` configuration containing exactly two distinct human GitHub logins. Both recorded reviewers must match that allowlist. AI identities (including ChatGPT and Claude), synthetic/test identities, bot accounts, and unlisted identities are rejected even if accidentally added to the allowlist. The allowlist is deployment/operator configuration and is deliberately not populated with guessed identities in this repository.

The review record also carries `conditions_checked_at`. Neither reviewer may claim a review date before that documented check date, and that date cannot be in the future. Approval expiry is bounded to 366 days after the later reviewer decision; far-future dates such as 2099 fail closed.

The fixture uses non-production test logins solely to exercise the allowlist path. It does not configure production reviewers, mutate the source register, or approve BLS. The BLS candidate remains pending until two actual humans are independently configured and complete the review.
