"use strict";
/*
 * INTERNAL core of the D-PRICE market-range statistics. Production code must import ./market_range_stats.js,
 * never this file: it also contains the registry test hook (withMarketRuleRegistry), which can build an engine
 * over an invented registry. A repository check in test_market_range_stats.js fails if any non-test file
 * other than market_range_stats.js refers to this module.
 *
 * D-PRICE market-range statistics (offline, deterministic, no network).
 * Implements sections 5-6 of docs/D-PRICE-US-INTERIOR-WALL-PAINT-MATERIAL-CARD-SAMPLING-2026-12-05.md
 * for the first pilot cohort. It validates observations, normalises to USD per US liquid gallon with
 * exact unit constants, and aggregates per tier slice. It never touches the catalogue or any calculator.
 */
const US_GALLON_L = 3.785411784;
const GALLONS_PER_UNIT = {
  gal_us: 1, qt_us: 0.25, pt_us: 0.125, fl_oz_us: 1 / 128,
  l: 1 / US_GALLON_L, ml: 0.001 / US_GALLON_L
};
const PILOT_COHORT = Object.freeze({
  cohort_id: "us-interior-latex-eggshell-white-v1",
  market_country: "US", product_family: "interior_wall_paint", chemistry: "waterborne_latex",
  substrate: "interior_drywall_plaster", finish: "eggshell", colour_base: "standard_white",
  currency: "USD", tax_basis: "tax_exclusive", normalized_unit: "USD_per_us_liquid_gallon",
  normalization_method: "exact_unit_conversion_v1", conversion_constant_version: "us_gal_3.785411784_v1"
});
const TIERS = ["economy", "standard", "premium", "unclassified"];
const GATES = Object.freeze({ minObservations: 6, minSellers: 3, maxSellerShare: 0.5, trimFrom: 20, trimLow: 0.05, trimHigh: 0.95 });
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const HEX64 = /^[a-f0-9]{64}$/;
const ISO_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function isObj(x) { return x !== null && typeof x === "object" && !Array.isArray(x); }
function nonEmpty(x) { return typeof x === "string" && x.trim() !== ""; }
function posNum(x) { return typeof x === "number" && Number.isFinite(x) && x > 0; }
function validInstant(s) { return typeof s === "string" && ISO_OFFSET.test(s) && Number.isFinite(Date.parse(s)); }
function validDate(s) {
  if (typeof s !== "string" || !DATE_ONLY.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Price per US liquid gallon from a pack price and an explicit net volume; null if not computable. */
function normalizeToGallon(packPrice, volumeValue, volumeUnit) {
  if (!posNum(packPrice) || !posNum(volumeValue)) return null;
  if (!Object.prototype.hasOwnProperty.call(GALLONS_PER_UNIT, volumeUnit)) return null;
  const gallons = volumeValue * GALLONS_PER_UNIT[volumeUnit];
  return gallons > 0 && Number.isFinite(gallons) ? packPrice / gallons : null;
}

/** Hyndman and Fan type 7 (linear interpolation between order statistics). p in [0, 1]. */
function percentileType7(sortedAscending, p) {
  const n = sortedAscending.length;
  if (n === 0 || !(p >= 0 && p <= 1)) return null;
  const h = (n - 1) * p, lo = Math.floor(h), hi = Math.ceil(h);
  return sortedAscending[lo] + (h - lo) * (sortedAscending[hi] - sortedAscending[lo]);
}
function median(sortedAscending) { return percentileType7(sortedAscending, 0.5); }
function mean(values) { return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null; }
/**
 * Unambiguous seller identity. Marketplace seller ids are scoped to their marketplace, so the key is the
 * tuple (marketplace, seller id), JSON-encoded so no separator can make two different tuples collide.
 * The marketplace name is compared trimmed and case-insensitively (a spelling variant must not inflate the
 * distinct-seller count); a direct retailer is the tuple ("direct", seller_id).
 */
function sellerKey(o) {
  return nonEmpty(o.marketplace_seller_id)
    ? JSON.stringify(["marketplace", String(o.marketplace_name == null ? "" : o.marketplace_name).trim().toLowerCase(), String(o.marketplace_seller_id)])
    : JSON.stringify(["direct", String(o.seller_id)]);
}
/** Unambiguous dataset identity: a JSON tuple, so no delimiter inside an id or version can merge two pairs. */
function datasetKey(o) { return JSON.stringify([String(o.dataset_id), String(o.dataset_version)]); }
function captureWindow(o) {
  const ms = Date.parse(o.captured_at);
  return Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 10) : "invalid-instant";
}

/**
 * ctx = { now: ISO instant, tierRuleVersion: string, premiumCutoffsApproved: boolean,
 *         sources: { [source_id]: { classification:"A"|"B"|"C", permission_review_id, internal_retention_permitted,
 *                                   aggregate_display_authorized, review_expires_at:"YYYY-MM-DD" } } }
 */
function validateObservation(o, ctx) {
  const errs = [];
  if (!isObj(o)) return ["observation must be an object"];
  if (!isObj(ctx) || !validInstant(ctx.now)) return ["validation clock (ctx.now) is missing or invalid"];
  const need = ["observation_id", "dataset_id", "dataset_version", "source_id", "permission_review_id", "acquisition_method",
    "source_reference", "seller_id", "seller_name", "market_region", "product_id", "seller_sku", "manufacturer", "product_name",
    "normalization_method", "conversion_constant_version", "tier_rule_version", "reviewer_id"];
  for (const k of need) if (!nonEmpty(o[k])) errs.push("missing or empty " + k);
  // permission gate
  const src = isObj(ctx.sources) && Object.prototype.hasOwnProperty.call(ctx.sources, o.source_id) ? ctx.sources[o.source_id] : null;
  if (!src) errs.push("source is not in the source register");
  else {
    if (!["A", "B"].includes(src.classification)) errs.push("source class " + src.classification + " is not eligible (only A or B)");
    if (src.permission_review_id !== o.permission_review_id) errs.push("permission review does not match the source register");
    if (src.internal_retention_permitted !== true) errs.push("internal retention is not permitted for this source");
    if (!validDate(src.review_expires_at)) errs.push("source review expiry is missing or invalid");
    else if (src.review_expires_at < ctx.now.slice(0, 10)) errs.push("source permission review has expired");
    if (src.classification === "B" && o.acquisition_method !== "manual") errs.push("class B sources allow manual collection only");
    if (!["manual", "partner_feed"].includes(o.acquisition_method)) errs.push("acquisition_method must be manual or partner_feed");
    if (o.aggregate_display_authorized === true && src.aggregate_display_authorized !== true) errs.push("observation claims aggregate display that the source review does not authorise");
  }
  if (typeof o.aggregate_display_authorized !== "boolean") errs.push("aggregate_display_authorized must be a boolean");
  // cohort identity
  for (const k of ["market_country", "product_family", "chemistry", "substrate", "finish", "colour_base", "currency", "tax_basis"])
    if (o[k] !== PILOT_COHORT[k]) errs.push(k + " must be " + PILOT_COHORT[k] + " for the pilot cohort");
  if (o.normalized_unit !== PILOT_COHORT.normalized_unit) errs.push("normalized_unit must be " + PILOT_COHORT.normalized_unit);
  if (o.normalization_method !== PILOT_COHORT.normalization_method) errs.push("unsupported normalization_method");
  if (o.conversion_constant_version !== PILOT_COHORT.conversion_constant_version) errs.push("unsupported conversion_constant_version");
  // exclusions
  if (o.promotion_type !== "none") errs.push("promotion_type must be none (ordinary price only)");
  if (o.membership_required !== false) errs.push("membership-only prices are excluded");
  if (o.bundle_flag !== false) errs.push("bundle prices are excluded");
  if (o.clearance_flag !== false) errs.push("clearance prices are excluded");
  if (o.availability_status !== "in_stock") errs.push("only in-stock offers are eligible");
  // marketplace consistency
  if (nonEmpty(o.marketplace_name) !== nonEmpty(o.marketplace_seller_id)) errs.push("marketplace offers need both marketplace_name and marketplace_seller_id");
  // time
  if (!validInstant(o.captured_at)) errs.push("captured_at must be an ISO 8601 instant with offset");
  else if (Date.parse(o.captured_at) > Date.parse(ctx.now)) errs.push("captured_at is in the future");
  if (o.effective_at !== null && o.effective_at !== undefined && !validInstant(o.effective_at)) errs.push("effective_at must be null or an ISO 8601 instant");
  if (!validInstant(o.reviewed_at)) errs.push("reviewed_at is required before an observation is valid");
  else {
    if (Date.parse(o.reviewed_at) > Date.parse(ctx.now)) errs.push("reviewed_at is in the future");
    if (validInstant(o.captured_at) && Date.parse(o.reviewed_at) < Date.parse(o.captured_at)) errs.push("reviewed_at precedes captured_at");
  }
  // price and volume
  if (!posNum(o.advertised_pack_price)) errs.push("advertised_pack_price must be a positive finite number");
  if (!posNum(o.pack_volume_value)) errs.push("pack_volume_value must be a positive finite number");
  if (!Object.prototype.hasOwnProperty.call(GALLONS_PER_UNIT, o.pack_volume_unit)) errs.push("pack_volume_unit must be one of " + Object.keys(GALLONS_PER_UNIT).join(", "));
  const expected = normalizeToGallon(o.advertised_pack_price, o.pack_volume_value, o.pack_volume_unit);
  if (expected !== null) {
    if (!posNum(o.normalized_price)) errs.push("normalized_price is required");
    else if (Math.abs(o.normalized_price - expected) > 1e-9 * Math.max(1, expected)) errs.push("normalized_price does not equal the exact conversion (" + expected + ")");
  }
  // tier
  if (!TIERS.includes(o.tier)) errs.push("tier must be economy, standard, premium or unclassified");
  if (o.tier_rule_version !== ctx.tierRuleVersion) errs.push("tier_rule_version does not match the pinned rule version");
  if (o.tier !== "unclassified" && TIERS.includes(o.tier) && (!isObj(o.tier_evidence) || Object.keys(o.tier_evidence).length === 0)) errs.push("classified tiers need structured tier_evidence");
  if (o.tier === "premium" && ctx.premiumCutoffsApproved !== true) errs.push("premium tier is not assignable until the price-blind cut-off note is approved");
  // evidence
  if (typeof o.evidence_captured_hash !== "string" || !HEX64.test(o.evidence_captured_hash)) errs.push("evidence_captured_hash must be 64 lowercase hex characters");
  if (o.exclusion_status !== undefined && o.exclusion_status !== null && o.exclusion_status !== "included") errs.push("excluded records cannot enter aggregation");
  return errs;
}

/**
 * Validate a whole dataset version: per-record rules plus duplicate and single-version checks.
 * Fail-closed and order-independent: every member of a duplicate group is rejected (the group must be
 * reconciled by a reviewer before it can count), and a dataset that mixes versions yields no valid records.
 */
function validateDataset(observations, ctx) {
  const datasetErrors = [], valid = [], rejected = [];
  if (!Array.isArray(observations)) return { valid, rejected, datasetErrors: ["observations must be an array"] };
  const versions = new Set(observations.filter(isObj).map(datasetKey));
  if (versions.size > 1) datasetErrors.push("one aggregation may use one immutable dataset version only: " + Array.from(versions).sort().join(", "));
  const idCounts = new Map(), windowCounts = new Map();
  const windowKey = (o) => JSON.stringify([sellerKey(o), String(o.product_id), String(o.seller_sku), String(o.market_region), captureWindow(o)]);
  for (const o of observations) {
    if (!isObj(o)) continue;
    if (nonEmpty(o.observation_id)) idCounts.set(o.observation_id, (idCounts.get(o.observation_id) || 0) + 1);
    windowCounts.set(windowKey(o), (windowCounts.get(windowKey(o)) || 0) + 1);
  }
  for (const o of observations) {
    const errs = validateObservation(o, ctx);
    if (isObj(o)) {
      if (idCounts.get(o.observation_id) > 1) errs.push("duplicate observation_id");
      const n = windowCounts.get(windowKey(o));
      if (n > 1) errs.push("duplicate seller x SKU x market x UTC capture day (" + n + " records; the whole group is rejected until a reviewer reconciles it)");
    }
    if (errs.length) rejected.push({ observation_id: isObj(o) ? o.observation_id : null, errors: errs });
    else valid.push(o);
  }
  if (datasetErrors.length) {
    for (const o of valid) rejected.push({ observation_id: o.observation_id, errors: ["rejected: the dataset mixes versions, so nothing is aggregatable"] });
    return { valid: [], rejected, datasetErrors };
  }
  return { valid, rejected, datasetErrors };
}

function aggregateSlice(obs) {
  const n = obs.length;
  const reasons = [];
  const sellerCounts = new Map();
  for (const o of obs) sellerCounts.set(sellerKey(o), (sellerCounts.get(sellerKey(o)) || 0) + 1);
  const sellers = sellerCounts.size;
  const maxShare = n ? Math.max(...sellerCounts.values()) / n : 0;
  if (n < GATES.minObservations) reasons.push("fewer than " + GATES.minObservations + " valid observations");
  if (sellers < GATES.minSellers) reasons.push("fewer than " + GATES.minSellers + " distinct sellers");
  if (n && maxShare > GATES.maxSellerShare) reasons.push("one seller supplies more than " + GATES.maxSellerShare * 100 + "% of observations");
  const base = { observation_count: n, distinct_sellers: sellers, max_seller_share: maxShare };
  if (reasons.length) return { status: "insufficient_sample", reasons, ...base };
  const values = obs.map((o) => o.normalized_price).sort((a, b) => a - b);
  const trimmed = n >= GATES.trimFrom;
  const times = obs.map((o) => Date.parse(o.captured_at));
  return {
    status: "ok", ...base,
    low: trimmed ? percentileType7(values, GATES.trimLow) : values[0],
    high: trimmed ? percentileType7(values, GATES.trimHigh) : values[n - 1],
    trimmed, untrimmed_min: values[0], untrimmed_max: values[n - 1],
    median: median(values), mean: mean(values),
    currency: "USD", unit: PILOT_COHORT.normalized_unit, tax_basis: PILOT_COHORT.tax_basis,
    observed_from: new Date(Math.min(...times)).toISOString(), observed_to: new Date(Math.max(...times)).toISOString()
  };
}

/* ---- Approved market-rule registry: the trust root lives in reviewed code, never in the caller's data ----
 * Rules that allow pooling several regions live in data/d_price_market_rules.json. The module loads that file
 * itself and accepts it only if the canonical SHA-256 of its content equals PINNED_MARKET_RULES_SHA256 below,
 * so adding or changing a rule is a reviewed change to the file AND to this constant in the same PR. Nothing in
 * `ctx` can supply, extend or replace the registry: ctx.marketRule is only the id of a rule to look up.
 */
const MARKET_RULES_FILE = path.join(__dirname, "..", "data", "d_price_market_rules.json");
const PINNED_MARKET_RULES_SHA256 = "91934e7069add50f3af48affe502a444382f40136c47f290d5d757e60347a72c";

function canonicalJson(v) {
  if (Array.isArray(v)) return "[" + v.map(canonicalJson).join(",") + "]";
  if (isObj(v)) return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonicalJson(v[k])).join(",") + "}";
  return JSON.stringify(v);
}
function marketRuleRegistryHash(doc) { return crypto.createHash("sha256").update(canonicalJson(doc), "utf8").digest("hex"); }
function registryShapeOk(doc) { return isObj(doc) && doc.schema_version === "0.1.0" && isObj(doc.rules); }

