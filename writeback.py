def deliver_transcript(text, target_hwnd, activate, paste):
    if not isinstance(text, str) or not text or not target_hwnd:
        return False
    if not activate(target_hwnd):
        return False
    paste(text)
    return True
