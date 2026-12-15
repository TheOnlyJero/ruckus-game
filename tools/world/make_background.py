"""Draws all stage art. Run from the repo root:  python3 tools/world/make_background.py   -> assets/world/
Edit this script, never the PNGs.

 bg_volcano.png   800x300  volcano photo, pixelated (reference_volcano.jpg)
 bg_chamber.png   800x300  test chamber back wall (tiled panels, door, observation window)
 wall_tile.png    24x24    dark chamber wall / ceiling tile
 ground_tile.png  240x81   the ground (rock + moss, from the jungle reference), tiles sideways seamlessly
Stage centre is world x=240; backgrounds are drawn centred, bottom-aligned to world y=270.
"""
import os, math, random
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageDraw
HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, '..', '..', 'assets', 'world'); os.makedirs(OUT, exist_ok=True)
BW, BH = 800, 300
INK = (20, 18, 16)

# ------------------------------------------------------------------ volcano background
def volcano():
    ref = Image.open(os.path.join(HERE, 'reference_volcano.jpg')).convert('RGB')
    big = ref.resize((BW, round(ref.height * BW / ref.width)), Image.LANCZOS).crop((0, 112, BW, 112 + BH))
    big = ImageEnhance.Color(big).enhance(1.12)
    big = ImageEnhance.Contrast(big).enhance(1.05)
    q = big.quantize(48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    LAVA = [(150, 40, 20), (205, 70, 28), (240, 110, 40), (255, 170, 80)]   # median-cut drops the tiny lava, so it gets its own ramp
    bp, qp = big.load(), q.load()
    for y in range(BH):
        for x in range(BW):
            r, g, b = bp[x, y]
            if r > 140 and r - b > 90 and r - g > 45:
                qp[x, y] = LAVA[min(3, max(0, int((r + g * 0.5 - 200) / 55)))]
    q.save(os.path.join(OUT, 'bg_volcano.png'))

# ------------------------------------------------------------------ test chamber
WHITE = [(246, 248, 250), (232, 235, 239), (214, 218, 224)]      # panel tone, lit -> shaded
DARKP = [(118, 123, 132), (98, 103, 112), (78, 82, 91)]
SEAM = [(190, 196, 203), (176, 182, 190), (160, 166, 175)]
T = 24
BAYER = [[0, 2], [3, 1]]

def chamber():
    im = Image.new('RGB', (BW, BH)); px = im.load()
    dark_cells = {(c, r) for c, r in [(10, 9), (11, 9), (12, 9), (10, 10), (11, 10), (12, 10), (11, 11), (12, 11), (13, 11),
                                       (2, 7), (3, 7), (2, 8), (21, 4), (22, 4), (21, 5), (22, 5), (28, 10), (29, 10), (29, 9)]}
    cx, cy = BW / 2, BH * 0.55
    for y in range(BH):
        for x in range(BW):
            c, r = x // T, y // T
            lx, ly = x % T, y % T
            d = math.hypot((x - cx) / (BW * 0.55), (y - cy) / (BH * 0.9))            # soft vignette, banded
            lvl = int(max(0, min(2, d * 2.2 + (BAYER[y % 2][x % 2] - 1.5) * 0.16 - 0.25)))
            dark = (c, r) in dark_cells
            if lx == 0 or ly == 0: col = SEAM[lvl] if not dark else DARKP[2]
            elif lx == 1 or ly == 1: col = (WHITE if not dark else DARKP)[max(0, lvl - 1)]    # lit inner edge
            else: col = (WHITE if not dark else DARKP)[lvl]
            px[x, y] = col
    d = ImageDraw.Draw(im)
    ox, oy = 160, 30                                         # stage world (0,0) sits at bg (160, 30)
    def W(x, y): return (x + ox, y + oy)
    # exit door: dark opening in a lit frame, with a small yellow lamp above
    x0, y0, x1, y1 = *W(318, 126), *W(358, 190)
    d.rectangle([x0 - 3, y0 - 3, x1 + 3, y1], fill=(60, 64, 72)); d.rectangle([x0, y0, x1, y1], fill=(26, 28, 34))
    for k in range(y0 + 4, y1, 6): d.line([x0 + 2, k, x1 - 2, k], fill=(40, 43, 50))
    d.rectangle([(x0 + x1) // 2 - 3, y0 - 10, (x0 + x1) // 2 + 3, y0 - 6], fill=(255, 205, 70)); d.point(((x0 + x1) // 2, y0 - 11), fill=(255, 235, 150))
    # observation window, top right: frame, bluish glass, a tiny figure behind it
    x0, y0, x1, y1 = *W(396, 22), *W(452, 54)
    d.rectangle([x0 - 3, y0 - 3, x1 + 3, y1 + 3], fill=(70, 75, 84)); d.rectangle([x0, y0, x1, y1], fill=(98, 128, 148))
    for k in range(y0, y1 + 1, 2): d.line([x0, k, x1, k], fill=(88, 116, 136))
    d.rectangle([x0 + 22, y0 + 14, x0 + 28, y1], fill=(30, 34, 42)); d.ellipse([x0 + 21, y0 + 6, x0 + 29, y0 + 14], fill=(30, 34, 42))
    d.line([x0, y0, x1, y0], fill=(150, 176, 192))
    # wall vent, left
    x0, y0 = W(64, 84)
    d.rectangle([x0, y0, x0 + 30, y0 + 22], fill=(120, 126, 135)); d.rectangle([x0 + 2, y0 + 2, x0 + 28, y0 + 20], fill=(48, 52, 60))
    for k in range(y0 + 4, y0 + 20, 3): d.line([x0 + 3, k, x0 + 27, k], fill=(92, 98, 108))
    im.save(os.path.join(OUT, 'bg_chamber.png'))

    # dark wall / ceiling tile (seamless)
    wt = Image.new('RGB', (T, T)); p = wt.load()
    for y in range(T):
        for x in range(T):
            c = (84, 89, 97)
            if x == 0 or y == 0: c = (112, 117, 126)
            elif x == T - 1 or y == T - 1: c = (58, 62, 69)
            if (x in (3, T - 4)) and (y in (3, T - 4)): c = (140, 146, 154)      # rivets
            p[x, y] = c
    wt.save(os.path.join(OUT, 'wall_tile.png'))

# ------------------------------------------------------------------ the ground (rock + moss), seamless sideways
ROCK = [(62, 52, 44), (92, 79, 64), (124, 108, 86), (154, 137, 110)]
MOSS = [(40, 98, 36), (78, 156, 50), (128, 204, 72)]

def ground(w=240, h=80):
    rnd = random.Random(11)
    seeds = np.array([(rnd.uniform(0, w), rnd.uniform(0, h)) for _ in range(90)])
    cols = [rnd.choice([1, 1, 2, 2, 3]) for _ in seeds]
    ys, xs = np.mgrid[0:h, 0:w]
    dx = np.abs(xs[..., None] - seeds[:, 0]); dx = np.minimum(dx, w - dx)           # wraps, so it tiles
    d = np.sqrt(dx ** 2 + ((ys[..., None] - seeds[:, 1]) * 1.4) ** 2)
    order = np.argsort(d, axis=2)
    d1 = np.take_along_axis(d, order[..., :1], 2)[..., 0]; d2 = np.take_along_axis(d, order[..., 1:2], 2)[..., 0]
    idx = order[..., 0]
    im = Image.new('RGBA', (w, h + 1), (0, 0, 0, 0)); px = im.load()
    for x in range(w):
        cap = 5 + int(round(2 * math.sin(2 * math.pi * 7 * x / w) + 1.5 * math.sin(2 * math.pi * 17 * x / w + 2)))
        px[x, 0] = INK + (255,)                                                      # top outline
        for y in range(h):
            if y == 0: c = MOSS[2]
            elif y < 2: c = MOSS[1]
            elif y < cap: c = MOSS[1] if (x + y) % 6 else MOSS[0]
            elif y < cap + 1: c = MOSS[0]
            else:
                k = cols[idx[y, x]] - (1 if y > 46 else 0) - (1 if y > 64 else 0)
                if d2[y, x] - d1[y, x] < 1.6: k = 0
                c = ROCK[max(0, min(3, k))]
            px[x, y + 1] = c + (255,)
    im.save(os.path.join(OUT, 'ground_tile.png'))

volcano(); chamber(); ground()
print('world art written to', os.path.abspath(OUT))
