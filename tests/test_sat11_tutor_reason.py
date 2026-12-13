"""Dialogue regressions for the bilingual, reviewed SAT 1.1 coach."""
import unittest
from unittest.mock import Mock, patch

import sat11_tutor as tutor
from sat11_steps import check_step


# Original exercise numbers. Correct answers intentionally have no error label.
DISTRACTORS = {
    9: {'-28/15': 'coefficient', '14/15': 'coefficient', '-56/15': 'fraction', '18/19': 'inequality'},
    11: {'A': 'coefficient', 'B': 'counter', 'C': 'counter'},
    14: {'A': 'time', 'B': 'time', 'C': 'rate'},
    16: {'A': 'base', 'C': 'reverse', 'D': 'reverse'},
    19: {'3': 'identity', '31': 'fraction', '221': 'fraction', '-403': 'fraction'},
    21: {'14/27': 'coefficient', '14/81': 'fraction', '4/3': 'coefficient'},
    23: {'A': 'coefficient', 'B': 'coefficient', 'C': 'negative'},
    25: {'6': 'distance', '-1': 'distance', '1': 'check'},
    27: {'A': 'total', 'C': 'remain', 'D': 'split'},
}
LANGS = [('en', 'Give me a first hint.', "I'm still confused"), ('zh', '请给我一个提示。', '我还是不会')]


