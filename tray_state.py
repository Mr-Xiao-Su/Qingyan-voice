class WindowTrayState:
    def __init__(self):
        self.hidden = False
        self.quit_requested = False

    def close_request(self):
        if self.quit_requested:
            return 'quit'
        self.hidden = True
        return 'hide'

    def show_request(self):
        self.hidden = False
        return 'show'

    def exit_request(self):
        self.quit_requested = True
        return 'quit'
