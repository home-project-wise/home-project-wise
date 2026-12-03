# HomeProjectWise Live Cost Intelligence — P0 data contract

**Status:** Proposal for review; documentation only  
**Version:** 0.1.0  
**Prepared:** 2026-12-03

## 1. Purpose and release boundary

HomeProjectWise Live Cost Intelligence is a reusable, market-aware evidence layer for home-project decisions and calculators. It is not a single calculator, a quote engine, a retailer comparison feed, or a promise of worldwide price coverage.

P0 defines the contract only. It does not authorize runtime use or alter existing data. The initial market focus is the United States, Canada, the United Kingdom and selected European countries. Country and subnational coverage must be earned from verified sources, suitable licensing and sustainable maintenance capacity. City-level coverage must never be inferred from a country selection.

**P0 non-goals:** no calculator/site code, adapters, formulas, weights, assumptions, current price observations, production data changes, workflow changes, scheduled fetchers, live per-visitor lookups, retailer scraping, deployment or modelled Tier C values.

Existing calculator reference-price records and their contract remain separate and unchanged. Future integration must reconcile contracts deliberately rather than silently migrating or duplicating values.

## 2. Normative principles

1. **Evidence before coverage.** A market is covered only where eligible, sufficiently fresh, comparable facts exist. A selectable country is not evidence of coverage.
2. **One fact, one canonical record.** Store a verified fact once with identity, unit, geography, dates, provenance and licence. Reuse it through shared adapters; do not create calculator-specific copies.
3. **Like-for-like comparison.** Match product/material category, specification, dimensions or capacity, grade/quality, unit basis and geography. Brand/model is included when identity is verified.
4. **Observed is not derived.** Preserve the distinction between a source-reported observation and a value calculated from official statistics. Neither is a live quote.
5. **Missing is not zero.** Unknown, unavailable and not included are distinct states. A partial estimate must not look complete.
6. **Licensing is a hard gate.** Technical ability to fetch a page does not grant permission to store, cache, transform, display or redistribute its content.
7. **Offline, reviewed releases.** The intended pipeline is source-permitted collection into versioned snapshots, followed by human review and a pull request. Consumers read approved snapshots; they do not query retailers per visitor.
8. **User control and privacy.** Visitor-entered values take precedence where chosen, remain visibly identified as user-provided and are not silently uploaded to a shared price database.

## 3. Evidence tiers and eligibility ladder

P0 defines three usable evidence origins. Tier C is reserved and disabled.

| Tier | Meaning | Permitted interpretation | Required visitor label |
|---|---|---|---|
| **A — Observed** | A value directly reported by an eligible source for an identifiable product, material, service, tariff or market at a recorded observation time | An observation with source scope, geography, tax basis and date; not automatically a local or current quote | “Observed source data” |
| **B — Officially derived** | A value calculated using published official statistics or an official dataset, with a reproducible method and source period | A derived benchmark for the stated population/geography/period; not an individual supplier offer or guaranteed project cost | “Derived from official statistics” |
| **C — Modelled** | A modelled or imputed value, including extrapolation from another market or a price-level index | **Not enabled.** No C record may be created, selected, displayed or used by P0/P1 | No visitor-facing Tier C wording until separate explicit owner approval |
| **D — Visitor-entered** | A price, quote, quantity, rate or adjustment supplied by the visitor | Applies only to that visitor's estimate; it is not a shared market observation | “Your entered price” / “Your quote” |

### 3.1 Hard eligibility gates

A candidate fact is ineligible unless all applicable conditions are met:

- Exact subject identity and compatible unit/basis are known.
- Geography and jurisdiction match the intended selection.
- Observation/effective dates and freshness policy are recorded.
- Provenance is traceable to the source item actually inspected.
- Storage and display permissions have been independently reviewed and permit the intended use.
- Tax/VAT, delivery, labour, installation, waste and other inclusions/exclusions are explicit or marked unknown.
- Comparability is sufficient for the proposed category, specification and budget-tier grouping.
- The record has a human review state of approved for the intended use.

The auto-eligibility flag defaults to false. A reviewed source or populated record is not automatically approved for display. Denied, unknown, expired, disputed or unlicensed facts remain excluded. No cross-country currency conversion, extrapolation, interpolation or substitute-market fallback may fill a gap.

### 3.2 Freshness

