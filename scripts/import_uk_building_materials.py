#!/usr/bin/env python3
"""Import the latest UK DBT building-material price-change signals (not retail prices)."""
from __future__ import annotations
import argparse
import json
import re
import sys
from datetime import datetime, timezone
from html.parser import HTMLParser
from io import BytesIO
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
from zipfile import BadZipFile
from odf.opendocument import load
from odf.table import Table, TableRow, TableCell
from odf.teletype import extractText

SEARCH_URL = "https://www.gov.uk/search/all?keywords=building%20materials%20and%20components%20statistics&order=updated-newest"
USER_AGENT = "HomeProjectWise-open-data-import/1.0 (public government statistics)"
MAX_BYTES = 2_000_000
PAGE_RE = re.compile(r"^/government/statistics/building-materials-and-components-statistics-[^/]+/?$")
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

def latest_release_page() -> str:
    parser = Links()
    parser.feed(get(SEARCH_URL).decode("utf-8", "replace"))
    candidates = []
    for href in parser.hrefs:
        path = urlsplit(href).path
        if PAGE_RE.match(path):
            url = urljoin("https://www.gov.uk", href)
            if url not in candidates:
                candidates.append(url)
    if not candidates:
        raise ValueError("No matching official statistics release found in GOV.UK search; matching hrefs=" + repr([h for h in parser.hrefs if "building-material" in h.lower()][:20]))
    # Search is ordered newest first; preserve its ordering rather than guessing from slugs.
    return candidates[0]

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
        if any(v is not None for v in values):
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
        if len(row) >= 3 and isinstance(row[1], (int, float)) and isinstance(row[2], (int, float)):
            segments.append({"name": str(row[0]), "yearOverYearPercent": row[1], "monthOverMonthPercent": row[2]})
    header2 = next((r for r in t2 if r and str(r[0]).lower().startswith("construction materials")), None)
    if header2 is None:
        raise ValueError("Table_2 material header not found")
    material_changes = []
    idx2 = t2.index(header2)
    for row in t2[idx2 + 1:]:
        if len(row) >= 2 and row[0] and isinstance(row[1], (int, float)):
            material_changes.append({"name": str(row[0]), "reportedPercentChange": row[1], "periodLabel": str(header2[1])})
    if not segments or not material_changes:
        raise ValueError("no numeric price-change observations found")
    return {
        "schemaVersion": 1,
        "market": "UK",
        "geography": "national",
        "datasetType": "official_material_price_change_signal",
        "notRetailPrice": True,
        "notLocalQuote": True,
        "retrievedAt": retrieved_at,
        "releaseUrl": release_url,
        "licence": "Open Government Licence v3.0",
        "attribution": "Contains public sector information licensed under the Open Government Licence v3.0.",
        "periods": {
            "yearOverYear": str(period_row[1]),
            "monthOverMonth": str(period_row[2])
        },
        "constructionWorkSegments": segments,
        "materialChanges": material_changes,
        "disclosure": "National percentage-change indicators only. These are not currency prices, local retail quotes, or city-level ranges."
    }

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
    payload = get(ods_links[0])
    retrieved = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    result = parse_ods(payload, release, retrieved)
    encoded = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if args.check_only:
        print(json.dumps({"release": release, "segments": len(result["constructionWorkSegments"]), "materials": len(result["materialChanges"]), "periods": result["periods"]}, ensure_ascii=False))
        return
    from pathlib import Path
    target = Path(args.output)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(encoded, encoding="utf-8")
    print(f"Wrote {target}: {len(result['constructionWorkSegments'])} segments, {len(result['materialChanges'])} material signals")

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        raise
