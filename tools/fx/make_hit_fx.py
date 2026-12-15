"""RUCKUS hit effects (manga-style impact bursts). Every pixel is placed by integer maths, no anti-aliasing.
Run from the repo root:  python3 tools/fx/make_hit_fx.py      Output: assets/fx/fx_<name>_<frame>.png  (frames 0 grow, 1 peak, 2 break up)
Look: white spiky body with a grey shade on the lower right (light from the top left), no outline."""
import math, os, random
import numpy as np
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'fx'); os.makedirs(OUT, exist_ok=True)
INK = (22, 16, 26, 255)

def dilate(m):
    d = m.copy(); d[1:] |= m[:-1]; d[:-1] |= m[1:]; d[:, 1:] |= m[:, :-1]; d[:, :-1] |= m[:, 1:]
    return d

def burst(w, h, cx, cy, r, n, seed, inner=0.5, hole=0.0, directional=False, light=(255, 255, 255), shade=(206, 214, 230)):
    """returns an RGBA image. directional: elongated streak trailing to the left (impact point at the right)"""
    rnd = random.Random(seed)
    sc = 4                                                     # draw at 4x, then keep a pixel if over half of its block is covered (crisp, no AA)
    im = Image.new('L', (w * sc, h * sc), 0); d = ImageDraw.Draw(im)
    pts, tips = [], []
    for i in range(2 * n):
        a = (i / (2 * n)) * math.tau + rnd.uniform(-0.12, 0.12)
        spike = i % 2 == 1
        k = rnd.uniform(0.55, 1.0) if spike else rnd.uniform(0.75, 1.05) * inner
        if rnd.random() < 0.22 and spike: k *= 1.35                                    # a few long spikes
        rad = r * k
        if directional:
            back = max(0.0, -math.cos(a))                                              # 0 in front, 1 straight behind
            rad *= (0.45 + 1.25 * back) if spike else (0.7 + 0.5 * back)
        x, y = cx + math.cos(a) * rad * (1.0 if not directional else 1.0), cy + math.sin(a) * rad * (0.8 if directional else 1.0)
        pts.append((x * sc, y * sc))
        if spike: tips.append((a, x, y))
    d.polygon(pts, fill=255)
    if hole > 0: d.ellipse([(cx - r * hole) * sc, (cy - r * hole) * sc, (cx + r * hole) * sc, (cy + r * hole) * sc], fill=0)
    a4 = np.array(im).reshape(h, sc, w, sc).mean(axis=(1, 3)) > 127
    body = a4
    # a few free-floating shards around the burst
    out = np.zeros((h, w, 4), np.uint8)
    ring = dilate(body) & ~body
    # ink hairlines continuing the longest spikes
    hair = np.zeros_like(body)
    for a, x, y in sorted(tips, key=lambda t: -math.hypot(t[1] - cx, t[2] - cy))[:max(2, n // 2)]:
        for s in range(1, 5):
            px, py = int(round(x + math.cos(a) * s)), int(round(y + math.sin(a) * s))
            if 0 <= px < w and 0 <= py < h and not body[py, px]: hair[py, px] = True
    yy, xx = np.mgrid[0:h, 0:w]
    shaded = body & (((xx - cx) + (yy - cy)) / max(1, r) > 0.28)                       # lower right
    out[body] = (*light, 255); out[shaded] = (*shade, 255)
    # (no outline or hairlines: the white burst stands on its own)
    return Image.fromarray(out)

def save(name, frames):
    for i, f in enumerate(frames): f.save(os.path.join(OUT, f'fx_{name}_{i}.png'))

def make(name, w, h, cx, cy, r, n, seed, directional=False, light=(255, 255, 255), shade=(206, 214, 230)):
    fr = [burst(w, h, cx, cy, r * 0.55, max(6, n - 3), seed, 0.55, 0, directional, light, shade),
          burst(w, h, cx, cy, r * 1.0, n, seed + 1, 0.5, 0, directional, light, shade),
          burst(w, h, cx, cy, r * 0.92, n - 1, seed + 2, 0.62, 0.42, directional, light, shade)]
    save(name, fr)

make('small', 31, 31, 15, 15, 14, 14, 3)                                   # jab, plain hits
make('big', 49, 49, 24, 24, 23, 20, 7)                                     # uppercut / long combos
make('slash', 53, 31, 40, 15, 26, 17, 11, directional=True)                 # cross + hook (flip for the other direction)
make('block', 25, 25, 12, 12, 11, 11, 5, light=(226, 238, 255), shade=(132, 176, 232))   # blocked: cool blue
print('fx written to', OUT)
