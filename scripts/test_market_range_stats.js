"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("./market_range_stats.js");
const C = require("./market_range_core.js"); // internal core: tests only (the registry hook lives here)

const NOW = "2026-12-05T12:00:00Z";
const HASH = "a".repeat(64);
const ctx = (over) => Object.assign({
  now: NOW, tierRuleVersion: "tier-rules-v1", premiumCutoffsApproved: false,
  sources: {
    S1: { classification: "A", permission_review_id: "R1", internal_retention_permitted: true, aggregate_display_authorized: true, review_expires_at: "2027-06-30" },
    S2: { classification: "B", permission_review_id: "R2", internal_retention_permitted: true, aggregate_display_authorized: true, review_expires_at: "2027-06-30" },
    S3: { classification: "C", permission_review_id: "R3", internal_retention_permitted: true, aggregate_display_authorized: true, review_expires_at: "2027-06-30" },
    S4: { classification: "A", permission_review_id: "R4", internal_retention_permitted: true, aggregate_display_authorized: true, review_expires_at: "2026-12-04" },
    S5: { classification: "A", permission_review_id: "R5", internal_retention_permitted: true, aggregate_display_authorized: false, review_expires_at: "2027-06-30" }
  }
}, over || {});

let seq = 0;
function obs(over) {
  seq += 1;
  return Object.assign({
    observation_id: "o" + seq, dataset_id: "pilot", dataset_version: "1",
    source_id: "S1", permission_review_id: "R1", aggregate_display_authorized: true, acquisition_method: "partner_feed",
    source_reference: "feed:" + seq, captured_at: "2026-12-04T10:00:00Z", effective_at: null,
    seller_id: "seller-" + seq, seller_name: "Seller " + seq, marketplace_name: null, marketplace_seller_id: null,
    market_country: "US", market_region: "TX", product_id: "p" + seq, seller_sku: "sku" + seq, manufacturer: "Maker", product_name: "Paint " + seq,
    product_family: "interior_wall_paint", chemistry: "waterborne_latex", substrate: "interior_drywall_plaster", finish: "eggshell", colour_base: "standard_white",
    pack_volume_value: 1, pack_volume_unit: "gal_us", advertised_pack_price: 40, currency: "USD", tax_basis: "tax_exclusive",
    promotion_type: "none", membership_required: false, bundle_flag: false, clearance_flag: false, availability_status: "in_stock",
    normalized_price: 40, normalized_unit: "USD_per_us_liquid_gallon", normalization_method: "exact_unit_conversion_v1", conversion_constant_version: "us_gal_3.785411784_v1",
    tier: "standard", tier_rule_version: "tier-rules-v1", tier_evidence: { scrub: "ASTM D2486 class 1" },
    evidence_captured_hash: HASH, exclusion_status: "included", reviewer_id: "rev1", reviewed_at: "2026-12-04T11:00:00Z"
  }, over || {});
}
/** n observations with distinct sellers rotating over `sellers`, prices given by `price(i)`. */
function batch(n, sellers, price, extra) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = price ? price(i) : 40 + i;
    out.push(obs(Object.assign({ seller_id: "s" + (i % sellers), advertised_pack_price: p, normalized_price: p }, extra || {})));
  }
  return out;
}
const errsOf = (o, c) => M.validateObservation(o, c || ctx());
const has = (errs, text) => errs.some((e) => e.includes(text));

test("exact pack arithmetic and gallon/litre conversion", () => {
  assert.equal(M.normalizeToGallon(40, 1, "gal_us"), 40);
  assert.equal(M.normalizeToGallon(150, 5, "gal_us"), 30);
  assert.equal(M.normalizeToGallon(14, 1, "qt_us"), 56);
  assert.equal(M.normalizeToGallon(7, 1, "pt_us"), 56);
  assert.ok(Math.abs(M.normalizeToGallon(40, 3.785411784, "l") - 40) < 1e-12);
  assert.ok(Math.abs(M.normalizeToGallon(40, 3785.411784, "ml") - 40) < 1e-12);
  assert.ok(Math.abs(M.normalizeToGallon(1, 128, "fl_oz_us") - 1) < 1e-12);
  assert.equal(M.normalizeToGallon(40, 1, "barrel"), null);
  for (const bad of [0, -1, NaN, Infinity, "40", null]) {
    assert.equal(M.normalizeToGallon(bad, 1, "gal_us"), null);
    assert.equal(M.normalizeToGallon(40, bad, "gal_us"), null);
  }
});

test("percentile type 7 boundaries, ties and the median of an even count", () => {
  const x = [1, 2, 3, 4, 5];
  assert.equal(M.percentileType7(x, 0), 1);
  assert.equal(M.percentileType7(x, 1), 5);
  assert.equal(M.percentileType7(x, 0.5), 3);
  assert.ok(Math.abs(M.percentileType7(x, 0.05) - 1.2) < 1e-12);
  assert.ok(Math.abs(M.percentileType7(x, 0.95) - 4.8) < 1e-12);
  assert.equal(M.median([1, 2, 3, 4]), 2.5);
  assert.equal(M.percentileType7([5, 5, 5, 5], 0.05), 5);
  assert.equal(M.percentileType7([2, 2, 9], 0.5), 2);
  assert.equal(M.percentileType7([], 0.5), null);
  assert.equal(M.percentileType7([1], 1.5), null);
});

