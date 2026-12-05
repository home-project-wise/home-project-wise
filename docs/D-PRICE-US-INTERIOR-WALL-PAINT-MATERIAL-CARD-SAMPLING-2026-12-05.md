# D-PRICE — US interior wall paint material card, sampling protocol and observation record

**Status:** specification proposal only; no source approved and no price observations collected  
**Date:** 2026-12-05  
**Owner:** ChatGPT (specification, schema, validator, aggregation implementation and tests); Claude (independent final review and merge)  
**Related decision:** D-PRICE in operations room #415, comments 7432320512, 7432427439 and 7432446547

## 1. Purpose and non-negotiable boundaries

Define one reproducible market cohort for the first D-PRICE pilot: **US interior waterborne latex wall paint, eggshell finish, standard white/untinted base, normalized to one US liquid gallon**.

The pilot is research data only. It must not alter the live catalogue, existing calculator reference data, production snapshots, calculator outputs or displayed prices.

Eligibility is permission-first:
- Review the applicable source terms and law for the exact intended action; do not infer permission from a page being publicly viewable.
- Classify every source before use: **A — explicit permission/agreement** covering the intended acquisition, retention, derived statistical analysis and aggregate display; **B — public page whose applicable terms have been reviewed and do not prohibit manual recording of the displayed price as a factual observation**, subject to applicable law and the other safeguards here; **C — terms prohibit the intended use, are unclear, or cannot be verified: blocked; collect nothing**. If review is inconclusive, classify C.
- A B-source is limited to manual recording of the displayed factual price and internal use only, after a documented review. It does not by itself authorize public aggregate display, automated acquisition, bulk copying, or retention of page content, images or descriptions. Public display requires a separate documented legal/terms basis.
- Home Depot affiliate feed and Lowe's partner catalog/API remain candidates only until their actual agreements and policies are reviewed for the intended uses.
- No scraping, bypassing controls, automated collection, or use of unlicensed feeds. Automated acquisition requires the owner's separate written approval after legal review; this document does not grant it.
- Manual collection may proceed only from an individually reviewed A or B source and within its permitted scope. The observation dataset starts empty; this specification itself collects no prices.
- The public UI may show aggregate statistics only where the source permission review separately confirms that derived aggregate display is permitted; never show copied seller listings, images, descriptions or seller-specific prices. Use neutral visitor-facing labels: **أداء موثّق أساسي / Basic documented performance**, **أداء موثّق متوسط / Intermediate documented performance**, and **أداء موثّق عالٍ / High documented performance**. These labels describe documented performance, not price or value.

## 2. Material card — cohort identity

| Field | Pilot definition |
|---|---|
| Material family | Interior wall paint |
| Chemistry / vehicle | Waterborne latex / acrylic-latex; ready-mixed architectural coating |
| Intended substrate | Interior drywall / plaster walls |
| Finish | Eggshell only; other finishes are separate cohorts |
| Colour / base | Standard white or untinted white base; exclude custom tint surcharge and colour-matched premium |
| Sale unit | USD per US liquid gallon |
| Exact volume conversion | 1 US liquid gallon = 3.785411784 litres |
| Pack normalization | Only explicitly stated net liquid volume; exact arithmetic, no inferred pack size |
| Price basis | Ordinary, non-promotional advertised product price; tax-exclusive; delivery, installation and labour excluded |
| Market | United States; record state/metro or store-market scope for every observation; do not pool incomparable local markets without a documented market rule |
| Observation window | Record exact capture date/time; pilot summary must state its date range and as-of date |
| Intended use | Internal pilot analysis only until the owner separately approves any production use |

### Include

- Ready-mixed interior wall paint explicitly identified by the manufacturer as waterborne latex, acrylic latex or equivalent waterborne architectural wall coating.
- Product sold in a clearly labelled container with a stated net volume.
- Eggshell finish and standard white / untinted base, with the same price basis.
- A normal in-stock price available to ordinary customers without membership, coupon, financing, trade account or negotiated quote.

### Exclude or keep in a separate cohort

