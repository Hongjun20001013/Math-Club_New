"""HTML slide building blocks for AP Calculus course materials.

AP Calc visual design rules:
- Prefer interactive/draggable smart graphs for student understanding.
- Static figures supplement labs; never contradict spec math.
- Limits, L±, and f(c) are generated from ``ap_calc_math_lab_specs`` — do not hardcode twice.
"""
from __future__ import annotations

import re

FIG = "/static/ap_calc/figures"


def strategy_label_html(label: str) -> str:
    """Render strategy names for chips/tables; inline math must use \\(...\\)."""
    s = (label or "").strip()
    if not s or "\\(" in s:
        return s
    # Parenthetical TeX suffix, e.g. "Factor & cancel (\frac{0}{0})"
    m = re.fullmatch(r"(.+?)\s*\((\\[^)]+)\)\s*$", s)
    if m:
        return f"{m.group(1).strip()} \\({m.group(2)}\\)"
    # Trailing TeX fragment, e.g. "Trig identity + \sin x/x"
    m = re.fullmatch(r"(.+?)\s+(\\(?:sin|cos|tan|ln|tfrac|frac)[^\\s].*)$", s)
    if m:
        return f"{m.group(1).strip()} \\({m.group(2)}\\)"
    return s


def fig(path: str, caption: str = "", cls: str = "ap-fig--standard", notice: str = "") -> str:
    """Embed a graph. Size classes (use consistently across AP lessons):
    ap-fig--teach — primary slide visual (one graph is the focus)
    ap-fig--standard — supporting illustration
    ap-fig--practice — guided / worked example reference
    ap-fig--gallery — 2×2 comparison card (use *_gallery SVG assets)
    ap-fig--case — 4-across summary strip (use *_thumb SVG assets)
    """
    cap = f'<figcaption class="ap-fig-cap">{caption}</figcaption>' if caption else ""
    notice_html = (
        f'<p class="ap-fig-notice"><strong>What to notice:</strong> '
        f'<span class="ap-fig-notice-math">{notice}</span></p>'
    ) if notice else ""
    return (
        f'<figure class="ap-fig {cls}">'
        f'<img src="{path}" alt="{caption or "Graph"}" loading="lazy"/>'
        f"{cap}{notice_html}</figure>"
    )


def fig_svg_inline(svg_path: str, caption: str = "", notice: str = "") -> str:
    """Reference pre-built SVG by URL (same as fig)."""
    return fig(svg_path, caption, notice=notice)


def fig_gallery_row(
    items: list[tuple[str, str, str]],
    *,
    cls: str = "ap-fig--gallery",
) -> str:
    """Side-by-side teaching graphs (uses *_gallery SVG assets when available)."""
    cells = "".join(fig(path, caption, cls=cls, notice=notice) for path, caption, notice in items)
    return f'<div class="ap-graph-grid ap-graph-grid--gallery">{cells}</div>'


def big_idea(html: str) -> str:
    return (
        '<div class="ap-box ap-box--big-idea">'
        '<span class="ap-box-label">Big Idea</span>'
        f'<div class="ap-box-body">{html}</div></div>'
    )


def definition(title: str, html: str) -> str:
    return (
        '<div class="ap-box ap-box--definition">'
        f'<span class="ap-box-label">Definition · {title}</span>'
        f'<div class="ap-box-body">{html}</div></div>'
    )


def key_point(title: str, html: str) -> str:
    return (
        '<div class="ap-box ap-box--key">'
        f'<span class="ap-box-label">Key Point · {title}</span>'
        f'<div class="ap-box-body">{html}</div></div>'
    )


def checkpoint(html: str) -> str:
    return (
        '<div class="ap-box ap-box--checkpoint">'
        '<span class="ap-box-label">AP Checkpoint</span>'
        f'<div class="ap-box-body">{html}</div></div>'
    )


def warning(html: str) -> str:
    return (
        '<div class="ap-box ap-box--warning">'
        '<span class="ap-box-label">Common Mistake</span>'
        f'<div class="ap-box-body">{html}</div></div>'
    )


def optional_note(html: str) -> str:
    return (
        '<details class="ap-box ap-box--optional">'
        '<summary class="ap-box-label">Optional enrichment</summary>'
        f'<div class="ap-box-body">{html}</div></details>'
    )


def concept_frame(what: str, why: str, recognize: str, mistake: str, check: str) -> str:
    return (
        '<div class="ap-concept-frame">'
        f'<div class="ap-concept-row"><span>What it means</span><p>{what}</p></div>'
        f'<div class="ap-concept-row"><span>Why it matters</span><p>{why}</p></div>'
        f'<div class="ap-concept-row"><span>How to recognize</span><p>{recognize}</p></div>'
        f'<div class="ap-concept-row ap-concept-row--warn"><span>Common mistake</span><p>{mistake}</p></div>'
        f'<div class="ap-concept-row"><span>How to check</span><p>{check}</p></div>'
        "</div>"
    )


def role(label: str, title: str, lead: str) -> str:
    return (
        f'<div class="cm-slide-role cm-slide-role--lesson">'
        f'<span class="cm-slide-role-label">{label}</span>'
        f"<strong>{title}</strong><p>{lead}</p></div>"
    )


def limit_problem(latex: str, strategy: str = "", source: str = "") -> str:
    """Prominent limit statement for worked/guided example stems."""
    raw = (latex or "").strip()
    if raw.startswith("\\(") and raw.endswith("\\)"):
        raw = raw[2:-2].strip()
    if raw.startswith("\\[") and raw.endswith("\\]"):
        block = math_block(raw)
    else:
        inner = raw if raw.startswith("\\displaystyle") else f"\\displaystyle {raw}"
        block = math_block(f"\\[{inner}\\]")
    label = (strategy or source or "").strip()
    badge = (
        f'<p class="ap-limit-strategy-chip">{strategy_label_html(label)}</p>' if label else ""
    )
    return f'<div class="ap-limit-problem">{badge}{block}</div>'


def limit_strategy_row(strategies: list[tuple[str, str]]) -> str:
    """Stack of (strategy label, limit latex) for guided practice slides."""
    return "".join(limit_problem(tex, strategy) for strategy, tex in strategies)


def math_block(tex: str) -> str:
    """Display math card — auto \\displaystyle inside \\[ ... \\] for limits/fractions."""
    inner = tex
    if "\\[" in inner and "\\displaystyle" not in inner and ("\\lim" in inner or "\\frac" in inner):
        inner = inner.replace("\\[", "\\[\\displaystyle ", 1)
    return (
        f'<div class="stem-math-block cm-math-block ap-math-block ap-math-display">{inner}</div>'
    )


def limit_card(x_to: str, expr: str = "f(x)", equals: str | None = None) -> str:
    """Hero limit anchor — matches Novel Prep display limit visual (Fig. 1 style)."""
    eq = f" = {equals}" if equals is not None else ""
    return math_block(f"\\[\\displaystyle\\lim_{{{x_to}}} {expr}{eq}\\]")


def limit_inline(x_to: str, expr: str = "f(x)", equals: str | None = None) -> str:
    eq = f" = {equals}" if equals is not None else ""
    return f"\\(\\displaystyle\\lim_{{{x_to}}} {expr}{eq}\\)"


