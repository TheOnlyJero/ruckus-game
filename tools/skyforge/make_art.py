#!/usr/bin/env python3
"""SKYFORGE placeholder art. Simple flat pixel art, 1px ink outline, hard edges, lit from the top left.

    python3 tools/skyforge/make_art.py            makes only the PNGs that are missing, then rebuilds the sheets
    python3 tools/skyforge/make_art.py --force    redraws EVERY placeholder (your own drawings are lost)

The game loads the single PNGs. The sheets in assets/skyforge/sheets/ are copies to look at, rebuilt from the single files.
"""
import os, sys
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'skyforge')
FORCE = '--force' in sys.argv
INK = (20, 18, 26, 255)
def c(h): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
WHITE, LIGHT, MID, DARK = c('f4f6fa'), c('b4b9c7'), c('8a90a3'), c('4a4f63')
WOOD, WOOD_L, WOOD_D = c('b0763f'), c('d99c5b'), c('7a4d29')
RED, RED_D, GOLD, GOLD_D = c('e5483f'), c('9c2b2b'), c('ffc83c'), c('c58a1e')
GREEN, GREEN_D, BLUE, BLUE_D = c('6be36b'), c('3ca046'), c('5aa0ff'), c('2f5fb0')
PURPLE, PURPLE_D, CYAN, ORANGE = c('b070ff'), c('6a3fb0'), c('5af0ff'), c('ff8a1e')

class Art:
    def __init__(s, w, h):
        s.im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im)
    def box(s, x, y, w, h, fill, hi=None, lo=None):
        s.d.rectangle([x, y, x + w - 1, y + h - 1], fill=fill, outline=INK)
        if hi: s.d.line([x + 1, y + 1, x + w - 2, y + 1], fill=hi)
        if lo: s.d.line([x + 1, y + h - 2, x + w - 2, y + h - 2], fill=lo)
    def poly(s, pts, fill): s.d.polygon(pts, fill=fill, outline=INK)
    def oval(s, x, y, w, h, fill, outline=INK): s.d.ellipse([x, y, x + w - 1, y + h - 1], fill=fill, outline=outline)
    def rect(s, x, y, w, h, fill): s.d.rectangle([x, y, x + w - 1, y + h - 1], fill=fill)
    def line(s, pts, fill, width=1): s.d.line(pts, fill=fill, width=width)

# --- parts (size = cells x 12) ---
def wood(a):
    a.box(0, 0, 48, 12, WOOD, WOOD_L, WOOD_D)
    for x in (16, 32): a.line([x, 1, x, 10], INK)
    for x in (3, 13, 19, 29, 35, 44): a.rect(x, 5, 2, 2, WOOD_D)
def stone(a):
    a.box(0, 0, 48, 12, MID, LIGHT, DARK)
    for x, y0, y1 in ((12, 1, 5), (26, 5, 10), (38, 1, 5)): a.line([x, y0, x, y1], DARK)
    a.line([1, 6, 46, 6], DARK)
def spring(a):
    a.box(1, 8, 22, 4, DARK); a.line([(6, 7), (17, 6), (6, 5), (17, 4)], LIGHT); a.box(1, 0, 22, 4, RED, c('ff8a80'), RED_D)
def spikes(a):
    a.box(0, 8, 24, 4, DARK)
    for x in (0, 6, 12, 18): a.poly([(x, 8), (x + 3, 0), (x + 5, 8)], LIGHT)
def airplane(a):
    a.poly([(0, 2), (23, 5), (6, 7)], WHITE); a.poly([(6, 7), (23, 5), (9, 11)], LIGHT)
def dart(a):
    a.box(3, 17, 18, 7, DARK, MID); a.box(5, 6, 12, 12, GREEN, c('b6ffb6'), GREEN_D); a.box(15, 9, 9, 6, MID, LIGHT); a.rect(8, 9, 3, 3, INK)
def barricade(a):
    a.box(1, 0, 10, 36, WOOD, WOOD_L, WOOD_D)
    for y in (5, 27): a.box(0, y, 12, 4, DARK, MID)
def bumper(a):
    a.oval(0, 0, 24, 24, DARK); a.oval(3, 3, 18, 18, RED); a.oval(7, 7, 10, 10, WHITE); a.rect(9, 9, 3, 2, LIGHT)