- Primer, primer-sealer, paint-and-primer products where the combined formulation is not comparable to ordinary wall paint, ceiling paint, trim/cabinet paint, exterior paint, masonry/floor paint, stains, sealers, specialty coatings and sample pots.
- Flat/matte, satin, semi-gloss, gloss and specialty finishes.
- Custom-tinted prices, tinting fees, colour surcharges, clearance, damaged goods, bundles, rebates, coupons, member-only prices, limited-time sale prices and contractor/trade pricing.
- Five-gallon pails or multi-packs only when their net volume or unit arithmetic is unclear; otherwise they may be normalized exactly and the original pack price retained internally.
- Out-of-stock, discontinued, unavailable-to-market or geographically ambiguous offers.
- Listings whose product identity, finish, base, volume, seller or source permission cannot be verified.

A product with missing technical documentation is **unclassified**, not automatically economy. Do not fill gaps by inference.

## 3. Objective quality-tier rubric (price-blind)

Assign tiers before examining price. The tier decision must be reproducible from the product's technical data sheet (TDS), product specification or other source whose use is permitted. Keep the exact evidence and document version for every criterion. Do not use product price, retailer ranking, star rating, popularity, brand prestige or marketing words such as “best” as tier evidence.

Record these four performance attributes:

1. **Scrub / wash durability:** named test method or clearly defined manufacturer test, with a result or explicit performance class.
2. **Hiding / opacity:** named test method or clearly defined manufacturer test, with a result or explicit performance class.
3. **Stain resistance / cleanability:** documented test, performance class or explicit technical specification; a bare “washable” marketing adjective is insufficient.
4. **Coverage:** TDS coverage range in square feet per gallon, plus stated surface/preparation assumptions and whether it is per coat.

Tier assignment for this pilot:

- **Economy (internal code; visitor label: أداء موثّق أساسي / Basic documented performance):** a verified, ordinary interior wall-paint product with a complete identity/TDS, but no more than one of attributes 1–3 is supported by a test result or defined technical performance class. Coverage is still recorded when published. This is a lower documented-performance band, not a claim that the paint is defective or unsuitable.
- **Standard (internal code; visitor label: أداء موثّق متوسط / Intermediate documented performance):** at least two of attributes 1–3 are supported by a named test/result or defined technical performance class, and the TDS supplies coverage information.
- **Premium (internal code; visitor label: أداء موثّق عالٍ / High documented performance):** all three attributes 1–3 are documented, both scrub durability and hiding/opacity have a numeric result or defined class under a named method, and the product meets the pre-registered high-performance cut-offs for those methods.
- **Unclassified / hold:** the product cannot be assigned without guessing, methods are not comparable, or the TDS/evidence is missing.

**Important calibration gate:** the numeric “high-performance” cut-offs for Premium must be fixed in a separate, price-blind technical note after checking the applicable test methods and their units. Do not invent thresholds in this document, infer them from the observed sample, or move cut-offs after prices are seen. Until that note exists, do not assign Premium on an improvised basis; mark it “premium candidate — tier pending”. If comparable test methods/results cannot be obtained across products, retain unclassified records and revise the cohort rather than force a tier.

Store the four raw attribute values, test-method identifiers, source references and tier-rule version. A tier assignment is a derived classification, not a source claim.

## 4. Sampling protocol

### Target and publication gates

Initial pilot target: **at least 12 valid observations from at least 4 distinct sellers across economy, standard and premium**. Aim for balanced coverage (at least four observations per tier if feasible), but the target alone does not qualify every tier range.

Apply the publication gate independently to:
- the combined all-tiers cohort; and
- economy, standard and premium separately.

A slice may publish only with **at least 6 valid observations from at least 3 distinct sellers** in that exact slice. Otherwise show “insufficient sample” and do not borrow observations from another tier or market. The 12-observation / 4-seller pilot can qualify the all-tiers range, but may leave individual tier ranges unpublishable.

### Collection design

