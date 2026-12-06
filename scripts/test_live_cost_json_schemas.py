#!/usr/bin/env python3
"""Execute Live Cost Draft 2020-12 schemas against real and synthetic fixtures."""
import copy
import hashlib
import json
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker, RefResolver

ROOT = Path(__file__).resolve().parents[1]
SCHEMA_FILES = {
    "source_entry": "schemas/live-cost-source-entry.schema.json",
    "source_register": "schemas/live-cost-source-register.schema.json",
    "fact_record": "schemas/live-cost-fact-record.schema.json",
    "snapshot": "schemas/live-cost-fact-snapshot.schema.json",
    "d_price_observation": "schemas/d-price-observation.schema.json",
    "d_price_market_range_fact": "schemas/d-price-market-range-fact.schema.json",
}

def load(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))

schemas = {key: load(path) for key, path in SCHEMA_FILES.items()}
for key, schema in schemas.items():
    Draft202012Validator.check_schema(schema)
    assert schema["$schema"] == "https://json-schema.org/draft/2020-12/schema", key
store = {schema["$id"]: schema for schema in schemas.values()}

def assert_valid(key, instance, label):
    schema = schemas[key]
    resolver = RefResolver.from_schema(schema, store=store)
    validator = Draft202012Validator(schema, resolver=resolver, format_checker=FormatChecker())
    errors = sorted(validator.iter_errors(instance), key=lambda error: list(map(str, error.path)))
    assert not errors, label + ": " + "; ".join(
        f"{list(error.path)} {error.message}" for error in errors
    )

def assert_invalid(key, instance, label):
    try:
        assert_valid(key, instance, label)
    except AssertionError:
        return
    raise AssertionError(label + " unexpectedly passed its JSON Schema")

source = load("scripts/fixtures/live-cost-source-entry.fixture.json")
template = load("data/live_cost_source_register.template.json")
snapshot = load("scripts/fixtures/live-cost-snapshot.fixture.json")
assert_valid("source_entry", source, "synthetic source entry")
assert_valid("source_register", template, "empty authoring template")
populated = copy.deepcopy(template)
populated["template_status"] = "POPULATED_REGISTER"
populated["sources"] = [source]
payload = {key: value for key, value in populated.items() if key != "content_sha256"}
canonical = json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
populated["content_sha256"] = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
assert_valid("source_register", populated, "synthetic populated register")
fact = copy.deepcopy(snapshot["records"][0])
assert_valid("fact_record", fact, "synthetic fact record")
snapshot["source_register_sha256"] = populated["content_sha256"]
assert_valid("snapshot", snapshot, "synthetic snapshot")
bad = copy.deepcopy(source); bad.pop("acquisition")
assert_invalid("source_entry", bad, "acquisition is required")
bad = copy.deepcopy(source); bad["acquisition"] = "crawler_without_permission"
assert_invalid("source_entry", bad, "unknown acquisition is rejected")
bad = copy.deepcopy(source); bad["acquisition"] = "automated"; bad["permissions"]["fetch_permission"] = "denied"
assert_invalid("source_entry", bad, "automated acquisition without fetch permission is rejected")
bad = copy.deepcopy(source); bad["review"]["review_expires_at"] = None
assert_invalid("source_entry", bad, "approved review requires an expiry date")
bad = copy.deepcopy(source); bad["review"]["review_expires_at"] = "not-a-date"
assert_invalid("source_entry", bad, "review expiry must be a date")
bad = copy.deepcopy(fact); bad["value"]["currency"] = "USS"
assert_invalid("fact_record", bad, "unsupported currency is rejected")

# D-PRICE observation: a synthetic fixture only; no real prices or sources are represented.
observation = {
    "observation_id": "synthetic-observation-001", "dataset_id": "synthetic-pilot", "dataset_version": "1",
    "source_id": "synthetic-source", "permission_review_id": "synthetic-review",
    "aggregate_display_authorized": False, "acquisition_method": "manual", "source_reference": "fixture:observation-001",
    "captured_at": "2026-12-04T10:00:00Z", "effective_at": None,
    "seller_id": "synthetic-seller-1", "seller_name": "Synthetic Seller",
    "marketplace_name": None, "marketplace_seller_id": None, "market_country": "US", "market_region": "TX",
    "product_id": "synthetic-product-1", "seller_sku": "synthetic-sku-1", "manufacturer": "Synthetic Maker",
    "product_name": "Synthetic Interior Paint",
    "product_family": "interior_wall_paint", "chemistry": "waterborne_latex",
    "substrate": "interior_drywall_plaster", "finish": "eggshell", "colour_base": "standard_white",
    "pack_volume_value": 1, "pack_volume_unit": "gal_us", "advertised_pack_price": 40,
    "currency": "USD", "tax_basis": "tax_exclusive", "promotion_type": "none",
    "membership_required": False, "bundle_flag": False, "clearance_flag": False, "availability_status": "in_stock",
    "normalized_price": 40, "normalized_unit": "USD_per_us_liquid_gallon",
    "normalization_method": "exact_unit_conversion_v1", "conversion_constant_version": "us_gal_3.785411784_v1",
    "tier": "standard", "tier_rule_version": "tier-rules-v1", "tier_evidence": {"scrub": "synthetic named test class"},
    "evidence_captured_hash": "a" * 64, "exclusion_status": "included",
    "reviewer_id": "synthetic-reviewer", "reviewed_at": "2026-12-04T11:00:00Z"
}
assert_valid("d_price_observation", observation, "synthetic D-PRICE observation")