/** Verified registry: { rules, why }. rules is null (and why says so) when the registry cannot be trusted. */
function verifiedRegistry(doc, expectedSha256) {
  if (!registryShapeOk(doc)) return { rules: null, why: "market-rule registry has an invalid shape" };
  if (marketRuleRegistryHash(doc) !== expectedSha256) return { rules: null, why: "market-rule registry does not match its pinned SHA-256" };
  return { rules: doc.rules, why: null };
}
function loadDefaultRegistry() {
  try { return verifiedRegistry(JSON.parse(fs.readFileSync(MARKET_RULES_FILE, "utf8")), PINNED_MARKET_RULES_SHA256); }
  catch (err) { return { rules: null, why: "market-rule registry file is unavailable or unreadable" }; }
}

/**
 * Looks up ctx.marketRule (an id) in the verified registry. The entry must be currently valid:
 * { approved: true, approval_ref, approved_at, expires_at, regions: [...] }.
 * Returns { ok, rule_id, regions } or { ok: false, why }.
 */
function resolveMarketRule(ctx, registry) {
  const id = isObj(ctx) ? ctx.marketRule : null;
  if (!nonEmpty(id)) return { ok: false, why: "ctx.marketRule must be the id of an approved market rule" };
  if (!registry || !isObj(registry.rules)) return { ok: false, why: registry && registry.why ? registry.why : "no verified market-rule registry" };
  if (!Object.prototype.hasOwnProperty.call(registry.rules, id)) return { ok: false, why: "market rule " + id + " is not in the approved market-rule registry" };
  const r = registry.rules[id];
  if (!isObj(r) || r.approved !== true) return { ok: false, why: "market rule " + id + " is not approved" };
  if (!nonEmpty(r.approval_ref)) return { ok: false, why: "market rule " + id + " has no approval reference" };
  if (!validDate(r.approved_at) || !validDate(r.expires_at)) return { ok: false, why: "market rule " + id + " needs valid approved_at and expires_at dates" };
  if (!validInstant(ctx.now)) return { ok: false, why: "validation clock (ctx.now) is missing or invalid" };
  const today = ctx.now.slice(0, 10);
  if (r.approved_at > today) return { ok: false, why: "market rule " + id + " is not yet in force" };
  if (r.expires_at < today) return { ok: false, why: "market rule " + id + " has expired" };
  if (!Array.isArray(r.regions) || r.regions.length < 2 || !r.regions.every(nonEmpty) || new Set(r.regions).size !== r.regions.length) return { ok: false, why: "market rule " + id + " needs at least two unique non-empty regions" };
  return { ok: true, rule_id: id, regions: r.regions };
}

