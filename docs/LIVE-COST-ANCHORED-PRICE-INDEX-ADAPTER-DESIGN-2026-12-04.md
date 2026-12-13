# Live Cost Intelligence — anchored-price/index adapter design

**Status:** design proposal only — not implementation approval  
**Date:** 2026-12-09  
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

The method uses two independently sourced source families, represented by **three immutable input facts**, plus one derived output:

1. **Anchor-price observation:** a dated price or published low–high range for an exact material/product family in one launch market. Capture source, observed/effective date, currency, unit, sale basis, tax treatment, included/excluded components and exact specification.
2. **Anchor-period index observation (`I_0`):** the published level from the selected official series for the period matching the anchor price date.
3. **Current-period index observation (`I_t`):** the published level from that exact same series for the later period being estimated. Capture series ID, index level, reference period, base period, seasonal-adjustment status, provisional/final status, release date and publisher version for each observation.
4. **Derived price fact:** the anchor price/range adjusted by the ratio of the two index observations. This is Tier B because the displayed price is transformed, even though all three underlying inputs are direct source facts.

The direct observations must remain independently traceable. A directly published index observation should not be mislabelled as a derived price merely because it is an index; the **index-adjusted material price** is the Tier B result.

## 3. Adjustment formula

For an anchor price observed at period (0), and a later approved index observation at period (t):

`R = I_t / I_0`

`P_t,low = P_0,low × R`

`P_t,high = P_0,high × R`

- Apply the same ratio to both endpoints of an actual, sourced anchor range.
- If the anchor is a single observation, retain a single value unless a separate, sourced range exists. Do not manufacture a range or uncertainty margin.
- Use the same exact index series at both periods, same geography, same product/cost definition, same base/chain-link treatment and same seasonal-adjustment status.
- Prefer the publisher's final/revised observation for automatic use. If a provisional value is shown at all, mark it provisional and keep it out of the automatic default unless a separately reviewed rule permits it.
- For the first W2(b) implementation, the anchor period must have an exact monthly index observation; if it does not, return no automatic value. A nearest-prior rule, temporal aggregation or any other period bridge requires a separate reviewed contract and is not enabled here. Never interpolate or extrapolate silently.
- If the index is rebased, use the publisher's official linking method or block the record. Do not splice series manually; rebasing is excluded from this first implementation.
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

For the first W2(b) implementation, these are strict gates, not proxy suggestions: all records must match the structured dimensions exactly. Any proxy, stage bridge or geographic inference requires a separate reviewed rule and is not enabled in this slice.

A producer-price index applied to a retailer price can be useful as a planning proxy, but producer and retail price movements are not identical: retailer margin, freight, inventory, discounts and tax can move differently. Do not hide that stage mismatch. Prefer an anchor and index from the same price stage; otherwise require explicit approval and display the limitation.

The BLS guidance is particularly relevant: it says to choose an index representing the costs of providing the product/service, warns detailed series may be discontinued or have gaps, and says actual prices are not published; users needing an actual-price time series should obtain an actual price from a published source and move it by the applicable PPI. That supports the anchored method, but does not remove the product-match and price-stage checks.

## 5. Current schema/validator gap — blocker before pilot

The current fact model is not yet sufficient to safely represent a two-source derived price:

- `fact_type` has no `price_index` value, so a raw index observation cannot be represented as a first-class eligible fact without misusing `other` (which is explicitly blocked from auto-eligibility).
- `evidence.source_id` and `licence_ref.source_id` each identify only one source.
- Tier B `method` contains free-text `input_dataset` and `input_version`, but no structured references to the anchor and index input records.
- The snapshot validator checks approval, permissions and freshness through one `source_id` and one effective date. It cannot prove that both the anchor and index inputs are approved, in scope, licensed for commercial derived use, and individually fresh.
- The snapshot requires every record to be approved and auto-eligible, so an index input cannot simply be added as an unapproved or non-eligible side record.

**Required technical design before a production pilot (Claude to validate):**

