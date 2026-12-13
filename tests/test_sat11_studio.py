"""Offline regression tests for the SAT 1.1 classroom and reviewed hint router."""

from copy import deepcopy
from html import unescape
import json
from pathlib import Path
import re
import unittest
from unittest.mock import Mock, patch

from sat11_chapter import SLUG, enhance_sat11
import sat11_tutor as tutor


class ChapterTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        source = Path(__file__).resolve().parents[1] / "data" / "course_materials.json"
        rows = json.loads(source.read_text(encoding="utf-8"))["materials"]
        cls.source = next(row for row in rows if row["slug"] == SLUG)
        cls.others = [row for row in rows if row["slug"] != SLUG]
        cls.lesson = enhance_sat11(deepcopy(cls.source))
        cls.slides = cls.lesson["slides"]

    def test_only_the_target_lesson_changes(self):
        self.assertTrue(self.others)
        for row in self.others:
            self.assertIs(enhance_sat11(row), row)
        original = deepcopy(self.source)
        result = enhance_sat11(original)
        self.assertEqual(original, self.source)
        self.assertNotEqual(result, original)
        self.assertEqual(enhance_sat11(result), result)

    def test_unrecognized_layout_or_answer_key_preserves_source(self):
        for mutation in ("reorder", "missing-widget", "new-key", "checkpoint"):
            with self.subTest(mutation=mutation):
                row = deepcopy(self.source)
                if mutation == "reorder":
                    row["slides"].reverse()
                elif mutation == "missing-widget":
                    row["slides"][8]["html"] = ""
                elif mutation == "new-key":
                    row["slides"][10]["correct_choice"] = "A"
                else:
                    row["checkpoint"][0]["correct"] = "A"
                self.assertIs(enhance_sat11(row), row)

    def test_classroom_positions_and_review_links(self):
        self.assertEqual(self.lesson["slide_count"], 30)
        self.assertEqual([s["index"] for s in self.slides], list(range(1, 31)))
        self.assertEqual([p["index"] for p in self.lesson["lesson_path"]], [3, 6, 13, 18])
        for old, new in zip(self.source["slides"], self.slides):
            for key in ("index", "kind", "group", "interactive", "answer_index", "question_index",
                        "inline_solution", "grid_in_answer", "correct_choice"):
                self.assertEqual(old.get(key), new.get(key), (new["index"], key))
            self.assertTrue(new["title"] and new["study_tip"] and new["html"])
            if new.get("answer_index"):
                answer = self.slides[new["answer_index"] - 1]
                self.assertEqual(answer["question_index"], new["index"])
                self.assertIn("data-cm-next-step", answer["html"])
                self.assertIn("data-cm-show-all-steps", answer["html"])
        for group in self.lesson["knowledge_map"]:
            for item in group["items"]:
                self.assertEqual(item["title"], self.slides[item["index"] - 1]["title"])

    def test_native_grading_keys_and_inline_reveals(self):
        interactive = [s["index"] for s in self.slides if s.get("interactive")]
        self.assertEqual(interactive, [5, 8, 9, 11, 14, 16, 19, 21, 23, 25, 27])
        for index in (5, 8):
            html = self.slides[index - 1]["html"]
            self.assertIn("data-cm-reveal-solution", html)
            self.assertIn("data-cm-solution-panel", html)
        mcq = {11: "D", 14: "D", 16: "B", 23: "D", 27: "B"}
        grid = {9: "-14/15", 19: "403", 21: "14/9", 25: "11"}
        for i, answer in mcq.items():
            html = self.slides[i - 1]["html"]
            self.assertIn(f'data-cm-correct="{answer}"', html)
            self.assertEqual(re.findall(r'data-choice="([A-D])"', html), list("ABCD"))
        for i, answer in grid.items():
            slide = self.slides[i - 1]
            attr = re.search(r'data-cm-accept="([^"]+)"', slide["html"])
            self.assertIsNotNone(attr)
            accepted = json.loads(unescape(attr.group(1)))
            self.assertEqual(accepted, slide["grid_in_answer"]["accept"])
            self.assertIn(answer, accepted)

    def test_checkpoint_stems_match_without_leaking_answers(self):
        checks = self.lesson["checkpoint"]
        self.assertEqual([c["slide_index"] for c in checks], [11, 14, 16, 23, 27])
        for old, new in zip(self.source["checkpoint"], checks):
            for key in ("slide_index", "answer_index", "kind", "correct", "choices"):
                self.assertEqual(old[key], new[key])
            question = self.slides[new["slide_index"] - 1]
            self.assertEqual(new["correct"], question["correct_choice"])
            self.assertIn(new["stem_html"], question["html"])
            self.assertNotIn("data-cm-correct", new["stem_html"])

    def test_hints_and_math_markup(self):
        text = json.dumps([self.slides, self.lesson["checkpoint"]]).lower()
        for phrase in ("hypotenuse", "mark known angles", "triangle or parallel-line", "time unit in the exponent"):
            self.assertNotIn(phrase, text)
        for slide in self.slides:
            if slide.get("interactive"):
                self.assertTrue(slide["strategy_hint"])
            for opening, closing in ((r"\(", r"\)"), (r"\[", r"\]")):
                self.assertEqual(slide["html"].count(opening), slide["html"].count(closing))
        self.assertIn(r"-2n\lt-2\lt-\frac{36}{19}", self.slides[9]["html"])
        self.assertIn(r"\frac{14}{9}", self.slides[21]["html"])
        self.assertIn(r"\dfrac{d-b}{a-c}", self.slides[28]["html"])


