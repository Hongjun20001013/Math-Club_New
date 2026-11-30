"""Turn a structured AP Calculus topic spec into the same slide deck shape as Units 1.1–1.7."""
from __future__ import annotations

import os

from ap_calc_slide_helpers import (
    SlideBuilder,
    big_idea,
    bridge_slide,
    concept_frame,
    data_table,
    definition,
    exit_ticket,
    guided_example,
    intro,
    key_point,
    math_block,
    mcq_reveal,
    phase_divider,
    practice_packet,
    solution_steps,
    warning,
    worked_example,
)

APP_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRACTICE_DIR = os.path.join(APP_DIR, "static", "ap_calc", "practice")


def _p(text: str) -> str:
    raw = (text or "").strip()
    if not raw:
        return ""
    if raw.startswith("<"):
        return raw
    return f"<p>{raw}</p>"


def _has_packet(section: str) -> bool:
    path = os.path.join(PRACTICE_DIR, f"calc_{section}_packet.pdf")
    return os.path.isfile(path)


def _example(ex: dict) -> str:
    limit = (ex.get("limit") or "").strip()
    return worked_example(
        ex.get("title") or ex.get("strategy") or "Worked example",
        ex.get("setup") or "",
        ex.get("method") or "",
        solution_steps(list(ex.get("steps") or [])),
        ex.get("answer") or "",
        ex.get("check") or "",
        limit_latex=limit,
        strategy_focus=ex.get("strategy") or "",
        collapsible_model=True,
    )


def _mcq(item: dict) -> str:
    stem = _p(item.get("stem") or "")
    limit = (item.get("limit") or "").strip()
    if limit:
        stem = math_block(f"\\[\\displaystyle {limit}\\]") + stem
    choices = list(item.get("choices") or [])
    if len(choices) != 4:
        raise ValueError(f"MCQ needs 4 choices, got {len(choices)}: {item.get('stem')}")
    letter = str(item.get("correct") or "").strip().upper()
    if letter not in {"A", "B", "C", "D"}:
        raise ValueError(f"MCQ correct letter must be A–D: {item.get('stem')}")
    return mcq_reveal(
        stem,
        choices,
        letter,
        item.get("hint") or "Name the procedure before you compute.",
        _p(item.get("solution") or ""),
    )


def _with_classroom_example(spec: dict) -> dict:
    """Attach one extra worked example and checkpoint when one is on file."""
    from ap_calc_more_examples import more_for

    extra = more_for(spec.get("section") or "")
    if not extra:
        return spec
    spec = dict(spec)
    spec["examples"] = [*(spec.get("examples") or []), extra["example"]]
    spec["mcqs"] = [*(spec.get("mcqs") or []), extra["mcq"]]
    spec["practice"] = [
        f"{ex.get('title')}: {ex.get('answer')}" for ex in spec["examples"] if ex.get("answer")
    ]
    return spec


