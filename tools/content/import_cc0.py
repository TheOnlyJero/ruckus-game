"""Brings real, free art into the look of the game's own enemies and items (house.py: black outline, our palette, hard light) and writes src/wild/cc0art.js, src/wild/petart.js and the pictures of 7 items.
Sources (get them first, they are not in this repo), all in one folder:
    git clone --depth 1 https://github.com/sparklinlabs/superpowers-asset-packs    Superpowers asset packs by Pixel-boy / Sparklin Labs, CC0
    git clone --depth 1 https://github.com/iwenzhou/kenney                         Kenney Asset Pack 1 (kenney.nl), CC0
    git clone --depth 1 https://github.com/microsoft/fluentui-emoji                Fluent emoji, Microsoft, MIT
    python3 tools/content/import_cc0.py <that folder>"""
import sys, os, re, json, glob, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from house import *
SRC = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); INK = (26, 10, 36)
SP = os.path.join(SRC, 'superpowers-asset-packs'); KN = os.path.join(SRC, 'kenney', 'Art (5190 files)', 'Platformer assets (1330 assets)'); TMP = tempfile.mkdtemp()
subprocess.run(['node', os.path.join(HERE, 'make_big.js'), os.path.join(SRC, 'fluentui-emoji'), TMP], check=True)
LET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
def rows(im):
    im = solid(im); p = im.load(); pal = {}; o = []
    for y in range(im.height):
        r = ''
        for x in range(im.width):
            c = p[x, y]
            if not c[3]: r += '.'; continue
            h = '#%02x%02x%02x' % c[:3]; r += pal.setdefault(h, LET[len(pal)] if h not in pal else '')
        o.append(r)
    return {'pal': {v: k for k, v in pal.items()}, 'rows': o}
big = lambda n: Image.open(f'{TMP}/{n}.png').convert('RGBA'); sp = lambda f: solid(Image.open(os.path.join(SP, f)))
def thing(im, size, dl=0, col=INK): q = solid(peel(im, 20, 5)); return ink(house(shrink(q, min(1, size / max(q.size))), dl), col)
art = {}
# ---- what a junk weapon can be made of
HEADS = {'KNIGHT HELMET':'r1','BAGUETTE':'r14','STALE BREAD':'r15','LANTERN':'r17','BIG FOOT':'r18','GOBLET':'r26','SPELL BOOK':'r40','WIZARD HAT':'r44','MOON BLADE':'r49','RICE BOWL':'r56','SEASHELL':'r58','GOLD HELMET':'r4','HAUNTED CAPE':'r81','VIKING HELMET':'r72','BURGER':'burger','DICE':'dice','HORSESHOE':'horseshoe','GOLD BAR':'gold-lingo','COWBOY HAT':'hat','POCKET WATCH':'pocket-watch','POISON':'poison','MONEY BAG':'purse','ROSE':'rose','WAGON WHEEL':'wheel','SHERIFF BADGE':'sheriff-badge ','OLD KEY':'key-silver','DINO SKULL':'p57','BONE':'p21','CRAB CLAW':'p55','TURTLE SHELL':'p18','ROAST CHICKEN':'p8','LOG':'p4','CLUB':'p1','SLINGSHOT':'p17'}
for n, f in HEADS.items():
    k = f[0] if f[1:].isdigit() else 'w'; q = thing(sp({'r': f'rpg-battle-system/item/{f[1:]}.png', 'p': f'prehistoric-platformer/items/{f[1:]}.png', 'w': f'western-fps-2d/item/{f}.png'}[k]), 22, 0 if k == 'r' else -3)
    art[n] = rows(ink(shade(solid(peel(q, 8, 1))), INK) if n in ('CRAB CLAW', 'CLUB') else q)
# ---- snacks, critters, the button, the anvil, small things on the ground
for f in ('beaf', 'calamari', 'fish', 'honey', 'noodle', 'octopus', 'onigiri', 'shrimp', 'sushi', 'sushi-2', 'yakitori', 'fortune-cookie'): art['food_' + f.replace('-', '')] = rows(thing(sp(f'ninja-adventure/items/food/{f}.png'), 16, -3))
for f in sorted(glob.glob(f'{TMP}/crit_*.png')): art[os.path.basename(f)[5:-4]] = rows(Image.open(f))
for i in (0, 1):
    q = house(solid(Image.open(os.path.join(SP, 'ninja-adventure', 'monsters', '15.png')).convert('RGBA').crop((48, i * 16, 64, i * 16 + 16)))); art[f'ladybug{i}'] = rows(q)
