"""설정과 오늘 기록. 어떤 키를 눌렀는지는 여기에 오지 않는다. 숫자만 다룬다."""
import json
import os
import time
from collections import deque
from datetime import date
from pathlib import Path

HERE = Path(__file__).parent
SETTINGS = HERE / "settings.json"
COUNT = HERE / "count.json"

MIN_SIZE, MAX_SIZE = 200, 900
MIN_OPACITY = 30
COLORS = {"blue": "파랑", "red": "빨강", "green": "초록", "purple": "보라", "rainbow": "무지개"}
BOARDS = {"black": "검정", "white": "하양", "pink": "분홍", "sky": "하늘", "mint": "민트"}
LETTERS = {"ko": "한글", "en": "영어", "auto": "자동"}
LAYOUT_NAMES = ("small", "medium", "large", "full")
DEFAULTS = {"layout": "small", "letters": "auto", "color": "blue", "board": "black", "size": 560, "opacity": 100,
            "show_speed": True, "show_count": True, "torch": True}


def read(path):
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def write(path, data):
    # 쓰다가 꺼져도 파일이 깨지지 않게, 새 파일에 쓴 뒤 바꿔 넣는다.
    temp = path.with_suffix(".tmp")
    try:
        temp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        os.replace(temp, path)
    except OSError:
        pass        # 다음 저장 때 다시 한다


def load_settings():
    got = {**DEFAULTS, **{k: v for k, v in read(SETTINGS).items() if k in DEFAULTS}}
    for name, low, high in (("size", MIN_SIZE, MAX_SIZE), ("opacity", MIN_OPACITY, 100)):
        value = got[name]
        got[name] = max(low, min(high, value)) if type(value) is int else DEFAULTS[name]
    if got["layout"] not in LAYOUT_NAMES:
        got["layout"] = DEFAULTS["layout"]
    if got["color"] not in COLORS:
        got["color"] = DEFAULTS["color"]
    if got["board"] not in BOARDS:
        got["board"] = DEFAULTS["board"]
    if got["letters"] not in LETTERS:
        got["letters"] = DEFAULTS["letters"]
    return got


def save_settings(settings):
    write(SETTINGS, settings)


class Today:
    """오늘 누른 횟수, 지금 속도(1분에 몇 타), 오늘 최고 속도."""
    WINDOW = 10      # 최근 몇 초로 속도를 재는지
    REST = 3         # 이만큼 쉬면 속도를 0으로 한다
    BEST_KEYS = 20   # 잠깐 우다다 친 것은 최고 기록으로 치지 않는다

    def __init__(self):
        data = read(COUNT)
        self.day = date.today().isoformat()
        same = data.get("date") == self.day
        number = lambda k: data[k] if same and type(data.get(k)) is int and data[k] >= 0 else 0
        self.count, self.best = number("count"), number("best")
        self.times = deque()
        self.changed = False

    def check_day(self):
        today = date.today().isoformat()
        if today != self.day:
            self.day, self.count, self.best, self.changed = today, 0, 0, True

    def add(self, now=None):
        now = time.monotonic() if now is None else now
        self.check_day()
        self.count += 1
        self.changed = True
        if self.times and now - self.times[-1] > self.REST:
            self.times.clear()
        self.times.append(now)
        while now - self.times[0] > self.WINDOW:
            self.times.popleft()
        if len(self.times) >= self.BEST_KEYS:
            self.best = max(self.best, self.speed(now))

    def speed(self, now=None):
        now = time.monotonic() if now is None else now
        if len(self.times) < 5 or now - self.times[-1] > self.REST:
            return 0
        return round((len(self.times) - 1) / max(now - self.times[0], 0.5) * 60)

    def save(self):
        if self.changed:
            write(COUNT, {"date": self.day, "count": self.count, "best": self.best})
            self.changed = False