1. Add a first-class `price_index` fact type. It is non-monetary (no ISO currency); use a scalar index-point value, with series ID, base period, reference period, seasonal adjustment, price stage and product family stored as structured specification/comparability dimensions.
2. Add structured Tier B input references under `evidence.method`: exactly three unique references with roles `anchor_price`, `anchor_period_index` and `current_period_index`. Keep the existing method description/transformation/input-dataset/input-version/method-version fields.
3. Extend the validator to resolve every input record ID within the same immutable snapshot; require the exact roles, unique IDs, correct fact types, matching geography and material-family/price-stage dimensions, anchor/output currency and sale-unit parity, and no cycles/self-reference. Currency and sale-unit parity do not apply to the non-monetary index facts.
4. For every input record, validate its own source-register entry, current review, explicit approval scope, required permissions, attribution and source-specific freshness. A derived record must fail closed if any of its three input records fails.
5. Keep the derived record's licence/provenance explicit. The validator must establish that both source licences permit the required storage, derived use, display, redistribution and commercial use; one approved index source must not mask an unlicensed anchor.
6. Add boundary tests for one input missing, wrong role, wrong country, wrong currency/unit, stale anchor with fresh index, fresh anchor with stale index, provisional index, rebased series, expired review, denied/unknown permission, duplicate/cyclic input references and a valid exact-match pair.

A composite source-register entry could be used only if it explicitly records and audits every component licence and the validator treats that composite as the intersection of all component permissions. It must not become a shortcut around the multi-source checks above. The preferred design is structured input records plus per-input validation.

## 6. Source-register and snapshot gates

For each component source, the source register must independently record:

- exact publisher, dataset/series and HTTPS source/terms URLs;
- geography and product/series coverage;
- acquisition mode and fetch permission (automated acquisition requires `fetch_permission=allowed`);
- permissions for raw storage, derived facts, caching, value display, excerpts if used, redistribution and commercial use;
- exact attribution text and restrictions;
- refresh cadence, stale threshold and late/stale action;
- reviewer, review date, expiry date, unresolved questions and narrow approval scope.

All intended-use declarations must agree with the corresponding permissions. Any `unknown` or `denied` permission blocks that use. For a source contributing to a displayed derived material-price fact, approval scope must cover the market and the derived `fact_type=material_price`; the raw index record also needs its own `fact_type=price_index` scope.

Only after both source families and all three input facts pass their independent review may the immutable snapshot contain approved, auto-eligible input facts and the derived Tier B fact. The snapshot must pin the exact source-register SHA-256. The existing fail-closed rule remains: no valid snapshot means no automatic reference; the visitor can still enter a price or two quotes.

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

## 8. Candidate-source status as of 2026-12-09

The source register now contains **seven official index/anchor candidate entries**, all still `pending`; none is approved for acquisition or production use:

- **US — BLS PPI:** reuse terms are clear for published BLS material with attribution; exact product series must be selected. The broad construction-material group alone is too coarse for many SKUs.
- **Canada — Statistics Canada IPPI:** Open Licence permits commercial reuse with attribution; select the exact NAPCS product series and verify continuity.
- **UK — DBT CMPI:** promising monthly material trend, but Table 1 is supplied by BCIS. Commercial storage/display/redistribution remain blocked until the DBT/BCIS chain of rights is confirmed.
- **EU — Eurostat:** the register now includes both the construction-output/cost candidate and the monthly industrial PPI candidate (`EUROSTAT-INDUSTRIAL-PPI-MONTHLY`). The former is not a material-only series; the latter is a more relevant candidate but its exact material/product coverage, market applicability, licensing scope and continuity still require review. Do not treat either as approved or assume construction-output data are material prices.

