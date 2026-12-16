import unittest
from paste_text import encode_unicode_input

class UnicodeInputTests(unittest.TestCase):
    def test_ascii_and_chinese_are_unicode_key_pairs(self):
        events=encode_unicode_input('A中')
        self.assertEqual(len(events),4)
        self.assertEqual(events[0],{'type':'unicode','unit':65,'up':False})
        self.assertEqual(events[-1],{'type':'unicode','unit':20013,'up':True})
    def test_astral_text_is_split_to_utf16_surrogates(self):
        events=encode_unicode_input('😀')
        self.assertEqual([e['unit'] for e in events],[0xd83d,0xd83d,0xde00,0xde00])
    def test_empty_text(self):
        self.assertEqual(encode_unicode_input(''),[])

if __name__=='__main__': unittest.main()
