"""Turns the jungle reference photo into the pixel-art stage background, and draws the ground arena.
Run from the repo root:  python3 tools/world/make_background.py   -> assets/world/
Edit this script, never the PNGs.
"""
import os, math, random
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, '..', '..', 'assets', 'world'); os.makedirs(OUT, exist_ok=True)
W, H = 480, 270
GROUND_Y = 190                                           # top of the arena floor (see src/levels/arena.js)
INK = (20, 18, 16)                                       # arena outline colour

# ---- background: photo -> 480x270 -> 56 colours, vivid and crisp ----
ref = Image.open(os.path.join(HERE, 'reference_jungle.jpg')).convert('RGB')
big = ref.resize((W, round(ref.height * W / ref.width)), Image.LANCZOS)
top = 90
big = big.crop((0, top, W, top + H))
big = ImageEnhance.Color(big).enhance(1.35)              # the photo is vivid; quantizing mutes it, so push it
big = ImageEnhance.Contrast(big).enhance(1.12)
big = big.filter(ImageFilter.UnsharpMask(radius=1.2, percent=140, threshold=2))   # crisp leaf edges
q = big.quantize(56, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
q.save(os.path.join(OUT, 'bg_jungle.png'))

# ---- foreground ferns: the bottom of the background, drawn IN FRONT of the arena so it sits in the ground ----
FG_TOP = 228
fg = Image.new('RGBA', (W, H - FG_TOP), (0, 0, 0, 0)); fp, qp = fg.load(), q.load()
for x in range(W):
    edge = 6 + 4 * math.sin(x * 0.21) + 3 * math.sin(x * 0.57 + 1.3) + 2 * math.sin(x * 1.3)   # ragged fern tops
    for y in range(int(edge), H - FG_TOP):
        fp[x, y] = qp[x, y + FG_TOP] + (255,)
fg.save(os.path.join(OUT, 'fg_ferns.png'))

# ---- the arena: a flat ground slab of rock and moss, with an outline ----
ROCK = [(62, 52, 44), (92, 79, 64), (124, 108, 86), (154, 137, 110)]
MOSS = [(40, 98, 36), (78, 156, 50), (128, 204, 72)]
rnd = random.Random(11)

def arena(w=420, h=80):
    rock = np.zeros((h, w, 3), np.uint8)
    seeds = np.array([(rnd.uniform(0, w), rnd.uniform(0, h)) for _ in range(120)])
    cols = [rnd.choice([1, 1, 2, 2, 3]) for _ in seeds]
    ys, xs = np.mgrid[0:h, 0:w]
    d = np.sqrt((xs[..., None] - seeds[:, 0]) ** 2 + ((ys[..., None] - seeds[:, 1]) * 1.4) ** 2)
    order = np.argsort(d, axis=2); d1 = np.take_along_axis(d, order[..., :1], 2)[..., 0]; d2 = np.take_along_axis(d, order[..., 1:2], 2)[..., 0]
    idx = order[..., 0]
    for y in range(h):
        for x in range(w):
            c = cols[idx[y, x]] - (1 if y > 46 else 0) - (1 if y > 64 else 0)       # darker toward the bottom
            if d2[y, x] - d1[y, x] < 1.6: c = 0                                      # cracks between stones
            rock[y, x] = ROCK[max(0, min(3, c))]
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); px = im.load()
    for x in range(w):
        # moss cap: ragged lower edge, bright top row
        cap = 5 + int(2 * math.sin(x * 0.35) + 1.5 * math.sin(x * 0.9 + 2) + (rnd.random() < 0.15))
        for y in range(h):
            if y == 0: c = MOSS[2]
            elif y < 2: c = MOSS[1]
            elif y < cap: c = MOSS[1] if (x + y) % 6 else MOSS[0]
            elif y < cap + 1: c = MOSS[0]
            else: c = tuple(rock[y, x])
            px[x, y] = c + (255,)
    # chamfer the top corners, round the whole thing a little at the left/right ends
    for r in range(4):
        for k in range(4 - r):
            px[k, r] = (0, 0, 0, 0); px[w - 1 - k, r] = (0, 0, 0, 0)
    # outline (1px, all around the silhouette; the bottom edge is hidden by the ferns anyway)
    out = Image.new('RGBA', (w + 2, h + 2), (0, 0, 0, 0)); op = out.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][3]: op[x + 1, y + 1] = px[x, y]
    src = out.copy().load()
    for y in range(h + 2):
        for x in range(w + 2):
            if src[x, y][3] == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w + 2 and 0 <= ny < h + 2 and src[nx, ny][3]: op[x, y] = INK + (255,); break
    # a darker line under the moss and a lit edge are enough; keep it clean
    out.save(os.path.join(OUT, 'arena_ground.png'))

arena()
print('world art written to', os.path.abspath(OUT))
