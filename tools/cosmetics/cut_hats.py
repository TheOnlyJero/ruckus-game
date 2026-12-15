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
# id, sheet, cell x, cell y (336x189 cells; s3: crop given explicitly), head centre in crop, head r (ref px), mirror, keep radius (x r)
HATS = [
 ('cap',    's1', (0*336+100, 0*189+68, 0*336+236, 0*189+189), 'side'),
 ('cowboy', 's1', (2*336+100, 0*189+68, 2*336+236, 0*189+189), 'side'),
 ('hardhat','s1', (0*336+100, 1*189+68, 0*336+236, 1*189+189), 'side'),
 ('wizard', 's1', (3*336+100, 1*189+68, 3*336+236, 1*189+189), 'side'),
 ('tophat', 's1', (0*336+100, 2*189+68, 0*336+236, 2*189+189), 'side'),
 ('pirate', 's1', (3*336+100, 2*189+68, 3*336+236, 2*189+189), 'side'),
 ('viking', 's1', (1*336+100, 3*189+68, 1*336+236, 3*189+189), 'side'),
 ('chef',   's1', (2*336+100, 1*189+68, 2*336+236, 1*189+189), 'side'),
 ('hachi',  's2', (0*336+100, 0*189+68, 0*336+236, 0*189+189), 'side'),
 ('kasa',   's2', (1*336+100, 0*189+68, 1*336+236, 0*189+189), 'side'),
 ('military','s1', (1*336+100, 0*189+68, 1*336+236, 0*189+189), 'side'),
 ('seraph', 's3', (0, 100, 270, 330), 'front'),
]
def run(name, sheet, box, view):
    im = np.array(S[sheet].crop(box).convert('RGB')).astype(int)
    h, w, _ = im.shape
    if sheet == 's3': hc, r, keep = (130-box[0], 240-box[1]), 50, 3.2
    else: hc, r, keep = (168-100-0, 124-68), 25, 2.0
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
for name, sheet, box, view in HATS:
    img, hc, r = run(name, sheet, box, view)
    img.save(f'{OUT}/{name}.png'); meta[name] = {'hc': hc, 'r': r, 'size': img.size}
json.dump(meta, open(f'{OUT}/meta.json', 'w'))
# preview sheet
tiles = [Image.open(f'{OUT}/{n}.png') for n,_,_,_ in HATS]
tw = max(t.width for t in tiles); th = max(t.height for t in tiles)
sh = Image.new('RGB', (tw*4, th*3), (120, 160, 200))
for i, t in enumerate(tiles): sh.paste(t, ((i%4)*tw, (i//4)*th), t)
sh.save(f'{OUT}/_sheet.png'); print('cut', len(tiles), 'hats into', OUT)
