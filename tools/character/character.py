"""RUCKUS stickman - source of truth. Run: python3 character.py
Edit PARAMS, run, and every view + the parts sheet regenerate with identical style.
Units are pixels on a 64x64 frame. Frame: feet at y=60, centre x=32.
"""
import json
from PIL import Image, ImageDraw, ImageFont
import numpy as np

PARAMS = dict(
    frame=64, centre=32, feet_y=60,
    head_d=10,  head_cy=18.0,           # head diameter, centre height
    neck_w=3.2,  neck_len=3.5,
    shoulder_y=25.0, hip_y=40.0,        # torso runs shoulder_y -> hip_y
    torso_w=5.4,                        # torso thickness (side AND front)
    shoulder_half=4.6, shoulder_w=3.4,  # front view: half span of shoulders
    arm_w=3.4, arm_far_w=3.0, arm_len=14.6,        # arm_len = shoulder -> fist centre
    leg_w=4.0, leg_far_w=3.6, leg_len=20.0,        # leg_len = hip -> foot tip
    leg_half_gap=2.2, foot_half_gap=5.0,           # front-view leg spread
    near=(12, 12, 12), far=(78, 78, 78),           # colours: near limbs / far limbs
)
P = PARAMS
K = 8  # supersample, then BOX-downscale and threshold 0.5 (gives the round pixel look)

def _layer(fn, n):
    im = Image.new('L', (n * K, n * K), 0); fn(ImageDraw.Draw(im))
    return np.array(im.resize((n, n), Image.BOX)) / 255 > 0.5

def _thick(d, p, q, w):
    d.line([(p[0]*K, p[1]*K), (q[0]*K, q[1]*K)], fill=255, width=int(w*K))
    for c in (p, q):
        d.ellipse([(c[0]-w/2)*K, (c[1]-w/2)*K, (c[0]+w/2)*K, (c[1]+w/2)*K], fill=255)

def _head(d, x):
    r = P['head_d'] / 2
    d.ellipse([(x-r)*K, (P['head_cy']-r)*K, (x+r)*K, (P['head_cy']+r)*K], fill=255)
    top = P['head_cy'] + r - 2
    _thick(d, (x, top), (x, P['shoulder_y'] - 0.5), P['neck_w'])

def render_view(view):
    n, C = P['frame'], P['centre']; out = np.zeros((n, n, 4), np.uint8)
    sy, hy = P['shoulder_y'], P['hip_y']
    if view in ('front', 'back'):
        def f(d):
            _head(d, C); _thick(d, (C, sy), (C, hy), P['torso_w'])
            _thick(d, (C - P['shoulder_half'], sy), (C + P['shoulder_half'], sy), P['shoulder_w'])
            for s in (-1, 1):
                _thick(d, (C + s*P['shoulder_half'], sy), (C + s*(P['shoulder_half'] + P['arm_len']), sy), P['arm_w'])
                _thick(d, (C + s*P['leg_half_gap'], hy), (C + s*P['foot_half_gap'], P['feet_y']), P['leg_w'] - 0.1)
        out[_layer(f, n)] = (*P['near'], 255)
    elif view == 'side':
        far = lambda d: _thick(d, (C + 2.0, hy), (C + 3.6, P['feet_y']), P['leg_far_w'])
        def near(d):
            _head(d, C + 1.2); _thick(d, (C + 1.0, sy), (C + 0.8, hy), P['torso_w'])
            _thick(d, (C - 0.8, hy), (C - 1.6, P['feet_y']), P['leg_w'])
        out[_layer(far, n)] = (*P['far'], 255); out[_layer(near, n)] = (*P['near'], 255)
    return out

