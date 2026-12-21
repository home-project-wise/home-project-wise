#!/usr/bin/env python3
"""Import the latest UK DBT building-material price-change signals (not retail prices)."""
from __future__ import annotations
import argparse
import json
import re
import sys
from datetime import datetime, timezone
import math
from pathlib import Path
from html.parser import HTMLParser
from io import BytesIO
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
from zipfile import BadZipFile
from odf.opendocument import load
from odf.table import Table, TableRow, TableCell
from odf.teletype import extractText

SEARCH_URL = "https://www.gov.uk/government/collections/building-materials-and-components-monthly-statistics-2012"
USER_AGENT = "HomeProjectWise-open-data-import/1.0 (public government statistics)"
MAX_BYTES = 2_000_000
PAGE_RE = re.compile(r"^/government/statistics/building-materials-and-components-statistics-(.+)/?$")
ODS_RE = re.compile(r"\.ods(?:\?|$)", re.I)

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hrefs = []
    def handle_starttag(self, tag, attrs):
        if tag == "a":
            href = dict(attrs).get("href")
            if href:
                self.hrefs.append(href)

def get(url: str) -> bytes:
    req = Request(url, headers={"User-Agent": USER_AGENT})
    with urlopen(req, timeout=30) as response:
        data = response.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise ValueError("response exceeded 2 MB safety limit")
    return data

MONTH_NUMBERS = {
    name.lower(): number for number, name in enumerate(
        ("January", "February", "March", "April", "May", "June",
         "July", "August", "September", "October", "November", "December"), 1
    )
}
RELEASE_MONTH_RE = re.compile(r"(january|february|march|april|may|june|july|august|september|october|november|december)-(20\d{2})", re.I)

def release_period(release_url: str) -> str:
    match = PAGE_RE.match(urlsplit(release_url).path)
    period = RELEASE_MONTH_RE.search(match.group(1)) if match else None
    if not period:
        raise ValueError("cannot determine release month/year from " + release_url)
    return period.group(1).title() + " " + period.group(2)

def latest_release_page() -> str:
    parser = Links()
    parser.feed(get(SEARCH_URL).decode("utf-8", "replace"))
    candidates = {}
    for href in parser.hrefs:
        match = PAGE_RE.match(urlsplit(href).path)
        period = RELEASE_MONTH_RE.search(match.group(1)) if match else None
        if not period:
            continue
        key = (int(period.group(2)), MONTH_NUMBERS[period.group(1).lower()])
        candidates[key] = urljoin("https://www.gov.uk", href)
    if not candidates:
        raise ValueError("No dated official statistics release found in GOV.UK collection")
    return candidates[max(candidates)]
def cell_value(cell):
    value = cell.getAttribute("value")
    if value is not None:
        try:
            return float(value)
        except (TypeError, ValueError):
            return str(value)
    text = extractText(cell).strip()
    return text or None

def sheet_rows(sheet):
    rows = []
    for row in sheet.getElementsByType(TableRow):
        values = []
        for cell in row.getElementsByType(TableCell):
            value = cell_value(cell)
            repeat = cell.getAttribute("numbercolumnsrepeated")
            count = min(int(repeat or 1), 100)
            values.extend([value] * count)
        while values and values[-1] is None:
            values.pop()
        rows.append(values)
    return rows