class ReasoningTests(unittest.TestCase):
    def setUp(self):
        provider = patch.object(tutor, 'provider', return_value='guided')
        self.provider = provider.start()
        self.addCleanup(provider.stop)
        self.complete = Mock()

    def ask(self, n, question, **context):
        return tutor.route_question(n, question, key='mock', complete=self.complete, context=context)

    def check_probe(self, result):
        probe = result['probe']
        self.assertEqual(len(set(probe['options'])), 2)
        for line in [result['reply'], probe['q'], *probe['options'], probe['why'], probe.get('hint','optional')]:
            self.assertTrue(line.strip())
            self.assertNotIn('|', line)
            self.assertEqual(line.count(r'\('), line.count(r'\)'))
        self.assertNotEqual(probe.get('hint'), probe['why'])
        return probe['q']

    def test_first_hint_on_all_30_screens_stays_with_lesson(self):
        for n in range(1,31):
            for lang, ask, _ in LANGS:
                with self.subTest(page=n, language=lang):
                    result = self.ask(n, ask, language=lang)
                    self.assertEqual(result['source'], 'reviewed')
                    self.assertIn(result['topic'], tutor.ROUTES[n])
                    self.assertEqual(result['language'], lang)
                    self.check_probe(result)
                    self.assertIn('apply',result['probe'])
                    self.assertIn('hint',result['probe'])
        self.complete.assert_not_called()

    def test_distractor_reteach_change_example_and_return_to_original(self):
        for page, answers in DISTRACTORS.items():
            for attempt, topic in answers.items():
                for lang, first, retry in LANGS:
                    with self.subTest(page=page, attempt=attempt, language=lang):
                        ctx = dict(language=lang, attempt=attempt)
                        checks = []
                        for depth in range(4):
                            result = self.ask(page, retry if depth else first, **ctx)
                            self.assertEqual(result['topic'],topic)
                            self.assertEqual(result['depth'],depth)
                            checks.append(self.check_probe(result))
                            if depth == 0:
                                handback = result['probe']['apply']
                            ctx.update(turn=True,topic=topic,depth=depth,
                                       branch=result.get('branch'),probeResult='miss')
                        self.assertEqual(len(set(checks)),4)
                        self.assertEqual(result['reply'],handback)
                        self.assertTrue(self.ask(page,retry,**ctx)['clarify'])
        self.complete.assert_not_called()

    def test_passing_a_check_means_try_again_not_mastery(self):
        for page, answers in DISTRACTORS.items():
            for lang, first, follow in LANGS:
                with self.subTest(page=page, language=lang):
                    result = self.ask(page, first, language=lang,attempt=next(iter(answers)))
                    back = self.ask(page,follow,topic=result['topic'],language=lang,turn=True,probeResult='pass')
                    self.assertEqual(back['depth'],3)
                    self.assertEqual(result['probe']['apply'],back['reply'])
                    self.assertNotEqual(result['probe']['q'],back['probe']['q'])
                    self.assertNotIn('mastered',back)
                    self.assertNotIn('correct',back)

    def test_balance_why_is_consistent_without_model_and_uses_counterfactual(self):
        for question in ('为什么要在两边都加5？','Why add 5 to both sides?', '为什么等式两侧要加上五？'):
            reply=self.ask(5, question, topic='balance',turn=False,depth=0)
            self.assertEqual(reply['source'],'reviewed')
            self.assertEqual(reply['topic'],'balance')
            first=self.check_probe(reply)
            self.assertIn('9=9',first)
            again=self.ask(5, question, topic='balance',turn=True,depth=reply['depth'])
            self.assertNotEqual(self.check_probe(again),first)
        reply=self.ask(5,'Why add 5 to both sides?',topic='undo',turn=True)
        self.assertIn('9=9',self.check_probe(reply))
        self.assertEqual(reply['probe']['options'][0],'No')
        self.complete.assert_not_called()

    def test_equation_errors_give_localized_support_for_that_step(self):
        eqs = {4:'3x+4=13',5:'2x-5=9',30:'3(2x-1)=4x+9'}
        cases = (
            (4,'x+4=13/3','scale','balance'),
            (4,'x=13-4/3','fraction','check'),
            (5,'x-5=9/2','scale','balance'),
            (5,'x=14-2','coefficient','check'),
            (30,'6x-1=4x+9','distribution','expand'),
            (30,'6x+3=4x+9','sign','expand'),
            (30,'2x=6','sign','balance'),
        )
        for page,line,reason,topic in cases:
            for lang,_,_ in LANGS:
                with self.subTest(page=page,line=line,language=lang):
                    result = check_step(eqs[page],line,previous='2x=14' if line=='x=14-2' else None,language=lang)
                    self.assertEqual(result['reason'],reason)
                    support = tutor.step_support(page,result,None)
                    self.assertEqual(support['topic'],topic)
                    self.assertIn('hint',support['probe'])
                    self.assertEqual(support,tutor.step_support(page,result,lang))
                    self.check_probe(dict(reply=result['feedback'],**support))
        for line in ('2x=14','x=7','(2x-5)/2=9/2'):
            self.assertFalse(tutor.step_support(5,check_step(eqs[5],line)))

    def test_written_math_and_current_question_outrank_a_stale_choice(self):
        cases = (
            (5,'I got 2x=9−5','balance'),
            (9,'I expanded to 2kx−n','coefficient'),
            (9,'我算出 −５６／１５','fraction'),
            (11,'I thought statement III must hold','counter'),
            (14,'19,350/5','rate'),
            (14,'I got 7 hours','time'),
            (16,'How much of the sale price is monthly rent?','table'),
            (16,'为什么不能把40%加20%？','base'),
            (19,'r(x−8)','expand'),
            (21,'Why b/3?','fraction'),
            (23,'a=6, b=−3','negative'),
            (25,'3u=42−4u','rename'),
            (27,'0.8x−1.6','split'),
        )
        for page,question,topic in cases:
            with self.subTest(page=page,text=question):
                stale = next(t for t in tutor.ROUTES[page] if t != topic)
                result = self.ask(page, question, turn=True, topic=stale, branch=0, depth=2, attempt='A')
                self.assertEqual(result['topic'],topic)
                self.assertEqual(result['depth'],0)
                self.check_probe(result)

    def test_two_timing_problems_have_different_start_points(self):
        for q in ('I got 8 hours','第一次查看在什么时候？','800','weather'):
            first = str(self.ask(13,q)).replace('{,}',',')
            for forbidden in ('19,350','24,000','12,840','930'):
                self.assertNotIn(forbidden,first)
        self.assertIn('19,350',self.ask(14,'I got 7 hours')['reply'])
        self.assertNotIn('Seven hours', self.ask(14,'14/27')['reply'])

    def test_simple_child_language_and_ambiguous_new_exercise(self):
        for question in ("I have no idea", "I don't know where to start", "我哪里算错了", "我完全不会"):
            self.assertEqual(self.ask(25,question,attempt='6')['topic'],'distance')
        self.assertEqual(self.ask(25,"I have no idea")['topic'],'rename')
        self.assertEqual(self.ask(9,"我算出来是 −５６／１５")['topic'],'fraction')
        self.provider.return_value = "cloud"
        self.complete.return_value = "0"
        data = self.ask(16,"Could we change our approach?",variant=True,topic='table',turn=True)
        self.complete.assert_called_once()
        self.assertNotIn('Glenview',str(self.complete.call_args))
        self.assertNotIn('Glenview',str(data))

    def test_variant_followups_never_reuse_the_source_problem(self):
        for n in DISTRACTORS:
            for lang,_,retry in LANGS:
                for topic in tutor.ROUTES[n]:
                    with self.subTest(page=n,language=lang,topic=topic):
                        context = dict(variant=True,language=lang,topic=topic,turn=True,branch=0,attempt='A')
                        checks = []
                        for _ in range(3):
                            result = self.ask(n,retry,**context)
                            self.assertEqual(result['bridge'],result['reply'])
                            self.assertEqual(result['topic'],topic)
                            self.assertNotIn('branch',result)
                            self.assertNotIn('steps',result)
                            self.assertNotIn('19,350',str(result))
                            self.assertNotIn('Glenview',str(result))
                            checks.append(self.check_probe(result))
                            context.update(depth=result['depth'],probeResult='miss')
                        self.assertEqual(len(set(checks)),3)

    def test_ambiguous_context_and_unrelated_questions(self):
        for attempt in (None,True,'1/0','0/0','<script>', ['A'], {'A':1}, '4'*800):
            data = self.ask(14,'weather',turn=True,topic='rate',depth='incorrect',attempt=attempt)
            self.assertTrue(data['clarify'])
            self.assertNotIn('<script>',str(data))
            self.assertEqual(self.ask(14,'Give me a first hint.',attempt=attempt)['topic'],'rate')
        self.provider.return_value = 'cloud'
        self.complete.return_value = '2'
        result = self.ask(14,'Can we try a different approach?',history='PRIVATE',attempt='PRIVATE',
                          lastReason='PRIVATE',topic='rate',turn=True)
        self.complete.assert_called_once()
        self.assertNotIn('PRIVATE',str(self.complete.call_args))
        self.assertNotIn('PRIVATE',str(result))