def limit_cards_row(
    specs: list[tuple[str, str | None, str]],
    *,
    layout: str = "row",
) -> str:
    """Display limit cards in a row — avoids cramped inline \\lim in running text.

    Each spec: (label, equals_or_none, x_to) e.g. ("From the left", "-1", "x\\\\to 3^-").
    Pass equals_or_none=None for a limit that DNE / is being asked about.
    """
    cells = []
    for label, equals, x_to in specs:
        if equals is None:
            inner = math_block(f"\\[\\displaystyle\\lim_{{{x_to}}} f(x)\\]")
        else:
            inner = limit_card(x_to, equals=equals)
        cells.append(
            f'<div class="ap-limit-card-cell">'
            f'<span class="ap-limit-card-cell__label">{label}</span>{inner}</div>'
        )
    cls = "ap-limit-cards-row"
    if layout == "stack":
        cls += " ap-limit-cards-row--stack"
    return f'<div class="{cls}">' + "".join(cells) + "</div>"


def one_sided_limits_panel(
    c: str,
    left: str,
    right: str,
    *,
    two_sided: str | None = None,
    two_sided_dne: bool = False,
) -> str:
    """Left / right limit cards + optional two-sided conclusion (display style)."""
    specs = [
        ("From the left", left, f"x\\to {c}^-"),
        ("From the right", right, f"x\\to {c}^+"),
    ]
    html = limit_cards_row(specs)
    if two_sided_dne:
        html += (
            '<div class="ap-limit-two-sided">'
            '<span class="ap-limit-card-cell__label">Two-sided limit</span>'
            + math_block(f"\\[\\displaystyle\\lim_{{x\\to {c}}} f(x)\\ \\text{{does not exist}}\\]")
            + "</div>"
        )
    elif two_sided is not None:
        html += (
            '<div class="ap-limit-two-sided">'
            '<span class="ap-limit-card-cell__label">Two-sided limit</span>'
            + limit_card(f"x\\to {c}", equals=two_sided)
            + "</div>"
        )
    return html


def limit_compare_note(left: str, right: str, c: str) -> str:
    """Short prose after one-sided cards — when sides agree or disagree."""
    if left == right:
        return (
            f"<p>Both one-sided limits equal <strong>{left}</strong>, so the two-sided limit "
            f"at <em>x = {c}</em> exists and equals <strong>{left}</strong>.</p>"
        )
    return (
        f"<p>The left approach gives <strong>{left}</strong> but the right gives "
        f"<strong>{right}</strong>. Because \\(L^{{-}} \\neq L^{{+}}\\), "
        f"the two-sided limit at <em>x = {c}</em> <strong>does not exist</strong>.</p>"
    )


def rate_card(formula: str, label: str = "") -> str:
    cap = f'<span class="ap-math-display__label">{label}</span>' if label else ""
    return f'<div class="ap-math-display ap-math-display--rate">{cap}{math_block(f"\\[\\displaystyle {formula}\\]")}</div>'


def visual_limit_vs_value(
    c: str,
    limit_val: str,
    fc_val: str | None = None,
    fc_undefined: bool = False,
) -> str:
    """Side-by-side limit (approach) vs function value (at c) — visual model."""
    x_to = f"x\\to {c}"
    if fc_undefined:
        fc_inner = math_block(f"\\[\\displaystyle f({c})\\ \\text{{undefined}}\\]")
    elif fc_val is not None:
        fc_inner = math_block(f"\\[\\displaystyle f({c}) = {fc_val}\\]")
    else:
        fc_inner = '<p class="ap-visual-pair__na">Inspect the filled point after comparing sides.</p>'
    return (
        '<div class="ap-visual-pair">'
        '<div class="ap-visual-pair__col">'
        '<span class="ap-visual-pair__tag">Approach (limit)</span>'
        + limit_card(x_to, equals=limit_val)
        + "</div>"
        '<div class="ap-visual-pair__col">'
        '<span class="ap-visual-pair__tag">At the point (value)</span>'
        + fc_inner
        + "</div></div>"
    )


def visual_jump_case(
    c: str,
    left: str,
    right: str,
    fc_val: str | None = None,
    fc_undefined: bool = False,
) -> str:
    """Jump discontinuity: unequal one-sided limits, two-sided DNE, optional f(c)."""
    x_to = f"x\\to {c}"
    if fc_undefined:
        fc_inner = math_block(f"\\[\\displaystyle f({c})\\ \\text{{undefined}}\\]")
    elif fc_val is not None:
        fc_inner = math_block(f"\\[\\displaystyle f({c}) = {fc_val}\\]")
    else:
        fc_inner = '<p class="ap-visual-pair__na">Inspect the filled point on the graph.</p>'
    return (
        '<div class="ap-visual-pair ap-visual-pair--jump">'
        '<div class="ap-visual-pair__col">'
        '<span class="ap-visual-pair__tag">From the left</span>'
        + limit_card(f"x\\to {c}^-", equals=left)
        + "</div>"
        '<div class="ap-visual-pair__col">'
        '<span class="ap-visual-pair__tag">From the right</span>'
        + limit_card(f"x\\to {c}^+", equals=right)
        + "</div>"
        '<div class="ap-visual-pair__col ap-visual-pair__col--full">'
        '<span class="ap-visual-pair__tag">Two-sided limit</span>'
        + math_block(f"\\[\\displaystyle\\lim_{{{x_to}}} f(x)\\ \\text{{DNE}}\\]")
        + "</div>"
        '<div class="ap-visual-pair__col ap-visual-pair__col--full">'
        '<span class="ap-visual-pair__tag">At the point (value)</span>'
        + fc_inner
        + "</div></div>"
    )


def case_model_from_spec(case: dict) -> str:
    """Build limit-vs-value (or jump) visual model from a limit-cases lab case dict."""
    c = str(case["targetX"])
    left = case.get("leftLimit")
    right = case.get("rightLimit")
    two = case.get("twoSidedLimit")
    fc = case.get("functionValue")
    if two is None and left is not None and right is not None and left != right:
        return visual_jump_case(
            c,
            str(left),
            str(right),
            fc_val=str(fc) if fc is not None else None,
            fc_undefined=fc is None,
        )
    limit_str = str(two) if two is not None else "—"
    return visual_limit_vs_value(
        c,
        limit_str,
        fc_val=str(fc) if fc is not None else None,
        fc_undefined=fc is None and two is not None,
    )


def visual_cases_gallery_12() -> str:
    """2×2 grid of limit-vs-value models for §1.2 Cases A–D (spec-driven)."""
    from ap_calc_math_lab_specs import limit_cases_lab_12

    cards = []
    for case in limit_cases_lab_12()["cases"]:
        cards.append(
            '<div class="ap-cases-gallery__card">'
            f'<span class="ap-cases-gallery__label">Case {case["label"]}</span>'
            f'<p class="ap-cases-gallery__title">{case["title"]}</p>'
            + case_model_from_spec(case)
            + "</div>"
        )
    return '<div class="ap-cases-gallery">' + "".join(cards) + "</div>"


