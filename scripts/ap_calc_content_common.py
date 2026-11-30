"""Shared constructor for AP Calculus lesson specs."""
from __future__ import annotations


def lesson(
    section: str,
    slug: str,
    title: str,
    unit: int,
    unit_name: str,
    *,
    exam: str = "AB",
    lede: str,
    recall: str,
    now: str,
    ahead: str,
    demo: str,
    idea: str,
    idea_list: list[str],
    def_title: str,
    definition: str,
    frame: dict[str, str],
    table: list[list[str]],
    examples: list[dict],
    warning: str,
    guided: dict,
    mcqs: list[dict],
    exits: list[tuple[str, str]],
    practice: list[str] | None = None,
    exam_note: str = "",
    bridge_title: str = "",
) -> dict:
    if len(examples) < 2:
        raise ValueError(f"{section} needs at least two worked examples")
    if len(mcqs) < 2:
        raise ValueError(f"{section} needs at least two MCQs")
    if len(exits) < 3:
        raise ValueError(f"{section} needs at least three exit items")
    return {
        "section": section,
        "slug": slug,
        "title": title,
        "unit": unit,
        "unit_name": unit_name,
        "exam": exam,
        "lede": lede,
        "recall": recall,
        "now": now,
        "ahead": ahead,
        "demo": demo,
        "idea": idea,
        "idea_list": idea_list,
        "def_title": def_title,
        "definition": definition,
        "frame": frame,
        "table": table,
        "examples": examples,
        "warning": warning,
        "guided": guided,
        "mcqs": mcqs,
        "exits": exits,
        "practice": practice
        or [f"{ex['title']}: {ex['answer']}" for ex in examples],
        "exam_note": exam_note,
        "bridge_title": bridge_title or title,
    }


U1 = "Limits and Continuity"
U2 = "Differentiation: Definition and Basic Rules"
U3 = "Differentiation: Composite, Implicit, and Inverse Functions"
U4 = "Contextual Applications of Differentiation"
U5 = "Analytical Applications of Differentiation"
U6 = "Integration and Accumulation of Change"
U7 = "Differential Equations"
U8 = "Applications of Integration"
U9 = "Parametric Equations, Polar Coordinates, and Vector-Valued Functions"
U10 = "Infinite Sequences and Series"
