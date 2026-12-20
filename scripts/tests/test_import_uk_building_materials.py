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

if __name__ == "__main__":
    unittest.main()
