"""Turns real CC0 (public domain) art into the game's own pixel rows: src/wild/cc0art.js. The picture itself is kept, only shrunk, cut down to a few flat tones and given our warm dark outline (never black).
Sources (get them first, they are not in this repo):
    git clone --depth 1 https://github.com/sparklinlabs/superpowers-asset-packs        Superpowers asset packs by Pixel-boy / Sparklin Labs, CC0
    git clone --depth 1 https://github.com/iwenzhou/kenney                             Kenney Asset Pack 1 by Kenney (kenney.nl), CC0
    python3 tools/content/import_cc0.py <folder with the two clones>"""
import sys, os, json
from PIL import Image
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'wild', 'cc0art.js')
SP = os.path.join(SRC, 'superpowers-asset-packs'); KN = os.path.join(SRC, 'kenney', 'Art (5190 files)', 'Platformer assets (1330 assets)'); INK = (46, 26, 30)
LET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'; out = {}
def lum(c): return c[0] * .3 + c[1] * .6 + c[2] * .1
def shrink(im, k):
    """each new pixel takes the most common colour under it (keeps hard edges and flat tones); a thin dark line may win only if it fills a good part"""
    if k >= 1: return im
    w, h = max(1, round(im.width * k)), max(1, round(im.height * k)); o = Image.new('RGBA', (w, h)); p = im.load(); q = o.load()
    for y in range(h):
        for x in range(w):
            x0, x1, y0, y1 = int(x / k), max(int(x / k) + 1, int((x + 1) / k)), int(y / k), max(int(y / k) + 1, int((y + 1) / k)); n = {}; solid = tot = 0
            for j in range(y0, min(im.height, y1)):
                for i in range(x0, min(im.width, x1)):
                    c = p[i, j]; tot += 1
                    if c[3] > 127: solid += 1; n[c[:3]] = n.get(c[:3], 0) + 1
            if tot and solid * 2 >= tot: q[x, y] = max(n.items(), key=lambda e: e[1])[0] + (255,)
    return o