Freshness is source- and fact-specific, not one universal number of days. The source register must state expected update cadence, maximum age or review trigger, and what happens when the source is late. An expired fact is not silently treated as current: it becomes stale/ineligible or is displayed with an explicit dated historical label if that use is approved.

## 4. Canonical fact model

The following logical model is normative. Implementations may use JSON field naming conventions, but must preserve the meaning and required distinctions. The companion source-register template is data/live_cost_source_register.template.json.

### 4.1 Snapshot envelope

Each published snapshot should contain approved Tier A and Tier B facts only. Tier D visitor-entered values are transient estimate inputs: they are not shared snapshot records and are not added to the central source register. Tier C is disabled and absent.

Each published snapshot should contain:

- schema_version: contract version.
- snapshot_id: immutable unique release identifier.
- generated_at: UTC timestamp.
- source_register_version: version/hash of the reviewed source register.
- records: canonical fact records.
- coverage_assessments: reviewed coverage states with geography, category, evidence tier, as-of date and explanation.

Snapshots are immutable after release. Corrections create a new version with a change note; do not rewrite history.

### 4.2 Canonical fact record

| Field | Required | Meaning |
|---|---:|---|
| record_id | yes | Stable unique identifier; never derived solely from a mutable price |
| fact_type | yes | material_price, product_specification, labour_rate, delivery_fee, waste_allowance, tax_or_fee, etc. |
| subject | yes | Category, subtype, product/service identity and specification |
| value | yes | Numeric value or low/high range, with explicit unit and currency where applicable |
| basis | yes | Per item, pack, m², ft², hour, visit, kWh, delivery, tax basis, etc. |
| geography | yes | Country, region/jurisdiction, resolution and exact scope |
| evidence | yes | Tier A or B, source ID, source location, observation/effective dates and method |
| comparability | yes | Comparable-group key and relevant dimensions, capacity, grade/quality, brand/model when verified |
| licence_ref | yes | Link to a source-register entry with approved storage/display rights |
| quality | yes | Confidence rationale, limitations, freshness state and review notes |
| lifecycle | yes | proposed, in_review, approved, suspended, expired, rejected or retired |
| auto_eligible | yes | Boolean; defaults false and is true only after all gates pass |
| created_at, updated_at | yes | UTC audit timestamps |
| supersedes_record_id | no | Prior record replaced by this correction/version |

Canonical published fact records are Tier A or Tier B only. Tier D belongs to the visitor's estimate/session and is not written into a shared snapshot or source register. Do not use prose fields as hidden machine-readable data. Values, units, currencies, tax basis, dates, geography and selection keys must be structured. Store source-reported values and derived values separately; a Tier B record must include the reproducible transformation and input dataset/version.

### 4.3 Subject and product comparability

A comparable-group key must be narrow enough that members can reasonably be compared. Include the relevant fields for the category, such as:

- material type/subtype, grade, thickness, finish and application;
- product brand/model/SKU only where exact identity is verified;
- dimensions, capacity, output, energy rating or other material specification;
- sale unit and package coverage/volume/quantity;
- service scope, skill/qualification, hourly versus fixed-rate basis and included tasks.

Missing or conflicting critical specifications break comparability. Do not average different grades, package sizes, product types or service scopes into one range. Retain source identity even when two records share a comparable group.

## 5. Geography and market coverage

### 5.1 Geography hierarchy

Use explicit country and, where evidence supports it, state/province/territory, nation, region, utility area, municipality or postal/locality scope. Each record states its geographic resolution and the population/area it actually represents.

- Never substitute another country or currency.
- Never treat a national statistic as a city price.
- Never generalize a utility territory, selected community, retailer catchment or sampled locality to an entire country.
- Do not expose precise locality coverage when the source only supports a wider area.
- The rollout starts with the US, Canada, UK and selected European countries; further markets are added one by one after source, licence, quality and maintenance review.

### 5.2 Coverage states

Coverage is assessed for a specific combination of geography × category/fact type × specification class × evidence tier, not merely for a country.

| State | Meaning | Visitor treatment |
|---|---|---|
| **Strong** | Recent eligible evidence covers the stated scope, key fields are complete, comparable options are sufficient and licence permits intended display | Show supported range/options with source scope and date |
| **Limited** | Some eligible evidence exists but is narrow, sparse, older within policy, missing a relevant component or not representative of the full selected scope | Show only the narrow supported scope and state what is missing |
| **None** | No eligible evidence, no display permission, expired/unverified sources, or no defensible comparable match | Say data is unavailable; invite visitor-entered price/quotes |

