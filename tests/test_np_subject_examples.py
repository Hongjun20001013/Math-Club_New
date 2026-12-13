"""Exercise the standalone examples without Flask, a database or a real clock."""
from fractions import Fraction
import re
import unittest

from np_mastery import DAY, PracticeError, journey, rational
from tools.np_subject_examples import CALCULUS_AB, PRECALCULUS

COURSES = (PRECALCULUS, CALCULUS_AB)
ORDER = (4, 0, 5, 1, 2, 3)


def solve(course, stage, prompt):
    """Read the displayed data. Never use the generator's seed or answer key."""
    d = list(map(int, re.findall(r"\d+", prompt)))
    if course is PRECALCULUS:
        if stage == 4:
            offset, goal = d
            return goal + offset
        if stage == 0:
            shift, drop, x = d
            return abs(x + shift) - drop
        if stage == 5:
            h, _, k, _ = d
            return min(range(-h-1, h+2), key=lambda x: (x+h)**2+k)
        if stage == 1:
            original, _, shifted = d
            return shifted - original
        if stage == 2:
            x, y, inside, input_x, output = d
            if input_x + inside != x:
                raise AssertionError("Missing value of f")
            return output - y
        _, l, r = d
        return next(x for x in range(l, r+1) if (l-x)**2 == (r-x)**2)
    if stage == 4:
        center, height, m, shift, _ = d
        line = lambda x: height - m*(x-shift)
        return line(center+1) - line(center)
    if stage == 2:
        _, x1, y1, x2, y2, _ = d
        return Fraction(y2-y1, x2-x1)
    if stage == 3:
        _, a, m, _ = d
        # For a cubic, the unit central difference is one more than its
        # derivative. Check the positive input by evaluating the cubic.
        f = lambda x: x**3 - a*x
        return next(x for x in range(1, m+1) if f(x+1)-f(x-1) == 2*(m+1))
    # Quadratic central differences give the exact tangent slope.
    if stage == 0:
        a, _, b, x = d
        f = lambda z: a*z*z - b*z
    elif stage == 5:
        x, _, _, constant, _ = d
        f = lambda z: z*z + constant
    else:
        _, x, _, _, _ = d
        f = lambda z: z*z
    slope = Fraction(f(x+1)-f(x-1), 2)
    return f(x) + slope/2 if stage == 1 else slope


def explanation(course, stage, choices):
    starts = {
        (PRECALCULUS, 1): "It lowers every",
        (PRECALCULUS, 3): "Equal squares",
        (CALCULUS_AB, 1): "The tangent line has a constant slope",
        (CALCULUS_AB, 3): "The derivative gives the tangent slope",
    }
    return next(i for i, text in enumerate(choices) if text.startswith(starts[course, stage]))


class SubjectExamples(unittest.TestCase):
    def test_generated_math(self):
        for course in COURSES:
            seen = set()
            for stage in ORDER:
                for seed in range(64):
                    with self.subTest(lesson=course.slug, stage=stage, seed=seed):
                        attempt = dict(stage=stage, seed=seed)
                        card = course.card_for(course.skill, attempt)
                        self.assertEqual(card, course.card_for(course.skill, attempt))
                        self.assertNotIn(card["q"], seen)
                        seen.add(card["q"])
                        self.assertEqual(card["answer"], str(solve(course, stage, card["q"])))
                        self.assertEqual(card["answer"], rational(card["answer"]))
                        self.assertNotIn(card["answer"], card["errors"])
                        self.assertEqual("reason" in card, stage in (1, 3))
                        if "reason" in card:
                            r = card["reason"]
                            self.assertEqual(len(set(r["choices"])), 3)
                            self.assertEqual(r["answer"], explanation(course, stage, r["choices"]))

    def test_five_milestones_and_both_recall_windows(self):
        for course in COURSES:
            state = course.new_state()
            for stage in ORDER:
                now = 100 + {2: DAY, 3: 7*DAY}.get(stage, 0)
                args = {4: {"gate": "concept"}, 5: {"gate": "trap"}}.get(stage, {})
                card = course.practice(state, dict(action="start", **args), now)["card"]
                self.assertEqual(card["stage"], stage)
                self.assertFalse(card["extra"])
                self.assertNotIn("answer", card)
                value = str(solve(course, stage, card["q"]))
                result = course.practice(state, dict(action="check", token=card["token"], value=value, **args), now)
                skill = state["skills"][str(course.skill)]
                if stage in (1, 3):
                    self.assertEqual(result["tag"], "explain")
                    self.assertEqual(skill["level"], stage)
                    why = result["card"]
                    result = course.practice(state, dict(action="check", token=why["token"],
                                                         value=explanation(course, stage, why["choices"])), now)
                self.assertEqual(result["tag"], "independent")
                self.assertEqual(journey(skill, now)["complete"], stage == 3)
                if stage in (1, 2):
                    self.assertEqual(skill["due"], 100 + (1 if stage == 1 else 7)*DAY)
                    self.assertTrue(course.practice(state, {"action": "start"}, skill["due"]-1)["card"]["extra"])
            self.assertTrue(all(journey(skill, now)["passed"].values()))
            self.assertEqual(skill["whyPassed"], 2)

    def test_hint_then_fresh_attempt_and_isolation(self):
        for course in COURSES:
            state = course.new_state()
            original = course.practice(state, dict(action="start"), 10)["card"]
            prompted = course.practice(state, dict(action="hint", token=original["token"]), 11)["card"]
            result = course.practice(state, dict(action="check", token=prompted["token"],
                                                 value=str(solve(course, 0, original["q"]))), 12)
            self.assertEqual(result["tag"], "guided")
            self.assertEqual(state["skills"][str(course.skill)]["level"], 0)
            self.assertNotEqual(original["q"], course.practice(state, dict(action="start"), 13)["card"]["q"])
            with self.assertRaises(PracticeError):
                course.practice(state, dict(action="start", skill=0), 14)
        with self.assertRaises(ValueError):
            PRECALCULUS.practice(CALCULUS_AB.new_state(), dict(action="start"), 50)
