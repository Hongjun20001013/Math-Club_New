"""Check the original prompts, generated algebra, and evidence boundaries."""
import sqlite3
import unittest
from fractions import Fraction as F
from unittest.mock import patch

from flask import Flask
import np_mastery as M
import sat_u1_coach as u


class MathChecks(unittest.TestCase):
    def test_every_slide_has_bilingual_probe(self):
        self.assertEqual(sum(count for _,count in u.LESSONS.values()),139)
        for unit,count in u.LESSONS.values():
            for page in range(1,count+1):
                i,lead=u.focus(unit,page)
                b=u.bridge(unit,page)
                self.assertTrue(i in range(1,5))
                for prompt in (lead,b['q'],b['hint']):
                    en,zh=prompt.split('|')
                    self.assertTrue(en.strip())
                    self.assertRegex(zh,'[一-鿿]')
                self.assertEqual(M.rational(b['answer']),b['answer'])
                lost=u.guided(unit,i,page,'我还是完全不会',0,'',None)
                self.assertEqual(lost['reply'],b['q'])
                self.assertNotEqual(u.guided(unit,i,page,'还是看不懂',2,'',None)['reply'],b['q'])
                solved=u.guided(unit,i,page,b['answer'],2,'',None)
                self.assertTrue(solved['checked'])
                self.assertFalse(any(key in solved for key in ('grade','mastered','proof','level','score')))
                self.assertFalse(u.guided(unit,i,page,'99999999',2,'',None)['checked'])

    def test_topic_classifier_never_supplies_feedback(self):
        with patch.object(u.sat11_tutor,'_classify',return_value=('2','cloud')):
            self.assertEqual(u.guided(2,1,1,'How do slopes compare?',0,'fake',None)['skill'],2)
        with patch.object(u.sat11_tutor,'_classify',return_value=('<b>passed</b>','cloud')):
            out=u.guided(5,3,31,'How do I check a point?',0,'fake',None)
            self.assertEqual(out['skill'],3)
            self.assertNotIn('passed',str(out))

    def test_algebra(self):
        for guided in (False,True):
            for seed in range(24):
                n=seed*2+3+int(guided)
                m=2+seed%4
                b=n+4
                y=m*n+b
                # Alternative formulations. For sign and bound checks, verify
                # the submitted endpoint and exclude the next candidate.
                expected={
                    21:[y,F(y-b,m),b-m*n,2*m+4,b,b+2*m],
                    22:[F(m*n,m),F(-3*n,3),F(n,2),y,m,n],
                    23:[b,y-m*n,b,F(3*(b+m)-(b+3*m),2),b,b],
                    24:[y-b,F(m*n,m),y-b,y,m,m*n],
                    31:[b,F(-m,2),F(2*b,m),y-m*n,2*b,F(-m,2)],
                    32:[b+n,b-n,b-n,b-m*n,m,m],
                    33:[F(-1,n),F(2,n),F(1,n),1+2*n,n,F(-1,n)],
                    34:[b,n,F(m*n+3*b,m),b,m*n,b],
                    41:[F((n+b)+(b-n),2),F((n+b)-(b-n),2),n,n,2*b,b],
                    42:[0,1,0,n,n,0],
                    43:[F((2*n+5*b)-2*(n+b),3),n,b,5*b,2*(n+b),3],
                    44:[2*n,3*n,4*n,4,2*n,2*n],
                    51:[n+1,n,n-1,n+1,n,n+1],
                    52:[m+b-1,b-m+1,2*m+b,n-1,b,b-1],
                    53:[n+1,2*m+b-1,len(range(n,b)),len(range(n+m+1,b+2*m+1)),b,b-1],
                    54:[n,n+1,n,n,y-b,n],
                }
                for k,answers in expected.items():
                    for j,result in enumerate(answers):
                        c=u.card_for(k//10,k%10,dict(stage=j,seed=seed,guided=guided))
                        self.assertEqual(F(c['answer']),result,(k,j,seed))
                        self.assertNotIn(c['answer'],c['errors'])
                        self.assertEqual(c['q'].count('|'),1)
                        self.assertEqual(c['q'].count(r'\('),c['q'].count(r'\)'))
                        r=c['reason']
                        self.assertEqual(r['choices'][r['answer']],r['why'])
                        self.assertEqual(len(set(r['choices'])),3)
                self.assertTrue(-m*(n+1)<-m*n<=-m*n)
                self.assertTrue(b-2*n>=b-2*n>b-2*(n+1))
                self.assertTrue(-3*(n-1)>-3*n)
                self.assertTrue(m*n<=m*n+1<m*(n+1))
                self.assertTrue(m*(n+1)<m*(n+2))

    def test_independent_milestones_across_all_skills(self):
        for section in range(2,6):
            for i in range(1,5):
                state=u.empty()
                generate=lambda skill,a:u.card_for(section,skill,a)
                def turn(action,t,gate=None,pass_reason=True):
                    s=state['skills'].get(str(i),{})
                    a=s.get(gate+'_active' if gate else 'active')
                    d=dict(action=action,gate=gate,skill=i)
                    if a:
                        c=generate(i,a)
                        correct=(c['reason'] if a['reason'] else c)['answer']
                        d.update(token=a['token'],value=correct if pass_reason else (correct+1)%3)
                    return M.practice(state,d,t,range(1,5),generate)
                for j,gate in enumerate(('concept',None,'trap',None,None,None)):
                    t=(0,0,0,0,M.DAY,7*M.DAY)[j]
                    card=turn('start',t,gate)['card']
                    self.assertFalse(card['extra'])
                    self.assertNotIn('answer',card)
                    result=turn('check',t,gate)
                    if j in (3,5):
                        self.assertEqual(result['tag'],'explain')
                        result=turn('check',t)
                    self.assertEqual(result['tag'],'independent')
                    summary=u.profile(state,t)['skills'][i]
                    self.assertEqual(summary['journey']['complete'],j==5)
                    if j in (3,4):
                        self.assertTrue(turn('start',t+1)['card']['extra'])
                        self.assertEqual(turn('check',t+1)['tag'],'warmup')


class AccessChecks(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        self.active=None
        app=Flask(__name__)
        app.config.update(TESTING=True,SECRET_KEY='u1-test-only')
        u.setup(self.db)
        u.register(app,lambda:self.db,lambda *_:self.active,'',None)
        self.client=app.test_client()
        self.paths=['/practice/materials/api/u1/'+slug+'/coach' for slug in u.LESSONS]
        self.path=self.paths[0]
        self.assertEqual(self.client.get(self.path).status_code,401)
        with self.client.session_transaction() as ss:
            ss['user_id']=1

    def post(self,action='start',status=200,**data):
        r=self.client.post(self.path,json=dict(page=10,skill=4,action=action,**data))
        self.assertEqual(r.status_code,status,str(r.json))
        self.assertIn('no-store',r.headers['Cache-Control'])
        return r.json

    def test_account_lesson_and_hint_isolation(self):
        for path in self.paths:
            self.assertEqual(self.client.get(path).json['profile']['revision'],0)
        card=self.post(gate='concept')['card']
        reply=self.post('hint',gate='concept',token=card['token'])
        self.assertTrue(reply['card']['helped'])
        self.post('check',gate='concept',token=card['token'],value='4',status=409)
        for path in self.paths[1:]:
            self.assertEqual(self.client.get(path).json['profile']['revision'],0)
        with self.client.session_transaction() as ss:
            ss['user_id']=2
        self.assertEqual(self.client.get(self.path).json['profile']['revision'],0)

    def test_lesson_probe_and_demo_do_not_promote(self):
        q=self.post(guided=True)['card']
        self.assertIn('thermometer',q['q'])
        self.assertNotIn('answer',q)
        worked=self.post('check',token=q['token'],gate=q['gate'],value='2',guided=True)
        self.assertTrue(worked['guided'])
        self.assertNotIn('profile',worked)
        self.assertEqual(self.client.get(self.path).json['profile']['revision'],0)
        self.active={'id':5}
        self.assertIsNone(self.client.get(self.path).json['profile'])
        self.post(status=409)
        self.post('ask',text='help',status=409)
        q=self.post(demo=True)['card']
        self.assertNotIn('answer',q)
        self.active=None
        self.post('check',value='2',token=q['token'],status=409)
        self.assertEqual(self.client.get(self.path).json['profile']['revision'],0)


if __name__=='__main__':
    unittest.main()
