import unittest
from writeback import deliver_transcript

class AutoWritebackTests(unittest.TestCase):
    def test_empty_text_does_not_activate_or_paste(self):
        calls=[]
        result=deliver_transcript('', 42,
                                  activate=lambda hwnd:(calls.append(('activate',hwnd)) or True),
                                  paste=lambda text:calls.append(('paste',text)))
        self.assertFalse(result)
        self.assertEqual(calls,[])

    def test_transcript_is_pasted_into_capture_target_without_enter(self):
        calls=[]
        deliver_transcript('你好，微信。', 42,
                          activate=lambda hwnd:(calls.append(('activate',hwnd)) or True),
                          paste=lambda text:calls.append(('paste',text)))
        self.assertEqual(calls,[('activate',42),('paste','你好，微信。')])

    def test_focus_failure_does_not_paste_to_an_unrelated_window(self):
        calls=[]
        result=deliver_transcript('识别文字', 42,
                                  activate=lambda hwnd:False,
                                  paste=lambda text:calls.append(('paste',text)))
        self.assertFalse(result)
        self.assertEqual(calls,[])
