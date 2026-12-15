"""The molotov's break effects, as sprite sheets (1 sprite pixel = 1 game pixel, one row of equal frames, never scaled in the game):
  assets/fx/molotov_burst.png  the fire that flashes up where the bottle breaks (from tools/items/reference/molotov_fire.gif, the bomb's fire palette)
  assets/fx/molotov_patch.png  the flames that burn on the floor after it breaks, a loop (from molotov_patch.gif)
  assets/fx/glass_burst.png    the bottle breaking: a flash of the crack web (from broken_glass.jpg), then green glass shards flying out
  assets/fx/glass_shards.png   the shard pictures alone, for particles (8 shapes, each in 3 sizes' worth of detail)
  src/items/molotovFx.js       what the game reads (sizes, frames, anchors)
Run: python3 tools/items/make_molotov_fx.py
"""
import json, math, os, random, sys
import numpy as np
from PIL import Image, ImageSequence

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
REF = os.path.join(ROOT, 'tools', 'items', 'reference')
FX = os.path.join(ROOT, 'assets', 'fx')

# ---- palettes: the fire is the bomb's (the explosion sheets' red / orange / yellow); the glass is the molotov bottle's greens
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fire_style import FIRE, tone_mean                                                      # the 7 fire tones, shared by all fire sprites
GLASS_D, GLASS_M, GLASS_L = (40, 62, 44), (78, 108, 66), (138, 176, 112)                   # the bottle's dark / mid / light glass
EDGE, GLINT = (26, 0, 50), (232, 244, 220)                                                 # the outline colour of the items; a bright glint on the glass

def sheet_of(frames):
    w, h = frames[0].size
    s = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
    for k, f in enumerate(frames): s.paste(f, (k * w, 0))
    return s

# ====================================================================== fire
g = [f.convert('RGB') for f in ImageSequence.Iterator(Image.open(os.path.join(REF, 'molotov_fire.gif')))]
CELL = 6                                                                                   # one sprite pixel = 6 pixels of the 328 px GIF: a 55 x 55 puff
def puff(f):
    n = 328 // CELL
    a = np.array(f.crop((0, 0, n * CELL, n * CELL))).astype(float).reshape(n, CELL, n, CELL, 3).mean((1, 3))
    v = a.mean(2) / 255.0                                                                  # how hot: pale yellow-white is hottest, orange in the middle, red at the edges
    o = np.zeros((n, n, 4), 'uint8')
    for j in range(n):
        for i in range(n):
            if v[j, i] < 0.13: continue                                                    # dark = nothing there
            t = tone_mean(v[j, i])
            o[j, i, :3] = FIRE[t]; o[j, i, 3] = 255
    return Image.fromarray(o, 'RGBA')
