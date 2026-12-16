import unittest
from writeback import deliver_transcript

class AutoPasteTests(unittest.TestCase):
    def test_text_is_pasted_after_focusing_saved_target(self):
        calls=[]
        result=deliver_transcript('你好，微信。',42,
            activate=lambda hwnd:(calls.append(('activate',hwnd)) or True),
            paste=lambda text:calls.append(('paste',text)))
        self.assertTrue(result)
        self.assertEqual(calls,[('activate',42),('paste','你好，微信。')])

    def test_focus_failure_does_not_paste(self):
        calls=[]
        result=deliver_transcript('识别文字',42,activate=lambda hwnd:False,
            paste=lambda text:calls.append(('paste',text)))
        self.assertFalse(result)
        self.assertEqual(calls,[])

    def test_missing_target_does_not_paste(self):
        calls=[]
        result=deliver_transcript('识别文字',None,activate=lambda hwnd:True,
            paste=lambda text:calls.append(('paste',text)))
        self.assertFalse(result)
        self.assertEqual(calls,[])

    def test_empty_text_does_not_activate(self):
        calls=[]
        result=deliver_transcript('',42,activate=lambda hwnd:calls.append(hwnd),paste=lambda text:None)
        self.assertFalse(result)
        self.assertEqual(calls,[])

if __name__=='__main__': unittest.main()