# Standard figure notices (LaTeX)
NOTICE_LIMIT_EQ_FC = "\\(\\displaystyle\\lim_{x\\to c} f(x) = f(c)\\)"
NOTICE_JUMP_DNE = (
    "\\(L^{-}=-1\\), \\(L^{+}=4\\), "
    "\\(\\displaystyle\\lim_{x\\to 3} f(x)\\) DNE"
)
NOTICE_HOLE = "\\(\\displaystyle\\lim_{x\\to c} f(x)\\) exists; \\(f(c)\\) may be missing"
NOTICE_INFINITE = "\\(|y|\\to\\infty\\) near \\(c\\) — finite two-sided limit DNE"


def data_table(headers: list[str], rows: list[list[str]]) -> str:
    head = "".join(f"<th>{h}</th>" for h in headers)
    body = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in row) + "</tr>" for row in rows)
    return f'<table class="ap-data-table"><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>'


def limit_data_table(
    x_vals: list[str],
    f_vals: list[str],
    caption: str = "",
    split_at: int | None = None,
) -> str:
    """AP 1.4-style limit table: left vs right columns (subtle indigo / amber accents)."""
    if len(x_vals) != len(f_vals):
        raise ValueError("x_vals and f_vals must match")
    n = len(x_vals)
    if split_at is None:
        split_at = n // 2
    split_at = max(1, min(split_at, n - 1))
    right_cols = n - split_at

    def _cell(val: str, i: int) -> str:
        side = "ap-td--left" if i < split_at else "ap-td--right"
        edge = ' ap-td--split-edge' if i == split_at else ""
        return f'<td class="{side}{edge}">{val}</td>'

    x_row = "".join(_cell(xv, i) for i, xv in enumerate(x_vals))
    f_row = "".join(_cell(fv, i) for i, fv in enumerate(f_vals))
    cap = f'<p class="ap-limit-table-cap">{caption}</p>' if caption else ""
    dense = " ap-data-table--dense" if n >= 6 else ""
    side_head = (
        "<thead>"
        '<tr class="ap-limit-table-bands">'
        '<th scope="col" class="ap-limit-band-corner" aria-hidden="true"></th>'
        f'<th scope="col" colspan="{split_at}" class="ap-limit-band ap-limit-band--left">'
        '<span class="ap-limit-band-title">Left of \\(c\\)</span>'
        '<span class="ap-limit-band-meta">\\(x&lt;c\\)</span></th>'
        f'<th scope="col" colspan="{right_cols}" class="ap-limit-band ap-limit-band--right">'
        '<span class="ap-limit-band-title">Right of \\(c\\)</span>'
        '<span class="ap-limit-band-meta">\\(x&gt;c\\)</span></th>'
        "</tr></thead>"
    )
    return (
        f'<div class="ap-limit-table-wrap ap-limit-table-wrap--v3">{cap}'
        '<div class="ap-limit-table-scroll">'
        f'<table class="ap-data-table ap-data-table--limit{dense}" role="grid">'
        + side_head
        + "<tbody>"
        '<tr><th scope="row">\\(x\\)</th>' + x_row + "</tr>"
        '<tr><th scope="row">\\(f(x)\\)</th>' + f_row + "</tr>"
        "</tbody></table></div>"
        '<p class="ap-limit-table-legend">'
        '<span class="ap-limit-key ap-limit-key--left"><span class="ap-limit-key-dot" aria-hidden="true"></span>'
        "Left → \\(L^{-}\\)</span>"
        '<span class="ap-limit-key ap-limit-key--right"><span class="ap-limit-key-dot" aria-hidden="true"></span>'
        "Right → \\(L^{+}\\)</span>"
        '<span class="ap-limit-key ap-limit-key--hint">More points near \\(c\\) clarify the trend</span>'
        "</p></div>"
    )


def phase_divider(phase: str, subtitle: str = "") -> str:
    title = (subtitle or phase).strip()
    return (
        f'<div class="ap-phase-divider" data-ap-phase="{phase}">'
        f'<span class="ap-phase-label">{phase}</span>'
        f'<h3 class="ap-phase-title">{title}</h3></div>'
    )


def bridge_protocol_strip(mode: str) -> str:
    if mode == "table":
        steps = [
            ("1", "Left columns", "\\(x&lt;c\\) → \\(L^{-}\\)"),
            ("2", "Right columns", "\\(x&gt;c\\) → \\(L^{+}\\)"),
            ("3", "Compare", "Two-sided limit?"),
        ]
    elif mode == "graph":
        steps = [
            ("1", "Trace left", "Branch height → \\(L^{-}\\)"),
            ("2", "Trace right", "Branch height → \\(L^{+}\\)"),
            ("3", "Compare", "Then read \\(f(c)\\)"),
        ]
    else:
        steps = [
            ("1", "Approach", "\\(x\\to c\\)"),
            ("2", "Outputs", "→ \\(L\\)"),
            ("3", "Separate", "\\(f(c)\\) may differ"),
        ]
    cells = "".join(
        f'<li class="ap-bridge-step"><span class="ap-bridge-step-num">{n}</span>'
        f'<span class="ap-bridge-step-body"><strong>{label}</strong>'
        f'<span>{detail}</span></span></li>'
        for n, label, detail in steps
    )
    return (
        '<ol class="ap-bridge-protocol" aria-label="Shared limit protocol">'
        + cells
        + "</ol>"
    )


def bridge_slide(
    current_section: str,
    title: str,
    recall_html: str,
    now_html: str,
    ahead_html: str,
    rep_active: str,
    *,
    protocol_mode: str = "notation",
    demo_html: str = "",
    eyebrow: str = "Unit 1 · Connecting ideas",
    include_rail: bool = True,
) -> str:
    demo = f'<div class="ap-bridge-demo">{demo_html}</div>' if demo_html else ""
    foot = f'<p class="ap-bridge-footnote">{ahead_html}</p>' if ahead_html else ""
    rail = unit_path_strip(current_section) if include_rail else ""
    return (
        '<div class="ap-bridge-page ap-bridge-page--light ap-slide-template--bridge">'
        '<div class="ap-bridge-wash" aria-hidden="true"></div>'
        '<div class="ap-bridge-stage">'
        '<header class="ap-bridge-header">'
        + rail
        + f'<p class="ap-bridge-eyebrow">{eyebrow}</p>'
        + f'<h2 class="ap-bridge-hero-title">{title}</h2>'
        + "</header>"
        '<div class="ap-bridge-bento">'
        f'<section class="ap-bridge-pane ap-bridge-pane--recall">'
        f'<span class="ap-bridge-pane-label">Recall</span>{recall_html}</section>'
        '<div class="ap-bridge-mid" aria-hidden="true"><span class="ap-bridge-mid-glow"></span></div>'
        f'<section class="ap-bridge-pane ap-bridge-pane--now">'
        f'<span class="ap-bridge-pane-label">This lesson</span>{now_html}</section>'
        "</div>"
        + bridge_protocol_strip(protocol_mode)
        + demo
        + foot
        + '<div class="ap-bridge-rep-bar">'
        + representation_strip(rep_active)
        + "</div>"
        "</div></div>"
    )


