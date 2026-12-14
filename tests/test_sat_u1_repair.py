"""Cross-lesson help is a private, ungraded detour from the same question."""
import json
import sqlite3
import unittest
from unittest.mock import patch

from flask import Flask

import np_mastery as M
import sat_u1_coach as u


class Foundations(unittest.TestCase):
    def test_original_anchors_and_all_pages(self):
        expected = {2: '37', 3: '3', 4: '3', 5: '120'}
        for section, count in u.LESSONS.values():
            self.assertEqual(u.bridge(section, 1)['answer'], expected[section])
            self.assertNotEqual(u.bridge(section, 1)['q'], u.bridge(section, 3)['q'])
            for page in range(1, count + 1):
                i, _ = u.focus(section, page)
                body = u.diagnostic(section, i, page, {})
                self.assertLess(body['lesson'], section)
                self.assertIn(body['topic'], u.foundation_menu(section))
                self.assertNotIn('why', body)
                self.assertNotIn('checked', body)
                self.assertNotIn('answer', body)
        self.assertEqual(u.focus(4, 1)[1].split('|')[0], 'Does the same point satisfy both rules?')
        self.assertEqual(u.focus(5, 1)[1].split('|')[0], 'Do prices belong in a seat count?')
        self.assertEqual(u.focus(5, 3)[0], 1)

    def test_each_distractor_has_bilingual_evidence_and_real_anchor(self):
        # Calculate expected results separately from the service's choice keys.
        answers = {
            'balance': [str(19-4), str((17+3)//4)],
            'sign': [str(12//-3), str(-14//-2)],
            'replace': [str(3*2+5), str(5*0+2)],
            'fee': [str(17-14), str(12+4*2)],
            'identity': ['None', 'All real x'],
            'rate': [str(3*4), str((18-6)//4)],
            'input': [str(3*(-2)+2), str(4-2*(-3))],
            'slope': [str((1-7)//(3-1)).replace('-', '−'), '½'],
            'intercept': ['−5','(0, 6)'],
            'intersection': ['(3, 2)','(2, 4)'],
            'parallel': ['None','Infinitely many'],
            'model': ['8a + 5b',str(2*8+3*5)],
            'both': ['1','4'],
            'tickets': [str(2+3),'0'],
        }
        anchors = {1:{4,5,7,13}, 2:{5,8,14,21}, 3:{3,19,25}, 4:{4,19}}
        self.assertEqual(set(answers), set(u.FOUNDATIONS))
        for topic, keys in answers.items():
            for form, key in enumerate(keys):
                correct = []
                for v in range(3):
                    body = u.diagnostic(5, 1, 7, dict(topic=topic, round=form, value=v))
                    self.assertIn(body['slide'], anchors[body['lesson']])
                    self.assertTrue(body['guided'])
                    self.assertEqual(body['chosen'], body['options'][v])
                    for field in ('q', 'review', 'feedback', 'title'):
                        en, zh = body[field].split('|')
                        self.assertTrue(en)
                        self.assertRegex(zh, '[一-鿿]')
                    if body['checked']:
                        correct.append(body['chosen'].split('|')[0])
                    if 'follow' in body:
                        self.assertIn(body['follow'], u.foundation_menu(5))
                        self.assertNotEqual(body['follow'], topic)
                self.assertEqual(correct, [key.replace('-', '−')], (topic,form))

    def test_recommendations_are_contextual(self):
        for page, topic in [(1,'intersection'), (8,'balance'), (15,'slope'),
                            (19,'model'), (22,'identity'), (27,'input')]:
            self.assertEqual(u.recommend(4, u.focus(4,page)[0], page), topic)
        for text, topic in [('移项不会','balance'), ('how do I find a slope?', 'slope'),
                            ('交点','intersection'), ('怎么建模', 'model')]:
            self.assertEqual(u.recommend(4,2,15,text),topic)


class Detour(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        self.active = None
        self.app = Flask(__name__)
        self.app.config.update(TESTING=True,SECRET_KEY='private-test')
        u.setup(self.db)
        u.register(self.app,lambda:self.db,lambda *_:self.active,'test',None)
        self.client = self.app.test_client()
        self.slug = '1-4-systems-of-equations'
        self.path = '/practice/materials/api/u1/'+self.slug+'/coach'
        with self.client.session_transaction() as auth:
            auth['user_id'] = 42

    def post(self, action, status=200, **data):
        res = self.client.post(self.path, json={'page':15, 'skill':2, 'action':action, **data})
        self.assertEqual(res.status_code,status,res.json)
        self.assertIn('no-store',res.headers['Cache-Control'])
        return res.json

    def stored(self):
        return self.db.execute('SELECT state FROM sat_u1_coach_v1 WHERE user_id=42').fetchall()

    def test_no_credit_no_log_no_touching_workshop(self):
        a = self.post('start',gate='concept')['card']
        before = self.stored()
        for topic in u.foundation_menu(4):
            for r in (0,1):
                for v in range(3):
                    result = self.post('probe',topic=topic,round=r,value=v)
                    self.assertFalse({'profile','card','score','proof','token'} & result.keys())
        self.assertEqual(self.stored(),before)
        # The original card is still current and no answer was submitted for it.
        self.assertEqual(self.post('start',gate='concept')['card'],a)
        self.assertEqual(self.client.get(self.path).json['profile']['skills']['2']['attempts'],0)

    def test_model_selects_only_reviewed_questions(self):
        with patch.object(u.sat11_tutor,'_classify',return_value=('intersection','cloud')):
            out = self.post('ask',text='Which point works?')
            self.assertEqual(out['probe']['topic'],'intersection')
            self.assertEqual(out['source'],'cloud')
        with patch.object(u.sat11_tutor,'_classify',return_value=('<fake>','cloud')):
            out = self.post('ask',text='How do I get the slope?')
            self.assertEqual(out['probe']['topic'],'slope')
            self.assertNotIn('<fake>',str(out))
        self.assertEqual(self.post('ask',text='我完全不懂建模')['probe']['topic'],'model')
        wrong = self.post('ask',text='999',depth=2)
        self.assertFalse(wrong['checked'])
        self.assertEqual(wrong['probe']['topic'],'slope')
        self.assertEqual(self.stored(),[])

    def test_live_and_invalid_requests(self):
        for bad in [dict(topic='both'), dict(topic=['sign']), dict(round=-1),
                    dict(round=True), dict(value=True), dict(value=3), dict(page=33)]:
            self.post('probe',400,**bad)
        self.active = {'id':2}
        for action in ['probe','ask','start']:
            self.post(action,409,fresh=True)
        self.assertIsNone(self.client.get(self.path).json['profile'])
        self.active = None
        with self.client.session_transaction() as auth:
            auth.clear()
        self.post('probe',401)
        self.assertEqual(self.stored(),[])

    def test_fresh_after_error_does_not_promote_or_reuse_prompt(self):
        a = self.post('start',gate='concept')['card']
        old = self.post('check',gate='concept',token=a['token'],value='-999')['card']
        self.assertTrue(old['helped'])
        before = self.stored()
        self.post('probe',topic='slope',value=1)
        self.assertEqual(self.stored(),before)
        result = self.post('start',fresh=True)
        new = result['card']
        self.assertNotEqual(old['q'],new['q'])
        self.assertFalse(new['helped'])
        s = result['profile']['skills']['2']
        self.assertFalse(any(s['journey']['passed'].values()))
        self.assertEqual((s['guided'],s['errors']),(1,1))
        self.post('check',409,gate='concept',token=old['token'],value='1')

    @patch.object(u, 'time')
    def test_recall_after_help_keeps_original_schedule(self,clock):
        clock.time.return_value = 1000000
        def play(action,gate=None):
            a = self.post('start',gate=gate)['card']
            if action=='hint':
                return self.post('hint',gate=gate,token=a['token'])
            state = json.loads(self.stored()[0][0])
            active = state['skills']['2'][gate+'_active' if gate else 'active']
            c = u.card_for(4,2,active)
            r = self.post('check',gate=gate,token=a['token'],value=c['answer'])
            if r.get('tag')=='explain':
                r = self.post('check',token=r['card']['token'],value=c['reason']['answer'])
            self.assertEqual(r['tag'],'independent')
            return r
        for gate in ('concept',None,'trap',None):
            result = play('check',gate)
        due = result['profile']['skills']['2']['due']
        self.assertEqual(due,1000000+M.DAY)
        clock.time.return_value = due
        self.assertEqual(play('hint')['card']['stage'],2)
        self.post('probe',topic='parallel',value=1)
        result = self.post('start',fresh=True)
        self.assertTrue(result['card']['extra'])
        row = result['profile']['skills']['2']
        self.assertEqual(row['due'],due+M.DAY)
        self.assertEqual(row['level'],2)
        self.assertFalse(row['journey']['complete'])


if __name__ == '__main__':
    unittest.main()
