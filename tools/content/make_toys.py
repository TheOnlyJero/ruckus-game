"""Draws the TOYS (src/wild/toys.js) and writes them as content files: flat facets lit from the top left, one warm dark outline.
    python3 tools/content/make_toys.py            (then: node tools/check_content.mjs)"""
import os, math
R0 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
LET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
rgb = lambda h: tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
mix = lambda a, b, t: tuple(round(x + (y - x) * t) for x, y in zip(a, b))
INK = '#3d222a'
class Pic:
    def __init__(s, w, h): s.w, s.h, s.p = w, h, {}
    def put(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.p[(int(x), int(y))] = rgb(c) if isinstance(c, str) else c
    def box(s, x, y, w, h, c): [s.put(i, j, c) for j in range(y, y + h) for i in range(x, x + w)]
    def ell(s, cx, cy, rx, ry, c): [s.put(i, j, c) for j in range(s.h) for i in range(s.w) if ((i + .5 - cx) / rx) ** 2 + ((j + .5 - cy) / ry) ** 2 <= 1]
    def line(s, x0, y0, x1, y1, w, c):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) or 1
        for k in range(n + 1): s.ell(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, w / 2, w / 2, c)
    def poly(s, pts, c):
        for j in range(s.h):
            xs = sorted(a[0] + (j + .5 - a[1]) * (b[0] - a[0]) / (b[1] - a[1]) for a, b in zip(pts, pts[1:] + pts[:1]) if (a[1] <= j + .5) != (b[1] <= j + .5))
            for i in range(0, len(xs) - 1, 2):
                for x in range(round(xs[i]), round(xs[i + 1])): s.put(x, j, c)
    def art(s, x0, y0, rows, key):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch != '.': s.put(x0 + i, y0 + j, key[ch])
    def done(s, ink=INK):
        q = dict(s.p); on = lambda x, y: (x, y) in s.p
        for (x, y), c in s.p.items():                # lit on the top / left edges, darker on the right / bottom ones, in flat tones of its own colour
            lit = not on(x, y - 1) or not on(x - 1, y); dim = not on(x, y + 1) or not on(x + 1, y)
            if sum(c) < 200: continue
            if lit and not dim: q[(x, y)] = mix(c, (255, 240, 190), .34)
            elif dim and not lit: q[(x, y)] = mix(c, (74, 24, 84), .28)
        for (x, y) in s.p:
            for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if not on(x + d[0], y + d[1]): q[(x + d[0], y + d[1])] = rgb(ink)
        s.p = q; return s
def write(id, name, pic, ax, ay, extra, note):
    if id in ('button', 'junk'): return      # (these two use real CC0 art now: import_cc0.py)
    xs = [x for x, _ in pic.p]; ys = [y for _, y in pic.p]; x0, y0 = min(xs), min(ys); pal = {}; rows = []
    for y in range(y0, max(ys) + 1):
        r = ''
        for x in range(x0, max(xs) + 1):
            c = pic.p.get((x, y))
            if c is None: r += '.'; continue
            h = '#%02x%02x%02x' % c; pal.setdefault(h, LET[len(pal)]); r += pal[h]
        rows.append(r)
    with open(os.path.join(R0, 'src/content/items', id + '.js'), 'w') as f:
        f.write('// %s\n// Drawn by tools/content/make_toys.py (change it there, or paint over the rows here).\nexport default {\n  id: \'%s\',\n  name: \'%s\',\n  kind: \'SPECIAL\',\n' % (note, id, name))
        f.write('  pal: { ' + ', '.join("%s: '%s'" % (v, k) for k, v in pal.items()) + ' },\n  hand: [\n    { ax: %d, ay: %d, rows: [\n' % (ax - x0, ay - y0) + ''.join("      '%s',\n" % r for r in rows) + '    ] },\n  ],\n' + extra + '};\n')
