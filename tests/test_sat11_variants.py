"""Check *displayed* quantities, without importing generator parameters or keys."""
import json
import random
import re
import unittest
from fractions import Fraction as F

from sat11_variants import make_card


SKILLS = (9, 11, 14, 16, 19, 21, 23, 25, 27)


def numbers(q):
    # Unsigned magnitudes. Each math check below restores the printed operation.
    return [F(v) for v in re.findall(r"\d+(?:\.\d+)?", q)]


def pair(option):
    return tuple(map(int, re.findall(r"-?\d+", option)))


def correct_options(skill, q, options):
    n = numbers(q)
    for i, option in enumerate(options):
        if skill == 9:
            # The forbidden boundary must fail the offered inequality.
            boundary = n[3] / n[0]
            value = numbers(option)[0]
            allows = (
                boundary >= value
                if r"\ge" in option
                else boundary <= value
                if r"\le" in option
                else boundary > value
            )
            if not allows:
                yield i
        elif skill == 11:
            a, b = pair(option)
            if a == n[0] and a * b != n[1] and b != 0:
                yield i
        elif skill == 23:
            a, b = pair(option)
            if a == -n[0] * n[1] and -b != n[0] * n[2]:
                yield i
        else:
            raise AssertionError(skill)


def satisfies(skill, stage, n, x):
    # Numeric answers are checked by substitution in the question as displayed.
    if skill == 9:
        if stage == 0:
            return -n[1] * x == n[2] and -n[1] * n[0] == -n[3]
        if stage == 2:
            return x.denominator == 1 and -x / n[1] > n[0] >= -(x + 1) / n[1] and n[1] * n[2] == n[3]
        if stage == 3:
            return x / n[0] == n[1] - 1 and n[0] == n[2]
    if skill == 11:
        if stage == 1:
            return all(n[0] * (t - n[1]) == n[2] * t + x for t in (0, 1))
        if stage == 2:
            return all(n[0] * t + n[1] == n[0] * (t + x - n[0]) for t in (0, 1))
        if stage == 3:
            return n[0] * n[3] + n[1] == n[2] * n[3] + x and n[0] != n[2]
    if skill == 14:
        if stage == 0:
            return n[0] * x == n[1] * (n[2] + x)
        if stage == 1:
            return n[2] * (n[1] - x) == n[0] * (n[3] - x)
        if stage == 2:
            return n[1] * (x - n[2]) == n[3] * (x - n[0])
        if stage == 3:
            return n[0] * (n[2] + x) == n[1] * x
    if skill == 16:
        if stage == 0:
            return x * (100 - n[1]) * (100 - n[2]) == 10000 * n[0]
        if stage == 1:
            return n[0] * (100 - n[1]) * (100 - x) == 10000 * n[2]
        if stage == 2:
            return x * (100 - n[0]) * (100 - n[1]) == 10000 * (x - n[2])
        if stage == 3:
            return (n[1] - n[3]) * (100 - n[4]) / 100 - (n[1] * (100 - n[0]) / 100 - n[2]) == x
    if skill == 19:
        if stage == 0:
            return (n[0] * -n[4] - n[1]) / n[2] + x / n[3] == 0
        if stage == 1:
            u = n[0] * n[1]
            return all(n[0] * (n[1] * t - n[2]) + (x - u) == u * (t + n[3]) for t in (-1, 2))
        if stage == 2:
            return all(n[0] * t + n[1] == n[0] * (t - n[2]) + x for t in (0, 1))
        if stage == 3:
            return all(n[0] * t + n[1] == n[0] * (t - n[2]) + x + n[0] for t in n[3:])
    if skill == 21:
        if stage == 0:
            return x / n[1] == n[2] / n[4] and -n[0] / n[1] != n[3] / n[4]
        if stage == 1:
            return all((n[0] * t + x) / n[1] == t - n[2] / n[3] for t in (0, 1))
        if stage == 2:
            return n[0] / n[2] == n[3] / x and -n[1] / n[2] != n[4] / x
        if stage == 3:
            return len({(n[0] * t + n[1]) / n[2] - x * t - n[3] for t in (0, 10)}) == 1 and n[1] / n[2] != n[3]
    if skill == 23:
        if stage == 1:
            return n[0] * (-n[3]) - x == n[1] * (-n[3]) + n[2]
        if stage == 2:
            return n[0] == n[1] and -x == n[2]
        if stage == 3:
            return n[0] * -n[1] - x == n[2] and n[3] == n[0]
    if skill == 25:
        if stage == 0:
            return x > 0 and n[0] * abs(x + n[1]) == n[2] - abs(x + n[3])
        if stage == 1:
            return x.denominator == 1 and x > 0 and n[0] - x * n[1] > 0 >= n[0] - (x + 1) * n[1]
        if stage == 2:
            return x + n[0] == n[1] - x > 0
        if stage == 3:
            return n[0] + n[1] == x - n[0] > 0
    if skill == 27:
        if stage == 0:
            return x * n[3] == (n[0] + n[1]) * (100 - n[2]) / 100
        if stage == 1:
            return x > n[0] and (x + x - n[0]) * (100 - n[1]) / 100 == n[2] * n[3]
        if stage == 2:

            def each(t):
                return (t + t + n[0]) * (100 - n[1]) / 100 / n[2]

            return each(10 + x) - each(10) == n[3]
        if stage == 3:
            return x * n[2] == n[0] * (100 - n[1]) / 100 and x.denominator == 1
    raise AssertionError((skill, stage))


