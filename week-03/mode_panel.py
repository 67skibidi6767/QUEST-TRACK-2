"""펫을 빠르게 두 번 클릭하면 뜨는 설정 창."""
from PySide6.QtCore import Qt, Signal
from PySide6.QtWidgets import (QApplication, QButtonGroup, QCheckBox, QGridLayout, QHBoxLayout,
                               QLabel, QPushButton, QSlider, QVBoxLayout, QWidget)

from keys import LAYOUTS
from store import BOARDS, COLORS, DEFAULTS, LETTERS, MAX_SIZE, MIN_OPACITY, MIN_SIZE

STYLE = """
QWidget { background: #1c1e24; color: #e6e9ef; font-family: 'Malgun Gothic'; font-size: 13px; }
QLabel#head { color: #9aa3b2; font-size: 12px; margin-top: 6px; }
QLabel#stats { background: #2a2d36; border-radius: 8px; padding: 10px; }
QPushButton { background: #343844; border: none; border-radius: 6px; padding: 7px 10px; }
QPushButton:hover { background: #424757; }
QPushButton:checked { background: #288cff; color: white; }
QPushButton:focus, QCheckBox:focus { outline: none; border: 1px solid #7fb8ff; }
QSlider::groove:horizontal { height: 6px; background: #343844; border-radius: 3px; }
QSlider::sub-page:horizontal { background: #288cff; border-radius: 3px; }
QSlider::handle:horizontal { width: 16px; margin: -5px 0; border-radius: 8px; background: white; }
"""


class ModePanel(QWidget):
    changed = Signal(str, object)     # 설정 이름, 새 값
    preview = Signal()                # 말풍선 미리보기

    def __init__(self, settings):
        super().__init__(None, Qt.Tool | Qt.WindowStaysOnTopHint)
        self.setWindowTitle("펫 설정")
        self.setStyleSheet(STYLE)
        self.setFixedWidth(360)
        box = QVBoxLayout(self)
        box.setSpacing(7)
        box.setContentsMargins(16, 12, 16, 16)

        self.stats = QLabel(objectName="stats")
        box.addWidget(self.stats)

        names = {k: f"{v.name} ({len(v.keys)}키)" for k, v in LAYOUTS.items()}
        self.layouts = self.choices(box, "키 수", "layout", names, 2)
        self.letters = self.choices(box, "키보드 글자 (자동은 지금 한/영 상태를 따라가요)", "letters", LETTERS, 3)
        self.boards = self.choices(box, "키보드 색", "board", BOARDS, 5)
        self.colors = self.choices(box, "빛나는 색", "color", COLORS, 5)
        self.size, self.size_text = self.slider(box, "펫 크기", "size", MIN_SIZE, MAX_SIZE)
        self.opacity, self.opacity_text = self.slider(box, "진하기 (낮출수록 투명)", "opacity", MIN_OPACITY, 100)

        self.head(box, "펫 머리 위에 보이기")
        row = QHBoxLayout()
        self.speed = self.check(row, "타자 속도", "show_speed")
        self.count = self.check(row, "오늘 친 타자", "show_count")
        box.addLayout(row)

        self.head(box, "토치 알람")
        row = QHBoxLayout()
        self.torch = self.check(row, "말풍선으로 알리기", "torch")
        button = QPushButton("미리보기")
        button.clicked.connect(lambda: self.preview.emit())
        row.addWidget(button)
        box.addLayout(row)

        row = QHBoxLayout()
        row.setContentsMargins(0, 8, 0, 0)
        for text, action in (("처음 설정으로", self.reset), ("닫기", self.hide),
                             ("펫 끝내기", QApplication.quit)):
            button = QPushButton(text)
            button.clicked.connect(lambda _=False, a=action: a())
            row.addWidget(button)
        box.addLayout(row)
        self.show_settings(settings)

    def head(self, box, text):
        box.addWidget(QLabel(text, objectName="head"))

    def choices(self, box, title, name, options, columns):
        self.head(box, title)
        grid, group, buttons = QGridLayout(), QButtonGroup(self), {}
        grid.setSpacing(6)
        for i, (value, text) in enumerate(options.items()):
            button = QPushButton(text, checkable=True)
            button.clicked.connect(lambda _=False, v=value: self.changed.emit(name, v))
            group.addButton(button)
            grid.addWidget(button, i // columns, i % columns)
            buttons[value] = button
        box.addLayout(grid)
        return buttons

    def slider(self, box, title, name, low, high):
        row = QHBoxLayout()
        text = QLabel(objectName="head")
        row.addWidget(QLabel(title, objectName="head"))
        row.addStretch()
        row.addWidget(text)
        box.addLayout(row)
        bar = QSlider(Qt.Horizontal, minimum=low, maximum=high, pageStep=(high - low) // 10)
        bar.valueChanged.connect(lambda v: text.setText(f"{v}%" if name == "opacity" else str(v)))
        bar.valueChanged.connect(lambda v: self.changed.emit(name, v))
        box.addWidget(bar)
        return bar, text

    def check(self, row, text, name):
        box = QCheckBox(text)
        box.toggled.connect(lambda on: self.changed.emit(name, on))
        row.addWidget(box)
        return box

    def show_settings(self, settings):
        self.layouts[settings["layout"]].setChecked(True)
        self.letters[settings["letters"]].setChecked(True)
        self.boards[settings["board"]].setChecked(True)
        self.colors[settings["color"]].setChecked(True)
        self.size.setValue(settings["size"])
        self.size_text.setText(str(settings["size"]))
        self.opacity.setValue(settings["opacity"])
        self.opacity_text.setText(f"{settings['opacity']}%")
        self.speed.setChecked(settings["show_speed"])
        self.count.setChecked(settings["show_count"])
        self.torch.setChecked(settings["torch"])

    def reset(self):
        for name, value in DEFAULTS.items():
            self.changed.emit(name, value)
        self.show_settings(DEFAULTS)

    def show_stats(self, speed, count, best):
        self.stats.setText(f"지금 속도  {speed:,}타/분\n오늘 친 타자  {count:,}타\n"
                           f"오늘 최고 속도  {best:,}타/분")