def frames(n, fr):
    j = json.load(open(os.path.join(ROOT, 'assets', 'enemies', n + '.json'))); im = Image.open(os.path.join(ROOT, 'assets', 'enemies', n + '.png')).convert('RGBA'); a = j['animations']; w, h = j['frameWidth'], j['frameHeight']
    return [solid(im.crop(((a[k].get('col', 0) + i) * w, a[k]['row'] * h, (a[k].get('col', 0) + i + 1) * w, (a[k]['row'] + 1) * h))) for k, i in fr]
def baby(n, size, keep=False):
    a = json.load(open(os.path.join(ROOT, 'assets', 'enemies', n + '.json')))['animations']; N = lambda k: a[k]['frames'] if isinstance(a[k]['frames'], int) else len(a[k]['frames']); idle = 'idle' if 'idle' in a else list(a)[0]; walk = next((k for k in a if k in ('walk', 'run', 'move', 'fly', 'hop')), idle)
    fs = frames(n, [(idle, 0), (walk, N(walk) // 4 or min(1, N(walk) - 1)), (walk, N(walk) * 3 // 4), (idle, min(2, N(idle) - 1))]); k = size / max(fs[0].size)
    return [solid(shrink(f, k, 1.9)) if keep else solid(ink(shrink(peel(f), k))) for f in fs]
b = baby('hornet', 14); art['bee0'], art['bee1'] = rows(b[1]), rows(b[2])
art['button'], art['button_down'] = rows(big('item_button')), rows(big('item_button_down'))
kn = lambda *p: solid(Image.open(os.path.join(KN, *p) + '.png'))
def flat(im, size, dl=0): q = shrink(im, size / max(im.size)); return ink(shade(house(q, dl, keep=4)), BLACK)
art['weight'] = rows(flat(kn('Base pack (360 assets)', 'Items', 'weight'), 22, -30))
M, C, S, I = ('Mushroom pack (50 assets)', 'PNG'), ('Candy pack (95 assets)', 'PNG'), ('Ice pack (100 assets)', 'PNG'), ('Base pack (360 assets)', 'Items')
for n, p, s, dl in (('p_shroom0', M + ('tinyShroom_red',), 9, -8), ('p_shroom1', M + ('tallShroom_tan',), 11, -12), ('p_candy0', C + ('candyBlue',), 9, -8), ('p_candy1', C + ('candyRed',), 9, -8), ('p_candy2', C + ('candyGreen',), 9, -8), ('p_rock0', S + ('rock',), 12, -28), ('p_rock1', S + ('rockAlt',), 10, -28), ('p_cactus', I + ('cactus',), 14, -8), ('p_plant', I + ('plant',), 10, -8)): art[n] = rows(flat(kn(*p), s, dl))
# ---- pets: babies of our own enemies, and new creatures
pets = {}
for n, s in (('goblin', 20), ('slime', 19), ('ghost', 20), ('eye', 19), ('bomber', 20), ('hornet', 22), ('golem', 25), ('zombie', 22), ('plane', 18), ('spider_s', 27)): pets[n] = baby(n, s, n == 'spider_s')
for n, s in (('chest', 21), ('octopus', 21)):
    im = solid(peel(sp(f'rpg-battle-system/monster/{n}.png'), 16, 6)); pets[n] = [ink(house(shrink(im.resize((round(im.width * (2 - q)), round(im.height * q)), 0), s / im.width))) for q in (1, .88, 1.06, .94)]
for n in ('dragon', 'snake'):
    im = house(sp(f'medieval-fantasy/monsters/{n}.png')).transpose(Image.FLIP_LEFT_RIGHT); p = im.load()
    for q in edge(im):
        if lum(p[q][:3]) < 30: p[q] = BLACK + (255,)
    hop = im.resize((im.width, im.height - 1), 0); pets[n] = [im, hop, im, hop]
for f in sorted(glob.glob(f'{TMP}/pet_*_0.png')): n = os.path.basename(f)[4:-6]; pets[n] = [big(f'pet_{n}_{i}') if os.path.exists(f'{TMP}/pet_{n}_{i}.png') else big(f'pet_{n}_0') for i in range(4)]
def coat(fs):
    """the ramp most of him is painted in: that is the part that can get another colour"""
    n = {}; cs = [(k, c[:3]) for f in fs[:1] for k, c in f.getcolors(1 << 16) if c[3] and lum(c[:3]) > 6]
    for k, c in cs:
        q = near(c)
        for r, v in RAMPS.items():
            if q in v: n[r] = n.get(r, 0) + k
    r = max(n, key=n.get); return {'#%02x%02x%02x' % c: round(RAMPS[r].index(near(c)) / (len(RAMPS[r]) - 1), 2) for _, c in cs if near(c) in RAMPS[r]}
FLY = {'ghost', 'eye', 'hornet', 'plane'}
with open(os.path.join(ROOT, 'src', 'wild', 'petart.js'), 'w') as f:
    f.write("// Made by tools/content/import_cc0.py. Do not edit by hand. Frames: 0 standing, 1 and 2 walking, 3 blinking. coat = the colours that may change, and how light each one is\nexport const PETS = {\n")
    for n, fs in sorted(pets.items()): f.write('  %s: %s,\n' % (n, json.dumps({'coat': coat(fs), **({'fly': 1} if n in FLY else {}), 'f': [rows(q) for q in fs]}, separators=(',', ':'))))
    f.write('};\n/** dark to light, the ramps of house.py a pet can be dyed in */\nexport const COATS = %s;\n' % json.dumps({k: ['#%02x%02x%02x' % c for c in RAMPS[k]] for k in ('stone', 'red', 'olive', 'blue', 'teal', 'clay', 'gold', 'violet', 'pink')}))
OUT = os.path.join(ROOT, 'src', 'wild', 'cc0art.js'); tail = open(OUT).read(); tail = tail[tail.index('const made = {};'):]
with open(OUT, 'w') as f:
    f.write("// Made by tools/content/import_cc0.py out of free art: Superpowers asset packs (Pixel-boy / Sparklin Labs, CC0), Kenney (kenney.nl, CC0) and Fluent emoji (Microsoft, MIT), brought into our own look. Do not edit by hand.\nexport const ART = {\n")
    for n, v in art.items(): f.write('  %s: %s,\n' % (json.dumps(n), json.dumps(v, separators=(',', ':'))))
    f.write('};\n' + tail)
# ---- 7 items: the rows in their own files (where the hand holds them stays in proportion)
grip = json.load(open(f'{TMP}/noodle.json'))['grip']; items = {n: big('item_' + n) for n in ('button', 'junk', 'holejar', 'vending', 'chalk', 'noodle')}; items['chicken'] = ink(house(solid(peel(Image.open(os.path.join(HERE, 'reference', 'chicken.png')).convert('RGBA'), 8, 1)), keep=11), INK)
for n, im in items.items():
    v = rows(im); w, h = len(v['rows'][0]), len(v['rows']); ax, ay = {'noodle': (5, grip), 'chicken': (9, 12), 'chalk': (7, h // 2), 'button': (w // 2, h - 5), 'junk': (w // 2, 5)}.get(n, (w // 2, h // 2)); fn = os.path.join(ROOT, 'src', 'content', 'items', n + '.js'); s = open(fn).read(); i = s.index('  pal: {'); j = s.index('  behave:')
    s = s[:i] + '  pal: { ' + ', '.join(f"{k}: '{c}'" for k, c in v['pal'].items()) + f" }},\n  hand: [\n    {{ ax: {ax}, ay: {ay}, rows: [\n" + ''.join(f"      '{r}',\n" for r in v['rows']) + '    ] },\n  ],\n' + s[j:]
    if n == 'noodle': s = re.sub(r'tip: \d+', f'tip: {w - 9}', s)
    s = re.sub(r'^// (Drawn by|Real CC0).*$', '// Picture made by tools/content/import_cc0.py.', s, flags=re.M); open(fn, 'w').write(s)
print(len(art), 'pictures,', len(pets), 'pets,', (os.path.getsize(OUT) + os.path.getsize(os.path.join(ROOT, 'src', 'wild', 'petart.js'))) // 1024, 'KB')
