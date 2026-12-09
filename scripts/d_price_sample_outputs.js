"use strict";
// Prints deterministic synthetic observations and the REAL aggregateDataset results for contract tests.
// Synthetic data only: no price, seller or source is real.
const M = require("./market_range_stats.js");
const C = require("./market_range_core.js"); // synthetic contract data only: needs the test hook for the pooled case
const HASH = "a".repeat(64);
const ctx = (over) => Object.assign({ now: "2026-12-05T12:00:00Z", tierRuleVersion: "tier-rules-v1", premiumCutoffsApproved: true, sources: {
  S1: { classification: "A", permission_review_id: "R1", internal_retention_permitted: true, aggregate_display_authorized: true, review_expires_at: "2027-06-30" },
  S5: { classification: "A", permission_review_id: "R5", internal_retention_permitted: true, aggregate_display_authorized: false, review_expires_at: "2027-06-30" } } }, over || {});
let seq = 0;
function obs(o) {
  seq += 1;
  return Object.assign({ observation_id: "o" + seq, dataset_id: "synthetic-pilot", dataset_version: "1", source_id: "S1", permission_review_id: "R1",
    aggregate_display_authorized: true, acquisition_method: "partner_feed", source_reference: "synthetic:" + seq, captured_at: "2026-12-04T10:00:00Z", effective_at: null,
    seller_id: "synthetic-seller-" + seq, seller_name: "Synthetic Seller " + seq, marketplace_name: null, marketplace_seller_id: null, market_country: "US", market_region: "TX",
    product_id: "p" + seq, seller_sku: "sku" + seq, manufacturer: "Synthetic Maker", product_name: "Synthetic Paint " + seq, product_family: "interior_wall_paint",
    chemistry: "waterborne_latex", substrate: "interior_drywall_plaster", finish: "eggshell", colour_base: "standard_white", pack_volume_value: 1, pack_volume_unit: "gal_us",
    advertised_pack_price: 40 + seq, currency: "USD", tax_basis: "tax_exclusive", promotion_type: "none", membership_required: false, bundle_flag: false, clearance_flag: false,
    availability_status: "in_stock", normalized_price: 40 + seq, normalized_unit: "USD_per_us_liquid_gallon", normalization_method: "exact_unit_conversion_v1",
    conversion_constant_version: "us_gal_3.785411784_v1", tier: "standard", tier_rule_version: "tier-rules-v1", tier_evidence: { scrub: "synthetic" },
    evidence_captured_hash: HASH, exclusion_status: "included", reviewer_id: "synthetic-reviewer", reviewed_at: "2026-12-04T11:00:00Z" }, o || {});
}
const many = (n, f) => Array.from({ length: n }, (_, i) => obs(f(i)));
const tx = many(8, (i) => ({ tier: "economy", seller_id: "e" + (i % 4) })).concat(many(4, (i) => ({ tier: "standard", seller_id: "t" + i })));
const ca = many(6, (i) => ({ market_region: "CA", seller_id: "c" + (i % 3) }));
const trimmed = many(20, (i) => ({ seller_id: "q" + (i % 5), advertised_pack_price: i + 1, normalized_price: i + 1 }));
const unauth = obs({ source_id: "S5", permission_review_id: "R5", aggregate_display_authorized: false, seller_id: "u" });
const observations = [obs(), obs({ marketplace_name: "Synthetic Mall", marketplace_seller_id: "m1" }), obs({ tier: "unclassified", tier_evidence: null }), obs({ tier: "premium" }), obs({ pack_volume_unit: "l", pack_volume_value: 3.785411784, advertised_pack_price: 50, normalized_price: 50 })];
const v = M.validateDataset(tx, ctx()).valid;
const registryDoc = { schema_version: "0.1.0", rules: { "synthetic-two-region-v1": { approved: true, approval_ref: "synthetic-approval", approved_at: "2026-12-01", expires_at: "2027-12-01", regions: ["CA", "TX"] } } };
const pooledEngine = C.withMarketRuleRegistry(registryDoc, C.marketRuleRegistryHash(registryDoc));
const aggregates = {
  single_region_with_insufficient_slices: M.aggregateDataset(v, ctx()),
  public_ok: M.aggregateDataset(v, ctx(), { publicOutput: true }),
  trimmed: M.aggregateDataset(trimmed, ctx()),
  display_not_authorized: M.aggregateDataset(v.concat([unauth]), ctx(), { publicOutput: true }),
  empty: M.aggregateDataset([], ctx()),
  invalid_dataset: M.aggregateObservations([obs({ dataset_version: "1" }), obs({ dataset_version: "2" })], ctx()).result,
  invalid_dataset_input_shape: M.aggregateObservations("not an array", ctx()).result,
  pipeline_single_region: M.aggregateObservations(tx, ctx()).result,
  market_rule_required: M.aggregateDataset(v.concat(ca), ctx()),
  pooled_documented: pooledEngine.aggregateDataset(v.concat(ca), ctx({ marketRule: "synthetic-two-region-v1" })),
  pipeline_pooled_documented: pooledEngine.aggregateObservations(tx.concat(ca), ctx({ marketRule: "synthetic-two-region-v1" })).result
};
process.stdout.write(JSON.stringify({ observations, aggregates }));