pf = [puff(f) for f in g[1::2]]                                                            # every second frame: 11 frames
bs = [p.getbbox() for p in pf if p.getbbox()]
x0, y0, x1, y1 = min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)
fw, fh = x1 - x0, y1 - y0
fire = sheet_of([p.crop((x0, y0, x1, y1)) for p in pf]); fire.save(os.path.join(FX, 'molotov_burst.png'))
out = {'fire': dict(file='assets/fx/molotov_burst.png', frameW=fw, frameH=fh, frames=len(pf), fps=12, anchor=[fw // 2, fh - 2])}      # anchor: bottom middle, it flares up from the floor

# ====================================================================== the fire patch left on the floor (loops)
gp = [f.convert('RGB') for f in ImageSequence.Iterator(Image.open(os.path.join(REF, 'molotov_patch.gif')))]
def patch(f):
    n_w, n_h = 400 // CELL, 300 // CELL
    a = np.array(f.crop((0, 0, n_w * CELL, n_h * CELL))).astype(float).reshape(n_h, CELL, n_w, CELL, 3).mean((1, 3))
    v = a.mean(2) / 255.0
    o = np.zeros((n_h, n_w, 4), 'uint8')
    for j in range(n_h):
        for i in range(n_w):
            if v[j, i] < 0.2: continue                                                     # the soft red glow round the flames is left out: only flame is drawn
            t = tone_mean(v[j, i])
            o[j, i, :3] = FIRE[t]; o[j, i, 3] = 255
    m = o[..., 3] > 0                                                                       # lone specks (flying sparks) are dropped: they only make the frame taller
    nb = sum(np.roll(np.roll(m, dx, 1), dy, 0).astype(int) for dx in (-1, 0, 1) for dy in (-1, 0, 1)) - 1
    o[m & (nb < 2), 3] = 0
    return Image.fromarray(o, 'RGBA')
pp = [patch(f) for f in gp]
bs = [p.getbbox() for p in pp if p.getbbox()]
px0, py0, px1, py1 = min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)
pw, ph_ = px1 - px0, py1 - py0
sheet_of([p.crop((px0, py0, px1, py1)) for p in pp]).save(os.path.join(FX, 'molotov_patch.png'))
out['patch'] = dict(file='assets/fx/molotov_patch.png', frameW=pw, frameH=ph_, frames=len(pp), fps=11, anchor=[pw // 2, ph_ - 1])      # loops; bottom middle = on the floor

# ====================================================================== glass
# --- the crack web: built the way the photo's impact star is: spokes of different lengths from a bright middle, two broken rings, and a few long cracks.
#     (drawn as 1 px lines: a threshold of the photo itself turns into a blob at this size)
N = 41
def web_lines():
    r = random.Random(11); cs = N // 2; lines = []
    spokes = 14
    for k in range(spokes):
        a = 2 * math.pi * (k + r.uniform(-0.3, 0.3)) / spokes
        L = r.choice([9, 12, 14, 17, 20, 20])                                                # a few long cracks, the rest short
        lines.append(('spoke', a, 2.0, L))
    for ring, rad in enumerate((6.5, 12.5)):                                                  # the rings are pieces of a circle, not a full one
        a = r.uniform(0, 6.28)
        while a < 6.28 * (1 + 1):
            seg = r.uniform(0.5, 1.1); lines.append(('arc', a, rad, seg)); a += seg + r.uniform(0.15, 0.5)
    return lines
WEB = web_lines()
def web_frame(strength):
    """the crack web at strength 0..1 (how far from the middle it has spread)"""
    o = np.zeros((N, N, 4), 'uint8'); cs = N // 2
    def put(x, y, d):
        i, j = int(round(x)), int(round(y))
        if 0 <= i < N and 0 <= j < N and d <= strength * N / 2: o[j, i, :3] = GLINT if d < 4.5 else GLASS_L; o[j, i, 3] = 255
    for kind, a, p0, p1 in WEB:
        if kind == 'spoke':
            t = p0
            while t <= p1: put(cs + math.cos(a) * t, cs + math.sin(a) * t, t); t += 0.5
        else:
            t = 0.0
            while t <= p1: put(cs + math.cos(a + t) * p0, cs + math.sin(a + t) * p0, p0); t += 0.5 / p0
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1): put(cs + dx, cs + dy, 0)                                        # the bright middle
    return o

# --- the shards: thin angular pieces like the ones in the photo (slivers and little triangles), lit from the upper left
rnd = random.Random(7)
def shard(length, width, seed):
    r = random.Random(seed); S = int(length) + 4
    a = r.uniform(0, math.pi); ca, sa = math.cos(a), math.sin(a)
    # a thin quad: one end pointed, the other cut off at a slant
    pts = [(-length / 2, r.uniform(-0.2, 0.2) * width), (-length * 0.1, -width / 2), (length / 2, r.uniform(-0.3, 0.3) * width), (length * 0.15, width / 2)]
    pts = [(x * ca - y * sa + S / 2, x * sa + y * ca + S / 2) for x, y in pts]
    o = np.zeros((S, S, 4), 'uint8')
    def inside(px, py):
        s = 0
        for k in range(4):
            (x1, y1), (x2, y2) = pts[k], pts[(k + 1) % 4]
            c = (x2 - x1) * (py - y1) - (y2 - y1) * (px - x1)
            if c != 0: s = s or (1 if c > 0 else -1)
            if c != 0 and (1 if c > 0 else -1) != s: return False
        return True
    for j in range(S):
        for i in range(S):
            if inside(i + 0.5, j + 0.5):
                lit = (i + 0.5 - S / 2) * -0.7 + (j + 0.5 - S / 2) * -0.7                    # + = toward the upper left light
                o[j, i, :3] = GLASS_L if lit > 0.9 else GLASS_D if lit < -0.9 else GLASS_M; o[j, i, 3] = 255
    im = Image.fromarray(o, 'RGBA'); return im.crop(im.getbbox()) if im.getbbox() else im
def outline(im):
    """a dark 1 px edge round a shard, so it reads on any floor or sky (like the other items)"""
    a = np.array(im); h, w = a.shape[:2]; o = np.zeros((h + 2, w + 2, 4), 'uint8'); o[1:-1, 1:-1] = a
    m = o[..., 3] > 0; e = np.zeros_like(m)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): e |= np.roll(np.roll(m, dx, 1), dy, 0)
    o[e & ~m, :3] = EDGE; o[e & ~m, 3] = 255
    return Image.fromarray(o, 'RGBA')
SH = [outline(shard(8 + 3 * (k % 3), 3.0 + 0.8 * (k % 2), 100 + k)) for k in range(8)]
cellw = 16
ss = Image.new('RGBA', (cellw * len(SH), cellw), (0, 0, 0, 0))
for k, s in enumerate(SH): ss.paste(s, (k * cellw + (cellw - s.width) // 2, (cellw - s.height) // 2))
ss.save(os.path.join(FX, 'glass_shards.png'))
out['shards'] = dict(file='assets/fx/glass_shards.png', cell=cellw, count=len(SH))

# --- the burst: the web flashes in the first 3 frames while the shards fly out and fall (a fixed little simulation, so it is the same every time)
BW, BH, FR = 89, 60, 12
ox, oy = BW // 2, BH - 22                                                                   # the break point inside the frame
parts = []
for k in range(16):
    ang = -math.pi / 2 + rnd.uniform(-1.25, 1.25); sp = rnd.uniform(60, 150)
    parts.append(dict(s=SH[k % len(SH)], vx=math.cos(ang) * sp, vy=math.sin(ang) * sp * 1.0, rot=0))
frames = []
for f in range(FR):
    t = f / 20.0
    im = Image.new('RGBA', (BW, BH), (0, 0, 0, 0))
    if f < 4:
        w = Image.fromarray(web_frame([0.45, 0.8, 1.0, 1.0][f]), 'RGBA'); im.alpha_composite(w, (ox - N // 2, oy - N // 2))
    if f >= 1:
        for p in parts:
            tt = max(0, t - 0.02)
            x = ox + p['vx'] * tt; y = oy + p['vy'] * tt + 0.5 * 300 * tt * tt
            s = p['s']
            if f > 8 and (int(x) + int(y)) % 2: continue                                    # the last frames break up
            im.alpha_composite(s, (int(round(x - s.width / 2)), int(round(y - s.height / 2))))
    frames.append(im)
sheet_of(frames).save(os.path.join(FX, 'glass_burst.png'))
out['glass'] = dict(file='assets/fx/glass_burst.png', frameW=BW, frameH=BH, frames=FR, fps=20, anchor=[ox, oy])

js = """// GENERATED by tools/items/make_molotov_fx.py. Do not edit by hand; change the tool and run it again.
// The molotov's break effects: sheets of `frames` equal frames of frameW x frameH (1 sprite pixel = 1 game pixel, never scaled). anchor = the pixel that sits on the break point
// (fire: the middle of its bottom edge, on the floor; glass: where the bottle broke). shards: a row of `count` shard pictures, each in a `cell` x `cell` box, for particles.
export const MOLOTOV_FX = %s;
""" % json.dumps(out)
open(os.path.join(ROOT, 'src', 'items', 'molotovFx.js'), 'w').write(js)
print(json.dumps(out))