# The fact schema mirrors aggregateDataset's four-slice return contract.
ok_slice = {
    "status": "ok", "observation_count": 6, "distinct_sellers": 3, "max_seller_share": 0.5,
    "low": 30, "high": 50, "trimmed": False, "untrimmed_min": 30, "untrimmed_max": 50,
    "median": 40, "mean": 40, "currency": "USD", "unit": "USD_per_us_liquid_gallon",
    "tax_basis": "tax_exclusive", "observed_from": "2026-12-01T10:00:00Z",
    "observed_to": "2026-12-04T10:00:00Z"
}
insufficient_slice = {
    "status": "insufficient_sample", "reasons": ["fewer than 6 valid observations"],
    "observation_count": 2, "distinct_sellers": 2, "max_seller_share": 0.5
}
not_authorized_slice = {"status": "display_not_authorized", "observation_count": 0}
market_range_fact = {
    "cohort_id": "us-interior-latex-eggshell-white-v1", "as_of": "2026-12-05T12:00:00Z",
    "dataset_id": "synthetic-pilot", "dataset_version": "1",
    "market": {"mode": "single_region", "rule_id": None, "national_average_claimed": False,
               "regions_covered": [{"market_region": "TX", "observation_count": 12}],
               "coverage_statement": "Single region (TX); not a national average."},
    "slices": {
        "all": copy.deepcopy(ok_slice), "economy": copy.deepcopy(insufficient_slice),
        "standard": copy.deepcopy(ok_slice), "premium": copy.deepcopy(not_authorized_slice)
    }
}
assert_valid("d_price_market_range_fact", market_range_fact, "synthetic D-PRICE market-range fact")

bad = copy.deepcopy(observation); bad.pop("reviewed_at")
assert_invalid("d_price_observation", bad, "observation review timestamp is required")
bad = copy.deepcopy(observation); bad["unreviewed_field"] = "unsafe"
assert_invalid("d_price_observation", bad, "observation rejects unknown fields")
bad = copy.deepcopy(observation); bad["market_country"] = "CA"
assert_invalid("d_price_observation", bad, "pilot observation cannot cross markets")
bad = copy.deepcopy(observation); bad["marketplace_name"] = "Synthetic Mall"
assert_invalid("d_price_observation", bad, "marketplace name requires marketplace seller identity")
bad = copy.deepcopy(observation); bad["tier_evidence"] = None
assert_invalid("d_price_observation", bad, "classified tier requires structured evidence")
bad = copy.deepcopy(observation); bad["normalized_unit"] = "USD_per_litre"
assert_invalid("d_price_observation", bad, "observation normalized unit is pinned")
bad = copy.deepcopy(observation); bad["evidence_captured_hash"] = "A" * 64
assert_invalid("d_price_observation", bad, "observation evidence hash must be canonical lowercase SHA-256")

bad = copy.deepcopy(market_range_fact); bad["slices"]["all"]["max_seller_share"] = 0.5001
assert_invalid("d_price_market_range_fact", bad, "publishable slice cannot exceed 50 percent seller concentration")
bad = copy.deepcopy(market_range_fact); bad["slices"]["all"]["distinct_sellers"] = 2
assert_invalid("d_price_market_range_fact", bad, "publishable slice requires three sellers")
bad = copy.deepcopy(market_range_fact); bad["slices"]["all"]["unit"] = "USD_per_litre"
assert_invalid("d_price_market_range_fact", bad, "market-range unit is pinned")
bad = copy.deepcopy(market_range_fact); del bad["slices"]["premium"]
assert_invalid("d_price_market_range_fact", bad, "all four deterministic slices are required")
bad = copy.deepcopy(market_range_fact); bad["slices"]["economy"]["reasons"] = []
assert_invalid("d_price_market_range_fact", bad, "insufficient sample must explain its gate")
bad = copy.deepcopy(market_range_fact); bad["slices"]["all"]["unreviewed_field"] = True
assert_invalid("d_price_market_range_fact", bad, "market-range fact rejects unknown slice fields")

