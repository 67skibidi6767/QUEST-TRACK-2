"""내 캐릭터 데스크톱 펫.

키를 누르면 손이 번갈아 움직이고, 그려 둔 키보드에서 누른 키가 빛난다.
펫을 빠르게 두 번 클릭하면 설정 창이 뜬다.
어떤 키를 눌렀는지는 저장도 전송도 하지 않는다. 지금 눌린 키만 잠깐 기억한다.
실행: .venv\\Scripts\\pythonw pet.py
"""
import ctypes
import sys
import time
from pathlib import Path

from PySide6.QtCore import QDir, QLockFile, QObject, QRectF, Qt, QTimer, Signal
from PySide6.QtGui import QColor, QFont, QFontMetricsF, QPainter, QPixmap
from PySide6.QtWidgets import QApplication, QMenu, QWidget
from pynput import keyboard

from bubble import Bubble
from ime import current_language
from keys import KOREAN, KOREAN_SHIFT, LAYOUTS
from mode_panel import ModePanel
from store import Today, load_settings, save_settings
from torch_alert import TorchWatcher, open_torch

ART = Path(__file__).parent / "art" / "out"

MARGIN = 8            # 화면 끝에서 띄우는 거리
REST_MS = 3000        # 이만큼 안 치면 기본 동작으로 돌아간다
BOARD_RATIO = 0.27    # 펫 너비에 견준 키보드 높이. 키 수가 달라도 크기는 같다
OVERLAP_RATIO = 0.04  # 키보드가 몸 아래쪽을 덮는 높이

LIGHTS = {"blue": QColor(40, 140, 255), "red": QColor(240, 65, 75),
          "green": QColor(30, 170, 90), "purple": QColor(150, 90, 245)}
# 키보드 색: (바탕, 키, 글자)
THEMES = {"black": (QColor(28, 30, 36), QColor(62, 66, 76), QColor(215, 220, 230)),
          "white": (QColor(205, 209, 217), QColor(250, 250, 252), QColor(50, 54, 64)),
          "pink": (QColor(240, 160, 185), QColor(255, 226, 235), QColor(110, 40, 65)),
          "sky": (QColor(130, 185, 230), QColor(222, 240, 255), QColor(25, 65, 105)),
          "mint": (QColor(120, 200, 175), QColor(220, 247, 238), QColor(20, 80, 65))}
NUMBER_BACK = QColor(28, 30, 36)    # 머리 위 숫자 칸 바탕


class KeyListener(QObject):
    """키 듣기는 다른 스레드에서 돌아서, 신호로 창에 알려 준다."""
    pressed = Signal(int)
    released = Signal(int)

    def __init__(self):
        super().__init__()
        self.listener = keyboard.Listener(
            on_press=lambda key: self.pressed.emit(self.number(key)),
            on_release=lambda key: self.released.emit(self.number(key)),
        )

    @staticmethod
    def number(key):
        # 한글 입력 중에도 같은 키로 알아보게 글자 대신 키 번호를 쓴다.
        if isinstance(key, keyboard.Key):
            key = key.value
        return getattr(key, "vk", None) or 0


