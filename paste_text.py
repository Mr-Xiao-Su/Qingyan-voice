"""Unicode text injection helper with a dry-run representation."""
def encode_unicode_input(text):
    if not isinstance(text,str): raise TypeError('text must be str')
    events=[]
    for ch in text:
        unit=ord(ch)
        if unit<=0xffff: units=[unit]
        else:
            v=unit-0x10000; units=[0xd800+(v>>10),0xdc00+(v&0x3ff)]
        for u in units:
            events.append({'type':'unicode','unit':u,'up':False})
            events.append({'type':'unicode','unit':u,'up':True})
    return events

def encode_paste_shortcut():
    return [
        {'vk':0x11,'up':False}, {'vk':0x56,'up':False},
        {'vk':0x56,'up':True}, {'vk':0x11,'up':True},
    ]


    import ctypes
    from ctypes import wintypes
    events=encode_unicode_input(text)
    class KEYBDINPUT(ctypes.Structure):
        _fields_=[('wVk',wintypes.WORD),('wScan',wintypes.WORD),('dwFlags',wintypes.DWORD),('time',wintypes.DWORD),('dwExtraInfo',ctypes.c_size_t)]
    class MOUSEINPUT(ctypes.Structure):
        _fields_=[('dx',wintypes.LONG),('dy',wintypes.LONG),('mouseData',wintypes.DWORD),('dwFlags',wintypes.DWORD),('time',wintypes.DWORD),('dwExtraInfo',ctypes.c_size_t)]
    class INPUTUNION(ctypes.Union): _fields_=[('ki',KEYBDINPUT),('mi',MOUSEINPUT)]
    class INPUT(ctypes.Structure): _anonymous_=('u',); _fields_=[('type',wintypes.DWORD),('u',INPUTUNION)]
    arr=(INPUT*len(events))()
    for i,e in enumerate(events):
        arr[i].type=1; arr[i].ki=KEYBDINPUT(0,e['unit'],0x0004|(0x0002 if e['up'] else 0),0,0)
    sent=ctypes.windll.user32.SendInput(len(arr),arr,ctypes.sizeof(INPUT))
    if sent!=len(arr): raise OSError('SendInput incomplete')
    return sent
