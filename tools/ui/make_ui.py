"""RUCKUS touch-control art. Every pixel is placed by integer maths: no scaling, no anti-aliasing.
Run from the repo root:  python3 tools/ui/make_ui.py      Output: assets/ui/
All sprites have ODD sizes so there is a true centre pixel (the game anchors on it).
Outlines are 2 px thick.
"""
import numpy as np
from PIL import Image
import os
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'ui')
os.makedirs(OUT, exist_ok=True)

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4)) + (255,)
W, LIGHT, MIDL, MID, DARK, DEEP, INK = map(hexc, ['#f4f6fa', '#d9dde6', '#b4b9c7', '#8a90a3', '#4a4f63', '#2a2d3c', '#16171f'])

class Canvas:
    def __init__(s, w, h): s.w, s.h = w, h; s.a = np.zeros((h, w, 4), np.uint8)
    def put(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.a[y, x] = c
    def d2(s, x, y): return (x - (s.w - 1) / 2) ** 2 + (y - (s.h - 1) / 2) ** 2
    def inside(s, x, y, r): return s.d2(x, y) <= r * r + r * 0.5
    def disc(s, r, c):
        for y in range(s.h):
            for x in range(s.w):
                if s.inside(x, y, r): s.put(x, y, c)
    def ring(s, r, c, t=1):
        for y in range(s.h):
            for x in range(s.w):
                if s.inside(x, y, r) and not s.inside(x, y, r - t): s.put(x, y, c)
    def shaded(s, r, bands, light=(-0.6, -0.8)):
        """flat colour bands, lit from the top-left (no gradients, no dither)"""
        mx, my = (s.w - 1) / 2, (s.h - 1) / 2
        for y in range(s.h):
            for x in range(s.w):
                if s.inside(x, y, r):
                    v = ((x - mx) * -light[0] + (y - my) * -light[1]) / r
                    s.put(x, y, bands[min(len(bands) - 1, max(0, int((1 - v) / 2 * len(bands))))])
    def save(s, name): Image.fromarray(s.a).save(os.path.join(OUT, name))

# ---------------- joystick base 49x49: two 2px rings + 4 arrows ----------------
C = 24
cv = Canvas(49, 49)
cv.disc(14, DEEP); cv.ring(14, DARK, 2); cv.ring(24, LIGHT, 2)
for dx, dy in [(0, -1), (1, 0), (0, 1), (-1, 0)]:
    for k in range(5):                         # triangle pointing outward: k=0 wide base .. k=4 tip
        half = 3 - (k * 3) // 4 if False else max(0, 3 - k)
        for j in range(-half, half + 1):
            cv.put(C + dx * (17 + k) + (j if dx == 0 else 0), C + dy * (17 + k) + (j if dy == 0 else 0), W)
cv.save('stick_base.png')

# ---------------- knob 23x23 ----------------
k = Canvas(23, 23); k.disc(11, MID); k.shaded(9, [W, LIGHT, MIDL]); k.ring(5, MIDL); k.save('stick_knob.png')

# ---------------- jump button: 2 frames (up, pressed) of 33x33, arrow centred on pixel (16,16) ----------------
def arrow_up(c, col, oy=0):
    # head: 5 rows wide 1,3,5,7,9 ; shaft: 6 rows, 3 wide.  total 11 rows centred on row 16 -> rows 11..21
    top = 11 + oy
    for k in range(5):
        for j in range(-k, k + 1): c.put(16 + j, top + k, col)
    for y in range(5, 11):
        for x in (15, 16, 17): c.put(x, top + y, col)

def button(down):
    c = Canvas(33, 33)
    c.disc(16, MID if down else LIGHT)                       # 2px outline
    c.disc(14, DARK if down else DEEP)
    arrow_up(c, LIGHT if down else W, 1 if down else 0)
    return c
sheet = Canvas(66, 33)
for f, down in enumerate((False, True)): sheet.a[:, f * 33:(f + 1) * 33] = button(down).a
sheet.save('btn.png')


# ---------------- punch + guard buttons: 2 frames (up, pressed) of 33x33. Icons drawn from the references the user sent ----------------
from PIL import ImageDraw
FIST = ['.........#####.......',      # front-on fist, from the reference the user sent: 4 knuckles (the 3rd one tallest),
        '.....##############..',      # 3 slits open at the bottom, the thumb side as a thin sliver on the right, the heel of the hand underneath
        '..#################..',
        '.##################..',
        '.############.#####..',
        '.############.#####..',
        '.########.###.#####..',
        '####.####.###.#####..',
        '####.####.###.#####.#',
        '####.####.###.#####.#',
        '####.####.###.#####.#',
        '####.####.###.####..#',
        '.###.####.###.####..#',
        '..##.####.###.###...#',
        '..##.###..###.##...##',
        '..................###',
        '..........###########',
        '.........############',
        '..........#########..']
def fist_mask():
    return np.array([[ch == '#' for ch in row] for row in FIST])

def shield_masks():
    """15x17 shield: flat top with cut corners, straight sides, pointed bottom. rim (outer) / gap / solid centre, like the reference"""
    hw = [4, 5, 6, 7, 7, 7, 7, 7, 7, 6, 6, 5, 4, 3, 2, 1, 0]
    S = np.zeros((17, 15), bool)
    for y, h in enumerate(hw): S[y, 7 - h:7 + h + 1] = True
    def erode(a):
        b = a.copy(); b[1:] &= a[:-1]; b[:-1] &= a[1:]; b[:, 1:] &= a[:, :-1]; b[:, :-1] &= a[:, 1:]
        b[0] = False; b[-1] = False; b[:, 0] = False; b[:, -1] = False
        return b
    E1 = erode(S); E2 = erode(E1)
    return S & ~E1, E2                                    # (white rim, white centre); the gap between them stays dark

def bomb_mask():
    """17x19 bomb: round body, cap, fuse and a spark, like the item (src/items). True = white"""
    m = np.zeros((19, 17), bool)
    for y in range(19):
        for x in range(17):
            if (x - 7.5) ** 2 / 7.6 ** 2 + (y - 12) ** 2 / 6.8 ** 2 <= 1: m[y, x] = True       # the body
    m[4:7, 6:10] = True                                                                          # the cap
    for k in range(4): m[3 - k // 2, 10 + k] = True                                              # the fuse, up and to the right
    for dx, dy in [(0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)]: m[0 + dy + 1, 15 + dx - 1 + 1 - 1] = True    # the spark
    return m

def icon_button(down, kind):
    c = Canvas(33, 33)
    c.disc(16, MID if down else LIGHT); c.disc(14, DARK if down else DEEP)
    col = LIGHT if down else W; oy = 1 if down else 0
    if kind == 'fist':
        m = fist_mask()
        for y in range(19):
            for x in range(21):
                if m[y, x]: c.put(6 + x, 7 + y + oy, col)
    elif kind == 'bomb':
        m = bomb_mask()
        for y in range(19):
            for x in range(17):
                if m[y, x]: c.put(8 + x, 7 + y + oy, col)
    else:
        rim, mid = shield_masks()
        for y in range(17):
            for x in range(15):
                if rim[y, x] or mid[y, x]: c.put(9 + x, 8 + y + oy, col)
    return c
for kind, name in (('fist', 'punch.png'), ('shield', 'guard.png'), ('bomb', 'special.png')):
    sheet = Canvas(66, 33)
    for f, down in enumerate((False, True)): sheet.a[:, f * 33:(f + 1) * 33] = icon_button(down, kind).a
    sheet.save(name)

# ---------------- title: RUCKUS, 5x7 pixel font ----------------
F = {'R': ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
     'U': ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
     'C': ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
     'K': ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
     'S': ['.####', '#....', '#....', '.###.', '....#', '....#', '####.']}
t = Canvas(35, 7)
for i, ch in enumerate('RUCKUS'):
    for y, row in enumerate(F[ch]):
        for x, v in enumerate(row):
            if v == '#': t.put(i * 6 + x, y, INK)
t.save('title.png')
print('ui assets written to', os.path.abspath(OUT))