def parse_ods(payload: bytes, release_url: str, retrieved_at: str):
    if not payload.startswith(b"PK"):
        raise ValueError("official asset response is not an ODS/ZIP file")
    try:
        doc = load(BytesIO(payload))
    except (BadZipFile, Exception) as exc:
        raise ValueError(f"cannot parse official ODS: {exc}") from exc
    sheets = {s.getAttribute("name"): s for s in doc.spreadsheet.getElementsByType(Table)}
    if "Table_1" not in sheets or "Table_2" not in sheets:
        raise ValueError("expected Table_1 and Table_2 sheets are missing")
    t1 = sheet_rows(sheets["Table_1"])
    t2 = sheet_rows(sheets["Table_2"])
    # Table_1 has explicit year-on-year and month-on-month period labels.
    header1 = next((r for r in t1 if len(r) >= 3 and str(r[0]).lower().startswith("material price")), None)
    if header1 is None:
        raise ValueError("Table_1 period header not found")
    # The header itself carries the exact comparison-period labels.
    idx = t1.index(header1)
    period_row = header1
    if len(period_row) < 3:
        raise ValueError("Table_1 comparison-period columns missing")
    segments = []
    for row in t1[idx + 1:]:
        if not any(value is not None for value in row):
            break
        if len(row) >= 3 and isinstance(row[1], (int, float)) and isinstance(row[2], (int, float)):
            segments.append({"name": str(row[0]), "yearOverYearPercent": row[1], "monthOverMonthPercent": row[2]})
    header2 = next((r for r in t2 if r and str(r[0]).lower().startswith("construction materials")), None)
    if header2 is None:
        raise ValueError("Table_2 material header not found")
    material_changes = []
    idx2 = t2.index(header2)
    for row in t2[idx2 + 1:]:
        if not any(value is not None for value in row):
            break
        if len(row) >= 2 and row[0] and isinstance(row[1], (int, float)):
            material_changes.append({"name": str(row[0]), "reportedPercentChange": row[1]})
    validate_observations(segments, material_changes)
    return {
        "schemaVersion": 1,
        "market": "UK",
        "geography": "national",
        "datasetType": "official_material_price_change_signal",
        "notRetailPrice": True,
        "notLocalQuote": True,
        "releasePeriod": release_url.rsplit("-", 2)[-2].title() + " " + release_url.rsplit("-", 1)[-1],
        "dataChangedAt": retrieved_at,
        "releaseUrl": release_url,
        "assetUrl": "",
        "licence": "Open Government Licence v3.0",
        "attribution": "Contains public sector information licensed under the Open Government Licence v3.0.",
        "periods": {
            "yearOverYear": str(period_row[1]),
            "monthOverMonth": str(period_row[2]),
            "materialTable": f"Percentage change as reported in the {release_period(release_url)} bulletin; 12-month percentage changes as described in the official bulletin commentary; the ODS table header does not repeat the comparison window."
        },
        "constructionWorkSegments": segments,
        "materialChanges": material_changes,
        "disclosure": "National percentage-change indicators only. These are not currency prices, local retail quotes, or city-level ranges."
    }

def validate_observations(segments, material_changes):
    expected = {"All Work", "New Housing", "Other New Work", "Repair and Maintenance"}
    names = {item.get("name") for item in segments}
    if names != expected or len(segments) != 4:
        raise ValueError("unexpected construction-work segments")
    if len(material_changes) < 6 or len(material_changes) > 100:
        raise ValueError("material observation count outside expected bounds")
    for item in segments:
        for key in ("yearOverYearPercent", "monthOverMonthPercent"):
            value = item.get(key)
            if not isinstance(value, (int, float)) or not math.isfinite(value) or abs(value) > 100:
                raise ValueError("invalid construction-work percentage")
    names = set()
    for item in material_changes:
        name, value = item.get("name"), item.get("reportedPercentChange")
        if not name or name in names or not isinstance(value, (int, float)) or not math.isfinite(value) or abs(value) > 100:
            raise ValueError("invalid or duplicate material percentage")
        names.add(name)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--output", default="website/data/uk-building-materials.json")
    ap.add_argument("--check-only", action="store_true")
    args = ap.parse_args()
    release = latest_release_page()
    page = get(release).decode("utf-8", "replace")
    parser = Links()
    parser.feed(page)
    ods_links = [urljoin(release, href) for href in parser.hrefs if ODS_RE.search(href)]
    if not ods_links:
        raise ValueError("No ODS asset link found on latest official release page")
    asset_url = ods_links[0]
    if urlsplit(asset_url).hostname != "assets.publishing.service.gov.uk":
        raise ValueError("unexpected ODS asset host")
    payload = get(asset_url)
    retrieved = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    result = parse_ods(payload, release, retrieved)
    result["assetUrl"] = asset_url
    encoded = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if args.check_only:
        print(json.dumps({"release": release, "segments": len(result["constructionWorkSegments"]), "materials": len(result["materialChanges"]), "periods": result["periods"]}, ensure_ascii=False))
        return
    target = Path(args.output)
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists():
        previous = json.loads(target.read_text(encoding="utf-8"))
        old_data, new_data = dict(previous), dict(result)
        old_data.pop("dataChangedAt", None)
        new_data.pop("dataChangedAt", None)
        if old_data == new_data:
            print("No data/schema change; preserving existing dataChangedAt")
            return
    target.write_text(encoded, encoding="utf-8")
    print(f"Wrote {target}: {len(result['constructionWorkSegments'])} segments, {len(result['materialChanges'])} material signals")

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        raise
