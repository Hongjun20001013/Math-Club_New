"""Unregistered one-skill examples for two courses. No SAT or web dependencies.

From the application root:
    from tools.np_subject_examples import PRECALCULUS as course
    state = course.new_state()  # persist separately for every learner and lesson
    question = course.practice(state, {"action": "start", "gate": "concept"}, now)
    # Subsequent actions supply the latest public card token and the same gate.
    # For solve, transfer and delayed recall omit the gate. The clock is server-owned.
"""
from dataclasses import dataclass
from fractions import Fraction
from random import Random

import np_mastery


def _card(q, value, hint, why, misconception, cue, *, reason=None, seed=0):
    result = dict(q=q, answer=str(Fraction(value)), hint=hint, why=why,
                  errors={str(Fraction(misconception)): cue})
    if reason is not None:
        ask, correct, wrong1, wrong2, tip, explanation = reason
        options = [correct, wrong1, wrong2]
        Random(f"{q}/{seed}").shuffle(options)
        result["reason"] = dict(q=ask, choices=options, answer=options.index(correct),
                                hint=tip, why=explanation)
    return result


def _translations(stage, seed):
    h, a, v = seed + 3, 8 + seed % 5, 2 + seed % 3
    if stage == 4:
        return _card(
            rf"If \(g(x)=f(x-{h})\), which \(x\) makes the input to \(f\) equal to \({a}\)?",
            a + h, "Write an equation for the expression inside the parentheses.",
            rf"Set \(x-{h}={a}\). Then \(x={a+h}\), and \({a+h}-{h}={a}\).",
            a - h, "You subtracted again. Which operation undoes subtraction?")
    if stage == 0:
        return _card(
            rf"Let \(f(x)=\lvert x\rvert\) and \(g(x)=f(x+{h})-{v}\). Find \(g(1)\).",
            1 + h - v, "Evaluate the inside expression first. Apply the outside change last.",
            rf"\(g(1)=\lvert1+{h}\rvert-{v}={1+h-v}\).",
            1 + h, "That is the intermediate output. What happens outside the function?")
    if stage == 5:
        return _card(
            rf"Jo places the minimum of \(g(x)=(x+{h})^2+{v}\) at \(x={h}\). Correct the x-coordinate.",
            -h, "Where is the squared quantity zero?",
            rf"At \(x=-{h}\), the square is zero. It is positive at every other input.",
            h, "Substitute your value into the parentheses. Does the sum vanish?")
    if stage == 1:
        return _card(
            rf"A signal \(f(t)\) has its only peak at \(t={a}\) seconds. "
            rf"The signal \(g(t)=f(t-d)-{v}\) peaks at \(t={a+h}\) seconds. Find the delay \(d\) in seconds.",
            h, "What time must the input to the original signal show at the new peak?",
            rf"\({a+h}-d={a}\), so \(d={h}\) seconds. The vertical shift changes only the height.",
            -h, "The new peak is later. Which time should be subtracted from which?",
            seed=seed, reason=(
                "Why can you ignore the outside subtraction when locating the peak?",
                "It lowers every signal value by the same amount.",
                "It moves the peak to an earlier time.",
                "It makes the new peak height equal to the original one.",
                "Compare two outputs before and after lowering both by the same amount.",
                "Subtracting the same constant preserves the order of all heights."))
    if stage == 2:
        p = a + h
        return _card(
            rf"You know \(f({p})={p+v}\). If \(g(x)=f(x+{h})+k\) and \(g({a})={v}\), find \(k\).",
            -p, "Substitute the known input of g. Which value of f appears?",
            rf"\({a}+{h}={p}\), so \({v}={p+v}+k\). The vertical shift is \(k=-{p}\).",
            p, "The output decreased. What sign should the vertical change have?")
    return _card(
        rf"A translated parabola \(g(x)=(x-h)^2+k\) crosses the x-axis at \({h-v}\) and \({h+v}\). Find \(h\).",
        h, "The vertex lies halfway between two points at the same height.",
        rf"The midpoint is \(\frac{{{h-v}+{h+v}}}{{2}}={h}\). Both roots are {v} units from that center.",
        2*h, "You added the two positions. Which operation gives their average?",
        seed=seed, reason=(
            "Why does the midpoint give the horizontal shift?",
            r"Equal squares occur at opposite offsets from \(h\).",
            r"The horizontal shift must equal the distance between the zeros.",
            r"The vertex must be one of the two zeros.",
            r"Compare the squares of \(x-h\) at the two intercepts.",
            r"The roots are distinct and satisfy \((x-h)^2=-k\). Their offsets have opposite signs and equal magnitudes."))


