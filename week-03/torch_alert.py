"""토치에서 알람이 왔는지 알아챈다.

세 가지를 본다: Windows 알림, 작업 표시줄 깜빡임, 토치 창 제목의 숫자.
Windows 알림은 보낸 앱이 토치인지만 확인한다. 내용은 읽지도 저장하지도 않는다.
"""
import asyncio
import ctypes
import os
import re
import threading
import time
from ctypes import wintypes

from PySide6.QtCore import QAbstractNativeEventFilter, QCoreApplication, QObject, QTimer, Signal
from PySide6.QtWidgets import QWidget

APP_ID = "Chrome._crx_ideoijkajagcoebkmnecnjhnnp"     # 시작 메뉴에 등록된 토치의 이름표
TITLE = re.compile(r"^(\(\d+\+?\)\s*)?Torch\b")
BADGE = re.compile(r"\((\d+)\+?\)")
FLASH = 0x8006          # Windows 가 "이 창이 깜빡인다"고 알려 주는 번호
FLASH_REST = 30         # 이어지는 깜빡임은 알람 하나로 본다(초)
POLL = 2                # Windows 알림을 확인하는 간격(초)

user32 = ctypes.WinDLL("user32")
EnumProc = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
user32.EnumWindows.argtypes = [EnumProc, wintypes.LPARAM]
user32.GetWindowTextW.argtypes = [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int]
user32.GetClassNameW.argtypes = [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int]
for _name in ("IsWindowVisible", "IsIconic", "SetForegroundWindow", "RegisterShellHookWindow",
              "DeregisterShellHookWindow"):
    getattr(user32, _name).argtypes = [wintypes.HWND]
user32.ShowWindow.argtypes = [wintypes.HWND, ctypes.c_int]
user32.RegisterWindowMessageW.argtypes = [wintypes.LPCWSTR]
user32.RegisterWindowMessageW.restype = wintypes.UINT


def torch_title(window):
    """토치 창이면 제목을, 아니면 None 을 돌려준다."""
    text = ctypes.create_unicode_buffer(256)
    user32.GetClassNameW(window, text, 256)
    if not text.value.startswith("Chrome_WidgetWin"):
        return None
    user32.GetWindowTextW(window, text, 256)
    title = text.value
    # 제목이 Chrome 으로 끝나면 앱이 아니라 보통 브라우저 창이다.
    return title if TITLE.match(title) and not title.endswith("Chrome") else None


def torch_windows():
    found = []

    def look(window, _):
        if user32.IsWindowVisible(window):
            title = torch_title(window)
            if title is not None:
                found.append((window, title))
        return True

    user32.EnumWindows(EnumProc(look), 0)
    return found


def open_torch():
    """켜진 토치 창을 앞으로 가져온다. 없으면 토치를 켠다."""
    windows = torch_windows()
    if not windows:
        os.startfile(f"shell:AppsFolder\\{APP_ID}")
        return
    window = windows[0][0]
    if user32.IsIconic(window):
        user32.ShowWindow(window, 9)
    user32.SetForegroundWindow(window)


class FlashFilter(QAbstractNativeEventFilter):
    def __init__(self, message, action):
        super().__init__()
        self.message, self.action = message, action

    def nativeEventFilter(self, kind, pointer):
        msg = wintypes.MSG.from_address(int(pointer))
        if msg.message == self.message and msg.wParam == FLASH:
            self.action(msg.lParam)
        return False, 0


class TorchWatcher(QObject):
    alarm = Signal()

    def __init__(self):
        super().__init__()
        self.badge = None
        self.last_flash = -FLASH_REST
        self.stopping = threading.Event()

        # 작업 표시줄 깜빡임: 보이지 않는 창으로 Windows 의 소식을 받는다.
        self.ear = QWidget()
        self.filter = FlashFilter(user32.RegisterWindowMessageW("SHELLHOOK"), self.on_flash)
        QCoreApplication.instance().installNativeEventFilter(self.filter)
        user32.RegisterShellHookWindow(int(self.ear.winId()))

        self.titles = QTimer(self, interval=1000)
        self.titles.timeout.connect(self.check_title)
        self.titles.start()
        threading.Thread(target=self.watch_toasts, daemon=True).start()

    def stop(self):
        self.stopping.set()
        self.titles.stop()
        user32.DeregisterShellHookWindow(int(self.ear.winId()))
        QCoreApplication.instance().removeNativeEventFilter(self.filter)

    def on_flash(self, window):
        if torch_title(window) is None:
            return
        now = time.monotonic()
        new = now - self.last_flash > FLASH_REST
        self.last_flash = now
        if new:
            self.alarm.emit()

    def check_title(self):
        """제목의 숫자가 늘었을 때만 알람으로 본다. 처음 본 숫자는 기준으로만 쓴다."""
        windows = torch_windows()
        if not windows:
            self.badge = None
            return
        numbers = [int(m.group(1)) for _, title in windows if (m := BADGE.search(title))]
        now = max(numbers, default=0)
        if self.badge is not None and now > self.badge:
            self.alarm.emit()
        self.badge = now

    def watch_toasts(self):
        try:
            asyncio.run(self.toast_loop())
        except Exception:
            pass        # 알림을 읽을 수 없는 컴퓨터면 나머지 두 가지로만 알아챈다

    async def toast_loop(self):
        from winrt.windows.ui.notifications import NotificationKinds
        from winrt.windows.ui.notifications.management import UserNotificationListener
        listener = UserNotificationListener.current
        if int(listener.get_access_status()) != 1:      # 1: 허용됨
            return
        seen = None
        while not self.stopping.is_set():
            try:
                ids = set()
                for item in await listener.get_notifications_async(NotificationKinds.TOAST):
                    try:
                        if item.app_info.app_user_model_id == APP_ID:
                            ids.add(item.id)
                    except (OSError, AttributeError):
                        continue        # 보낸 앱을 알 수 없는 알림
                if seen is not None and ids - seen:
                    self.alarm.emit()
                seen = ids
            except OSError:
                pass
            await asyncio.sleep(POLL)
