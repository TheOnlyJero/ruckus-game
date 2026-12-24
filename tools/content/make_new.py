"""Draws the KNIGHT HELMET, the SLEEPY CAT, the FISHING ROD and the PAINTBRUSH with the shading kit of the SKYFORGE art and writes them as content files.
    python3 tools/content/make_new.py            (then: node tools/check_content.mjs)"""
import os, sys, math
H = os.path.dirname(os.path.abspath(__file__)); R0 = os.path.join(H, '..', '..'); sys.path.insert(0, os.path.join(H, '..', 'skyforge', 'art'))
from kit import *
from scipy.ndimage import binary_dilation, binary_opening
LET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
def crop(a, ax, ay):
    k = a.a[..., 3] > 0; ys = np.where(k.any(1))[0]; xs = np.where(k.any(0))[0]; return a.a[ys[0]:ys[-1]+1, xs[0]:xs[-1]+1], ax-int(xs[0]), ay-int(ys[0])
def pack(views):
    pal = {}; out = {}
    for n, (a, ax, ay) in views.items():
        m, x, y = crop(a, ax, ay); rows = []
        for r in m:
            s = ''
            for q in r:
                if not q[3]: s += '.'; continue
                h = '#%02x%02x%02x' % tuple(int(v) for v in q[:3]); pal.setdefault(h, LET[len(pal)]); s += pal[h]
            rows.append(s)
        out[n] = (x, y, rows)
    return {v: k for k, v in pal.items()}, out
def js_view(v, ind): x, y, rows = v; return '{ ax: %d, ay: %d, rows: [\n%s' % (x, y, ''.join(f"{ind}  '{r}',\n" for r in rows)) + ind + '] }'
def js_pal(p): return '{ ' + ', '.join(f"{k}: '{v}'" for k, v in p.items()) + ' }'
# ------------------------------------------------------------------ drawn by hand, one letter per pixel, like the other hats: 3 or 4 flat tones, a soft dark outline, no speckles
CK = '2e1420'; COL = {'k': CK, 'l': 'ffd48a', 'o': 'f8a848', 's': 'd87a34', 't': 'c4602c', 'c': 'fff4e0', 'p': 'ff8f94', 'e': CK, 'g': 'b8f070', 'm': 'b8283c', 'w': 'ffffff'}
KN = {'k': '1c1e38', 'l': 'eef2f8', 'm': 'b6c0d6', 'd': '7e8aac', 'q': '525c80', 'y': 'f4bc3c', 'R': 'ff7466', 'r': 'dc3444', 'D': '9c2040'}
RD = {'k': '2a1624', 'l': 'f0c078', 'o': 'c8844c', 's': '8e5236', 'r': 'e04850', 'w': 'f4f6fa', 'm': 'b6c0d6', 'd': '7e8aac', 'y': 'f4bc3c'}
BR = {**RD, 'c': 'fff0d8', 'C': 'd8c0b0', 'P': 'ffa0cc', 'p': 'f8589c', 'q': 'c4307c'}
class Pic:
    def __init__(s, w, h): s.w, s.h = w, h; s.a = np.zeros((h, w, 4), np.uint8)
    def rows(s, x, y, pal, *rows):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch != '.': s.a[y+j, x+i] = c(pal[ch])
        return s
    def img(s): return Image.fromarray(s.a, 'RGBA')
# ------------------------------------------------------------------ knight helmet. The face hole is empty: the fighter's own colour looks out of it
PLUME = ('......kkkkkk', '....kkRRRrrkk', '...kRRrrrrrrrk', '..kRrrrkkkkrrk', '.kRrrkk.kkllkkk')
def helm(down):
    a = Pic(23, 18); a.rows(0, 0, KN, *PLUME)
    if down: a.rows(0, 5, KN, '.krrk..kllmmmmdk', 'kDrk..kllmmmmmddk', 'kDk...klmmmmmmmdk', 'kk...kllmmmmmmddk', '.....klmmykkkkkkkk', '.....klmyyklllllmmk', '.....klmyykkkkkkkkkk', '.....klmmyklmmmmmmddk', '.....kmmmmklmmkmkmddk', '.....kmmmmkmmmmmmddk', '.....kmmddkmmkmkddk', '.....kddddkkdddddk', '......kkkkk.kkkkk')
    else: a.rows(0, 5, KN, '.krrk..kllmmkkkkkkk', 'kDrk..kllmmklllllmmk', 'kDk...klmmmkmkmkmkmdk', 'kk...kllmmykmmmmmdddk', '.....klmmyykkkkkkkkk', '.....klmmyyk....', '.....klmmmmk....', '.....kmmmmmk....', '.....kmmmmdk....', '.....kmmmddkkkkkk', '.....kmmdddmmmddk', '.....kddddddddddk', '......kkkkkkkkkk')
    return a, 11, 12
