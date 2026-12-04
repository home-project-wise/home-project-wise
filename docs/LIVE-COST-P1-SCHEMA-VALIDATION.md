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

The pinned Git blob is `fc0bcf0d5f4fb5309a23b371c06ba19ed5547fcb`. It is a byte-level compatibility lock, not a data source or approval signal. A legitimate future legacy catalogue update must be deliberate and separately reviewed. The same PR must update (1) `LEGACY_REFERENCE_PRICES_BLOB` to the new Git blob SHA and (2) the audited record, category and eligibility counts in the validator tests and this document. It must show the before/after catalogue diff and explain every changed row. A data change without a matching pin, or a pin change without matching audited counts and review, must fail the gate. Never refresh the pin merely to make a failing test pass.

## Source-register fingerprint binding

Every source-register envelope carries `content_sha256`, a lowercase SHA-256 digest of its canonical JSON content. Canonicalization recursively sorts object keys, preserves array order, and omits only the top-level `content_sha256` field before hashing. The validator recomputes the digest; it does not trust the stored value. A snapshot carries `source_register_sha256`, which must equal the recomputed digest of the exact register supplied for validation. `schema_version` remains the contract/schema version and is not used as a data revision. The snapshot's required `source_register_version` is a human-readable provenance label only; it is not compared as an integrity or revision check. The SHA-256 fingerprint is the authoritative binding to exact register content. Any register content change therefore requires a new digest, and a snapshot cannot silently validate against a different register state.

## Currency validation

Canonical monetary facts accept only the ISO 4217 codes supported by the initial launch markets: `USD`, `CAD`, `GBP` and `EUR`. The offline validator enforces this exact allow-list, and the fact-record schema declares the same enum. Three-letter shape alone is insufficient (for example, `USS` is rejected); valid ISO codes outside the launch-market set are also rejected until their market is deliberately added. No currency conversion or FX is performed.

## Review expiry and acquisition mode

An approved source review requires a date-only `review_expires_at` on or after `reviewed_at`. The expiry date is inclusive: approval remains current through that UTC calendar date and expires on the following date. Auto-eligible facts require an approved, unexpired review at the injected validator `now`, with no unresolved questions. Expiry is evaluated at validation time; no persisted approval boolean is trusted.

Each source declares `acquisition: manual | automated`. Automated acquisition is allowed only when `permissions.fetch_permission` is explicitly `allowed`; denied, unknown or not-applicable permission blocks it. Manual acquisition does not imply permission to fetch. Intended-use declarations remain separate from permission grants.

## Eligibility and freshness

All four Draft 2020-12 JSON Schemas are executed in the Editorial Quality Gate against the empty template, a synthetic populated register, a source entry, a fact record and a snapshot. The CI-only validator is pinned as a development/test dependency and is not part of the website runtime. The JavaScript validator remains responsible for cross-record, time-dependent and policy checks that JSON Schema cannot express.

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

Run `node scripts/test_live_cost_validation.js` and `python scripts/test_live_cost_json_schemas.py`. The JavaScript test verifies the exact current legacy Git blob, 197-record count, 96/101 eligibility split, optional fields, date semantics and category gates. The Python test executes all four Draft 2020-12 schemas with format checking against the fixtures and representative invalid mutations. CI runs both commands in the Editorial Quality Gate.
