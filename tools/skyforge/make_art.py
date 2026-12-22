#!/usr/bin/env python3
"""SKYFORGE placeholder art, in the look of the Moonlit Ruins and the enemies: black outline, a lit top edge, 3 or 4 flat tones, a little texture, hard edges.

    python3 tools/skyforge/make_art.py            makes only the PNGs that are missing, then rebuilds the sheets
    python3 tools/skyforge/make_art.py --force    redraws EVERY placeholder (your own drawings are lost)

The game loads the single PNGs. The sheets in assets/skyforge/sheets/ are copies to look at. Airplane, spider, goblin and guardian use the enemy sheets in assets/enemies/; only their icons are here.
"""
import os, random, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, '..', '..', 'assets'); ROOT = os.path.join(ASSETS, 'skyforge'); LOBBY = os.path.join(ASSETS, 'ui', 'lobby')
FORCE = '--force' in sys.argv
def c(h): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
INK = c('0a060e')
# tones: lit edge, light, middle, dark, darkest
WOOD = [c(x) for x in ('fff29a', 'd8904a', 'b46a34', '8a4a28', '56242a')]
GOLD = [c(x) for x in ('fff8c0', 'ffd246', 'f0a018', 'b86414', '6e3018')]
STONE = [c(x) for x in ('c8b8cc', '9a86a2', '705c80', '4c3862', '2e1c44')]
IRON = [c(x) for x in ('c4c8dc', '80849c', '565a74', '3a3c54', '20203a')]
MOSS = [c(x) for x in ('b8f060', '5ec832', '35982e', '1e6a34', '124030')]
RED = [c(x) for x in ('ffb090', 'f05a40', 'c02c38', '861c38', '4c1030')]
PURP = [c(x) for x in ('f0d0ff', 'b878f8', '8444c8', '562890', '30165a')]
BLUE = [c(x) for x in ('d8faff', '6ac8ff', '3c84e0', '2850a4', '182c68')]
FIRE = [c(x) for x in ('fff8c0', 'ffc040', 'f07820', 'b04018', '5c1c20')]
WHITE = c('f4f6fa')

