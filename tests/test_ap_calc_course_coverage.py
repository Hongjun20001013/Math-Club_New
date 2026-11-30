"""AP Calculus AB/BC course covers CED topics 1.1–10.15."""
from __future__ import annotations

import json
import os
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "scripts"
if str(SCRIPTS) not in sys.path:
    sys.path.insert(0, str(SCRIPTS))

from ap_calc_content_u1 import lessons as lessons_u1  # noqa: E402
from ap_calc_content_u2 import lessons as lessons_u2  # noqa: E402
from ap_calc_content_u3 import lessons as lessons_u3  # noqa: E402
from ap_calc_content_u4 import lessons as lessons_u4  # noqa: E402
from ap_calc_content_u5 import lessons as lessons_u5  # noqa: E402
from ap_calc_content_u6 import lessons as lessons_u6  # noqa: E402
from ap_calc_content_u7 import lessons as lessons_u7  # noqa: E402
from ap_calc_content_u8 import lessons as lessons_u8  # noqa: E402
from ap_calc_content_u9 import lessons as lessons_u9  # noqa: E402
from ap_calc_content_u10 import lessons as lessons_u10  # noqa: E402

MATERIALS = ROOT / "data" / "ap_calc_materials.json"
CATALOG = ROOT / "data" / "ap_calc_catalog.json"
PRACTICE = ROOT / "static" / "ap_calc" / "practice"
HAND_BUILT = {
    "1.1",
    "1.2",
    "1.3",
    "1.4",
    "1.5",
    "1.6",
    "1.7",
}
ALLOWED_TEMPLATES = {
    "intro",
    "bridge",
    "concept",
    "investigation",
    "worked-example",
    "practice",
    "summary",
}


def _expected_sections() -> list[str]:
    hand = [f"1.{n}" for n in range(1, 8)]
    rest = []
    for loader in (
        lessons_u1,
        lessons_u2,
        lessons_u3,
        lessons_u4,
        lessons_u5,
        lessons_u6,
        lessons_u7,
        lessons_u8,
        lessons_u9,
        lessons_u10,
    ):
        rest.extend(spec["section"] for spec in loader())
    return hand + rest


class CourseCoverageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.payload = json.loads(MATERIALS.read_text(encoding="utf-8"))
        cls.catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
        cls.by_section = {m["section"]: m for m in cls.payload["materials"]}

    def test_every_ced_section_is_built(self) -> None:
        expected = _expected_sections()
        self.assertEqual(len(expected), 111)
        self.assertEqual(list(self.by_section), expected)
        self.assertEqual(self.payload["total"], 111)
        self.assertEqual(self.payload["available"], 111)

    def test_catalog_matches_materials(self) -> None:
        chapters = []
        for unit in self.catalog["units"]:
            self.assertTrue(unit["live"])
            self.assertTrue(unit["chapters"])
            chapters.extend(unit["chapters"])
        self.assertEqual([ch["section"] for ch in chapters], _expected_sections())
        for chapter in chapters:
            material = self.by_section[chapter["section"]]
            self.assertTrue(chapter["live"])
            self.assertEqual(chapter["slug"], material["slug"])
            self.assertEqual(chapter["title"], material["title"])

    def test_new_lessons_teach(self) -> None:
        for section, material in self.by_section.items():
            if section in HAND_BUILT:
                continue
            slides = material["slides"]
            self.assertGreaterEqual(len(slides), 10, section)
            self.assertGreaterEqual(material["interactive_count"], 2, section)
            html = "\n".join(slide["html"] for slide in slides)
            self.assertIn("Exit Ticket", html, section)
            self.assertIn("ap-box--definition", html, section)
            self.assertNotIn(f"/ap/calc/practice/{section}/packet.pdf", html, section)
            templates = {slide.get("template") for slide in slides}
            self.assertTrue(templates <= ALLOWED_TEMPLATES, section)
            worked = [slide for slide in slides if str(slide.get("title") or "").startswith("Worked example")]
            self.assertGreaterEqual(len(worked), 3, section)

    def test_template_union_unchanged(self) -> None:
        templates = {
            slide.get("template")
            for material in self.payload["materials"]
            for slide in material["slides"]
        }
        self.assertEqual(templates, ALLOWED_TEMPLATES)

    def test_hand_built_packets_remain(self) -> None:
        for section in sorted(HAND_BUILT):
            material = self.by_section[section]
            html = "\n".join(slide["html"] for slide in material["slides"])
            self.assertIn(f"/ap/calc/practice/{section}/packet.pdf", html)
            self.assertTrue((PRACTICE / f"calc_{section}_packet.pdf").is_file())

    def test_signature_results(self) -> None:
        checks = {
            "1.8": "Squeeze",
            "2.5": "Power Rule",
            "3.1": "Chain Rule",
            "4.7": "L'Hospital",
            "5.2": "Extreme Value Theorem",
            "6.7": "Fundamental Theorem",
            "7.1": "infinitely many",
            "7.5": "Euler",
            "8.9": "disk",
            "9.1": "parametric",
            "9.9": r"2+\dfrac{\pi}{4}",
            "10.2": "1-r",
            "10.15": "arctan",
        }
        for section, needle in checks.items():
            html = "\n".join(slide["html"] for slide in self.by_section[section]["slides"])
            self.assertIn(needle, html, section)

    def test_neighbors_chain_the_course(self) -> None:
        materials = self.payload["materials"]
        self.assertIsNone(materials[0]["prev_lesson_slug"])
        self.assertIsNone(materials[-1]["next_lesson_slug"])
        self.assertEqual(materials[-1]["section"], "10.15")
        self.assertEqual(materials[0]["next_lesson_slug"], materials[1]["slug"])
        self.assertEqual(materials[7]["section"], "1.8")


class CoursePageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        os.environ.setdefault("DB_PATH", "/tmp/ap-calc-course-test.db")
        from app import app, get_db, init_db

        cls.app = app
        cls.app.config["TESTING"] = True
        with cls.app.app_context():
            init_db()
            row = get_db().execute(
                "SELECT id FROM users WHERE is_active=1 ORDER BY CASE role WHEN 'admin' THEN 0 ELSE 1 END LIMIT 1"
            ).fetchone()
        cls.client = cls.app.test_client()
        with cls.client.session_transaction() as sess:
            sess["user_id"] = int(row["id"])

    def test_hub_lists_units_not_every_lesson(self) -> None:
        html = self.client.get("/ap/calc").get_data(as_text=True)
        self.assertIn("Open a unit", html)
        self.assertIn("Infinite Sequences and Series", html)
        self.assertIn("111", html)
        self.assertNotIn("slides · packet", html)

    def test_unit_and_lesson_pages(self) -> None:
        unit = self.client.get("/ap/calc/course/unit/10")
        self.assertEqual(unit.status_code, 200)
        body = unit.get_data(as_text=True)
        self.assertIn("ap-10-2-geometric-series", body)
        self.assertIn("BC", body)
        self.assertNotIn("practice packet", body.lower())
        lesson = self.client.get("/ap/calc/materials/ap-1-8-squeeze-theorem")
        self.assertEqual(lesson.status_code, 200)
        self.assertIn("Squeeze", lesson.get_data(as_text=True))
        series = self.client.get("/ap/calc/materials/ap-10-15-power-series-representations")
        self.assertEqual(series.status_code, 200)

    def test_practice_hub_only_links_real_packets(self) -> None:
        html = self.client.get("/ap/calc/practice").get_data(as_text=True)
        self.assertIn("/ap/calc/practice/1.7/packet.pdf", html)
        self.assertNotIn("/ap/calc/practice/1.8/packet.pdf", html)
        self.assertNotIn("/ap/calc/practice/10.2/packet.pdf", html)
        missing = self.client.get("/ap/calc/practice/10.2/packet.pdf")
        self.assertEqual(missing.status_code, 404)
        present = self.client.get("/ap/calc/practice/1.1/packet.pdf")
        self.assertEqual(present.status_code, 200)
        present.close()


if __name__ == "__main__":
    unittest.main()