test("a fully valid observation has no errors; class A and class B manual both pass", () => {
  assert.deepEqual(errsOf(obs()), []);
  assert.deepEqual(errsOf(obs({ source_id: "S2", permission_review_id: "R2", acquisition_method: "manual" })), []);
});

test("permission gate: unknown, class C, expired, mismatched review, class B feed, unauthorised display claim", () => {
  assert.ok(has(errsOf(obs({ source_id: "NOPE" })), "not in the source register"));
  assert.ok(has(errsOf(obs({ source_id: "S3", permission_review_id: "R3" })), "not eligible"));
  assert.ok(has(errsOf(obs({ source_id: "S4", permission_review_id: "R4" })), "expired"));
  assert.ok(has(errsOf(obs({ permission_review_id: "R9" })), "permission review does not match"));
  assert.ok(has(errsOf(obs({ source_id: "S2", permission_review_id: "R2", acquisition_method: "partner_feed" })), "manual collection only"));
  assert.ok(has(errsOf(obs({ source_id: "S5", permission_review_id: "R5", aggregate_display_authorized: true })), "does not authorise"));
  assert.deepEqual(errsOf(obs({ source_id: "S5", permission_review_id: "R5", aggregate_display_authorized: false })), []);
  const noRetention = ctx(); noRetention.sources.S1.internal_retention_permitted = false;
  assert.ok(has(errsOf(obs(), noRetention), "retention"));
});

test("cohort mismatch: market, finish, base, family, currency, tax basis", () => {
  assert.ok(has(errsOf(obs({ market_country: "CA" })), "market_country"));
  assert.ok(has(errsOf(obs({ finish: "satin" })), "finish"));
  assert.ok(has(errsOf(obs({ colour_base: "deep_tint" })), "colour_base"));
  assert.ok(has(errsOf(obs({ product_family: "exterior_paint" })), "product_family"));
  assert.ok(has(errsOf(obs({ currency: "CAD" })), "currency"));
  assert.ok(has(errsOf(obs({ tax_basis: "tax_inclusive" })), "tax_basis"));
});

test("sale, member, bundle, clearance and out-of-stock prices are excluded", () => {
  assert.ok(has(errsOf(obs({ promotion_type: "coupon" })), "promotion_type"));
  assert.ok(has(errsOf(obs({ membership_required: true })), "membership"));
  assert.ok(has(errsOf(obs({ bundle_flag: true })), "bundle"));
  assert.ok(has(errsOf(obs({ clearance_flag: true })), "clearance"));
  assert.ok(has(errsOf(obs({ availability_status: "out_of_stock" })), "in-stock"));
  assert.ok(has(errsOf(obs({ exclusion_status: "excluded" })), "excluded records"));
});

test("evidence, review, time and numeric fields fail closed", () => {
  assert.ok(has(errsOf(obs({ evidence_captured_hash: "" })), "evidence_captured_hash"));
  assert.ok(has(errsOf(obs({ evidence_captured_hash: "A".repeat(64) })), "evidence_captured_hash"));
  assert.ok(has(errsOf(obs({ source_reference: "" })), "source_reference"));
  assert.ok(has(errsOf(obs({ reviewed_at: null })), "reviewed_at"));
  assert.ok(has(errsOf(obs({ captured_at: "2027-01-01T00:00:00Z" })), "future"));
  assert.ok(has(errsOf(obs({ captured_at: "2026-12-04" })), "captured_at"));
  assert.ok(has(errsOf(obs({ reviewed_at: "2026-12-03T00:00:00Z" })), "precedes"));
  for (const bad of [0, -5, NaN, "40", null]) {
    assert.ok(has(errsOf(obs({ advertised_pack_price: bad })), "advertised_pack_price"));
    assert.ok(has(errsOf(obs({ pack_volume_value: bad })), "pack_volume_value"));
  }
  assert.ok(has(errsOf(obs({ pack_volume_unit: "barrel" })), "pack_volume_unit"));
  assert.ok(has(errsOf(obs({ normalized_price: 41 })), "exact conversion"));
  assert.ok(has(errsOf(obs({ normalized_price: undefined })), "normalized_price is required"));
  assert.ok(has(errsOf(obs({ marketplace_name: "Mall" })), "both marketplace_name and marketplace_seller_id"));
  assert.ok(has(errsOf(obs({ marketplace_seller_id: "m1" })), "both marketplace_name and marketplace_seller_id"));
  assert.ok(has(M.validateObservation(null, ctx()), "object"));
  assert.ok(has(M.validateObservation(obs(), { now: "bad" }), "clock"));
});

test("tiers: pinned rule version, evidence, unclassified, premium only after cut-offs are approved", () => {
  assert.ok(has(errsOf(obs({ tier_rule_version: "other" })), "tier_rule_version"));
  assert.ok(has(errsOf(obs({ tier_evidence: {} })), "tier_evidence"));
  assert.ok(has(errsOf(obs({ tier: "gold" })), "tier must be"));
  assert.deepEqual(errsOf(obs({ tier: "unclassified", tier_evidence: null })), []);
  assert.ok(has(errsOf(obs({ tier: "premium" })), "premium tier is not assignable"));
  assert.deepEqual(errsOf(obs({ tier: "premium" }), ctx({ premiumCutoffsApproved: true })), []);
});