def unit_path_strip(current_section: str) -> str:
    steps = [
        ("1.1", "Instant"),
        ("1.2", "Notation"),
        ("1.3", "Graphs"),
        ("1.4", "Tables"),
    ]
    parts: list[str] = []
    for i, (sec, label) in enumerate(steps):
        if i > 0:
            parts.append('<span class="ap-unit-rail-sep" aria-hidden="true"></span>')
        cur = " ap-unit-rail-item--current" if sec == current_section else ""
        parts.append(
            f'<span class="ap-unit-rail-item{cur}">'
            f'<span class="ap-unit-rail-num">{sec}</span>'
            f'<span class="ap-unit-rail-label">{label}</span></span>'
        )
    return (
        '<nav class="ap-unit-rail" aria-label="Unit 1 · sections 1.1 through 1.4">'
        + "".join(parts)
        + "</nav>"
    )


def representation_strip(active: str) -> str:
    items = [
        ("notation", "Limit notation", "1.2"),
        ("graph", "Graph trace", "1.3"),
        ("table", "Table columns", "1.4"),
    ]
    chips = []
    for key, name, sec in items:
        cls = " is-active" if key == active else ""
        chips.append(
            f'<span class="ap-rep-chip{cls}" role="listitem">'
            f'<span class="ap-rep-chip-sec">{sec}</span>{name}</span>'
        )
    return (
        '<div class="ap-rep-seg" role="list" aria-label="Limit representations in Unit 1">'
        f'{"".join(chips)}</div>'
    )


def intro(
    unit: str,
    section: str,
    title: str,
    chips: list[tuple[int, str]],
    lede: str = "Interactive slides · tables · one-sided limits · practice packet",
) -> str:
    chip_html = "".join(
        f'<button type="button" class="cm-intro-chip" data-cm-jump-section="{idx}">'
        f'<span class="cm-intro-chip-num">{num}</span>'
        f'<span class="cm-intro-chip-label">{label}</span></button>'
        for num, (idx, label) in enumerate(chips, 1)
    )
    return (
        '<div class="cm-intro-canvas ap-calc-intro ap-slide-template--intro ap-calc-intro--v2">'
        '<div class="cm-intro-bg" aria-hidden="true">'
        '<span class="cm-intro-orb cm-intro-orb--1"></span>'
        '<span class="cm-intro-orb cm-intro-orb--2"></span>'
        '<span class="cm-intro-grid"></span></div>'
        '<div class="cm-intro-content">'
        '<span class="cm-intro-kicker">Novel Prep · AP Calculus AB / BC</span>'
        f'<p class="cm-intro-unit">Unit {unit} · Section {section}</p>'
        f'<h1 class="cm-intro-title">{title}</h1>'
        f'<p class="cm-intro-lede">{lede}</p>'
        f'<div class="cm-intro-chips">{chip_html}</div>'
        '<p class="cm-intro-cta">Jump to a section or press <strong>Next</strong> to begin.</p>'
        "</div></div>"
    )


def worked_example(
    title: str,
    understand: str,
    representation: str,
    steps_html: str,
    conclusion: str,
    check: str,
    stem_math: str = "",
    limit_latex: str = "",
    strategy_focus: str = "",
    source_label: str = "",
    collapsible_model: bool = False,
) -> str:
    stem_extra = stem_math if stem_math else ""
    focus = (strategy_focus or source_label or "").strip()
    if not focus and title and "\\lim" not in title and "lim_" not in title:
        focus = title.strip()
    limit_tex = (limit_latex or "").strip()
    if not limit_tex and title and ("\\lim" in title or "lim_{" in title):
        limit_tex = title
    prompt = limit_problem(limit_tex, focus) if limit_tex else ""
    if not limit_tex and focus:
        prompt = f'<p class="ap-limit-strategy-chip">{strategy_label_html(focus)}</p>'
    strategy = f'<p class="ap-worked-strategy">{understand}</p>' if understand else ""
    model_open = "" if collapsible_model else " open"
    model_tag = "details" if collapsible_model else "div"
    model_end = f"</{model_tag}>"
    model_start = (
        f'<{model_tag} class="ap-worked-model{" ap-worked-model--collapsible" if collapsible_model else ""}"'
        f'{model_open}>'
    )
    if collapsible_model:
        model_start += '<summary class="ap-worked-model__toggle">Show worked model</summary>'
    return (
        '<div class="ap-slide-template--worked-example">'
        + definition("Problem", f"{prompt}{strategy}{stem_extra}")
        + model_start
        + key_point("Representation", f"<p>{representation}</p>")
        + steps_html
        + checkpoint(f"<strong>Conclusion:</strong> {conclusion}")
        + key_point("Check", f"<p>{check}</p>")
        + model_end
        + "</div>"
    )


def solution_steps(steps: list[str]) -> str:
    """Progressive reveal via cm-step-block (Step 1, Step 2, ...)."""
    toolbar = (
        '<div class="cm-steps-toolbar" data-cm-steps-toolbar>'
        '<span class="cm-steps-label">Walk through the solution</span>'
        '<div class="cm-steps-actions">'
        '<button type="button" class="cm-steps-btn" data-cm-next-step>Next step</button>'
        '<button type="button" class="cm-steps-btn cm-steps-btn--ghost" data-cm-show-all-steps>Show all</button>'
        "</div></div>"
    )
    blocks = []
    for i, step in enumerate(steps, 1):
        hidden = " cm-step--hidden" if i > 1 else ""
        blocks.append(f'<div class="cm-step-block{hidden}" data-step="{i}"><p><strong>Step {i}.</strong> {step}</p></div>')
    return toolbar + "".join(blocks)


def guided_example(problem_html: str, hints: list[str], solution_html: str) -> str:
    hints_html = "".join(
        f'<li class="ap-hint-item ap-hint-item--hidden" data-ap-hint="{i}"><strong>Hint {i}:</strong> {h}</li>'
        for i, h in enumerate(hints, 1)
    )
    return (
        role("Guided Example", "Your turn", "Use Thinking Space first; reveal hints only when stuck.")
        + '<div class="ap-thinking-space">'
        '<p class="ap-thinking-label">Thinking Space</p>'
        '<p class="ap-thinking-prompt">Write your setup and first step before opening any hint.</p>'
        "</div>"
        + f'<div class="ap-problem-stem">{problem_html}</div>'
        + f'<ul class="ap-hint-list" data-ap-hints>{hints_html}</ul>'
        + '<button type="button" class="cm-reveal-btn ap-hint-btn" data-ap-reveal-hint>Reveal next hint</button>'
        + '<div class="cm-try-banner" data-cm-try-banner>'
        '<div class="cm-try-banner-icon" aria-hidden="true">✦</div>'
        '<div class="cm-try-banner-copy"><strong>Ready to check?</strong>'
        "<span>Reveal the model solution only after you've written a full attempt.</span></div>"
        '<button type="button" class="cm-reveal-btn" data-cm-reveal-solution>Show solution</button>'
        "</div>"
        + f'<div class="cm-solution-panel cm-is-collapsed" data-cm-solution-panel>{solution_html}</div>'
    )