class Art:
    def __init__(s, w, h, seed=1): s.im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im); s.r = random.Random(seed); s.w, s.h = w, h
    def rect(s, x, y, w, h, col):
        if w > 0 and h > 0: s.d.rectangle([x, y, x + w - 1, y + h - 1], fill=col)
    def line(s, pts, col, width=1): s.d.line(pts, fill=col, width=width)
    def grain(s, x, y, w, h, tones, n):
        """short horizontal flecks of a lighter or darker tone, the texture of the Ruins' planks and stones"""
        for _ in range(n):
            ln = s.r.choice((1, 2, 2, 3)); px = x + s.r.randrange(max(1, w - ln)); s.rect(px, y + s.r.randrange(h), ln, 1, s.r.choice(tones))
    def block(s, x, y, w, h, T, grain=0):
        """a lit box: outline, bright top, light left, dark right and bottom"""
        s.rect(x, y, w, h, INK); s.rect(x + 1, y + 1, w - 2, h - 2, T[2])
        if grain: s.grain(x + 1, y + 2, w - 2, max(1, h - 3), (T[1], T[3], T[3]), grain)
        s.rect(x + 1, y + 1, w - 2, 1, T[0]); s.rect(x + 1, y + 2, 1, max(0, h - 3), T[1]); s.rect(x + w - 2, y + 2, 1, max(0, h - 3), T[3]); s.rect(x + 1, y + h - 2, w - 2, 1, T[3])
    def ball(s, x, y, w, h, T):
        """a round thing lit from the top left"""
        s.d.ellipse([x, y, x + w - 1, y + h - 1], fill=INK); s.d.ellipse([x + 1, y + 1, x + w - 2, y + h - 2], fill=T[3])
        s.d.ellipse([x + 1, y + 1, x + w - 4, y + h - 4], fill=T[2]); s.d.ellipse([x + 2, y + 2, x + 1 + w * 5 // 9, y + 1 + h * 5 // 9], fill=T[1])
        s.rect(x + 1 + w // 4, y + 1 + h // 5, max(1, w // 7), max(1, h // 8), T[0])
    def ring(s, x, y, w, h, T, t=3):
        s.d.ellipse([x, y, x + w - 1, y + h - 1], fill=INK); s.d.ellipse([x + 1, y + 1, x + w - 2, y + h - 2], fill=T[2])
        s.d.arc([x + 1, y + 1, x + w - 2, y + h - 2], 170, 300, fill=T[0]); s.d.arc([x + 1, y + 1, x + w - 2, y + h - 2], 0, 110, fill=T[3])
        s.d.ellipse([x + t, y + t, x + w - 1 - t, y + h - 1 - t], fill=INK)
    def poly(s, pts, col): s.d.polygon(pts, fill=col, outline=INK)

# --- parts (size = cells x 12) ---
def wood(a):
    a.rect(0, 0, 48, 12, INK); a.rect(1, 1, 46, 1, GOLD[0]); a.rect(1, 2, 46, 2, GOLD[1]); a.grain(1, 2, 46, 2, (GOLD[2], GOLD[2], GOLD[0]), 16); a.rect(1, 4, 46, 1, WOOD[4])
    a.rect(2, 5, 44, 5, WOOD[2]); a.grain(2, 5, 44, 5, (WOOD[1], WOOD[1], WOOD[3]), 34); a.rect(2, 10, 44, 1, WOOD[4])
    for x in (16, 31): a.rect(x, 5, 1, 5, WOOD[4])
    for x in (0, 47): a.im.putpixel((x, 11), (0, 0, 0, 0)); a.im.putpixel((x, 0), (0, 0, 0, 0))
def stone(a):
    a.block(0, 0, 48, 12, STONE, 30)
    for x, y, h in ((13, 2, 4), (30, 2, 4), (7, 6, 4), (22, 6, 4), (38, 6, 4)): a.rect(x, y, 1, h, STONE[4])
    a.rect(1, 6, 46, 1, STONE[4]); a.grain(1, 1, 46, 1, (MOSS[1], MOSS[1], MOSS[0]), 7); a.rect(4, 2, 3, 1, MOSS[2]); a.rect(33, 2, 2, 2, MOSS[2])
def barricade(a):
    for y in (0, 12, 24): a.block(1, y, 10, 12, WOOD, 9)
    for y in (6, 27): a.rect(0, y, 12, 4, INK); a.rect(1, y + 1, 10, 1, IRON[0]); a.rect(1, y + 2, 10, 1, IRON[2]); a.rect(3, y + 1, 1, 1, WHITE); a.rect(8, y + 1, 1, 1, WHITE)
def floater(a):
    """a stone slab carried by glowing crystals"""
    a.block(0, 0, 48, 12, STONE, 26)
    for x in (12, 35): a.rect(x, 2, 1, 8, STONE[4])
    a.rect(1, 1, 46, 1, BLUE[0]); a.rect(1, 6, 46, 1, STONE[4])
    for x, h in ((7, 7), (15, 11), (24, 12), (33, 11), (41, 7)): a.poly([(x - 3, 11), (x + 3, 11), (x, 11 + h)], BLUE[2]); a.line([(x - 1, 12), (x - 1, 10 + h // 2)], BLUE[0]); a.line([(x + 1, 12), (x, 9 + h)], BLUE[3])
def island(w, h=36, home=True):
    def draw(a):
        tile = Image.open(os.path.join(ASSETS, 'world', 'ruins', 'ground.png')).convert('RGBA')
        depth = lambda x: (11 if h == 36 else 9) + int((h - 12) * (1 - (2 * abs(x - w / 2) / w) ** 1.7)) - (x * 7 % 5 > 2) - (x // 6 % 3)
        for x in range(w):
            dp = max(9, min(h, depth(x)))
            for y in range(dp):
                r, g, b, al = tile.getpixel((x + 60, min(128, y + 3)))
                k = 1.5 - 0.5 * y / 36
                if r + g + b < 40: r, g, b = 26, 10, 34
                edge = x == 0 or x == w - 1 or y >= dp - 1 or y >= max(9, min(h, depth(max(0, x - 1)))) or y >= max(9, min(h, depth(min(w - 1, x + 1))))
                a.im.putpixel((x, y), INK if edge else (min(255, int(r * k)), min(255, int(g * k)), min(255, int(b * k)), 255))
        if not home:      # a neutral rock: a pale, worn stone top instead of moss
            for x in range(1, w - 1): a.rect(x, 0, 1, 1, INK); a.rect(x, 1, 1, 1, STONE[0] if x % 11 else STONE[2]); a.rect(x, 2, 1, 2, STONE[1] if x % 11 else STONE[3]); a.rect(x, 4, 1, 1, STONE[3])
            return
        for x in range(w):      # moss on top, like the golem's shoulders
            drip = 3 + a.r.choice((0, 0, 1, 1, 2, 3)) if x % 2 == 0 else a.last
            a.last = drip
            for y in range(drip): a.im.putpixel((x, y), INK if y == 0 or x in (0, w - 1) else MOSS[0] if y == 1 and x % 7 else MOSS[1] if y < 3 else MOSS[2] if y < drip - 1 else MOSS[3])
    return draw
def spring(a):
    a.block(1, 8, 22, 4, IRON)
    for x in (5, 11, 17): a.line([(x - 2, 7), (x + 2, 6), (x - 2, 5), (x + 2, 4)], IRON[0]); a.im.putpixel((x + 2, 7), IRON[3]); a.im.putpixel((x - 2, 4), IRON[3])
    a.block(0, 0, 24, 5, RED)
def spikes(a):
    a.block(0, 8, 24, 4, IRON)
    for x in (0, 6, 12, 18):
        a.poly([(x, 8), (x + 2, 0), (x + 3, 0), (x + 5, 8)], IRON[1]); a.rect(x + 2, 2, 1, 6, IRON[0]); a.rect(x + 3, 3, 1, 5, IRON[2]); a.rect(x + 2, 1, 2, 1, WHITE)
def bumper(a): a.ring(0, 0, 24, 24, IRON, 3); a.ball(3, 3, 18, 18, RED); a.d.ellipse([8, 8, 15, 15], fill=RED[4]); a.ball(8, 8, 8, 8, GOLD)
def dart(a):
    a.block(2, 18, 18, 6, STONE, 6); a.block(4, 5, 13, 14, WOOD, 14); a.block(3, 8, 15, 3, IRON); a.block(15, 9, 9, 7, IRON); a.rect(22, 11, 2, 3, INK); a.poly([(9, 0), (12, 0), (14, 6), (7, 6)], MOSS[1]); a.rect(9, 2, 1, 3, MOSS[0])
def dart_shot(a): a.rect(0, 2, 12, 1, INK); a.rect(1, 1, 8, 1, WOOD[1]); a.rect(1, 2, 8, 1, WOOD[3]); a.poly([(8, 0), (12, 2), (8, 4)], IRON[0]); a.rect(0, 0, 2, 5, RED[1]); a.rect(0, 2, 2, 1, RED[3])
def cannon(a):
    a.block(5, 24, 34, 8, WOOD, 22); a.block(12, 7, 32, 17, IRON, 14); a.rect(13, 9, 30, 2, IRON[1]); a.rect(13, 19, 30, 3, IRON[3]); a.ball(5, 7, 18, 18, IRON); a.block(22, 6, 4, 19, GOLD); a.block(41, 4, 7, 23, IRON); a.rect(46, 9, 2, 13, INK); a.rect(8, 3, 3, 5, WOOD[4]); a.rect(8, 1, 2, 3, FIRE[1])
    for x in (6, 28): a.ring(x, 21, 15, 15, WOOD, 4); a.rect(x + 7, 23, 1, 11, WOOD[1]); a.rect(x + 2, 28, 11, 1, WOOD[1]); a.ball(x + 5, 26, 5, 5, GOLD)
def cannon_ball(a): a.ball(0, 0, 11, 11, IRON)
def laser(a):
    a.block(1, 29, 22, 7, STONE, 10); a.block(8, 14, 8, 16, STONE, 10); a.rect(9, 18, 6, 1, STONE[4]); a.rect(9, 24, 6, 1, STONE[4]); a.block(2, 2, 18, 13, PURP); a.block(17, 5, 7, 7, IRON); a.rect(21, 7, 3, 3, BLUE[0]); a.ball(5, 4, 9, 9, BLUE); a.poly([(2, 3), (0, 0), (7, 2)], GOLD[1]); a.poly([(19, 3), (22, 0), (15, 2)], GOLD[1])
def portal(T):
    def draw(a):
        a.ring(0, 0, 24, 48, STONE, 3); a.ring(3, 4, 18, 40, T, 2); a.d.ellipse([5, 7, 18, 40], fill=T[4]); a.d.ellipse([7, 12, 16, 35], fill=T[3]); a.d.ellipse([9, 17, 14, 30], fill=T[1]); a.d.ellipse([10, 20, 13, 27], fill=T[0])
        for x, y in ((8, 10), (15, 14), (7, 33), (14, 37), (6, 22)): a.rect(x, y, 1, 2, T[0])
        for y in (2, 45): a.rect(11, y - 1, 2, 2, T[0])
    return draw
def fan(a):
    a.block(2, 19, 20, 5, IRON)
    a.ring(1, 0, 22, 20, IRON, 2); a.d.ellipse([3, 2, 20, 17], fill=IRON[4])
    for x in (5, 9, 14, 18): a.rect(x, 5, 1, 10, IRON[2])
    a.poly([(12, 1), (17, 8), (14, 8), (14, 14), (9, 14), (9, 8), (6, 8)], BLUE[1]); a.rect(11, 5, 1, 9, BLUE[0]); a.rect(13, 8, 1, 6, BLUE[2])
def vortex(a):
    import math
    cx = cy = 23.5
    for y in range(48):
        for x in range(48):
            dx, dy = x - cx, y - cy; r = math.hypot(dx, dy)
            if r > 23.5: continue
            v = (math.atan2(dy, dx) / (2 * math.pi) * 3 + r / 9.0) % 1
            col = INK if r < 5 else PURP[0] if v < 0.12 else PURP[1] if v < 0.36 else PURP[2] if v < 0.62 else PURP[4]
            if r > 17 and v >= 0.5: continue      # the arms end in the air
            a.im.putpixel((x, y), INK if r > 22.5 else col)
    a.ring(18, 18, 12, 12, PURP, 2); a.rect(23, 23, 2, 2, WHITE)
def bomb_dispenser(a):
    a.block(1, 0, 34, 8, IRON, 10); a.block(4, 7, 28, 20, WOOD, 40); a.d.rectangle([9, 9, 26, 24], fill=INK); a.ball(11, 11, 13, 13, IRON); a.line([(21, 12), (24, 9)], WOOD[0]); a.rect(24, 8, 2, 2, FIRE[1]); a.block(11, 26, 14, 10, IRON); a.rect(13, 33, 10, 3, INK)
    for x in (5, 29): a.rect(x, 9, 1, 1, GOLD[1]); a.rect(x, 24, 1, 1, GOLD[1])

PARTS = {
    'platforms/wood': (48, 12, wood), 'platforms/stone': (48, 12, stone), 'platforms/barricade': (12, 36, barricade), 'platforms/island': (96, 36, island(96)), 'platforms/rock_96': (96, 36, island(96, 36, False)), 'platforms/rock_72': (72, 36, island(72, 36, False)), 'platforms/rock_48': (48, 24, island(48, 24, False)), 'platforms/floater': (48, 24, floater),
    'traps/spring': (24, 12, spring), 'traps/spikes': (24, 12, spikes), 'traps/bumper': (24, 24, bumper),
    'turrets/dart': (24, 24, dart), 'turrets/cannon': (48, 36, cannon), 'turrets/laser': (24, 36, laser), 'turrets/dart_shot': (13, 5, dart_shot), 'turrets/cannon_ball': (11, 11, cannon_ball),
    'portals/portal_in': (24, 48, portal(BLUE)), 'portals/portal_out': (24, 48, portal(FIRE)),
    'gadgets/fan': (24, 24, fan), 'gadgets/vortex': (48, 48, vortex), 'gadgets/bomb_dispenser': (36, 36, bomb_dispenser),
}
SUMMON_ICONS = {'airplane': ('plane', 40, 31), 'spider': ('spider_s', 62, 54), 'goblin': ('goblin', 32, 32), 'guardian': ('golem', 173, 152)}
ICON_OF = {'floater': 'platforms/floater', 'wood': 'platforms/wood', 'stone': 'platforms/stone', 'barricade': 'platforms/barricade', 'spring': 'traps/spring', 'spikes': 'traps/spikes', 'bumper': 'traps/bumper', 'dart': 'turrets/dart', 'cannon': 'turrets/cannon', 'laser': 'turrets/laser',
           'portal': 'portals/portal_in', 'portal_out': 'portals/portal_out', 'fan': 'gadgets/fan', 'vortex': 'gadgets/vortex', 'bombs': 'gadgets/bomb_dispenser'}

# --- UI (the lobby's violet panels) ---
PANEL, PANEL_L, PANEL_D = c('3a3566'), c('5a52a0'), c('120a30')
RARITIES = {'common': IRON, 'uncommon': MOSS, 'rare': BLUE, 'epic': PURP, 'legendary': GOLD}
def gem(T):
    def draw(a): a.poly([(4, 0), (8, 4), (4, 8), (0, 4)], T[1]); a.line([(4, 1), (1, 4)], T[0]); a.line([(4, 7), (7, 4)], T[3]); a.rect(3, 3, 1, 1, WHITE)
    return draw
def card(T):
    def draw(a):
        a.rect(0, 0, 64, 80, INK); a.rect(1, 1, 62, 78, T[2]); a.rect(1, 1, 62, 1, T[0]); a.rect(1, 1, 1, 78, T[1]); a.rect(62, 2, 1, 77, T[3]); a.rect(1, 78, 62, 1, T[3])
        a.rect(3, 3, 58, 74, PANEL); a.rect(3, 3, 58, 1, PANEL_L); a.rect(6, 6, 52, 40, INK)
        for i in range(5): a.rect(7, 7 + i * 8, 50, 8 if i < 4 else 6, tuple(int(PANEL_D[k] + (T[3][k] - PANEL_D[k]) * i * 0.2) for k in range(3)) + (255,))
    return draw
def ghost(T):
    def draw(a):
        for x in range(0, 12, 4): a.rect(x, 0, 2, 1, T[1]); a.rect(x + 2, 11, 2, 1, T[1]); a.rect(0, x + 2, 1, 2, T[1]); a.rect(11, x, 1, 2, T[1])
    return draw
def button(T, glyph):
    def draw(a): a.rect(1, 0, 30, 32, INK); a.rect(0, 1, 32, 30, INK); a.rect(1, 1, 30, 28, T[2]); a.rect(1, 1, 30, 1, T[0]); a.rect(1, 29, 30, 2, T[3]); glyph(a)
    return draw
def tick(a): a.line([(8, 15), (13, 20), (23, 9)], INK, 6); a.line([(8, 15), (13, 20), (23, 9)], WHITE, 3)
def cross(a):
    for w, col in ((6, INK), (3, WHITE)): a.line([(9, 8), (22, 21)], col, w); a.line([(22, 8), (9, 21)], col, w)
def turn(a): a.d.arc([7, 6, 24, 23], 300, 220, fill=WHITE, width=3); a.d.polygon([(17, 2), (26, 8), (17, 13)], fill=WHITE)
def arrow(a): a.d.polygon([(11, 6), (22, 15), (11, 24)], fill=WHITE)
def lens(a):
    for wd, col in ((7, INK), (3, WHITE)): a.line([(18, 17), (24, 23)], col, wd)
    a.d.ellipse([6, 5, 21, 20], fill=INK); a.d.ellipse([7, 6, 20, 19], fill=WHITE); a.d.ellipse([10, 9, 17, 16], fill=BLUE[2])
def bet(plus):
    def draw(a):
        a.rect(0, 0, 30, 24, INK); T = MOSS if plus else RED; a.rect(1, 1, 28, 20, T[2]); a.rect(1, 1, 28, 1, T[0]); a.rect(1, 21, 28, 2, T[3]); a.rect(9, 10, 12, 3, WHITE)
        if plus: a.rect(13, 6, 3, 11, WHITE); a.rect(14, 6, 2, 11, WHITE)
    return draw
def chip(a): a.ball(0, 0, 11, 11, GOLD); a.rect(4, 3, 3, 5, GOLD[3]); a.rect(5, 4, 1, 3, GOLD[0])
def slot(on):
    def draw(a): a.rect(0, 0, 32, 32, INK); a.rect(1, 1, 30, 30, GOLD[1] if on else PANEL_L); a.rect(2, 2, 28, 28, PANEL if on else c('2a2548')); a.rect(2, 22, 28, 8, c('2a2548') if on else c('1e1a38'))
    return draw
UI = {}
for n, T in RARITIES.items(): UI[f'ui/rarity_{n}'] = (9, 9, gem(T)); UI[f'ui/card_{n}'] = (64, 80, card(T))
UI.update({'ui/preview_ok': (12, 12, ghost(MOSS)), 'ui/preview_bad': (12, 12, ghost(RED)), 'ui/confirm': (32, 32, button(MOSS, tick)), 'ui/invalid': (32, 32, button(RED, cross)), 'ui/rotate': (32, 32, button(BLUE, turn)), 'ui/more': (32, 32, button(PURP, arrow)), 'ui/map': (32, 32, button(PURP, lens)),
           'ui/slot': (32, 32, slot(False)), 'ui/slot_selected': (32, 32, slot(True)), 'ui/bet_plus': (30, 24, bet(True)), 'ui/bet_minus': (30, 24, bet(False)), 'ui/bet_chip': (11, 11, chip)})

def mode_big(a):
    k = 4
    def shape(cells, col, grow):
        for x, y, w, h in cells: a.rect(x * k - grow, y * k - grow, w * k + 2 * grow, h * k + 2 * grow, col)
    isl = [(0.75, 10, 4, 2), (1.75, 12, 2, 1.25), (11.25, 10, 4, 2), (12.25, 12, 2, 1.25)]; bridge = [(5.75, 10, 1.75, 1), (8.5, 10, 1.75, 1)]; ham = [(5, 1.5, 5.5, 2.75), (7.25, 4, 1.25, 4.5)]
    g = 3
    for l in (isl, bridge, ham): shape([tuple(v for v in q) for q in l], INK, g)
    shape(isl, WHITE, 0); shape(bridge, GOLD[1], 0); shape(ham, WHITE, 0); a.rect(20, 14, 22, 3, c('dce4ff'))
def _int(f):
    def draw(a):
        old = a.rect; a.rect = lambda x, y, w, h, col: old(int(round(x)), int(round(y)), int(round(w)), int(round(h)), col); f(a)
    return draw

def save(path, w, h, draw):
    if os.path.exists(path) and not FORCE: return
    os.makedirs(os.path.dirname(path), exist_ok=True); a = Art(w, h, sum(map(ord, os.path.basename(path)))); a.last = 3; draw(a); a.im.save(path)
for name, spec in {**PARTS, **UI}.items(): save(os.path.join(ROOT, name + '.png'), *spec)
save(os.path.join(LOBBY, 'mode_skyforge.png'), 64, 64, _int(mode_big))
small = os.path.join(LOBBY, 'mode_skyforge_s.png')
if FORCE or not os.path.exists(small): Image.open(os.path.join(LOBBY, 'mode_skyforge.png')).convert('RGBA').resize((21, 21), Image.NEAREST).crop((-1, -2, 23, 22)).save(small)

# inventory icons, 32x32: the part itself, shrunk by a whole number only when it does not fit
def fit(im):
    im = im.crop(im.getbbox()); k = 1
    while max(im.size) / k > 30: k += 1
    if k > 1: im = im.resize((im.width // k, im.height // k), Image.NEAREST)
    out = Image.new('RGBA', (32, 32), (0, 0, 0, 0)); out.paste(im, ((32 - im.width) // 2, (32 - im.height) // 2), im); return out
os.makedirs(os.path.join(ROOT, 'icons'), exist_ok=True)
for short, name in ICON_OF.items():
    p = os.path.join(ROOT, 'icons', short + '.png')
    if FORCE or not os.path.exists(p):
        im = Image.open(os.path.join(ROOT, name + '.png')).convert('RGBA')
        if short in ('wood', 'stone'): im = im.crop((0, 0, 29, 12))
        fit(im).save(p)
for short, (sheet, fw, fh) in SUMMON_ICONS.items():
    p = os.path.join(ROOT, 'icons', short + '.png')
    if not FORCE and os.path.exists(p): continue
    im = Image.open(os.path.join(ASSETS, 'enemies', sheet + '.png')).convert('RGBA').crop((0, 0, fw, fh)); x0, y0, x1, y1 = im.getbbox()
    if short == 'guardian': m = (x0 + x1) // 2; im = im.crop((m - 15, y0, m + 15, y0 + 30))      # the golem is huge: his head and chest
    elif short == 'goblin': im = im.crop((x0, y0, x1, min(y1, y0 + 30)))
    elif short == 'spider':      # dark on a dark card: his body only, with a light rim
        m = (x0 + x1) // 2; im = im.crop((m - 14, y0, m + 14, y1)); big = Image.new('RGBA', (30, im.height + 2), (0, 0, 0, 0)); big.paste(im, (1, 1), im); rim = big.copy()
        for y in range(big.height):
            for x in range(30):
                if big.getpixel((x, y))[3] == 0 and any(0 <= x + a < 30 and 0 <= y + b < big.height and big.getpixel((x + a, y + b))[3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): rim.putpixel((x, y), PURP[1])
        im = rim
    fit(im).save(p)

FOLDERS = ('platforms', 'traps', 'turrets', 'portals', 'gadgets', 'ui', 'icons')
os.makedirs(os.path.join(ROOT, 'sheets'), exist_ok=True); rows = []
for folder in FOLDERS:
    files = sorted(f for f in os.listdir(os.path.join(ROOT, folder)) if f.endswith('.png')); ims = [Image.open(os.path.join(ROOT, folder, f)).convert('RGBA') for f in files]
    cw, ch, cols = max(i.width for i in ims), max(i.height for i in ims), min(6, len(ims)); sheet = Image.new('RGBA', (cols * cw, -(-len(ims) // cols) * ch), (0, 0, 0, 0))
    for n, i in enumerate(ims): sheet.paste(i, ((n % cols) * cw + (cw - i.width) // 2, (n // cols) * ch + ch - i.height))
    sheet.save(os.path.join(ROOT, 'sheets', folder + '.png'))
    for f, i in zip(files, ims):
        s = f[:-4]; use = 'inventory and draft card picture' if folder == 'icons' else 'a player\'s island' if s.startswith('island') else 'neutral rock' if s.startswith('rock_') else 'draft card' if s.startswith('card_') else 'rarity mark' if s.startswith('rarity_') else 'one cell of the build preview' if s.startswith('preview_') else 'bidding' if s.startswith('bet_') else 'inventory slot' if s.startswith('slot') else 'build button' if folder == 'ui' else 'what it shoots (faces right)' if s in ('dart_shot', 'cannon_ball') else 'the part in the arena' + (' (faces right)' if s in ('dart', 'cannon', 'laser') else ' (points up)' if s in ('spring', 'spikes', 'fan') else '')
        rows.append(f'| `{folder}/{f}` | {i.width}x{i.height} | {use} |')
open(os.path.join(ROOT, 'README.md'), 'w').write(
    '# SKYFORGE art (placeholders to draw over)\n\nDraw over any PNG and keep its name and size: no code changes needed. Transparent background, hard edges, 1 px black outline, lit from the top left. A part is `cells x 12` px. Then run `node tools/make_pwa.js` so phones fetch it.\n\n'
    '`python3 tools/skyforge/make_art.py` only makes missing files and rebuilds `sheets/` (never edit the sheets). `--force` overwrites your drawings.\n\n'
    'Paper plane, spider, goblin and guardian are the Horde sheets in `assets/enemies/` (plane, spider_s, goblin, golem). Only their icons are here. The lobby icons are `assets/ui/lobby/mode_skyforge.png` (64x64) and `mode_skyforge_s.png` (24x24).\n\n| File | Size | Used for |\n|---|---|---|\n' + '\n'.join(rows) + '\n')
print('skyforge art:', len(rows), 'files')
