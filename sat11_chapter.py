"""The authored SAT 1.1 chapter, layered over the existing 30-slide classroom.

Indices are persistent keys for student responses, notes and live classroom ink.
Reuse the generated input widgets (including grading data) and keep those keys.
All markup here is teacher-authored. No student input is interpolated into HTML.
"""

from copy import deepcopy


SLUG = "1-1-linear-equations"
_PATH = {
    3: ("Solve an equation", "Which moves keep both sides equal?"),
    6: ("Count the solutions", "What if the variable disappears?"),
    13: ("Build a model", "What does the number measure?"),
    18: ("Mixed practice", "Can you spot a tempting wrong answer?"),
}


def _math(tex):
    return rf'<div class="stem-math-block cm-math-block s11-math">\[{tex}\]</div>'


def _page(index, kicker, title, lead, body=""):
    overview = " data-cm-intro-overview" if index == 1 else ""
    heading = f'<h2 class="s11-heading">{title}</h2>' if title else ""
    return (
        f'<section class="s11-page s11-page-{index}"{overview}>'
        f'<p class="s11-kicker">{kicker}</p>{heading}'
        f'<p class="s11-lead">{lead}</p>{body}</section>'
    )


def _path():
    buttons = "".join(
        f'<button type="button" class="s11-stop" data-cm-jump-section="{index}">'
        f'<span class="s11-num">{num:02}</span><strong>{label}</strong>'
        f'<span class="s11-ask">{ask}</span></button>'
        for num, (index, (label, ask)) in enumerate(_PATH.items(), 1)
    )
    return f'<div class="s11-path">{buttons}</div>'


def _worked(*steps):
    """Keep the platform's study-mode reveals and projector mode."""
    toolbar = (
        '<div class="cm-steps-toolbar" data-cm-steps-toolbar>'
        '<span class="cm-steps-label">Predict the next step</span>'
        '<div class="cm-steps-actions">'
        '<button type="button" class="cm-steps-btn" data-cm-next-step>Next step</button>'
        '<button type="button" class="cm-steps-btn cm-steps-btn--ghost" '
        'data-cm-show-all-steps>Show all</button></div></div>'
    )
    blocks = []
    for n, (label, tex, reason) in enumerate(steps, 1):
        hidden = " cm-step--hidden" if n > 1 else ""
        blocks.append(
            f'<div class="cm-step-block s11-step{hidden}" data-step="{n}">'
            f'<p><strong>{n}. {label}</strong></p>{_math(tex)}'
            f'<p class="s11-note">{reason}</p></div>'
        )
    return toolbar + "".join(blocks)


def _example(stem, ask, solution):
    return (
        f'{stem}<div class="cm-try-banner" data-cm-try-banner>'
        f'<div class="cm-try-banner-copy"><strong>Try it first</strong><span>{ask}</span></div>'
        '<button type="button" class="cm-reveal-btn" data-cm-reveal-solution>Show solution</button></div>'
        f'<div class="cm-solution-panel cm-is-collapsed" data-cm-solution-panel>{solution}</div>'
    )


# Keep numbers, categories and units in the source table. The rent column is an
# intentional distractor, so the learner must decide which column answers the question.
_PROPERTY_TABLE = (
    '<div class="stem-table-wrap"><table class="stem-table s11-property">'
    '<caption>Townsend Realty Group</caption>'
    '<thead><tr><th scope="col">Property</th><th scope="col">Price paid (&#36;)</th>'
    '<th scope="col">Monthly rent (&#36;)</th></tr></thead><tbody>'
    '<tr><td>Clearwater Lane</td><td>128,000</td><td>950</td></tr>'
    '<tr><td>Driftwood Drive</td><td>176,000</td><td>1,310</td></tr>'
    '<tr><td>Edgemont Street</td><td>70,000</td><td>515</td></tr>'
    '<tr><td>Glenview Street</td><td>140,000</td><td>1,040</td></tr>'
    '<tr><td>Hamilton Circle</td><td>450,000</td><td>3,365</td></tr>'
    '</tbody></table></div>'
)