test("dataset validation: duplicate ids, duplicate seller x SKU x market x window, mixed versions, empty", () => {
  const a = obs({ observation_id: "dup" }), b = obs({ observation_id: "dup" });
  const r1 = M.validateDataset([a, b], ctx());
  assert.equal(r1.valid.length, 0);
  assert.ok(r1.rejected.every((r) => has(r.errors, "duplicate observation_id")));
  const same = { seller_id: "same", product_id: "pp", seller_sku: "ss", market_region: "TX" };
  const r2 = M.validateDataset([obs(same), obs(same)], ctx());
  assert.equal(r2.valid.length, 0);
  assert.equal(r2.rejected.length, 2);
  assert.ok(r2.rejected.every((r) => has(r.errors, "duplicate seller x SKU")));
  const nextDay = M.validateDataset([obs(same), obs(Object.assign({ captured_at: "2026-12-03T10:00:00Z", reviewed_at: "2026-12-03T11:00:00Z" }, same))], ctx());
  assert.equal(nextDay.valid.length, 2);
  const r3 = M.validateDataset([obs({ dataset_version: "1" }), obs({ dataset_version: "2" })], ctx());
  assert.ok(r3.datasetErrors.length === 1);
  assert.equal(r3.valid.length, 0);
  const r4 = M.validateDataset([], ctx());
  assert.deepEqual(r4, { valid: [], rejected: [], datasetErrors: [] });
  assert.ok(M.validateDataset("x", ctx()).datasetErrors.length === 1);
});

test("empty dataset returns insufficient sample for every slice and never throws", () => {
  const out = M.aggregateDataset([], ctx());
  for (const k of ["all", "economy", "standard", "premium"]) assert.equal(out.slices[k].status, "insufficient_sample");
  assert.equal(out.slices.all.low, undefined);
});

test("gate: 5 vs 6 observations and 2 vs 3 sellers", () => {
  assert.equal(M.aggregateSlice(batch(5, 5)).status, "insufficient_sample");
  assert.equal(M.aggregateSlice(batch(6, 6)).status, "ok");
  assert.equal(M.aggregateSlice(batch(6, 2)).status, "insufficient_sample");
  const three = M.aggregateSlice(batch(6, 3));
  assert.equal(three.status, "ok");
  assert.equal(three.distinct_sellers, 3);
});

test("gate: seller share exactly 50% passes, above 50% fails", () => {
  const mk = (counts) => { const o = []; counts.forEach((c, s) => { for (let i = 0; i < c; i++) o.push(obs({ seller_id: "x" + s, advertised_pack_price: 40 + o.length, normalized_price: 40 + o.length })); }); return o; };
  const ok = M.aggregateSlice(mk([3, 2, 1]));
  assert.equal(ok.status, "ok");
  assert.equal(ok.max_seller_share, 0.5);
  const bad = M.aggregateSlice(mk([4, 1, 1]));
  assert.equal(bad.status, "insufficient_sample");
  assert.ok(bad.reasons.some((r) => r.includes("50%")));
});

test("marketplace sellers on one platform count as distinct sellers; platform alone does not", () => {
  const mp = [0, 1, 2, 3, 4, 5].map((i) => obs({ seller_id: "platform", marketplace_name: "Mall", marketplace_seller_id: "m" + (i % 3), advertised_pack_price: 40 + i, normalized_price: 40 + i }));
  assert.equal(M.aggregateSlice(mp).distinct_sellers, 3);
  const single = [0, 1, 2, 3, 4, 5].map((i) => obs({ seller_id: "platform", advertised_pack_price: 40 + i, normalized_price: 40 + i }));
  assert.equal(M.aggregateSlice(single).status, "insufficient_sample");
});

test("a slice with too little data is withheld without borrowing from another tier", () => {
  const eco = batch(8, 4, null, { tier: "economy" }), std = batch(4, 4, null, { tier: "standard" });
  const out = M.aggregateDataset(eco.concat(std), ctx());
  assert.equal(out.slices.all.status, "ok");
  assert.equal(out.slices.economy.status, "ok");
  assert.equal(out.slices.standard.status, "insufficient_sample");
  assert.equal(out.slices.standard.observation_count, 4);
  assert.equal(out.slices.premium.status, "insufficient_sample");
});

test("unclassified observations count in the all-tiers slice only", () => {
  const un = batch(6, 3, null, { tier: "unclassified", tier_evidence: null });
  const out = M.aggregateDataset(un, ctx());
  assert.equal(out.slices.all.status, "ok");
  assert.equal(out.slices.all.observation_count, 6);
  for (const k of ["economy", "standard", "premium"]) assert.equal(out.slices[k].observation_count, 0);
});

test("19 vs 20 observations: no trimming below 20, type 7 P5/P95 at 20", () => {
  const v = (n) => batch(n, 5, (i) => i + 1);
  const s19 = M.aggregateSlice(v(19));
  assert.equal(s19.trimmed, false);
  assert.equal(s19.low, 1); assert.equal(s19.high, 19);
  const s20 = M.aggregateSlice(v(20));
  assert.equal(s20.trimmed, true);
  assert.ok(Math.abs(s20.low - 1.95) < 1e-12);
  assert.ok(Math.abs(s20.high - 19.05) < 1e-12);
  assert.equal(s20.untrimmed_min, 1); assert.equal(s20.untrimmed_max, 20);
  assert.equal(s20.median, 10.5); assert.equal(s20.mean, 10.5);
});

