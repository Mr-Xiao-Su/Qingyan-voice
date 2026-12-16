import inspect
import unittest
import app_gui

class HotkeyMessageTests(unittest.TestCase):
    def test_application_does_not_start_global_hotkey_listener(self):
        source = inspect.getsource(app_gui.M4VoiceApp.__init__)
        self.assertNotIn('hotkey_listener', source)

    def test_application_does_not_register_or_advertise_f8(self):
        source = inspect.getsource(app_gui)
        self.assertNotIn('RegisterHotKey', source)
        self.assertNotIn('F8', source)

if __name__ == '__main__': unittest.main()