def mcq_reveal(
    stem: str,
    choices: list[str],
    correct: str,
    strategy: str,
    solution_html: str,
) -> str:
    letters = "ABCD"
    grid = "".join(
        f'<button type="button" class="cm-mcq-choice" data-choice="{letters[i]}">'
        f'<span class="cm-mcq-letter">{letters[i]}</span>'
        f'<span class="cm-mcq-text">{c}</span></button>'
        for i, c in enumerate(choices[:4])
    )
    return (
        '<div class="cm-question-workspace ap-slide-template--practice"><div class="cm-question-stem">'
        f'<details class="cm-strategy-details" data-cm-strategy-details>'
        f'<summary class="cm-strategy-chip-label">Strategy hint</summary>'
        f'<p class="cm-strategy-chip-body">{strategy}</p></details>'
        f"{stem}</div>"
        '<div class="cm-question-interact">'
        f'<div class="cm-mcq-interactive" data-cm-mcq data-cm-correct="{correct}">'
        '<p class="cm-mcq-prompt">Choose your answer</p>'
        f'<div class="cm-mcq-grid">{grid}</div>'
        '<div class="cm-mcq-actions">'
        '<button type="button" class="cm-mcq-check" data-cm-check-mcq disabled>Check answer</button>'
        "</div></div>"
        '<button type="button" class="cm-reveal-btn" data-cm-reveal-solution>Show full solution</button>'
        f'<div class="cm-solution-panel cm-is-collapsed" data-cm-solution-panel>{solution_html}</div>'
        "</div></div>"
    )


def exit_ticket(items: list[tuple[str, str]]) -> str:
    rows = "".join(
        f'<li><span class="ap-exit-num">{i}</span><div class="ap-exit-body">{q}'
        f'<div class="cm-solution-panel cm-is-collapsed ap-exit-solution" data-cm-solution-panel>{a}</div>'
        f'<button type="button" class="cm-reveal-btn ap-exit-reveal" data-cm-reveal-solution>Reveal</button>'
        f"</div></li>"
        for i, (q, a) in enumerate(items, 1)
    )
    return (
        role("Exit Ticket", "Check your learning", "Answer each item before revealing.")
        + f'<ol class="ap-exit-list">{rows}</ol>'
    )


def _math_lab_shell(spec_json: str, inner: str, lab_mod: str = "") -> str:
    mod_cls = f" ap-math-lab--{lab_mod}" if lab_mod else ""
    bench_titles = {
        "secant": "Secant slope experiment",
        "limit": "One-sided limit experiment",
        "tracer": "Discontinuity tracer",
    }
    bench_title = bench_titles.get(lab_mod, "Math lab")
    return (
        f'<div class="ap-math-lab ap-lab-bench tex2jax_ignore{mod_cls}" data-ap-math-lab>'
        f'<script type="application/json" data-ap-lab-spec>{spec_json}</script>'
        '<header class="ap-lab-bench__head">'
        '<span class="ap-lab-bench__kicker">Interactive lab</span>'
        f'<span class="ap-lab-bench__title">{bench_title}</span>'
        '<span class="ap-lab-bench__status" data-ap-bench-status>Ready</span>'
        "</header>"
        f'<div class="ap-lab-bench__body">{inner}</div>'
        '<div class="sr-only" data-ap-live aria-live="polite"></div>'
        "</div>"
    )


def _lab_protocol_dashboard(protocol: tuple[tuple[int, str], ...], instruments_html: str) -> str:
    steps = "".join(
        f'<li class="ap-lab-step" data-ap-step="{n}" title="{label}">{n}</li>'
        for n, label in protocol
    )
    first_label = protocol[0][1] if protocol else "Explore"
    return (
        '<div class="ap-lab-dashboard" data-ap-dashboard aria-label="Lab instruments">'
        '<div class="ap-lab-protocol">'
        '<p class="ap-lab-step-now" data-ap-step-now>'
        '<span class="ap-lab-step-now__kicker">Current step</span>'
        f'<span class="ap-lab-step-now__text" data-ap-step-now-text>{first_label}</span>'
        "</p>"
        f'<ol class="ap-lab-protocol-track" aria-label="Protocol">{steps}</ol>'
        "</div>"
        f'<dl class="ap-lab-instruments ap-lab-dash-stats">{instruments_html}</dl>'
        "</div>"
    )


def _tracer_dashboard_html() -> str:
    protocol = (
        (0, "Predict"),
        (1, "Left"),
        (2, "Lock L⁻"),
        (3, "Right"),
        (4, "Lock L⁺"),
        (5, "Compare"),
        (6, "f(c)"),
        (7, "Explain"),
    )
    instruments = (
        '<dt>\\(L^{-}\\)</dt><dd data-d-left>—</dd>'
        '<dt>\\(L^{+}\\)</dt><dd data-d-right>—</dd>'
        "<dt>Same?</dt><dd data-d-same>—</dd>"
        "<dt>Two-sided</dt><dd data-d-two>—</dd>"
        "<dt>\\(f(c)\\)</dt><dd data-d-fc>—</dd>"
    )
    return _lab_protocol_dashboard(protocol, instruments)


def _secant_dashboard_html() -> str:
    protocol = (
        (0, "Predict"),
        (1, "Explore h"),
        (2, "Left"),
        (3, "Right"),
        (4, "Tangent"),
        (5, "Explain"),
    )
    instruments = (
        "<dt>h</dt><dd data-d-h>—</dd>"
        "<dt>Δs</dt><dd data-d-rise>—</dd>"
        "<dt>Rate</dt><dd data-d-rate>—</dd>"
        "<dt>Left est</dt><dd data-d-left-est>—</dd>"
        "<dt>Right est</dt><dd data-d-right-est>—</dd>"
    )
    return _lab_protocol_dashboard(protocol, instruments)


_LAB_VIEWBOX = "0 0 480 280"
_LAB_SVG = 480
_LAB_SVG_H = 280


def _tracer_graph_svg_html() -> str:
    return (
        '<div class="ap-lab-graph-wrap ap-lab-graph-wrap--interactive ap-lab-graph-wrap--primary">'
        f'<svg class="ap-lab-svg ap-trace-svg" viewBox="{_LAB_VIEWBOX}" role="img">'
        f'<rect width="{_LAB_SVG}" height="{_LAB_SVG_H}" fill="#faf8ff" rx="10"/>'
        '<g data-ap-plot-layer>'
        '<line data-ap-axis-x stroke="#4c3d99" stroke-width="1.25"/>'
        '<line data-ap-axis-y stroke="#4c3d99" stroke-width="1.25"/>'
        '<line data-ap-target-x stroke="#c4b5fd" stroke-width="1.5" stroke-dasharray="4 3"/>'
        '<path data-ap-branch="0" fill="none" stroke-width="2.5"/>'
        '<path data-ap-branch="1" fill="none" stroke-width="2.5"/>'
        '<circle data-ap-open-0 r="5" fill="#fff" stroke="#6c4eff" stroke-width="2" visibility="hidden"/>'
        '<circle data-ap-open-1 r="5" fill="#fff" stroke="#6c4eff" stroke-width="2" visibility="hidden"/>'
        '<circle data-ap-filled-0 r="5" fill="#6c4eff" visibility="hidden"/>'
        '<circle data-ap-tracer-left r="6" fill="#2563eb" stroke="#fff" stroke-width="2" visibility="hidden"/>'
        '<circle data-ap-tracer-right r="6" fill="#ea580c" stroke="#fff" stroke-width="2" visibility="hidden"/>'
        "</g></svg></div>"
    )


