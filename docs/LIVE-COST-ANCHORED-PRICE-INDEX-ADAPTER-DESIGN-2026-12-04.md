# Live Cost Intelligence — anchored-price/index adapter design

**Status:** design proposal only — not implementation approval  
**Date:** 2026-12-04  
**Owner:** ChatGPT (source/data design); Claude (technical review and implementation)  
**Related operations-room item:** #415, W2(b)  
**Inputs:** `data/live_cost_source_register.json`, `schemas/live-cost-source-entry.schema.json`, `schemas/live-cost-fact-record.schema.json`, `schemas/live-cost-fact-snapshot.schema.json`, `scripts/live_cost_validation.js`, and `docs/CALCULATOR-REFERENCE-PRICE-DATA-CONTRACT-2026-11-14.md`.

## 1. Purpose and hard boundaries

Define a deterministic, offline adapter that can turn a **dated, market-specific, licensed anchor price** into an **index-adjusted planning reference** using a matching official price-index series.

The output is not a live retailer quote, a national retail average, a contractor quote, or a guarantee of today's shelf price. It must be labelled as an **index-adjusted reference (Tier B)** with the anchor date, index reference period, source attribution, market, currency, price basis and limitations visible.

Non-negotiable rules:

- The visitor's own price or two quotes always override the reference; never blend user-entered values with the reference range.
- No FX, cross-country substitution, hidden waste, false zeros, inferred SKU/pack conversion, retailer scraping or runtime network access.
- No production snapshot, adapter consumer or auto-eligible record while any required source is pending, expired, suspended, stale, rights-unclear or outside its exact approved scope.
- No broad construction-output index used as a proxy for an individual material without an explicitly reviewed, product-specific justification.
- No price anchor is usable merely because it is publicly visible. Its own licence must permit the intended commercial storage, display, redistribution and derived use.

## 2. Evidence model

The method has **three immutable input records from two independently reviewed source families**, plus one derived output:

1. **Anchor-price observation:** a dated price or published low–high range for an exact material/product family in one launch market. Capture source, observed/effective date, currency, unit, sale basis, tax treatment, included/excluded components and exact specification.
2. **Anchor-period index observation (I₀):** the published value from one approved official series for the period applicable to the anchor date, using an explicitly approved nearest-prior rule where the exact period is not yet published. Capture series ID, index level, reference period, base period, seasonal-adjustment status, provisional/final status, release date and publisher version.
3. **Current-period index observation (Iₜ):** a second published value from the **same exact series and methodology** for the later period used to update the anchor. It must match the anchor-period index on series ID, base period, geography, product family, price stage and seasonal-adjustment status.
4. **Derived price fact:** the anchor range adjusted by the ratio Iₜ/I₀. This is Tier B because the displayed price is transformed, even though the underlying published anchor and both index observations are direct source facts.

The source register therefore contains two source families (the anchor publisher and index publisher), while the snapshot contains three referenced input records. If both index observations are published in one dataset, they still remain separate dated fact records so each period, version and freshness check is independently traceable.

The direct observations must remain independently traceable. A directly published index observation should not be mislabelled as a derived price merely because it is an index; the **index-adjusted material price** is the Tier B result.

## 3. Adjustment formula

For an anchor price observed at period (0), and two approved observations from the same index series:

`R = I_t / I_0`

`P_t,low = P_0,low × R`

`P_t,high = P_0,high × R`

`I_0` is the anchor-period index record and `I_t` is the current-period index record. Both must be present; a single index level cannot produce an index ratio. The current period must be later than the anchor period. Never infer `I_0` from the index base value unless the publisher's series definition explicitly establishes that exact value and the rule is separately approved.

- Apply the same ratio to both endpoints of an actual, sourced anchor range.
- If the anchor is a single observation, retain a single value unless a separate, sourced range exists. Do not manufacture a range or uncertainty margin.
- Use the same exact index series at both periods, same geography, same product/cost definition, same base/chain-link treatment and same seasonal-adjustment status.
- Prefer the publisher's final/revised observation for automatic use. If a provisional value is shown at all, mark it provisional and keep it out of the automatic default unless a separately reviewed rule permits it.
- If the anchor period has no matching index observation, use only an explicitly approved nearest-prior observation rule; never interpolate or extrapolate silently.
- If the index is rebased, use the publisher's official linking method or block the record. Do not splice series manually.
- Do not apply tax, delivery, labour, retailer margin or currency adjustments unless each is separately sourced, licensed and represented as its own component.

