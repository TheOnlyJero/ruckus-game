#!/usr/bin/env python3
"""SKYFORGE placeholder art, in the look of the Moonlit Ruins and the enemies: black outline, a lit top edge, 3 or 4 flat tones, a little texture, hard edges.

    python3 tools/skyforge/make_art.py            makes only the PNGs that are missing, then rebuilds the sheets
    python3 tools/skyforge/make_art.py --force    DO NOT: puts the old placeholders back over the approved art and your own drawings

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
WHITE_T = [c(x) for x in ('ffffff', 'f4f6fa', 'd0d4e4', '9a9ec8', '565a74')]
IRON_D = [c(x) for x in ('9094ac', '4a4e68', '2c2e44', '1c1c30', '100c1c')]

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
def beam(a):
    """two planks in one piece, with iron straps"""
    half = Art(48, 12, 77); wood(half); a.im.paste(half.im, (0, 0)); half = Art(48, 12, 78); wood(half); a.im.paste(half.im, (48, 0)); a.d = ImageDraw.Draw(a.im)
    a.rect(44, 0, 8, 12, INK); a.rect(45, 1, 6, 10, IRON[2]); a.rect(45, 1, 6, 1, IRON[0]); a.rect(47, 5, 2, 2, IRON[0])
    for x in (8, 84): a.rect(x, 4, 4, 7, INK); a.rect(x + 1, 5, 2, 5, IRON[2]); a.rect(x + 1, 5, 2, 1, IRON[0])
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
def island(w, h=36):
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
# --- sabotage ---
def termites(a):
    a.block(2, 14, 20, 10, WOOD, 20); a.ball(3, 2, 18, 17, WOOD); a.grain(5, 5, 13, 10, (WOOD[1], WOOD[3], WOOD[4]), 16)
    for x, y in ((8, 8), (14, 12), (11, 17)): a.rect(x, y, 3, 3, INK)
    for x, y in ((3, 21), (17, 20), (19, 9), (6, 4)): a.rect(x, y, 3, 2, RED[2]); a.rect(x + 2, y, 1, 1, WHITE)
def decoy(a):
    """only for the README: in the game it is a copy of its owner"""
    a.ball(6, 0, 12, 12, WOOD); a.block(8, 11, 8, 18, WOOD, 10); a.block(2, 14, 20, 4, WOOD, 6); a.block(10, 28, 4, 17, WOOD, 4); a.block(4, 44, 16, 4, IRON); a.ring(8, 16, 8, 8, RED, 2)
def fog(a):
    a.block(3, 12, 18, 12, IRON, 10); a.block(7, 6, 10, 7, IRON); a.rect(9, 7, 6, 2, INK); a.rect(6, 16, 5, 4, PURP[1]); a.rect(6, 16, 5, 1, PURP[0]); a.ball(14, 15, 6, 6, RED)
    for x, y, w in ((6, 1, 9), (11, 0, 8), (3, 3, 8)): a.d.ellipse([x, y, x + w, y + 5], fill=c('b8a0c8')); a.rect(x + 2, y + 1, w - 4, 1, c('e0d0ec'))
def crate(a):
    a.block(0, 0, 24, 24, WOOD, 26); a.block(3, 3, 18, 18, WOOD, 10)
    for x, y in ((1, 1), (20, 1), (1, 20), (20, 20)): a.rect(x, y, 3, 3, GOLD[2]); a.rect(x, y, 3, 1, GOLD[0])
    for dx, col in ((1, INK), (0, GOLD[1])):
        for x, y, w, h in ((8, 6, 7, 2), (13, 7, 3, 5), (10, 11, 4, 2), (10, 12, 3, 3), (10, 16, 3, 3)): a.rect(x + dx, y + dx, w, h, col)
def bell(a):
    a.block(1, 30, 22, 6, STONE, 6); a.block(1, 4, 4, 28, WOOD, 8); a.block(19, 4, 4, 28, WOOD, 8); a.block(0, 1, 24, 5, WOOD, 8)
    a.poly([(9, 8), (14, 8), (17, 14), (18, 22), (5, 22), (6, 14)], GOLD[2]); a.rect(8, 10, 2, 10, GOLD[1]); a.rect(8, 10, 1, 6, GOLD[0]); a.rect(14, 11, 2, 10, GOLD[3]); a.block(4, 21, 16, 3, GOLD); a.ball(9, 23, 6, 6, IRON); a.rect(10, 5, 4, 3, IRON[1])
def bubble(a):
    a.block(3, 0, 18, 4, GOLD); a.block(3, 20, 18, 4, GOLD); a.poly([(5, 4), (18, 4), (13, 12), (18, 19), (5, 19), (10, 12)], BLUE[3]); a.d.polygon([(8, 7), (15, 7), (12, 11), (11, 11)], fill=GOLD[1]); a.d.polygon([(7, 18), (16, 18), (12, 14), (11, 14)], fill=GOLD[1]); a.rect(11, 11, 2, 4, GOLD[0]); a.rect(7, 5, 1, 3, BLUE[0])
def duck(a):
    a.ball(1, 9, 20, 14, GOLD); a.ball(9, 0, 13, 13, GOLD); a.rect(16, 4, 2, 3, INK); a.rect(16, 4, 1, 1, WHITE); a.block(19, 6, 5, 4, FIRE); a.poly([(4, 13), (13, 12), (9, 18)], GOLD[3]); a.poly([(0, 9), (5, 11), (2, 14)], GOLD[2])
# cards: 32x32 pictures only (they are played, never built)
def paper(a, T):
    a.rect(5, 1, 22, 30, INK); a.rect(4, 2, 24, 28, INK); a.rect(5, 2, 22, 28, T[2]); a.rect(5, 2, 22, 1, T[0]); a.rect(5, 28, 22, 2, T[3]); a.rect(7, 5, 18, 21, T[4])
def c_tax(a):
    paper(a, MOSS); a.ball(8, 10, 16, 15, WOOD); a.block(11, 7, 10, 5, WOOD); a.rect(12, 6, 8, 2, GOLD[1]); a.ball(12, 13, 9, 9, GOLD); a.rect(16, 15, 1, 5, GOLD[4])
def c_thief(a):
    paper(a, BLUE); a.rect(9, 7, 14, 1, BLUE[1]); a.rect(9, 7, 1, 11, BLUE[1]); a.rect(22, 7, 1, 11, BLUE[1]); a.rect(9, 17, 14, 1, BLUE[1]); a.rect(12, 10, 5, 4, BLUE[0]); a.rect(17, 11, 4, 2, BLUE[0]); a.block(8, 20, 16, 5, IRON); a.rect(11, 21, 3, 2, WHITE); a.rect(18, 21, 3, 2, WHITE)
def c_repo(a):
    paper(a, FIRE); a.rect(15, 5, 2, 6, IRON[0]); a.block(12, 10, 8, 4, IRON); a.line([(12, 14), (9, 18), (11, 22)], IRON[0], 2); a.line([(19, 14), (22, 18), (20, 22)], IRON[0], 2); a.block(11, 18, 10, 7, WOOD, 4)
def c_paint(a):
    paper(a, PURP); a.block(9, 12, 13, 13, IRON); a.rect(10, 13, 11, 4, MOSS[1]); a.rect(10, 13, 11, 1, MOSS[0]); a.rect(12, 17, 2, 5, MOSS[1]); a.rect(17, 17, 2, 3, MOSS[1]); a.d.arc([9, 5, 21, 18], 180, 360, fill=IRON[0]); a.rect(22, 7, 2, 2, MOSS[0]); a.rect(8, 8, 1, 2, MOSS[0])
def c_insurance(a):
    paper(a, RED); a.d.pieslice([7, 7, 25, 25], 180, 360, fill=INK); a.d.pieslice([8, 8, 24, 24], 180, 360, fill=WHITE); a.d.pieslice([13, 8, 19, 24], 180, 360, fill=RED[1]); a.rect(15, 16, 2, 8, WOOD[1]); a.rect(12, 23, 4, 2, WOOD[1]); a.rect(12, 21, 1, 3, WOOD[1])
def c_double(a):
    paper(a, GOLD)
    for x, y in ((7, 7), (15, 14)): a.block(x, y, 10, 10, STONE); a.rect(x + 1, y + 1, 8, 8, WHITE)
    for x, y in ((9, 9), (13, 13), (17, 16), (21, 16), (17, 20), (21, 20), (19, 18)): a.rect(x, y, 2, 2, RED[2])
    a.rect(19, 18, 2, 2, RED[2])
def fogbank(a):
    """what the fog machine makes: a thick bank in the tones of the clouds"""
    r = random.Random(5); T = [c(x) for x in ('5b355f', '70436d', '84507a', '9b608b', 'b07a9e')]
    for k, tone in enumerate(T):
        for _ in range(46 - k * 7):
            w = r.randrange(44, 92) - k * 9; h = int(w * 0.52); an = r.random() * 6.283; d = r.random() ** 0.6; import math
            x = int(156 + math.cos(an) * d * (150 - w / 2) - w / 2); y = int(102 + math.sin(an) * d * (96 - h / 2) - h / 2) - k * 4; a.d.ellipse([x, y, x + w, y + h], fill=tone)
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

# --- platforms, bridges and movement gear ---
def conveyor(a):
    a.block(0, 0, 48, 12, IRON); a.rect(2, 2, 44, 8, INK)
    for x in range(2, 46, 9):
        for k in range(4): a.rect(x + k, 2 + k, 3, 1, GOLD[1]); a.rect(x + k, 9 - k, 3, 1, GOLD[2])
def ice(a):
    a.block(0, 0, 48, 12, BLUE); a.rect(2, 2, 44, 2, BLUE[0])
    for x in (7, 19, 34): a.line([(x, 10), (x + 6, 3)], WHITE); a.line([(x + 3, 10), (x + 7, 6)], BLUE[1])
def puff(a, x, y, w, h):
    for col, g in ((INK, 0), (c('9a9ec8'), 1), (WHITE, 3)):
        for k, (px, py, s) in enumerate(((0, 3, 9), (6, 0, 13), (16, 1, 12), (w - 10, 3, 9))): a.d.ellipse([x + px + g, y + py + g, x + px + s + 2 - g, y + min(h - 1, py + s) - g], fill=col)
def cloud(a): puff(a, 0, 0, 33, 12)
def vine(a):
    a.rect(4, 0, 4, 60, INK); a.rect(5, 0, 2, 59, MOSS[3])
    for y in range(3, 56, 8): a.rect(1, y, 4, 3, INK); a.rect(2, y, 3, 2, MOSS[1]); a.rect(7, y + 4, 4, 3, INK); a.rect(7, y + 4, 3, 2, MOSS[2])
def seesaw(a): a.block(0, 0, 72, 8, WOOD, 30); a.block(2, 1, 8, 6, RED); a.block(62, 1, 8, 6, RED); a.poly([(29, 11), (36, 4), (43, 11)], STONE[2])
def glass(a):
    a.rect(0, 0, 144, 12, INK); a.rect(1, 1, 142, 10, BLUE[1][:3] + (150,)); a.rect(1, 1, 142, 1, BLUE[0]); a.rect(1, 9, 142, 2, BLUE[2])
    for x in range(12, 144, 24): a.line([(x, 8), (x + 6, 2)], WHITE); a.rect(x + 12, 1, 1, 10, INK)
def domino(a):
    for i in range(6):
        x = i * 12 + 1; a.block(x, 0, 9, 36, STONE)
        for y in (8, 22 + (i % 2) * 4): a.rect(x + 3, y, 3, 3, INK)
def drawbridge(a):
    a.block(0, 0, 60, 12, WOOD, 36)
    for x in (10, 29, 48): a.rect(x, 1, 3, 10, IRON[3]); a.rect(x, 1, 1, 10, IRON[1])
def elevator(a):
    a.block(0, 0, 36, 10, STONE, 14); a.poly([(2, 9), (33, 9), (26, 17), (20, 23), (11, 17)], STONE[3]); a.poly([(15, 14), (18, 11), (21, 14)], BLUE[1]); a.poly([(15, 16), (18, 19), (21, 16)], BLUE[1])
def bubbles(a):
    for i in range(4):
        x = 3 + i * 24; a.d.ellipse([x, 0, x + 17, 11], fill=BLUE[1][:3] + (130,), outline=BLUE[0]); a.rect(x + 4, 2, 3, 2, WHITE)
def seed(a):
    a.ball(5, 12, 14, 11, WOOD); a.rect(11, 6, 2, 8, MOSS[3]); a.poly([(11, 8), (3, 3), (9, 2)], MOSS[1]); a.poly([(12, 7), (20, 1), (15, 9)], MOSS[0])
def umbrella(a):
    a.block(5, 24, 14, 12, IRON); a.rect(7, 26, 10, 2, INK)
    for x, T in ((8, RED), (15, BLUE)): a.line([(x + 1, 24), (x, 5)], WOOD[1], 2); a.poly([(x - 3, 20), (x, 6), (x + 3, 20)], T[1])
def grapple(a): a.block(4, 4, 4, 44, WOOD, 10); a.block(0, 45, 12, 3, STONE); a.ring(1, 0, 10, 10, GOLD, 3)
def skates(a):
    for x in (1, 13): a.block(x, 1, 9, 7, RED); a.rect(x + 2, 3, 4, 1, WHITE); a.ball(x, 7, 5, 5, IRON); a.ball(x + 5, 7, 5, 5, IRON)
    a.rect(0, 4, 2, 3, FIRE[1])
def zip_post(T):
    def draw(a): a.block(4, 2, 4, 46, IRON); a.block(1, 0, 10, 8, T); a.ball(3, 1, 6, 6, IRON); a.block(0, 45, 12, 3, STONE)
    return draw
def net(a):
    a.block(0, 0, 5, 12, WOOD); a.block(67, 0, 5, 12, WOOD); a.rect(5, 2, 62, 2, GOLD[2])
    for x in range(5, 67, 8): a.line([(x, 3), (x + 8, 10)], WHITE); a.line([(x + 8, 3), (x, 10)], WHITE)
    a.rect(5, 10, 62, 1, GOLD[3])
def glider(a):
    a.poly([(0, 4), (35, 9), (10, 14)], WHITE); a.poly([(0, 4), (14, 10), (10, 14)], c('b0b6d0')); a.poly([(10, 14), (35, 9), (15, 20)], c('868cb0')); a.line([(4, 6), (35, 9)], INK)
def swap(a):
    a.block(4, 2, 16, 32, PURP, 6); a.block(1, 31, 22, 5, STONE)
    for y, d in ((8, 1), (19, -1)):
        a.rect(7, y + 2, 10, 2, WHITE); x = 16 if d > 0 else 7; a.poly([(x, y - 1), (x + 4 * d, y + 3), (x, y + 6)], WHITE)
def flag(a):
    a.block(3, 2, 4, 43, IRON); a.ball(2, 0, 6, 6, GOLD); a.poly([(7, 5), (23, 11), (7, 19)], GOLD[2]); a.poly([(8, 7), (18, 11), (8, 12)], GOLD[1]); a.block(0, 44, 12, 4, STONE)

# --- traps and hazards ---
def banana(a):
    a.poly([(2, 11), (7, 7), (9, 3), (12, 3), (13, 7), (22, 8), (15, 9), (20, 11), (12, 9)], GOLD[1]); a.line([(9, 7), (4, 10)], GOLD[0]); a.rect(10, 1, 2, 3, WOOD[4]); a.line([(13, 8), (19, 8)], GOLD[2])
def glove(a):
    a.block(0, 6, 6, 12, IRON); a.block(5, 8, 7, 8, WHITE_T); a.ball(9, 2, 15, 19, RED); a.ball(9, 11, 9, 10, RED); a.rect(14, 5, 4, 2, RED[0]); a.line([(17, 13), (22, 11)], RED[3])
def bear(a):
    a.block(1, 9, 22, 3, IRON); a.rect(9, 7, 6, 3, RED[1])
    for x in (2, 6): a.poly([(x, 9), (x + 2, 3), (x + 4, 9)], IRON[1])
    for x in (14, 18): a.poly([(x, 9), (x + 2, 3), (x + 4, 9)], IRON[1])
def bear_shut(a):
    a.block(1, 9, 22, 3, IRON); a.d.arc([4, 0, 19, 18], 180, 360, fill=INK, width=4); a.d.arc([5, 1, 18, 17], 180, 360, fill=IRON[1], width=2)
    for x in (8, 11, 14): a.rect(x, 5, 2, 4, IRON[0])
def glue(a):
    a.d.ellipse([0, 6, 47, 13], fill=INK); a.d.ellipse([1, 7, 46, 12], fill=GOLD[0]); a.d.ellipse([7, 4, 21, 11], fill=GOLD[0]); a.d.ellipse([28, 5, 38, 11], fill=GOLD[0]); a.rect(5, 10, 36, 1, GOLD[1])
    for x, y in ((11, 6), (32, 7), (19, 9)): a.rect(x, y, 3, 1, WHITE)
def axe(a):
    a.block(7, 0, 10, 5, IRON)
    for y in range(4, 54, 6): a.rect(10, y, 4, 5, INK); a.rect(11, y + 1, 2, 3, IRON[1])
    a.block(10, 52, 4, 14, WOOD); a.poly([(10, 55), (1, 51), (0, 64), (4, 71), (10, 65)], IRON[1]); a.poly([(13, 55), (22, 51), (23, 64), (19, 71), (13, 65)], IRON[2]); a.line([(1, 55), (1, 64), (4, 69)], WHITE); a.rect(10, 58, 4, 5, RED[2])
def fakebox(a):
    a.block(0, 0, 24, 24, GOLD, 14); a.block(3, 3, 18, 18, BLUE, 6)
    for dx, col in ((1, INK), (0, WHITE)):
        for x, y, w, h in ((8, 6, 7, 2), (13, 7, 3, 5), (10, 11, 4, 2), (10, 12, 3, 3), (10, 16, 3, 3)): a.rect(x + dx, y + dx, w, h, col)
def tesla(a):
    a.block(1, 42, 10, 6, IRON); a.block(4, 10, 4, 33, IRON)
    for y in (16, 23, 30): a.block(2, y, 8, 3, GOLD)
    a.ball(0, 0, 12, 12, BLUE)
def mushroom(a):
    a.block(8, 11, 8, 13, WHITE_T); a.d.pieslice([0, 1, 23, 23], 180, 360, fill=INK); a.d.pieslice([1, 2, 22, 22], 180, 360, fill=PURP[1]); a.rect(1, 12, 22, 2, PURP[3])
    for x, y in ((5, 7), (13, 4), (17, 9), (9, 10)): a.rect(x, y, 3, 2, WHITE)
    a.rect(9, 17, 2, 1, INK); a.rect(13, 17, 2, 1, INK)
def piano(a):
    a.block(2, 2, 44, 14, IRON_D, 12); a.block(0, 13, 48, 6, IRON_D); a.rect(3, 15, 42, 3, WHITE)
    for x in range(5, 44, 4): a.rect(x, 15, 2, 2, INK)
    for x in (4, 40): a.block(x, 18, 4, 6, IRON_D)
def mirror(a):
    a.block(0, 0, 12, 48, GOLD); a.rect(3, 3, 6, 42, BLUE[1]); a.rect(3, 3, 6, 1, BLUE[0])
    for y in (8, 28): a.line([(3, y + 8), (8, y)], WHITE); a.line([(3, y + 12), (8, y + 5)], BLUE[0])
def whoopee(a):
    a.d.ellipse([0, 4, 17, 11], fill=INK); a.d.ellipse([1, 5, 16, 10], fill=RED[1]); a.rect(4, 6, 6, 1, RED[0]); a.poly([(15, 6), (23, 4), (22, 11), (15, 9)], RED[2])
def lava(a):
    a.d.arc([3, 0, 20, 18], 180, 360, fill=INK, width=3); a.poly([(2, 8), (21, 8), (18, 23), (5, 23)], IRON[2]); a.block(1, 7, 22, 4, IRON); a.rect(3, 6, 18, 2, FIRE[1]); a.rect(6, 5, 5, 2, FIRE[0]); a.rect(17, 9, 3, 7, FIRE[2]); a.rect(17, 9, 1, 5, FIRE[1]); a.rect(5, 17, 13, 2, GOLD[2])
def alarm(a):
    a.block(2, 20, 20, 4, STONE); a.block(10, 15, 4, 6, IRON); a.d.pieslice([2, 2, 21, 30], 180, 360, fill=INK); a.d.pieslice([3, 3, 20, 29], 180, 360, fill=RED[1]); a.rect(3, 15, 18, 2, RED[3]); a.rect(7, 7, 3, 6, RED[0]); a.ball(9, 0, 6, 6, GOLD)
# --- turrets and launchers (drawn facing right) ---
def mount(a, x, y, w): a.block(x, y, w, a.h - y, STONE, 5)
def slimegun(a):
    mount(a, 3, 18, 22); a.ball(1, 1, 24, 20, MOSS); a.block(18, 5, 17, 13, IRON); a.block(31, 3, 5, 17, IRON); a.ball(29, 8, 7, 7, MOSS); a.rect(7, 7, 3, 4, WHITE); a.rect(14, 7, 3, 4, WHITE); a.rect(8, 8, 2, 2, INK); a.rect(15, 8, 2, 2, INK)
def bubblegun(a):
    mount(a, 3, 17, 16); a.block(3, 6, 14, 12, BLUE); a.ring(13, 3, 11, 16, PURP, 3); a.ball(6, 0, 7, 7, BLUE); a.rect(6, 10, 6, 3, BLUE[0])
def freeze(a):
    mount(a, 3, 17, 16); a.block(2, 6, 12, 12, IRON); a.block(12, 8, 7, 8, BLUE); a.poly([(17, 6), (23, 11), (17, 17)], BLUE[1]); a.rect(5, 2, 6, 5, INK); a.rect(6, 3, 4, 3, BLUE[0]); a.line([(19, 10), (21, 11)], WHITE)
def harpoon(a):
    mount(a, 8, 17, 20); a.block(2, 7, 24, 11, WOOD, 10); a.block(6, 5, 6, 15, IRON); a.rect(24, 11, 9, 3, INK); a.rect(24, 12, 9, 1, IRON[0]); a.poly([(29, 7), (35, 12), (29, 17), (31, 12)], IRON[1]); a.ring(0, 8, 9, 9, GOLD, 3)
def chickengun(a):
    mount(a, 3, 18, 16); a.block(1, 5, 17, 14, WOOD, 12); a.block(16, 7, 8, 10, IRON); a.rect(21, 9, 3, 6, INK); a.ball(4, 0, 9, 9, WHITE_T); a.rect(6, 0, 3, 2, RED[1]); a.rect(12, 3, 3, 2, GOLD[2]); a.rect(9, 3, 1, 2, INK)
def chicken(a):
    a.ball(0, 3, 10, 8, WHITE_T); a.ball(5, 0, 6, 7, WHITE_T); a.rect(7, 0, 2, 1, RED[1]); a.rect(11, 3, 1, 2, GOLD[2]); a.rect(8, 2, 1, 1, INK); a.rect(3, 10, 1, 2, GOLD[3]); a.rect(6, 10, 1, 2, GOLD[3])
def catapult(a):
    a.block(1, 19, 34, 5, WOOD, 12); a.block(14, 11, 6, 9, WOOD); a.line([(4, 18), (30, 8)], INK, 5); a.line([(4, 18), (30, 8)], WOOD[1], 3); a.block(24, 4, 11, 6, RED); a.ball(1, 14, 9, 9, IRON); a.poly([(25, 3), (33, 0), (31, 4)], GOLD[1])
def echo(a):
    mount(a, 6, 18, 20); a.block(2, 5, 20, 14, PURP, 8); a.poly([(20, 7), (35, 1), (35, 22), (20, 17)], PURP[1]); a.d.ellipse([31, 2, 35, 21], fill=PURP[4]); a.ring(6, 7, 10, 10, BLUE, 3)
def confetti(a):
    mount(a, 2, 19, 20); a.poly([(6, 19), (3, 5), (20, 5), (17, 19)], RED[1]); a.block(2, 3, 20, 4, GOLD)
    for y in (10, 15): a.rect(6, y, 12, 2, GOLD[1])
    for x, y, col in ((6, 0, BLUE[1]), (11, 1, MOSS[0]), (16, 0, PURP[1])): a.rect(x, y, 2, 2, col)
def magnet(a):
    a.block(0, 43, 12, 5, IRON); a.block(4, 16, 4, 28, IRON); a.d.pieslice([0, 2, 11, 22], 0, 180, fill=INK); a.d.pieslice([1, 3, 10, 21], 0, 180, fill=RED[1]); a.block(0, 2, 4, 11, RED); a.block(8, 2, 4, 11, RED); a.block(0, 0, 4, 4, IRON); a.block(8, 0, 4, 4, IRON)
def sun(a):
    mount(a, 8, 29, 20); a.block(16, 22, 4, 8, WOOD); a.ring(5, 1, 26, 24, GOLD, 4); a.ball(9, 5, 18, 16, BLUE); a.d.ellipse([15, 10, 21, 16], fill=FIRE[0])
    for x, y in ((0, 12), (33, 12), (3, 2), (30, 2)): a.rect(x, y, 3, 2, GOLD[0])
def gatling(a):
    mount(a, 8, 17, 18); a.block(5, 5, 16, 14, IRON, 8)
    for y in (6, 10, 14): a.block(19, y, 17, 4, IRON)
    a.block(26, 5, 3, 14, GOLD); a.ring(0, 6, 11, 11, WOOD, 4); a.rect(4, 4, 2, 5, WOOD[0])
def bubble_shot(a): a.d.ellipse([0, 0, 9, 9], fill=BLUE[1][:3] + (130,), outline=BLUE[0]); a.rect(2, 2, 2, 2, WHITE)
def ice_shot(a): a.poly([(0, 4), (4, 0), (9, 4), (4, 7)], BLUE[1]); a.rect(3, 2, 3, 2, BLUE[0])
def hook(a): a.rect(0, 3, 5, 2, IRON[0]); a.d.arc([2, 0, 7, 7], 270, 90, fill=IRON[0], width=2)
def echo_rang(a): a.ring(0, 0, 10, 10, PURP, 3); a.rect(4, 0, 2, 10, PURP[0])

PARTS = {
    **{'traps/' + f.__name__: (w, h, f) for w, h, f in ((24, 12, banana), (24, 24, glove), (24, 12, bear), (24, 12, bear_shut), (48, 12, glue), (24, 72, axe), (24, 24, fakebox), (12, 48, tesla), (24, 24, mushroom), (48, 24, piano), (12, 48, mirror), (24, 12, whoopee), (24, 24, lava), (24, 24, alarm))},
    **{'turrets/' + f.__name__: (w, h, f) for w, h, f in ((36, 24, slimegun), (24, 24, bubblegun), (24, 24, freeze), (36, 24, harpoon), (24, 24, chickengun), (12, 12, chicken), (36, 24, catapult), (36, 24, echo), (24, 24, confetti), (12, 48, magnet), (36, 36, sun), (36, 24, gatling), (10, 10, bubble_shot), (10, 8, ice_shot), (8, 8, hook), (10, 10, echo_rang))},
    'platforms/conveyor': (48, 12, conveyor), 'platforms/ice': (48, 12, ice), 'platforms/cloud': (36, 12, cloud), 'platforms/vine': (12, 60, vine), 'platforms/trapdoor': (48, 12, wood), 'platforms/seesaw': (72, 12, seesaw), 'platforms/glass': (144, 12, glass),
    'platforms/domino': (72, 36, domino), 'platforms/drawbridge': (60, 12, drawbridge), 'platforms/elevator': (36, 24, elevator), 'platforms/bubbles': (96, 12, bubbles), 'platforms/seed': (24, 24, seed),
    'gadgets/umbrella': (24, 36, umbrella), 'gadgets/grapple': (12, 48, grapple), 'gadgets/skates': (24, 12, skates), 'gadgets/zip': (12, 48, zip_post(GOLD)), 'gadgets/zip_end': (12, 48, zip_post(RED)), 'gadgets/net': (72, 12, net),
    'gadgets/glider': (36, 24, glider), 'gadgets/swap': (24, 36, swap), 'gadgets/flag': (24, 48, flag),
    'platforms/wood': (48, 12, wood), 'platforms/stone': (48, 12, stone), 'platforms/barricade': (12, 36, barricade), 'platforms/island': (96, 36, island(96)), 'platforms/beam': (96, 12, beam), 'platforms/floater': (48, 24, floater),
    'traps/spring': (24, 12, spring), 'traps/spikes': (24, 12, spikes), 'traps/bumper': (24, 24, bumper),
    'turrets/dart': (24, 24, dart), 'turrets/cannon': (48, 36, cannon), 'turrets/laser': (24, 36, laser), 'turrets/dart_shot': (13, 5, dart_shot), 'turrets/cannon_ball': (11, 11, cannon_ball),
    'portals/portal_in': (24, 48, portal(BLUE)), 'portals/portal_out': (24, 48, portal(FIRE)),
    'sabotage/termites': (24, 24, termites), 'sabotage/decoy': (24, 48, decoy), 'sabotage/fog': (24, 24, fog), 'sabotage/crate': (24, 24, crate), 'sabotage/bell': (24, 36, bell), 'sabotage/bubble': (24, 24, bubble), 'sabotage/duck': (24, 24, duck), 'sabotage/fogbank': (312, 204, fogbank),
    'gadgets/fan': (24, 24, fan), 'gadgets/vortex': (48, 48, vortex), 'gadgets/bomb_dispenser': (36, 36, bomb_dispenser),
}
SUMMON_ICONS = {'airplane': ('plane', 40, 31), 'spider': ('spider_s', 62, 54), 'goblin': ('goblin', 32, 32), 'guardian': ('golem', 173, 152), 'hornet': ('hornet', 56, 56), 'zombie': ('zombie', 64, 64), 'eye': ('eye', 64, 65), 'bigspider': ('spider_l', 96, 79), 'slime': ('slime', 60, 64), 'bomber': ('bomber', 54, 74), 'ghost': ('ghost', 80, 82)}
CARDS = {'tax': c_tax, 'thief': c_thief, 'repo': c_repo, 'paint': c_paint, 'insurance': c_insurance, 'double': c_double}
ICON_OF = {**{k: 'traps/' + k for k in ('banana', 'glove', 'bear', 'glue', 'axe', 'fakebox', 'tesla', 'mushroom', 'piano', 'mirror', 'whoopee', 'lava', 'alarm')}, 'tesla_end': 'traps/tesla', **{k: 'turrets/' + k for k in ('slimegun', 'bubblegun', 'freeze', 'harpoon', 'chickengun', 'catapult', 'echo', 'confetti', 'magnet', 'sun', 'gatling')}, **{k: 'sabotage/' + k for k in ('termites', 'decoy', 'fog', 'crate', 'bell', 'bubble', 'duck')}, 'beam': 'platforms/beam', 'floater': 'platforms/floater', 'wood': 'platforms/wood', 'stone': 'platforms/stone', 'barricade': 'platforms/barricade', 'spring': 'traps/spring', 'spikes': 'traps/spikes', 'bumper': 'traps/bumper', 'dart': 'turrets/dart', 'cannon': 'turrets/cannon', 'laser': 'turrets/laser',
           'portal': 'portals/portal_in', 'portal_out': 'portals/portal_out', 'fan': 'gadgets/fan', 'vortex': 'gadgets/vortex', 'bombs': 'gadgets/bomb_dispenser',
           **{k: 'platforms/' + k for k in ('conveyor', 'ice', 'cloud', 'vine', 'trapdoor', 'seesaw', 'glass', 'domino', 'drawbridge', 'elevator', 'bubbles', 'seed')}, **{k: 'gadgets/' + k for k in ('umbrella', 'grapple', 'skates', 'zip', 'zip_end', 'net', 'glider', 'swap', 'flag')}}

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
for n, f in CARDS.items(): save(os.path.join(ROOT, 'icons', n + '.png'), 32, 32, f)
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
        if short in ('wood', 'stone', 'glass'): im = im.crop((0, 0, 29, 12))
        if short == 'bubbles': im = im.crop((3, 0, 45, 12))
        fit(im).save(p)
for short, (sheet, fw, fh) in SUMMON_ICONS.items():
    p = os.path.join(ROOT, 'icons', short + '.png')
    if not FORCE and os.path.exists(p): continue
    im = Image.open(os.path.join(ASSETS, 'enemies', sheet + '.png')).convert('RGBA').crop((0, 0, fw, fh)); x0, y0, x1, y1 = im.getbbox()
    if short == 'guardian': m = (x0 + x1) // 2; im = im.crop((m - 15, y0, m + 15, y0 + 30))      # the golem is huge: his head and chest
    elif short == 'zombie': im = im.crop((x0, y0, x1, min(y1, y0 + 30)))
    elif short == 'goblin': im = im.crop((x0, y0, x1, min(y1, y0 + 30)))
    elif short in ('spider', 'bigspider'):      # dark on a dark card: his body only, with a light rim
        m = (x0 + x1) // 2; im = im.crop((m - 14, y0, m + 14, y1)); big = Image.new('RGBA', (30, im.height + 2), (0, 0, 0, 0)); big.paste(im, (1, 1), im); rim = big.copy()
        for y in range(big.height):
            for x in range(30):
                if big.getpixel((x, y))[3] == 0 and any(0 <= x + a < 30 and 0 <= y + b < big.height and big.getpixel((x + a, y + b))[3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): rim.putpixel((x, y), PURP[1])
        im = rim
    fit(im).save(p)

FOLDERS = ('platforms', 'traps', 'turrets', 'portals', 'gadgets', 'sabotage', 'ui', 'icons')
os.makedirs(os.path.join(ROOT, 'sheets'), exist_ok=True); rows = []
for folder in FOLDERS:
    files = sorted(f for f in os.listdir(os.path.join(ROOT, folder)) if f.endswith('.png')); ims = [Image.open(os.path.join(ROOT, folder, f)).convert('RGBA') for f in files]
    cw, ch, cols = max(i.width for i in ims), max(i.height for i in ims), min(6, len(ims)); sheet = Image.new('RGBA', (cols * cw, -(-len(ims) // cols) * ch), (0, 0, 0, 0))
    for n, i in enumerate(ims): sheet.paste(i, ((n % cols) * cw + (cw - i.width) // 2, (n // cols) * ch + ch - i.height))
    sheet.save(os.path.join(ROOT, 'sheets', folder + '.png'))
    for f, i in zip(files, ims):
        s = f[:-4]; use = 'inventory and draft card picture' if folder == 'icons' else 'a player\'s island' if s.startswith('island') else 'draft card' if s.startswith('card_') else 'rarity mark' if s.startswith('rarity_') else 'one cell of the build preview' if s.startswith('preview_') else 'bidding' if s.startswith('bet_') else 'inventory slot' if s.startswith('slot') else 'build button' if folder == 'ui' else 'the cloud of the fog machine' if s == 'fogbank' else 'only a picture: in the game it is a copy of its owner' if s == 'decoy' and folder == 'sabotage' else 'what it shoots (faces right)' if s in ('dart_shot', 'cannon_ball', 'bubble_shot', 'ice_shot', 'hook', 'echo_rang', 'chicken') else 'the part in the arena' + (' (faces right)' if s in ('dart', 'cannon', 'laser', 'glove', 'slimegun', 'bubblegun', 'freeze', 'chickengun', 'gatling') else ' (points up)' if s in ('spring', 'spikes', 'fan') else '')
        rows.append(f'| `{folder}/{f}` | {i.width}x{i.height} | {use} |')
open(os.path.join(ROOT, 'README.md'), 'w').write(
    '# SKYFORGE art (draw over any of it)\n\nDraw over any PNG and keep its name and size: no code changes needed. Transparent background, hard edges, 1 px black outline, lit from the top left. A part is `cells x 12` px. Then run `node tools/make_pwa.js` so phones fetch it.\n\n'
    '`python3 tools/skyforge/make_art.py` only makes missing files and rebuilds `sheets/` (never edit the sheets). `--force` overwrites your drawings.\n\n'
    'Paper plane, spider, goblin and guardian are the Horde sheets in `assets/enemies/` (plane, spider_s, goblin, golem). Only their icons are here. The lobby icons are `assets/ui/lobby/mode_skyforge.png` (64x64) and `mode_skyforge_s.png` (24x24).\n\n| File | Size | Used for |\n|---|---|---|\n' + '\n'.join(rows) + '\n')
print('skyforge art:', len(rows), 'files')
