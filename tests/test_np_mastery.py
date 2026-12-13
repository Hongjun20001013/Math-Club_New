"""Cross-skill and timing contracts for the five-part learning plan."""
import sqlite3
import unittest

import np_mastery as core
import sat11_evidence as service


class LearningPlan(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        service.setup(self.db)
        self.now = 1_800_000_000
        self.id = 5

    def send(self, gate=None, action="start", card=None, **extra):
        payload = dict(skill=self.id, gate=gate, action=action, **extra)
        if card:
            payload["token"] = card["token"]
        return service.update(self.db, 31, payload, now=self.now)

    def read(self):
        return service.read(self.db, 31)["skills"][str(self.id)]

    def journey(self):
        return core.journey(self.read(), self.now)

    def task(self, gate=None):
        c = self.send(gate)["card"]
        a = self.read()[gate+"_active" if gate else "active"]
        key = service.card_for(self.id, a)
        self.assertEqual(c["token"], a["token"])
        self.assertFalse(set(c) & {"seed", "hint", "answer", "why", "errors"})
        return c, key

    def solve(self, gate=None):
        c, key = self.task(gate)
        reply = self.send(gate, "check", c, value=key["answer"])
        if c["stage"] in (1, 3):
            self.assertEqual(reply["tag"], "explain")
            self.assertFalse(self.journey()["complete"])
            reply = self.send(gate, "check", reply["card"], value=key["reason"]["answer"])
        return reply["tag"]

    def test_eleven_skills_from_concept_to_week(self):
        for self.id in service.ALL_SKILLS:
            with self.subTest(skill=self.id):
                for target, gate in (("concept","concept"), ("solve",None), ("trap","trap"), ("transfer",None)):
                    self.task(gate)
                    self.assertEqual(self.journey()["target"], target)
                    self.assertEqual(self.solve(gate), "independent")
                    self.assertTrue(self.journey()["passed"][target])
                self.assertTrue(self.journey()["waiting"])
                self.assertFalse(self.journey()["complete"])
                self.now += core.DAY - 1
                self.assertEqual(self.solve(), "warmup")
                self.now += 1
                self.assertTrue(self.journey()["due"])
                self.assertEqual(self.solve(), "independent")
                self.assertEqual(self.read()["level"], 3)
                self.assertFalse(self.journey()["passed"]["recall"])
                self.now += 6 * core.DAY
                self.assertEqual(self.solve(), "independent")
                self.assertTrue(self.journey()["complete"])
                self.assertEqual(self.read()["whyPassed"], 2)
                self.assertEqual(len(set(self.read()["seen"])), 7)

    def test_guidance_and_first_miss_require_new_gate_stem(self):
        for gate in core.CHECKS:
            card, key = self.task(gate)
            for op in ["check", "hint"]:
                value = "-94252" if not card.get("choices") else (key["answer"] + 1) % len(card["choices"])
                result = self.send(gate, op, card, value=value)
                self.assertTrue(result["card"]["helped"])
                self.assertEqual(self.solve(gate), "guided")
                self.assertFalse(self.journey()["passed"][gate])
                new, private = self.task(gate)
                self.assertNotEqual(new["q"], card["q"])
                card, key = new, private
            self.assertEqual(self.solve(gate), "independent")
            self.assertTrue(self.journey()["passed"][gate])

    def test_tokens_cannot_cross_cards(self):
        c, key = self.task("concept")
        self.task("trap")
        self.task()
        for gate in ("trap",None):
            before = self.read()
            with self.assertRaises(core.PracticeError) as err:
                self.send(gate, "check", c, value=key["answer"])
            self.assertEqual(err.exception.status,409)
            self.assertEqual(before,self.read())
        self.assertEqual(self.solve("concept"),"independent")
        self.assertEqual(self.journey()["target"],"trap")

    def test_legacy_record_retains_recall_and_still_needs_two_checks(self):
        for dt in (0,0,1,6):
            self.now += core.DAY*dt
            self.solve()
        j = self.journey()
        self.assertTrue(j["passed"]["recall"])
        self.assertEqual(j["target"],"concept")
        self.assertFalse(j["complete"])
        self.solve("concept")
        self.solve("trap")
        self.assertTrue(self.journey()["complete"])
        self.send("trap","hint",self.task("trap")[0])
        self.assertFalse(self.journey()["complete"])
        self.assertFalse(self.journey()["passed"]["recall"])
        self.assertFalse(self.journey()["passed"]["trap"])
        self.assertEqual(self.read()["due"], self.now+7*core.DAY)

    def test_recalled_day_late_does_not_open_week_at_once(self):
        self.solve("concept")
        self.solve()
        self.solve("trap")
        self.solve()
        self.now += 12*core.DAY
        self.solve()
        self.assertTrue(self.journey()["waiting"])
        self.assertEqual(self.read()["due"],self.now+core.DAY)