test("median is the headline; the mean is untrimmed and shown separately", () => {
  const s = M.aggregateSlice(batch(6, 3, (i) => [30, 32, 34, 36, 38, 100][i]));
  assert.equal(s.median, 35);
  assert.ok(Math.abs(s.mean - 45) < 1e-12);
  assert.equal(s.low, 30); assert.equal(s.high, 100);
  assert.equal(s.currency, "USD");
  assert.equal(s.unit, "USD_per_us_liquid_gallon");
});

test("public output is refused unless every contributing source authorises aggregate display", () => {
  const good = batch(6, 3);
  assert.equal(M.aggregateDataset(good, ctx(), { publicOutput: true }).slices.all.status, "ok");
  const mixed = good.slice(); mixed[0] = obs({ source_id: "S5", permission_review_id: "R5", aggregate_display_authorized: false, seller_id: "s0", advertised_pack_price: 40, normalized_price: 40 });
  const pub = M.aggregateDataset(mixed, ctx(), { publicOutput: true });
  assert.equal(pub.slices.all.status, "display_not_authorized");
  assert.equal(M.aggregateDataset(mixed, ctx()).slices.all.status, "ok");
});

test("the output is deterministic and independent of input order; no seller identities are published", () => {
  const data = batch(12, 4, (i) => 25 + (i * 7) % 31);
  const a = M.aggregateDataset(data, ctx(), { publicOutput: true });
  const b = M.aggregateDataset(data, ctx(), { publicOutput: true });
  const c = M.aggregateDataset(data.slice().reverse(), ctx(), { publicOutput: true });
  assert.deepEqual(a, b);
  assert.deepEqual(a, c);
  const text = JSON.stringify(a);
  assert.ok(!/seller-|Seller|Paint|sku/.test(text));
});

test("end to end: validate then aggregate, rejected records never reach the statistics", () => {
  const rows = batch(7, 4);
  rows.push(obs({ seller_id: "bad", promotion_type: "coupon", advertised_pack_price: 5, normalized_price: 5 }));
  const { valid, rejected } = M.validateDataset(rows, ctx());
  assert.equal(valid.length, 7);
  assert.equal(rejected.length, 1);
  const out = M.aggregateDataset(valid, ctx());
  assert.equal(out.slices.all.observation_count, 7);
  assert.ok(out.slices.all.low >= 40);
});

test("duplicate groups are rejected whole, so the result does not depend on input order", () => {
  const key = { seller_id: "dupseller", product_id: "pp", seller_sku: "ss", market_region: "TX" };
  const a = obs(Object.assign({ advertised_pack_price: 30, normalized_price: 30 }, key));
  const b = obs(Object.assign({ advertised_pack_price: 55, normalized_price: 55 }, key));
  const others = batch(6, 6);
  const fwd = M.validateDataset([a, b].concat(others), ctx());
  const rev = M.validateDataset([b, a].concat(others.slice().reverse()), ctx());
  assert.equal(fwd.valid.length, 6);
  assert.equal(rev.valid.length, 6);
  assert.deepEqual(M.aggregateDataset(fwd.valid, ctx()).slices.all, M.aggregateDataset(rev.valid, ctx()).slices.all);
  assert.ok(fwd.valid.every((o) => o.normalized_price !== 30 && o.normalized_price !== 55));
});

test("the duplicate capture day is the UTC day of the parsed instant, not the text prefix", () => {
  const key = { seller_id: "utcseller", product_id: "pu", seller_sku: "su", market_region: "TX", reviewed_at: "2026-12-05T10:00:00Z" };
  // 2026-12-04T23:30-05:00 is 2026-12-05T04:30Z: same UTC day as 2026-12-05T01:00Z even though the text prefixes differ.
  const sameDay = M.validateDataset([obs(Object.assign({ captured_at: "2026-12-04T23:30:00-05:00" }, key)), obs(Object.assign({ captured_at: "2026-12-05T01:00:00Z" }, key))], ctx());
  assert.equal(sameDay.valid.length, 0);
  // same text prefix but different UTC days: 2026-12-05T00:30+02:00 is 2026-12-04T22:30Z, 2026-12-05T01:00Z is the next UTC day.
  const diffDay = M.validateDataset([obs(Object.assign({ captured_at: "2026-12-05T00:30:00+02:00" }, key)), obs(Object.assign({ captured_at: "2026-12-05T01:00:00Z" }, key))], ctx());
  assert.equal(diffDay.valid.length, 2);
  // exactly midnight UTC belongs to the new day
  const mid = M.validateDataset([obs(Object.assign({ captured_at: "2026-12-04T23:59:59Z" }, key)), obs(Object.assign({ captured_at: "2026-12-05T00:00:00Z" }, key))], ctx());
  assert.equal(mid.valid.length, 2);
});

