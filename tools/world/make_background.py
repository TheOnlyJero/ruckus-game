"""Turns the volcano reference photo into the pixel-art stage background, and draws the stage pieces.
Run from the repo root:  python3 tools/world/make_background.py   -> assets/world/
Edit this script, never the PNGs.
"""
import os, random
from PIL import Image
HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, '..', '..', 'assets', 'world'); os.makedirs(OUT, exist_ok=True)
W, H = 480, 270

# ---- background: reference -> 480x270 -> 32 colours (flat bands, no grain) ----
ref = Image.open(os.path.join(HERE, 'reference_volcano.jpg')).convert('RGB')
h = round(ref.height * W / ref.width)                     # scale to the game width
big = ref.resize((W, h), Image.LANCZOS)
top = 38                                                  # crop: keeps clouds, peak and jungle
big = big.crop((0, top, W, top + H))
q = big.quantize(32, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
# the lava is tiny and median-cut drops it, so map the orange pixels to their own 4-step ramp
LAVA = [(150, 40, 20), (205, 70, 28), (240, 110, 40), (255, 170, 80)]
bp, qp = big.load(), q.load()
for y in range(H):
    for x in range(W):
        r, g, b = bp[x, y]
        if r > 140 and r - b > 90 and r - g > 45:
            k = min(3, max(0, int((r + g * 0.5 - 200) / 55)))
            qp[x, y] = LAVA[k]
q.save(os.path.join(OUT, 'bg_volcano.png'))

# ---- stage pieces (palette taken from the background: volcano rock + jungle moss) ----
ROCK = [(38, 40, 46), (56, 58, 66), (78, 80, 90), (102, 104, 112)]
MOSS = [(44, 96, 34), (72, 134, 44), (112, 172, 62)]
rnd = random.Random(7)

def main_stage(w=280, h=56):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); px = im.load()
    for x in range(w):
        # underside tapers like a floating island
        depth = h - int(abs(x - w / 2) / (w / 2) ** 1 * 0.0) - int(((abs(x - w / 2) / (w / 2)) ** 2.2) * 30)
        for y in range(depth):
            t = y / h
            if y < 3: c = MOSS[2] if y == 0 else MOSS[1]
            elif y < 7: c = MOSS[0]
            else:
                bx, by = x // 14, y // 6
                v = (bx * 37 + by * 71 + (by % 2) * 19) % 9          # brick-like blocks, offset every other row
                c = ROCK[1 if v < 4 else 2 if v < 7 else 1]
                if x % 14 == 0 or y % 6 == 0: c = ROCK[0]          # mortar lines
                elif y % 6 == 1: c = ROCK[3] if v > 5 else c
                if t > 0.62: c = ROCK[0] if (x + y) % 7 else ROCK[1]
            px[x, y] = c + (255,)
    # cracks
    for _ in range(14):
        x, y = rnd.randrange(8, w - 8), rnd.randrange(10, h - 14)
        for k in range(rnd.randrange(4, 9)):
            if px[x, y][3]: px[x, y] = ROCK[0] + (255,)
            x += rnd.choice((-1, 0, 1)); y += 1
    # moss drips
    for x in range(0, w, 3):
        if rnd.random() < 0.5 and px[x, 7][3]: px[x, 7] = MOSS[0] + (255,); px[x, 8] = MOSS[0] + (255,) if rnd.random() < 0.5 else px[x, 8]
    im.save(os.path.join(OUT, 'stage_main.png'))

def plat(w=72, h=8):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); px = im.load()
    for x in range(w):
        for y in range(h - (2 if x < 2 or x > w - 3 else 0) - (1 if x < 4 or x > w - 5 else 0)):
            px[x, y] = (MOSS[2] if y == 0 else MOSS[1] if y == 1 else ROCK[1] if y < 6 else ROCK[0]) + (255,)
    im.save(os.path.join(OUT, 'stage_plat.png'))

main_stage(); plat()
print('world art written to', os.path.abspath(OUT))