def add(name, path, size, box=None, flat=False, tones=7, ink=True):
    im = Image.open(path).convert('RGBA'); im = im.crop(box) if box else im; bb = im.getchannel('A').point(lambda a: 255 if a > 127 else 0).getbbox(); im = im.crop(bb); k = min(1, size / max(im.size))
    a = im.getchannel('A').point(lambda v: 255 if v > 127 else 0); rgb = im.convert('RGB').quantize(tones + (0 if flat else 5), method=Image.MEDIANCUT, dither=0).convert('RGB'); im = rgb.convert('RGBA'); im.putalpha(a); im = shrink(im, k); p = im.load()
    if flat:      # flat vector art: a light from the top left, a darker lower right, our outline
        s = im.copy(); q = s.load(); on = lambda x, y: 0 <= x < im.width and 0 <= y < im.height and p[x, y][3]; mix = lambda c, d, t: tuple(round(u + (v - u) * t) for u, v in zip(c[:3], d)) + (255,)
        for y in range(im.height):
            for x in range(im.width):
                if not p[x, y][3]: continue
                if not on(x, y - 1) or not on(x - 1, y): q[x, y] = mix(p[x, y], (255, 250, 220), .38)
                elif not on(x, y + 1) or not on(x + 1, y): q[x, y] = mix(p[x, y], (60, 20, 60), .3)
        im = Image.new('RGBA', (s.width + 2, s.height + 2)); im.paste(s, (1, 1)); q = im.load(); src = im.copy().load()
        for y in range(im.height):
            for x in range(im.width):
                if not src[x, y][3] and any(0 <= x + a < im.width and 0 <= y + b < im.height and src[x + a, y + b][3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): q[x, y] = INK + (255,)
    p = im.load(); pal = {}; rows = []
    for y in range(im.height):
        r = ''
        for x in range(im.width):
            c = p[x, y]
            if not c[3]: r += '.'; continue
            c = INK if lum(c) < 34 and ink else c[:3]; h = '%02x%02x%02x' % tuple(c); pal.setdefault(h, LET[len(pal)]); r += pal[h]
        rows.append(r)
    out[name] = {'pal': {v: '#' + k for k, v in pal.items()}, 'rows': rows}
pre = lambda n: os.path.join(SP, 'prehistoric-platformer', 'items', f'{n}.png'); wes = lambda n: os.path.join(SP, 'western-fps-2d', 'item', f'{n}.png'); nin = lambda n: os.path.join(SP, 'ninja-adventure', 'items', 'food', f'{n}.png')
for n, f in {'CLUB': 1, 'MUG': 3, 'LOG': 4, 'ROAST CHICKEN': 8, 'FRIED EGG': 10, 'SLINGSHOT': 17, 'TURTLE SHELL': 18, 'WALKING CANE': 19, 'BONE': 21, 'HAM': 34, 'GIANT SHRIMP': 45, 'DRUMSTICK': 47, 'CRAB CLAW': 55, 'DINO SKULL': 57}.items(): add(n, pre(f), 24)
for n, f in {'BURGER': 'burger', 'DICE': 'dice', 'HORSESHOE': 'horseshoe', 'LANTERN': 'lantern', 'POCKET WATCH': 'pocket-watch', 'MONEY BAG': 'purse', 'ROSE': 'rose', 'WAGON WHEEL': 'wheel', 'COWBOY HAT': 'hat', 'FIRST AID KIT': 'medikit', 'POISON': 'poison', 'GOLD BAR': 'gold-lingo', 'FLUTE': 'flute', 'SHERIFF BADGE': 'sheriff-badge '}.items(): add(n, wes(f), 24)
add('BOOT', wes('boot'), 24, box=(0, 0, 30, 34)); add('flask', wes('beverage'), 22); add('chest', os.path.join(SP, 'prehistoric-platformer', 'items', 'chest.png'), 26, box=(0, 0, 60, 36))
for f in ('beaf', 'calamari', 'fish', 'honey', 'noodle', 'octopus', 'onigiri', 'shrimp', 'sushi', 'sushi-2', 'yakitori', 'fortune-cookie'): add('food_' + f.replace('-', ''), nin(f), 16)
mon = lambda n: os.path.join(SP, 'prehistoric-platformer', 'monsters', f'{n}.png')
def cells(name, f, cw, ch, frames, size):
    for i, (c, r) in enumerate(frames): add(f'{name}{i}', mon(f), size, box=(c * cw, r * ch, c * cw + cw, r * ch + ch))
W, H = Image.open(mon('turtle-1')).size; cells('turtle', 'turtle-1', W // 6, H // 4, ((0, 0), (3, 0)), 22)
cells('lizard', 'lizard-1', 105, 51, ((0, 0), (3, 0)), 20); cells('grasshopper', 'insect-1', 78, 69, ((0, 0), (2, 0)), 20); cells('rex', 'mini-tyrannosaurus-1', 80, 62, ((0, 0), (3, 0)), 22); cells('bat', 'bat-2', 51, 57, ((0, 0), (1, 0)), 18)
en = lambda n: os.path.join(KN, 'Extra animations and enemies (165 assets)', 'Enemy sprites', f'{n}.png'); it = lambda n: os.path.join(KN, 'Base pack (360 assets)', 'Items', f'{n}.png')
for n, a, b, s in (('ladybug', 'ladyBug', 'ladyBug_walk', 14), ('mouse', 'mouse', 'mouse_walk', 16), ('snail', 'snail', 'snail_walk', 16), ('frog', 'frog', 'frog_leap', 16), ('bee', 'bee', 'bee_fly', 15)): add(n + '0', en(a), s, flat=True); add(n + '1', en(b), s, flat=True)
add('button', it('buttonRed'), 22, flat=True); add('button_down', it('buttonRed_pressed'), 22, flat=True); add('weight', it('weight'), 26, flat=True, tones=5)
pk = lambda p, n: os.path.join(KN, p, 'PNG', f'{n}.png')
add('p_shroom0', pk('Mushroom pack (50 assets)', 'tinyShroom_red'), 9, flat=True); add('p_shroom1', pk('Mushroom pack (50 assets)', 'tallShroom_tan'), 11, flat=True)
for i, n in enumerate(('candyBlue', 'candyRed', 'candyGreen')): add(f'p_candy{i}', pk('Candy pack (95 assets)', n), 9, flat=True)
add('p_rock0', pk('Ice pack (100 assets)', 'rock'), 13, flat=True); add('p_rock1', pk('Ice pack (100 assets)', 'rockAlt'), 11, flat=True); add('p_cactus', it('cactus'), 14, flat=True); add('p_plant', it('plant'), 10, flat=True)
# the red cross is a protected emblem: ours is green
def green(h):
    r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5)); return h if r < g * 1.8 or r < 120 else '#%02x%02x%02x' % (g // 2 + 20, r * 4 // 5, b + 20)
kit = out['FIRST AID KIT']['pal']; kit.update({k: green(c) for k, c in kit.items()})
with open(OUT, 'w') as f:
    f.write("// Made by tools/content/import_cc0.py out of CC0 (public domain) art: Superpowers asset packs (Pixel-boy / Sparklin Labs) and Kenney (kenney.nl). Do not edit by hand.\nexport const ART = {\n")
    for n, v in out.items(): f.write('  %s: %s,\n' % (json.dumps(n), json.dumps(v, separators=(',', ':'))))
    f.write("};\nconst made = {};\n/** a picture as a canvas (made once) */\nexport function pic(name) {\n  if (made[name]) return made[name]; const a = ART[name], c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = a.rows[0].length; c.height = a.rows.length;\n  a.rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') { g.fillStyle = a.pal[r[x]]; g.fillRect(x, y, 1, 1); } }); return (made[name] = c);\n}\n/** the names of the things a junk weapon can be made of */\nexport const THINGS = Object.keys(ART).filter((n) => n === n.toUpperCase());\n")
print(len(out), 'pictures', os.path.getsize(OUT) // 1024, 'KB')
im = Image.new('RGBA', (16 * 100, ((len(out) + 15) // 16) * 104), (110, 140, 150, 255))
for i, (n, v) in enumerate(out.items()):
    t = Image.new('RGBA', (len(v['rows'][0]), len(v['rows'])))
    for y, r in enumerate(v['rows']):
        for x, ch in enumerate(r):
            if ch != '.': h = v['pal'][ch]; t.putpixel((x, y), tuple(int(h[j:j + 2], 16) for j in (1, 3, 5)) + (255,))
    t = t.resize((t.width * 3, t.height * 3), 0); im.alpha_composite(t, ((i % 16) * 100 + 4, (i // 16) * 104 + 4))
im.save('/tmp/cc0/out.png')
# two throwables wear the real pictures too: the red button and the junk chest
for item, src in (('button', 'button'), ('junk', 'chest')):
    v = out[src]; w = len(v['rows'][0]); h = len(v['rows']); fn = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'content', 'items', f'{item}.js'); s = open(fn).read()
    i = s.index('  pal: {'); j = s.index('  behave:'); pal = ', '.join(f"{k}: '{c}'" for k, c in v['pal'].items()); rows = ''.join(f"      '{r}',\n" for r in v['rows'])
    s = s[:i] + f"  pal: {{ {pal} }},\n  hand: [\n    {{ ax: {w // 2}, ay: {h - 5}, rows: [\n{rows}    ] }},\n  ],\n" + s[j:]
    open(fn, 'w').write(s.replace('// Drawn by tools/content/make_toys.py (change it there, or paint over the rows here).', '// Real CC0 art, put here by tools/content/import_cc0.py.'))
