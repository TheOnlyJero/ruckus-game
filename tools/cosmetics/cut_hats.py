# Cuts the 12 chosen hats out of the reference sheets (tools/cosmetics/reference/) and writes full-size RGBA cut-outs to the folder given
# (default /tmp/ruckus-hats-cut). The black stand-in head and the grey background are removed; make_hats.js then shrinks them to game pixels.
# Run: python3 tools/cosmetics/cut_hats.py [outDir]
import numpy as np, json, os, sys
REF = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'reference')
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ruckus-hats-cut'
os.makedirs(OUT, exist_ok=True)
from PIL import Image
from scipy import ndimage as ndi
S = {k: Image.open(f'{REF}/{v}.png') for k, v in (('s1','hats_common'),('s2','hats_ninja'),('s3','hats_seraph'))}
# id -> (sheet, col, row). Each cell of sheets 1 and 2 (336x189) shows the hat from the FRONT, SIDE and BACK; the stand-in head sits at x = 63 / 168 / 272, y = 124.
CELLS = {'cap':('s1',0,0), 'military':('s1',1,0), 'cowboy':('s1',2,0), 'hardhat':('s1',0,1), 'chef':('s1',2,1), 'wizard':('s1',3,1), 'tophat':('s1',0,2),
         'pirate':('s1',3,2), 'viking':('s1',1,3), 'hachi':('s2',0,0), 'kasa':('s2',1,0)}
VX = {'front': 63, 'side': 168, 'back': 272}
# sheet 3 (seraph crown, 01): crop box and head centre (in the crop) of each view; the wings of neighbouring views come close, so the boxes are tight. r = 50
SERAPH = {'front': ((6, 100, 255, 330), (124, 140)), 'side': ((262, 100, 434, 330), (74, 140)), 'back': ((436, 100, 685, 330), (114, 140))}
HATS = []   # (name, view, sheet, crop box, head centre in the crop, r)
for n, (sh, c, r) in CELLS.items():
    for v, cx in VX.items():
        x0 = max(0, cx - 68); HATS.append((n, v, sh, (c*336 + x0, r*189 + 68, c*336 + min(336, cx + 68), r*189 + 189), (cx - x0, 56), 25))
for v, (box, hc) in SERAPH.items(): HATS.append(('seraph', v, 's3', box, hc, 50))
def run(name, sheet, box, hc, r):
    im = np.array(S[sheet].crop(box).convert('RGB')).astype(int)
    h, w, _ = im.shape
    keep = 3.2 if sheet == 's3' else 2.0
    lum = im.mean(2); sat = im.max(2) - im.min(2)
    bglike = (lum > 214) & (sat < 26)
    lab, n = ndi.label(bglike)
    edge = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1]); edge.discard(0)
    bg = np.isin(lab, list(edge))
    dark = (lum < 34) & (sat < 34)
    yy, xx = np.mgrid[0:h, 0:w]
    # the black stand-in is only where a head, neck or shoulders would be: inside the head circle, or below it. Dark pixels outside that (a black brim, a hat's own outline) are the hat.
    sil = dark & ((np.hypot(xx - hc[0], yy - hc[1]) < (1.45 if sheet == 's3' else 1.1) * r) | (yy > hc[1] + 0.8 * r))
    hat = ~bg & ~sil
    hat = ndi.binary_opening(hat, iterations=2)
    # keep pieces that are close to the head
    lab, n = ndi.label(hat)
    keepm = np.zeros_like(hat)
    for i in range(1, n+1):
        m = lab == i
        if m.sum() < 14: continue
        cy, cx = ndi.center_of_mass(m)
        if np.hypot(cx-hc[0], cy-hc[1]) < keep*r or m.sum() > 400: keepm |= m
    # a dark pixel completely inside the hat is the hat's own outline: keep it
    filled = ndi.binary_fill_holes(keepm)
    keepm = filled
    out = np.zeros((h, w, 4), np.uint8); out[..., :3] = im; out[..., 3] = keepm * 255
    img = Image.fromarray(out, 'RGBA')
    return img, hc, r
meta = {}
for name, view, sheet, box, hc, r in HATS:
    img, hc, r = run(name, sheet, box, hc, r)
    key = name if view == 'side' else f'{name}_{view}'
    img.save(f'{OUT}/{key}.png'); meta[key] = {'hc': hc, 'r': r, 'size': img.size}
json.dump(meta, open(f'{OUT}/meta.json', 'w'))
# preview sheet: side, front, back for every hat
names = list(dict.fromkeys(h[0] for h in HATS))
tiles = [[Image.open(f'{OUT}/{n if v == "side" else f"{n}_{v}"}.png') for v in ('front', 'side', 'back')] for n in names]
tw = max(t.width for row in tiles for t in row); th = max(t.height for row in tiles for t in row)
sh = Image.new('RGB', (tw*6, th*2*((len(names)+1)//2) ), (120, 160, 200))
for i, row in enumerate(tiles):
    for j, t in enumerate(row): sh.paste(t, (((i%2)*3 + j)*tw, (i//2)*th), t)
sh.save(f'{OUT}/_sheet.png'); print('cut', len(names), 'hats x 3 views into', OUT)
