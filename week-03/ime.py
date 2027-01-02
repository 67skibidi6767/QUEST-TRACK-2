"""지금 쓰는 창이 한국어 입력인지 영어 입력인지 Windows 에 물어본다. 무엇을 쳤는지는 보지 않는다."""
import ctypes
import os
from ctypes import wintypes

user32 = ctypes.WinDLL("user32")
imm32 = ctypes.WinDLL("imm32")


class GuiInfo(ctypes.Structure):
    _fields_ = [("cbSize", wintypes.DWORD), ("flags", wintypes.DWORD)] + [
        (n, wintypes.HWND) for n in ("active", "focus", "capture", "menu", "move", "caret")
    ] + [("rect", wintypes.RECT)]


user32.GetForegroundWindow.restype = wintypes.HWND
user32.GetWindowThreadProcessId.argtypes = [wintypes.HWND, ctypes.POINTER(wintypes.DWORD)]
user32.GetWindowThreadProcessId.restype = wintypes.DWORD
user32.GetGUIThreadInfo.argtypes = [wintypes.DWORD, ctypes.POINTER(GuiInfo)]
user32.GetKeyboardLayout.argtypes = [wintypes.DWORD]
user32.GetKeyboardLayout.restype = ctypes.c_void_p
user32.SendMessageTimeoutW.argtypes = [wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM,
                                       wintypes.UINT, wintypes.UINT, ctypes.POINTER(ctypes.c_size_t)]
user32.SendMessageTimeoutW.restype = ctypes.c_ssize_t
imm32.ImmGetDefaultIMEWnd.argtypes = [wintypes.HWND]
imm32.ImmGetDefaultIMEWnd.restype = wintypes.HWND

WM_IME_CONTROL, GET_MODE, ABORT_IF_HUNG = 0x0283, 0x0001, 0x0002
KOREAN_LAYOUT = 0x0412


def current_language():
    """"ko" 나 "en". 알 수 없으면 None."""
    window = user32.GetForegroundWindow()
    if not window:
        return None
    process = wintypes.DWORD()
    thread = user32.GetWindowThreadProcessId(window, ctypes.byref(process))
    if not thread or process.value == os.getpid():     # 펫의 설정 창이면 그대로 둔다
        return None
    return language_of(window, thread)


def language_of(window, thread):
    if (user32.GetKeyboardLayout(thread) or 0) & 0xFFFF != KOREAN_LAYOUT:
        return "en"
    info = GuiInfo(cbSize=ctypes.sizeof(GuiInfo))
    if user32.GetGUIThreadInfo(thread, ctypes.byref(info)) and info.focus:
        window = info.focus
    ime = imm32.ImmGetDefaultIMEWnd(window)
    mode = ctypes.c_size_t()
    if not ime or not user32.SendMessageTimeoutW(ime, WM_IME_CONTROL, GET_MODE, 0,
                                                 ABORT_IF_HUNG, 50, ctypes.byref(mode)):
        return None
    return "ko" if mode.value & 1 else "en"