def spider(a):
    for y0, y1 in ((8, 2), (11, 9), (14, 17), (16, 23)):
        a.line([(8, y0 + 2), (3, y1), (0, y1 + 3)], INK); a.line([(15, y0 + 2), (20, y1), (23, y1 + 3)], INK)
    a.oval(6, 7, 12, 13, DARK); a.rect(8, 11, 3, 3, RED); a.rect(13, 11, 3, 3, RED)
def portal(col, dark):
    def draw(a):
        a.oval(1, 0, 22, 36, col); a.oval(5, 5, 14, 26, dark); a.oval(9, 11, 6, 14, INK); a.rect(6, 9, 2, 6, WHITE)
    return draw
def goblin(a):
    a.poly([(1, 4), (8, 7), (7, 11)], GREEN); a.poly([(22, 4), (15, 7), (16, 11)], GREEN)
    a.box(6, 3, 12, 11, GREEN, c('b6ffb6')); a.rect(8, 7, 2, 2, INK); a.rect(13, 7, 2, 2, INK); a.line([9, 11, 14, 11], INK)
    a.box(7, 13, 10, 7, WOOD_D, WOOD); a.box(7, 19, 4, 5, GREEN_D); a.box(13, 19, 4, 5, GREEN_D); a.box(19, 9, 3, 11, LIGHT)
def fan(a):
    a.box(3, 20, 18, 4, DARK); a.oval(0, 0, 22, 22, DARK); a.oval(2, 2, 18, 18, c('2a2d3c'))
    for p in ([(11, 11), (8, 2), (14, 3)], [(11, 11), (20, 9), (18, 16)], [(11, 11), (8, 20), (3, 14)]): a.poly(p, BLUE)
    a.oval(8, 8, 6, 6, WHITE)
def cannon(a):
    a.box(4, 26, 40, 8, WOOD, WOOD_L, WOOD_D); a.box(14, 8, 30, 17, DARK, MID); a.box(42, 6, 6, 21, PURPLE, c('d8b8ff'), PURPLE_D)
    a.oval(8, 8, 17, 17, DARK); a.rect(12, 11, 4, 3, MID)
    for x in (6, 30): a.oval(x, 22, 14, 14, WOOD_D); a.oval(x + 4, 26, 6, 6, LIGHT)
def laser(a):
    a.box(2, 29, 20, 7, DARK, MID); a.box(8, 15, 8, 15, MID, LIGHT); a.box(3, 3, 17, 13, PURPLE, c('d8b8ff'), PURPLE_D)
    a.box(19, 7, 5, 6, DARK); a.rect(20, 9, 4, 2, CYAN); a.oval(6, 6, 7, 7, CYAN)
def guardian(a):
    a.box(9, 34, 7, 14, DARK, MID); a.box(20, 34, 7, 14, DARK, MID)
    a.box(6, 16, 24, 20, MID, LIGHT, DARK); a.box(0, 17, 7, 19, MID, LIGHT); a.box(29, 17, 7, 19, MID, LIGHT)
    a.box(10, 2, 16, 15, LIGHT, WHITE); a.rect(12, 8, 12, 3, INK); a.rect(14, 9, 3, 1, GOLD); a.rect(20, 9, 3, 1, GOLD)
    a.poly([(10, 4), (6, 0), (13, 2)], GOLD); a.poly([(25, 4), (29, 0), (22, 2)], GOLD); a.oval(14, 21, 9, 9, GOLD)
def vortex(a):
    for i, col in enumerate((PURPLE_D, INK, PURPLE, INK, PURPLE_D, INK)):
        a.oval(i * 4, i * 4, 48 - i * 8, 48 - i * 8, col, None)
    for x, y in ((24, 1), (45, 24), (23, 45), (1, 23)): a.rect(x, y, 2, 2, GOLD)
def bomb_dispenser(a):
    a.box(3, 0, 30, 28, DARK, MID); a.box(7, 4, 22, 17, c('2a2d3c'))
    a.oval(11, 7, 13, 13, INK); a.rect(14, 10, 3, 3, MID); a.line([(20, 8), (25, 4)], ORANGE); a.box(12, 27, 12, 9, PURPLE, c('d8b8ff'), PURPLE_D)
