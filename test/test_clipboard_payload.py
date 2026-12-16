import unittest
from clipboard_windows import encode_unicode_text

class ClipboardUnicodeTests(unittest.TestCase):
    def test_encodes_complete_unicode_string_with_terminator(self):
        self.assertEqual(encode_unicode_text('中文😀'), '中文😀\0'.encode('utf-16-le'))

if __name__ == '__main__':
    unittest.main()
