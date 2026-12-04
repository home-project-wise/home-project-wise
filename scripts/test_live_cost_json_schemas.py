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
print("Live Cost Draft 2020-12 JSON Schema tests passed: four schemas, local refs, format checks, empty/populated registers, source entry, fact record, snapshot and negative mutations.")