# Each entry has a short navigation title, a student prompt, and the lesson body.
# On graded questions the body is just the stem. Checkpoints use that same stem.
_CONTENT = {
    1: ("Linear Equations in One Variable", "Predict how many solutions you will find.",
        _page(1, "SAT Math · Algebra · 1.1", "Linear Equations in One Variable",
              "Can you tell how many solutions an equation has before you solve it?",
              '<p class="s11-note">Jack Zeng · Novel Prep</p>')),
    2: ("Lesson map", "Choose one question you want to be able to answer.",
        _page(2, "Lesson map", "Four questions to guide you",
              "Choose a starting point or follow the lesson in order.", _path())),
    3: ("Keep both sides equal", "Try the same operation on both sides.",
        _page(3, "01 · Solve an equation", "Keep both sides equal",
              "Which move will undo the subtraction and keep the balance?")),
    4: ("What counts as a solution?", "Check your value in the original equation.",
        _page(4, "The equality test", "",
              r"A solution is a value of \(x\) that makes both sides equal.",
              _math(r"3x+4=13")
              + r'<p class="s11-step">Try \(x=2\). The left side gives \(3(2)+4=10\), so \(2\) fails.</p>'
              + r'<p class="s11-step">Try \(x=3\). Now \(3(3)+4=13\), so \(3\) works.</p>'
              + r'<p class="s11-note">In a linear equation, each side simplifies to a form such as '
                r'\(ax+b\), where \(a\) and \(b\) are constants.</p>')),
    5: ("Solve and check", "Name the operation you will undo first.",
        _example(r'<p class="s11-lead">Which value of \(x\) makes the equation true?</p>'
                 + _math(r"2x-5=9"),
                 "Write your first move on both sides.",
                 r'<p>Add \(5\) to both sides. Then divide both sides by \(2\).</p>'
                 + _math(r"2x=14\qquad\Longrightarrow\qquad x=7")
                 + r'<p class="s11-note">Check the original equation. \(2(7)-5=9\).</p>')),
    6: ("When the variable disappears", "Read the statement left after simplifying.",
        _page(6, "02 · Count the solutions", "What if the variable disappears?",
              "Predict which equation has one solution, which has none and which is always true.",
              _math(r"\begin{aligned} \mathrm{A}\quad 2x+3&=7 \\ "
                    r"\mathrm{B}\quad 3x+2&=3x+5 \\ "
                    r"\mathrm{C}\quad 4x+2&=2(2x+1) \end{aligned}")
              + '<details class="s11-note"><summary>Check your predictions</summary>'
                r'<p><strong>A</strong> gives \(x=2\). Only one value works.</p>'
                r'<p><strong>B</strong> gives \(2=5\). No value works.</p>'
                r'<p><strong>C</strong> gives \(2=2\). Every real number works.</p></details>')),
    7: ("Where do the two sides agree?", "Read the horizontal coordinate of each intersection.",
        _page(7, "Graph comparison", "",
              r"Graph each side separately. Each intersection gives a solution at its \(x\)-coordinate.")),
    8: ("Make the equation impossible", "Distribute before comparing coefficients.",
        _example(r'<p class="s11-lead">For which constant \(k\) does this equation have no solution?</p>'
                 + _math(r"3(kx+13)=\frac{48}{17}x+36"),
                 "How can the variable terms cancel while the constants stay different?",
                 r'<p>Distribute \(3\). The left side becomes \(3kx+39\).</p>'
                 + _math(r"3k=\frac{48}{17}\quad\Longrightarrow\quad k=\frac{16}{17}")
                 + r'<p class="s11-note">The variable terms cancel, leaving \(39=36\). '
                   r'No value of \(x\) can make that true.</p>')),
    9: ("A condition on the constant", "Use the inequality to check your answer.",
        _math(r"2(kx-n)=-\frac{28}{15}x-\frac{36}{19}")
        + r'<p>The constants \(k\) and \(n\) satisfy \(n>1\). The equation has <strong>no solution</strong>.</p>'
          r'<p>What is the value of \(k\)?</p>'),
    10: ("Why the inequality matters", "What value of the second constant would create an identity?",
         _worked(
             ("Distribute the factor", r"2kx-2n=-\frac{28}{15}x-\frac{36}{19}",
              r"The factor \(2\) multiplies both terms."),
             ("Match the coefficients", r"2k=-\frac{28}{15}\quad\Longrightarrow\quad k=-\frac{14}{15}",
              r"Different coefficients would leave one solution for \(x\)."),
             ("Rule out an identity", r"-2n\lt-2\lt-\frac{36}{19}",
              r"Multiplying \(n>1\) by \(-2\) reverses the inequality. The constants differ, "
              r"so \(k=-\frac{14}{15}\) works."))),
    11: ("Which statements must be true?", "Try to disprove one statement with a counterexample.",
         _math(r"9x+5=a(x+b)")
         + r'<p>The constants \(a\) and \(b\) make this equation have no solution. '
           r'Which statements <strong>must</strong> be true?</p>'
           r'<ol class="s11-statements" type="I"><li>\(a=9\)</li><li>\(b=5\)</li>'
           r'<li>\(b\ne\frac{5}{9}\)</li></ol>'),
    12: ("A counterexample settles it", "A statement that must hold has to survive every example.",
         _worked(
             ("Expand the product", r"9x+5=ax+ab",
              r"The constant on the right is \(ab\)."),
             ("Test I and III", r"a=9,\qquad 9b\ne5\quad\Longrightarrow\quad b\ne\frac{5}{9}",
              "The variable terms must cancel and the constants must differ. Both statements hold."),
             ("Test II with a counterexample", r"a=9,\quad b=0\quad\Longrightarrow\quad 5=0",
              r"This pair gives no solution even though \(b\ne5\). <strong>D. I and III only.</strong>"))),
    13: ("Build a model", "Decide where your clock starts.",
         _page(13, "03 · Build a model", "When does the clock start?",
               "How would your answer change if the question asked for additional time?")),
    14: ("Corn in the storage bin", "What quantity changes each hour?",
         '<p>Hector uses an auger to remove corn at a constant rate. The bin starts with '
         '24,000 bushels. After 5 hours, 19,350 bushels remain.</p>'
         '<p>How many hours <strong>in total</strong> will the auger have run '
         'when 12,840 bushels remain?</p>'),
    15: ("Total time and extra time", "Locate the starting amount for each interval.",
         _worked(
             ("Find the hourly rate", r"\frac{24{,}000-19{,}350}{5}=930",
              "The auger removes 930 bushels each hour."),
             ("Count from the start", r"24{,}000-930t=12{,}840",
              r"Here \(t\) measures hours since the bin held 24,000 bushels."),
             ("Check the two intervals", r"t=\frac{11{,}160}{930}=12",
              r"<strong>D. 12 hours.</strong> The last \(12-5=7\) hours start at hour 5."))),
    16: ("The Glenview Street purchase", "Identify the price each discount applies to.",
         _PROPERTY_TABLE
         + r'<p>Townsend bought the Glenview Street property at \(40\%\) off the original price. '
           r'Paying cash took another \(20\%\) off the <em>discounted</em> price.</p>'
           r'<p>Which amount is closest to the <strong>original price</strong>?</p>'),
    17: ("A new base for the second discount", "Try an original price of 100 dollars as a check.",
         _worked(
             ("Track what the buyer pays", r"P\longrightarrow 0.60P\longrightarrow 0.80(0.60P)",
              r"The second discount applies to the reduced price. A \(\$100\) item would cost \(\$48\)."),
             ("Use the purchase price", r"0.48P=140{,}000",
              "The monthly rent is a separate amount."),
             ("Recover the original price", r"P=\frac{140{,}000}{0.48}\approx291{,}666.67",
              r"The closest choice is <strong>B. \(\$291{,}700\).</strong>"))),
    18: ("Mixed practice", "Predict the solution count before doing arithmetic.",
         _page(18, "04 · Mixed practice", "Find the first mistake",
               r'“The \(x\)-terms cancel, so the solution must be \(x=0\).”',
               _math(r"4x+6=4x+8")
               + '<details class="s11-note"><summary>Test the claim</summary>'
                 r'<p>At \(x=0\), we get \(6=8\). Subtracting \(4x\) gives the same false statement '
                 r'for every value of \(x\). There is no solution.</p></details>')),
    19: ("An identity with two constants", "Which constant can you determine first?",
         _math(r"\frac{12x+28}{4}-\frac{s}{13}=r(x-8)")
         + r'<p>The letters \(r\) and \(s\) represent constants, and \(s>0\). '
           r'The equation has <strong>infinitely many solutions</strong>.</p>'
           r'<p>What is the value of \(s\)?</p>'),
    20: ("Match both parts", "Substitute your constants to check that both sides are identical.",
         _worked(
             ("Rewrite both sides", r"3x+7-\frac{s}{13}=rx-8r",
              r"Divide the entire numerator by \(4\) and distribute \(r\)."),
             ("Match the variable terms", r"r=3\quad\Longrightarrow\quad -8r=-24",
              "For every input to work, both sides must change at the same rate."),
             ("Match the constants", r"7-\frac{s}{13}=-24\quad\Longrightarrow\quad \frac{s}{13}=31",
              r"Thus \(s=13(31)=403\). Both sides simplify to \(3x-24\)."))),
    21: ("A fractional coefficient", "Keep the outside factor attached to both terms.",
         _math(r"\frac{1}{3}(bx+c)=\frac{14}{27}x+\frac{4}{9}")
         + r'<p>The letters \(b\) and \(c\) represent constants, and \(c>3\). '
           r'The equation has <strong>no solution</strong>.</p><p>What is the value of \(b\)?</p>'),
    22: ("Check the constants too", "How would multiplying both sides by 27 change your work?",
         _worked(
             ("Distribute the fraction", r"\frac{b}{3}x+\frac{c}{3}=\frac{14}{27}x+\frac{4}{9}",
              r"Both terms in the parentheses are divided by \(3\)."),
             ("Cancel the variable terms", r"\frac{b}{3}=\frac{14}{27}\quad\Longrightarrow\quad b=\frac{14}{9}",
              r"Multiply both sides by \(3\) to isolate \(b\)."),
             ("Verify the contradiction", r"\frac{c}{3}>1>\frac{4}{9}",
              r"Since \(c>3\), the constants cannot match. The required value is \(b=\frac{14}{9}\)."))),
    23: ("Which pair works?", "Which sign appears in front of the constant on the left?",
         _math(r"ax-b=3(2x+1)")
         + r'<p>The equation has <strong>no solution</strong>. Which pair could represent '
           r'the constants \(a\) and \(b\)?</p>'),
    24: ("The sign changes the outcome", "Say the full left side aloud for each remaining option.",
         _worked(
             ("Compare coefficients", r"ax-b=6x+3",
              r"We need \(a=6\). Only C and D remain."),
             ("Test C", r"b=-3\quad\Longrightarrow\quad 6x+3=6x+3",
              r"Subtracting \(-3\) adds \(3\). Every real number works."),
             ("Test D", r"b=3\quad\Longrightarrow\quad 6x-3=6x+3",
              r"Canceling \(6x\) gives \(-3=3\). <strong>D</strong> is the only pair with no solution."))),
    25: ("The positive solution", "What distance does the absolute value measure?",
         _math(r"3\lvert5-x\rvert=42-4\lvert5-x\rvert")
         + r'<p>What is the <strong>positive</strong> value of \(x\) that satisfies this equation?</p>'),
    26: ("A distance has two directions", "Check each candidate in the original equation.",
         _worked(
             ("Name the repeated distance", r"u=\lvert5-x\rvert\quad\Longrightarrow\quad 3u=42-4u",
              r"The new equation is linear in \(u\)."),
             ("Find the distance", r"7u=42\quad\Longrightarrow\quad u=6",
              r"We need all points that are \(6\) units from \(5\)."),
             ("Apply the sign condition", r"x=5-6=-1\quad\text{or}\quad x=5+6=11",
              r"Both give \(18=42-24\). Only \(x=11\) is positive."))),
    27: ("Splitting the popcorn", "Track what arrives, what remains and what one person takes.",
         r'<p>Joey brings \(x\) pounds of popcorn. Matt brings 4 fewer pounds than Joey. '
         r'Guests eat \(60\%\) of the total, and Joey and Matt split the rest equally.</p>'
         r'<p>Which expression gives the pounds of popcorn <strong>each person</strong> takes home?</p>'),
    28: ("Find one person’s share", "Test your expression using 12 pounds for Joey.",
         _worked(
             ("Combine both amounts", r"x+(x-4)=2x-4",
              r"Matt brought \(x-4\) pounds."),
             ("Keep the remaining popcorn", r"0.40(2x-4)=0.8x-1.6",
              r"Guests ate \(60\%\), so \(40\%\) remains. Choice D gives the entire leftover amount."),
             ("Split it equally", r"\frac{0.8x-1.6}{2}=0.4x-0.8",
              r"<strong>B.</strong> If \(x=12\), they bring 20 pounds, have 8 left and take 4 each."))),
    29: ("Before you divide", "What can you conclude when the coefficient is zero?",
         _page(29, "Recall", "", "Collect the variable terms. Is the new coefficient zero?",
               _math(r"ax+b=cx+d\quad\Longrightarrow\quad (a-c)x=d-b")
               + '<div class="stem-table-wrap"><table class="stem-table s11-summary">'
                 '<thead><tr><th scope="col">Condition</th><th scope="col">What remains</th>'
                 '<th scope="col">Solutions</th></tr></thead><tbody>'
                 r'<tr><td>\(a\ne c\)</td><td>\(x=\dfrac{d-b}{a-c}\)</td><td>One</td></tr>'
                 r'<tr><td>\(a=c,\ b\ne d\)</td><td>\(0=d-b\) is false</td><td>None</td></tr>'
                 r'<tr><td>\(a=c,\ b=d\)</td><td>\(0=0\) is true</td><td>All real numbers</td></tr>'
                 '</tbody></table></div>')),
    30: ("Exit ticket", "Give a reason that covers every possible input.",
         _page(30, "Exit ticket", "Can you change the outcome?",
               "Make a prediction, then explain what happens to the two sides.")),
}