def _tracer_predict_panel_html(
    prompt: str = "Use the graph to estimate L⁻, L⁺, and whether f(c) affects the limit.",
) -> str:
    return (
        '<div class="ap-lab-phase ap-lab-phase--predict" data-ap-predict-panel>'
        '<p class="ap-lab-phase__label">Understand · Predict</p>'
        f'<p class="ap-lab-phase__prompt">{prompt}</p>'
        '<div class="ap-lab-predict-grid ap-lab-predict-grid--stacked">'
        '<label>L⁻ ≈ <input type="text" class="ap-lab-input" data-ap-predict-left placeholder="?" inputmode="decimal"/></label>'
        '<label>L⁺ ≈ <input type="text" class="ap-lab-input" data-ap-predict-right placeholder="?" inputmode="decimal"/></label>'
        '<label>Two-sided exists? '
        '<select class="ap-lab-input" data-ap-predict-two><option value="">—</option>'
        '<option value="yes">Yes</option><option value="no">No</option><option value="unsure">Unsure</option></select></label>'
        '<label>f(c) affects limit? '
        '<select class="ap-lab-input" data-ap-predict-fc><option value="">—</option>'
        '<option value="no">No — branches decide</option><option value="yes">Yes</option></select></label>'
        "</div>"
        '<button type="button" class="ap-lab-btn ap-lab-btn--primary" data-ap-predict-submit>Submit prediction</button>'
        '<p class="ap-lab-feedback" data-ap-predict-result hidden></p>'
        "</div>"
    )


def _tracer_explore_stack_html() -> str:
    return (
        '<div class="ap-lab-explore-stack" data-ap-explore-stack hidden>'
        '<div class="ap-lab-controls">'
        '<button type="button" class="ap-lab-btn" data-ap-action="trace-left">Trace left</button>'
        '<button type="button" class="ap-lab-btn" data-ap-action="trace-right">Trace right</button>'
        '<button type="button" class="ap-lab-btn" data-ap-action="reset">Reset</button>'
        "</div>"
        '<div class="ap-lab-trace-side" data-ap-trace-left-panel>'
        '<p class="ap-lab-trace-side__label">Explore left (x &lt; c)</p>'
        '<div class="ap-lab-preset-row" data-ap-left-presets></div>'
        '<label class="ap-lab-slider-label" for="ap-trace-left">'
        '<span data-ap-trace-left-read>x → c⁻</span> · y = <strong data-ap-trace-left-y>—</strong> · |x−c| = <strong data-ap-trace-left-dist>—</strong></label>'
        '<input type="range" id="ap-trace-left" class="ap-range ap-lab-range" data-ap-trace-left-slider '
        'aria-label="Trace x from the left toward c"/>'
        "</div>"
        '<div class="ap-lab-trace-side" data-ap-trace-right-panel hidden>'
        '<p class="ap-lab-trace-side__label">Explore right (x &gt; c)</p>'
        '<div class="ap-lab-preset-row" data-ap-right-presets></div>'
        '<label class="ap-lab-slider-label" for="ap-trace-right">'
        '<span data-ap-trace-right-read>x → c⁺</span> · y = <strong data-ap-trace-right-y>—</strong> · |x−c| = <strong data-ap-trace-right-dist>—</strong></label>'
        '<input type="range" id="ap-trace-right" class="ap-range ap-lab-range" data-ap-trace-right-slider '
        'aria-label="Trace x from the right toward c"/>'
        "</div>"
        '<div class="ap-lab-lock-panel" data-ap-lock-left-panel hidden>'
        '<label>Lock L⁻ = <input type="text" class="ap-lab-input" data-ap-lock-left-input placeholder="?" inputmode="decimal"/></label>'
        '<button type="button" class="ap-lab-btn ap-lab-btn--primary" data-ap-lock-left-submit>Lock left</button>'
        '<p class="ap-lab-feedback" data-ap-lock-left-feedback hidden></p>'
        "</div>"
        '<div class="ap-lab-lock-panel" data-ap-lock-right-panel hidden>'
        '<label>Lock L⁺ = <input type="text" class="ap-lab-input" data-ap-lock-right-input placeholder="?" inputmode="decimal"/></label>'
        '<button type="button" class="ap-lab-btn ap-lab-btn--primary" data-ap-lock-right-submit>Lock right</button>'
        '<p class="ap-lab-feedback" data-ap-lock-right-feedback hidden></p>'
        "</div>"
        '<div class="ap-lab-compare-panel" data-ap-compare-panel hidden>'
        '<label>Compare one-sided limits: '
        '<select class="ap-lab-input" data-ap-compare-select>'
        '<option value="">Choose…</option>'
        '<option value="same">Same height</option>'
        '<option value="different">Different heights</option>'
        '<option value="one-side">One side unavailable</option>'
        '<option value="unbounded">Unbounded</option>'
        '<option value="oscillatory">Oscillatory</option>'
        "</select></label>"
        '<button type="button" class="ap-lab-btn ap-lab-btn--primary" data-ap-compare-submit>Submit comparison</button>'
        '<p class="ap-lab-feedback" data-ap-compare-feedback hidden></p>'
        "</div>"
        '<div class="ap-lab-fc-panel" data-ap-fc-panel hidden>'
        '<p>Read the filled point: f(c) = <strong data-ap-fc-read>—</strong></p>'
        '<button type="button" class="ap-lab-btn" data-ap-fc-confirm>Confirm f(c)</button>'
        "</div>"
        '<div class="ap-lab-explain-panel" data-ap-explain-panel hidden>'
        '<label>The two-sided limit ______ because ______'
        '<textarea class="ap-lab-input ap-lab-textarea" data-ap-explain-input maxlength="500" '
        'placeholder="Both branches approach…; f(c) is separate…"></textarea></label>'
        '<button type="button" class="ap-lab-btn ap-lab-btn--primary" data-ap-explain-submit>Check explanation</button>'
        '<p class="ap-lab-feedback" data-ap-explain-feedback hidden></p>'
        "</div></div>"
    )


def _tracer_explore_aside_html(predict_prompt: str | None = None) -> str:
    prompt = predict_prompt or "Use the graph to estimate L⁻, L⁺, and whether f(c) affects the limit."
    return (
        '<aside class="ap-lab-side ap-lab-side--action" aria-label="Lab controls">'
        '<p class="ap-lab-side__title" data-ap-side-title>Controls · Predict</p>'
        + _tracer_predict_panel_html(prompt)
        + _tracer_explore_stack_html()
        + _tracer_dashboard_html()
        + "</aside>"
    )


def _lab_conclusion_html(body: str) -> str:
    return (
        '<div class="ap-box ap-box--checkpoint" data-ap-conclusion hidden>'
        '<span class="ap-box-label">Conclusion</span>'
        f'<div class="ap-box-body" data-ap-conclusion-body>{body}</div></div>'
    )