/**
 * Aggregates already-validated observations. Slices: all tiers (unclassified allowed) and each classified tier
 * (never borrowing from another tier). options.publicOutput=true refuses any slice with a contributing
 * observation whose aggregate display is not authorised.
 *
 * Provenance and market scope travel with the result (dataset_id, dataset_version, market): one region gives a
 * single_region result; several regions are pooled only under an approved, current rule looked up by id
 * (ctx.marketRule, resolved in the pinned registry file; see the registry section) that covers every region present, otherwise the
 * result is market_rule_required with no slices. No result ever claims a national average.
 * Input must already be validated; use aggregateObservations for the full validate-then-aggregate flow.
 */
function aggregateDatasetWith(valid, ctx, options, registry) {
  const publicOutput = !!(options && options.publicOutput);
  const none = { mode: "none", rule_id: null, regions_covered: [], national_average_claimed: false, coverage_statement: "No valid observations." };
  const base = { cohort_id: PILOT_COHORT.cohort_id, as_of: isObj(ctx) && validInstant(ctx.now) ? ctx.now : null, dataset_id: null, dataset_version: null, market: none };
  const versions = new Set(valid.map(datasetKey));
  if (versions.size > 1) return { ...base, status: "invalid_dataset", errors: ["one aggregation may use one immutable dataset version only: " + Array.from(versions).sort().join(", ")], slices: {} };
  if (valid.length) { base.dataset_id = String(valid[0].dataset_id); base.dataset_version = String(valid[0].dataset_version); }
  const counts = new Map();
  for (const o of valid) counts.set(String(o.market_region), (counts.get(String(o.market_region)) || 0) + 1);
  const regions = Array.from(counts.keys()).sort();
  const covered = regions.map((r) => ({ market_region: r, observation_count: counts.get(r) }));
  if (regions.length === 1) {
    base.market = { mode: "single_region", rule_id: null, regions_covered: covered, national_average_claimed: false, coverage_statement: "Single region (" + regions[0] + "); not a national average." };
  } else if (regions.length > 1) {
    const rule = resolveMarketRule(ctx, registry);
    if (rule.ok && regions.every((r) => rule.regions.includes(r))) {
      base.market = { mode: "pooled_documented", rule_id: rule.rule_id, regions_covered: covered, national_average_claimed: false,
        coverage_statement: "Pooled across " + regions.length + " regions under approved market rule " + rule.rule_id + "; not a national average." };
    } else {
      return { ...base, status: "market_rule_required",
        market: { mode: "unpooled", rule_id: null, regions_covered: covered, national_average_claimed: false, coverage_statement: "Observations span " + regions.length + " regions and no approved market rule covers them." },
        errors: ["observations span " + regions.length + " market regions (" + regions.join(", ") + ") and no approved, current market rule covers all of them (" + (rule.ok ? "the rule's regions do not include every region present" : rule.why) + "); incomparable local markets are not pooled"], slices: {} };
    }
  }
  const out = { ...base, slices: {} };
  const defs = { all: valid, economy: valid.filter((o) => o.tier === "economy"), standard: valid.filter((o) => o.tier === "standard"), premium: valid.filter((o) => o.tier === "premium") };
  for (const name of ["all", "economy", "standard", "premium"]) {
    const obs = defs[name];
    if (publicOutput && obs.some((o) => o.aggregate_display_authorized !== true)) { out.slices[name] = { status: "display_not_authorized", observation_count: obs.length }; continue; }
    out.slices[name] = aggregateSlice(obs);
  }
  return out;
}


