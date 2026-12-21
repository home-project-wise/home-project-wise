import importlib.util
import pathlib
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parents[1] / "import_uk_building_materials.py"
SPEC = importlib.util.spec_from_file_location("uk_importer", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)

class ImportValidationTests(unittest.TestCase):
    def setUp(self):
        self.segments = [
            {"name": "All Work", "yearOverYearPercent": 7.2, "monthOverMonthPercent": -0.1},
            {"name": "New Housing", "yearOverYearPercent": 5.5, "monthOverMonthPercent": 0.2},
            {"name": "Other New Work", "yearOverYearPercent": 8.9, "monthOverMonthPercent": 0.2},
            {"name": "Repair and Maintenance", "yearOverYearPercent": 6.3, "monthOverMonthPercent": 0.4},
        ]
        self.materials = [
            {"name": f"Material {i}", "reportedPercentChange": float(i)}
            for i in range(6)
        ]

    def test_accepts_expected_observation_shape(self):
        MODULE.validate_observations(self.segments, self.materials)

    def test_rejects_missing_segment(self):
        with self.assertRaises(ValueError):
            MODULE.validate_observations(self.segments[:-1], self.materials)

    def test_rejects_implausible_percentage(self):
        bad = [dict(item) for item in self.segments]
        bad[0]["yearOverYearPercent"] = 1000
        with self.assertRaises(ValueError):
            MODULE.validate_observations(bad, self.materials)

    def test_rejects_too_few_materials(self):
        with self.assertRaises(ValueError):
            MODULE.validate_observations(self.segments, self.materials[:5])

    def test_rejects_duplicate_material(self):
        bad = self.materials + [dict(self.materials[0])]
        with self.assertRaises(ValueError):
            MODULE.validate_observations(self.segments, bad)

from io import BytesIO
from odf.opendocument import OpenDocumentSpreadsheet
from odf.table import Table, TableRow, TableCell
from odf.text import P

def make_cell(row, value):
    cell = TableCell()
    if isinstance(value, (int, float)):
        cell.setAttribute("valuetype", "float")
        cell.setAttribute("value", str(value))
    p = P(text=str(value))
    cell.addElement(p)
    row.addElement(cell)

def make_sheet(doc, name, rows):
    sheet = Table(name=name)
    for values in rows:
        row = TableRow()
        for value in values:
            make_cell(row, value)
        sheet.addElement(row)
    doc.spreadsheet.addElement(sheet)
    return sheet

class ParseOdsFixtureTests(unittest.TestCase):
    def test_parse_ods_matches_committed_snapshot(self):
        doc = OpenDocumentSpreadsheet()
        make_sheet(doc, "Table_1", [
            ["Material price changes", "October 2025 to October 2026 (% change)", "September 2026 to October 2026 (% change)"],
            ["All Work", 7.2, -0.1],
            ["New Housing", 5.5, 0.2],
            ["Other New Work", 8.9, 0.2],
            ["Repair and Maintenance", 6.3, 0.4],
        ])
        make_sheet(doc, "Table_2", [
            ["Construction materials", "Reported change"],
            ["Fabricated structural steel", 20.6],
            ["Concrete reinforcing bars (steel)", 18.5],
            ["Pipes and fittings (rigid)", 16.1],
            ["Ready-mixed concrete", -0.3],
            ["Cement", -0.4],
            ["Imported sawn or planed wood", -1.5],
        ])
        stream = BytesIO()
        doc.write(stream)
        parsed = MODULE.parse_ods(
            stream.getvalue(),
            "https://www.gov.uk/government/statistics/building-materials-and-components-statistics-november-2026",
            "2026-12-20T00:00:00Z",
        )
        snapshot_path = pathlib.Path(__file__).resolve().parents[2] / "website/data/uk-building-materials.json"
        snapshot = __import__("json").loads(snapshot_path.read_text(encoding="utf-8"))
        self.assertEqual(parsed["releasePeriod"], snapshot["releasePeriod"])
        self.assertEqual(parsed["periods"], snapshot["periods"])
        self.assertIn("12-month percentage changes as described in the official bulletin commentary", parsed["periods"]["materialTable"])
        self.assertEqual(parsed["constructionWorkSegments"], snapshot["constructionWorkSegments"])
        self.assertEqual(parsed["materialChanges"], snapshot["materialChanges"])

if __name__ == "__main__":
    unittest.main()