def _tracer_explore_split_html(
    body_mod: str,
    predict_prompt: str | None = None,
    side_msg: bool = False,
) -> str:
    msg = '<p class="ap-lab-side-msg" data-ap-side-msg></p>' if side_msg else ""
    return (
        f'<div class="ap-lab-body ap-lab-body--split {body_mod}">'
        '<div class="ap-lab-main ap-lab-main--graph">'
        + _tracer_graph_svg_html()
        + msg
        + "</div>"
        + _tracer_explore_aside_html(predict_prompt)
        + "</div>"
    )


def secant_math_lab_embed(spec_json: str) -> str:
    graph_svg = (
        '<div class="ap-lab-graph-wrap ap-lab-graph-wrap--interactive ap-lab-graph-wrap--primary">'
        f'<svg class="ap-lab-svg ap-secant-svg" viewBox="{_LAB_VIEWBOX}" role="img" '
        'aria-label="Secant and tangent on s(t)=t²+1">'
        f'<rect width="{_LAB_SVG}" height="{_LAB_SVG_H}" fill="#faf8ff" rx="10"/>'
        '<line data-ap-run stroke="#ea580c" stroke-width="2.5" stroke-dasharray="5 3"/>'
        '<line data-ap-rise stroke="#2563eb" stroke-width="2.5" stroke-dasharray="5 3"/>'
        '<path data-ap-curve fill="none" stroke="#6c4eff" stroke-width="2.5"/>'
        '<line data-ap-secant-halo stroke="#ffffff" stroke-width="7" stroke-linecap="round"/>'
        '<line data-ap-secant stroke="#475569" stroke-width="4" stroke-linecap="round"/>'
        '<line data-ap-tangent stroke="#059669" stroke-width="2" stroke-dasharray="6 4"/>'
        '<circle data-ap-fixed r="7" fill="#6c4eff"/>'
        '<circle data-ap-moving r="5" fill="#fff" stroke="#2563eb" stroke-width="2"/>'
        "</svg></div>"
    )
    inner = (
        '<div class="ap-lab-body ap-lab-body--split ap-lab-body--secant">'
        '<div class="ap-lab-main ap-lab-main--graph">'
        + graph_svg
        + '<p class="ap-lab-eq"><span data-ap-secant-eq></span> · <span data-ap-tangent-eq></span></p>'
        "</div>"
        '<aside class="ap-lab-side ap-lab-side--action" aria-label="Lab controls">'
        '<p class="ap-lab-side__title" data-ap-side-title>Controls · Predict</p>'
        '<div class="ap-lab-phase ap-lab-phase--predict" data-ap-predict-panel>'
        '<p class="ap-lab-phase__label">Predict</p>'
        '<p class="ap-lab-phase__prompt">As h → 0 from both sides, does the secant slope stabilize to one value?</p>'
        '<div class="ap-lab-predict-btns">'
        '<button type="button" class="ap-lab-btn" data-ap-predict="increase">Keeps increasing</button>'
        '<button type="button" class="ap-lab-btn" data-ap-predict="decrease">Keeps decreasing</button>'
        '<button type="button" class="ap-lab-btn ap-lab-btn--primary" data-ap-predict="stabilize-4">Stabilizes to one value</button>'
        "</div>"
        '<p class="ap-lab-feedback" data-ap-predict-result hidden></p>'
        "</div>"
        '<div class="ap-lab-explore-stack" data-ap-explore-stack hidden>'
        '<div class="ap-lab-controls" data-ap-controls></div>'
        '<div class="ap-lab-preset-row" data-ap-h-presets></div>'
        '<label class="ap-lab-slider-label" for="ap-secant-h">'
        'Interval h = <strong data-ap-h-val>1</strong> s (h ≠ 0)</label>'
        '<input type="range" id="ap-secant-h" class="ap-range ap-lab-range" '
        'data-ap-h-slider aria-label="Secant interval h in seconds"/>'
        '<p class="ap-formula-readout" data-ap-formula-val></p>'
        '<table class="ap-lab-table"><thead><tr><th>h</th><th>Δs</th><th>Δs/h</th><th>From → To</th></tr></thead>'
        '<tbody data-ap-table-body></tbody></table>'
        '<div class="ap-lab-explain-panel" data-ap-explain-panel hidden>'
        '<p class="ap-lab-phase__label">Explain</p>'
        '<p>Why can we use h → 0 but not h = 0?</p>'
        '<div class="ap-lab-predict-btns">'
        '<button type="button" class="ap-lab-btn ap-lab-btn--primary" data-ap-explain="h-not-zero">h → 0, h ≠ 0</button>'
        '<button type="button" class="ap-lab-btn" data-ap-explain="h-zero-ok">h = 0 is fine</button>'
        "</div>"
        '<p class="ap-lab-feedback" data-ap-explain-result hidden></p>'
        '<div class="ap-box ap-box--checkpoint" data-ap-conclusion hidden>'
        '<span class="ap-box-label">Formal conclusion</span>'
        '<div class="ap-box-body">Instantaneous rate at t = 2 is <strong>4 m/s</strong>. '
        "Left and right secant slopes approach 4; tangent slope 4.</div></div>"
        "</div></div>"
        + _secant_dashboard_html()
        + "</aside></div>"
        + _tracer_tutor_panel()
    )
    controls_note = (
        '<button type="button" class="ap-lab-btn" data-ap-action="left">Approach from left</button>'
        '<button type="button" class="ap-lab-btn" data-ap-action="right">Approach from right</button>'
        '<button type="button" class="ap-lab-btn" data-ap-action="animate">Animate h→0</button>'
        '<button type="button" class="ap-lab-btn" data-ap-action="reset">Reset</button>'
        '<button type="button" class="ap-lab-btn" data-ap-action="reveal-tangent">Reveal tangent</button>'
    )
    return _math_lab_shell(spec_json, inner.replace(
        '<div class="ap-lab-controls" data-ap-controls></div>',
        '<div class="ap-lab-controls" data-ap-controls>' + controls_note + "</div>",
    ), lab_mod="secant")


def _graph_notice(text: str) -> str:
    return f'<p class="ap-graph-notice"><strong>What to notice:</strong> {text}</p>'


def _explore_phase_gate(explore_html: str, cta: str = "Start investigation") -> str:
    return (
        '<div class="ap-slide-phase ap-slide-phase--explore" data-ap-explore-phase>'
        '<div class="ap-explore-gate" data-ap-explore-gate>'
        '<p class="ap-explore-gate__label">Investigate</p>'
        '<p class="ap-explore-gate__prompt">Use the graph to trace one-sided limits, lock observations, and compare.</p>'
        f'<button type="button" class="ap-lab-btn ap-lab-btn--primary ap-explore-gate__btn" '
        f'data-ap-start-investigation>{cta}</button>'
        "</div>"
        f'<div class="ap-explore-panel ap-elevation-panel" data-ap-explore-panel hidden>{explore_html}</div>'
        "</div>"
    )