/**
 * Full flow for raw observations: validate the dataset, then aggregate the valid records. A dataset-level
 * failure (mixed versions, non-array input) is preserved as a fail-closed invalid_dataset result instead of
 * collapsing into an empty aggregate. Per-record rejections are reported in the returned `rejected` list.
 */
function aggregateObservationsWith(observations, ctx, options, registry) {
  const checked = validateDataset(observations, ctx);
  if (checked.datasetErrors.length) {
    return { result: { cohort_id: PILOT_COHORT.cohort_id, as_of: isObj(ctx) && validInstant(ctx.now) ? ctx.now : null, dataset_id: null, dataset_version: null,
      market: { mode: "none", rule_id: null, regions_covered: [], national_average_claimed: false, coverage_statement: "No valid observations." },
      status: "invalid_dataset", errors: checked.datasetErrors.slice(), slices: {} }, rejected: checked.rejected };
  }
  return { result: aggregateDatasetWith(checked.valid, ctx, options, registry), rejected: checked.rejected };
}


/** Public entry points use the registry file pinned in this module; the caller cannot supply a registry. */
function aggregateDataset(valid, ctx, options) { return aggregateDatasetWith(valid, ctx, options, loadDefaultRegistry()); }
function aggregateObservations(observations, ctx, options) { return aggregateObservationsWith(observations, ctx, options, loadDefaultRegistry()); }

/**
 * Test hook (internal core only, never re-exported by market_range_stats.js): binds the aggregation functions to a
 * registry document that hashes to the SHA-256 given by the caller. Throws on a bad shape or a hash mismatch.
 */
function withMarketRuleRegistry(doc, expectedSha256) {
  const reg = verifiedRegistry(doc, expectedSha256);
  if (!reg.rules) throw new Error(reg.why);
  return Object.freeze({
    aggregateDataset: (valid, ctx, options) => aggregateDatasetWith(valid, ctx, options, reg),
    aggregateObservations: (observations, ctx, options) => aggregateObservationsWith(observations, ctx, options, reg)
  });
}

module.exports = { PILOT_COHORT, GATES, TIERS, GALLONS_PER_UNIT, US_GALLON_L, normalizeToGallon, percentileType7, median, mean,
  validateObservation, validateDataset, aggregateSlice, aggregateDataset, aggregateObservations,
  withMarketRuleRegistry, marketRuleRegistryHash, PINNED_MARKET_RULES_SHA256 };
