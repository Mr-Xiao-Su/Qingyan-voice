from __future__ import annotations
import ctypes
import json
import os
import queue
import shutil
import subprocess
import sys
import threading
import tkinter as tk
from ctypes import wintypes
from pathlib import Path
from tkinter import ttk, messagebox
import pystray
from PIL import Image, ImageDraw
from tray_state import WindowTrayState

ROOT = Path(sys.executable).resolve().parent if getattr(sys, 'frozen', False) else Path(__file__).resolve().parent
BUNDLE_ROOT = ROOT
LOCAL_NODE = BUNDLE_ROOT / 'runtime' / 'node' / 'node.exe'
NODE = str(LOCAL_NODE) if LOCAL_NODE.exists() else (shutil.which('node') or shutil.which('node.exe'))
if not NODE:
    for candidate in (
        Path(os.environ.get('ProgramFiles', 'C:/Program Files')) / 'nodejs' / 'node.exe',
        Path(os.environ.get('LOCALAPPDATA', '')) / 'Programs' / 'nodejs' / 'node.exe',
    ):
        if candidate.exists():
            NODE = str(candidate)
            break
if not NODE:
    raise RuntimeError('Node.js not found. Use the bundled portable launcher or install Node.js.')
USER32 = ctypes.WinDLL('user32', use_last_error=True)
USER32.GetForegroundWindow.argtypes = ()
USER32.GetForegroundWindow.restype = wintypes.HWND
USER32.IsWindow.argtypes = (wintypes.HWND,)
USER32.IsWindow.restype = wintypes.BOOL
USER32.IsIconic.argtypes = (wintypes.HWND,)
USER32.IsIconic.restype = wintypes.BOOL
USER32.BringWindowToTop.argtypes = (wintypes.HWND,)
USER32.BringWindowToTop.restype = wintypes.BOOL
USER32.AttachThreadInput.argtypes = (wintypes.DWORD, wintypes.DWORD, wintypes.BOOL)
USER32.AttachThreadInput.restype = wintypes.BOOL
USER32.GetWindowThreadProcessId.argtypes = (wintypes.HWND, ctypes.POINTER(wintypes.DWORD))
USER32.GetWindowThreadProcessId.restype = wintypes.DWORD
USER32.ShowWindow.argtypes = (wintypes.HWND, ctypes.c_int)
USER32.ShowWindow.restype = wintypes.BOOL
USER32.SetForegroundWindow.argtypes = (wintypes.HWND,)
USER32.SetForegroundWindow.restype = wintypes.BOOL
USER32.PostThreadMessageW.argtypes = (wintypes.DWORD, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM)
USER32.PostThreadMessageW.restype = wintypes.BOOL
KERNEL32 = ctypes.WinDLL('kernel32', use_last_error=True)
KERNEL32.GetCurrentThreadId.argtypes = ()
KERNEL32.GetCurrentThreadId.restype = wintypes.DWORD
class M4VoiceApp:
    def __init__(self, root):
        self.root = root
        self.root.title('轻言 · 离线语音输入')
        self.root.iconbitmap(str(ROOT / 'design' / 'qingyan.ico'))
        self.root.geometry('540x430')
        self.root.minsize(470, 360)
        self.messages = queue.Queue()
        self.tray_state = WindowTrayState()
        self.tray_icon = None
        self.current_target = None

        self.process = subprocess.Popen(
            [NODE, str(ROOT / 'm4_service_worker_v2.js')], cwd=str(ROOT),
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, encoding='utf-8', errors='replace', bufsize=1,
            creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        threading.Thread(target=self._read_service, daemon=True).start()

        self._build_ui()
        self.root.after(70, self._poll_messages)
        self._start_tray()
        self.root.protocol('WM_DELETE_WINDOW', self.close)

    @staticmethod
    def _make_tray_image():
        return Image.open(ROOT / 'design' / 'qingyan-icon-concept.png').convert('RGBA').resize((64,64))

    def _start_tray(self):
        menu = pystray.Menu(
            pystray.MenuItem('打开 轻言 · 离线语音输入', lambda icon, item: self.root.after(0, self.show_window), default=True),
            pystray.MenuItem('退出', lambda icon, item: self.root.after(0, self.exit_app)),
        )
        self.tray_icon = pystray.Icon('M4OfflineVoiceInput', self._make_tray_image(), '轻言 · 离线语音输入', menu)
        threading.Thread(target=self.tray_icon.run, daemon=True).start()

    def show_window(self):
        self.tray_state.show_request()
        self.root.deiconify()
        self.root.lift()

    def hide_to_tray(self):
        self.tray_state.close_request()
        self.root.withdraw()

    def exit_app(self):
        self.tray_state.exit_request()
        self.close()

    def _build_ui(self):
        frame = ttk.Frame(self.root, padding=16)
        frame.pack(fill='both', expand=True)
        ttk.Label(frame, text='轻言 · 离线语音输入', font=('Microsoft YaHei UI', 15, 'bold')).pack(anchor='w')
        ttk.Label(frame, text='按住 M4 语音键，或在 KB6 上按住 Fn + 小键盘 0 说话；松开后识别。', wraplength=500).pack(anchor='w', pady=(5, 12))
        self.status = tk.StringVar(value='正在连接咪鼠设备…')
        self.battery_status = tk.StringVar(value='设备电量读取中…')
        ttk.Label(frame, textvariable=self.battery_status, foreground='#555555', wraplength=500).pack(anchor='w', pady=(0, 8))
        ttk.Label(frame, textvariable=self.status, foreground='#176b43', wraplength=500).pack(anchor='w', pady=(0, 8))
        ttk.Label(frame, text='识别结果（会自动输入到录音前的窗口，可继续检查或编辑）：').pack(anchor='w')
        self.text = tk.Text(frame, height=9, wrap='word', undo=True, font=('Microsoft YaHei UI', 11))
        self.text.pack(fill='both', expand=True, pady=6)
        row = ttk.Frame(frame)
        row.pack(fill='x', pady=(4, 0))
        ttk.Button(row, text='插入到录音前窗口', command=self.insert_text).pack(side='left')
        ttk.Button(row, text='复制文字', command=self.copy_text).pack(side='left', padx=8)
        ttk.Button(row, text='清空', command=lambda: self.text.delete('1.0', 'end')).pack(side='left')
        ttk.Label(frame, text='离线识别在本机运行，音频不会上传。识别完成后自动粘贴到录音前窗口，不会回车或发送。', wraplength=500).pack(anchor='w', pady=(12, 0))

    def _read_service(self):
        try:
            for line in self.process.stdout:
                try:
                    self.messages.put(json.loads(line))
                except Exception:
                    self.messages.put({'type': 'log', 'message': line.rstrip()})
        except Exception as exc:
            self.messages.put({'type': 'error', 'message': str(exc)})

    def _write_service(self, payload):
        if self.process.poll() is not None:
            self.status.set('语音服务已退出；请关闭窗口后重开。')
            return
        self.process.stdin.write(json.dumps(payload, ensure_ascii=False) + '\n')
        self.process.stdin.flush()

    def _poll_messages(self):
        while True:
            try:
                event = self.messages.get_nowait()
            except queue.Empty:
                break
            kind = event.get('type')
            if kind == 'starting':
                self.status.set('正在验证 M4 接收器…')
            elif kind == 'ready':
                self.status.set(f"设备已连接（{event.get('model', '咪鼠设备')}）：SenseVoice 离线识别与标点恢复已启用。")
            elif kind == 'battery':
                self.battery_status.set(event.get('message', '设备电量暂不可用'))

            elif kind == 'capture-start':
                target = USER32.GetForegroundWindow()
                self.current_target = target if target and USER32.IsWindow(target) else None
            elif kind == 'status':
                self.status.set(event.get('message', ''))
            elif kind == 'transcript':
                self.text.delete('1.0', 'end')
                self.text.insert('1.0', event.get('text', ''))
                owner = wintypes.DWORD()
                if self.current_target:
                    USER32.GetWindowThreadProcessId(self.current_target, ctypes.byref(owner))
                if owner.value == os.getpid():
                    self.current_target = None
                    self.status.set('识别结果已显示，可复制到其他窗口。')
                    continue
                self.status.set('识别完成，正在自动输入到录音前的窗口…')
                self.root.bell()
                self.root.after(180, lambda text=event.get('text', ''), target=self.current_target: self._auto_paste(text, target))
            elif kind == 'error':
                self.status.set(event.get('message', '发生错误'))
            elif kind == 'log':
                self.status.set(event.get('message', ''))

        if self.root.winfo_exists():
            self.root.after(70, self._poll_messages)

    def _text_value(self):
        return self.text.get('1.0', 'end-1c')

    def copy_text(self):
        value = self._text_value()
        if not value:
            return
        self.root.clipboard_clear()
        self.root.clipboard_append(value)
        self.root.update()
        self.status.set('文字已复制到剪贴板。')

    def _activate_target(self, hwnd):
        if not hwnd or not USER32.IsWindow(hwnd):
            return False
        try:
            if USER32.IsIconic(hwnd):
                USER32.ShowWindow(hwnd, 9)
            foreground = USER32.GetForegroundWindow()
            current_thread = KERNEL32.GetCurrentThreadId()
            target_thread = USER32.GetWindowThreadProcessId(hwnd, None)
            foreground_thread = USER32.GetWindowThreadProcessId(foreground, None) if foreground else 0
            attached = []
            for thread_id in {current_thread, foreground_thread, target_thread}:
                if thread_id and thread_id != current_thread:
                    if USER32.AttachThreadInput(current_thread, thread_id, True):
                        attached.append(thread_id)
            USER32.BringWindowToTop(hwnd)
            USER32.SetForegroundWindow(hwnd)
            if attached:
                self.root.after(80, lambda ids=tuple(attached), current=current_thread: [
                    USER32.AttachThreadInput(current, tid, False) for tid in ids
                ])
            return USER32.GetForegroundWindow() == hwnd
        except Exception:
            return False

    def _auto_paste(self, text, target):
        from writeback import deliver_transcript
        from clipboard_windows import paste_text
        try:
            if not target:
                self.status.set('识别已完成，但没有保存目标窗口；请点“插入到录音前窗口”。')
                return
            result = deliver_transcript(
                text, target,
                activate=self._activate_target,
                paste=paste_text,
            )
            if result:
                self.status.set('已自动粘贴到录音前的窗口。未按回车，未发送。')
            else:
                self.status.set('未能将目标窗口切回前台；请点“插入到录音前窗口”重试。')
        except Exception as exc:
            self.status.set(f'自动粘贴失败：{exc}；可点“插入到录音前窗口”重试。')

    def insert_text(self):
        value = self._text_value()
        if not value:
            return
        try:
            if not self.current_target:
                raise RuntimeError('没有保存录音开始前的目标窗口。')
            self._auto_paste(value, self.current_target)
        except Exception as exc:
            self.status.set(f'粘贴失败：{exc}')
            messagebox.showerror('插入失败', str(exc), parent=self.root)

    def close(self):
        if not self.tray_state.quit_requested:
            self.hide_to_tray()
            return

        if self.tray_icon:
            try:
                self.tray_icon.stop()
            except Exception:
                pass

        if self.process.poll() is None:
            try:
                self.process.stdin.write('{"type":"quit"}\n')
                self.process.stdin.flush()
                self.process.wait(timeout=3)
            except Exception:
                self.process.kill()
        self.root.destroy()


def apply_startup_mode(app, arguments):
    if '--start-minimized' in arguments:
        app.hide_to_tray()


def main():
    if os.name != 'nt':
        raise SystemExit('Windows only')
    root = tk.Tk()
    app = M4VoiceApp(root)
    apply_startup_mode(app, sys.argv[1:])
    root.mainloop()


if __name__ == '__main__':
    main()