def limit_cases_math_lab_embed(spec_json: str) -> str:
    from ap_calc_math_lab_specs import limit_cases_lab_12

    case_models = "".join(
        f'<div class="ap-lab-case-model" data-ap-case-model="{i}"{" hidden" if i else ""}>'
        f"{case_model_from_spec(case)}</div>"
        for i, case in enumerate(limit_cases_lab_12()["cases"])
    )
    predict_prompt = (
        "Read the case model. Estimate L⁻, L⁺, and whether the two-sided limit exists before tracing."
    )
    inner = (
        '<div class="ap-lab-case-tabs">'
        '<button type="button" class="ap-lab-case-tab is-active" data-ap-case="0">A</button>'
        '<button type="button" class="ap-lab-case-tab" data-ap-case="1">B</button>'
        '<button type="button" class="ap-lab-case-tab" data-ap-case="2">C</button>'
        '<button type="button" class="ap-lab-case-tab" data-ap-case="3">D</button>'
        "</div>"
        '<h3 class="ap-lab-case-title" data-ap-case-title></h3>'
        f'<div class="ap-lab-case-models">{case_models}</div>'
        + _graph_notice(
            "Left and right branch heights near c determine the limit; open vs filled points show limit vs function value."
        )
    )
    explore = (
        _tracer_explore_split_html(
            "ap-lab-body--limit ap-lab-body--tracer",
            predict_prompt=predict_prompt,
            side_msg=True,
        )
        + _lab_conclusion_html("Use Left → Right → Compare → Value on every graph.")
        + _tracer_tutor_panel()
    )
    inner = inner + explore
    return _math_lab_shell(spec_json, inner, lab_mod="limit")


def _tracer_tutor_panel() -> str:
    return (
        '<div class="ap-lab-tutor" data-ap-tutor>'
        '<p class="ap-lab-tutor__status" data-ap-tutor-status>Try first — then ask for help.</p>'
        '<p data-ap-tutor-text data-ap-tutor-tag=""></p>'
        '<div class="ap-lab-tutor-actions">'
        '<button type="button" class="ap-lab-btn" data-ap-tutor-action="hint">Need a hint?</button>'
        '<button type="button" class="ap-lab-btn" data-ap-tutor-action="mistake">Explain my mistake</button>'
        '<button type="button" class="ap-lab-btn" data-ap-tutor-action="why">Ask why</button>'
        '<button type="button" class="ap-lab-btn" data-ap-tutor-action="similar">Similar problem</button>'
        '<button type="button" class="ap-lab-btn" data-ap-tutor-action="check-explain">Check my explanation</button>'
        "</div>"
        '<p class="ap-lab-reflection" data-ap-reflection hidden>'
        '<strong>Reflection:</strong> In your own words, explain why the filled point does not change the limit.</p>'
        "</div>"
    )


def tracer_math_lab_embed(spec_json: str, gated: bool = False, minimal_learn: bool = False) -> str:
    learn = ""
    if not minimal_learn:
        learn = (
        '<div class="ap-slide-phase ap-slide-phase--learn ap-elevation-card">'
        '<div class="ap-lab-scenario-tabs" data-ap-scenario-tabs>'
        '<button type="button" class="ap-lab-scenario-tab is-active" data-ap-scenario="0">Continuous</button>'
        '<button type="button" class="ap-lab-scenario-tab" data-ap-scenario="1">Hole</button>'
        '<button type="button" class="ap-lab-scenario-tab" data-ap-scenario="2">Hole + value</button>'
        '<button type="button" class="ap-lab-scenario-tab" data-ap-scenario="3">Jump</button>'
        '<button type="button" class="ap-lab-scenario-tab" data-ap-scenario="4">Endpoint</button>'
        '<button type="button" class="ap-lab-scenario-tab" data-ap-scenario="5">Infinite</button>'
        "</div>"
        '<p class="ap-lab-scenario-note" data-ap-scenario-note></p>'
        "</div>"
        )
    explore = (
        _tracer_explore_split_html("ap-lab-body--tracer")
        + _lab_conclusion_html("Use Left → Right → Compare → Value on every graph.")
        + _tracer_tutor_panel()
    )
    inner = learn + (_explore_phase_gate(explore) if gated else explore)
    return _math_lab_shell(spec_json, inner, lab_mod="tracer")


def secant_interactive_embed() -> str:
    from ap_calc_math_lab_specs import secant_lab_11, spec_json as _sj
    return secant_math_lab_embed(_sj(secant_lab_11()))


def limit_approach_embed() -> str:
    from ap_calc_math_lab_specs import limit_cases_lab_12, spec_json as _sj
    return limit_cases_math_lab_embed(_sj(limit_cases_lab_12()))


def limit_tracer_embed(worked_example: bool = False) -> str:
    from ap_calc_math_lab_specs import tracer_lab_13, tracer_lab_13_worked_example, spec_json as _sj

    spec = tracer_lab_13_worked_example() if worked_example else tracer_lab_13()
    return tracer_math_lab_embed(
        _sj(spec),
        gated=worked_example,
        minimal_learn=worked_example,
    )


def practice_packet(section: str, title: str) -> str:
    return (
        '<div class="ap-calc-packet-card glass-panel np-glass">'
        '<p class="np-atelier-kicker">Practice packet</p>'
        f"<h2>{title}</h2>"
        "<p>Download the worksheet and solution key for additional practice beyond this deck.</p>"
        '<div class="ap-calc-packet-actions">'
        f'<a class="np-atelier-btn np-atelier-btn--primary" href="/ap/calc/practice/{section}/packet.pdf" target="_blank" rel="noopener">Open packet PDF</a>'
        f'<a class="np-atelier-btn np-atelier-btn--ghost" href="/ap/calc/practice/{section}/solutions.pdf" target="_blank" rel="noopener">Open solutions PDF</a>'
        "</div></div>"
    )


def infer_slide_template(
    kind: str,
    html: str,
    title: str = "",
    path_phase: str = "",
    group: str = "",
) -> str:
    if kind == "intro":
        return "intro"
    if "ap-bridge-page--light" in html or "ap-slide-template--bridge" in html:
        return "bridge"
    if "ap-bridge-page" in html:
        return "summary"
    if kind == "question":
        return "practice"
    if "data-ap-math-lab" in html:
        return "investigation"
    if path_phase == "Worked Example" or "ap-slide-template--worked-example" in html:
        return "worked-example"
    if "Exit Ticket" in title or "Practice packet" in html:
        return "summary"
    if group == "practice" and kind == "lesson":
        return "summary"
    if path_phase in {"Guided Example", "AP Practice", "Exit Ticket"}:
        return "practice"
    return "concept"


class SlideBuilder:
    def __init__(self, section: str):
        self.section = section
        self.slides: list[dict] = []
        self._idx = 1

    def add(self, title: str, html: str, kind: str = "lesson", **kw) -> int:
        idx = self._idx
        phase = kw.pop("path_phase", "")
        group = kw.get("group", "learn")
        template = kw.pop("template", None) or infer_slide_template(
            kind, html, title=title, path_phase=phase, group=group,
        )
        if f"ap-slide-template--{template}" not in html and template != "intro":
            html = f'<div class="ap-slide-template ap-slide-template--{template}">{html}</div>'
        slide = {
            "index": idx,
            "title": title,
            "html": html,
            "kind": kind,
            "template": template,
            "group": group,
            "section": kw.get("section", self.section),
            "study_tip": kw.get("study_tip", ""),
            **{k: v for k, v in kw.items() if k not in ("group", "section", "study_tip")},
        }
        if phase:
            slide["path_phase"] = phase
        self.slides.append(slide)
        self._idx += 1
        return idx
