"""The look of the game's own enemies and items, as numbers, so borrowed art can be brought into it:
a 1 pixel BLACK outline, one shared dusty palette, deep shadows, few flat tones, hard light. Measured from assets/enemies/*.png and the first items."""
from PIL import Image
BLACK = (0, 0, 0)
RAMPS = {      # dark to light; taken from the enemy sheets, the bomb, the boomerang, the water gun and the diamond sword
    'stone': '322642 4b2d5f 6c5676 918091 baabba f0e8e4', 'steel': '25224d 464c6c 5e6e8f 94a1b6 c4cbdb f0e8e4', 'red': '490406 7a1434 cd283e e896a0 f0e8e4', 'green': '143c24 227028 54c82c aaf06e e6ffc0',
    'olive': '303721 47562f 607546 8d9a48 b7c584 e4e8c0', 'blue': '1b2a4a 344e96 6e96eb cde1fa f4f8ff', 'teal': '082520 0e3f36 1f8a7a 2bc7ac a4fdf0', 'wood': '34291e 624630 826244 ad8b61 d8bc8c f4e6c4',
    'clay': '3a1810 562c16 b0682e e49a48 f6c476 fff0c8', 'gold': '5a2c0c a85a14 fba70f fee955 fff6c0', 'violet': '24123c 4b2d5f 7c3ca0 b070e0 e4c4ff', 'pink': '4a1038 8c2060 d8488c f896c0 ffe0ec', 'coal': '141016 28272a 403b3f 626f8d 94a1b6'}
RAMPS = {k: [tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) for h in v.split()] for k, v in RAMPS.items()}
ALL = sorted({c for r in RAMPS.values() for c in r})
def lab(c):
    v = [x / 255 for x in c]; v = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v]; m = ((.4124, .3576, .1805), (.2126, .7152, .0722), (.0193, .1192, .9505)); w = (.95047, 1, 1.08883)
    f = [(lambda t: t ** (1 / 3) if t > .008856 else 7.787 * t + 16 / 116)(sum(a * b for a, b in zip(r, v)) / k) for r, k in zip(m, w)]; return (116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2]))
LAB = {c: lab(c) for c in ALL}
def lum(c): return lab(c)[0]
def near(c, pool=None, dl=0):
    l, a, b = lab(c); l += dl; return min(pool or ALL, key=lambda q: (LAB[q][0] - l) ** 2 * .8 + (LAB[q][1] - a) ** 2 + (LAB[q][2] - b) ** 2)
def solid(im):
    im = im.convert('RGBA'); a = im.getchannel('A').point(lambda v: 255 if v > 127 else 0); im.putalpha(a); bb = a.getbbox(); return im.crop(bb) if bb else im
def edge(im):
    p = im.load(); W, H = im.size; on = lambda x, y: 0 <= x < W and 0 <= y < H and p[x, y][3]
    return [(x, y) for y in range(H) for x in range(W) if p[x, y][3] and not all(on(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
def peel(im, dark=22, times=3):
    """take the old dark outline off, however thick it is"""
    im = im.copy()
    for _ in range(times):
        p = im.load(); e = [q for q in edge(im) if lum(p[q][:3]) < dark]
        if not e: break
        for q in e: p[q] = (0, 0, 0, 0)
    return im
def shrink(im, k, detail=1.6):
    """each new pixel takes one colour that is under it: the most common one, but bright and very dark spots (eyes, glints, cracks) count for more, so small features survive"""
    if k >= 1: return im
    w, h = max(1, round(im.width * k)), max(1, round(im.height * k)); o = Image.new('RGBA', (w, h)); p = im.load(); q = o.load(); L = {}
    cs = [c[:3] for _, c in im.getcolors(1 << 20) if c[3]]; ls = {c: lum(c) for c in cs}; mid = sorted(ls.values())[len(ls) // 2]
    for y in range(h):
        for x in range(w):
            n = {}; s = t = 0; x0, x1, y0, y1 = x * im.width / w, (x + 1) * im.width / w, y * im.height / h, (y + 1) * im.height / h
            for j in range(int(y0), min(im.height, int(y1 + .999))):
                for i in range(int(x0), min(im.width, int(x1 + .999))):
                    a = (min(x1, i + 1) - max(x0, i)) * (min(y1, j + 1) - max(y0, j)); t += a; c = p[i, j]
                    if c[3]: s += a; c = c[:3]; n[c] = n.get(c, 0) + a * (1 + (detail - 1) * min(1, abs(ls[c] - mid) / 45))
            if s >= t * .5: q[x, y] = max(n.items(), key=lambda e: e[1])[0] + (255,)
    return o
def ink(im, col=BLACK):
    s = Image.new('RGBA', (im.width + 2, im.height + 2)); s.paste(im, (1, 1)); p = s.load(); src = s.copy().load()
    for y in range(s.height):
        for x in range(s.width):
            if not src[x, y][3] and any(0 <= x + a < s.width and 0 <= y + b < s.height and src[x + a, y + b][3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): p[x, y] = col + (255,)
    return s
def house(im, dl=0, pool=None, keep=9):
    """every colour becomes one of ours; the rare ones melt into their neighbours so a picture stays at a few flat tones"""
    im = im.copy(); p = im.load(); m = {}; n = {}
    pool = pool and [c for r in pool for c in RAMPS[r]]
    for y in range(im.height):
        for x in range(im.width):
            c = p[x, y]
            if c[3]: m.setdefault(c[:3], near(c[:3], pool, dl)); q = m[c[:3]]; p[x, y] = q + (255,); n[q] = n.get(q, 0) + 1
    top = sorted(n, key=lambda c: -n[c])[:keep]
    for y in range(im.height):
        for x in range(im.width):
            c = p[x, y]
            if c[3] and c[:3] not in top: p[x, y] = near(c[:3], top) + (255,)
    return im
def shade(im, light=1, dark=1):
    """hard cel light from the top left for flat pictures: a lit rim up left, a shadow crescent down right, both one step along the colour's own ramp"""
    s = im.copy(); p = im.load(); q = s.load(); W, H = im.size; on = lambda x, y: 0 <= x < W and 0 <= y < H and p[x, y][3]; of = {c: (r, i) for r in RAMPS.values() for i, c in enumerate(r)}
    d = max(2, round(min(W, H) * .22)); u = max(1, round(min(W, H) * .1))
    for y in range(H):
        for x in range(W):
            c = p[x, y]
            if not c[3] or c[:3] not in of: continue
            r, i = of[c[:3]]; st = 0
            if not on(x + d, y + d): st = -dark
            elif not on(x - u, y - u): st = light
            q[x, y] = r[max(0, min(len(r) - 1, i + st))] + (255,)
    return s
