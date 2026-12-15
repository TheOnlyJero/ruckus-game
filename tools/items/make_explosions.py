"""Turns the two explosion GIFs in tools/items/reference/ into game sprite sheets in the shared fire style (5 tones, see fire_sample).
Writes assets/fx/bomb_blast.png, assets/fx/bomb_pillar.png (one row of equal frames, 1 sprite pixel = 1 game pixel) and src/items/explosions.js (what the game reads).
Run: python3 tools/items/make_explosions.py
  bomb_blast  : the round shockwave (drawn on an ~8.9 px grid; the first 4 frames of the GIF are the lit bomb and are skipped)
  bomb_pillar : the grounded fire pillar that rolls into smoke (drawn on a 4 px grid, transparent background)
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageSequence

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
REF = os.path.join(ROOT, 'tools', 'items', 'reference')

def frames(name):
    return [f.convert('RGBA') for f in ImageSequence.Iterator(Image.open(os.path.join(REF, name)))]

def sample(f, cell, cols, rows, is_bg):
    """one sprite pixel per drawn cell: the colour at the cell's centre"""
    o = Image.new('RGBA', (cols, rows), (0, 0, 0, 0)); px = f.load(); op = o.load()
    for j in range(rows):
        for i in range(cols):
            x, y = min(f.width - 1, int((i + 0.5) * cell)), min(f.height - 1, int((j + 0.5) * cell))
            c = px[x, y]
            if not is_bg(c): op[i, j] = (c[0], c[1], c[2], 255)
    return o

# the fire style shared with the molotov effects (tools/items/fire_style.py): every sprite pixel takes the AVERAGE of its cell (not the colour at its middle) and its heat picks one of 7 fire tones.
from fire_style import FIRE, tone_mean, tone_green
def fire_sample(f, cell, cols, rows, is_bg, by_mean=False):
    import numpy as np
    a = np.array(f).astype(float); bgm = np.zeros(a.shape[:2], bool)
    for y in range(a.shape[0]):
        for x in range(a.shape[1]): bgm[y, x] = is_bg(tuple(a[y, x].astype(int)))
    o = Image.new('RGBA', (cols, rows), (0, 0, 0, 0)); op = o.load()
    for j in range(rows):
        for i in range(cols):
            y0, y1, x0, x1 = int(j * cell), max(int(j * cell) + 1, int((j + 1) * cell)), int(i * cell), max(int(i * cell) + 1, int((i + 1) * cell))
            m = ~bgm[y0:y1, x0:x1]
            if m.size == 0 or m.mean() < 0.5: continue                                      # mostly background: nothing here
            px = a[y0:y1, x0:x1][m]
            if by_mean: t = tone_mean(px.mean() / 255.0)                                    # a source drawn in real fire colours (the pillar): heat = how bright
            else: t = tone_green(px[:, 1].mean() / 255.0)                                   # flat red / yellow (the blast): heat = how much green
            op[i, j] = FIRE[t] + (255,)
    return o

def build(imgs):
    bs = [i.getbbox() for i in imgs if i.getbbox()]
    x0, y0, x1, y1 = min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)
    w, h = x1 - x0, y1 - y0
    sheet = Image.new('RGBA', (w * len(imgs), h), (0, 0, 0, 0))      # the same box is cropped from every frame, so the anchor stays put
    for k, im in enumerate(imgs): sheet.paste(im.crop((x0, y0, x1, y1)), (k * w, 0))
    return sheet, w, h

out = {}
g = frames('bomb_blast.gif'); bg = g[0].getpixel((5, 5))
blast = [fire_sample(f, 800 / 90.0, 90, 68, lambda c: sum(abs(a - b) for a, b in zip(c[:3], bg[:3])) < 60) for f in g[4:]]
sheet, w, h = build(blast); sheet.save(os.path.join(ROOT, 'assets', 'fx', 'bomb_blast.png'))
out['blast'] = dict(file='assets/fx/bomb_blast.png', frameW=w, frameH=h, frames=len(blast), fps=14, anchor=[w // 2, h // 2])

# a half-size blast for the blast jump (so nothing is ever drawn at a fractional scale): each frame is averaged down 2x, then every pixel is snapped to a colour
# the big blast already uses and made fully opaque or fully clear, so it stays crisp pixel art in the same palette
import numpy as np
big = np.array(sheet.convert('RGBA'))
pal = np.unique(big[big[..., 3] > 0][:, :3], axis=0).astype(float)
sw, sh = (w + 1) // 2, (h + 1) // 2
ssheet = Image.new('RGBA', (sw * len(blast), sh), (0, 0, 0, 0))
for k in range(len(blast)):
    fr = Image.fromarray(big[:, k * w:(k + 1) * w]).convert('RGBA')
    fa = np.array(fr).astype(float); fa[..., :3] *= fa[..., 3:4] / 255                         # premultiplied, so clear pixels do not darken the edges
    sm = Image.fromarray(fa.astype('uint8'), 'RGBA').resize((sw, sh), Image.BOX); sa = np.array(sm).astype(float)
    al = sa[..., 3]; rgb = np.where(al[..., None] > 0, sa[..., :3] * 255 / np.maximum(al[..., None], 1), 0)
    near = ((rgb[:, :, None, :] - pal[None, None]) ** 2).sum(-1).argmin(-1)
    o = np.zeros((sh, sw, 4), 'uint8'); m = al >= 100
    o[m, :3] = pal[near[m]].astype('uint8'); o[m, 3] = 255
    ssheet.paste(Image.fromarray(o, 'RGBA'), (k * sw, 0))
ssheet.save(os.path.join(ROOT, 'assets', 'fx', 'bomb_blast_small.png'))
out['blastS'] = dict(file='assets/fx/bomb_blast_small.png', frameW=sw, frameH=sh, frames=len(blast), fps=14, anchor=[sw // 2, sh // 2])

g = frames('bomb_pillar.gif')
pillar = [fire_sample(f, 4, 50, 60, lambda c: c[3] < 128, True) for f in g]
sheet, w, h = build(pillar); sheet.save(os.path.join(ROOT, 'assets', 'fx', 'bomb_pillar.png'))
out['pillar'] = dict(file='assets/fx/bomb_pillar.png', frameW=w, frameH=h, frames=len(pillar), fps=12, anchor=[w // 2, h])      # bottom middle: it burns up from the ground

js = """// GENERATED by tools/items/make_explosions.py. Do not edit by hand; change the tool and run it again.
// Sprite sheets of the bomb's two explosions: one row of `frames` equal frames of frameW x frameH. anchor = the pixel that sits on the explosion point
// (blast: its centre; pillar: the middle of its bottom edge, on the ground). 1 sprite pixel = 1 game pixel. Whole-pixel anchors, so a sprite placed at whole game pixels is never blurred.
export const EXPLOSIONS = %s;
""" % json.dumps(out)
open(os.path.join(ROOT, 'src', 'items', 'explosions.js'), 'w').write(js)
print(json.dumps(out))