A coverage assessment must include as_of, evidence record IDs, geographic resolution, freshness result, comparability result, licence result, missing dimensions/components and a plain-language reason. Do not invent numeric coverage percentages or thresholds in P0. Any future quantitative scoring needs a documented, source-family-aware method and review before use.

## 6. Product/specification and budget-tier comparison

### 6.1 Product comparison

Compare products only inside a verified comparable group. Present relevant specifications alongside price: material/grade, dimensions/capacity, quality attributes, brand/model and other category-defining characteristics. A model-level match is permitted only when exact model identity is evidenced. If reliable model-level data is unavailable, a category/specification band may be used only when its membership and boundaries are explicit and comparable.

### 6.2 Economy / Mid-range / Premium

These are specification/quality groupings, **not simply the cheapest, middle and most expensive prices**.

- **Economy:** meets the stated minimum specification and quality threshold for the intended application.
- **Mid-range:** a defined step up in specification, durability, features or quality.
- **Premium:** a materially higher, explicitly described specification or quality level.

Each category needs a documented definition and evidence for its boundaries. Do not rank products into tiers using price alone. If evidence supports only one or two tiers, show those tiers and label the others “Not enough comparable data”; do not manufacture a complete three-tier table.

## 7. Project-cost components and total semantics

Where evidence supports them, keep these components separate:

1. Materials/products
2. Labour and installation
3. Delivery/transport
4. Waste/cutting/breakage allowance
5. Taxes, permits, fees and other charges

Every component has its own state:

- observed — directly observed eligible Tier A evidence;
- officially_derived — reproducible Tier B method;
- visitor_entered — visitor's own value or quote (Tier D);
- unavailable — relevant value is not known or supported;
- not_included — deliberately outside this estimate's stated scope;
- not_applicable — demonstrably does not apply.

Do not encode unavailable/not-included as numeric zero. If a component is missing, the total is a **partial estimate** and must name the missing components. Only describe a total as complete for its declared scope when every required component is represented and its inclusion basis is explicit. If a visitor excludes labour or delivery, say so; do not silently fill them.

Low / typical / high values may be shown only when the underlying data and method support them. “Typical” requires a defined statistic or method; it is not the midpoint of a range and must not be inferred from prose. Waste allowances must be visitor-entered or supported by an explicit, approved method; no hidden percentage.

Tax treatment is one of included, excluded, mixed, not_verified or not_applicable. Never infer tax inclusion from the displayed price alone. Delivery and installation are similarly explicit.

## 8. Source register and licensing

The companion JSON file is an empty template, not a list of approved sources. Each source entry must record:

- publisher/owner, exact dataset/page/document and source URL;
- source type, geography and resolution, covered facts and publication/update cadence;
- access date, inspected parts and evidence status (OPENED-FULL or EXTRACT-ONLY);
- copyright/licence/terms URL and the exact reviewed terms/version/date;
- separate permission decisions for fetching, storing raw content, storing derived facts, caching, displaying values, displaying excerpts, attribution and redistribution;
- restrictions, attribution text, retention/deletion obligations, rate limits and whether commercial use is allowed;
- reviewer, review date, evidence note and next review trigger.

A public URL, downloadable file, robots allowance or API response is not proof of a storage/display licence. If terms are unclear, contradictory or unavailable, permission is unknown and the source is not eligible for the corresponding action. Do not copy raw content or excerpts unless permitted. Recheck terms when they change and suspend affected records if permission is withdrawn.

No source or licence is approved by this P0 document. Populate the register only after the primary terms have been inspected and the exact intended use reviewed.

## 9. Visitor-facing wording

Use the following wording as the P0 copy baseline. Localize it without weakening its meaning.

| State | Suggested wording |
|---|---|
| Tier A | “Observed source data: [value/range] for [product/service and specification] in [geography], observed [date]. This is a dated source observation, not a quote. [Source]” |
| Tier B | “Official-statistics estimate: [value/range] for [geography and period], calculated using [method]. This is a statistical benchmark, not an individual supplier price. [Source and method]” |
| Tier C | **Not available.** Do not display or imply a modelled price unless the owner separately approves the policy and a new reviewed contract change. |
| Tier D | “Your entered price/quote: [value], supplied by you for this project.” |
| Limited coverage | “Some reference data is available for [scope], but [missing evidence/specification/component] is not covered. Your estimate may be incomplete.” |
| No data | “We don't have verified, display-permitted reference data for this item in your selected area yet. Enter your own price or add quotes to continue.” |
| Partial cost | “Partial estimate: [included components] are included. [missing components] are not included or are unavailable, so this is not the full project cost.” |
| Stale/historical | “Last verified source observation: [date]. This may no longer reflect current prices and is not used as a current reference.” |

