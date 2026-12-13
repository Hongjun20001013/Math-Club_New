"""Solve the 30 new SAT 1.1 forms from displayed data, independent of seeds."""
import json
import re
import unittest
from fractions import Fraction as F

from sat11_checks import generate


FOUNDATIONS = (5, 6)
SKILLS = (*FOUNDATIONS, 9, 11, 14, 16, 19, 21, 23, 25, 27)
# Equality at two distinct inputs suffices for an identity of affine expressions.
POINTS = (-2, 3)


def fits(skill, stage, q, answer):
    """Check the submitted number against the printed givens, including units."""
    n = [F(x) for x in re.findall(r"\d+(?:\.\d+)?", q)]
    if stage <= 3:
        if skill == 5:
            if stage == 0:
                rate, offset, value = n
                return rate > 0 and "x-" in q and rate * answer - offset == value
            if stage == 1:
                fee, rate, bill = n
                return rate > 0 and answer > 0 and fee + rate * answer == bill
            if stage == 2:
                factor, offset, right = n
                return factor != 0 and "(x+" in q and factor * (answer + offset) == right
            count, loose, total = n
            return count >= 2 and answer > 0 and count * (answer / 2) + loose == total
        if skill == 6:
            if stage == 1:
                slope, y1, y2 = n
                gaps = {answer * x + y2 - (slope * x + y1) for x in POINTS}
                return len(gaps) == 1 and 0 not in gaps
            if stage == 2:
                m1, b1, m2, b2 = n
                return m1 != m2 and m1 * answer + b1 == m2 * answer + b2
            factor, offset, slope = n
            sign = 1 if stage == 0 else -1
            return ("(x+" if sign == 1 else "(x-") in q and all(
                factor * (x + sign * offset) == slope * x + answer for x in POINTS
            )

    if stage == 4:
        if skill == 5:
            m, b, rhs, target = n
            return m == target and "x-" in q and all(
                m * x - b + answer == target * x for x in POINTS
            )
        if skill == 6:
            m, b, slope = n
            return all(m * x + b == slope * x + answer for x in POINTS)
        if skill == 9:
            excluded, factor = n
            return "n>" in q and f"-{factor}n" in q and (
                -factor * (excluded + F(1, 10)) < answer == -factor * excluded
            )
        if skill == 11:
            m, b, slope, intercept, test = n
            return answer > 0 and m * test + b + answer == slope * test + intercept
        if skill == 14:
            start, finish = n
            return answer > 0 and start + answer == finish
        if skill == 16:
            price, first, second = n
            return 0 < second < 100 and price - answer == price * first / 100
        if skill == 19:
            factor, offset = n
            # Derive the intercept by evaluating the left side at zero.
            return factor * (0 + offset) == answer
        if skill == 21:
            m, b, divisor = n
            def value(x):
                return (m * x + b) / divisor
            return divisor != 0 and value(2) - value(1) == answer
        if skill == 23:
            magnitude, factor = n
            return "b=-" in q and f"-{factor}b" in q and answer == (-factor) * (-magnitude)
        if skill == 25:
            distance, center = n
            lower = center - distance
            upper = answer - lower
            return upper > center and abs(upper - center) == distance
        if skill == 27:
            total, = n
            return answer.denominator == 1 and total - answer == total * F(4, 5)

    if stage == 5:
        if skill == 5:
            m, b, rhs, target, wrong = n
            return m == target != 0 and wrong != answer and m * (answer / target) - b == rhs
        if skill == 6:
            factor, offset, m, b, alleged, test = n
            return test != alleged and factor * (test + offset) == answer == m * test + b
        if skill == 9:
            threshold, m, factor, slope, constant = n
            return r"\ge" in q and answer >= threshold and all(
                m * x - factor * answer == slope * x - constant for x in POINTS
            )
        if skill == 11:
            m, b, factor = n
            return all(m * x + b == factor * (x + answer) for x in POINTS)
        if skill == 14:
            first, remaining, wrong = n
            return answer != wrong and answer - first == remaining
        if skill == 16:
            first, second, original = n
            return answer / (1 - second / 100) / (1 - first / 100) == original
        if skill == 19:
            m, b, intercept = n
            return all(m * x + b == answer * x + intercept for x in POINTS)
        if skill == 21:
            m, b, divisor, wrong = n
            return answer != wrong and all(m * x + b == divisor * (x + answer) for x in POINTS)
        if skill == 23:
            m, slope, constant, wrong = n
            return answer != wrong and "x-b" in q and all(
                m * x - answer == slope * x + constant for x in POINTS
            )
        if skill == 25:
            listed, center, distance = n
            return listed != answer and abs(answer - center) == distance == abs(listed - center)
        if skill == 27:
            total, percent, reported = n
            return answer.denominator == 1 and answer != reported and (
                2 * answer == total * (1 - percent / 100) == reported
            )
    raise AssertionError((skill, stage, q))


class CheckMath(unittest.TestCase):
    def test_all_new_templates(self):
        seen = set()
        for skill in SKILLS:
            for stage in range(0 if skill in FOUNDATIONS else 4, 6):
                for seed in range(128):
                    card = generate(skill, stage, seed)
                    q, key = card["q"], F(card["answer"])
                    with self.subTest(skill=skill, stage=stage, seed=seed):
                        self.assertNotIn(q, seen)
                        seen.add(q)
                        self.assertTrue(fits(skill, stage, q, key), card)
                        for other in (key + 1, key - 1, -key):
                            if other != key:
                                self.assertFalse(fits(skill, stage, q, other), card)
                        self.assertNotIn(key, map(F, card["errors"]))
                        self.assertTrue(card["hint"] and card["why"])
                        text = json.dumps(card, ensure_ascii=False)
                        self.assertNotIn("@", text)
                        self.assertEqual(text.count("\\("), text.count("\\)"))
                        self.assertEqual(text.count("{"), text.count("}"))
        self.assertEqual(len(seen), 30 * 128)

    def test_unrelated_constants_do_not_give_the_answer_away(self):
        # The offset, rental fee, loose weight and constant in the numerator
        # must be independent of the requested root, hours, bag mass or rate.
        for skill, stage, printed_index, units in (
            (5, 0, 1, 1), (5, 1, 0, 1), (5, 3, 1, 2), (21, 4, 1, 1)
        ):
            for seed in range(128):
                card = generate(skill, stage, seed)
                distractor = F(re.findall(r"[0-9]+", card["q"])[printed_index])
                self.assertNotEqual(distractor * units, F(card["answer"]), card["q"])

    def test_explanations_follow_the_correct_choice_after_shuffling(self):
        correct = {
            (5, 1): "Only the remaining charge depends on the hours.",
            (5, 3): "We subtract its mass from both sides.",
            (6, 1): "The vertical gap stays nonzero and constant.",
            (6, 3): "Infinitely many",
        }
        for (skill, stage), expected in correct.items():
            places = set()
            for seed in range(32):
                reason = generate(skill, stage, seed)["reason"]
                self.assertEqual(reason, generate(skill, stage, seed)["reason"])
                self.assertEqual(len(set(reason["choices"])), 3)
                self.assertEqual(reason["choices"][reason["answer"]], expected)
                self.assertTrue(reason["hint"] and reason["why"])
                places.add(reason["answer"])
            self.assertEqual(places, {0, 1, 2})


if __name__ == "__main__":
    unittest.main()