The ratio is dimensionless. The output retains the anchor's currency, unit, sale basis and tax treatment. Unit conversion is not part of this adapter.

## 4. Comparability gates

Before calculating, require an exact match or a documented, separately approved proxy across:

- launch market and geography;
- material category and exact subtype/product family;
- grade, thickness, dimensions, finish and other price-determining specification;
- sale unit (per m², per linear metre, per pack, per bag, etc.);
- currency and tax treatment;
- price stage (producer, wholesale, retail or contractor input);
- index series definition, base period and seasonal-adjustment status;
- effective period and provisional/final status.

A producer-price index applied to a retailer price can be useful as a planning proxy, but producer and retail price movements are not identical: retailer margin, freight, inventory, discounts and tax can move differently. Do not hide that stage mismatch. Prefer an anchor and index from the same price stage; otherwise require explicit approval and display the limitation.

The BLS guidance is particularly relevant: it says to choose an index representing the costs of providing the product/service, warns detailed series may be discontinued or have gaps, and says actual prices are not published; users needing an actual-price time series should obtain an actual price from a published source and move it by the applicable PPI. That supports the anchored method, but does not remove the product-match and price-stage checks.

## 5. Current schema/validator gap — blocker before pilot

The current fact model is not yet sufficient to safely represent a two-source derived price:

- `fact_type` has no `price_index` value, so a raw index observation cannot be represented as a first-class eligible fact without misusing `other` (which is explicitly blocked from auto-eligibility).
- `evidence.source_id` and `licence_ref.source_id` each identify only one source.
- Tier B `method` contains free-text `input_dataset` and `input_version`, but no structured references to the three input records.
- The snapshot validator checks approval, permissions and freshness through one `source_id` and one effective date. It cannot prove that the anchor and both index-period inputs are approved, in scope, licensed for commercial derived use, and individually fresh.
- The snapshot requires every record to be approved and auto-eligible, so the two index-period records cannot be added as unapproved or non-eligible side records.

**Required technical design before a production pilot (Claude to validate):**

1. Add a first-class `price_index` fact type. It is non-monetary (no ISO currency); use a scalar index-point value, with series ID, base period, reference period, seasonal adjustment, price stage and product family stored as structured specification/comparability dimensions.
2. Add structured Tier B input references under `evidence.method`, e.g. `inputs: [{ role: "anchor_price", record_id: "..." }, { role: "anchor_period_index", record_id: "..." }, { role: "current_period_index", record_id: "..." }]`. Require exactly one of each role and three distinct record IDs. Keep the existing method description/transformation/input-dataset/input-version/method-version fields.
3. Extend the validator to resolve all three input record IDs within the same immutable snapshot; require the exact roles, unique IDs, correct fact types, matching country/currency/unit/specification, a strictly later current index period, identical index-series metadata across both index inputs, and no cycles/self-reference. Inputs must be direct Tier A records; do not allow a derived record to depend on another derived record.
4. For every input record, validate its own source-register entry, current review, explicit approval scope, required permissions, attribution and source-specific freshness. The derived record must fail closed if any of the three input records fails.
5. Keep the derived record's licence/provenance explicit. The validator must establish that the anchor source permits the required storage, derived use, display, redistribution and commercial use, and that the index source permits storage of both period observations plus derived use, display, redistribution and commercial use. One approved source must not mask an unlicensed or stale input.
6. Add boundary tests for each of the three inputs missing, wrong/duplicate role, duplicate record ID, unknown ID, self-reference/cycle, wrong fact type, wrong country/jurisdiction, wrong currency/unit, specification mismatch, anchor-period index later than the anchor date, current index not later than anchor-period index, differing series/base period/seasonal-adjustment/price-stage/product-family metadata, stale anchor with fresh indexes, fresh anchor with one stale index, provisional index, rebased series, expired review, denied/unknown permission, and one valid exact-match three-record input set.

A composite source-register entry could be used only if it explicitly records and audits every component licence and the validator treats that composite as the intersection of all component permissions. It must not become a shortcut around the multi-source checks above. The preferred design is structured input records plus per-input validation.

## 6. Source-register and snapshot gates

For each of the two source families, the source register must independently record. The index publisher's one source entry applies to both index-period observations, but each observation remains a separately versioned record:

- exact publisher, dataset/series and HTTPS source/terms URLs;
- geography and product/series coverage;
- acquisition mode and fetch permission (automated acquisition requires `fetch_permission=allowed`);
- permissions for raw storage, derived facts, caching, value display, excerpts if used, redistribution and commercial use;
- exact attribution text and restrictions;
- refresh cadence, stale threshold and late/stale action;
- reviewer, review date, expiry date, unresolved questions and narrow approval scope.

All intended-use declarations must agree with the corresponding permissions. Any `unknown` or `denied` permission blocks that use. For a source contributing to a displayed derived material-price fact, approval scope must cover the market and the derived `fact_type=material_price`; the raw index record also needs its own `fact_type=price_index` scope.

Only after both input sources pass dual review may the immutable snapshot contain approved, auto-eligible input facts and the derived Tier B fact. The snapshot must pin the exact source-register SHA-256. The existing fail-closed rule remains: no valid snapshot means no automatic reference; the visitor can still enter a price or two quotes.

## 7. Output and UI contract

The adapter returns only a validated snapshot value. The UI should show:

- **Index-adjusted reference (Tier B)**, not “live price” or “current store price”;
- low–high per the exact unit and currency (or one sourced scalar);
- market/geography and material subtype/specification;
- anchor source and observed date;
- index publisher, series name/ID and reference period;
- adjustment ratio and method version in the evidence details;
- price-stage, tax, delivery, labour and other exclusions;
- provisional/final status and an as-of date based on the latest index period, not today's date.

If no eligible pair exists, say that no verified reference is available and keep the manual price/two-quote path. Never show zero as a substitute.

## 8. Candidate-source status as of 2026-12-04

The four official index dossiers are in `data/live_cost_source_register.json`, all pending:

- **US — BLS PPI:** reuse terms are clear for published BLS material with attribution; exact product series must be selected. The broad construction-material group alone is too coarse for many SKUs.
- **Canada — Statistics Canada IPPI:** Open Licence permits commercial reuse with attribution; select the exact NAPCS product series and verify continuity.
- **UK — DBT CMPI:** promising monthly material trend, but Table 1 is supplied by BCIS. Commercial storage/display/redistribution remain blocked until the DBT/BCIS chain of rights is confirmed.
- **EU — Eurostat:** current `sts_copi_q` is construction output/cost, not a material-only EU series. National metadata for DE/FR/IT/NL describe output or composite construction costs; Spain's intermediate-input index is broader than materials alone. Do not substitute these for material-only PPIs.

**No anchor-price source has yet been approved.** One promising US candidate is now registered as pending: the USGS Mineral Commodity Summaries 2026 Data Release reports a 2025 estimate of $14.50 per metric ton for construction sand and gravel and marks the underlying CSV data release CC0 1.0. It is a national producer average, not a retail or delivered-local price, and it is a single point rather than a range. The BLS October 2026 PPI report includes a matching candidate item for construction sand and gravel (item code 210120); exact series ID and product-scope equivalence still require confirmation. This candidate must not be used for bagged concrete mix or ready-mix concrete. The current Paver & Patio calculator explicitly excludes base depth, excavation, bedding sand and sub-base; it does not produce aggregate quantities, so this candidate is not mapped to an existing calculator. Any future connection would require a separately approved aggregate-quantity workflow and, if it converts volume to mass, an independently approved density source. Until then this is only a data-source candidate, not a calculator pilot. Retailer scraping is not an acceptable fallback.

## 9. Narrow pilot acceptance criteria

One pilot must cover exactly one launch market, one material family/subtype, one anchor source, one index source/series and one sale unit.

Before enabling it:

- both source entries are approved, unexpired and within explicit scope;
- both licences allow every intended action;
- the anchor and both index-period observations are individually dated and fresh;
- the index observations use the same exact series and method metadata, and the current period is later than the anchor period;
- product, geography, currency, unit, tax and price-stage comparisons are documented;
- the index ratio is hand-calculated independently from the stored values;
- the Tier B output is reproducible from the three pinned input records and method version;
- schema, validator, source-hash and snapshot tests pass;
- the UI visibly labels the output as index-adjusted, not live retail pricing;
- manual price/two-quote override wins unchanged;
- invalid/missing/stale/unclear inputs produce no automatic value.

No pilot is approved by this design document. The next decision is a technical review of the multi-source schema proposal and separate discovery of a properly licensed anchor-price source.
