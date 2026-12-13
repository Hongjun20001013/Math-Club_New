"""Run with python -m unittest tests.test_sat11_steps."""

import unittest

from sat11_steps import check_step


class LinearStepTests(unittest.TestCase):
    def check(self, candidate, expected, original="2x-5=9"):
        result = check_step(original, candidate)
        self.assertEqual(set(result), {"status", "feedback", "tex", "reason"})
        self.assertEqual(result["status"], expected, (original, candidate, result))
        self.assertTrue(result["feedback"])
        self.assertTrue(result["reason"])
        self.assertEqual(bool(result["tex"]), expected != "unsupported")
        return result

    def test_opposite_changes_are_identified_without_revealing_solution(self):
        result = self.check("2x = 4", "invalid")
        self.assertEqual(result["reason"], "unequal-change")
        self.assertIn("added 5 to the left", result["feedback"])
        self.assertIn("subtracted 5 from the right", result["feedback"])
        self.assertNotIn("7", result["feedback"])
        self.assertNotIn("14", result["feedback"])

    def test_add_then_divide_and_verify(self):
        self.check("2X − 5 = 9", "same")
        self.assertIn("divide", self.check("2x = 14", "valid")["feedback"])
        self.check("x = 14", "invalid")
        self.check("x=7", "solved", "2x=14")
        feedback = self.check("x=7", "solved")["feedback"]
        self.assertIn(r"2\left(7\right)-5=9", feedback)
        self.assertIn(r"\(9\)", feedback)
        self.check("7=x", "solved")
        self.assertEqual(self.check("x=14/2", "solved")["tex"], r"x=\frac{14}{2}")

    def test_expansion_and_variable_on_both_sides(self):
        original = "3(2x-1)=4x+9"
        for step in ("6x-3=4x+9", "2x-3=9", "2x=12", "3x=2x+6"):
            self.check(step, "valid", original)
        self.check("x=6", "solved", original)
        self.check("6x-1=4x+9", "invalid", original)
        self.check("3x=9", "valid", "3x+4=13")
        self.check("x=3", "solved", "3x+4=13")

    def test_fractional_arithmetic_and_symbols(self):
        self.check("x−5÷2=9/2", "valid")
        self.check("1/2x=3.5", "valid")
        self.check("-(-2)(x-2)=10", "valid")
        self.check("2·(x−5)=4", "valid")
        self.check("2×(x+2)=18", "valid")
        self.check("x=(3+4)/1", "solved")
        self.check("x=-.5", "solved", "-2(x+1)=-1")
        self.check("x=-1/3", "solved", "3x=-1")
        self.check("x=0.333333333333", "invalid", "3x=1")
        self.check("x=1/3", "solved", "3x=1")

    def test_identities_and_contradictions_are_never_equivalent(self):
        self.assertEqual(self.check("0=0", "invalid")["reason"], "identity")
        self.check("3x=3x", "invalid")
        self.assertEqual(self.check("2x=2x-1", "invalid")["reason"], "contradiction")
        self.check("x=0", "unsupported", "2x+1=2x+1")
        self.check("x=0", "unsupported", "2x+1=2x")

    def test_invalid_syntax_is_never_interpreted_as_code_or_markup(self):
        for bad in (
            "", None, 7, [], {}, "x", "x=", "=4", "x=1=2", "x==7", "x=1..2",
            "2x+5=1 9", "(x=7", "2x)=14", "2x+@=14", "x/0=7", "x/(1-1)=7",
            "x/x=1", "x/(x-x+1)=7", "x*x=49", "x²=49", "x^2=49", "xx=49",
            "(x-2)(x+1)=0", "x=1e200", "y=7", "x=nan", "x=1;print(2)",
            r"x=\href{a}{b}", "<img onerror=x>=7", "__import__('os')=0",
        ):
            with self.subTest(value=bad):
                self.check(bad, "unsupported")

    def test_limits_on_length_nesting_operands_and_fraction_size(self):
        for line in ("x=" + "9" * 181, "x=" + "-" * 12 + "7",
                     "x=" + "(" * 12 + "7" + ")" * 12, "x=" + "1+" * 39 + "1",
                     "x=" + "*".join(["999999999999999"] * 5), "x=" + "8" * 17):
            self.assertEqual(self.check(line, "unsupported")["reason"], "limit")

    def test_balancing_operations_preserve_exact_solution(self):
        for factor in (-7, -1, 1, 3, 11):
            for shift in (-10, 0, 5, 9):
                lhs = f"{factor}(2x-5)+({shift})"
                rhs = factor * 9 + shift
                self.check(f"{lhs}={rhs}", "valid")
                self.check(f"{lhs}={rhs+1}", "invalid")


if __name__ == "__main__":
    unittest.main()