1. Approve and record the source and exact permitted uses before collecting anything. Keep blocked candidates out of the acquisition allowlist.
2. Fix the cohort, geography, tax basis, pack-normalization rule, observation window and tier-rule version before reviewing prices.
3. Select products using the price-blind material card. Record all eligible products encountered under the predeclared sampling frame; do not cherry-pick by price.
4. Seek at least four independent sellers. Count a seller as a distinct legal retail business, not a website, store branch or marketplace storefront alias. Record marketplace seller separately from the platform. No seller may account for more than 50% of a slice intended for publication; rebalance the sample or withhold that slice. In every published slice, no single seller may contribute more than 50% of valid observations; if it does, the slice remains unpublished until the sample is rebalanced.
5. Capture one current ordinary price per seller × SKU × market × capture window. Deduplicate repeated pages for the same seller/SKU; do not count variants or duplicate listings as independent observations.
6. Record the advertised pack price and stated net volume. Normalize to USD/US gallon only when both are explicit and the arithmetic is exact.
7. Exclude non-comparable sale/member/bundle/clearance prices from this ordinary-price cohort. If a future sale-price study is wanted, define it as a separate price-basis cohort.
8. Record unavailable, blocked or excluded products in a separate exclusion log without storing prohibited price content. Never replace missing values with zero or an estimate.
9. Preserve evidence references and source/permission metadata internally. The public result must not expose seller-level observations.
10. Freeze each collection round as an immutable, versioned dataset; corrections create a new version with an audit trail.

### Statistical rules

- Headline statistic: **median**. Show arithmetic mean beside it; do not label the mean as the headline average.
- For a published slice with fewer than 20 valid observations: low = observed minimum and high = observed maximum; no trimming.
- At 20 or more valid observations: low/high use the pre-agreed P5/P95 rule. Retain raw observations, untrimmed minimum/maximum, median and mean internally.
- For 20+ observations, calculate P5/P95 using Hyndman–Fan Type 7 (linear interpolation); encode this exact estimator in tests and use it for every slice. Do not choose or change an estimator after seeing results.
- Report observation count, distinct-seller count, currency, normalized unit, tax basis, market, tier, observation date range, as-of date and evidence tier.
- Do not imply a national average if the sample is a limited seller/region sample. State the actual market coverage and sampling limitations.
- No foreign-exchange conversion, cross-country substitution, inferred package quantity, hidden waste, or mixing of tax/price bases.

## 5. Observation record — required fields

One record represents one seller's eligible price observation for one exact product/SKU in one market at one capture time.

| Field | Type / rule | Purpose |
|---|---|---|
| observation_id | Stable unique ID | Deduplication and audit |
| dataset_id, dataset_version | Stable IDs | Immutable collection round |
| source_id, permission_review_id | Required foreign keys | Prove source classification and approved scope |\n| aggregate_display_authorized | Boolean derived from a separate current legal/terms review; false by default | Prevent public display unless independently permitted |
| acquisition_method | Controlled enum: approved partner feed/API or other explicitly permitted route | Trace acquisition route; no unapproved scraping |
| source_reference | Exact feed record / permitted product reference; private internal | Evidence trace |
| captured_at | ISO 8601 timestamp with offset | Observation time |
| effective_at | Date/time if publisher provides it; otherwise null | Distinguish capture from price effective date |
| seller_id, seller_name | Stable seller identity | Distinct-seller count |
| marketplace_name, marketplace_seller_id | Nullable; required for marketplace offers | Avoid treating platform and seller as same entity |
| market_country | ISO 3166-1 alpha-2; must be US for this pilot | Prevent cross-market pooling |
| market_region, postal_prefix or store_market_id | Required at the approved privacy-safe resolution | Establish geographic coverage without retaining a home address |
| product_id, seller_sku, manufacturer, product_name | Required identifiers; internal only | Product traceability and deduplication |
| product_family, chemistry, substrate, finish, colour_base | Controlled values matching the material card | Cohort comparability |
| pack_volume_value, pack_volume_unit | Positive numeric + controlled unit | Exact pack arithmetic |
| advertised_pack_price, currency | Positive decimal + ISO 4217; USD only | Preserve original observation |
| tax_basis | Controlled enum; tax-exclusive required for this cohort | Comparable price basis |
| promotion_type, membership_required, bundle_flag, clearance_flag | Explicit flags/enums | Enforce exclusions |
| availability_status | Controlled enum; in-stock required | Avoid stale/unavailable prices |
| normalized_price, normalized_unit | Derived decimal; USD / US liquid gallon | Aggregation input |
| normalization_method, conversion_constant_version | Required when normalized | Reproducibility |
| tier, tier_rule_version | economy / standard / premium / unclassified | Price-blind grouping |
| tier_evidence | Structured attribute values, method IDs, TDS reference/version | Audit classification |
| evidence_captured_hash | Hash of permitted source evidence or permitted feed payload | Detect silent evidence changes |
| exclusion_status, exclusion_reason | Required when excluded | Explain why a candidate did not enter aggregation |
| reviewer_id, reviewed_at | Required before valid status | Quality control |