test("mixed dataset versions fail closed end to end", () => {
  const mixed = batch(6, 6, null, { dataset_version: "1" }).concat(batch(6, 6, null, { dataset_version: "2" }));
  const v = M.validateDataset(mixed, ctx());
  assert.equal(v.valid.length, 0);
  assert.equal(v.datasetErrors.length, 1);
  assert.equal(v.rejected.length, 12);
  const direct = M.aggregateDataset(mixed, ctx());
  assert.equal(direct.status, "invalid_dataset");
  assert.deepEqual(direct.slices, {});
  assert.equal(direct.dataset_id, null);
  assert.equal(direct.market.mode, "none");
});

test("reviewed_at in the future is rejected", () => {
  assert.ok(has(errsOf(obs({ reviewed_at: "2026-12-06T00:00:00Z" })), "reviewed_at is in the future"));
  assert.deepEqual(errsOf(obs({ reviewed_at: NOW })), []);
});

test("marketplace seller ids are scoped to their marketplace: the same id on two marketplaces is two sellers", () => {
  const key = { product_id: "pm", seller_sku: "sm", market_region: "TX", seller_id: "platform" };
  const mall = obs(Object.assign({ marketplace_name: "Mall", marketplace_seller_id: "m1" }, key));
  const bazaar = obs(Object.assign({ marketplace_name: "Bazaar", marketplace_seller_id: "m1" }, key));
  const both = M.validateDataset([mall, bazaar], ctx());
  assert.equal(both.valid.length, 2);
  assert.equal(M.aggregateSlice(both.valid.concat(batch(4, 4))).distinct_sellers, 6);
  const twoSellers = M.aggregateSlice([mall, bazaar].concat(batch(4, 1)));
  assert.equal(twoSellers.distinct_sellers, 3);
});

test("the same marketplace and seller id still collide as a duplicate, including a spelling variant of the marketplace", () => {
  const key = { product_id: "pm2", seller_sku: "sm2", market_region: "TX", seller_id: "platform", marketplace_seller_id: "m9" };
  const a = obs(Object.assign({ marketplace_name: "Mall" }, key));
  const b = obs(Object.assign({ marketplace_name: " mall " }, key));
  const r = M.validateDataset([a, b], ctx());
  assert.equal(r.valid.length, 0);
  assert.ok(r.rejected.every((x) => has(x.errors, "duplicate seller x SKU")));
});

test("a direct retailer and a marketplace seller that share the same id text are different sellers", () => {
  const key = { product_id: "pm3", seller_sku: "sm3", market_region: "TX" };
  const direct = obs(Object.assign({ seller_id: "m1" }, key));
  const market = obs(Object.assign({ seller_id: "platform", marketplace_name: "Mall", marketplace_seller_id: "m1" }, key));
  assert.equal(M.validateDataset([direct, market], ctx()).valid.length, 2);
  // the old "mp:" / "s:" prefix scheme could be fooled by a seller id that contains the separator
  const tricky1 = obs(Object.assign({ seller_id: "a:b" }, key, { product_id: "pt1" }));
  const tricky2 = obs(Object.assign({ seller_id: "a", marketplace_name: "b", marketplace_seller_id: "x" }, key, { product_id: "pt1" }));
  assert.equal(M.validateDataset([tricky1, tricky2], ctx()).valid.length, 2);
});

test("dataset identity is an unambiguous tuple: ids containing the old separator cannot merge two versions", () => {
  const a = batch(6, 6, null, { dataset_id: "a@b", dataset_version: "c" });
  const b = batch(6, 6, null, { dataset_id: "a", dataset_version: "b@c" });
  const mixed = a.concat(b);
  const v = M.validateDataset(mixed, ctx());
  assert.equal(v.datasetErrors.length, 1);
  assert.equal(v.valid.length, 0);
  assert.equal(M.aggregateDataset(mixed, ctx()).status, "invalid_dataset");
  // the same pair repeated is still one version
  assert.equal(M.validateDataset(a, ctx()).datasetErrors.length, 0);
  assert.equal(M.aggregateDataset(a, ctx()).status, undefined);
});

test("duplicate-window identity is an unambiguous tuple: product and SKU values containing the old separator do not collide", () => {
  const base = { seller_id: "pipeseller", market_region: "TX" };
  const x = obs(Object.assign({ product_id: "p|q", seller_sku: "r" }, base));
  const y = obs(Object.assign({ product_id: "p", seller_sku: "q|r" }, base));
  const r = M.validateDataset([x, y], ctx());
  assert.equal(r.valid.length, 2);
  assert.equal(r.rejected.length, 0);
  // genuine duplicates with separator-bearing values are still rejected
  const z1 = obs(Object.assign({ product_id: "p|q", seller_sku: "r" }, base)), z2 = obs(Object.assign({ product_id: "p|q", seller_sku: "r" }, base));
  assert.equal(M.validateDataset([z1, z2], ctx()).valid.length, 0);
});

test("the result carries immutable dataset provenance; an empty dataset has none", () => {
  const out = M.aggregateDataset(batch(6, 6), ctx());
  assert.equal(out.dataset_id, "pilot");
  assert.equal(out.dataset_version, "1");
  const empty = M.aggregateDataset([], ctx());
  assert.equal(empty.dataset_id, null);
  assert.equal(empty.dataset_version, null);
  assert.equal(empty.market.mode, "none");
  assert.deepEqual(empty.market.regions_covered, []);
});