**No anchor-price source has yet been approved.** The register also now includes the ONS PPI materials-input candidate (`UK-ONS-PPI-MATERIALS-INPUTS`), which remains pending and requires its own series/scope and rights review. One promising US candidate is now registered as pending: the USGS Mineral Commodity Summaries 2026 Data Release reports a 2025 estimate of $14.50 per metric ton for construction sand and gravel and marks the underlying CSV data release CC0 1.0. It is a national producer average, not a retail or delivered-local price, and it is a single point rather than a range. The BLS October 2026 PPI report includes a matching candidate item for construction sand and gravel (item code 210120); exact series ID and product-scope equivalence still require confirmation. This candidate must not be used for bagged concrete mix or ready-mix concrete. The current Paver & Patio calculator explicitly excludes base depth, excavation, bedding sand and sub-base; it does not produce aggregate quantities, so this candidate is not mapped to an existing calculator. Any future connection would require a separately approved aggregate-quantity workflow and, if it converts volume to mass, an independently approved density source. Until then this is only a data-source candidate, not a calculator pilot. Retailer scraping is not an acceptable fallback.

## 9. Narrow pilot acceptance criteria

One pilot must cover exactly one launch market, one material family/subtype, one anchor source, one index source/series and one sale unit.

Before enabling it:

- both sources are approved, unexpired and within explicit scope;
- both licences allow every intended action;
- anchor and index observations are individually dated and fresh;
- product, geography, currency, unit, tax and price-stage comparisons are documented;
- the index ratio is hand-calculated independently from the stored values;
- the Tier B output is reproducible from the three pinned input records and method version;
- schema, validator, source-hash and snapshot tests pass;
- the UI visibly labels the output as index-adjusted, not live retail pricing;
- manual price/two-quote override wins unchanged;
- invalid/missing/stale/unclear inputs produce no automatic value.

No pilot is approved by this design document. The next decision is a technical review of the multi-source schema proposal and separate discovery of a properly licensed anchor-price source.


## 10. W2(b) implementation contract — clarification for technical review (2026-12-09)

This section resolves the input-count and validation ambiguities before schema/validator implementation. It is still a design proposal: it does not approve a source, authorize observations, or permit production use.

### 10.1 Three input facts, two source families

The adjustment formula requires **three records**:

| Role | Fact type | Evidence tier | Required value |
|---|---|---|---|
| `anchor_price` | `material_price` | A | Sourced scalar or sourced low–high price range |
| `anchor_period_index` | `price_index` | A | Positive scalar index level for the anchor's reference period |
| `current_period_index` | `price_index` | A | Positive scalar index level for the current reference period |
| Derived output (not an input) | `material_price` | B | Anchor scalar/range multiplied by the index ratio |

The two index records normally come from the same official publisher/source-register entry. They are separate facts because the ratio cannot be reproduced from one index level alone. A single record containing an unexplained precomputed ratio is not an acceptable substitute.

### 10.2 Canonical `price_index` fact

A `price_index` record is a direct, non-monetary Tier A observation:

- `value.kind = scalar`; `value.amount > 0`; `value.unit = basis.unit = "index_points"`; omit `value.currency`.
- `basis.tax_treatment = "not_applicable"`; its pricing basis explicitly says this is an index-point level, not a currency price.
- `subject.category = "price_index"`; `subject.specification` must carry structured `series_id`, `series_frequency = "monthly"`, `index_definition`, `base_period`, `reference_period`, `seasonal_adjustment`, `observation_status`, `release_date`, `price_stage` and `product_family`. Do not hide these in free text.
- Fix `basis.quantity = 1`, `basis.unit = "index_points"`, `value.unit = "index_points"`, `basis.tax_treatment = "not_applicable"`, and `comparability.sale_basis = "index_level"`. `basis.pricing_basis` must explicitly say this is a published index-point level, not a currency price. Currency, monetary unit, tax, sale-basis and included/excluded-component parity checks apply only between the anchor and derived output; they must not be applied between an index fact and a monetary price fact.
- `comparability.dimensions` must expose `product_family`, `price_stage` and any required material subtype/grade dimensions. The two index observations for one series must have identical `comparable_group_key`, `sale_basis` and `dimensions`; put the changing `reference_period`, `release_date` and `observation_status` in `subject.specification`, not in `comparability.dimensions`.
- `evidence.observed_at` is the final calendar day of the represented reference month, not the date the file was downloaded. Store `reference_period` as `YYYY-MM`; `subject.specification.release_date` is an ISO `YYYY-MM-DD` publisher release date that must be on or after `observed_at` and no later than the UTC calendar date of `evidence.retrieved_at`. `evidence.retrieved_at` records retrieval time and must not be later than `snapshot.generated_at`. Freshness is evaluated from the represented reference period.
- The raw index fact may be present as an approved internal snapshot input, marked `extensions.snapshot_role = "input_only"`, but it must never be rendered as a material price or treated as a visitor-facing price range.

