"""RUCKUS touch-control art. Every pixel is placed by integer maths, no scaling, no anti-aliasing.
Run from repo root:  python3 tools/ui/make_ui.py
Outputs to assets/ui/.  Three styles: a = thin ring + arrows, b = big disc, c = ornate ring.
"""
import numpy as np
from PIL import Image
import os
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'ui')
os.makedirs(OUT, exist_ok=True)

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4)) + (255,)

class Canvas:
    def __init__(s, w, h): s.w, s.h = w, h; s.a = np.zeros((h, w, 4), np.uint8)
    def put(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.a[y, x] = c if len(c) == 4 else (*c, 255)
    def d2(s, x, y): return (x - (s.w - 1) / 2) ** 2 + (y - (s.h - 1) / 2) ** 2
    def disc(s, r, c):
        for y in range(s.h):
            for x in range(s.w):
                if s.d2(x, y) <= r * r + r * 0.5: s.put(x, y, c)
    def ring(s, r, c, t=1):
        r0 = r - t
        for y in range(s.h):
            for x in range(s.w):
                d = s.d2(x, y)
                if d <= r * r + r * 0.5 and d > r0 * r0 + r0 * 0.5: s.put(x, y, c)
    def shaded(s, r, bands, light=(-0.6, -0.8), cx=None, cy=None, bias=0.0):
        """flat bands, lit from top-left. bands = list of colours light->dark"""
        mx, my = (s.w - 1) / 2, (s.h - 1) / 2
        for y in range(s.h):
            for x in range(s.w):
                if s.d2(x, y) <= r * r + r * 0.5:
                    v = ((x - mx) * -light[0] + (y - my) * -light[1]) / r   # +1 = toward the light side
                    v = (1 - v) / 2 + bias                                  # 0 lit .. 1 shade
                    s.put(x, y, bands[min(len(bands) - 1, max(0, int(v * len(bands))))])
    def save(s, name): Image.fromarray(s.a).save(os.path.join(OUT, name))

def tri(cv, cx, cy, d, size, c):
    """filled triangle pointing in direction d=(dx,dy) from tip at (cx,cy)"""
    for k in range(size):
        half = k
        for j in range(-half, half + 1):
            if d == (0, -1): cv.put(cx + j, cy + k, c)
            if d == (0, 1): cv.put(cx + j, cy - k, c)
            if d == (-1, 0): cv.put(cx + k, cy + j, c)
            if d == (1, 0): cv.put(cx - k, cy + j, c)

def chevron(cv, cx, cy, d, arm, t, c):
    for k in range(arm + 1):
        for o in range(t):
            if d == (0, -1):
                cv.put(cx - k, cy + k + o, c); cv.put(cx + k, cy + k + o, c)
            if d == (0, 1):
                cv.put(cx - k, cy - k - o, c); cv.put(cx + k, cy - k - o, c)
            if d == (-1, 0):
                cv.put(cx + k + o, cy - k, c); cv.put(cx + k + o, cy + k, c)
            if d == (1, 0):
                cv.put(cx - k - o, cy - k, c); cv.put(cx - k - o, cy + k, c)

W, LIGHT, MIDL, MID, DARK, DEEP, INK = map(hexc, ['#f4f6fa', '#d9dde6', '#b4b9c7', '#8a90a3', '#4a4f63', '#2a2d3c', '#16171f'])
DIRS = [(0, -1), (1, 0), (0, 1), (-1, 0)]

# ---------------- style A: thin ring + arrows ----------------
cv = Canvas(49, 49); cv.disc(14, DEEP); cv.ring(14, DARK); cv.ring(24, LIGHT)
for d in DIRS: tri(cv, 24 + d[0] * 19, 24 + d[1] * 19, d, 3, W) if False else None
tri(cv, 24, 16, (0, -1), 3, W); tri(cv, 32, 24, (-1, 0), 3, W)  # placeholders overwritten below
cv = Canvas(49, 49); cv.disc(14, DEEP); cv.ring(14, DARK); cv.ring(24, LIGHT)
# arrows sit between the rings, tips pointing outward
for (dx, dy) in DIRS:
    # outward-pointing triangle: tip at distance 21, base at 18.
    tipx, tipy = 24 + dx * 21, 24 + dy * 21
    tri(cv, tipx, tipy, (-dx, -dy), 4, W) if False else None
for (dx, dy) in DIRS:
    for k in range(4):                         # k=0 base (wide), k=3 tip
        w = 3 - k
        for j in range(-w, w + 1):
            px = 24 + dx * (17 + k) + (j if dx == 0 else 0)
            py = 24 + dy * (17 + k) + (j if dy == 0 else 0)
            cv.put(px, py, W)
cv.save('stick_base_a.png')
k = Canvas(21, 21); k.disc(10, MID); k.shaded(9, [W, LIGHT, MIDL], bias=0.0); k.ring(5, MIDL); k.save('stick_knob_a.png')

# ---------------- style B: big disc ----------------
cv = Canvas(49, 49); cv.disc(24, hexc('#1b1d29')); cv.disc(20, hexc('#232636')); cv.save('stick_base_b.png')
k = Canvas(33, 33); k.disc(16, MID); k.shaded(15, [LIGHT, LIGHT, MIDL]); k.disc(10, MIDL)
k.shaded(10, [MIDL, LIGHT, W], light=(0.6, 0.8)); k.ring(10, hexc('#9aa0b3')); k.save('stick_knob_b.png')

# ---------------- style C: ornate ring ----------------
cv = Canvas(49, 49); cv.disc(24, MIDL); cv.disc(23, LIGHT); cv.ring(23, W)
cv.disc(21, DARK); cv.ring(21, MID)
cv.disc(16, hexc('#3a3e52')); cv.ring(16, DEEP)
# diagonal ornament: darker slices on the diagonals between r=17 and r=20
for y in range(49):
    for x in range(49):
        dx, dy = x - 24, y - 24; d = dx * dx + dy * dy
        if 17 * 17 < d <= 20 * 20 and abs(abs(dx) - abs(dy)) <= 3: cv.put(x, y, DEEP)
for d in DIRS: chevron(cv, 24 + d[0] * 18, 24 + d[1] * 18, d, 4, 2, W)
cv.save('stick_base_c.png')
k = Canvas(19, 19); k.disc(9, DARK); k.shaded(8, [W, LIGHT, MIDL]); k.save('stick_knob_c.png')

# ---------------- jump buttons: 2 frames (up, pressed) of 32x32 ----------------
def arrow_up(cv, c, oy=0):
    for k in range(5):
        for j in range(-k, k + 1): cv.put(15 + j + (1 if False else 0), 9 + k + oy, c)
    for y in range(14, 20):
        for x in (14, 15, 16): cv.put(x, y + oy, c)

def btn_sheet(name, draw):
    sheet = Canvas(64, 32)
    for f in (0, 1):
        c = Canvas(32, 32); draw(c, f == 1)
        sheet.a[:, f * 32:(f + 1) * 32] = c.a
    sheet.save(name)

def btn_a(c, down):
    c.disc(15, DEEP if not down else DARK); c.ring(15, LIGHT if not down else MID); arrow_up(c, W if not down else LIGHT, 1 if down else 0)
def btn_b(c, down):
    c.disc(15, hexc('#1b1d29')); c.shaded(14, [W, LIGHT, MIDL] if not down else [MIDL, LIGHT, LIGHT], light=(-0.6, -0.8))
    c.disc(9, MIDL if not down else LIGHT); arrow_up(c, DARK, 1 if down else 0)
def btn_c(c, down):
    c.disc(15, MIDL); c.disc(14, LIGHT if not down else MID); c.ring(14, W if not down else MIDL); c.disc(12, DARK if not down else DEEP); c.ring(12, MID)
    arrow_up(c, W, 1 if down else 0)
btn_sheet('btn_a.png', btn_a); btn_sheet('btn_b.png', btn_b); btn_sheet('btn_c.png', btn_c)

# ---------------- style-switch button: 3 frames of 20x13 showing 1/2/3 ----------------
G = {'1': ['.#.', '##.', '.#.', '.#.', '###'], '2': ['##.', '..#', '.#.', '#..', '###'], '3': ['##.', '..#', '.#.', '..#', '##.']}
sheet = Canvas(60, 13)
for i, ch in enumerate('123'):
    c = Canvas(20, 13); c.a[:] = 0
    for y in range(13):
        for x in range(20):
            edge = x in (0, 19) or y in (0, 12)
            c.put(x, y, MID if edge else hexc('#20232f'))
    for y, row in enumerate(G[ch]):
        for x, v in enumerate(row):
            if v == '#': c.put(8 + x, 4 + y, W)
    sheet.a[:, i * 20:(i + 1) * 20] = c.a
sheet.save('style_btn.png')

# ---------------- title: RUCKUS in a 5x7 pixel font ----------------
F = {'R': ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
     'U': ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
     'C': ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
     'K': ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
     'S': ['.####', '#....', '#....', '.###.', '....#', '....#', '####.']}
t = Canvas(6 * 6 - 1, 7)
for i, ch in enumerate('RUCKUS'):
    for y, row in enumerate(F[ch]):
        for x, v in enumerate(row):
            if v == '#': t.put(i * 6 + x, y, INK)
t.save('title.png')
print('ui assets written to', os.path.abspath(OUT))