# --- a black hole in a jam jar: glass, a swirling disc, a gingham lid
a = Pic(20, 24)
a.art(3, 3, [
    '..RRRRRRRRRr..',
    '..LRRRRRRRrr..',
    '..LWRWRWRWRr..',
    '..rrrrrrrrrr..',
    '...ggggggggs..',
    '..gGGggggggss.',
    '.gGGggggggggss',
    '.gGgggOOOOggss',
    '.gGggOYYYYOgss',
    '.gGgOYPkkPPOss',
    '.gGOYPkkkkPPOs',
    '.gGOYPkkkkPYOs',
    '.ggOPPPkkPYOss',
    '.gggOPPYYYOgss',
    '.ggggOOOOOggss',
    '.sgggggggggsss',
    '..sssssssssss.',
    '...ssssssssd..',
], {'R': '#e25a46', 'r': '#a8323c', 'L': '#ff9a6a', 'W': '#fff0d8', 'g': '#9fd6e4', 'G': '#f0fdff', 's': '#69a8c8', 'd': '#4c7ca8', 'O': '#ff8a3c', 'Y': '#ffd66a', 'P': '#8a3ccc', 'k': '#2a0f3e'})
write('holejar', 'BLACK HOLE JAR', a.done(), 10, 13, "  behave: 'toy',\n  hold: [0, 0],\n  back: [2, 0],\n", 'A black hole in a jam jar. Code: src/wild/toys.js')
# --- the button: a fat dome on a hazard-striped box
a = Pic(26, 20)
a.art(3, 3, [
    '.......rrrrrr.......',
    '.....rLLLrrrrrr.....',
    '....rLWWLrrrrrrd....',
    '....rLWLrrrrrrdd....',
    '....rrrrrrrrrddd....',
    '..MMMdddddddddddmm..',
    '..mmmmmmmmmmmmmmnn..',
    'TTTTTTTTTTTTTTTTTTTT',
    'YkkYYYkkYYYkkYYYkkYy',
    'YYkkYYYkkYYYkkYYYkky',
    'YYYkkYYYkkYYYkkYYYky',
    'kYYYkkYYYkkYYYkkYYyy',
    'yyyyyyyyyyyyyyyyyyyy',
], {'r': '#ee3f42', 'L': '#ff7e6a', 'W': '#ffe4d0', 'd': '#a82440', 'M': '#c9c6da', 'm': '#9692ae', 'n': '#625a80', 'T': '#ffe98a', 'Y': '#ffcb3a', 'y': '#c8842c', 'k': '#4a2c38'})
write('button', 'DO NOT PRESS', a.done(), 13, 11, "  behave: 'toy',\n  hold: [0, 0],\n  back: [2, 0],\n", 'A big red button. Nobody knows. Code: src/wild/toys.js')
# --- the vending machine: a front face, a side face, a window of snacks and a sleepy little smile in the tray
a = Pic(30, 40)
a.poly([(4, 4), (6, 2), (25, 2), (23, 4)], '#ff8a72'); a.box(4, 4, 19, 32, '#e4485a'); a.poly([(23, 4), (26, 2), (26, 34), (23, 36)], '#a42c4a')
a.box(5, 5, 17, 3, '#ffe4a8'); [a.box(x, 6, 2, 1, '#c8485a') for x in (7, 11, 15, 19)]
a.box(5, 9, 13, 18, '#2c2848'); a.box(6, 10, 11, 16, '#3c4472')
for j, row in enumerate([('#5ad8ff', '#ffd23c', '#7ae05a'), ('#ff8ad0', '#7ae05a', '#ffa040'), ('#ffd23c', '#5ad8ff', '#ff8ad0')]):
    for i, c in enumerate(row):
        x, y = 6 + i * 4, 11 + j * 5; a.box(x, y, 3, 3, c); a.put(x, y, mix(rgb(c), (255, 255, 255), .55)); a.put(x + 2, y + 2, mix(rgb(c), (74, 24, 84), .35))
    a.box(6, 14 + j * 5, 11, 1, '#8c96c8')