test("one region gives a single_region result that never claims a national average", () => {
  const out = M.aggregateDataset(batch(12, 4), ctx());
  assert.equal(out.market.mode, "single_region");
  assert.deepEqual(out.market.regions_covered, [{ market_region: "TX", observation_count: 12 }]);
  assert.equal(out.market.national_average_claimed, false);
  assert.ok(out.market.coverage_statement.includes("not a national average"));
  assert.equal(out.market.rule_id, null);
});

const RULE = { approved: true, approval_ref: "room-415-decision-1", approved_at: "2026-12-01", expires_at: "2027-12-01", regions: ["CA", "TX", "NY"] };
const twoRegions = () => batch(6, 6, null, { market_region: "TX" }).concat(batch(6, 6, null, { market_region: "CA" }));
const POOL = ctx({ marketRule: "us-multi-v1" });
/** Engine bound to a registry document that hashes correctly; the hash is computed with the module's own function. */
const engineFor = (rule, id) => { const d = { schema_version: "0.1.0", rules: { [id === undefined ? "us-multi-v1" : id]: rule } }; return C.withMarketRuleRegistry(d, C.marketRuleRegistryHash(d)); };

test("the pinned registry file loads, verifies and is empty today: no multi-region pooling is approved yet", () => {
  const fs = require("fs"), path = require("path");
  const doc = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "d_price_market_rules.json"), "utf8"));
  assert.equal(C.marketRuleRegistryHash(doc), M.PINNED_MARKET_RULES_SHA256);
  assert.deepEqual(doc, { schema_version: "0.1.0", rules: {} });
  const out = M.aggregateDataset(twoRegions(), POOL);
  assert.equal(out.status, "market_rule_required");
  assert.ok(out.errors[0].includes("not in the approved market-rule registry"));
});

test("a registry supplied by the caller in ctx is ignored: it cannot authorise pooling", () => {
  const rows = twoRegions();
  const forged = { "us-multi-v1": RULE };
  for (const key of ["marketRules", "marketRuleRegistry", "registry", "rules"])
    assert.equal(M.aggregateDataset(rows, ctx({ marketRule: "us-multi-v1", [key]: forged })).status, "market_rule_required", key);
  assert.equal(M.aggregateObservations(rows, ctx({ marketRule: "us-multi-v1", marketRules: forged })).result.status, "market_rule_required");
  const options = { marketRules: forged, registry: forged };
  assert.equal(M.aggregateDataset(rows, POOL, options).status, "market_rule_required");
  // inline rule objects are not ids either
  for (const inline of [{ rule_id: "x", regions: ["CA", "TX"] }, RULE, ["CA", "TX"], true])
    assert.equal(M.aggregateDataset(rows, ctx({ marketRule: inline })).status, "market_rule_required");
});

test("a registry document must hash to the expected SHA-256 to be used at all", () => {
  const doc = { schema_version: "0.1.0", rules: { "us-multi-v1": RULE } };
  const good = C.marketRuleRegistryHash(doc);
  assert.match(good, /^[a-f0-9]{64}$/);
  assert.doesNotThrow(() => C.withMarketRuleRegistry(doc, good));
  assert.throws(() => C.withMarketRuleRegistry(doc, "0".repeat(64)), /pinned SHA-256/);
  assert.throws(() => C.withMarketRuleRegistry(doc, good.toUpperCase()), /pinned SHA-256/);
  const tampered = JSON.parse(JSON.stringify(doc)); tampered.rules["us-multi-v1"].regions.push("FL");
  assert.throws(() => C.withMarketRuleRegistry(tampered, good), /pinned SHA-256/);
  const tamperedApproval = JSON.parse(JSON.stringify(doc)); tamperedApproval.rules["us-multi-v1"].expires_at = "2099-01-01";
  assert.throws(() => C.withMarketRuleRegistry(tamperedApproval, good), /pinned SHA-256/);
  for (const bad of [null, "x", [], { rules: {} }, { schema_version: "0.1.0" }, { schema_version: "0.1.0", rules: [] }, { schema_version: "9", rules: {} }])
    assert.throws(() => C.withMarketRuleRegistry(bad, C.marketRuleRegistryHash(bad)), /invalid shape/);
  // key order does not change the hash; content does
  const reordered = { rules: { "us-multi-v1": { regions: RULE.regions, expires_at: RULE.expires_at, approved_at: RULE.approved_at, approval_ref: RULE.approval_ref, approved: true } }, schema_version: "0.1.0" };
  assert.equal(C.marketRuleRegistryHash(reordered), good);
});

