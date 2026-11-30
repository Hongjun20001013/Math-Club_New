#!/usr/bin/env python3
"""Build AP Calculus AB/BC course materials and the unit catalog."""
from __future__ import annotations

import json
import os
import sys
from datetime import datetime, timezone

APP_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(APP_DIR, "scripts"))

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
from ap_calc_graphs import build_all_graphs  # noqa: E402
from ap_calc_lesson_11 import build as build_lesson_11  # noqa: E402
from ap_calc_lesson_12 import build as build_lesson_12  # noqa: E402
from ap_calc_lesson_13 import build as build_lesson_13  # noqa: E402
from ap_calc_lesson_14 import build as build_lesson_14  # noqa: E402
from ap_calc_lesson_15 import build as build_lesson_15  # noqa: E402
from ap_calc_lesson_16 import build as build_lesson_16  # noqa: E402
from ap_calc_lesson_17 import build as build_lesson_17  # noqa: E402
from ap_calc_lesson_factory import build_from_spec  # noqa: E402

OUTPUT = os.path.join(APP_DIR, "data", "ap_calc_materials.json")
CATALOG_OUTPUT = os.path.join(APP_DIR, "data", "ap_calc_catalog.json")
PRACTICE_DIR = os.path.join(APP_DIR, "static", "ap_calc", "practice")


def _build_knowledge_map(slides: list[dict]) -> list[dict]:
    """Build knowledge-map sections compatible with course_materials.js."""
    sections: list[dict] = []
    current: dict | None = None
    skip_kinds = {"intro"}

    for slide in slides:
        kind = slide.get("kind", "lesson")
        if kind in skip_kinds:
            continue
        phase = (slide.get("path_phase") or "").strip() or "Lesson flow"
        if current is None or current["title"] != phase:
            if current:
                sections.append(current)
            current = {
                "title": phase,
                "start_index": slide["index"],
                "items": [],
            }
        current["items"].append(
            {
                "index": slide["index"],
                "kind": kind,
                "title": (slide.get("title") or "")[:96],
                "interactive": kind == "question",
                "has_mcq": "data-cm-mcq" in (slide.get("html") or ""),
            }
        )
    if current:
        sections.append(current)
    return sections


def _finalize_materials(materials: list[dict]) -> list[dict]:
    for i, material in enumerate(materials):
        slides = material.get("slides") or []
        material["interactive_count"] = sum(1 for s in slides if s.get("kind") == "question")
        material["checkpoint_count"] = sum(
            1 for s in slides if s.get("kind") == "question" or "Exit Ticket" in s.get("title", "")
        )
        material["tex_available"] = True
        material["pdf_available"] = False
        material["phase"] = 1
        material["prev_lesson_slug"] = materials[i - 1]["slug"] if i > 0 else None
        material["next_lesson_slug"] = materials[i + 1]["slug"] if i + 1 < len(materials) else None
        material["knowledge_map"] = _build_knowledge_map(slides)
    return materials


def rest_specs() -> list[dict]:
    specs: list[dict] = []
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
        specs.extend(loader())
    return specs


def build() -> dict:
    graphs = build_all_graphs()
    materials = [
        build_lesson_11(graphs),
        build_lesson_12(graphs),
        build_lesson_13(graphs),
        build_lesson_14(graphs),
        build_lesson_15(graphs),
        build_lesson_16(graphs),
        build_lesson_17(graphs),
    ]
    for spec in rest_specs():
        materials.append(build_from_spec(spec, graphs))
    sections = [str(m.get("section") or "") for m in materials]
    if len(sections) != len(set(sections)):
        raise SystemExit(f"Duplicate AP Calculus sections: {sections}")
    materials = _finalize_materials(materials)
    return {
        "generated_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "track": "ap_calc",
        "total": len(materials),
        "available": len(materials),
        "materials": materials,
    }


def _has_packet(section: str) -> bool:
    return os.path.isfile(os.path.join(PRACTICE_DIR, f"calc_{section}_packet.pdf"))


def catalog_from_materials(materials: list[dict]) -> dict:
    with open(CATALOG_OUTPUT, "r", encoding="utf-8") as f:
        catalog = json.load(f)
    by_unit: dict[int, list[dict]] = {}
    for material in materials:
        by_unit.setdefault(int(material["unit"]), []).append(material)
    for unit in catalog.get("units") or []:
        rows = by_unit.get(int(unit["unit"]), [])
        chapters = []
        for material in rows:
            section = str(material["section"])
            chapter = {
                "section": section,
                "title": material["title"],
                "slug": material["slug"],
                "live": True,
            }
            if material.get("exam") == "BC":
                chapter["exam"] = "BC"
            if _has_packet(section):
                chapter["has_packet"] = True
            chapters.append(chapter)
        unit["chapters"] = chapters
        unit["live"] = bool(chapters)
    return catalog


def main() -> None:
    payload = build()
    with open(OUTPUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    catalog = catalog_from_materials(payload["materials"])
    with open(CATALOG_OUTPUT, "w", encoding="utf-8") as f:
        json.dump(catalog, f, ensure_ascii=False, indent=2)
        f.write("\n")
    counts = [m["slide_count"] for m in payload["materials"]]
    print(f"Wrote {OUTPUT} ({payload['total']} lessons, slides {min(counts)}–{max(counts)})")
    print(f"Wrote {CATALOG_OUTPUT}")


if __name__ == "__main__":
    main()
