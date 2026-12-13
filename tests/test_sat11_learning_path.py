"""Cross-check SAT 1.1 coaching, smaller examples and guided repair.

No provider, account or wall clock is needed. Run from the app directory with
python3 -m unittest tests.test_sat11_learning_path
"""
import json
import sqlite3
import unittest
from unittest.mock import Mock, patch

import sat11_evidence as evidence
import sat11_reteach as reteach
import sat11_tutor as tutor


SKILLS = (9, 11, 14, 16, 19, 21, 23, 25, 27)
RETRY = {"en": "I'm still lost. Can we try a smaller step?", "zh": "我还是不懂，能再简单一点吗？"}


class CoachingPath(unittest.TestCase):
    def setUp(self):
        # Force a deterministic local fallback, even on machines with the model installed.
        provider = patch.object(tutor, "provider", return_value="guided")
        self.provider = provider.start()
        self.addCleanup(provider.stop)
        self.complete = Mock()

    def ask(self, page, question, language, **context):
        return tutor.route_question(page, question, key="fixture", complete=self.complete,
                                    context=dict(language=language, **context))

    def assert_localized(self, response, lang):
        self.assertEqual(response["language"], lang)
        check = response["probe"]
        self.assertEqual(len(check["options"]), 2)
        self.assertNotEqual(*check["options"])
        for text in (response["reply"], check["q"], check["why"], *check["options"]):
            self.assertTrue(text.strip())
            self.assertNotIn("|", text, "bilingual field separator leaked")
            self.assertEqual(text.count(r"\("), text.count(r"\)"))
            if lang == "en":
                self.assertNotRegex(text, r"[一-鿿]")
        if lang == "zh":
            for text in (response["reply"], check["q"], check["why"]):
                self.assertRegex(text, r"[一-鿿]")

    def test_competing_approaches_and_common_second_steps(self):
        for page, text, key in (
            (19, "Would plugging in 8 get rid of r?", "8-8"),
            (19, "Does the denominator apply to 12x + 28?", "12x"),
            (25, "I tried 5 minus x equals 6, what next?", "5-x=-6"),
            (27, "Matt 那一份也要乘四折吗？", "0.4[x+(x-4)]"),
        ):
            with self.subTest(page=page, text=text):
                first = self.ask(page, text, "en")
                self.assertIn(key, first["reply"])
                retry = self.ask(page, RETRY["zh"], "zh", topic=first["topic"],
                                 turn=True, branch=first["branch"])
                self.assertEqual(first["branch"], retry["branch"])
                self.assertNotEqual(first["probe"]["q"], retry["probe"]["q"])

    def test_unknown_question_can_be_clarified_without_losing_the_next_step(self):
        for n in (*SKILLS, 5):
            ask = self.ask(n, "Can you help me?", "en")
            self.assertTrue(ask["clarify"])
            choices = ask["steps"]
            self.assertEqual(len(choices), 1 + len(reteach._BRANCHES[n]))
            self.assertEqual(len({x["label"] for x in choices}), len(choices))
            for choice in choices:
                followup = self.ask(n, "Still lost", "en", turn=True,
                                    topic=choice["topic"], branch=choice["branch"])
                self.assertEqual(followup["topic"], choice["topic"])
                self.assertNotEqual(followup["probe"]["q"], choice["probe"]["q"])
            self.assertNotIn("steps", self.ask(n, "Help", "en", variant=True))

    def test_every_page_has_a_bilingual_smaller_example(self):
        for page in range(1, 31):
            source = page - 1 if page - 1 in SKILLS else page
            self.assertEqual(reteach.origin(page), source)
            for lang, request in RETRY.items():
                with self.subTest(page=page, language=lang):
                    result = self.ask(page, request, lang, turn=True)
                    self.assertTrue(result["smaller"])
                    self.assertEqual(result["source"], "reviewed")
                    self.assertIn(result["topic"], tutor.ROUTES[source])
                    self.assert_localized(result, lang)
                    if source != page:
                        self.assertEqual(result, self.ask(source, request, lang, turn=True))
        self.complete.assert_not_called()

    def test_nearby_misconceptions_get_different_checks_and_smaller_steps(self):
        # The first option is the authored key. The client shuffles it for display.
        # Verify the mathematics independently of the position of the routing rule.
        cases = (
            (5, "I want to take two away from 2x equals 14.", "算到2x=14，要减去二吗？",
             "check", r"\(\div2\)", r"\(10\div2\)"),
            (5, "Could I halve both sides first?", "能不能先除以二？",
             "balance", r"\(-5/2\)", r"\(x-3\)"),
            (9, "What does n > 1 change?", "条件 n>1 有什么用处？",
             "inequality", r"\(-4\)", r"\(-38/19\)"),
            (11, "I expanded it as ax + b. Is that right?", "我展开写成 ax 加 b，对吗？",
             "expand", "6", "6"),
            (14, "Do I use a plus sign in my model?", "列式时要写加号吗？",
             "start", r"\(24000-rt\)", "8"),
            (16, "Can I undo the cash deal by adding 20%?", "加回现金折扣的 20% 行吗？",
             "reverse", r"\(\div 0.8\)", r"\(80\div0.8\)"),
            (19, "Does the fraction bar cover 12x?", "分数线也盖住 12x 吗？",
             "expand", r"\(3x\)", "2 apples and 1 pear|2 个苹果和 1 个梨"),
            (21, "Why is c greater than three?", "c 大于 3 有什么用？",
             "cancel", r"\(1\)", "No|不能"),
            (23, "Can I compare a with the printed 2x?", "我能直接拿 a 和 2x 比较吗？",
             "coefficient", r"\(6x\)", "6"),
            (25, "Can I use one letter for both expressions?", "能否换元？",
             "rename", r"\(+4u\)", r"\(7u\)"),
            (25, "Where is the center on the number line?", "数轴上的中心在哪儿？",
             "distance", "5", "3 and 7|3 和 7"),
            (27, "What is the combined amount they brought?", "两人带来的总量怎么表示？",
             "total", r"\(x+(x-4)\)", r"\(16\)"),
            (27, "Is 60 percent eaten or left to share?", "吃掉六成，剩下的是哪一份？",
             "remain", "40%", "4"),
        )
        for page, en, zh, topic, first_key, easier_key in cases:
            for lang, question in (("en", en), ("zh", zh)):
                with self.subTest(page=page, language=lang, topic=topic):
                    first = self.ask(page, question, lang)
                    self.assertEqual(first["topic"], topic)
                    self.assertEqual(first["probe"]["options"][0], first_key)
                    self.assert_localized(first, lang)
                    retry = self.ask(page, RETRY[lang], lang, turn=True, topic=topic,
                                     branch=first["branch"])
                    self.assertTrue(retry["smaller"])
                    self.assertEqual(retry["topic"], topic)
                    self.assertNotEqual(retry["reply"], first["reply"])
                    self.assertNotEqual(retry["probe"]["q"], first["probe"]["q"])
                    self.assertEqual(retry["probe"]["options"][0], easier_key.split("|")[-1 if lang == "zh" else 0])
                    self.assert_localized(retry, lang)
        self.complete.assert_not_called()

    def test_all_registered_branches_survive_language_change_on_retry(self):
        for page, branches in reteach._BRANCHES.items():
            for branch, (_, lesson) in enumerate(branches):
                topic = lesson[0]
                with self.subTest(page=page, branch=branch, topic=topic):
                    self.assertIn(topic, tutor.ROUTES[page])
                    for lang, request in RETRY.items():
                        retry = self.ask(page, request, lang, topic=topic, turn=True, branch=branch)
                        self.assert_localized(retry, lang)
                        self.assertTrue(retry["smaller"])
                        self.assertEqual((retry["topic"], retry["branch"]), (topic, branch))
                        key = lesson[4].split("|")[-1 if lang == "zh" else 0]
                        self.assertEqual(retry["probe"]["options"][0], key)

    def test_invalid_branch_values_cannot_select_a_different_example(self):
        for page in (1, 5, 9, 25, 27, 30):
            for lang, request in RETRY.items():
                baseline = self.ask(page, request, lang, turn=True)
                for untrusted in (-1, 999999, 0.0, True, False, None, [], {"slot": 0}, "0", "<img>"):
                    with self.subTest(page=page, lang=lang, branch=untrusted):
                        data = self.ask(page, request, lang, turn=True, branch=untrusted)
                        self.assertEqual(data, baseline)

    def test_branch_only_applies_to_a_real_followup(self):
        # A new question on the same page can legitimately switch targets.
        for lang, question in (("en", "Can I halve both sides first?"), ("zh", "能先除以二吗？")):
            baseline = self.ask(5, question, lang)
            for turn in (False, True, "true", 1):
                with self.subTest(turn=turn, language=lang):
                    result = self.ask(5, question, lang, turn=turn, topic="check", branch=0)
                    self.assertEqual(result["reply"], baseline["reply"])
                    self.assertEqual(result["probe"], baseline["probe"])
            for turn in (False, "true", 1):
                result = self.ask(5, RETRY[lang], lang, turn=turn, branch=0)
                self.assertFalse(result.get("smaller"))

    def test_stale_in_range_branch_cannot_redirect_another_topic(self):
        # The old bar-renaming prompt and the later distance question are both
        # valid on this page. A stale numeric branch cannot switch back to it.
        for lang, first in (("en", "Can I use one letter for both expressions?"),
                            ("zh", "这里可以换元吗？")):
            old = self.ask(25, first, lang)
            self.assertEqual(old["topic"], "rename")
            self.assertIs(type(old["branch"]), int)
            for page in (25, 26):
                with self.subTest(page=page, lang=lang):
                    retry = self.ask(page, RETRY[lang], lang, topic="distance",
                                     branch=old["branch"], turn=True)
                    self.assertEqual(retry["topic"], "distance")
                    self.assertTrue(retry["smaller"])
                    self.assertNotIn("3u+4u", retry["probe"]["q"])
                    self.assert_localized(retry, lang)

    def test_variants_omit_authored_question_context_and_ignore_source_branch(self):
        self.provider.return_value = "cloud"
        self.complete.return_value = "1"
        for page in SKILLS:
            for lang, question in RETRY.items():
                with self.subTest(page=page, lang=lang):
                    ctx = dict(turn=True, branch=0, variant=True, history="PRIVATE_HISTORY")
                    self.assertIsNone(reteach.targeted(page, question, ctx, 2 if lang == "zh" else 1, None))
                    self.complete.reset_mock()
                    result = self.ask(page, question, lang, **ctx)
                    self.complete.assert_called_once()
                    prompt = self.complete.call_args.args[1]
                    self.assertNotIn("PRIVATE_HISTORY", prompt)
                    self.assertNotIn(reteach.SCENARIOS[page][0], prompt)
                    self.assertTrue(result["bridge"])
                    self.assertFalse(result.get("smaller"))
                    self.assertIsNone(result.get("branch"))
                    self.assert_localized(result, lang)

    def test_only_a_reviewed_choice_can_reach_the_learner(self):
        self.provider.return_value = "cloud"
        for lang, question in (("en", "Can you give a tip?"), ("zh", "可以给个提示吗？")):
            for output in ("0", "4", "-1", "1. PRIVATE_REPLY", "<b>PRIVATE_REPLY</b>",
                           None, True, 1, ["1"], {"answer": "PRIVATE_REPLY"}):
                with self.subTest(output=output, lang=lang):
                    self.complete.reset_mock()
                    self.complete.return_value = output
                    result = self.ask(14, question, lang, history="PRIVATE_HISTORY", topic="rate")
                    self.complete.assert_called_once()
                    self.assertNotIn("PRIVATE_HISTORY", self.complete.call_args.args[1])
                    self.assertNotIn("PRIVATE_REPLY", str(result))
                    self.assertEqual(result["source"], "guided")
                    self.assertEqual(result["topic"], "rate")
                    self.assert_localized(result, lang)


