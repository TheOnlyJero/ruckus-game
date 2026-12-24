import { pic } from './cc0art.js';
import { hsl, mix } from './seed.js';
import { poly, line, ell, disc, box, dither } from './paint.js';

/**
 * Biomes: what a world is made of. Each has hues (sky, far, land, top, two accents), words for its name, things that stand on the horizon and in front of it, and things that grow on the ground.
 * A thing = (c, x, base, s, k, p) => draws itself standing at (x, base), about s px tall. k = the dice (seed.js kit), p = { a, b, d, hi, ac, ac2 }: body, light side, dark side, highlight, accents.
 */
// ---- facets: flat angular planes, the light always from the top left
const lit = (col, t) => mix(col, '#fff2c4', t), shade = (col, t) => mix(col, '#2a1660', t);
/** four flat tones, lit to dark: of the body colour p, or of any one colour */
const ramp = (p) => [p.b, mix(p.b, p.a, 0.6), mix(p.a, p.d, 0.4), p.d], tint = (col) => [lit(col, 0.45), lit(col, 0.16), col, shade(col, 0.32)];
const facing = (nx, ny) => { const v = (-0.6 * nx - 0.8 * ny) / (Math.hypot(nx, ny) || 1); return v > 0.62 ? 0 : v > 0.05 ? 1 : v > -0.6 ? 2 : 3; };
/** a mass cut like a low-poly model: corners round a core, an outer face for every edge and a calmer inner one */
function gem(c, ring, cx, cy, cols, inner = 0.55) {
  poly(c, ring, cols[2]); const m = ring.map(([x, y]) => [cx + (x - cx) * inner, cy + (y - cy) * inner]);
  for (let i = 0; i < ring.length; i++) { const j = (i + 1) % ring.length, t = facing((ring[i][0] + ring[j][0]) / 2 - cx, (ring[i][1] + ring[j][1]) / 2 - cy); poly(c, [ring[i], ring[j], m[j], m[i]], cols[t]); poly(c, [m[i], m[j], [cx, cy]], cols[t < 2 ? 1 : 2]); }
}
/** flat bottom, angular top */
function dome(c, x, y, w, h, k, cols, n = 6, inner) {
  const ring = [[x - w, y]]; for (let i = 1; i < n; i++) { const a = Math.PI * (1 - i / n), j = k.f(0.88, 1.08); ring.push([x + Math.cos(a) * w * j, y - Math.sin(a) * h * j]); } ring.push([x + w, y]);
  gem(c, ring, x - w * 0.12, y - h * 0.42, cols, inner);
}
/** a many-cornered ball */
function blob(c, x, y, rx, ry, k, cols, n = 8, inner) {
  const ring = [], a0 = k.f(0, 1); for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2, j = k.f(0.85, 1.12); ring.push([x + Math.cos(a) * rx * j, y + Math.sin(a) * ry * j]); }
  gem(c, ring, x - rx * 0.18, y - ry * 0.22, cols, inner);
}
/** a thick bent stick: the side toward the light in one tone, the other in shadow */
function limb(c, pts, w0, w1, light, dark) {
  const n = pts.length - 1, side = pts.map(([x, y], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / n) / 2; let nx = -dy / d * w, ny = dx / d * w; if (nx * -0.6 + ny * -0.8 < 0) { nx = -nx; ny = -ny; } return [x, y, nx, ny]; });
  for (let i = 0; i < n; i++) { const [ax, ay, anx, any] = side[i], [bx, by, bnx, bny] = side[i + 1]; poly(c, [[ax + anx, ay + any], [bx + bnx, by + bny], [bx, by], [ax, ay]], light); poly(c, [[ax, ay], [bx, by], [bx - bnx, by - bny], [ax - anx, ay - any]], dark); }
}
/** a puff of steam: its colour is told to the painter so that it gets no outline */
export const smoke = (p) => mix(p.hi, p.b, 0.4);
const T = {
  hill(c, x, y, s, k, p) { const w = s * k.f(1.4, 2.4), q = ramp(p), cols = [q[0], mix(q[0], p.a, 0.5), p.a, mix(p.a, p.d, 0.6)]; dome(c, x, y, w, s, k, cols, k.i(5, 7), 0.6); },
  peak(c, x, y, s, k, p) {
    const w = s * k.f(0.6, 0.95), tx = x + k.f(-0.2, 0.2) * w, ty = y - s, at = (ax, ay, t) => [tx + (ax - tx) * t, ty + (ay - ty) * t];
    const A = [x - w, y], B = [x + w, y], l = at(A[0], y, k.f(0.42, 0.56)), r = at(B[0], y, k.f(0.4, 0.55)); l[0] -= w * 0.08; r[0] += w * 0.07;
    const m1 = [tx + k.f(-0.02, 0.2) * w, y - s * k.f(0.45, 0.6)], m2 = [tx + k.f(0.05, 0.3) * w, y];
    poly(c, [A, l, [tx, ty], r, B], p.a);
    poly(c, [[tx, ty], m1, l], p.b); poly(c, [l, m1, m2], mix(p.a, p.b, 0.4)); poly(c, [l, m2, A], p.a);
    poly(c, [[tx, ty], r, m1], mix(p.a, p.d, 0.7)); poly(c, [r, B, m1], p.d); poly(c, [m1, B, m2], mix(p.a, p.d, 0.45));
    const cl = at(l[0], l[1], 0.62), cr = at(r[0], r[1], 0.6), cm = at(m1[0], m1[1], 0.62);
    poly(c, [[tx, ty], cm, [(cm[0] + cl[0]) / 2, cm[1] - s * 0.09], [cl[0] + w * 0.04, cm[1] + s * 0.03], cl], p.hi);
    poly(c, [[tx, ty], cr, [(cm[0] + cr[0]) / 2, cr[1] - s * 0.07], cm], mix(p.hi, p.d, 0.4));
  },
  mushroom(c, x, y, s, k, p) {
    const r = s * k.f(0.42, 0.6), st = Math.max(2, s * 0.13), lean = k.f(-0.1, 0.1) * s, cx = x + lean, cy = y - s * 0.6, top = cy - s * 0.02;
    limb(c, [[x, y], [x + lean * 0.4, y - s * 0.34], [cx, top]], st * 2.3, st * 1.4, p.hi, mix(p.hi, p.d, 0.4));
    const cap = tint(p.ac); dome(c, cx, cy, r, s * 0.4, k, cap, 6, 0.6);
    poly(c, [[cx - r, cy], [cx + r, cy], [cx + r * 0.6, cy + s * 0.08], [cx - r * 0.6, cy + s * 0.08]], mix(p.ac, p.d, 0.6));
    for (let i = 0; i < 3; i++) { const px = cx + (i - 1) * r * 0.55 + k.f(-0.1, 0.1) * r, py = cy - s * (i === 1 ? k.f(0.24, 0.3) : k.f(0.09, 0.16)), q = Math.max(2, s * k.f(0.04, 0.065)); poly(c, [[px - q * 1.3, py], [px - q * 0.5, py - q], [px + q * 0.8, py - q * 0.8], [px + q * 1.2, py + q * 0.3], [px, py + q]], i < 2 ? p.hi : mix(p.hi, p.ac, 0.35)); }
  },
  tree(c, x, y, s, k, p) {
    const w = Math.max(3, s * 0.11); limb(c, [[x, y], [x - w * 0.15, y - s * 0.3], [x, y - s * 0.6]], w * 1.4, w * 0.8, mix(p.d, p.hi, 0.22), p.d); limb(c, [[x, y - s * 0.3], [x + s * 0.17, y - s * 0.52]], w * 0.6, w * 0.4, p.d, p.d);
    const q = [p.b, mix(p.b, p.a, 0.65), p.a, mix(p.a, p.d, 0.65)];
    for (const [ox, oy, r] of [[0.19, 0.6, 0.2], [-0.2, 0.64, 0.21], [0.02, 0.79, 0.25]]) blob(c, x + ox * s + k.f(-0.04, 0.04) * s, y - oy * s, r * s * 1.08, r * s * 0.9, k, q, 8, 0.55);
  },
  pine(c, x, y, s, k, p) {
    limb(c, [[x, y], [x, y - s * 0.22]], Math.max(3, s * 0.09), Math.max(3, s * 0.08), mix(p.d, p.hi, 0.2), p.d);
    for (let i = 0; i < 4; i++) { const w = s * (0.34 - 0.21 * i / 4), yy = y - s * (0.14 + 0.2 * i), top = [x, yy - s * 0.32], foot = [x + w * 0.1, yy - s * 0.03];
      poly(c, [top, [x - w, yy], [x - w * 0.55, yy - s * 0.045], [x - w * 0.4, yy + s * 0.02], foot], p.b); poly(c, [top, foot, [x + w * 0.45, yy + s * 0.02], [x + w * 0.6, yy - s * 0.04], [x + w, yy]], mix(p.a, p.d, 0.5)); poly(c, [top, [x - w * 0.12, yy - s * 0.1], foot], p.a); }
  },
  crystal(c, x, y, s, k, p) {
    const q = tint(p.ac);
    for (const i of [0, 2, 1]) { const h = s * (i === 1 ? 1 : k.f(0.45, 0.75)), w = h * 0.17, bx = x + (i - 1) * s * 0.2, tx = bx + (i - 1) * h * 0.3, sh = [tx - w, y - h * 0.78], mh = [tx - w * 0.1, y - h * 0.7], rh = [tx + w, y - h * 0.76], tip = [tx, y - h], f = bx - w * 0.15;
      poly(c, [[bx - w, y], sh, mh, [f, y]], q[1]); poly(c, [[f, y], mh, [tx + w * 0.55, y - h * 0.74], [bx + w * 0.55, y]], q[2]); poly(c, [[bx + w * 0.55, y], [tx + w * 0.55, y - h * 0.74], rh, [bx + w, y]], q[3]); poly(c, [sh, tip, mh], q[0]); poly(c, [mh, tip, rh], q[2]); }
    dome(c, x, y, s * 0.4, s * 0.13, k, ramp(p), 5);
  },
  tower(c, x, y, s, k, p) {
    const w = s * k.f(0.2, 0.34), side = w * 0.5, t = y - s;
    box(c, x - w, t, w * 2 - side, s, p.a); box(c, x - w, t, Math.max(2, w * 0.22), s, p.b); poly(c, [[x + w - side, t], [x + w, t + side * 0.5], [x + w, y], [x + w - side, y]], p.d);
    if (k.ok(0.5)) { box(c, x - w * 0.6, t - s * 0.06, w, s * 0.06, p.a); box(c, x - w * 0.6, t - s * 0.06, w, 2, p.b); box(c, x - 1, t - s * 0.2, 2, s * 0.14, p.d); box(c, x - 2, t - s * 0.22, 4, 4, p.ac); }
    else { poly(c, [[x - w * 1.15, t], [x - side * 0.4, t - s * 0.2], [x - side * 0.4, t]], p.b); poly(c, [[x - side * 0.4, t - s * 0.2], [x + w * 1.15, t + side * 0.5], [x + w - side, t], [x - side * 0.4, t]], p.d); }
    const g = Math.max(4, Math.round(s * 0.075)); for (let yy = t + g; yy < y - g; yy += g * 1.6) for (let xx = x - w + g * 0.8; xx < x + w - side - g * 0.5; xx += g * 1.3) if (k.ok(0.55)) box(c, xx, yy, g * 0.55, g * 0.75, k.ok(0.75) ? p.ac : p.ac2);
  },
  lolly(c, x, y, s, k, p) {
    const r = s * 0.28, cy = y - s * 0.7, a0 = k.f(0, 1), n = 10, at = (i, q) => [x + Math.cos(a0 + i / n * Math.PI * 2) * r * q, cy + Math.sin(a0 + i / n * Math.PI * 2) * r * q];
    limb(c, [[x, y], [x, cy]], Math.max(3, s * 0.06), Math.max(3, s * 0.06), p.hi, mix(p.hi, p.d, 0.4));
    for (let i = 0; i < n; i++) { const col = i % 2 ? p.ac : p.hi, m = a0 + (i + 0.5) / n * Math.PI * 2, t = facing(Math.cos(m), Math.sin(m)); poly(c, [[x, cy], at(i - 0.8, 0.55), at(i, 1), at(i + 1, 1), at(i + 0.2, 0.55)], t < 2 ? lit(col, t ? 0.1 : 0.3) : shade(col, t === 2 ? 0.1 : 0.26)); }
  },
  cane(c, x, y, s, k, p) {
    const w = Math.max(4, s * 0.12), f = k.ok(0.5) ? 1 : -1, r = s * 0.16, pts = []; for (let i = 0; i < 7; i++) pts.push([x, y - s * 0.74 * i / 7]); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; pts.push([x + f * (r - Math.cos(a) * r), y - s * 0.74 - Math.sin(a) * r]); }
    for (let i = 0; i + 1 < pts.length; i++) { const col = i % 4 < 2 ? p.ac : p.hi; limb(c, [pts[i], pts[i + 1]], w, w, lit(col, 0.2), shade(col, 0.22)); }
  },
  gumdrop(c, x, y, s, k, p) {
    const col = k.pick([p.ac, p.ac2, p.b]), rx = s * 0.42; dome(c, x, y, rx, s * 0.78, k, tint(col), 7, 0.6);
    for (let i = 0; i < 4; i++) { const px = x + k.f(-0.6, 0.6) * rx, py = y - k.f(0.12, 0.52) * s, q = Math.max(1.5, s * 0.03); poly(c, [[px - q, py], [px, py - q], [px + q, py], [px, py + q]], lit(col, 0.7)); }
  },
  ribs(c, x, y, s, k, p) {
    for (let i = 0; i < 4; i++) { const bx = x + (i - 1.5) * s * 0.3, h = s * (0.75 + 0.25 * Math.sin(i + 1)), pts = []; for (let j = 0; j <= 5; j++) { const t = j / 5, a = t * 2.1; pts.push([bx + Math.sin(a) * s * 0.2, y - Math.sin(t * 1.57) * h]); } limb(c, pts, Math.max(3, s * 0.11), 1.5, p.hi, mix(p.hi, p.d, 0.45)); }
  },
  skull(c, x, y, s, k, p) {
    const r = s * 0.42, P = (q) => q.map(([a, b]) => [x + a * r, y - b * r]), bone = [p.hi, mix(p.hi, p.b, 0.5), mix(p.hi, p.a, 0.7), mix(p.hi, p.d, 0.6)];
    gem(c, P([[-0.62, 0.55], [-1.08, 1.05], [-0.98, 1.72], [-0.45, 2.15], [0.35, 2.18], [0.95, 1.78], [1.1, 1.08], [0.62, 0.55]]), x - r * 0.2, y - r * 1.55, bone, 0.62);
    poly(c, P([[-0.6, 0.62], [0.6, 0.62], [0.48, 0], [-0.44, 0]]), bone[1]); poly(c, P([[0.2, 0.62], [0.6, 0.62], [0.48, 0], [0.16, 0]]), bone[2]);
    for (const f of [-1, 1]) poly(c, P([[f * 0.16, 1.18], [f * 0.32, 1.44], [f * 0.66, 1.38], [f * 0.72, 1.02], [f * 0.42, 0.82]]), p.d);
    poly(c, P([[0, 0.9], [-0.15, 0.62], [0.15, 0.62]]), p.d); for (let i = -1; i <= 1; i++) box(c, x + i * r * 0.3 - 1, y - r * 0.34, Math.max(1, r * 0.08), r * 0.34, p.d);
  },
  gear(c, x, y, s, k, p) {
    const r = s * 0.42, cy = y - r * 0.8, n = 9, a0 = k.f(0, 1), ring = [], P = (a, q) => [x + Math.cos(a) * r * q, cy + Math.sin(a) * r * q];
    for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2, u = Math.PI * 2 / n; ring.push(P(a, 0.95), P(a + u * 0.14, 1.24), P(a + u * 0.44, 1.24), P(a + u * 0.58, 0.95)); }
    poly(c, ring, p.a);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = (i + 1) / 10 * Math.PI * 2, m = (a + b) / 2, t = facing(Math.cos(m), Math.sin(m)); poly(c, [P(a, 0.92), P(b, 0.92), P(b, 0.6), P(a, 0.6)], ramp(p)[t]); poly(c, [P(a, 0.6), P(b, 0.6), P(b, 0.46), P(a, 0.46)], ramp(p)[3 - t]); poly(c, [P(a, 0.46), P(b, 0.46), [x, cy]], t < 2 ? mix(p.a, p.b, 0.5) : p.a); poly(c, [P(a, 0.2), P(b, 0.2), [x, cy]], p.d); }
  },
  pipe(c, x, y, s, k, p) {
    const w = s * 0.13, tube = (x0, y0, ww, hh, q) => { box(c, x0, y0, ww, hh, q[1]); box(c, x0, y0, ww * 0.34, hh, q[0]); box(c, x0 + ww * 0.68, y0, ww * 0.32, hh, q[2]); };
    tube(x - w, y - s, w * 2, s, [p.b, p.a, p.d]); tube(x - w * 1.4, y - s, w * 2.8, Math.max(3, w * 0.9), tint(p.ac).slice(1)); tube(x - w * 1.25, y - s * 0.5, w * 2.5, Math.max(2, w * 0.5), [p.b, p.a, p.d]);
    for (let i = 0; i < 3; i++) { const r = s * (0.06 + i * 0.035), px = x + (i + 1) * s * 0.08, py = y - s * (1.09 + i * 0.14), P = [[-1.2, 0.1], [-0.7, -0.8], [0.3, -1], [1.1, -0.35], [0.9, 0.6], [-0.3, 0.85]].map(([a, b]) => [px + a * r, py + b * r]); poly(c, P, smoke(p)); }
  },
  coral(c, x, y, s, k, p) {
    const col = k.pick([p.ac, p.ac2]), light = lit(col, 0.28), dark = shade(col, 0.18), go = (px, py, a, l, w, n) => { const ex = px + Math.sin(a) * l, ey = py - Math.cos(a) * l; limb(c, [[px, py], [ex, ey]], w, w * 0.8, light, dark); if (n <= 0) { poly(c, [[ex - w * 0.8, ey], [ex - w * 0.2, ey - w], [ex + w * 0.7, ey - w * 0.5], [ex + w * 0.5, ey + w * 0.5]], lit(col, 0.45)); return; } go(ex, ey, a - k.f(0.35, 0.7), l * 0.74, w * 0.75, n - 1); go(ex, ey, a + k.f(0.35, 0.7), l * 0.74, w * 0.75, n - 1); }; go(x, y, 0, s * 0.36, Math.max(3, s * 0.12), 2);
  },
  kelp(c, x, y, s, k, p) {
    const ph = k.f(0, 6), pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([x + Math.sin(ph + t * 6) * s * 0.07, y - s * t]); }
    limb(c, pts, Math.max(3, s * 0.06), 1.5, p.a, p.d);
    for (let i = 1; i < 8; i++) { const [px, py] = pts[i], f = i % 2 ? 1 : -1, tip = [px + f * s * 0.15, py - s * 0.06]; poly(c, [[px, py], [px + f * s * 0.07, py - s * 0.06], tip], p.b); poly(c, [[px, py], tip, [px + f * s * 0.08, py + s * 0.005]], mix(p.a, p.d, 0.4)); }
  },
  palm(c, x, y, s, k, p) {
    const lean = k.f(-0.25, 0.25) * s, pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([x + lean * t * t, y - s * 0.76 * t]); }
    for (let i = 0; i < 6; i++) limb(c, [pts[i], pts[i + 1]], s * (0.11 - i * 0.008), s * (0.075 - i * 0.006), mix(p.d, p.hi, 0.3), p.d);
    const [tx, ty] = pts[6];
    for (const [dx, dy, i] of [[-0.3, -0.19, 0], [0.28, -0.2, 1], [-0.42, 0.02, 2], [0.42, 0.03, 3], [-0.24, 0.17, 4], [0.25, 0.16, 5], [0.02, -0.24, 6]]) {
      const ex = tx + dx * s, ey = ty + dy * s, mx = tx + dx * s * 0.55, my = ty + dy * s * 0.55 - s * 0.1;
      poly(c, [[tx, ty], [mx, my], [ex, ey], [mx, my + s * 0.05]], i % 3 ? p.b : mix(p.b, p.a, 0.5)); poly(c, [[tx, ty], [mx, my + s * 0.05], [ex, ey], [mx + dx * s * 0.1, my + s * 0.14], [mx, my + s * 0.09], [mx - dx * s * 0.2, my + s * 0.13]], i % 3 ? p.a : mix(p.a, p.d, 0.5));
    }
    for (const q of [-1, 1]) blob(c, tx + q * s * 0.04, ty + s * 0.05, s * 0.045, s * 0.045, k, tint(p.ac), 6);
  },
  blocks(c, x, y, s, k, p) {
    let yy = y; for (let i = 0; i < 3; i++) { const w = s * (0.34 - i * 0.045), ox = x + k.f(-0.05, 0.05) * s, col = [p.ac, p.ac2, p.b][(i + k.i(0, 2)) % 3], l = ox - w * 0.6, d = w * 0.24, t = yy - w;
      box(c, l, t, w, w, col); poly(c, [[l, t], [l + d, t - d], [l + w + d, t - d], [l + w, t]], lit(col, 0.4)); poly(c, [[l + w, t], [l + w + d, t - d], [l + w + d, yy - d], [l + w, yy]], shade(col, 0.3));
      const mark = [[[0.5, 0.18], [0.8, 0.75], [0.2, 0.75]], [[0.25, 0.28], [0.75, 0.28], [0.75, 0.75], [0.25, 0.75]], [[0.5, 0.18], [0.82, 0.5], [0.5, 0.84], [0.18, 0.5]]][k.i(0, 2)]; poly(c, mark.map(([u, v]) => [l + u * w, t + v * w]), lit(col, 0.55)); yy -= w; }
  },
  crayon(c, x, y, s, k, p) {
    const w = s * 0.13, col = k.pick([p.ac, p.ac2, p.b]), q = tint(col), t = y - s * 0.75, planes = (y0, h, cols) => { box(c, x - w, y0, w * 2, h, cols[1]); box(c, x - w, y0, w * 0.6, h, cols[0]); box(c, x + w * 0.4, y0, w * 0.6, h, cols[2]); };
    planes(t, s * 0.75, [q[1], q[2], q[3]]); planes(y - s * 0.62, s * 0.46, [lit(col, 0.6), lit(col, 0.45), lit(col, 0.2)]);
    poly(c, [[x - w * 0.8, t], [x - w * 0.2, y - s], [x, y - s], [x - w * 0.15, t]], q[1]); poly(c, [[x - w * 0.15, t], [x, y - s], [x + w * 0.2, y - s], [x + w * 0.8, t]], q[3]);
  },
  spike(c, x, y, s, k, p) { for (let i = 0; i < 4; i++) { const h = s * k.f(0.4, 1), w = h * 0.15, bx = x + (i - 1.5) * s * 0.17, tx = bx + k.f(-1, 1) * w, sx = bx - w * 0.6, sy = y - h * 0.45; poly(c, [[bx - w, y], [sx, sy], [tx, y - h], [bx + w * 0.1, y]], p.b); poly(c, [[bx + w * 0.1, y], [tx, y - h], [bx + w * 0.7, sy], [bx + w, y]], p.d); poly(c, [[sx, sy], [tx, y - h], [bx - w * 0.15, y - h * 0.4]], p.hi); } },
  scribble(c, x, y, s, k, p) {      // a child drew it: a house, a star, a sun or a stick person, in one crayon line
    const w = Math.max(1, s * 0.03), j = () => k.f(-0.03, 0.03) * s, L = (...q) => { for (let i = 0; i + 1 < q.length; i++) line(c, x + q[i][0] * s + j(), y - q[i][1] * s + j(), x + q[i + 1][0] * s + j(), y - q[i + 1][1] * s + j(), w, col); }, col = k.pick([p.ac, p.ac2, p.d]), n = k.i(0, 3);
    if (n === 0) { L([-0.3, 0], [-0.3, 0.5], [0, 0.85], [0.3, 0.5], [0.3, 0], [-0.3, 0]); L([-0.3, 0.5], [0.3, 0.5]); L([-0.07, 0], [-0.07, 0.25], [0.08, 0.25], [0.08, 0]); }
    else if (n === 1) { const q = []; for (let i = 0; i <= 5; i++) { const a = i * 2.513; q.push([Math.sin(a) * 0.38, 0.45 + Math.cos(a) * 0.38]); } L(...q); }
    else if (n === 2) { for (let i = 0; i < 12; i++) { const a = i * 0.5236; L([Math.cos(a) * 0.17, 0.6 + Math.sin(a) * 0.17], [Math.cos(a + 0.52) * 0.17, 0.6 + Math.sin(a + 0.52) * 0.17]); if (i % 2) L([Math.cos(a) * 0.24, 0.6 + Math.sin(a) * 0.24], [Math.cos(a) * 0.38, 0.6 + Math.sin(a) * 0.38]); } }
    else { L([0, 0.62], [0, 0.3], [-0.14, 0]); L([0, 0.3], [0.14, 0]); L([-0.2, 0.55], [0, 0.46], [0.22, 0.6]); for (let i = 0; i < 8; i++) L([Math.cos(i * 0.785) * 0.11, 0.74 + Math.sin(i * 0.785) * 0.11], [Math.cos((i + 1) * 0.785) * 0.11, 0.74 + Math.sin((i + 1) * 0.785) * 0.11]); }
  },
};
// ---- small things that grow on the ground: (c, x, y, k, p)
const S = {
  tuft(c, x, y, k, p) { for (let i = -2; i <= 2; i++) line(c, x + i, y, x + i * 1.8, y - k.i(2, 5), 1, i % 2 ? p.a : p.b); },
  flower(c, x, y, k, p) { const h = k.i(4, 8), col = k.pick([p.ac, p.ac2]); line(c, x, y, x, y - h, 1, p.d); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) box(c, x + a * 1 - 0.5, y - h + b - 1, 2, 2, col); box(c, x, y - h - 0.5, 1, 1, '#fff6c8'); },
  pebble(c, x, y, k) { const t = pic(k.pick(['p_rock0', 'p_rock1'])); c.drawImage(t, Math.round(x - t.width / 2), Math.round(y - t.height + 1)); },
  shroom(c, x, y, k) { const t = pic(k.pick(['p_shroom0', 'p_shroom1'])); c.drawImage(t, Math.round(x - t.width / 2), Math.round(y - t.height + 1)); },
  shard(c, x, y, k, p) { const h = k.i(5, 10); poly(c, [[x - 2, y], [x + 1, y - h], [x + 3, y]], p.ac); poly(c, [[x - 2, y], [x + 1, y - h], [x, y]], mix(p.ac, '#ffffff', 0.5)); },
  bone(c, x, y, k, p) { const f = k.ok(0.5) ? 1 : -1; line(c, x - 4 * f, y - 1, x + 3 * f, y - 4, 2, p.hi); for (const [a, b] of [[-6, -2], [-5, 0], [3, -6], [4, -4]]) box(c, x + a * f - (f < 0 ? 2 : 0), y + b, 3, 2, p.hi); },
  candy(c, x, y, k) { const t = pic(k.pick(['p_candy0', 'p_candy1', 'p_candy2'])); c.drawImage(t, Math.round(x - t.width / 2), Math.round(y - t.height + 1)); },
  lamp(c, x, y, k, p) { box(c, x, y - 12, 1, 12, p.d); box(c, x - 2, y - 15, 5, 4, p.ac); box(c, x - 1, y - 14, 2, 2, '#ffffff'); },
  bolt(c, x, y, k, p) { box(c, x - 2, y - 4, 5, 4, p.b); box(c, x - 1, y - 6, 3, 2, p.d); },
  weed(c, x, y, k, p) { const h = k.i(7, 14); for (let i = 0; i < h; i++) box(c, x + Math.sin(i * 0.7) * 1.4, y - i, 2, 1, i % 4 ? p.a : p.b); },
  snow(c, x, y, k, p) { const r = k.i(5, 9); poly(c, [[x - r, y], [x - r * 0.4, y - 3], [x + r * 0.2, y - 4], [x + r, y]], p.hi); poly(c, [[x + r * 0.2, y - 4], [x + r, y], [x, y]], mix(p.hi, p.a, 0.35)); },
  tack(c, x, y, k, p) { box(c, x, y - 4, 1, 4, p.d); ell(c, x, y - 4, 3, 2, p.ac); },
};