Do not store seller images, product descriptions or copied page text unless the source terms explicitly permit that storage. Prefer compact facts and exact evidence references. Access to seller-level records is internal and restricted; public outputs contain aggregates only.

## 6. Validation and deterministic aggregation contract

The observation validator should fail closed unless:
- the source exists in the pinned source register with a current A/B/C classification and a permission review covering the exact acquisition and internal-retention actions used; class C is always rejected; class B is manual-only; any public aggregate display additionally requires a separately recorded legal/terms review explicitly authorizing that display;
- the record's market, material family, finish, base, unit and tax basis match the pilot card;
- seller, product, price, pack volume, capture time and evidence reference are present and valid;
- price and pack volume are positive finite decimals; currency is USD; the exact US-gallon conversion is used;
- promotion, membership, bundle, clearance and availability rules pass;
- tier evidence resolves under the pinned tier-rule version; unclassified/pending tier records cannot enter a tier-specific slice;
- duplicate observation IDs and duplicate seller/SKU/market/capture-window records are rejected or explicitly reconciled;
- no prohibited content or unapproved acquisition route is represented as eligible.

The deterministic aggregation function should:
- accept only validated observations from one immutable dataset version and one exact cohort;
- group by market × material card × unit × tax basis × tier, plus the all-tiers slice;
- count observations and distinct sellers independently;
- enforce the 6-observation / 3-seller gate and the maximum 50% contribution from any one seller for each slice;
- use min/max below 20 and P5/P95 at 20+, with a named, tested percentile estimator;
- compute median and arithmetic mean from the untrimmed valid observations unless the owner approves a different explicit rule;
- preserve full precision internally and round only for display using a documented currency rounding rule;
- return “insufficient sample” rather than a partial, guessed or cross-tier range;\n- refuse public aggregate output unless every contributing source has aggregate_display_authorized=true;
- be offline and deterministic, with no runtime network or automatic collection.

Required tests include: 5 vs 6 observations; 2 vs 3 sellers; seller share at and above 50%; same total sample but insufficient tier slice; duplicate SKU/listing; cross-market and finish mismatch; sale/member/bundle/clearance exclusions; unknown permission; expired/restricted permission; missing evidence; unclassified tier; pack-volume arithmetic; gallon/litre conversion; 19 vs 20 observations; percentile boundary/tie behavior; empty dataset; and deterministic repeat output.

## 7. Current source status and next decisions

- Home Depot affiliate feed: pending; public FAQ does not establish permission to retain prices and publish derived statistical aggregates. Actual accepted-program agreement and policies are required.
- Lowe's partner product catalog/API: pending; public developer information does not settle retention and independent aggregate-display rights. Actual partner agreement is required.
- Public product pages and manufacturer pages are not automatically eligible. Do not collect from them unless the applicable terms explicitly cover every intended use.
- No source is approved, no pilot observations exist, and no market range can be published under this proposal.
- ChatGPT owns implementation of the observation schema, validator, deterministic aggregation and tests. Claude performs the independent final review and, after passing review, merges the PR. Any source approval or production use remains a separate owner decision.

**Acceptance:** this document is a design handoff, not a collection authorization, licence approval, price import, catalogue change or production release.
