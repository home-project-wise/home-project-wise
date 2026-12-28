# Price evidence strategy: prices first, retailers optional

## Product decision
The engine's objective is to return useful, defensible material-price information. Retailers are one possible source, not a prerequisite for the engine to operate. An empty approved-retailer registry must not disable official indices, commodity benchmarks, or a separately labelled model estimate.

## Evidence classes (never mix)
1. `direct_observation`: a published retail or wholesale price for an identifiable product/SKU, specification, unit, market/region, tax and delivery basis, source URL, and observation timestamp. Direct ranges may combine only compatible observations. Existing quality gate (at least 6 offers from 3 independent sellers) remains the default for a market range; below threshold return individual observations or insufficient evidence.
2. `benchmark_index`: official producer/consumer price index or commodity benchmark. Store publisher, series ID, geography, unit/basis, reference period, index value, base period, revision/provisional flags, and retrieval time. It is context/trend data, never an absolute retail unit price and never a member of a direct-price range.
3. `model_estimate`: a calculated reference estimate, explicitly labelled as an estimate. It may be generated only from a traceable base price or sufficient cost components (material inputs, conversion/manufacturing, freight, taxes and/or margins where available) with documented coefficients and dates. Never invent missing coefficients or silently substitute an index value for a price.

## Safe calculation rules
- Direct-price normalization requires matching material, grade/specification, dimensions, quantity, unit, currency, geography, tax basis, delivery basis and a bounded observation window. Convert units/currencies only with explicit, dated conversion data.
- Benchmarks may update an existing compatible base price by a within-series relative movement: adjusted = base price x (current index / base-period index). Require a documented mapping between the index series and the product, retain both periods and index metadata, and mark the output model-derived. Do not apply cross-series ratios or broad proxies as if they were exact product prices.
- A model estimate without a valid base price or sufficient documented cost inputs returns `insufficient_evidence`.
- Keep confidence tied to evidence coverage, recency, specification match and source independence. Missing inputs lower confidence or suppress the estimate; they do not trigger guessed defaults.

## API/UI contract
Every result carries `evidenceType` (`direct_observation`, `benchmark_index`, or `model_estimate`), `market`, `currency` where applicable, `unit`, `specification`, `period/observedAt`, `confidence`, and a concise methodology/disclosure.
- Direct: label **Verified market price** only when the direct evidence gate passes.
- Model: label **Reference estimate**, show confidence and the benchmark/base period used.
- Index: label **Market trend index — not a retail price**.
- Otherwise: **Insufficient evidence**; no numeric range.

## Current PR #695 implementation boundary
The current BLS/ONS endpoint is a benchmark-only signal and must stay out of `/api/price`'s direct offer calculation. Retailer registry approval gates only direct retailer observations. It must not gate benchmark ingestion or a future model-estimate path. Existing free APIs remain preferred; no paid service, prohibited scraping, access-control bypass, or robots circumvention is permitted.

## Delivery sequence
1. Preserve current direct-price eligibility and six-offer/three-seller safeguards.
2. Keep BLS/ONS (and later Statistics Canada/Eurostat/official commodity series) in a typed benchmark store with series metadata and freshness.
3. Add a separate model-estimate calculator using only validated base prices and documented cost inputs; add tests proving benchmark values never leak into direct ranges and missing coefficients return no estimate.
4. Add API/UI evidence labels, confidence and period disclosures.
5. Test US and GB independently; extend to CA, FR, DE, IT, ES and NL only with reviewed series mappings.
6. Run full tests and real-data smoke tests before enabling markets. No merge or deploy is implied by this strategy document.


## Current implementation boundary (2026-12-28)
- US absolute-price base: one USGS cement bulk/ex-mill value for 2025, indexed only by the matching BLS Portland cement series. No bag-price conversion is supported.
- GB monthly index context: ONS series are broad producer-price proxies for some material classes; every proxy label and source caveat is retained.
- Trade benchmarks: 2025 import unit values exist for GB, DE, FR, IT, ES and NL. They represent customs value per metric tonne, not a consumer quote; they exclude distribution, VAT and retail margin.
- Canada remains unimplemented until a suitable Statistics Canada series and unit/basis mapping is reviewed.
- Direct retailer observations remain disabled until source permissions, exact products, geography and tax/delivery bases pass the approval gate.

## Canada source review (not yet enabled)

Statistics Canada's monthly Industrial Product Price Index table 18-10-0266-01 is an openly reusable candidate source. Its displayed major groups include P41 (lumber and other wood products) and P81 (cement, glass and other non-metallic mineral products). These are group-level signals, not a direct cement-bag, OSB, drywall or 2x4 price. A legacy concordance search surfaced candidate vector IDs for cement, softwood lumber and plywood, but live WDS checks resolve those IDs to archived productId 18100030 (the superseded table 18-10-0030), not current table 18-10-0266-01; the returned range was empty. Those legacy IDs are therefore rejected. Current NAPCS product-level vector IDs, base periods and material mappings must be retrieved from current table metadata before adding any material-specific signal. Most series use January 2020=100; some newer NAPCS series use July 2024=100.

Statistics Canada Open Licence permits commercial reuse and redistribution with attribution, and requires an accurate reproduction and source acknowledgment. The planned API route must cite Statistics Canada, table 18-10-0266-01 and the reference period. Until the product-level series are mapped and tested, Canada remains out of the enabled benchmark catalogue.

References:
- https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810026601
- https://www.statcan.gc.ca/en/developers/wds/user-guide
- https://www.statcan.gc.ca/en/terms-conditions/open-licence