a.box(19, 10, 3, 9, '#ffb0a0'); a.box(20, 11, 1, 3, '#4a2438'); a.box(19, 15, 3, 1, '#c8485a'); a.box(19, 17, 3, 1, '#ffe4a8')
a.box(5, 28, 17, 1, '#ff7a78'); a.box(6, 30, 13, 4, '#4a2040'); a.box(7, 31, 11, 2, '#2e1630')
a.box(9, 31, 1, 2, '#fff0d8'); a.box(15, 31, 1, 2, '#fff0d8'); a.box(11, 32, 3, 1, '#ff8a9a')
a.box(5, 36, 4, 2, '#5c4a60'); a.box(19, 36, 4, 2, '#5c4a60')
write('vending', 'VENDING MACHINE', a.done(), 15, 20, "  behave: 'toy',\n  hold: [0, -8],\n  back: [4, 2],\n  backScale: 0.6,\n  handScale: 0.9,\n  hudScale: 0.4,\n", 'You throw it. It still works. Code: src/wild/toys.js')
# --- portal chalk: a stick in a paper sleeve, with a spark at the drawing end
a = Pic(26, 12)
a.art(2, 2, [
    '......................',
    '.VVvVVVV..............',
    'PVVVVyVVWWWWWWWw....s.',
    'PVVVyyyVWWWWWWWWw.sSSs',
    'PVVVVyVVcccccccc....s.',
    '.qqqqqqqCCCCCCC.......',
], {'V': '#8a5ce8', 'v': '#b48cff', 'P': '#c4a4ff', 'q': '#5c34b0', 'y': '#ffe27a', 'W': '#fff8ec', 'w': '#ffffff', 'c': '#d8cce8', 'C': '#a898cc', 's': '#ff8ad8', 'S': '#ffd0f0'})
write('chalk', 'PORTAL CHALK', a.done(), 8, 6, "  behave: 'toy',\n  hold: [2, 0],\n  back: [3, 0],\n", 'Draw a door. Draw another door. Code: src/wild/toys.js')
# --- the rubber chicken: a melee weapon that honks. Feet are the handle (left), beak on the right
a = Pic(54, 26); O, o, Y, H, S, D = '#ff9a2e', '#c85e28', '#ffd84a', '#fff09a', '#eaa632', '#c07a30'
a.line(5, 11, 14, 11, 2, O); a.line(5, 17, 14, 15, 2, o)                      # legs
for x, y, c in ((5, 11, O), (5, 17, o)): a.line(x, y, x - 3, y - 2, 1.6, c); a.line(x, y, x - 3, y + 1.5, 1.6, c)
a.poly([(11, 12), (15, 8), (22, 7), (28, 9), (31, 11), (30, 16), (24, 19), (17, 19), (12, 16)], Y)      # plucked body
a.poly([(14, 10), (17, 8), (23, 8), (26, 10), (19, 11)], H); a.poly([(12, 15), (18, 17), (25, 17), (31, 13), (30, 16), (24, 19), (17, 19)], S)
a.poly([(16, 12), (25, 11), (23, 15), (18, 15)], S); a.line(18, 15, 23, 15, 1, D); a.line(23, 15, 25, 12, 1, D)     # wing
a.poly([(28, 10), (40, 8), (40, 13), (29, 15)], Y); a.poly([(29, 13), (40, 11), (40, 13), (29, 15)], S)      # long floppy neck
a.art(38, 2, [
    '..RR.RR....',
    '..RrRRrR...',
    '..rrrrrr...',
    '..HHHHHY...',
    '.HHHHHYYY..',
    'HHHWWWYYYY.',
    'YYYWkkWYYBBBBBB',
    'YYYWkkWYYbbbbb.',
    'YYYYWWYYYkkk...',
    'YYYYYYYYYbbbb..',
    '.SYYYYYYS......',
    '..SSSSSSrR.....',
    '.........RR....',
    '.........rr....',
], {'R': '#ee4444', 'r': '#b42c3c', 'H': H, 'Y': Y, 'S': S, 'W': '#ffffff', 'k': '#4a2430', 'B': '#ffb03a', 'b': O})
write('chicken', 'RUBBER CHICKEN', a.done(), 9, 13, "  behave: 'sword',\n  moves: { throw: 'chslap', up: 'chrise', down: 'chdrop' },\n  rot: true,\n  baseRot: 0,\n  backScale: 0.72,\n  hudScale: 0.6,\n", 'Honk. Its moves are in src/items/bombMoves.js (ch...), the honk in src/wild/junk.js')
# --- the noodle: the fishing rod's moves. Chopsticks for a grip, a meatball for a hook
a = Pic(48, 16)
path = [(round(10 + t), round(8 + math.sin(t / 31 * math.pi * 3.5) * (1.2 + t / 31 * 2.2))) for t in range(30)]
for k, (x, y) in enumerate(path):
    a.box(x, y - 1, 2, 1, '#fff2bc'); a.box(x, y, 2, 1, '#ffd872'); a.box(x, y + 1, 2, 1, '#d99a44')