The schema/validator must explicitly recognize `price_index` as non-monetary: no currency is allowed or required, while a positive index level is mandatory. It must not fall through the existing generic `other` category.

### 10.3 Exact input-reference contract

A derived Tier B `material_price` record's `evidence.method.inputs` must contain exactly three objects, each with only `role` and `record_id`:

```json
[
  { "role": "anchor_price", "record_id": "anchor-record-id" },
  { "role": "anchor_period_index", "record_id": "index-anchor-period-record-id" },
  { "role": "current_period_index", "record_id": "index-current-period-record-id" }
]
```

Validation requirements:

- All three IDs resolve to distinct records in the same immutable snapshot; no external or unresolved IDs.
- Roles are exact, unique and complete. No fourth input role is accepted in this first implementation.
- The derived record's `evidence.method.transformation` must equal the exact machine-readable value `anchored_index_ratio`, and `method_version` must equal the versioned contract identifier `anchored-index-ratio/v1`. This transformation requires the exact three-role `inputs` array above. Any auto-eligible Tier B record with a missing/unknown transformation or without the required inputs must be rejected; another Tier B transformation is ineligible until it has its own separately reviewed contract and validator implementation.
- The anchor is Tier A `material_price`; both index inputs are Tier A `price_index`. Tier B outputs cannot be chained as inputs in this slice. This restriction also makes input cycles impossible; still reject duplicate IDs and self-reference explicitly.
- Mark the anchor and both index facts with `extensions.snapshot_role = "input_only"`; mark the calculated Tier B fact as the selectable output (for example `extensions.snapshot_role = "derived_output"`). This is an additive extension, not a substitute for validation. Input facts may remain in the immutable snapshot for audit/reproduction, but must not be selected or rendered as visitor-facing price references.
- The derived record's existing `evidence.source_id` / `licence_ref.source_id` remain its primary provenance pointer to the anchor source for compatibility. This pointer is **not** sufficient licensing evidence by itself: the validator must resolve both index records and independently validate their source-register entries and permissions. The adapter/UI must expose attribution for both source families.
- Both index records may share a source ID, but must be distinct observations with different reference periods. Their source entry must be approved for the raw `fact_type=price_index` and the derived `fact_type=material_price` in the exact market/scope. The anchor source must be approved for `material_price`. Every source must independently permit the required raw/derived storage, display, redistribution and commercial use; unknown or denied permission blocks the output.
- The derived output itself must be approved for `material_price`; a source's permission to publish an index does not automatically grant permission to publish a derived material-price fact.
- Every derived Tier B output requires at least one dedicated `coverage_assessment`. A `coverage_assessment` for a derived Tier B record must not pass on the derived record's anchor `source_id` alone. When assessing that output, the validator must resolve its exact three input references and independently require valid approval/scope, licence permissions, attribution and freshness for the anchor and both index records. If any input fails or is unknown, the derived assessment cannot be `strong` and the derived record is not auto-eligible. Keep each index observation's period-specific assessment separate; the two index records must share identical `comparability.dimensions` as specified in §10.2, while their different `reference_period` values remain in `subject.specification`. A derived-only assessment must never mask an unlicensed or stale index input.

### 10.4 Matching and period rules for the first implementation

Use strict exact-match gates in this first slice; do not add a general proxy engine:

1. All three records have identical country, jurisdiction and geographic resolution. No national-to-city inference.
2. The anchor and derived output retain identical currency, value unit, sale basis, tax treatment, included components and excluded components. Index records are index points and have no currency; do not compare their unit/currency to the anchor's monetary unit.
3. The anchor and both index records match on the explicitly structured `product_family` and `price_stage`. Any mismatch (including producer index against retail anchor) fails closed. A proxy/stage bridge requires a separate reviewed rule and is out of scope.
4. The two index records have the same exact `series_id`, `base_period`, `seasonal_adjustment`, index definition, product family and price stage. They must be from the same publisher/source entry for this slice.
5. This first slice accepts only a dated anchor price whose `observed_at` identifies one calendar month and only an index series explicitly marked `series_frequency = "monthly"`. The anchor must explicitly declare `subject.specification.price_observation_period = "single_date"`; monthly-average, annual-average and multi-month-average anchors are rejected rather than inferred from a publication date. Annual or multi-month average anchors/series (including the annual USGS estimate described in §8) are rejected; supporting them requires a separate reviewed temporal aggregation contract and is outside this exactly-three-input design. The anchor-period index's `reference_period` must exactly match the `YYYY-MM` calendar month containing the anchor's `observed_at`. The current index period must be later than the anchor period, and its final day (`observed_at`) must be on or before `snapshot.generated_at`; a month that has not ended by snapshot generation is not eligible. If an exact anchor-period observation is absent, return no automatic value. No nearest-prior selection, interpolation, extrapolation, splicing or rebasing is enabled.
6. Only `final` or `revised` index observations are eligible by default. `provisional`, missing, malformed or unknown status fails closed. A future explicit provisional-data policy would need separate approval.
7. Both index values must be finite and strictly positive. Zero or negative index levels cannot be used as a divisor or ratio input.
8. Within one snapshot's eligible input set, allow at most one active record for each `(source_id, series_id, reference_period)` tuple. If a publisher issues a revised observation for the same tuple, the new record must identify the prior record through `supersedes_record_id`; the superseded version must not remain simultaneously eligible or selectable. Reject ambiguous duplicates rather than choosing one arbitrarily. The anchor-period and current-period records must also have distinct `reference_period` values (already required by the later-period rule).

### 10.5 Deterministic calculation and output parity

Let `R = current_period_index / anchor_period_index`.

- For a scalar anchor, output a scalar `anchor.amount × R`.
- For a range anchor, output a range with both `low × R` and `high × R`; preserve endpoint ordering.
- Do not turn a scalar into a range or add a margin/contingency.
- The derived record retains the anchor's currency, unit, basis, geography, subject and comparability dimensions. It must not inherit the index-point unit or index currency (there is none).
- Compute in this canonical order: first `R = I_t / I_0`, then `P_t = P_0 × R` (for both range endpoints as well). Store the unrounded numeric result; display formatting/rounding is a separate presentation concern. The validator must recompute in that order and accept a stored value only when `|stored − expected| ≤ 4 × Number.EPSILON × max(|stored|, |expected|)`; when `expected = 0`, require exact equality. Do not round inputs or outputs. This tolerance admits a one-ULP representation difference but rejects a relative difference of `1e-9` and ordinary cent/two-decimal or six-decimal rounding. Test exact equality, one-ULP difference, `1e-9` relative difference, and two-decimal rounding explicitly.
- The method metadata must identify the exact formula/version and input dataset/version. The effective period of the derived Tier B record must correspond to the current index reference period.

### 10.6 Required boundary and mutation tests

At minimum, synthetic-only tests must cover:

- Valid exact-match three-record pair; scalar anchor; range anchor; zero-valued anchor remains representable if the source genuinely reports zero (but index values must be positive).
- Missing each of the three roles; duplicate role; duplicate record ID; unresolved ID; wrong fact type; wrong evidence tier; Tier B used as an input; extra input role; auto-eligible Tier B without `inputs`; unknown/missing `method.transformation`; unsupported `method_version`.
- A derived coverage assessment that cites only the Tier B output while one index input is stale, unlicensed, unapproved or out of scope; it must not report `strong` or permit auto-eligibility.
- Only one index observation supplied; the validator must reject it because `I_0` and `I_t` are both required.
- Wrong country, jurisdiction or geographic resolution; wrong product family; wrong price stage; mismatched index series ID, base period, seasonal adjustment, definition or publisher/source; mismatched index `comparability.dimensions`; `reference_period` incorrectly included in those dimensions.
- Invalid `reference_period` format; `observed_at` not equal to that month's final calendar day; `release_date` before `observed_at` or after the retrieval date; `retrieved_at` later than `snapshot.generated_at`.
- Annual/multi-month anchor, non-monthly series, missing/invalid `series_frequency`, anchor month mismatch, or a current index month whose final day is after `snapshot.generated_at`.
- Anchor or index record marked `input_only` accidentally returned by the reference selector or rendered as a visitor price; the selector must return only the eligible derived output for that triple.
- Anchor-period index does not match the anchor month; current period is not later; future period; missing exact anchor-period index; provisional index; rebased series; zero/negative/non-finite index level.
- Currency/unit/tax/sale-basis mismatch between anchor and derived output; index fact incorrectly carrying a currency or a monetary unit; `price_index` with `basis.quantity` other than `1`, `comparability.sale_basis` other than `index_level`, or missing/wrong `subject.category`.
- Missing, pending, expired or out-of-scope approval for either source; unknown/denied derived storage, display, redistribution or commercial permission on either source; missing required attribution.
- Fresh anchor with stale anchor-period index; fresh anchor-period index with stale current index; stale anchor; current index newer than the snapshot; each input's freshness is evaluated independently.
- Tampered derived scalar/range, reversed endpoints, one-ULP accepted difference, `1e-9` relative difference rejected, two-decimal rounding rejected, and method-version mismatch.
- Duplicate `(source_id, series_id, reference_period)` observations with conflicting values; a revised record without a valid `supersedes_record_id`; or both original and superseding records remaining eligible.
- No valid triple, no source approval, invalid register hash or invalid snapshot hash must produce no automatic value; visitor-entered price/two-quote behavior remains unchanged.

### 10.7 Scope boundary

This amendment authorizes **design review only**. It does not authorize schema or runtime changes, source acquisition, manual observations, approval-state changes, snapshots, market rules, UI integration, calculator changes, price changes, network requests or deployment. All seven current source-register entries remain pending. No live-cost output should be enabled until both source families and every input record pass the independently reviewed licensing, comparability, freshness and approval gates above.



## 11. W2(c) implementation contract — builder, selector and shared index inputs

The supported producer for `anchored_index_ratio` records is `scripts/live_cost_anchored_index_builder.js` and its pure `deriveAnchoredIndexRecord({anchor, anchorPeriodIndex, currentPeriodIndex, recordId, generatedAt, retrievedAt})` function. It performs unrounded scalar/range derivation, returns the three input records explicitly marked `input_only`, and returns errors without partial output when an input or calculation fails. Callers must still assemble the returned records into a snapshot and pass the full source-register and snapshot validators; the builder does not replace source approval, licence, freshness or coverage validation.

The public `selectEligibleMaterialPrices(snapshot, register, options)` selector validates the complete snapshot against the supplied register before returning any candidate. Invalid snapshots return an empty array. Its structural selection helper remains private. Derived outputs may share the same anchor-period/current-period index pair when each output has its own distinct anchor; an anchor input cannot be reused as another output's anchor, and index observations must still obey the active duplicate-tuple rule. Within one snapshot, outputs sharing that index pair must also belong to the same comparable group: the current coverage validator permits only one assessment per (geography, fact type, tier) and requires identical comparability across records in that assessment.

The Statistics Canada register attribution includes a separate adapted-data notice and no approval state changes. All source entries remain pending until the required independent human review and explicit approval are completed.
