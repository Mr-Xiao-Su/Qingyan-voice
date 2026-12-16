import unittest
from clipboard_text import encode_paste_shortcut

class PasteShortcutTests(unittest.TestCase):
    def test_paste_is_one_ctrl_v_chord(self):
        self.assertEqual(encode_paste_shortcut(), [
            {'vk':0x11,'up':False}, {'vk':0x56,'up':False},
            {'vk':0x56,'up':True}, {'vk':0x11,'up':True},
        ])

if __name__=='__main__': unittest.main()
