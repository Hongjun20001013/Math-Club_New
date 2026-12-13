"""Regression tests for a learner repairing SAT 1.1 steps in either language."""
import unittest

from sat11_steps import check_step


# Independently derived roots: (13−4)/3, (9+5)/2, (9+3)/(6−4).
EQUATIONS = {4: "3x+4=13", 5: "2x-5=9", 30: "3(2x-1)=4x+9"}
ROOTS = {4: 3, 5: 7, 30: 6}


class RepairTests(unittest.TestCase):
    def expect(self, slide, line, status, reason, previous=None):
        results = []
        for lang in ("en", "zh"):
            with self.subTest(slide=slide, line=line, previous=previous, language=lang):
                row = check_step(EQUATIONS[slide], line, previous=previous, language=lang)
                self.assertEqual((row["status"], row["reason"]), (status, reason), row)
                message = row["feedback"]
                self.assertEqual(message.count(r"\("), message.count(r"\)"))
                if lang == "zh":
                    self.assertRegex(message, "[一-鿿]")
                if status != "solved":
                    self.assertNotIn("x=" + str(ROOTS[slide]), message.replace(" ", ""))
                    self.assertNotIn("Substitution gives", message)
                results.append(message)
        return results

    def test_both_distribution_omissions_and_sign_reversal(self):
        for step in ("6x−1=4x+9", "2x-3=4x+9"):
            self.expect(30, step, "invalid", "distribution")
        self.expect(30, "6x+3=4x+9", "invalid", "sign")
        self.expect(30, "6x-3=4x+9", "valid", "simplified")
        # After expansion the same difference is no longer proof of a
        # distribution mistake. Report only the observable one-sided change.
        self.expect(30, "6x+3=4x+9", "invalid", "unequal-change", "6x-3=4x+9")

    def test_combining_signed_terms(self):
        for step in ("10x-3=9", "-2x-3=9"):
            for message in self.expect(30, step, "invalid", "terms", "6x-3=4x+9"):
                self.assertIn("6x-4x", message)
        self.expect(30, "2x-3=9", "valid", "terms", "6x-3=4x+9")
        self.expect(30, "2x=6", "invalid", "sign")
        self.expect(30, "2x=6", "invalid", "unequal-change", "2x-3=9")
        self.expect(30, "2x=12", "valid", "balanced-change", "2x-3=9")

    def test_missing_division_and_miscalculation_are_distinct(self):
        for slide, prior, missed, wrong in [(4, "3x=9", "x=9", "x=4"),
                                              (5, "2x=14", "x=14", "x=8"),
                                              (30, "2x=12", "x=12", "x=5")]:
            self.expect(slide, missed, "invalid", "coefficient", prior)
            self.expect(slide, wrong, "invalid", "arithmetic", prior)
            self.expect(slide, "x=" + str(ROOTS[slide]), "solved", "substitution", prior)
        self.expect(5, "x=9+5/2", "invalid", "fraction")
        self.expect(5, "x=(9+5)/2", "solved", "substitution")

    def test_followup_questions_are_bounded_and_context_checked(self):
        for line in ("x=7 为什么不对?", "x=7 对吗？", "x=7 why is this wrong?", "x=7, is this right?"):
            self.expect(5, line, "solved", "substitution", "2x=14")
        self.expect(5, "x=8 对吗？", "invalid", "arithmetic", "2x=14")
        self.expect(5, "x=8 对吗？", "invalid", "check", "2x=16")
        self.assertIn("你写对了", check_step(EQUATIONS[5], "x=7 为什么不对?")["feedback"])
        for bad in ("x=7 or x=8?", "x=7 这和 x=9 哪个对?", "x=8 because 7", "x=7 <b>对吗？"):
            self.assertEqual(check_step(EQUATIONS[5], bad)["status"], "unsupported")

    def test_substitution_requires_actual_original_and_correct_solved_line(self):
        for slide, proof in [(4, "3(3)+4=13"), (5, "2×7−5=9"), (30, "3(2(6)-1)=4(6)+9")]:
            solved = f"x={ROOTS[slide]}"
            self.expect(slide, proof, "solved", "substitution", solved)
            self.expect(slide, proof, "invalid", "identity", "x=99")
            self.expect(slide, "0=0", "invalid", "identity", solved)
            self.expect(slide, "1=2", "invalid", "contradiction", solved)

    def test_phone_keyboard_and_incomplete_lines(self):
        self.expect(5, "２𝑥＝１４", "valid", "balanced-change")
        self.expect(5, "ｘ＝１４÷２", "solved", "substitution", "２𝑥＝１４")
        self.expect(30, "3（2𝑥−1）＝4𝑥＋9", "same", "unchanged")
        self.expect(30, "3(2x-1=4x+9", "unsupported", "parentheses")
        self.expect(4, "3x=13–", "unsupported", "incomplete")
        self.expect(5, "2x=", "unsupported", "incomplete")
        self.expect(5, "x=7²", "unsupported", "syntax")
        self.expect(5, "x=7/0", "unsupported", "zero-denominator")

    def test_repeated_step_can_point_to_next_operation(self):
        en, zh = self.expect(5, "2x=14", "same", "unchanged", "２𝑥＝１４")
        self.assertIn("Divide", en)
        self.assertIn("除以", zh)
        self.expect(5, "2x-5=9", "same", "unchanged", "2x=14")

    def test_integer_guesses_independently_checked_by_direct_substitution(self):
        for n in range(-12, 19):
            for slide, equality in [(4, 3*n+4 == 13), (5, 2*n-5 == 9), (30, 3*(2*n-1) == 4*n+9)]:
                for guess in (f"x={n}", f"{n}=x"):
                    row = check_step(EQUATIONS[slide], guess, previous="x=99")
                    self.assertEqual(row["status"], "solved" if equality else "invalid")


if __name__ == "__main__":
    unittest.main()