class HintRouterTests(unittest.TestCase):
    def setUp(self):
        env = patch.dict(tutor.os.environ, {"NP_DEVICE_COACH": ""})
        env.start()
        self.addCleanup(env.stop)
        fake_process = patch.object(tutor.subprocess, "run")
        self.run_device = fake_process.start()
        self.addCleanup(fake_process.stop)
        self.complete = Mock()

    def route(self, i=14, question="Do I count the first five hours?", key="test-key"):
        return tutor.route_question(i, question, key=key, complete=self.complete)

    def test_no_provider_returns_reviewed_choices_without_contact(self):
        self.assertEqual(tutor.provider(""), "guided")
        self.assertEqual(tutor.provider("test-key"), "cloud")
        result = self.route(key="")
        self.assertEqual(result["source"], "guided")
        self.assertEqual(result["choices"], [tutor.TACTICS[k][1] for k in ("time", "rate", "start")])
        self.complete.assert_not_called()
        self.run_device.assert_not_called()

    def test_every_slide_has_three_reviewed_bilingual_routes(self):
        self.assertEqual(set(tutor.ROUTES), set(range(1, 31)))
        for i, choices in tutor.ROUTES.items():
            self.assertEqual(len(set(choices)), 3)
            for n, topic in enumerate(choices, 1):
                self.complete.return_value = f" {n}\n"
                for lang, question in ((1, "How do I begin?"), (2, "请解释第一步")):
                    result = self.route(i, question)
                    self.assertEqual(result["source"], "cloud")
                    self.assertEqual(result["topic"], topic)
                    self.assertEqual(result["reply"], tutor.TACTICS[topic][lang])
                    self.assertEqual(result["alternatives"],
                                     [tutor.TACTICS[k][lang] for k in choices if k != topic])
        self.run_device.assert_not_called()

    def test_provider_error_or_untrusted_output_falls_back_locally(self):
        for output in ("", "0", "4", "1 and 2", "<b>42</b>", "3.14", RuntimeError("offline")):
            with self.subTest(output=output):
                self.complete.side_effect = output if isinstance(output, Exception) else None
                self.complete.return_value = output
                result = self.route(16, "折扣能相加吗？")
                self.assertEqual(result, dict(ok=True, source="guided",
                    choices=[tutor.TACTICS[k][2] for k in ("base", "reverse", "table")]))

    def test_explicit_claim_and_test_value_are_distinct(self):
        self.complete.return_value = "1"
        for text, route in [("我觉得 x 抵消了，所以 x 就是 0。","zero"),
                            ("I tested x=0 and x=1.","example"),
                            ("I think x must be zero.","zero")]:
            reply = tutor.route_question(1, text, teach=True, key="dummy",complete=self.complete)
            self.assertEqual(reply["topic"], route)
        self.assertEqual(self.complete.call_count, 1)
        self.assertEqual(self.route(16,"为什么我不能把两次折扣加起来，直接减掉60%？")["topic"],"base")
        self.assertEqual(self.route(14,"I found 7 hours.")["topic"],"time")

    def test_device_timeout_releases_lock_and_does_not_switch_to_cloud(self):
        with patch.dict(tutor.os.environ, {"NP_DEVICE_COACH": "/test/coach"}), \
             patch.object(tutor.os, "access", return_value=True):
            self.assertEqual(tutor.provider("test-key"), "device")
            self.run_device.side_effect = tutor.subprocess.TimeoutExpired("coach", 14)
            self.assertEqual(self.route()["source"], "guided")
            self.run_device.side_effect = None
            self.run_device.return_value = Mock(stdout="2")
            result = self.route()
            self.assertEqual((result["source"], result["topic"]), ("device", "rate"))
            self.assertEqual(result["reply"], tutor.TACTICS["rate"][1])
        self.complete.assert_not_called()


if __name__ == "__main__":
    unittest.main()
