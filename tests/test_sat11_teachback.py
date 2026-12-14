"""Guided reasoning is evidence for coaching, never an independent mark."""
import unittest
from unittest.mock import Mock, patch

import sat11_dialogue
import sat11_tutor
from sat11_steps import check_step


class ExplainItBack(unittest.TestCase):
    def setUp(self):
        self.model=Mock(return_value='1')
        mock=patch.object(sat11_tutor,'provider',return_value='cloud')
        self.provider=mock.start()
        self.addCleanup(mock.stop)

    def chat(self, n, stage, text='?', language='en', **kw):
        out = sat11_tutor.route_question(n,text,key='fake',complete=self.model,
              context=dict(rehearse=stage,language=language,**kw))
        for k in ['grade','mastered','answer','expected','passed','proof','correct','score','attempts']:
            self.assertNotIn(k,out)
        return out

    def test_every_page_in_both_languages(self):
        for n in range(1,31):
            for lg in ('zh','en'):
                begin=self.chat(n,'begin',language=lg)
                self.assertEqual(begin['stage'],'describe')
                self.assertNotIn('reply',begin)
                self.assertIn(begin['target'],sat11_dialogue.REHEARSE)
                for k in ('ask','task','title'):
                    text=begin[k]
                    self.assertTrue(text.strip())
                    self.assertNotIn('|',text)
                    self.assertEqual(text.count(r'\('),text.count(r'\)'))
                    if lg=='zh':
                        self.assertRegex(text,'[一-鿿]')
                lost=self.chat(n,'describe','I do not know',language=lg)
                self.assertEqual(lost['stage'],'describe')
                self.assertNotEqual(lost['reply'],begin['ask'])
        self.model.assert_not_called()

    def test_exact_rehearsals_in_both_languages(self):
        # Derived independently from the prompt, including both valid orders.
        rows=[
            (5,None,'3x=11+4','3x=7'),(4,None,'36/4=x','x=32'),
            (30,None,'8x-12=20','8x-3=20'),(30,'terms','4x+1=17','10x+1=17'),
            (21,None,'15=2x-7','2x-7=5'),(6,None,'b=-4','b=14/2'),
            (19,None,'b=-8','b=-4'),(14,None,'7','3'),(16,None,'5','45'),
            (25,None,'x=-3','7'),(27,None,'60/2','12')]
        for n,issue,good,bad in rows:
            for lg in ('zh','en'):
                with self.subTest(n=n,issue=issue,lg=lg):
                    msg=self.chat(n,'show',bad,lg,issue=issue)
                    self.assertEqual(msg['stage'],'show')
                    self.assertEqual(self.chat(n,'show',good,lg,issue=issue)['stage'],'checked')
                    if lg=='zh':
                        self.assertRegex(msg['reply'],'[一-鿿]')
        self.model.assert_not_called()

    def test_same_root_does_not_demonstrate_requested_move(self):
        for n,line in [(5,'x=5'),(21,'x=11'),(30,'x=4'),(30,'4(2x-3)=20')]:
            self.assertEqual(self.chat(n,'show',line)['stage'],'show')
        for n in (5,6,30):
            for line in ['0=0','x=x','7 or 0','x=0 or x=4','<script>','7/0','0/0','1.2.4','1 = 1','b=7 or 8','9'*160]:
                self.assertEqual(self.chat(n,'show',line)['stage'],'show')
        self.model.assert_not_called()

    def test_model_cannot_award_credit_or_inject_html(self):
        for page, claim in [(5,'我只给左边加数，右边放着不动。'),
                            (30,'Only x should be multiplied by 3.')]:
            self.assertEqual(self.chat(page,'describe',claim)['stage'],'describe')
        self.model.assert_not_called()
        self.assertEqual(self.chat(5,'describe','不能只给左边加数。')['stage'],'show')
        self.model.return_value='2'
        result=self.chat(5,'describe','The left side changes.',history='PRIVATE')
        self.assertEqual(result['stage'],'describe')
        self.assertNotIn('PRIVATE',str(self.model.call_args))
        for text in ('1','0','<script>','{"passed":true}','x=7',None):
            self.model.return_value=text
            result=self.chat(5,'describe','Both sides need the same increase.')
            self.assertEqual(result['stage'],'show')
            self.assertNotIn('<script>',str(result))
        self.model.side_effect=RuntimeError
        self.assertEqual(self.chat(5,'describe','I changed only the left.')['stage'],'describe')

    def test_original_steps_distinguish_sign_and_operation(self):
        for line,reason in [('5x-3=4x+9','distribution'),('6x-3=13x','terms')]:
            res=check_step('3(2x-1)=4x+9',line)
            self.assertEqual(res['reason'],reason)
            self.assertEqual(res['status'],'invalid')
        self.assertIn('total',check_step('2x-5=9','x=2/14',previous='2x=14')['feedback'])


if __name__=='__main__':
    unittest.main()