class Pet(QWidget):
    def __init__(self):
        super().__init__(None, Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint
                         | Qt.Tool | Qt.WindowDoesNotAcceptFocus)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        self.pictures = {}
        for name in ("idle", "left", "right"):
            self.pictures[name] = QPixmap(str(ART / f"{name}.png"))
            if self.pictures[name].isNull():
                raise SystemExit(f"그림이 없어요: {ART / name}.png (prepare_art.py 를 먼저 실행)")

        self.settings = load_settings()
        self.today = Today()
        self.language = "ko"         # 알아내기 전에는 한국어로 본다
        self.pose = "idle"
        self.last_hand = "right"
        self.held = set()
        self.press_at = self.grab_point = None
        self.dragging = False

        self.panel = ModePanel(self.settings)
        self.panel.changed.connect(self.change)
        self.bubble = Bubble("토치에서 알람이 왔어요!")
        self.bubble.go.connect(open_torch)
        self.panel.preview.connect(self.show_bubble)

        self.rest = self.timer(REST_MS, self.go_idle, once=True)
        self.saver = self.timer(1500, self.save, once=True)
        self.rainbow = self.timer(50, self.update)
        self.timer(250, self.drop_stuck_keys).start()
        self.timer(150, self.check_language).start()
        self.timer(500, self.show_numbers).start()

        self.resize_pet()
        area = QApplication.primaryScreen().availableGeometry()
        self.move(area.right() + 1 - self.width() - MARGIN, area.bottom() + 1 - self.height())
        self.setWindowOpacity(self.settings["opacity"] / 100)
        self.show_numbers()

    def timer(self, ms, action, once=False):
        made = QTimer(self, interval=ms, singleShot=once)
        made.timeout.connect(action)
        return made

    # 크기와 설정
    def resize_pet(self):
        """오른쪽 아래 모서리를 그대로 두고 크기를 바꾼다."""
        right, bottom = self.x() + self.width(), self.y() + self.height()
        w = self.settings["size"]
        ratio = self.devicePixelRatioF()
        self.frames = {}
        for name, picture in self.pictures.items():
            small = picture.scaledToWidth(round(w * ratio), Qt.SmoothTransformation)
            small.setDevicePixelRatio(ratio)
            self.frames[name] = small
        self.photo_h = self.frames["idle"].deviceIndependentSize().height()
        numbers = self.settings["show_speed"] or self.settings["show_count"]
        self.top_h = max(20, round(w * 0.055)) if numbers else 0
        self.board_y = self.top_h + self.photo_h - w * OVERLAP_RATIO
        self.setFixedSize(w, round(self.board_y + w * BOARD_RATIO))

        area = (self.screen() or QApplication.primaryScreen()).availableGeometry()
        self.move(max(area.left(), right - self.width()), max(area.top(), bottom - self.height()))
        self.update()

    def change(self, name, value):
        if self.settings[name] == value:
            return
        self.settings[name] = value
        if name in ("size", "show_speed", "show_count"):
            self.resize_pet()
        elif name == "opacity":
            self.setWindowOpacity(value / 100)
        self.update()
        self.saver.start()

    def save(self):
        save_settings(self.settings)
        self.today.save()

    # 토치 알람
    def torch_alarm(self):
        if self.settings["torch"]:
            self.show_bubble()

    def show_bubble(self):
        self.place_bubble()
        self.bubble.show()
        self.bubble.raise_()

    def place_bubble(self):
        area = (self.screen() or QApplication.primaryScreen()).availableGeometry()
        self.bubble.stick_to(self.geometry(), area)

    def moveEvent(self, event):
        self.place_bubble()

    def resizeEvent(self, event):
        self.place_bubble()

    # 키 반응
    def key_down(self, number):
        if number in self.held:      # 꾹 누르고 있으면 한 번으로 본다
            return
        self.held.add(number)
        self.today.add()
        if not self.saver.isActive():
            self.saver.start()
        self.last_hand = "left" if self.last_hand == "right" else "right"
        self.pose = self.last_hand
        self.rest.start()
        if self.settings["color"] == "rainbow":
            self.rainbow.start()
        self.update()

    def key_up(self, number):
        self.held.discard(number)
        if not self.held:
            self.rainbow.stop()
        self.update()

    def go_idle(self):
        self.pose = "idle"
        self.update()

    def drop_stuck_keys(self):
        """화면 잠금 등으로 떼는 신호를 놓친 키를 끈다."""
        for number in list(self.held):
            if not number or not ctypes.windll.user32.GetAsyncKeyState(number) & 0x8000:
                self.key_up(number)

    def check_language(self):
        """지금 쓰는 창의 한/영 상태를 따라간다. 알 수 없으면 그대로 둔다."""
        if self.settings["letters"] != "auto":
            return
        now = current_language()
        if now and now != self.language:
            self.language = now
            self.update()

    def show_numbers(self):
        self.today.check_day()
        if self.panel.isVisible():
            self.panel.show_stats(self.today.speed(), self.today.count, self.today.best)
        if self.top_h:
            self.update(0, 0, self.width(), self.top_h)

    # 그리기
    def paintEvent(self, event):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        p.drawPixmap(0, self.top_h, self.frames[self.pose])
        self.paint_numbers(p)
        self.paint_board(p)

    def paint_numbers(self, p):
        parts = []
        if self.settings["show_speed"]:
            parts.append(f"{self.today.speed():,}타/분")
        if self.settings["show_count"]:
            parts.append(f"오늘 {self.today.count:,}타")
        if not parts:
            return
        text = "  ·  ".join(parts)
        font = self.fit(text, self.top_h * 0.62, self.width() - 20, "Malgun Gothic")
        w = QFontMetricsF(font).horizontalAdvance(text) + self.top_h
        box = QRectF((self.width() - w) / 2, 0, w, self.top_h - 2)
        p.setPen(Qt.NoPen)
        p.setBrush(NUMBER_BACK)
        p.drawRoundedRect(box, box.height() / 2, box.height() / 2)
        p.setFont(font)
        p.setPen(QColor("white"))
        p.drawText(box, Qt.AlignCenter, text)

    @staticmethod
    def fit(text, size, room, family="Segoe UI"):
        """칸에 들어갈 때까지 글자를 줄인다."""
        font = QFont(family)
        font.setBold(True)
        size = max(5, int(size))
        font.setPixelSize(size)
        wide = QFontMetricsF(font).horizontalAdvance(text)
        if wide > room:
            font.setPixelSize(max(5, int(size * room / wide)))
        return font

    def paint_board(self, p):
        layout = LAYOUTS[self.settings["layout"]]
        board_color, key_color, text_color = THEMES[self.settings["board"]]
        w, h = self.width(), self.width() * BOARD_RATIO
        pad = w * 0.012
        gap = max(1.5, w / layout.cols * 0.08)
        unit_w, unit_h = (w - pad * 2) / layout.cols, (h - pad * 2) / layout.rows
        p.setPen(Qt.NoPen)
        p.setBrush(board_color)
        p.drawRoundedRect(QRectF(0, self.board_y, w, h), pad * 1.5, pad * 1.5)

        names = {}
        letters = self.settings["letters"]
        if (self.language if letters == "auto" else letters) == "ko":
            names = KOREAN_SHIFT if self.held & {0x10, 0xA0, 0xA1} else KOREAN
        for key in layout.keys:
            label = names.get(key.label, key.label)
            box = QRectF(pad + key.x * unit_w, self.board_y + pad + key.y * unit_h,
                         key.w * unit_w, key.h * unit_h).adjusted(gap / 2, gap / 2, -gap / 2, -gap / 2)
            on = bool(self.held & key.numbers)
            round_by = min(box.height(), box.width()) * 0.18
            color = key_color
            if on:
                color = LIGHTS.get(self.settings["color"]) or QColor.fromHsvF(
                    (key.x / layout.cols + time.monotonic() * 0.4) % 1, 0.8, 0.9)
                glow = QColor(color)
                glow.setAlpha(110)
                p.setPen(Qt.NoPen)
                p.setBrush(glow)
                p.drawRoundedRect(box.adjusted(-gap, -gap, gap, gap), round_by + gap, round_by + gap)
            p.setPen(Qt.NoPen)
            p.setBrush(color)
            p.drawRoundedRect(box, round_by, round_by)
            share = 0.6 if len(label) == 1 else 0.48
            p.setFont(self.fit(label, unit_h * share, box.width() - 2,
                                "Malgun Gothic" if label in names.values() else "Segoe UI"))
            p.setPen(QColor("white") if on else text_color)
            p.drawText(box, Qt.AlignCenter | Qt.TextDontClip, label)

    # 마우스: 끌면 옮기고, 빠르게 두 번 클릭하면 설정 창을 연다
    def mousePressEvent(self, event):
        if event.button() == Qt.LeftButton:
            self.press_at = event.globalPosition().toPoint()
            self.grab_point = self.press_at - self.pos()
            self.dragging = False

    def mouseMoveEvent(self, event):
        if self.press_at is None:
            return
        now = event.globalPosition().toPoint()
        if (now - self.press_at).manhattanLength() >= QApplication.startDragDistance():
            self.dragging = True
        if self.dragging:
            self.move(now - self.grab_point)

    def mouseReleaseEvent(self, event):
        self.press_at = None

    def mouseDoubleClickEvent(self, event):
        if event.button() == Qt.LeftButton:
            self.toggle_panel()

    def toggle_panel(self):
        if self.panel.isVisible():
            self.panel.hide()
            return
        self.panel.show_stats(self.today.speed(), self.today.count, self.today.best)
        self.panel.adjustSize()
        area = self.screen().availableGeometry()
        x = self.x() - self.panel.width() - 12          # 펫 왼쪽, 자리가 없으면 오른쪽
        if x < area.left():
            x = min(self.x() + self.width() + 12, area.right() - self.panel.width())
        y = min(self.y(), area.bottom() - self.panel.height() - 40)
        self.panel.move(x, max(area.top(), y))
        self.panel.show()
        self.panel.raise_()
        self.panel.activateWindow()

    def contextMenuEvent(self, event):
        menu = QMenu(self)
        menu.addAction("설정", self.toggle_panel)
        menu.addAction("끝내기", QApplication.quit)
        menu.exec(event.globalPos())


def main():
    app = QApplication(sys.argv)
    app.setQuitOnLastWindowClosed(False)
    lock = QLockFile(QDir.temp().filePath("my-desktop-pet.lock"))
    if not lock.tryLock(100):       # 두 번 켜면 횟수가 두 번 세지므로 하나만 켠다
        return 0
    pet = Pet()
    keys = KeyListener()
    keys.pressed.connect(pet.key_down)
    keys.released.connect(pet.key_up)
    keys.listener.start()
    torch = TorchWatcher()
    torch.alarm.connect(pet.torch_alarm)
    pet.show()
    code = app.exec()
    keys.listener.stop()
    torch.stop()
    pet.save()
    return code


if __name__ == "__main__":
    sys.exit(main())