class GuidedRepairEvidence(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        evidence.setup(self.db)
        self.now = 1_800_000_000

    def send(self, action, **fields):
        return evidence.update(self.db, 1, dict(action=action, **fields), now=self.now)

    def state(self):
        return evidence.read(self.db, 1)

    def signal(self, page, tag, **fields):
        return self.send("signal", slide=page, tag=tag, **fields)["profile"]

    def test_repair_completion_is_per_question_and_awards_no_independent_credit(self):
        for page in SKILLS:
            with self.subTest(page=page):
                self.signal(page, "repair_start")
                self.signal(page, "repair_miss")
                done = self.signal(page, "repair_done", topic="reasoning", correct=10,
                                   proof=True, level=4, verified=True, due=0, tag_override="independent")
                ctx = done["context"][str(page)]
                self.assertTrue(ctx["corrected"])
                self.assertEqual(ctx["repairMisses"], 1)
                self.assertEqual(done["skills"], {})
                self.assertEqual(done["recent"][0]["tag"], "repair_done")
        self.assertEqual(evidence.read(self.db, 2)["context"], {})
        self.assertFalse(self.signal(9, "repair_start")["context"]["9"]["corrected"])
        repeated = self.signal(9, "repair_miss")["context"]
        self.assertEqual(repeated["9"]["repairMisses"], 2)
        self.assertTrue(repeated["11"]["corrected"])

    def test_non_source_repair_signals_roll_back_without_storing_private_data(self):
        marker = "PRIVATE_LEARNER_DETAIL"
        self.signal(9, "repair_done", topic=marker, text=marker, notes=[marker])
        before = self.state()
        self.assertNotIn(marker, json.dumps(before))
        for page in (True, 5, 10, 12, 28, 30, "9"):
            for tag in ("repair_start", "repair_miss", "repair_done"):
                with self.subTest(page=page, tag=tag):
                    with self.assertRaises(evidence.PracticeError):
                        self.signal(page, tag)
                    self.assertEqual(self.state(), before)
                    self.assertFalse(self.db.in_transaction)

    def test_repair_cannot_turn_an_assisted_variant_into_independent_credit(self):
        for page in SKILLS:
            with self.subTest(page=page):
                issued = self.send("start", skill=page)["card"]
                hinted = self.send("hint", skill=page, token=issued["token"])["card"]
                active = self.state()["skills"][str(page)]["active"]
                answer = evidence.card_for(page, active)["answer"]
                self.signal(page, "repair_done", helped=False, independent=True)
                result = self.send("check", skill=page, token=hinted["token"], value=answer)
                self.assertEqual(result["tag"], "guided")
                track = result["profile"]["skills"][str(page)]
                self.assertEqual((track["level"], track["correct"], track["guided"]), (0, 0, 1))
                self.assertFalse(track["proof"])
                fresh = self.send("start", skill=page)["card"]
                self.assertNotEqual(issued["q"], fresh["q"])
                self.assertFalse(fresh["helped"])

    def test_repair_does_not_replace_transfer_reasoning_or_unlock_recall_early(self):
        for stage in (0, 1):
            issued = self.send("start", skill=14)["card"]
            self.assertEqual(issued["stage"], stage)
            active = self.state()["skills"]["14"]["active"]
            key = evidence.card_for(14, active)
            result = self.send("check", skill=14, token=issued["token"], value=key["answer"])
            if stage == 1:
                self.assertEqual(result["tag"], "explain")
                pending = self.signal(14, "repair_done")["skills"]["14"]
                self.assertTrue(pending["needsReason"])
                self.assertEqual((pending["level"], pending["whyPassed"]), (1, 0))
                result = self.send("check", skill=14, token=result["card"]["token"],
                                   value=key["reason"]["answer"])
            self.assertEqual(result["tag"], "independent")
        before = self.state()["skills"]["14"]
        self.assertEqual(before["due"], self.now + 86400)
        self.now += 86399
        for tag in ("repair_start", "repair_miss", "repair_done"):
            self.signal(14, tag, due=0, proof=True)
        self.assertEqual(self.state()["skills"]["14"], before)
        self.assertTrue(self.send("start", skill=14)["card"]["extra"])


if __name__ == "__main__":
    unittest.main()