/** hues: [sky, far hills, land, top layer, accent 1, accent 2]. top: how the ground's skin hangs down: 'drip', 'grass', 'snow', 'plate', 'paper' */
export const BIOMES = [
  { id: 'mushroom', nouns: ['MUSHROOM ALPS', 'FUNGUS FLATS', 'SPORE VALLEY'], hues: [262, 250, 28, 140, 350, 48], sat: 0.5, back: [T.hill, T.mushroom], mid: [T.mushroom, T.mushroom, T.tree], small: [S.shroom, S.tuft, S.flower], top: 'grass', weather: ['spores', 'rain'], critter: 'snail', bouncy: 0.5 },
  { id: 'candy', nouns: ['SUGAR COAST', 'CAVITY ISLES', 'FUDGE DELTA'], hues: [330, 312, 22, 344, 356, 178], sat: 0.62, back: [T.gumdrop, T.hill], mid: [T.lolly, T.cane, T.gumdrop], small: [S.candy, S.candy, S.tack], top: 'drip', weather: ['sprinkles', 'clear'], critter: 'bee', bouncy: 0.4 },
  { id: 'crystal', nouns: ['CRYSTAL CELLAR', 'GEM GUTTER', 'SHINY ABYSS'], hues: [228, 238, 246, 205, 178, 312], sat: 0.55, night: true, back: [T.peak, T.crystal], mid: [T.crystal, T.crystal, T.spike], small: [S.shard, S.pebble, S.shard], top: 'plate', weather: ['glitter', 'clear'], critter: 'grasshopper', bouncy: 0 },
  { id: 'neon', nouns: ['NEON DISTRICT', 'ARCADE CITY', 'RENT STREET'], hues: [268, 256, 248, 232, 322, 182], sat: 0.6, night: true, back: [T.tower, T.tower], mid: [T.tower, T.pipe], small: [S.lamp, S.bolt, S.lamp], top: 'plate', weather: ['rain', 'clear'], critter: 'mouse', bouncy: 0 },
  { id: 'bones', nouns: ['BONE BEACH', 'SKULL SUBURBS', 'RIBCAGE RANCH'], hues: [22, 12, 30, 40, 8, 52], sat: 0.5, back: [T.peak, T.hill], mid: [T.ribs, T.skull, T.ribs], small: [S.bone, S.pebble, S.tuft], top: 'snow', weather: ['sand', 'clear'], critter: 'rex', bouncy: 0 },
  { id: 'reef', nouns: ['CORAL COURT', 'SOGGY REEF', 'BUBBLE TRENCH'], hues: [198, 206, 218, 46, 8, 322], sat: 0.6, back: [T.hill, T.kelp], mid: [T.coral, T.kelp, T.coral], small: [S.weed, S.pebble, S.weed], top: 'snow', weather: ['bubbles'], critter: 'crab', bouncy: 0.2, float: true },
  { id: 'frost', nouns: ['FREEZER AISLE', 'POLAR PARKING', 'BRRR PEAKS'], hues: [206, 214, 216, 200, 192, 344], sat: 0.42, back: [T.peak, T.peak], mid: [T.pine, T.spike, T.pine], small: [S.snow, S.shard, S.snow], top: 'snow', weather: ['snow'], critter: 'bat', bouncy: 0, ice: true },
  { id: 'clock', nouns: ['CLOCKWORK YARD', 'RUSTY ORBIT', 'OVERTIME FACTORY'], hues: [32, 24, 20, 38, 44, 168], sat: 0.46, back: [T.pipe, T.gear], mid: [T.gear, T.pipe, T.gear], small: [S.bolt, S.lamp, S.pebble], top: 'plate', weather: ['smoke', 'clear'], critter: 'mouse', bouncy: 0.1 },
  { id: 'jungle', nouns: ['MANGO JUNGLE', 'SNAKE GARDEN', 'BANANA BASIN'], hues: [168, 158, 26, 104, 32, 340], sat: 0.55, back: [T.hill, T.palm], mid: [T.palm, T.tree, T.palm], small: [S.tuft, S.flower, S.tuft], top: 'grass', weather: ['rain', 'leaves'], critter: 'turtle', bouncy: 0.15 },
  { id: 'toybox', nouns: ['TOYBOX ARENA', 'PLAYROOM PLAINS', 'ATTIC KINGDOM'], hues: [44, 36, 26, 206, 4, 212], sat: 0.6, back: [T.blocks, T.hill], mid: [T.blocks, T.crayon, T.gumdrop], small: [S.tack, S.candy, S.bolt], top: 'plate', weather: ['confetti', 'clear'], critter: 'ladybug', bouncy: 0.35 },
  { id: 'notebook', nouns: ['NOTEBOOK PAGE', 'MATH HOMEWORK', 'MARGIN LANDS'], hues: [46, 210, 40, 214, 220, 352], sat: 0.5, paper: true, back: [T.scribble], mid: [T.scribble, T.scribble, T.crayon], small: [S.tack, S.tuft], top: 'paper', weather: ['paper'], critter: 'grasshopper', bouncy: 0 },
];
export const TIMES = { dawn: { l: 0.04, s: 0, h: -14, sun: 0.78, glow: '#ffd0a0' }, day: { l: 0.1, s: 0, h: 0, sun: 0.22, glow: '#fff6d8' }, dusk: { l: -0.06, s: 0.08, h: 22, sun: 0.7, glow: '#ff9a70' }, night: { l: -0.24, s: 0.04, h: 10, sun: 0.26, glow: '#dfe8ff' } };

