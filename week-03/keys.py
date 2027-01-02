"""키보드 그림에 넣을 키 목록. 키 수마다 배열이 하나씩 있다."""
from collections import namedtuple

Key = namedtuple("Key", "label x y w h numbers")       # numbers: Windows 키 번호들
Layout = namedtuple("Layout", "name cols rows keys")

SPECIAL = {
    "Esc": [0x1B], "Tab": [0x09], "Caps": [0x14], "Enter": [0x0D], "Back": [0x08], "Space": [0x20],
    "Shift": [0x10, 0xA0], "RShift": [0xA1], "Ctrl": [0x11, 0xA2], "Alt": [0x12, 0xA4], "Win": [0x5B],
    "한/영": [0x15, 0xA5], "한자": [0x19, 0xA3], "RWin": [0x5C], "Menu": [0x5D],
    "`": [0xC0], "-": [0xBD], "=": [0xBB], "[": [0xDB], "]": [0xDD], "\\": [0xDC],
    ";": [0xBA], "'": [0xDE], ",": [0xBC], ".": [0xBE], "/": [0xBF],
    "Prt": [0x2C], "Scr": [0x91], "Pau": [0x13], "Ins": [0x2D], "Home": [0x24], "PgU": [0x21],
    "Del": [0x2E], "End": [0x23], "PgD": [0x22], "←": [0x25], "↑": [0x26], "→": [0x27], "↓": [0x28],
    "Num": [0x90], "N/": [0x6F], "N*": [0x6A], "N-": [0x6D], "N+": [0x6B], "N.": [0x6E], "NEnter": [0x0D],
}
SPECIAL.update({f"F{i}": [0x6F + i] for i in range(1, 13)})
SPECIAL.update({f"N{i}": [0x60 + i] for i in range(10)})
SHOWN = {"RShift": "Shift", "RWin": "Win", "NEnter": "Ent"}

KOREAN = dict(zip("QWERTYUIOPASDFGHJKLZXCVBNM", "ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔㅁㄴㅇㄹㅎㅗㅓㅏㅣㅋㅌㅊㅍㅠㅜㅡ"))
KOREAN_SHIFT = {**KOREAN, **dict(zip("QWERTOP", "ㅃㅉㄸㄲㅆㅒㅖ"))}


def line(y, x, *items):
    """왼쪽부터 키를 놓는다. 글자만 쓰면 한 칸, (글자, 너비)면 그 너비, 숫자는 빈칸."""
    made = []
    for item in items:
        if isinstance(item, (int, float)):
            x += item
            continue
        name, w = item if isinstance(item, tuple) else (item, 1)
        numbers = SPECIAL.get(name) or [ord(name)]
        label = SHOWN.get(name) or (name[1:] if name[0] == "N" and len(name) == 2 else name)
        made.append(Key(label, x, y, w, 1, frozenset(numbers)))
        x += w
    return made


def main_block(y):
    """글자판 61키. 15칸 너비."""
    return (line(y, 0, "`", *"1234567890", "-", "=", ("Back", 2))
            + line(y + 1, 0, ("Tab", 1.5), *"QWERTYUIOP", "[", "]", ("\\", 1.5))
            + line(y + 2, 0, ("Caps", 1.75), *"ASDFGHJKL", ";", "'", ("Enter", 2.25))
            + line(y + 3, 0, ("Shift", 2.25), *"ZXCVBNM", ",", ".", "/", ("RShift", 2.75))
            + line(y + 4, 0, ("Ctrl", 1.25), ("Win", 1.25), ("Alt", 1.25), ("Space", 6.25),
                   ("한/영", 1.25), ("RWin", 1.25), ("Menu", 1.25), ("한자", 1.25)))


SMALL = (line(0, 0, ("Tab", 1.8), *"QWER") + line(1, 0, ("Shift", 1.8), *"ASDF")
         + line(2, 0, ("Ctrl", 1.8), ("Space", 4)))

MEDIUM = (line(0, 0, ("Esc", 1.8), *"12345") + line(1, 0, ("Tab", 1.8), *"QWERT")
          + line(2, 0, ("Caps", 1.8), *"ASDFG") + line(3, 0, ("Shift", 1.8), *"ZXCVB")
          + line(4, 0, ("Ctrl", 1.8), ("Alt", 1.2), ("Space", 3.8)))

NUMPAD_X = 18.5
FULL = (line(0, 0, "Esc", 1, "F1", "F2", "F3", "F4", 0.5, "F5", "F6", "F7", "F8", 0.5,
             "F9", "F10", "F11", "F12", 0.25, "Prt", "Scr", "Pau")
        + main_block(1)
        + line(1, 15.25, "Ins", "Home", "PgU") + line(2, 15.25, "Del", "End", "PgD")
        + line(4, 16.25, "↑") + line(5, 15.25, "←", "↓", "→")
        + line(1, NUMPAD_X, "Num", "N/", "N*", "N-") + line(2, NUMPAD_X, "N7", "N8", "N9")
        + line(3, NUMPAD_X, "N4", "N5", "N6") + line(4, NUMPAD_X, "N1", "N2", "N3")
        + line(5, NUMPAD_X, ("N0", 2), "N.")
        + [line(2, NUMPAD_X + 3, "N+")[0]._replace(h=2),
           line(4, NUMPAD_X + 3, "NEnter")[0]._replace(h=2)])

LAYOUTS = {
    "small": Layout("기본", 5.8, 3, SMALL),
    "medium": Layout("조금 많이", 6.8, 5, MEDIUM),
    "large": Layout("아주 많이", 15, 5, main_block(0)),
    "full": Layout("전체", 22.5, 6, FULL),
}
