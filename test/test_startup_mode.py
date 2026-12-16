import unittest
from unittest.mock import Mock
import app_gui

class StartupTests(unittest.TestCase):
    def test_startup_hides_to_tray(self):
        app=Mock()
        app_gui.apply_startup_mode(app, ['--start-minimized'])
        app.hide_to_tray.assert_called_once_with()

    def test_manual_launch_shows_window(self):
        app=Mock()
        app_gui.apply_startup_mode(app, [])
        app.hide_to_tray.assert_not_called()
