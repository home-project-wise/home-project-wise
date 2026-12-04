# Live Cost Intelligence P1-A — schema and validation foundation

**Status:** implementation slice; no source data or runtime consumer is authorized by this change.

## Contracts

- `live-cost-source-register.schema.json` validates the register envelope and concrete entries. The existing `source_entry_template` remains a placeholder-only authoring example; it is not a real source and is not validated as a concrete entry.
- `live-cost-source-entry.schema.json` validates a concrete source entry with independent per-action permissions, intended use, inspection evidence, update policy and scoped human review.
- `live-cost-fact-record.schema.json` validates one canonical shared Tier A/B fact.
- `live-cost-fact-snapshot.schema.json` validates the immutable snapshot envelope and coverage assessments.
- `scripts/live_cost_validation.js` performs offline cross-field checks that JSON Schema alone cannot establish: source references, permissions, approval scope, freshness, Tier A/B semantics, record uniqueness, currency/unit basis, and eligibility.

Safety-critical objects are closed to unknown keys. Additive non-safety metadata belongs under the explicit `extensions` object; this avoids both accidental typo acceptance and silent breakage from arbitrary top-level additions.

## Legacy catalogue is deliberately separate

`data/reference_prices.json` remains in its existing camelCase contract and is not renamed, rewritten, migrated, or translated into canonical facts. P1-A checks its current Git blob identity and compatibility invariants:

- 197 records; categories: electricity 72, flooring 103, paint 10, wallpaper 12.
- Eligibility remains 96 true / 101 false. Paint and wallpaper remain ineligible; false records retain `autoEligibleReason`; `displayOnly` and `quarantineReason` remain disqualifying.
- `reviewStatus: researched` is not approval.
- Source `observedAt` and `retrievedAt` remain date-only `YYYY-MM-DD`; canonical audit timestamps are separate UTC date-times.
- Numeric values retain their original JavaScript number precision; no rounding or coercion is performed.
- Optional `productOrSku`, `sample`, `displayOnly`, and `quarantineReason` remain optional and typed.
- Legacy `kind` is not translated to Tier A/B. Any future adapter needs an explicit, separately reviewed mapping.

The pinned Git blob is `fc0bcf0d5f4fb5309a23b371c06ba19ed5547fcb`. A legitimate future legacy catalogue update must deliberately refresh this baseline after review; it must not be changed as part of P1-A. Any future catalogue PR must explicitly update the pinned blob and audited counts in the same reviewed change.

## Source-register fingerprint binding

Every source-register envelope carries `content_sha256`, a lowercase SHA-256 digest of its canonical JSON content. Canonicalization recursively sorts object keys, preserves array order, and omits only the top-level `content_sha256` field before hashing. The validator recomputes the digest; it does not trust the stored value. A snapshot carries `source_register_sha256`, which must equal the recomputed digest of the exact register supplied for validation. `schema_version` remains the contract/schema version and is not used as a data revision. The snapshot's required `source_register_version` is a human-readable provenance label only; it is not compared as an integrity or revision check. The SHA-256 fingerprint is the authoritative binding to exact register content. Any register content change therefore requires a new digest, and a snapshot cannot silently validate against a different register state.

## Currency validation\n\nCanonical monetary facts accept only the ISO 4217 codes supported by the initial launch markets: `USD`, `CAD`, `GBP` and `EUR`. The offline validator enforces this exact allow-list, and the fact-record schema declares the same enum. Three-letter shape alone is insufficient (for example, `USS` is rejected); valid ISO codes outside the launch-market set are also rejected until their market is deliberately added. No currency conversion or FX is performed.\n\n## Eligibility and freshness

**Schema execution status:** the four JSON Schemas are currently structural contract documents and are **non-normative** until CI validates the fixtures against them with a Draft 2020-12-capable validator. The dependency-free JavaScript cross-field validator is the active executable gate in P1-A; schema/validator drift is tracked for P1-B.

A snapshot may contain only approved, auto-eligible Tier A/B records. Tier C and visitor/session Tier D are rejected. A record is eligible only when its source is approved for the exact scope, has no unresolved questions, declares each intended action, and separately permits derived-fact storage, value display, redistribution and commercial use. The semicolon-delimited approval scope is parsed as exact tokens (for example, `store_derived_facts`, `fact_type=material_price`, `country_code=US`); substring matches and negated/embedded tokens do not qualify. Attribution requirements must be resolved.

Freshness is computed at validation time from the Tier A observation date or Tier B effective-period end date plus the source-specific `stale_after_days`, using an injected UTC `now`. No persisted freshness boolean is trusted. Unknown policy, unknown date or stale evidence blocks current-use eligibility.

Tier B requires a reproducible transformation, input dataset/version and method version. Tier A keeps a source observation date; neither date-only source evidence nor effective periods are coerced into audit timestamps.

## Boundaries and deferred engineering notes

- This PR does not add or approve a source, create a production snapshot, alter prices/formulas, add FX, fetch live data, store visitor inputs, or add a runtime consumer/UI.
- The existing ~310 KB legacy catalogue is not bundled differently here. Before a runtime consumer is introduced, P1 must set a per-page data budget and use market/category sharding with lazy local loading; no third-party requests.
- Coverage states remain text-first and must never rely on colour alone. Accessibility verification belongs to the later UI phase (320/390/1280 px).
- No production adapter is introduced. Lossless mapping and parity tests must precede any future consumer migration.
- Fixtures use the reserved `example.invalid` domain and synthetic values; they are tests, not source approvals or market data.

## Verification

Run `node scripts/test_live_cost_validation.js`. The test also verifies the exact current legacy Git blob, 197-record count, 96/101 eligibility split, optional fields, date semantics and category gates. CI runs this command in the Editorial Quality Gate.
