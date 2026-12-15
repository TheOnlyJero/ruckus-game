"""Draws all stage art. Run from the repo root:  python3 tools/world/make_background.py   -> assets/world/
Edit this script, never the PNGs.

 bg_chamber.png   800x300  test chamber back wall: plain white square tiles
 wall_tile.png    24x24    wall / ceiling tile (same white tile)
 ground_tile.png  24x24    floor tile (same pattern, slightly shaded so the floor reads as the floor)
Stage centre is world x=240; the background is drawn centred, bottom-aligned to world y=270.

Cartoon look: flat colours, no gradients, no dithering, one soft seam line and one little shine mark per tile.
The tile grid lines up across the background, walls and floor: seams at world x = 24k and world y = 190 + 24k.
"""
import os
from PIL import Image
HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, '..', '..', 'assets', 'world'); os.makedirs(OUT, exist_ok=True)
BW, BH = 800, 300
T = 24

#            panel          seam           shine
WALL = dict(panel=(244, 246, 250), seam=(196, 203, 214), shine=(255, 255, 255))
FLOOR = dict(panel=(205, 211, 222), seam=(160, 168, 183), shine=(226, 231, 239))


def tile_px(lx, ly, c):
    """colour of one pixel inside a tile (lx, ly = position in the 24x24 tile)"""
    if lx == 0 or ly == 0: return c['seam']
    if (ly == 3 and 3 <= lx <= 8) or (lx == 3 and 3 <= ly <= 8): return c['shine']      # little cartoon shine, top-left
    return c['panel']


def tile(c):
    im = Image.new('RGB', (T, T)); px = im.load()
    for y in range(T):
        for x in range(T): px[x, y] = tile_px(x, y, c)
    return im


def chamber():
    # background drawn at world (-160, -30): seams must land on world x = 24k, y = 190 + 24k
    ox, oy = (160) % T, (30 + 190) % T
    im = Image.new('RGB', (BW, BH)); px = im.load()
    for y in range(BH):
        for x in range(BW): px[x, y] = tile_px((x - ox) % T, (y - oy) % T, WALL)
    im.save(os.path.join(OUT, 'bg_chamber.png'))
    tile(WALL).save(os.path.join(OUT, 'wall_tile.png'))
    tile(FLOOR).save(os.path.join(OUT, 'ground_tile.png'))


chamber()
print('world art written to', os.path.abspath(OUT))