_HINTS = {
    5: "Which operation undoes subtracting 5? Apply it to both sides before dividing.",
    8: "Distribute the 3. Which multiplier would make the variable terms cancel? Compare what remains.",
    9: "Match the coefficients after distributing. When you multiply the inequality by a negative number, which way does it point?",
    11: "Expand the right side. Which factor multiplies the constant? Look for a counterexample to each claim.",
    14: "How much corn left the bin in the first five hours? Find the hourly rate, then count from the start.",
    16: "Try a starting price of 100 dollars. Which amount does the second discount apply to?",
    19: "Simplify both sides. Match the variable terms first, then use that result to match the constants.",
    21: "Divide both terms in the parentheses by 3. Can the new constant equal the one on the right?",
    23: "Expand the right side. In each remaining choice, evaluate the negative of the second number.",
    25: "Give the repeated absolute value a name. Solve for the distance, then move that far in both directions.",
    27: "Write the total both people brought. What fraction remains, and how many people share it?",
}

_INTERACT = '<div class="cm-question-interact">'
_KEYS = {9: "-14/15", 11: "D", 14: "D", 16: "B", 19: "403",
         21: "14/9", 23: "D", 25: "11", 27: "B"}


def enhance_sat11(material):
    """Return an independent lesson without changing the generated manifest or other units."""
    if not material or material.get("slug") != SLUG:
        return material
    slides = material.get("slides") or []
    if [s.get("index") for s in slides] != list(_CONTENT):
        return material
    # A changed source deck needs a new mapping, not old stems on new answer keys.
    questions = [s for s in slides if s.get("kind") == "question"]
    if [s["index"] for s in questions] != list(_KEYS):
        return material
    for question in questions:
        i = question["index"]
        answers = (question.get("grid_in_answer") or {}).get("accept") or []
        if _KEYS[i] != question.get("correct_choice") and _KEYS[i] not in answers:
            return material
        if question.get("answer_index") != i + 1 or _INTERACT not in question.get("html", ""):
            return material
    if any(_KEYS.get(item.get("slide_index")) != item.get("correct")
           for item in material.get("checkpoint", [])):
        return material
    if any(item.get("index") not in _PATH for item in material.get("lesson_path", [])):
        return material
    if any(group.get("start_index") not in _PATH for group in material.get("knowledge_map", [])):
        return material

    lesson = deepcopy(material)
    slides = lesson["slides"]
    section = "Introduction"
    for slide in slides:
        i = slide["index"]
        if i in _PATH:
            section = _PATH[i][0]
        title, tip, body = _CONTENT[i]
        if slide["kind"] == "question":
            widget = slide["html"].split(_INTERACT, 1)[1]
            body = ('<div class="cm-question-workspace"><div class="cm-question-stem">'
                    + body + '</div>' + _INTERACT + widget)
        slide.update(title=title, study_tip=tip, html=body, section=section)
        if i in _HINTS:
            slide["strategy_hint"] = _HINTS[i]
    for item in lesson.get("lesson_path", []):
        item["title"] = _PATH[item["index"]][0]
    for group in lesson.get("knowledge_map", []):
        group["title"] = _PATH[group["start_index"]][0]
        for item in group["items"]:
            item["title"] = slides[item["index"] - 1]["title"]
    for item in lesson.get("checkpoint", []):
        i = item["slide_index"]
        item.update(title=slides[i - 1]["title"], section=slides[i - 1]["section"],
                    stem_html=_CONTENT[i][2])
    return lesson
