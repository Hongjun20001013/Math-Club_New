"""Exercise SAT 1.1 practice through its transaction boundary with disposable data.

The clock below is supplied to the service, separately from untrusted request
fields. Nothing is written to classroom databases or real student profiles.
"""
import json
import sqlite3
import unittest

import sat11_evidence as service
from sat11_variants import make_card


DAY = 24 * 60 * 60
SKILLS = (9, 11, 14, 16, 19, 21, 23, 25, 27)


class EvidenceTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        service.setup(self.db)
        self.uid = 71
        self.now = 1_800_000_000

    def state(self, uid=None):
        return service.read(self.db, self.uid if uid is None else uid)

    def track(self, skill):
        return self.state()["skills"][str(skill)]

    def send(self, skill, action, card=None, *, uid=None, **fields):
        if card is not None:
            fields["token"] = card["token"]
        return service.update(
            self.db, self.uid if uid is None else uid, dict(skill=skill, action=action, **fields), now=self.now
        )

    def observe(self, skill, revision, verified=True):
        data = dict(skill=skill, revision=revision, verified=verified)
        return service.update(self.db, self.uid, data, observe=True, now=self.now)

    def rejected(self, status, fn, *args, **kwargs):
        # Failed mutations must leave the working token and evidence intact.
        before = self.state()
        with self.assertRaises(service.PracticeError) as caught:
            fn(*args, **kwargs)
        self.assertEqual(caught.exception.status, status)
        self.assertEqual(self.state(), before)
        self.assertFalse(self.db.in_transaction)

    def start(self, skill, **fields):
        result = self.send(skill, "start", **fields)
        a = self.track(skill)["active"]
        prompt = result["card"]
        private = make_card(skill, a["stage"], a["seed"])
        self.assertEqual(prompt["q"], (private["reason"] if a["reason"] else private)["q"])
        self.assertEqual(prompt["token"], a["token"])
        for key in ("answer", "hint", "why", "errors", "seed", "counters", "seen"):
            self.assertNotIn(key, prompt)
            if key != "errors":  # The profile exposes an error count, never a diagnostic key.
                self.assertNotIn(key, result["profile"]["skills"][str(skill)])
        self.assertIsInstance(result["profile"]["skills"][str(skill)]["errors"], int)
        self.assertNotIn(a["token"], json.dumps(result["profile"]))
        return prompt, private

    def solve(self, skill, card=None, key=None):
        if card is None:
            card, key = self.start(skill)
        if not card["reason"]:
            stage = self.track(skill)["level"]
            result = self.send(skill, "check", card, value=key["answer"])
            if card["stage"] not in (1, 3):
                return result
            self.assertEqual(result["tag"], "explain")
            self.assertEqual(self.track(skill)["level"], stage)
            self.assertTrue(result["card"]["stem"].startswith(card["q"]))
            self.assertTrue(result["card"]["reason"])
            self.assertNotIn("answer", result["card"])
            self.assertNotIn("why", result)
            card = result["card"]
        return self.send(skill, "check", card, value=key["reason"]["answer"])

    def wrong(self, skill, card, key):
        if card.get("choices"):
            correct = (key["reason"] if card["reason"] else key)["answer"]
            value = next(i for i in range(len(card["choices"])) if i != correct and i not in card["misses"])
        else:
            value = list(key["errors"])[card["tries"]]
        result = self.send(skill, "check", card, value=value)
        self.assertEqual(result["tag"], "reason_error" if card["reason"] else "miss")
        self.assertTrue(result["card"]["helped"])
        self.assertEqual(result["card"]["tries"], card["tries"] + 1)
        self.assertEqual(
            result["feedback"], key["reason"]["hint"] if card["reason"] else key["errors"][str(value)]
        )
        return result["card"]

    def advance(self, skill, target):
        for stage in range(target):
            if stage >= 2:
                self.now = self.track(skill)["due"]
            result = self.solve(skill)
            self.assertEqual((result["tag"], result["stage"]), ("independent", stage))

    def test_nine_skills_four_stages_and_two_reason_checks_each(self):
        self.assertEqual(tuple(service.SKILLS), SKILLS)
        start = self.now
        stems = set()
        for stage, offset in enumerate((0, 0, DAY, 7 * DAY)):
            self.now = start + offset
            for skill in SKILLS:
                with self.subTest(skill=skill, stage=stage):
                    card, key = self.start(skill)
                    self.assertFalse(card["extra"] or card["helped"] or card["reason"])
                    self.assertEqual(card["stage"], stage)
                    self.assertNotIn(card["q"], stems)
                    stems.add(card["q"])
                    result = self.solve(skill, card, key)
                    self.assertEqual(result["tag"], "independent")
                    self.assertEqual(result["why"], key["why"])
                    self.assertEqual(result["explanation"], key["reason"]["why"] if stage in (1, 3) else "")
                    progress = result["profile"]["skills"][str(skill)]
                    self.assertEqual(progress["correct"], stage + 1)
                    self.assertEqual(progress["level"], stage + 1)
                    self.assertEqual(progress["due"], (0, start + DAY, start + 7 * DAY, 0)[stage])
                    self.assertEqual(progress["whyPassed"], (0, 1, 1, 2)[stage])
                    self.assertFalse(progress["inFlight"] or progress["proof"])
        self.assertEqual(len(stems), 36)
        self.assertLessEqual(len(self.state()["recent"]), 24)
        self.assertEqual(self.state(72)["skills"], {})

    def test_two_misses_reveal_then_an_unseen_transfer_in_every_skill(self):
        for skill in SKILLS:
            with self.subTest(skill=skill):
                self.solve(skill)
                seen = set()
                for _ in range(3):
                    card, key = self.start(skill)
                    self.assertNotIn(card["q"], seen)
                    seen.add(card["q"])
                    self.assertEqual(card["stage"], 1)
                    self.assertFalse(card["helped"])
                    card = self.wrong(skill, card, key)
                    self.rejected(400, self.send, skill, "reveal", card)
                    card = self.wrong(skill, card, key)
                    result = self.send(skill, "reveal", card)
                    self.assertEqual((result["tag"], result["why"]), ("worked", key["why"]))
                    self.assertEqual(self.track(skill)["level"], 1)
                    self.assertEqual(self.track(skill)["correct"], 1)
                    self.assertEqual(self.track(skill)["due"], 0)
                    self.rejected(409, self.send, skill, "check", card, value=key["answer"])
                fresh, new_key = self.start(skill)
                self.assertNotIn(fresh["q"], seen)
                self.assertEqual(self.solve(skill, fresh, new_key)["tag"], "independent")
                self.assertEqual(self.track(skill)["guided"], 3)
                self.assertEqual(self.track(skill)["errors"], 6)
                self.assertEqual(self.track(skill)["level"], 2)

    def test_hint_survives_resume_and_invalidates_other_tab(self):
        skill = 14
        first, key = self.start(skill)
        second, _ = self.start(skill)
        self.assertEqual(first, second)
        hinted = self.send(skill, "hint", first)
        self.assertEqual(hinted["feedback"], key["hint"])
        self.assertNotEqual(first["token"], hinted["card"]["token"])
        self.rejected(409, self.send, skill, "check", second, value=key["answer"])
        resumed, _ = self.start(skill)
        self.assertTrue(resumed["hintUsed"] and resumed["helped"])
        again = self.send(skill, "hint", resumed)["card"]
        self.assertEqual(self.track(skill)["hints"], 1)
        self.assertEqual(self.solve(skill, again, key)["tag"], "guided")
        self.assertEqual(self.track(skill)["level"], 0)
        self.assertEqual(self.track(skill)["seconds"], [])
        new, _ = self.start(skill)
        self.assertNotEqual(first["q"], new["q"])
        self.assertFalse(new["helped"])

    def test_no_cross_account_or_cross_skill_token_reuse(self):
        card, key = self.start(19)
        self.start(21)
        self.send(19, "start", uid=72)
        other = self.state(72)
        self.rejected(409, self.send, 19, "check", card, value=key["answer"], uid=72)
        self.assertEqual(other, self.state(72))
        self.rejected(409, self.send, 21, "check", card, value=key["answer"])
        self.now += 43
        result = self.solve(19, card, key)
        self.assertEqual(result["seconds"], 43)
        self.rejected(409, self.send, 19, "check", card, value=key["answer"])
        self.assertEqual(self.track(19)["correct"], 1)

    def test_only_server_time_opens_both_delayed_checks(self):
        skill = 21
        self.advance(skill, 2)
        origin = self.now
        for wait, stage in ((DAY, 2), (7 * DAY, 3)):
            self.now = origin + wait - 1
            claim = dict(now=self.now + 30 * DAY, level=4, due=0, stage=stage, extra=False)
            warm, key = self.start(skill, **claim)
            self.assertTrue(warm["extra"])
            self.assertLess(warm["stage"], 2)
            self.assertEqual(self.solve(skill, warm, key)["tag"], "warmup")
            self.assertEqual(self.track(skill)["level"], stage)
            pending, key = self.start(skill)
            self.now += 1
            self.rejected(409, self.send, skill, "check", pending, value=key["answer"])
            due, key = self.start(skill)
            self.assertFalse(due["extra"])
            self.assertEqual(due["stage"], stage)
            self.assertNotEqual(due["q"], pending["q"])
            self.assertEqual(self.solve(skill, due, key)["tag"], "independent")
        self.assertEqual(self.track(skill)["correct"], 4)

    def test_reason_hints_and_wrong_explanations_are_guided(self):
        for skill in SKILLS:
            with self.subTest(skill=skill):
                self.solve(skill)
                transfer, key = self.start(skill)
                reason = self.send(skill, "check", transfer, value=key["answer"])["card"]
                self.assertTrue(reason["reason"])
                self.assertEqual(self.track(skill)["level"], 1)
                helped = self.send(skill, "hint", reason)
                self.assertEqual(helped["feedback"], key["reason"]["hint"])
                resumed, _ = self.start(skill)
                self.assertTrue(resumed["reason"] and resumed["helped"])
                self.assertEqual(self.solve(skill, resumed, key)["tag"], "guided")
                self.assertEqual(self.track(skill)["whyPassed"], 0)
                self.assertEqual(self.track(skill)["due"], 0)
                new, key = self.start(skill)
                self.assertNotEqual(transfer["q"], new["q"])
                reason = self.send(skill, "check", new, value=key["answer"])["card"]
                wrong = self.wrong(skill, reason, key)
                self.assertEqual(self.solve(skill, wrong, key)["tag"], "guided")
                self.assertEqual(self.track(skill)["reasonErrors"], 1)
                self.assertEqual(self.track(skill)["level"], 1)
                self.assertEqual(self.track(skill)["whyPassed"], 0)

    def test_missed_recall_reschedules_and_late_success_leaves_a_day(self):
        skill = 27
        self.advance(skill, 2)
        self.now += 8 * DAY
        card, key = self.start(skill)
        wrong = self.wrong(skill, card, key)
        self.assertEqual(self.solve(skill, wrong, key)["tag"], "guided")
        self.assertEqual(self.track(skill)["level"], 2)
        self.assertEqual(self.track(skill)["due"], self.now + DAY)
        self.now += DAY
        fresh, fresh_key = self.start(skill)
        self.assertNotEqual(fresh["q"], card["q"])
        self.assertEqual(self.solve(skill, fresh, fresh_key)["tag"], "independent")
        self.assertEqual(self.track(skill)["due"], self.now + DAY)
        self.now += DAY
        week, key = self.start(skill)
        reason = self.send(skill, "check", week, value=key["answer"])["card"]
        wrong = self.wrong(skill, reason, key)
        self.assertEqual(self.solve(skill, wrong, key)["tag"], "guided")
        self.assertEqual(self.track(skill)["level"], 3)
        self.assertEqual(self.track(skill)["due"], self.now + 7 * DAY)
        self.now += 7 * DAY
        new, _ = self.start(skill)
        self.assertNotEqual(new["q"], week["q"])

    def test_later_hint_or_miss_immediately_reopens_final_check(self):
        for skill, action in ((14, "hint"), (19, "miss")):
            with self.subTest(action=action):
                self.advance(skill, 4)
                self.observe(skill, self.state()["revision"])
                self.assertTrue(self.track(skill)["proof"])
                warm, key = self.start(skill)
                self.assertTrue(warm["extra"])
                if action == "hint":
                    self.send(skill, "hint", warm)
                else:
                    self.wrong(skill, warm, key)
                # No need to finish the warm-up to see new evidence.
                s = self.track(skill)
                self.assertEqual(s["level"], 3)
                self.assertEqual(s["due"], self.now + 7 * DAY)
                self.assertFalse(s["proof"])
                self.assertTrue(s["flag"])
                self.assertEqual(s["correct"], 4)
                self.now += 7 * DAY
                self.assertEqual(self.solve(skill)["tag"], "independent")
                self.assertEqual(self.track(skill)["level"], 4)
                self.assertFalse(self.track(skill)["proof"])

    def test_successful_extra_practice_preserves_verified_level_without_new_credit(self):
        self.advance(16, 4)
        self.observe(16, self.state()["revision"])
        before = self.track(16)
        for _ in range(2):
            card, key = self.start(16)
            self.assertTrue(card["extra"])
            self.assertEqual(self.solve(16, card, key)["tag"], "warmup")
        after = self.track(16)
        for prop in ("level", "correct", "due", "seconds", "proof", "whyPassed"):
            self.assertEqual(before[prop], after[prop])

    def test_teacher_proof_is_explicit_revocable_and_revision_bound(self):
        self.rejected(400, self.observe, 11, 0)
        self.advance(11, 1)
        self.rejected(400, self.observe, 11, self.state()["revision"])
        self.solve(11)
        revision = self.state()["revision"]
        self.rejected(400, self.observe, 11, revision, "true")
        self.send(11, "signal", slide=11, tag="coach", topic="counterexample")
        self.rejected(409, self.observe, 11, revision)
        result = self.observe(11, self.state()["revision"])
        self.assertTrue(result["profile"]["skills"]["11"]["proof"])
        self.rejected(409, self.observe, 11, revision, False)
        self.observe(11, self.state()["revision"], False)
        self.assertFalse(self.track(11)["proof"])
        self.assertEqual(self.track(11)["level"], 2)

    def test_no_raw_coaching_text_or_typed_answer_in_persisted_profile(self):
        private = "SAMPLE_PRIVATE_STUDENT_SENTENCE"
        self.send(5, "signal", slide=5, tag="step_error", topic="unequal-change", text=private)
        self.send(5, "signal", slide=5, tag="coach", topic=private, question=private, history=[private])
        self.assertEqual(self.state()["context"]["5"]["lastTopic"], "unequal-change")
        card, _ = self.start(14)
        self.send(14, "check", card, value="771311923/92", comment=private)
        saved = self.db.execute("SELECT state FROM sat11_evidence_v1 WHERE user_id=?", (self.uid,)).fetchone()[
            0
        ]
        self.assertNotIn(private, saved)
        self.assertNotIn("771311923", saved)
        self.assertEqual(self.state()["context"]["5"]["hints"], 1)

    def test_step_and_coach_signals_never_award_practice_credit(self):
        self.send(5, "signal", slide=5, tag="step_error", topic="unequal-change")
        self.send(5, "signal", slide=5, tag="coach", topic="balance")
        ctx = self.state()["context"]["5"]
        self.assertTrue(ctx["unresolved"])
        self.assertEqual(ctx["stepTopic"], "unequal-change")
        self.send(5, "signal", slide=5, tag="step_solved", topic="substitution")
        ctx = self.state()["context"]["5"]
        self.assertFalse(ctx["unresolved"])
        self.assertEqual((ctx["errors"], ctx["hints"]), (1, 1))
        self.assertEqual(self.state()["skills"], {})
        self.rejected(400, self.send, 14, "signal", slide=14, tag="independent")
        self.rejected(400, self.send, 14, "signal", slide=31, tag="coach")

    def test_rational_equivalence_and_unsupported_input(self):
        for raw, reduced in (
            ("−6 / 4", "-3/2"),
            ("4/-10", "-2/5"),
            ("−.50", "-1/2"),
            ("０.２５", "1/4"),
            ("0/-5", "0"),
            ("1.000000000001", "1000000000001/1000000000000"),
        ):
            self.assertEqual(service.rational(raw), reduced)
        for raw in (True, 1, None, "1/0", "1/−0", "3/4/5", "1e2", "3.", "NaN", "2x", "9" * 13, "0." + "2" * 13):
            self.assertIsNone(service.rational(raw))
        card, key = self.start(9)
        self.rejected(400, self.send, 9, "check", card, value="1/0")
        numerator, denominator = map(int, key["answer"].split("/"))
        result = self.send(9, "check", card, value=f"{2*numerator}/{2*denominator}")
        self.assertEqual(result["tag"], "independent")
        self.assertEqual(self.track(9)["errors"], 0)

    def test_no_invalid_skill_or_choice_mutations(self):
        for skill in (1, True, "9", 29):
            self.rejected(400, self.send, skill, "start")
        card, key = self.start(11)
        for invalid in (True, -1, 4, "0", None):
            self.rejected(400, self.send, 11, "check", card, value=invalid)
        wrong = self.wrong(11, card, key)
        self.rejected(400, self.send, 11, "check", wrong, value=wrong["misses"][0])


if __name__ == "__main__":
    unittest.main()
