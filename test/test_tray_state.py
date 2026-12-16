import unittest
from tray_state import WindowTrayState

class WindowTrayStateTests(unittest.TestCase):
    def test_close_hides_instead_of_quitting_until_exit_selected(self):
        state=WindowTrayState()
        self.assertEqual(state.close_request(), 'hide')
        self.assertFalse(state.quit_requested)
        self.assertEqual(state.exit_request(), 'quit')
        self.assertTrue(state.quit_requested)

    def test_tray_open_restores_window(self):
        state=WindowTrayState()
        state.close_request()
        self.assertEqual(state.show_request(), 'show')
        self.assertFalse(state.hidden)

if __name__=='__main__': unittest.main()
