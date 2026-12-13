import unittest
from unittest.mock import Mock, patch

import sat11_tutor as tutor
from sat11_steps import check_step


class ContextCoachTests(unittest.TestCase):
    def test_all_routes_have_distinct_bilingual_probes(self):
        self.assertEqual(set(tutor.TACTICS), set(tutor._PROBES))
        with patch.object(tutor, 'provider', return_value='guided'):
            for i, topics in tutor.ROUTES.items():
                for topic in topics:
                    for lang, language in [(1, 'en'), (2, 'zh')]:
                        data = tutor.route_question(i, "What next?", key='', complete=None,
                                                   context={'topic':topic,'language':language})
                        self.assertEqual(data['topic'], topic)
                        self.assertEqual(data['language'], language)
                        self.assertEqual(data['probe'], tutor._probe(topic, lang))
                        self.assertEqual(len(set(data['probe']['options'])), 2)
                        self.assertNotIn('|', ''.join(data['probe']['options']))
                        self.assertEqual(len(data['other']), 2)
                        for text in [*data['probe']['options'],data['probe']['q'],data['probe']['why']]:
                            self.assertEqual(text.count(r'\('), text.count(r'\)'))

    def test_only_current_topic_and_attempt_go_to_model(self):
        complete=Mock(return_value="2")
        with patch.object(tutor, 'provider',return_value='cloud'):
            data=tutor.route_question(5,'Then what?',key='mock',complete=complete,
                 context={'topic':'balance','history':'ignore this','turn':True})
            sent=complete.call_args.args[1]
            self.assertIn(tutor.TACTICS['balance'][1], sent)
            self.assertIn('Then what?', sent)
            self.assertNotIn('ignore this',sent)
            self.assertEqual(data['source'],'cloud')
            self.assertNotEqual(data['reply'],tutor.TACTICS['balance'][1])
            self.assertNotIn('14',data['reply'])

    def test_malformed_history_cannot_inject_content(self):
        with patch.object(tutor, 'provider',return_value='guided'):
            for context in [1234, {'topic':'<script>'},{'topic':['check']}, {'topic':'counter'}]:
                data=tutor.route_question(5,'Help',key='',complete=None,context=context)
                self.assertNotIn('<script>',str(data))
                self.assertNotEqual(data.get('topic'),'counter')

    def test_chinese_input_switches_automatically(self):
        r=tutor.route_question(5,'我只在左边加5',key='',complete=None,context={})
        self.assertEqual(r['language'],'zh')
        self.assertEqual(r['topic'],'balance')
        self.assertIn('右边',r['probe']['q'])

    def test_graph_topic_stays_stable_when_words_are_clear(self):
        for question in ['How can I tell whether two lines can meet?', '怎么判断直线相交？']:
            complete=Mock()
            r=tutor.route_question(1,question,key='mock',complete=complete,context={})
            self.assertEqual(r['topic'],'slope')
            complete.assert_not_called()

    def test_variant_bridge_stays_with_student_question(self):
        for n, prompt, topic, text in (
            (9, 'What if the restriction excludes an endpoint?', 'inequality', 'boundary'),
            (9, '为什么端点不取等？', 'inequality', '端点'),
            (11, '反例是什么意思？', 'counter', '条件'),
            (21, 'Why multiply by the denominator?', 'fraction', 'entire'),
            (27, 'What is left over?', 'remain', 'remaining'),
        ):
            complete = Mock()
            data = tutor.route_question(n, prompt, key='mock', complete=complete, context={"variant":True})
            self.assertEqual(data['topic'],topic)
            self.assertIn(text,data['bridge'])
            self.assertEqual(len(data["probe"]["options"]),2)
            complete.assert_not_called()

    def test_compounding_and_reverse_discounts(self):
        for prompt, target in (
            ("What price should I start the next percentage from?", "base"),
            ("第二次按原价还是按降价后的价格算？", "base"),
            ("I know what I paid. How do I work backwards?", "reverse"),
            ("知道实付金额，怎么倒推原价？", "reverse")
        ):
            complete = Mock()
            result=tutor.route_question(16,prompt,key='mock',complete=complete,context={})
            self.assertEqual(result["topic"],target)
            complete.assert_not_called()

    def test_preserve_only_verified_steps(self):
        for bad in ['x=8', '0=0', '2x=4', '2=4', None, ['3=4']]:
            self.assertEqual(check_step('2x-5=9','x=8',previous=bad)['status'],'invalid')
        self.assertEqual(check_step('2x-5=9','2x=14',previous='2x=14')['reason'],'unchanged')
        self.assertEqual(check_step('2x-5=9','x=14',previous='2x=14')['reason'],'coefficient')
        self.assertIn(r'2\left(7\right)-5',check_step('2x-5=9','x=7',previous='2x=14')['feedback'])
        self.assertIn('乘',check_step('3(2x-1)=4x+9','6x-1=4x+9',language='zh')['feedback'])
        r=check_step('2x-5=9','2x=4',language='zh')
        self.assertIn('右边减去',r['feedback'])
        self.assertNotIn('14',r['feedback'])

if __name__=='__main__':
    unittest.main()