/** the colours of one world, worked out from its biome, its dice and the time of day */
export function palette(b, k, time) {
  const t = TIMES[time], tw = k.f(-16, 16), H = b.hues.map((h) => h + tw), s = b.sat + t.s, col = (h, sa, l) => hsl(h, sa, l);
  if (b.paper) return { sky0: '#f7f2e0', sky1: '#efe6cc', far: { a: '#d9d2ba', b: '#e2dcc6', d: '#a9b8d8', hi: '#fffdf4', ac: '#8fb0ea', ac2: '#eaa0a8' }, mid: { a: '#c8c0a4', b: '#d8d0b4', d: '#34406a', hi: '#fffdf4', ac: '#2f62d8', ac2: '#e0404e' }, land: { a: '#e9dfbf', b: '#f5edd2', d: '#cbbd95', dd: '#a8986c', hi: '#fffbea', ac: '#2f62d8', ac2: '#e0404e' }, top: { a: '#fffdf4', b: '#ffffff', d: '#b9c8ea' }, ink: '#2a3050', glow: '#ffffff' };
  const set = (h, sa, l) => ({ a: col(h, sa, l), b: col(h - 10, sa, l + 0.08), d: col(h + 14, sa, l - 0.1), hi: col(h - 24, sa * 0.8, Math.min(0.93, l + 0.32)), ac: col(H[4], 0.66, 0.6 + t.l * 0.5), ac2: col(H[5], 0.62, 0.62 + t.l * 0.5) });
  const far = set(H[1] + t.h * 0.5, s * 0.55, 0.56 + t.l), mid = set(H[1] + 12, s * 0.75, 0.4 + t.l * 0.8), land = { ...set(H[2], s * 0.72, 0.38 + t.l * 0.27), dd: col(H[2] + 22, s * 0.6, 0.2 + t.l * 0.14) };
  const sky0 = col(H[0] + t.h, s * 0.85, 0.5 + t.l * 1.05), sky1 = col(H[0] - 34 + t.h * 1.4, s * 0.95, 0.76 + t.l * 0.95);
  for (const q of ['a', 'b', 'd', 'hi', 'ac', 'ac2']) far[q] = mix(far[q], sky1, 0.5);
  return { sky0, sky1, far, mid, land, top: { a: col(H[3], s, 0.52 + t.l * 0.5), b: col(H[3] - 12, s, 0.66 + t.l * 0.45), d: col(H[3] + 16, s, 0.36 + t.l * 0.4) }, ink: mix(col(H[2] + 30, 0.4, 0.1), '#422a2a', 0.65), glow: t.glow };
}
export { dither };
