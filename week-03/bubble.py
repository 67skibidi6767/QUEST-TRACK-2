"""펫 옆에 뜨는 말풍선. 바로가기나 X 를 누를 때까지 남아 있다."""
from PySide6.QtCore import QPointF, QRectF, Qt, Signal
from PySide6.QtGui import QColor, QPainter, QPainterPath, QPolygonF
from PySide6.QtWidgets import QHBoxLayout, QLabel, QPushButton, QWidget

TAIL = 12
STYLE = """
* { font-family: 'Malgun Gothic'; font-size: 13px; }
QLabel { color: #20242c; font-weight: bold; }
QPushButton { background: #288cff; color: white; border: none; border-radius: 6px; padding: 6px 12px; font-weight: bold; }
QPushButton:hover { background: #1273e6; }
QPushButton#close { background: transparent; color: #7a8290; padding: 4px; }
QPushButton#close:hover { color: #20242c; }
"""


class Bubble(QWidget):
    go = Signal()

    def __init__(self, text):
        super().__init__(None, Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint
                         | Qt.Tool | Qt.WindowDoesNotAcceptFocus)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        self.setStyleSheet(STYLE)
        self.below = True       # 꼬리가 아래에 있으면 True, 오른쪽에 있으면 False
        row = QHBoxLayout(self)
        row.setContentsMargins(16, 10, 10 + TAIL, 10 + TAIL)
        row.addWidget(QLabel(text))
        button = QPushButton("바로가기")
        button.clicked.connect(self.hide)
        button.clicked.connect(self.go)
        close = QPushButton("✕", objectName="close")
        close.clicked.connect(self.hide)
        row.addWidget(button)
        row.addWidget(close)
        self.adjustSize()

    def stick_to(self, pet, area):
        """펫 머리 위에 붙인다. 위에 자리가 없으면 왼쪽에 붙인다."""
        y = pet.top() - self.height()
        self.below = y >= area.top()
        if self.below:
            x = pet.center().x() - self.width() // 2
        else:
            x, y = pet.left() - self.width(), max(area.top(), pet.top() + 20)
        x = max(area.left(), min(x, area.right() + 1 - self.width()))
        self.tail_x = max(30, min(pet.center().x() - x, self.width() - TAIL - 30))
        self.move(x, y)
        self.update()

    def paintEvent(self, event):
        w, h = self.width() - TAIL, self.height() - TAIL
        shape, tail = QPainterPath(), QPainterPath()
        shape.addRoundedRect(QRectF(1, 1, w - 2, h - 2), 12, 12)
        if self.below:
            x = self.tail_x
            tail.addPolygon(QPolygonF([QPointF(x - 9, h - 3), QPointF(x + 9, h - 3), QPointF(x, h + TAIL - 2)]))
        else:
            tail.addPolygon(QPolygonF([QPointF(w - 3, h / 2 - 9), QPointF(w - 3, h / 2 + 9), QPointF(w + TAIL - 2, h / 2)]))
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        p.setPen(QColor(40, 140, 255))
        p.setBrush(QColor("white"))
        p.drawPath(shape.united(tail))