def _tangent(stage, seed):
    t, a, b = seed + 3, 2 + seed % 4, 3 + seed % 5
    if stage == 4:
        return _card(
            rf"The tangent to \(f\) at \(x={a}\) has equation \(y={b}-{t+5}(x-{a})\). Find \(f'({a})\).",
            -t-5, "Read the coefficient of the horizontal change, including its sign.",
            rf"The tangent falls by \({t+5}\) for every unit to the right. Its slope is \(-{t+5}\).",
            b, "That is the height at the contact point. How fast does the line change?")
    if stage == 0:
        return _card(
            rf"Find the slope of the tangent to \(y={a}x^2-{b}x\) at \(x={t}\).",
            2*a*t-b, "Differentiate each term before evaluating at the specified input.",
            rf"The derivative is \(2({a})x-{b}\). At \(x={t}\), its value is \({2*a*t-b}\).",
            2*a*t, "The linear term has a nonzero slope. Include its sign.")
    if stage == 5:
        return _card(
            rf"Lee uses the height \(f({t})={t*t+b}\) as the slope of the tangent to \(f(x)=x^2+{b}\) "
            rf"at \(x={t}\). What is the actual slope?",
            2*t, "A vertical translation changes heights. What happens to rates of change?",
            rf"\(f'(x)=2x\), so \(f'({t})={2*t}\). The constant contributes zero.",
            t*t+b, "You used the point’s y-coordinate. Differentiate first.")
    if stage == 1:
        return _card(
            rf"Let \(L\) be the tangent line to \(f(x)=x^2\) at \(x={t}\). "
            rf"Find \(L\left({t}+\frac{{1}}{{2}}\right)\).",
            t*t+t, "Start at the contact height and add slope times horizontal change.",
            rf"The starting height is \({t*t}\). Add \(2({t})\cdot\frac12={t}\) to obtain \({t*t+t}\).",
            Fraction((2*t+1)**2, 4), "You evaluated the curve at the new input. Use its tangent line instead.",
            seed=seed, reason=(
                "Why use the derivative at the contact point for the entire step?",
                "The tangent line has a constant slope fixed at the contact point.",
                "The derivative of the parabola is constant everywhere.",
                "The tangent must meet the curve at both inputs.",
                "Compare a line’s slope with a parabola’s changing rate.",
                r"The tangent has equation \(L(x)=f(t)+f'(t)(x-t)\) for contact input \(t\)."))
    if stage == 2:
        rise = 2*t+1
        return _card(
            rf"The tangent to \(f\) at \(x={a}\) passes through \(({a},{b})\) and \(({a+2},{b+rise})\). "
            rf"Find \(f'({a})\).",
            Fraction(rise, 2), "Compute the rise and run of the tangent from the two points.",
            rf"The slope is \(\frac{{{b+rise}-{b}}}{{{a+2}-{a}}}=\frac{{{rise}}}{{2}}\).",
            rise, "That measures vertical change alone. What was the horizontal change?")
    m = 3*t*t-a
    return _card(
        rf"At which positive \(x\) is the tangent to \(f(x)=x^3-{a}x\) parallel to \(y={m}x+1\)?",
        t, "Match the derivative to the line’s slope, then apply the sign restriction.",
        rf"\(3x^2-{a}={m}\) gives \(x^2={t*t}\). The positive input is \({t}\).",
        -t, "That input gives the right slope. Does it meet the sign condition?",
        seed=seed, reason=(
            "Why compare the derivative with the coefficient of x?",
            "The derivative gives the tangent slope, and parallel lines have equal slopes.",
            "Parallel lines must have equal y-intercepts.",
            "A tangent point must be on the given line.",
            "Which quantity determines a line’s direction?",
            rf"The slope is \({m}\). The tangent’s intercept is \(-{2*t**3}\), distinct from 1."))


@dataclass(frozen=True)
class Course:
    slug: str
    skill: int
    generate: object

    def new_state(self):
        return dict(lesson=self.slug, skills={}, recent=[])

    def card_for(self, skill, attempt):
        stage, seed = attempt["stage"], attempt["seed"]
        if (skill != self.skill or type(stage) is not int or stage not in range(6)
                or type(seed) is not int or seed < 0):
            raise ValueError("Invalid subject example")
        return self.generate(stage, seed)

    def practice(self, state, data, now):
        if state.get("lesson") != self.slug:
            raise ValueError("Use separate practice state for each course.")
        return np_mastery.practice(state, {"skill": self.skill, **data}, now, (self.skill,), self.card_for)


PRECALCULUS = Course("precalculus-translations", 101, _translations)
CALCULUS_AB = Course("calculus-ab-tangent", 201, _tangent)