def helm_front(down):
    a = Pic(17, 18); a.rows(6, 0, KN, '.kkk', 'kRrrk', 'kRrrk', 'kRrDk')
    if down: a.rows(0, 4, KN, '.....kkkrkkk', '...kklllymmmkk', '..kllllmymmmmdk', '.kllmmmmymmmmmdk', '.klmmmmmymmmmmdk', 'kkkkkkkkykkkkkkkk', 'kllllllmymmmmmddk', 'kmkkkkkmmmkkkkkdk', '.klmmmmmymmmmmdk', '.kmmkmkmymkmkmdk', '.kmmmmmmymmmmddk', '..kmmkmmymmkmdk', '..kkddmmymmddkk', '....kkkkkkkkk')
    else: a.rows(0, 4, KN, '.....kkkrkkk', '...kkkkkkkkkkk', '..kllllmymmmmdk', '.kllmkmkmkmkmmdk', '.klmmmmmymmmmmdk', '.kkkkkkkkkkkkkkk', '.klk.........kdk', '.kmk.........kdk', '.kmk.........kdk', '.kmk.........kdk', '.kmkk.......kkdk', '..kmmkkkkkkkddk', '..kdddddddddddk', '...kkkkkkkkkkk')
    return a, 8, 12
# ------------------------------------------------------------------ the cat: a big round head, a small body
EARS = ('..k.........k..', '.klk.......kok.', '.klpkkkkkkkpok.', '.kllotototoosk.')
def cat(awake):
    if not awake:                                              # curled up, the tail tucked under the chin
        a = Pic(26, 14)
        a.rows(0, 3, COL, '.....kkkkkk', '...kkltlltlkk', '..kllltlltlloo', '.klloototootooo', '.kloooooooooooo', 'klooooooooooosss', 'kloosssssssssss', 'kskkkkkkkkkkk', 'klltooltoolccck', '.kotsootsoocck', '..kkkkkkkkkkk')
        a.rows(11, 1, COL, *EARS, 'kllloototoooosk', 'klloooooooooosk', 'klleoeoooeoeosk', 'klooeocpcoeoosk', 'koppocccccoppsk', '.ksoocccccossk.', '..kkssssssskk..', '....kkkkkkk....')
        return a, 12, 17
    a = Pic(28, 17)                                            # up on its toes: the back arched, the tail like a bottle brush
    a.rows(0, 0, COL, '..kk', '.klok', 'kllook....k..k', 'klootk..kklkklk', '.ktook.kllltlltk', 'klootkkllltlltook', '.kook.klltlootoook', '.ktookllootootoooo', '..kookloooooooooo', '...kkooooosssooo', '....koooskkkkso', '....koosk...kook', '....koosk...kook', '....kossk...kosk..kosk', '....kccck...kcck..kcck', '....kkkkk...kkkk..kkkk')
    a.rows(12, 1, COL, *EARS, 'kleeototoooeesk', 'klloeeoooeeoosk', 'klogegooogegosk', 'klogegcpcgegosk', 'kooocwmmmwcoosk', '.ksoocmmmcossk.', '..kksscccsskk..', '....kkkkkkk....')
    return a, 14, 20
# ------------------------------------------------------------------ the items: lying along +x, the grip at the hand
def rod():
    a = Pic(48, 12); y = 3
    a.rows(0, y-1, RD, 'kkkkkkkkkkkkkkkkkkkkkkkkkkkkk', 'klllkllllkymrrooooolloooooorrkkkkkkkkkkkkkkkk'[:29], 'ksssksssskydssssssssssssssssk', 'kkkkkkkkkkkkkkkkkkkkkkkkkkkkk')
    a.rows(28, y-1, RD, 'kkkkkkkkkkkkkkkkkk', 'rooooooollooooooomk', 'kkkkkkkkkkkkkkkkkk')
    a.rows(11, y+2, RD, 'kkkkkkk', 'klmmmdk', 'kmmymdkkk', 'kmmmddkrk', '.kdddkkkk', '..kkk')
    for x in (24, 36): a.rows(x, y+(2 if x < 28 else 1), RD, 'kmk', '.k.')
    return a, 6, y+1