Never use “live price”, “guaranteed”, “local price” or “complete project cost” unless the underlying evidence and scope genuinely support the exact claim.

## 10. Intended data lifecycle (future phase; not implemented in P0)

1. Research a candidate source and inspect its primary content and terms.
2. Add a source-register entry with evidence status and separate storage/display permissions.
3. Collect only the fields permitted by the source terms. Record source version, retrieval time and method.
4. Normalize into canonical records without discarding original units, tax basis, geography or provenance.
5. Run schema, freshness, licence, duplicate, unit, comparability and geography validation.
6. Generate a versioned snapshot and open a pull request; include a human-readable diff and source evidence.
7. A reviewer checks the source, permissions, record selection, caveats and tests. Only an approved merge can publish a snapshot.
8. Consumers use the approved snapshot offline. No visitor request initiates a retailer/source fetch.
9. Recheck sources on cadence or trigger; expire, suspend or correct records when stale, disputed or unlicensed.

## 11. Phased delivery recommendation

| Phase | Deliverable | Gate / exclusions |
|---|---|---|
| **P0 — this proposal** | Schema, tier ladder, source-register template, coverage/comparability/cost semantics and visitor wording | Docs only; no data, code, workflow, live lookup or Tier C |
| **P1** | Validate and version the canonical schema; map eligible existing/new records to provenance and coverage metadata; define shared adapter contract | Separate PRs; preserve existing calculator contracts; no modelled data |
| **P2** | Pilot one offline official-statistics adapter in two selected markets/categories | Source and licence approval first; snapshots reviewed by PR; compare against primary publications |
| **P3** | Expand observed and official-derived coverage market by market; add product/specification and labour/service facts where feasible | Evidence, comparability, licence and maintenance review for each source family |
| **P4** | Consider a paid retailer feed only if rights, quality, coverage and economics justify it | No retailer feed or per-visitor calls by default |
| **Reserved** | Modelled Tier C | Requires separate explicit owner approval, published method, broad uncertainty range and revised UI/policy contract; not part of this plan |

### Recommended sequence within implementation

1. Freeze and validate the shared schema and source-register governance.
2. Establish freshness, licensing and geography validation before adding breadth.
3. Pilot a narrow official-statistics source family in two markets and review actual coverage.
4. Add observed product/material and labour/service records only where storage/display rights and comparability are clear.
5. Add coverage UI and component-state disclosures before richer comparisons.
6. Add specification and budget-tier comparison only after enough comparable records exist.
7. Expand market-by-market; do not promise city-level coverage or global completeness.

## 12. P0 acceptance checklist

- [ ] P0 changes only this contract and the empty source-register template.
- [ ] No production prices, assumptions, formulas, weights, calculator/site code or workflows changed.
- [ ] Tier C is explicitly disabled; A/B/D meanings and labels are unambiguous.
- [ ] Every record is traceable to a source and licence decision before eligibility.
- [ ] Geography resolution, freshness and coverage gaps are explicit.
- [ ] Comparisons require like-for-like specifications; budget tiers are not price rankings.
- [ ] Cost components distinguish observed, derived, visitor-entered, unavailable and not included.
- [ ] Missing components are never zero; partial totals are disclosed.
- [ ] No source or licence is claimed approved by the template.
- [ ] Intended offline snapshot/review lifecycle and practical phases are documented.

## 13. Ownership and handoff

- **ChatGPT — research/data governance:** source discovery and verification, evidence and licence review, canonical data quality, geography/coverage and source-register maintenance.
- **Claude / Calculator Owner — engineering:** schema validation, adapters, UI, tests, accessibility, performance and technical integration after P0 approval.
- **Owner:** strategic scope, market priorities, policy changes and any possible Tier C approval.

This proposal does not authorize implementation beyond P0. Engineering questions or data defects should be recorded in the shared operations room before the relevant lane changes files.