def _capsule(w, length, colour, horizontal=False):
    """Standalone limb part. Pivot = centre of the end cap that attaches to the body."""
    W = int(np.ceil(w)) + 2; H = int(np.ceil(length + w)) + 2
    m = _layer(lambda d: _thick(d, (W/2, 1 + w/2), (W/2, 1 + w/2 + length), w), max(W, H))[:H, :W]
    a = np.zeros((H, W, 4), np.uint8); a[m] = (*colour, 255)
    return a, (W/2, 1 + w/2)

def build_parts():
    N, F = P['near'], P['far']; half = P['arm_len'] / 2; lhalf = P['leg_len'] / 2
    r = P['head_d'] / 2
    head = np.zeros((P['head_d'] + 2,) * 2 + (4,), np.uint8)
    hm = _layer(lambda d: d.ellipse([K, K, (P['head_d'] + 1) * K, (P['head_d'] + 1) * K], fill=255), P['head_d'] + 2)
    head[hm] = (*N, 255)
    specs = {  # name: (array, pivot)
        'head': (head, (r + 1, r + 1)),
        'neck': _capsule(P['neck_w'], P['neck_len'], N),
        'torso': _capsule(P['torso_w'], P['hip_y'] - P['shoulder_y'], N),
        'shoulder_bar_front': None,
        'upper_arm_near': _capsule(P['arm_w'], half, N),
        'forearm_near': _capsule(P['arm_w'], half, N),
        'upper_arm_far': _capsule(P['arm_far_w'], half, F),
        'forearm_far': _capsule(P['arm_far_w'], half, F),
        'thigh_near': _capsule(P['leg_w'], lhalf, N),
        'shin_near': _capsule(P['leg_w'], lhalf, N),
        'thigh_far': _capsule(P['leg_far_w'], lhalf, F),
        'shin_far': _capsule(P['leg_far_w'], lhalf, F),
    }
    bar, bp = _capsule(P['shoulder_w'], 2 * P['shoulder_half'], N)
    specs['shoulder_bar_front'] = (bar, bp)
    return specs

def save_all(outdir='.'):
    for v in ('front', 'side', 'back'):
        Image.fromarray(render_view(v)).save(f'{outdir}/views/tpose_{v}.png')
    parts = build_parts(); meta = {}
    for name, (a, piv) in parts.items():
        Image.fromarray(a).save(f'{outdir}/parts/{name}.png')
        meta[name] = dict(w=a.shape[1], h=a.shape[0], pivot=[piv[0], piv[1]])
    json.dump(dict(params={k: v for k, v in P.items()}, parts=meta), open(f'{outdir}/parts/parts.json', 'w'), indent=1)
    # --- parts sheet (labelled, 6x zoom, checker so black/gray both read) ---
    S = 6; cells = list(parts.items()); cols = 4; pad = 14
    cw = max(max(a.shape[1] for a, _ in parts.values()) * S + pad, 150)
    ch = max(a.shape[0] for a, _ in parts.values()) * S + 38
    rows = (len(cells) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * cw, rows * ch), (235, 235, 235)); dr = ImageDraw.Draw(sheet)
    for i, (name, (a, piv)) in enumerate(cells):
        x0, y0 = (i % cols) * cw + pad // 2, (i // cols) * ch + 22
        im = Image.fromarray(a).resize((a.shape[1] * S, a.shape[0] * S), Image.NEAREST)
        sheet.paste(im, (x0, y0), im)
        px, py = x0 + piv[0] * S, y0 + piv[1] * S
        dr.ellipse([px - 4, py - 4, px + 4, py + 4], outline=(230, 40, 40), width=2)  # red = pivot
        dr.text((x0 - 4, y0 - 18), f'{name}', fill=(0, 0, 0))
        dr.text((x0 - 4, y0 + im.height + 3), f'{a.shape[1]}x{a.shape[0]}px', fill=(90, 90, 90))
    sheet.save(f'{outdir}/parts_sheet.png')

if __name__ == '__main__':
    import os; os.makedirs('views', exist_ok=True); os.makedirs('parts', exist_ok=True); save_all('.')