# ---- market coverage, provenance and fail-closed results ----
bad = copy.deepcopy(market_range_fact); bad["market"]["national_average_claimed"] = True
assert_invalid("d_price_market_range_fact", bad, "a national average is never claimed")
bad = copy.deepcopy(market_range_fact); del bad["market"]
assert_invalid("d_price_market_range_fact", bad, "market coverage is required")
bad = copy.deepcopy(market_range_fact); del bad["dataset_id"]
assert_invalid("d_price_market_range_fact", bad, "dataset provenance is required")
bad = copy.deepcopy(market_range_fact); bad["market"]["regions_covered"].append({"market_region": "CA", "observation_count": 6})
assert_invalid("d_price_market_range_fact", bad, "single_region covers exactly one region")
bad = copy.deepcopy(market_range_fact); bad["market"]["mode"] = "pooled_documented"
assert_invalid("d_price_market_range_fact", bad, "pooling needs a documented rule id and at least two regions")
bad = copy.deepcopy(market_range_fact); bad["market"]["mode"] = "unpooled"; bad["market"]["regions_covered"].append({"market_region": "CA", "observation_count": 6})
assert_invalid("d_price_market_range_fact", bad, "an unpooled result cannot carry slices")
pooled = copy.deepcopy(market_range_fact)
pooled["market"] = {"mode": "pooled_documented", "rule_id": "synthetic-two-region-v1", "national_average_claimed": False,
                    "regions_covered": [{"market_region": "CA", "observation_count": 6}, {"market_region": "TX", "observation_count": 12}],
                    "coverage_statement": "Pooled across 2 regions under documented market rule synthetic-two-region-v1; not a national average."}
assert_valid("d_price_market_range_fact", pooled, "pooled result under a documented rule")
failed_market_rule = {
    "cohort_id": "us-interior-latex-eggshell-white-v1", "as_of": "2026-12-05T12:00:00Z",
    "dataset_id": "synthetic-pilot", "dataset_version": "1",
    "market": {"mode": "unpooled", "rule_id": None, "national_average_claimed": False,
               "regions_covered": [{"market_region": "CA", "observation_count": 6}, {"market_region": "TX", "observation_count": 12}],
               "coverage_statement": "Observations span 2 regions and no documented market rule covers them."},
    "status": "market_rule_required", "errors": ["synthetic: regions are not pooled without a documented rule"], "slices": {}}
assert_valid("d_price_market_range_fact", failed_market_rule, "market_rule_required fail-closed result")
bad = copy.deepcopy(failed_market_rule); bad["slices"] = copy.deepcopy(market_range_fact["slices"])
assert_invalid("d_price_market_range_fact", bad, "a fail-closed result carries no slices")
bad = copy.deepcopy(failed_market_rule); bad["errors"] = []
assert_invalid("d_price_market_range_fact", bad, "a fail-closed result explains itself")
bad = copy.deepcopy(failed_market_rule); bad["market"]["mode"] = "single_region"
assert_invalid("d_price_market_range_fact", bad, "market_rule_required implies an unpooled market")
failed_dataset = {
    "cohort_id": "us-interior-latex-eggshell-white-v1", "as_of": "2026-12-05T12:00:00Z", "dataset_id": None, "dataset_version": None,
    "market": {"mode": "none", "rule_id": None, "national_average_claimed": False, "regions_covered": [], "coverage_statement": "No valid observations."},
    "status": "invalid_dataset", "errors": ["synthetic: one aggregation may use one immutable dataset version only"], "slices": {}}
assert_valid("d_price_market_range_fact", failed_dataset, "invalid_dataset fail-closed result")
bad = copy.deepcopy(failed_dataset); bad["status"] = "ok"
assert_invalid("d_price_market_range_fact", bad, "only the two fail-closed statuses are allowed")

# ---- contract check against the REAL validator and aggregator (synthetic data) ----
import subprocess
real = json.loads(subprocess.run(["node", str(ROOT / "scripts" / "d_price_sample_outputs.js")], check=True, capture_output=True, text=True).stdout)
for i, observation_sample in enumerate(real["observations"]):
    assert_valid("d_price_observation", observation_sample, "real validator-shaped observation %d" % i)
seen = set()
for name, aggregate in real["aggregates"].items():
    assert_valid("d_price_market_range_fact", aggregate, "real aggregateDataset output: " + name)
    seen.add(aggregate.get("status", aggregate["market"]["mode"]))
    for slice_ in aggregate["slices"].values():
        seen.add("slice:" + slice_["status"])
assert {"invalid_dataset", "market_rule_required", "pooled_documented", "single_region", "none",
        "slice:ok", "slice:insufficient_sample", "slice:display_not_authorized"} <= seen, seen


print("Live Cost Draft 2020-12 JSON Schema tests passed: six schemas, local refs, format checks, empty/populated registers, source entry, fact record, snapshot, D-PRICE observation, market-range fact and negative mutations.")