a.art(2, 5, [
    'RRRRRRRRr',
    'RWWRRWWRr',
    'WRRWWRRWw',
    'RRRRRRRRr',
    'rrrrrrrrr',
], {'R': '#e0503e', 'r': '#a4303c', 'W': '#fff0d8', 'w': '#d8b8b0'})
a.art(39, 4, [
    '..bbbb..',
    '.bHHbbb.',
    'bHHbbbbd',
    'bHbkbkbd',
    'bbbbbbbd',
    'bbpkkpdd',
    '.bbbbdd.',
    '..dddd..',
], {'b': '#b4643a', 'H': '#e8a066', 'd': '#7c3c34', 'k': '#38202a', 'p': '#f08878'})
write('noodle', 'GRAPPLING NOODLE', a.done(), 6, 8, "  behave: 'rod',\n  rot: true,\n  baseRot: 0,\n  backScale: 0.72,\n  hudScale: 0.7,\n  tip: 38,\n", 'The fishing rod, but dinner. Same code: src/items/FishHook.js')
# --- the junk bin: rolls a new made-up weapon every life
a = Pic(26, 26)
a.line(8, 9, 6, 3, 2.6, '#ffc83a'); a.box(3, 1, 6, 3, '#c8c4dc')                                                  # a hammer
a.art(11, 2, ['.gg.', 'gGgg', 'gggv', '.vv.', '.ww.', '.ww.'], {'g': '#72d85a', 'G': '#d8ffa0', 'v': '#3c9c54', 'w': '#fff0d8'})     # something green
a.art(16, 2, ['..pp..', '.pPPp.', 'pPpppm', 'ppppmm', '.pmmm.'], {'p': '#ff86c4', 'P': '#ffd0e8', 'm': '#c04890'})
a.poly([(5, 10), (21, 10), (19, 23), (7, 23)], '#8f96b4'); a.poly([(5, 10), (10, 10), (11, 23), (7, 23)], '#b4bcd4'); a.poly([(17, 10), (21, 10), (19, 23), (16, 23)], '#646488')
a.box(4, 8, 18, 3, '#c4cade'); a.box(4, 10, 18, 1, '#6c6c90'); a.box(5, 20, 16, 1, '#646488')
a.art(10, 12, ['.yyyy.', 'yy..yy', '....yy', '..yyy.', '..yy..', '......', '..yy..'], {'y': '#ffe25a'})
write('junk', 'JUNK-O-MATIC', a.done(), 13, 14, "  behave: 'boomerang',\n  hold: [0, 0],\n  back: [2, 0],\n", 'Makes up a new weapon every life (src/wild/junk.js). Online it is a plain flying bin')