class VariantTests(unittest.TestCase):
    def test_discount_diagnoses_exact_and_cent_rounded_errors(self):
        for seed in range(128):
            card = make_card(16, 0, seed)
            paid, a, b = numbers(card["q"])
            added = paid * 100 / (100 - a - b)
            reapplied = paid * (1 - a / 100) * (1 - b / 100)
            for wrong, phrase in [(added, "reduced price"), (reapplied, "Divide by")]:
                for value in (wrong, round(wrong, 2), F(int(100 * wrong + F(1, 2)), 100)):
                    feedback = card["errors"][str(value)]
                    self.assertIn(phrase, feedback)
                    self.assertNotEqual(feedback, card["hint"])
                    self.assertNotEqual(str(value), card["answer"])
            self.assertNotEqual(card["errors"][str(added)], card["errors"][str(reapplied)])
        # In the role-play the first wrong submission was rounded, the next exact.
        case = make_card(16, 0, 6)
        self.assertEqual(numbers(case["q"]), [F("172.80"), 20, 10])
        self.assertIn("Adding", case["errors"][str(F("246.86"))])
        self.assertIn("Divide", case["errors"][str(F("124.416"))])
        self.assertEqual(case["answer"], "240")

    def test_basket_retries_change_the_reasoning_task(self):
        last = []
        for seed in range(128):
            card = make_card(27, 1, seed)
            gap, used, neighbors, each = numbers(card["q"])
            total = each * neighbors / (1 - used / 100)
            reason = card["reason"]
            q = reason["q"]
            options = reason["choices"]
            # Recompute from the visible quantities, independently of the generator.
            if "above the average" in q:
                self.assertEqual(numbers(q), [gap / 2])
                expected = "Each basket is equally far from the average."
            elif "gap grows" in q:
                change, = numbers(q)
                old_large = (total + gap) / 2
                new_large = (total + gap + change) / 2
                expected = rf"It gains \({new_large-old_large}\) peaches."
            elif "instead" in q:
                new_used, count = numbers(q)
                new_share = total * (1 - new_used / 100) / count
                expected = rf"\({new_share-each}\) more"
            else:
                count, = numbers(q)
                expected = rf"\({each*neighbors/count}\) peaches"
            self.assertEqual(options[reason["answer"]], expected)
            # The server regenerates an in-progress card from its seed. Retain
            # the previous key position for an already rendered response.
            prior_order = [0, 1, 2]
            random.Random(f"np11.27.1.{seed}").shuffle(prior_order)
            self.assertEqual(reason["answer"], prior_order.index(0))
            for old in last:
                self.assertNotEqual(re.sub(r"\d+", "#", old["q"]), re.sub(r"\d+", "#", q))
                self.assertNotEqual(old["hint"], reason["hint"])
                self.assertNotEqual(set(old["choices"]), set(options))
            last = (last + [reason])[-3:]

    def test_displayed_stems_and_keys(self):
        seen = set()
        for skill in SKILLS:
            for stage in range(4):
                prev = None
                for seed in range(128):
                    card = make_card(skill, stage, seed)
                    q, key = card["q"], card["answer"]
                    self.assertNotIn(q, seen)
                    seen.add(q)
                    self.assertNotIn(str(key), card["errors"])
                    self.assertTrue(card["errors"])
                    self.assertTrue(card["hint"] and card["why"])
                    if "choices" in card:
                        options = card["choices"]
                        self.assertEqual(len(set(options)), 4)
                        self.assertEqual(list(correct_options(skill, q, options)), [key], card)
                        self.assertEqual(set(card["errors"]), {str(i) for i in range(4) if i != key})
                        actual = options[key]
                    else:
                        self.assertEqual(str(F(key)), key)
                        self.assertTrue(satisfies(skill, stage, numbers(q), F(key)), card)
                        actual = key
                    self.assertNotEqual(prev, actual)
                    prev = actual
                    reason = card["reason"]
                    self.assertEqual(len(set(reason["choices"])), 3)
                    self.assertIn(reason["answer"], range(3))
                    self.assertTrue(reason["q"] and reason["why"])
                    if stage in (1, 3):
                        self.assertTrue(reason["hint"])
                        self.assertNotEqual(reason["hint"], card["hint"])
                    text = json.dumps(card, ensure_ascii=False)
                    self.assertNotIn("@", text)
                    self.assertEqual(text.count("\\("), text.count("\\)"))
                    self.assertEqual(text.count("{"), text.count("}"))
        self.assertEqual(len(seen), 4608)

    def test_replay_and_shuffle(self):
        for skill in SKILLS:
            for stage in range(4):
                forms = [make_card(skill, stage, s) for s in range(24)]
                self.assertEqual(forms[0], make_card(skill, stage, 0))
                self.assertEqual({form["reason"]["answer"] for form in forms}, {0, 1, 2})
                if "choices" in forms[0]:
                    self.assertEqual({form["answer"] for form in forms}, {0, 1, 2, 3})

    def test_bad_requests(self):
        for args in [(2, 0, 0), (14, -1, 0), (14, 4, 0), (23, 1, -1), (25, 1, 0.2)]:
            with self.assertRaises(ValueError):
                make_card(*args)


if __name__ == "__main__":
    unittest.main()