test("pooling needs an approved, current rule in a verified registry that covers every region", () => {
  const rows = twoRegions();
  const refuse = (rule, why, id, c) => { const r = engineFor(rule, id).aggregateDataset(rows, c || POOL); assert.equal(r.status, "market_rule_required", why); assert.deepEqual(r.slices, {}); return r; };
  assert.deepEqual(M.aggregateDataset(rows, ctx()).slices, {});
  refuse(Object.assign({}, RULE, { regions: ["TX", "NY"] }), "rule regions do not include every region present");
  refuse(Object.assign({}, RULE, { approved: false }), "not approved");
  refuse(Object.assign({}, RULE, { approved: "yes" }), "approved must be boolean true");
  refuse(Object.assign({}, RULE, { approval_ref: "" }), "no approval reference");
  refuse(Object.assign({}, RULE, { expires_at: "2026-12-04" }), "expired");
  refuse(Object.assign({}, RULE, { approved_at: "2026-12-06" }), "not yet in force");
  refuse(Object.assign({}, RULE, { approved_at: "2026-02-31" }), "invalid date");
  refuse(Object.assign({}, RULE, { regions: ["TX"] }), "a pooling rule needs at least two regions");
  refuse(Object.assign({}, RULE, { regions: ["TX", "TX", "CA"] }), "duplicate regions");
  refuse(Object.assign({}, RULE, { regions: ["TX", ""] }), "blank region");
  refuse(RULE, "id not in the registry", "other-id");
  refuse(RULE, "blank id in ctx", "us-multi-v1", ctx({ marketRule: "" }));
  refuse(RULE, "prototype key is not a registry entry", "us-multi-v1", ctx({ marketRule: "__proto__" }));
  refuse(RULE, "constructor is not a registry entry", "us-multi-v1", ctx({ marketRule: "constructor" }));
});

test("an approved current rule from a verified registry that covers every region pools them and says so", () => {
  const out = engineFor(RULE).aggregateDataset(twoRegions(), POOL);
  assert.equal(out.status, undefined);
  assert.equal(out.market.mode, "pooled_documented");
  assert.equal(out.market.rule_id, "us-multi-v1");
  assert.equal(out.market.national_average_claimed, false);
  assert.ok(out.market.coverage_statement.includes("not a national average"));
  assert.deepEqual(out.market.regions_covered, [{ market_region: "CA", observation_count: 6 }, { market_region: "TX", observation_count: 6 }]);
  assert.equal(out.slices.all.status, "ok");
  assert.equal(out.slices.all.observation_count, 12);
  const onLastDay = engineFor(Object.assign({}, RULE, { expires_at: "2026-12-05" })).aggregateDataset(twoRegions(), POOL);
  assert.equal(onLastDay.market.mode, "pooled_documented");
});

test("aggregateObservations preserves a dataset-level failure instead of returning an empty aggregate", () => {
  const mixed = batch(6, 6, null, { dataset_version: "1" }).concat(batch(6, 6, null, { dataset_version: "2" }));
  const viaPipeline = M.aggregateObservations(mixed, ctx());
  assert.equal(viaPipeline.result.status, "invalid_dataset");
  assert.equal(viaPipeline.result.errors.length, 1);
  assert.deepEqual(viaPipeline.result.slices, {});
  assert.equal(viaPipeline.result.market.mode, "none");
  // the two-step flow alone would have hidden the failure: validateDataset returns no valid records,
  // and aggregating that list is a normal empty aggregate
  const twoStep = M.aggregateDataset(M.validateDataset(mixed, ctx()).valid, ctx());
  assert.equal(twoStep.status, undefined);
  assert.equal(twoStep.slices.all.status, "insufficient_sample");
  assert.equal(M.aggregateObservations("not an array", ctx()).result.status, "invalid_dataset");
});

test("aggregateObservations aggregates the valid records and reports the rejected ones", () => {
  const rows = batch(7, 4);
  rows.push(obs({ seller_id: "bad", promotion_type: "coupon", advertised_pack_price: 5, normalized_price: 5 }));
  const out = M.aggregateObservations(rows, ctx());
  assert.equal(out.rejected.length, 1);
  assert.equal(out.result.slices.all.observation_count, 7);
  assert.deepEqual(out.result, M.aggregateDataset(M.validateDataset(rows, ctx()).valid, ctx()));
  assert.equal(M.aggregateObservations(twoRegions(), ctx()).result.status, "market_rule_required");
  assert.equal(engineFor(RULE).aggregateObservations(twoRegions(), POOL).result.market.mode, "pooled_documented");
});

test("market coverage output names regions and counts only, never sellers", () => {
  const out = M.aggregateDataset(batch(6, 3), ctx(), { publicOutput: true });
  assert.ok(!/seller-|Seller|Paint|sku/.test(JSON.stringify(out)));
});

test("the production module exports no registry hook and no registry hash helper", () => {
  assert.equal(M.withMarketRuleRegistry, undefined);
  assert.equal(M.marketRuleRegistryHash, undefined);
  assert.equal(M.resolveMarketRule, undefined);
  assert.deepEqual(Object.keys(M).sort(), ["GALLONS_PER_UNIT", "GATES", "PILOT_COHORT", "PINNED_MARKET_RULES_SHA256", "TIERS", "US_GALLON_L",
    "aggregateDataset", "aggregateObservations", "aggregateSlice", "mean", "median", "normalizeToGallon", "percentileType7", "validateDataset", "validateObservation"]);
  assert.ok(Object.isFrozen(M));
  assert.throws(() => { "use strict"; M.withMarketRuleRegistry = () => {}; }, TypeError);
  // a consumer who fabricates a registry and its hash through the public surface gets nothing usable
  const fake = { schema_version: "0.1.0", rules: { "us-multi-v1": RULE } };
  assert.equal(typeof M.marketRuleRegistryHash, "undefined");
  assert.equal(M.aggregateDataset(twoRegions(), ctx({ marketRule: "us-multi-v1", marketRules: fake })).status, "market_rule_required");
});