def island(w):
    def draw(a):
        a.poly([(0, 8), (w - 1, 8), (w - 10, 22), (w * 2 // 3, 27), (w // 2, 35), (w // 3, 26), (9, 21)], WOOD_D)
        for x, y in ((w // 5, 15), (w // 2, 20), (w * 3 // 4, 14)): a.box(x, y, 6, 4, MID, LIGHT)
        a.box(0, 0, w, 9, GREEN_D, GREEN)
        for x in range(4, w - 4, 9): a.rect(x, 2, 2, 2, GREEN)
    return draw

PARTS = {
    'platforms/wood': (48, 12, wood), 'platforms/stone': (48, 12, stone), 'platforms/barricade': (12, 36, barricade),
    'platforms/island': (96, 36, island(96)), 'platforms/island_small': (72, 36, island(72)),
    'traps/spring': (24, 12, spring), 'traps/spikes': (24, 12, spikes), 'traps/bumper': (24, 24, bumper),
    'turrets/dart': (24, 24, dart), 'turrets/cannon': (48, 36, cannon), 'turrets/laser': (24, 36, laser),
    'portals/portal_in': (24, 36, portal(BLUE, BLUE_D)), 'portals/portal_out': (24, 36, portal(ORANGE, GOLD_D)),
    'summons/airplane': (24, 12, airplane), 'summons/spider': (24, 24, spider), 'summons/goblin': (24, 24, goblin), 'summons/guardian': (36, 48, guardian),
    'gadgets/fan': (24, 24, fan), 'gadgets/vortex': (48, 48, vortex), 'gadgets/bomb_dispenser': (36, 36, bomb_dispenser),
}

# --- UI ---
RARITIES = {'common': (c('d9dde6'), MID), 'uncommon': (GREEN, GREEN_D), 'rare': (BLUE, BLUE_D), 'epic': (PURPLE, PURPLE_D), 'legendary': (GOLD, GOLD_D)}
def gem(col, lo):
    def draw(a): a.poly([(4, 0), (8, 4), (4, 8), (0, 4)], col); a.rect(3, 2, 2, 2, WHITE); a.line([3, 6, 5, 6], lo)
    return draw
def card(col, lo):
    def draw(a):
        a.box(0, 0, 64, 80, c('2a2d3c')); a.d.rectangle([1, 1, 62, 78], outline=col); a.d.rectangle([2, 2, 61, 77], outline=lo); a.box(6, 6, 52, 44, c('16171f'))
    return draw
def ghost(col, lo):
    def draw(a):
        for x in range(0, 12, 4): a.rect(x, 0, 2, 1, col); a.rect(x + 2, 11, 2, 1, col); a.rect(0, x + 2, 1, 2, col); a.rect(11, x, 1, 2, col)
        a.rect(5, 5, 2, 2, lo)
    return draw
def button(fill, lo, glyph):
    def draw(a): a.oval(0, 0, 25, 25, fill); a.d.arc([2, 2, 22, 22], 20, 160, fill=lo); glyph(a)
    return draw
def tick(a): a.line([(6, 13), (10, 17), (18, 8)], WHITE, 3)
def cross(a): a.line([(8, 8), (16, 16)], WHITE, 3); a.line([(16, 8), (8, 16)], WHITE, 3)
def turn(a):
    a.d.arc([6, 6, 18, 18], 300, 210, fill=WHITE, width=2); a.d.polygon([(13, 3), (19, 7), (13, 11)], fill=WHITE)
def plus(a): a.box(0, 0, 13, 13, DARK, MID); a.rect(3, 6, 7, 1, WHITE); a.rect(6, 3, 1, 7, WHITE)
def minus(a): a.box(0, 0, 13, 13, DARK, MID); a.rect(3, 6, 7, 1, WHITE)
def chip(a): a.oval(0, 0, 11, 11, GOLD); a.oval(3, 3, 5, 5, GOLD_D); a.rect(3, 2, 2, 1, WHITE)
def slot(col):
    def draw(a): a.box(0, 0, 32, 32, c('2a2d3c')); a.d.rectangle([1, 1, 30, 30], outline=col)
    return draw

UI = {}
for n, (col, lo) in RARITIES.items():
    UI[f'ui/rarity_{n}'] = (9, 9, gem(col, lo)); UI[f'ui/card_{n}'] = (64, 80, card(col, lo))
UI.update({
    'ui/preview_ok': (12, 12, ghost(GREEN, GREEN_D)), 'ui/preview_bad': (12, 12, ghost(RED, RED_D)),
    'ui/confirm': (25, 25, button(GREEN_D, GREEN, tick)), 'ui/invalid': (25, 25, button(RED_D, RED, cross)), 'ui/rotate': (25, 25, button(DARK, MID, turn)),
    'ui/slot': (32, 32, slot(MID)), 'ui/slot_selected': (32, 32, slot(GOLD)),
    'ui/bet_plus': (13, 13, plus), 'ui/bet_minus': (13, 13, minus), 'ui/bet_chip': (11, 11, chip),
})

def save(name, w, h, draw):
    path = os.path.join(ROOT, name + '.png')
    if os.path.exists(path) and not FORCE: return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    a = Art(w, h); draw(a); a.im.save(path)

for name, spec in {**PARTS, **UI}.items(): save(name, *spec)

# inventory icons: the part, halved in whole steps only if it does not fit 28x28, centred on 32x32
ICON_OF = {n.split('/')[1]: n for n in PARTS if 'island' not in n}
for short, name in ICON_OF.items():
    path = os.path.join(ROOT, 'icons', short + '.png')
    if os.path.exists(path) and not FORCE: continue
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im = Image.open(os.path.join(ROOT, name + '.png')).convert('RGBA')
    k = 1
    while max(im.size) // k > 28: k += 1
    if k > 1: im = im.resize((max(1, im.width // k), max(1, im.height // k)), Image.NEAREST)
    out = Image.new('RGBA', (32, 32), (0, 0, 0, 0)); out.paste(im, ((32 - im.width) // 2, (32 - im.height) // 2), im); out.save(path)

# sheets: one per folder, equal cells, files in alphabetical order
os.makedirs(os.path.join(ROOT, 'sheets'), exist_ok=True)
for folder in ('platforms', 'traps', 'turrets', 'portals', 'summons', 'gadgets', 'ui', 'icons'):
    files = sorted(f for f in os.listdir(os.path.join(ROOT, folder)) if f.endswith('.png'))
    ims = [Image.open(os.path.join(ROOT, folder, f)).convert('RGBA') for f in files]
    cw, ch = max(i.width for i in ims), max(i.height for i in ims)
    cols = min(6, len(ims)); sheet = Image.new('RGBA', (cols * cw, -(-len(ims) // cols) * ch), (0, 0, 0, 0))
    for n, i in enumerate(ims): sheet.paste(i, ((n % cols) * cw + (cw - i.width) // 2, (n // cols) * ch + ch - i.height))
    sheet.save(os.path.join(ROOT, 'sheets', folder + '.png'))

# the list of files, for assets/skyforge/README.md
rows = []
for folder in ('platforms', 'traps', 'turrets', 'portals', 'summons', 'gadgets', 'ui', 'icons'):
    for f in sorted(os.listdir(os.path.join(ROOT, folder))):
        w, h = Image.open(os.path.join(ROOT, folder, f)).size
        short = f[:-4]
        use = 'inventory tray icon' if folder == 'icons' else 'floating island' if short.startswith('island') else 'draft card frame' if short.startswith('card_') else 'rarity mark' if short.startswith('rarity_') else 'build preview' if short.startswith('preview_') else 'bidding' if short.startswith('bet_') else 'tray slot' if short.startswith('slot') else 'build button' if folder == 'ui' else 'the part in the arena'
        rows.append(f'| `{folder}/{f}` | {w}x{h} | {use} |')
open(os.path.join(ROOT, 'README.md'), 'w').write(
    '# SKYFORGE placeholder art\n\nDraw over any PNG and keep its size and name: no code changes needed. Transparent background, hard edges, 1 px ink outline.\n'
    'A part is `cells x 12` px. Then run `node tools/make_pwa.js` so phones fetch it.\n\n'
    '`python3 tools/skyforge/make_art.py` only makes missing files and rebuilds `sheets/` (never edit the sheets). `--force` overwrites your drawings.\n\n'
    '| File | Size | Used for |\n|---|---|---|\n' + '\n'.join(rows) + '\n')
print('skyforge art:', len(rows), 'files')