def build_from_spec(spec: dict, graphs: dict | None = None) -> dict:
    """Build one lesson. ``graphs`` is accepted so the builder matches lessons 1.1–1.7."""
    _ = graphs
    spec = _with_classroom_example(spec)
    section = spec["section"]
    unit = int(spec["unit"])
    unit_name = spec["unit_name"]
    title = spec["title"]
    s = SlideBuilder(section)
    exam = spec.get("exam") or "AB"
    exam_note = "BC only" if exam == "BC" else "AB and BC"

    s.add(
        f"{section} · {title}",
        intro(
            str(unit),
            section,
            title,
            [
                (3, "Idea"),
                (6, "Model"),
                (9, "Practice"),
                (12, "Check"),
            ],
            lede=spec.get("lede") or f"{exam_note} · worked models, AP checks, and an exit ticket",
        ),
        kind="intro",
        group="divider",
    )

    s.add(
        f"Bridge · into {section}",
        bridge_slide(
            section,
            spec.get("bridge_title") or title,
            _p(spec["recall"]),
            _p(spec["now"]),
            spec.get("ahead") or "",
            spec.get("rep") or "notation",
            protocol_mode=spec.get("protocol") or "notation",
            demo_html=math_block(f"\\[\\displaystyle {spec['demo']}\\]") if spec.get("demo") else "",
            eyebrow=f"Unit {unit} · {unit_name}",
            include_rail=(unit == 1),
        ),
        path_phase="Launch",
    )

    idea_html = _p(spec["idea"])
    if spec.get("idea_list"):
        items = "".join(f"<li>{item}</li>" for item in spec["idea_list"])
        idea_html += f"<ol class='ap-procedure-list'>{items}</ol>"
    s.add(
        "Big idea",
        phase_divider("Launch", "What this topic is for")
        + big_idea(idea_html)
        + definition(spec.get("def_title") or title, _p(spec["definition"])),
        path_phase="Launch",
    )

    frame = spec["frame"]
    s.add(
        "How to recognize it",
        concept_frame(frame["what"], frame["why"], frame["recognize"], frame["mistake"], frame["check"])
        + key_point(exam_note, _p(spec.get("exam_note") or f"This topic is on the AP Calculus {exam_note} exam.")),
        path_phase="Launch",
    )

    headers = spec.get("table_headers") or ["Move", "When you see it", "First step"]
    rows = spec.get("table") or []
    if rows:
        s.add(
            "Procedure",
            phase_divider("Procedure", "Decide before you compute")
            + data_table(headers, rows),
            path_phase="Procedure",
        )

    for i, ex in enumerate(spec["examples"], 1):
        s.add(
            ex.get("slide_title") or f"Worked example {i}",
            _example(ex),
            path_phase="Worked Example",
        )

    s.add(
        "Common mistake",
        warning(_p(spec["warning"])),
        path_phase="Worked Example",
    )

    guided = spec["guided"]
    s.add(
        "Guided example",
        guided_example(
            _p(guided.get("prompt") or "")
            + (math_block(f"\\[\\displaystyle {guided['limit']}\\]") if guided.get("limit") else ""),
            list(guided.get("hints") or []),
            _p(guided.get("solution") or ""),
        ),
        path_phase="Guided Example",
    )

    for i, item in enumerate(spec["mcqs"], 1):
        s.add(
            item.get("title") or f"Checkpoint MCQ {i}",
            _mcq(item),
            kind="question",
            group="practice",
            path_phase="AP Practice",
        )

    exits = [(q if str(q).startswith("<") else f"<p>{q}</p>", a if str(a).startswith("<") else f"<p>{a}</p>") for q, a in spec["exits"]]
    s.add(
        f"Exit ticket · {section}",
        exit_ticket(exits),
        group="practice",
        path_phase="Exit Ticket",
    )

    practice_items = spec.get("practice") or [ex.get("answer") or ex.get("title") or "" for ex in spec["examples"]]
    lis = "".join(f"<li>{item}</li>" for item in practice_items if item)
    close = (
        '<div class="ap-calc-packet-card glass-panel np-glass">'
        '<p class="np-atelier-kicker">In-lesson practice</p>'
        f"<h2>{section} · {title}</h2>"
        "<p>Close the worked models and redo these. Reveal the exit ticket only after you have written an answer.</p>"
        f"<ol>{lis}</ol></div>"
    )
    if _has_packet(section):
        close += practice_packet(section, f"Unit {section} · {title}")
    s.add(
        f"Practice · {section}",
        close,
        kind="lesson",
        group="practice",
    )

    return {
        "slug": spec["slug"],
        "unit": unit,
        "unit_name": unit_name,
        "section": section,
        "title": title,
        "deck_title": spec.get("deck_title") or f"AP Unit {section} · {title}",
        "slide_count": len(s.slides),
        "slides": s.slides,
        "exam": exam,
        **({"practice_section": section} if _has_packet(section) else {}),
    }
