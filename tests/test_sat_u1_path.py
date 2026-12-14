"""Unit-wide transfer and retrieval, using a database isolated from real accounts."""
import re
import sqlite3
import unittest
from unittest.mock import patch

from flask import Flask
import np_mastery as M
import sat11_workshop
import sat_u1_coach as coach
import sat_u1_path as path


class Connections(unittest.TestCase):
    def setUp(self):
        app = Flask('test_u1_connections')
        app.config.update(TESTING=True, SECRET_KEY='test-only')
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        coach.setup(self.db)
        sat11_workshop.setup(self.db)
        self.live = False
        path.register(app, lambda: self.db, lambda db, slug: self.live)
        self.c = app.test_client()
        self.uri = '/practice/materials/api/u1/connections?lesson='
        self.t = 200000

    def login(self, uid=1):
        with self.c.session_transaction() as s:
            s['user_id'] = uid

    def api(self, action=None, lesson=0, status=200, **kwargs):
        uri = self.uri+path.SLUGS[lesson]
        with patch.object(path, 'time') as clock:
            clock.time.return_value = self.t
            r = self.c.post(uri, json=dict(action=action, **kwargs)) if action else self.c.get(uri)
        self.assertEqual(r.status_code, status, r.data)
        self.assertIn('no-store', r.headers['Cache-Control'])
        return r.get_json()

    @staticmethod
    def answer(c):
        a,b,d,e=map(int,re.findall(r'\d+',c['q']))
        if c['stage']==0:
            return (d-a)//(b-e)
        if c['stage']==1:
            return a+b*((d-a)//(b-e))
        return next(i for i in range(a+1) if i*b+(a-i)*d>=e)

    def test_isolation_and_no_public_answer(self):
        self.api(status=401)
        self.login()
        self.assertEqual(self.c.get(self.uri+'other').status_code,400)
        c = self.api('start')['card']
        self.assertNotIn('answer', c)
        self.login(2)
        self.api('check', token=c['token'], value='1', status=409)
        self.login()
        self.live = True
        self.assertNotIn('summary',self.api())
        self.api('start',status=409)
        self.live = False
        hinted = self.api('hint',token=c['token'])['card']
        self.api('check',token=c['token'],value='0',status=409)
        r=self.api('check',token=hinted['token'],value=str(self.answer(c)))
        self.assertEqual((r['tag'],r['summary']['level']),('guided',0))
        self.assertTrue(all(l['transfer']==0 for l in r['summary']['lessons']))

    def test_transfer_and_delayed_reviews(self):
        self.login()
        for level in range(4):
            c=self.api('start',lesson=level)['card']
            self.assertEqual(c['stage'],level)
            self.assertFalse(c['extra'])
            if level==2:
                fee,rate,cap=map(int,re.findall(r'\d+',c['q']))
                answer=(cap-fee-1)//rate
            else:
                answer=self.answer(c)
            r=self.api('check',token=c['token'],value=str(answer))
            if level%2:
                reason=r['card']
                self.assertTrue(reason['reason'])
                self.assertEqual(r['summary']['level'],level)
                key='volume in each' if level==1 else 'replaces'
                idx=next(i for i,s in enumerate(reason['choices']) if key in s)
                r=self.api('check',token=reason['token'],value=idx)
            self.assertEqual(r['summary']['level'],level+1)
            if level in (1,2):
                self.assertTrue(self.api('start')['card']['extra'])
                self.t += (1 if level==1 else 6)*M.DAY
        self.assertEqual(self.api(lesson=4)['summary']['level'],4)
        self.login(2)
        self.assertEqual(self.api()['summary']['level'],0)
