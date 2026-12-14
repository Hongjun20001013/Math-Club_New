"""Regression checks on the original SAT slide IDs, figures and grading keys."""
from copy import deepcopy
from fractions import Fraction as F
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import unittest
import xml.etree.ElementTree as ET

import sat_u1_content as u1


class _Markup(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.stack, self.controls = [], {}
        self.feed(source)
        self.close()
        assert not self.stack, self.stack

    def handle_starttag(self, tag, attrs):
        if tag not in ('input', 'img', 'br'):
            self.stack.append(tag)
        for key, value in attrs:
            assert '"' not in key and '<' not in key, key
            if key.startswith('data-'):
                self.controls.setdefault(key, []).append(value)

    def handle_endtag(self, tag):
        if tag not in ('input', 'img', 'br'):
            assert tag == self.stack.pop(), tag


class AlgebraPractice(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = Path(__file__).resolve().parents[1] / 'data' / 'course_materials.json'
        cls.raw = json.loads(path.read_text(encoding='utf8'))['materials']
        cls.material = {s['section']: u1.enhance(s) for s in cls.raw if s['slug'] in u1.SLUGS.values()}
        cls.questions = {(section,s['index']): s for section,m in cls.material.items()
                         for s in m['slides'] if s['kind']=='question'}

    def question(self, section, index):
        return self.questions[(section, index)]

    def test_no_changes_to_other_units_or_originals(self):
        for m in self.raw:
            if m['slug'] not in u1.SLUGS.values():
                self.assertIs(m, u1.enhance(m))
                continue
            current = self.material[m['section']]
            self.assertEqual([s['index'] for s in m['slides']], [s['index'] for s in current['slides']])
            self.assertFalse(any('u1_steps' in s for s in m['slides']))
            self.assertEqual(u1.enhance(current),current)
        self.assertEqual(139, sum(len(m['slides']) for m in self.material.values()))

    def test_changed_deck_requires_reauthoring(self):
        m=deepcopy(self.material['1.3'])
        m['slides'][9]['correct_choice']='A'
        self.assertIs(u1.enhance(m),m)
        m=deepcopy(self.material['1.5'])
        m['slides'][11]['answer_index']=20
        self.assertIs(u1.enhance(m),m)
        m=deepcopy(self.material['1.4'])
        m['slides'].pop(0)
        self.assertIs(u1.enhance(m),m)

    def test_markup_and_solutions(self):
        self.assertEqual(set(self.questions),set(u1.QUESTIONS))
        self.assertEqual(len(self.questions),39)
        self.assertEqual(39,sum(m['interactive_count'] for m in self.material.values()))
        n = 0
        for section,m in self.material.items():
            for s in m['slides']:
                if s['kind'] not in ('question','answer'):
                    continue
                with self.subTest(section=section,slide=s['index']):
                    html = s['html']
                    controls = _Markup(html).controls
                    for start,end in ((r'\(',r'\)'),(r'\[',r'\]'),('{','}')):
                        self.assertEqual(html.count(start),html.count(end))
                    if s['kind']=='question':
                        self.assertNotIn('Strategy',html)
                        self.assertNotIn('cm-slide-role',html)
                        self.assertEqual(bool('data-cm-grid-in' in controls),bool(s.get('grid_in_answer')))
                        self.assertEqual(bool('data-cm-mcq' in controls),bool(s.get('correct_choice')))
                        if s.get('answer_index'):
                            self.assertIn('data-cm-go-answer',controls)
                            partner=m['slides'][s['answer_index']-1]
                            self.assertEqual(partner['question_index'],s['index'])
                            self.assertNotIn('u1_steps',s)
                            continue
                        self.assertIn('data-u1-inline',controls)
                    n+=1
                    self.assertEqual(3,len(s['u1_steps']))
                    self.assertTrue(all(k['title'] and k['html'] for k in s['u1_steps']))
                    q=s if s['kind']=='question' else self.question(section,s['question_index'])
                    self.assertEqual(s['u1_prompt'],q['u1_prompt'])
                    if q.get('correct_choice'):
                        self.assertIn('Choice '+q['correct_choice'],s['u1_steps'][-1]['html'])
        self.assertEqual(40,n)

    def test_prompts_and_review_do_not_leak_solutions(self):
        self.assertEqual(39,len({q['u1_prompt'] for q in self.questions.values()}))
        for section,m in self.material.items():
            for item in m['checkpoint']:
                q=self.question(section,item['slide_index'])
                self.assertEqual(q['correct_choice'],item['correct'])
                controls=_Markup(item['stem_html']).controls
                self.assertNotIn('data-cm-mcq',controls)
                self.assertNotIn('cm-strategy-chip',item['stem_html'])
                self.assertEqual([c['letter'] for c in item['choices']],list('ABCD'))
                for opt in item['choices']:
                    self.assertIn(opt['text'],q['html'])

    def expect(self, section, index, answer):
        q=self.question(section,index)
        attrs=_Markup(q['html']).controls
        if isinstance(answer,str) and q.get('correct_choice'):
            self.assertEqual(q['correct_choice'],answer)
            self.assertEqual(attrs['data-cm-correct'],[answer])
            self.assertEqual(attrs['data-choice'],list('ABCD'))
            return
        candidates=json.loads(attrs['data-cm-accept'][0])
        self.assertEqual(q['grid_in_answer']['accept'],candidates)
        self.assertTrue(candidates)
        for val in candidates:
            value=val.split('=')[-1]
            self.assertEqual(value if isinstance(answer,str) else F(value),answer)

    def choose(self, section, index, true_by_choice):
        flags=list(true_by_choice)
        self.assertEqual(len(flags),4)
        self.assertEqual(sum(flags),1,(section,index,flags))
        self.expect(section,index,'ABCD'[flags.index(True)])

    def test_function_questions(self):
        # Use independent input-output differences, including the inverse cost problem.
        s='1.2'
        self.expect(s,6,(9-21)/(F(1,4)+F(3,4)))
        fahrenheit=lambda k:F(9,5)*(k-F('273.15'))+32
        self.choose(s,10,[F(v)==fahrenheit(F('282.1'))-fahrenheit(280) for v in ('3.78','35.78','487.89','519.89')])
        spring=lambda w:30+2*w
        self.assertEqual(spring(4)-spring(3),2)
        self.expect(s,12,'D')
        self.expect(s,17,'D')  # The plotted heights are verified separately.
        self.choose(s,19,[2*a+b==220 and 5*a+b==400 for a,b in ((60,100),(60,220),(80,0),(80,220))])
        hours=lambda t:100-4*t
        self.assertEqual(hours(6)-hours(5),-4)
        self.expect(s,22,'A')
        bill=lambda t:F('0.07')*(t-180)+F('62.6')
        self.choose(s,24,[F(v)==bill(290)-bill(215) for v in ('1.75','5.25','55.25','67.85')])
        postage=lambda t:F('1.5')+F('2.5')*t
        self.choose(s,26,[postage(7+x)-postage(7)==10 for x in (2,F(5,2),4,5)])
        self.choose(s,28,[2*a+b==150 and 6*a+b==390 for a,b in ((80,150),(80,30),(60,30),(60,150))])
        self.choose(s,30,[all(a*w+b==2100-(900+3*150+(w-3)*200) for w in (4,5,6))
                          for a,b in ((-200,1200),(200,-150),(-200,1350),(-200,2100))])

    def test_two_variable_lines(self):
        s='1.3'
        self.expect(s,6,15-10)
        a,b=F(-31,7),F(-31,2)
        self.choose(s,10,[v*a==b for v in (F(-7,2),F(-2,7),F(2,7),F(7,2))])
        self.choose(s,17,[b+14==2 and -8/4+b+14==0 for b in (-12,16,2,-14)])
        self.expect(s,21,(8*3+2)-2)
        self.expect(s,23,-1/F(-8,4))
        self.expect(s,27,3*F(15-10,25-15))
        self.assertEqual(7*6-2*5,32)  # 6 sheets for 5 students
        self.expect(s,30,'C')
        self.choose(s,32,[F(1,2)*a==-1 and -2*a+b==4 for a,b in ((-2,0),(-2,4),(2,8),(-2,2))])
        self.assertEqual(3*4+4*(-3),0)
        self.expect(s,34,'B')
        self.expect(s,36,(3+(11-7)//2)+(7+2*(12-3)))
        # Perpendicularity can also be tested as a dot product of normals.
        a,b=7,-5
        self.choose(s,38,[u*v+w*z==0 for u,w,v,z in ((10,7,a,-2*b),(10,7,a,2*b),(10,7,2*a,b),(5,-7,a,b))])

    def test_systems(self):
        s='1.4'
        self.expect(s,8,(F('9.5')+F('-3.5'))/4)
        for n,u,v,c,choices in (
            (10,2,3,7,lambda r: [(r/5+7,-r/5+35),((7-3*r)/2,r),(r,(2*r+7)/3),(r,(7-3*r)/2)]),
            (26,3,-2,6,lambda r: [(r,3*r/2-3),((2*r-6)/3,r),(r,3*r/2-6),((r-6)/2,r)]),
            (28,4,1,10,lambda r: [(r,10-4*r),((r-10)/4,r),(r,4*r+10),(r,(10-r)/4)]),
        ):
            self.choose(s,n,[all(u*x+v*y==c for x,y in pts) for pts in zip(*(choices(F(r)) for r in (-2,0,5)))])
        def parallel(l1,l2):
            a,b,c=l1
            d,e,f=l2
            return a*e==b*d and (a*f!=c*d or b*f!=c*e)
        self.expect(s,15,next(p for p in range(-12,13) if parallel((-F(1,4),3,F(2,3)),(F(1,2),-p,3))))
        self.expect(s,17,next(t for t in range(-12,13) if parallel((4,-16,2),(-2,t,F(1,2)))))
        self.choose(s,22,[v==F(4,3) for v in (F(1,12),F(1,3),F(4,3),3)])
        self.choose(s,24,[parallel((4*b,6,9),(3,2,8)) for b in (F(3,2),F(4,9),F(9,4),F(9,2))])
        self.choose(s,30,[parallel((-15,672,32),(-5,2*m,-8)) for m in (28,56,112,224)])

    def test_inequalities(self):
        s='1.5'
        for n,predicate in (
            (12,lambda x,y:-2*x-1<=y<=x+7),
            (25,lambda x,y:y>7*x-19),
            (27,lambda x,y:x+2<y<-4*x-1),
            (31,lambda x,y:-2*x+1<y<=F(1,2)*x+3),
        ):
            q=self.question(s,n)
            pts=re.findall(r'\\\(\((-?\d+),\s*(-?\d+)\)\\\)',q['html'])
            self.choose(s,n,[predicate(int(x),int(y)) for x,y in pts])
        values=list(map(int,re.findall(r'<td>(\d+)</td>',self.question(s,14)['html'])))
        self.choose(s,14,[all(y<6*x+2 for x,y in zip([3,5,7],values[j::4])) for j in range(4)])
        self.choose(s,18,[all(((cost*d+620*t<=30000 and d>=ratio*t)==(735*d+620*t<=30000 and d>=2*t))
                             for d,t in [(2,1),(1,2),(38,2)]) for cost,ratio in ((735,2),(735,F(1,2)),(1470,2),(1470,F(1,2)))])
        self.choose(s,20,[all((p>a)==(100*(p+36)>20*300) for p in range(151)) for a in (F(264,5),F(336,5),96,24)])
        self.choose(s,22,[all(fn(x)==(6+x>12 and 6+12>x and 12+x>6) for x in range(1,21))
                          for fn in (lambda x:x<18,lambda x:x>=18,lambda x:6<x<18,lambda x:x<6 or x>18)])
        self.choose(s,29,[all(120<=fn(y)<=135 for y in (1680,1890))
                          for fn in (lambda y:y+14,lambda y:y-14,lambda y:14*y,lambda y:F(y,14))])

    def test_graph_points_are_on_their_coordinates(self):
        for s,x0,y0,dx,dy,expected in [
            ('1.2',47,191,32,46,[(0,0),(2,2),(4,2),(10,3)]),
            ('1.3',148,160,22,22,[(0,2),(8,0)]),
        ]:
            raw=self.question(s,17)['html']
            svg=ET.fromstring(raw[raw.index('<svg'):raw.index('</svg>')+6])
            self.assertEqual(svg.attrib['role'],'img')
            dots=svg.findall('{*}circle')
            self.assertEqual([((int(d.get('cx'))-x0)/dx,(y0-int(d.get('cy')))/dy) for d in dots],expected)
            if s=='1.3':
                for value in svg.find('{*}polyline').get('points').split():
                    px,py=map(float,value.split(','))
                    self.assertEqual((y0-py)/dy,2-(px-x0)/(4*dx))


if __name__=='__main__':
    unittest.main()
