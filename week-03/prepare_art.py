"""그림 세 장의 흰 배경을 지우고 크기와 자리를 맞춘다.

원본  : art/idle.png, art/left.png, art/right.png (고치지 않는다)
결과  : art/out/ 안의 같은 이름 파일
확인용: art/out/check.png (검은 바탕과 초록 바탕), art/out/check.gif (차례로 넘기기)
실행  : .venv\\Scripts\\python prepare_art.py
"""
from multiprocessing import Pool
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ART = Path(__file__).parent / "art"
OUT = ART / "out"

WHITE = 236      # 빨강, 초록, 파랑이 모두 이보다 밝으면 흰 배경 후보
BAND = 5         # 가장자리에서 흰색이 섞였다고 보는 두께(픽셀)
OUT_WIDTH = 1400 # 결과 그림의 가로 크기. 펫을 크게 해도 흐려지지 않게 넉넉히 둔다

# collar: 지퍼 맨 위 자리. 세 장을 이 점에 맞춰 겹친다.
# scale : 얼굴 크기를 idle 과 같게 만드는 배율
# stripes: 옷의 흰 줄이 배경과 맞닿은 곳. 배경이 줄 안으로 새지 않게 막는다.
# holes : 몸에 둘러싸여 따로 지워야 하는 배경 자리
POSES = {
    "idle": dict(collar=(800, 610), scale=1.0, holes=[],
                 stripes=[(430, 535, 692, 612), (943, 535, 1265, 645)]),
    "right": dict(collar=(797, 670), scale=0.816, holes=[],
                  stripes=[(425, 500, 668, 600), (983, 522, 1290, 690)]),
    "left": dict(collar=(637, 715), scale=0.795, holes=[(1185, 565)],
                 stripes=[(205, 552, 460, 745), (808, 478, 1115, 560)]),
}
# 지퍼 맨 위에서 왼쪽, 위, 오른쪽, 아래로 얼마나 남길지
VIEW = (-750, -580, 805, 160)


def find_background(img, pose):
    """배경이면 255, 몸이면 0 인 그림을 돌려준다."""
    r, g, b = img.split()
    darkest = ImageChops.darker(ImageChops.darker(r, g), b)
    white = darkest.point(lambda v: 255 if v >= WHITE else 0)

    # 흰 줄이 있는 곳에서는 넓은 흰 부분만 배경으로 본다.
    wide = white.filter(ImageFilter.MinFilter(21)).filter(ImageFilter.MaxFilter(21))
    wide = ImageChops.darker(wide, white)
    for box in pose["stripes"]:
        white.paste(wide.crop(box), box[:2])

    # 그림 가장자리에서 이어진 흰색만 배경이다. 이와 로고는 남는다.
    w, h = img.size
    edge = [(x, y) for x in range(0, w, 8) for y in (0, h - 1)]
    edge += [(x, y) for y in range(0, h, 8) for x in (0, w - 1)]
    for seed in edge + pose["holes"]:
        if white.getpixel(seed) == 255:
            ImageDraw.floodfill(white, seed, 128)
    return white.point(lambda v: 255 if v == 128 else 0)


def cut_out(img, pose):
    """배경을 투명하게 하고, 가장자리에 섞인 흰색을 뺀다."""
    background = find_background(img, pose)
    body = ImageChops.invert(background)
    inside = body.filter(ImageFilter.MinFilter(BAND * 2 + 1))

    # 안쪽 색을 바깥으로 번지게 해서 가장자리의 진짜 색을 짐작한다.
    black = Image.new("RGB", img.size)
    spread = Image.composite(img, black, inside).filter(ImageFilter.GaussianBlur(BAND))
    weight = inside.filter(ImageFilter.GaussianBlur(BAND))

    result = img.convert("RGBA")
    result.putalpha(body)
    px, sp, wt = result.load(), spread.load(), weight.load()
    band = ImageChops.subtract(body, inside)
    bp = band.load()
    for y in range(img.height):
        for x in range(img.width):
            if not bp[x, y]:
                continue
            if wt[x, y] < 12:    # 몸에서 떨어진 머리카락 끝: 흰색만 뺀다
                now = px[x, y][:3]
                a = 255 - min(now)
                px[x, y] = tuple((c - 255 + a) * 255 // a if a else 0 for c in now) + (a,)
                continue
            color = tuple(min(255, c * 255 // wt[x, y]) for c in sp[x, y])
            gap = [255 - c for c in color]
            size = sum(v * v for v in gap)
            if size < 3000:      # 원래 흰 부분(옷의 줄)은 그대로 둔다
                continue
            now = px[x, y]
            alpha = sum((255 - now[i]) * gap[i] for i in range(3)) / size
            if alpha < 0.97:
                px[x, y] = color + (max(0, int(alpha * 255)),)
    return result


def line_up(img, pose):
    """크기를 맞추고 지퍼 맨 위가 같은 자리에 오게 자른다."""
    (cx, cy), s = pose["collar"], pose["scale"]
    zoom = OUT_WIDTH / (VIEW[2] - VIEW[0])
    box = [round(v) for v in (cx + VIEW[0] / s, cy + VIEW[1] / s,
                              cx + VIEW[2] / s, cy + VIEW[3] / s)]
    size = (OUT_WIDTH, round((VIEW[3] - VIEW[1]) * zoom))
    return img.crop(box).resize(size, Image.Resampling.LANCZOS)


def save_checks(frames):
    w, h = frames[0].size
    sheet = Image.new("RGB", (w * 2, h * len(frames)), "black")
    sheet.paste((0, 200, 0), (w, 0, w * 2, h * len(frames)))
    for i, frame in enumerate(frames):
        sheet.paste(frame, (0, h * i), frame)
        sheet.paste(frame, (w, h * i), frame)
    sheet.save(OUT / "check.png")
    flat = []
    for frame in frames:
        page = Image.new("RGB", (w, h), (70, 110, 160))
        page.paste(frame, (0, 0), frame)
        flat.append(page)
    flat[0].save(OUT / "check.gif", save_all=True, append_images=flat[1:],
                 duration=700, loop=0)


def make_frame(name):
    pose = POSES[name]
    img = Image.open(ART / f"{name}.png").convert("RGB")
    frame = line_up(cut_out(img, pose), pose)
    frame.save(OUT / f"{name}.png")
    return frame


def main():
    OUT.mkdir(exist_ok=True)
    with Pool(len(POSES)) as pool:  # 세 장을 동시에 처리한다
        frames = pool.map(make_frame, POSES)
    save_checks(frames)
    print("끝:", ", ".join(POSES), frames[0].size)


if __name__ == "__main__":
    main()
