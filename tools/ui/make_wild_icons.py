"""PARTY, BOSS and DAILY WORLD icons for the lobby cards (64x64 and 24x24): the same chunky white shapes with a dark edge as the other modes.   python3 tools/ui/make_wild_icons.py"""
import os
from PIL import Image, ImageDraw
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'ui', 'lobby'); W, L, K = (244, 246, 250, 255), (223, 230, 255, 255), (20, 18, 26, 255)
def fin(im, size, up, name):
    s = im.size[0]; p = im.load(); o = im.copy(); q = o.load()
    for y in range(s):
        for x in range(s):
            if not p[x, y][3] and any(0 <= x + a < s and 0 <= y + b < s and p[x + a, y + b][3] for a in (-1, 0, 1) for b in (-1, 0, 1)): q[x, y] = K
    o = o.resize((s * up, s * up), 0); c = Image.new('RGBA', (size, size)); c.paste(o, ((size - s * up) // 2, (size - s * up) // 2 - (3 if size == 64 else 0))); c.save(os.path.join(O, name))
def party(d, a):      # a ball with a crown
    d.ellipse((3, 7, 17, 21), fill=W); d.ellipse((8, 12, 12, 16), fill=K); [d.point(q, fill=K) for q in ((5, 12), (5, 13), (15, 12), (15, 13), (9, 19), (11, 19))]; d.rectangle((13, 16, 15, 18), fill=L); d.polygon([(5, 7), (4, 1), (7, 4), (10, 0), (13, 4), (16, 1), (15, 7)], fill=a); d.line((5, 7, 15, 7), fill=W)
def boss(d, a):       # the giant hand with the pencil
    d.polygon([(4, 9), (9, 5), (16, 6), (18, 12), (13, 17), (6, 16)], fill=W); d.line((7, 9, 11, 10), fill=K); d.line((6, 12, 10, 13), fill=K); d.polygon([(14, 0), (18, 2), (8, 19), (4, 17)], fill=a); d.polygon([(4, 17), (8, 19), (3, 22)], fill=L); d.point((3, 21), fill=K); d.polygon([(11, 7), (17, 8), (16, 12), (10, 11)], fill=W); d.polygon([(14, 13), (18, 12), (13, 17)], fill=L)
def world(d, a):      # an island with a tree under a sun
    d.polygon([(2, 14), (19, 14), (15, 19), (10, 21), (5, 18)], fill=L); d.rectangle((2, 13, 19, 15), fill=W); d.rectangle((9, 8, 10, 13), fill=W); d.polygon([(5, 9), (9, 2), (14, 9)], fill=a); d.polygon([(5, 9), (9, 2), (9, 9)], fill=W); d.ellipse((15, 2, 19, 6), fill=a)
for n, f, a in (('mode_party', party, (255, 214, 60, 255)), ('mode_boss', boss, (255, 200, 58, 255)), ('mode_wild', world, (122, 224, 120, 255))):
    for size, up, suf in ((64, 2, ''), (24, 1, '_s')):
        im = Image.new('RGBA', (24, 24)); f(ImageDraw.Draw(im), a); im2 = Image.new('RGBA', (24, 24)); im2.paste(im, (1, 1)); fin(im2, size, up, n + suf + '.png')