def brush():
    a = Pic(42, 17)
    a.rows(0, 5, BR, '.kkkkkkkkkkkkkkkkkkk', 'klllllllllllllllllll', 'kokooooooooooooooooo', 'kooooooooooooooooooo', 'ksssssssssssssssssss', '.kkkkkkkkkkkkkkkkkkk')
    a.rows(18, 2, BR, 'kkkkkkk', 'kwymmyk', 'kwymmyk', 'kmymmyk', 'kmymmyk', 'kmymmyk', 'kmymmyk', 'kdyddyk', 'kdyddyk', 'kdyddyk', 'kkkkkkk')
    a.rows(24, 0, BR, '.....kkkkkkk', '..kkkPPPPPPPkk', 'kkccPPPPPPpppPk', 'kcccPPPppppppppk', 'kccPPppppppppppk', 'kccCPpppppppppk', 'kcccppppppppppk', 'kccccpppppppppk', 'kccCpppppppppqk', 'kcccpppppppppqk', 'kccpppppppppqqk', 'kCCpppppppqqqk', 'kkCCqqqqqqqqqk', '..kkkqkkkqqkk', '....kqk.kqk', '....kpk..k', '.....k')
    return a, 8, 7
def write(kind, id_, txt):
    p = os.path.join(R0, 'src', 'content', kind, id_ + '.js'); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w').write('// Drawn by tools/content/make_new.py (change it there, or paint over the rows here).\n' + txt); print(p)
def hat(id_, name, rar, views, states):
    allv = {**{'v_' + n: v for n, v in views.items()}, **{f's_{s}_{n}': v for s, d in states.items() for n, v in d.items()}}; pal, o = pack(allv)
    t = f"export default {{\n  id: '{id_}',\n  name: '{name}',\n  rarity: '{rar}',\n  pal: {js_pal(pal)},\n  views: {{\n" + ''.join(f"    {n}: {js_view(o['v_'+n], '    ')},\n" for n in views) + "  },\n  // other looks: guard = while the shield is up, hurt = for a moment after a hit (Fighter.hatMood)\n  states: {\n"
    for s, d in states.items(): t += f"    {s}: {{\n" + ''.join(f"      {n}: {js_view(o[f's_{s}_{n}'], '      ')},\n" for n in d) + "    },\n"
    write('hats', id_, t + '  },\n};\n')
def item(id_, name, behave, v, extra):
    pal, o = pack({'h': v}); write('items', id_, f"export default {{\n  id: '{id_}',\n  name: '{name}',\n  kind: 'SPECIAL',\n  behave: '{behave}',\n  pal: {js_pal(pal)},\n  hand: [\n    {js_view(o['h'], '    ')},\n  ],\n{extra}}};\n")
V = {'knight': helm(False), 'knight_guard': helm(True), 'knight_f': helm_front(False), 'knight_f_guard': helm_front(True), 'cat': cat(False), 'cat_hurt': cat(True), 'rod': rod(), 'brush': brush()}
if __name__ == '__main__':
    if len(sys.argv) > 1:                                     # a picture of everything, 8x
        W = Image.new('RGB', (1300, 640), (130, 110, 170)); x = y = 10
        for n, (a, ax, ay) in V.items():
            q = a.img().copy(); d = ImageDraw.Draw(q)
            if not n.startswith(('rod', 'brush')): base = Image.new('RGBA', q.size); ImageDraw.Draw(base).ellipse([ax-5, ay-5, ax+4, ay+4], fill=(12, 12, 12, 255)); base.alpha_composite(q); q = base
            q = q.resize((q.width*8, q.height*8), 0)
            if x + q.width > 1290: x = 10; y += 270
            W.paste(q, (x, y), q); x += q.width + 10
        W.save(sys.argv[1]); sys.exit()
    hat('knight', 'KNIGHT HELMET', 'EPIC', {'side': V['knight'], 'front': V['knight_f']}, {'guard': {'side': V['knight_guard'], 'front': V['knight_f_guard']}})
    hat('sleepycat', 'SLEEPY CAT', 'LEGENDARY', {'side': V['cat']}, {'hurt': {'side': V['cat_hurt']}})
    item('fishingrod', 'FISHING ROD', 'rod', V['rod'], "  rot: true,                     // held along the forearm (Rig.stampItem)\n  baseRot: 0,\n  backScale: 0.72,\n\n  tip: 40,                       // the end of the rod, in pixels from the grip: the line starts there (FishHook.js)\n")
    item('paintbrush', 'PAINTBRUSH', 'brush', V['brush'], "  rot: true,\n  baseRot: 0,\n  backScale: 0.8,\n  hudScale: 0.7,\n")
