"""Independent checks for printed equations, coaching and authenticated attempt boundaries."""
from fractions import Fraction
import json
import re
import sqlite3
import unittest
from flask import Flask

import sat11_workshop as workshop


def value(expr, x):
    ratio = re.fullmatch(r"\\frac\{(.+)\}\{([\d.]+)\}", expr)
    if ratio:
        return value(ratio[1], x)/Fraction(ratio[2])
    parent = re.fullmatch(r"(\d+)\((x[+-]\d+)\)", expr)
    if parent:
        return int(parent[1])*value(parent[2], x)
    polynomial = re.fullmatch(r"([\d.]*)x([+-][\d.]+)?", expr)
    if polynomial:
        return Fraction(polynomial[1] or 1)*x + Fraction(polynomial[2] or 0)
    # First move of the one- and two-step exercises.
    if re.fullmatch(r"[\d.x]+[+-]\d+(?:[+-]\d+)?", expr):
        last = max(expr.rfind("+"),expr.rfind("-"))
        return value(expr[:last], x) + Fraction(expr[last:])
    return Fraction(expr)


class WorkshopMath(unittest.TestCase):
    def test_thirty_two_forms_per_stage(self):
        for skill in range(1,7):
            for stage in range(4):
                for seed in range(32):
                    c = workshop.card_for(skill,dict(stage=stage,seed=seed))
                    x = Fraction(c["answer"])
                    equations = [c["q"][2:-2]] + c["lines"]
                    for line in equations:
                        lhs,rhs=line.split("=")
                        self.assertEqual(value(lhs,x),value(rhs,x),line)
                        self.assertNotEqual(value(lhs,x+1),value(rhs,x+1),line)
                    if skill==6:
                        gap,eaten,home=map(Fraction,re.findall(r"\d+(?:\.\d+)?",c["context"][0]))
                        self.assertGreater(x-gap,0)
                        self.assertEqual((x+x-gap)*(1-eaten/100)/2, home)
                    self.assertNotIn(str(x),c["errors"])
                    self.assertEqual(c["why"],c["reason"]["choices"][c["reason"]["answer"]])

    def test_delayed_credit_cannot_be_accelerated(self):
        for skill in range(1,7):
            state = workshop.empty()
            def turn(action,when,v=None):
                s = state["skills"].get(str(skill),{})
                a = s.get("active")
                token = a and a["token"]
                if a and action=="check" and v is None:
                    c=workshop.card_for(skill,a)
                    v=(c["reason"] if a["reason"] else c)["answer"]
                return workshop.practice(state,dict(action=action,skill=skill,token=token,value=v),when)
            turn("start",0)
            if skill==6:
                self.assertEqual(turn("check",0,"12")["tag"],"guided")
                turn("start",0)
            self.assertEqual(turn("check",0)["tag"],"independent")
            turn("start",1)
            self.assertTrue(turn("check",1)["card"]["reason"])
            self.assertEqual(turn("check",1)["tag"],"independent")
            row=state["skills"][str(skill)]
            day=workshop.mastery.DAY
            self.assertEqual(row["level"],2)
            self.assertTrue(turn("start",2)["card"]["extra"])
            with self.assertRaises(workshop.Error):
                turn("check",1+day)
            self.assertFalse(turn("start",1+day)["card"]["extra"])
            turn("check",1+day)
            self.assertEqual(row["level"],3)
            self.assertEqual(row["due"],1+7*day)
            turn("start",1+7*day)
            self.assertTrue(turn("check",1+7*day)["card"]["reason"])
            turn("check",1+7*day)
            self.assertEqual(row["level"],4)
            self.assertEqual(row["due"],0)


class WorkshopRoute(unittest.TestCase):
    def setUp(self):
        db=sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        self.active=None
        self.app=Flask(__name__)
        self.app.config.update(TESTING=True,SECRET_KEY="isolated-test")
        workshop.setup(db)
        workshop.register(self.app,lambda:db,lambda *_:self.active)
        self.path="/practice/materials/api/sat11/workshop"
        self.student=self.client(22)

    def client(self,n):
        client=self.app.test_client()
        with client.session_transaction() as sess:
            sess["user_id"]=n
        return client

    def post(self,action,token=None,v=None,code=200,client=None,demo=False):
        r=(client or self.student).post(self.path+("?demo=1" if demo else ""),
            json=dict(skill=4,action=action,value=v,token=token))
        self.assertEqual(r.status_code,code,r.get_json())
        self.assertIn("no-store",r.headers["Cache-Control"])
        return r.get_json()

    def test_repair_wrong_distribution(self):
        initial=self.post("start")
        first=initial["card"]["token"]
        self.assertNotIn("answer",json.dumps(initial))
        self.post("reveal",first,code=400)
        self.post("repair",first,"-6",code=400)
        miss=self.post("check",first,"5")
        self.assertIn("multiply",miss["feedback"][0])
        self.assertIn("常数项",miss["card"]["micro"][1])
        self.post("check",first,"7",code=409)
        tiny=self.post("repair",miss["card"]["token"],"-6")
        self.assertEqual(tiny["tag"],"repaired")
        self.assertNotIn("micro",tiny["card"])
        final=self.post("check",tiny["card"]["token"],"7")
        self.assertEqual(final["tag"],"guided")
        self.assertEqual(final["profile"]["levels"]["4"]["level"],0)
        fresh=self.post("start")
        self.assertNotEqual(fresh["card"]["q"],initial["card"]["q"])
        self.assertEqual(self.client(44).get(self.path).get_json()["profile"]["levels"],{})

    def test_single_hint_persists_across_tabs(self):
        begin=self.post("start")["card"]
        tap=self.post("hint",begin["token"])["card"]
        self.post("check",begin["token"],"7",code=409)
        resumed=self.post("start",client=self.client(22))["card"]
        self.assertEqual(resumed["token"],tap["token"])
        self.assertTrue(resumed["helped"])
        result=self.post("check",resumed["token"],"7")
        self.assertEqual(result["tag"],"guided")
        self.assertEqual(result["profile"]["levels"]["4"]["level"],0)

    def test_live_demo_does_not_touch_the_independent_record(self):
        normal=self.post("start")
        self.active={"id":11}
        self.post("check",normal["card"]["token"],"7",code=409)
        demo=self.post("start",demo=True)
        self.post("check",demo["card"]["token"],"7",demo=True)
        current=self.student.get(self.path).get_json()["profile"]
        self.assertEqual(current["levels"],normal["profile"]["levels"])
        self.active=None
        self.post("check",demo["card"]["token"],"7",code=409)
        self.assertEqual(self.post("check",normal["card"]["token"],"7")["tag"],"independent")