/**
 * Files (relative paths) outside the exact allowed set that mention the internal core or the registry hook.
 * There is no pattern exemption: a file named scripts/test_*.js or scripts/qa_*.py is scanned like any other
 * unless it is listed by exact path. Everything is scanned except documentation and binary assets.
 */
const NON_SOURCE = /\.(md|png|jpe?g|gif|webp|avif|ico|pdf|woff2?|ttf|otf|eot|zip|gz|tgz|mp3|mp4|webm|wav)$/i;
function scanForCoreUse(root, allowed) {
  const fs = require("fs"), path = require("path");
  const skipDirs = new Set(["node_modules", ".git"]);
  const offenders = [], scanned = [], symlinks = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name), rel = path.relative(root, full).split(path.sep).join("/");
      // A symbolic link (to a file or a directory) is never followed and never silently skipped: it is reported.
      if (entry.isSymbolicLink()) { symlinks.push(rel); continue; }
      if (entry.isDirectory()) { if (!skipDirs.has(entry.name)) walk(full); continue; }
      if (!entry.isFile() || NON_SOURCE.test(entry.name) || allowed.has(rel)) continue;
      scanned.push(rel);
      if (/market_range_core|withMarketRuleRegistry|marketRuleRegistryHash/.test(fs.readFileSync(full, "utf8"))) offenders.push(rel);
    }
  })(root);
  return { offenders, scanned, symlinks };
}
const CORE_ALLOWED = new Set(["scripts/market_range_core.js", "scripts/market_range_stats.js", "scripts/d_price_sample_outputs.js", "scripts/test_market_range_stats.js"]);

test("repository boundary scanner: only exact allowed paths are exempt; test_/qa_ names, odd extensions and dot folders are not", (t) => {
  const fs = require("fs"), os = require("os"), path = require("path");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dprice-boundary-"));
  const put = (rel, text) => { const f = path.join(tmp, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
  try {
    put("website/clean.js", "const x = require('./market_range_stats.js');\n");
    put("website/bad-core.js", "const c = require('../scripts/market_range_core.js');\n");
    put("website/bad-hook.html", "<script>M.withMarketRuleRegistry(d, h)</script>\n");
    put("website/evil.ts", "import c from './market_range_core';\n");
    put("website/y.jsx", "withMarketRuleRegistry();\n");
    put("website/z.vue", "<script>marketRuleRegistryHash(d)</script>\n");
    put("website/w.svelte", "<script>import '../scripts/market_range_core.js'</script>\n");
    put("website/notes.txt", "see market_range_core\n");
    put("website/deep/nested/bad.mjs", "import '../../../scripts/market_range_core.js';\n");
    put("scripts/bad-hash.js", "marketRuleRegistryHash(doc)\n");
    put("scripts/run.sh", "node -e \"require('./market_range_core.js')\"\n");
    put("scripts/test_evil.js", "require('./market_range_core.js')\n");      // looks like a test, is not allowed by exact path
    put("scripts/qa_evil.py", "# market_range_core\n");                       // looks like QA, is not allowed by exact path
    put("scripts/test_market_range_stats.js", "require('./market_range_core.js')\n"); // exact allowed path
    put("scripts/market_range_stats.js", "require('./market_range_core.js')\n");      // exact allowed path
    put(".github/workflows/bad.yml", "run: node -e \"require('./scripts/market_range_core.js')\"\n");
    put("docs/readme.md", "documentation may mention market_range_core and withMarketRuleRegistry\n"); // docs are not source
    put("website/logo.png", "withMarketRuleRegistry");                                                  // binary asset is skipped
    let linked = false;
    try {
      fs.symlinkSync(path.join(tmp, "website", "bad-core.js"), path.join(tmp, "website", "link-to-file.js"));
      fs.symlinkSync(path.join(tmp, "scripts"), path.join(tmp, "website", "link-to-dir"), "dir");
      linked = true;
    } catch (err) { t.diagnostic("symbolic links cannot be created here: " + err.code); }
    const res = scanForCoreUse(tmp, CORE_ALLOWED);
    if (linked) assert.deepEqual(res.symlinks.sort(), ["website/link-to-dir", "website/link-to-file.js"]);
    assert.deepEqual(res.offenders.sort(), [".github/workflows/bad.yml", "scripts/bad-hash.js", "scripts/qa_evil.py", "scripts/run.sh", "scripts/test_evil.js",
      "website/bad-core.js", "website/bad-hook.html", "website/deep/nested/bad.mjs", "website/evil.ts", "website/notes.txt", "website/w.svelte", "website/y.jsx", "website/z.vue"]);
    assert.equal(res.scanned.includes("website/clean.js"), true);
    assert.equal(res.scanned.includes("docs/readme.md"), false);
    assert.equal(res.scanned.includes("scripts/test_market_range_stats.js"), false);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("repository boundary: no production file imports the internal core or the registry hook", () => {
  const path = require("path");
  const res = scanForCoreUse(path.join(__dirname, ".."), CORE_ALLOWED);
  assert.ok(res.scanned.length > 0, "the scan must cover at least one non-test source file");
  assert.deepEqual(res.offenders, []);
  assert.deepEqual(res.symlinks, [], "symbolic links are not allowed outside node_modules and .git: they could hide a file from this scan");
});
