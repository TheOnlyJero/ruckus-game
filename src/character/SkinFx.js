/**
 * Fighters that are more than a stickman: their look is painted over the finished skeleton picture, before the item and the hat go on (Rig.render, shape.fx = a key of FX).
 * Every fx gets a brush in the same units as the rig (design units, 60 = the floor), so it works at every size: in the match, in the lobby and on the win screen.
 */
let scratch = null;
const mixc = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const W = [255, 255, 255];

class Brush {
  constructor(r, c) { this.r = r; this.c = c; }
  pt(p) { const m = this.r.map(p); return [m[0] / this.r.K, m[1] / this.r.K]; }
  get u() { return this.r.S; }
  disc(p, rx, ry, col) { const [x, y] = this.pt(p), c = this.c; rx *= this.u; ry *= this.u; c.fillStyle = css(col); for (let j = Math.floor(-ry); j <= Math.ceil(ry); j++) { const q = 1 - ((j + 0.5) / ry) ** 2; if (q <= 0) continue; const h = rx * Math.sqrt(q), a = Math.round(x - h), b = Math.round(x + h); if (b > a) c.fillRect(a, Math.round(y + j), b - a, 1); } }
  box(p, w, h, col) { const [x, y] = this.pt(p), u = this.u, a = Math.round(x), b = Math.round(y); this.c.fillStyle = css(col); this.c.fillRect(a, b, Math.max(1, Math.round(x + w * u) - a), Math.max(1, Math.round(y + h * u) - b)); }
  poly(pts, col) { this.fill(pts.map((p) => this.pt(p)), col); }
  fill(q, col) {
    const c = this.c; c.fillStyle = css(col); let y0 = 1e9, y1 = -1e9; for (const p of q) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) { const xs = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if ((a[1] <= y + 0.5) !== (b[1] <= y + 0.5)) xs.push(a[0] + (y + 0.5 - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); } xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) c.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])), 1); }
  }
  line(a, b, w, col) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * this.u) || 1; for (let i = 0; i <= n; i++) this.disc([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], w / 2, w / 2, col); }
}
/** the line from the hip to the shoulder, and a frame that leans with it: at(along 0..1, across) */
const torso = (J) => { let ux = J.shoulder[0] - J.hip[0], uy = J.shoulder[1] - J.hip[1]; const len = Math.hypot(ux, uy) || 1; ux /= len; uy /= len; return { len, at: (t, n) => [J.hip[0] + ux * len * t - uy * n, J.hip[1] + uy * len * t + ux * n] }; };
// THE RULE (docs/CHARACTER_GUIDE.md and the owner): a fighter is a STICKMAN. Solid round limbs, two tones of his colour, NO eyes, NO face, no outline. Each of these only adds one clear thing to him.
const STEEL = [214, 222, 236], GOLD = [255, 204, 60];
const FX = {
  /** CRAYON: a thick wax body with a paper sleeve, and a pointed tip for a head */
  crayon(b, J, C, r) {
    const t = torso(J), n = C.near, f = mixc(C.near, W, 0.3), g = mixc(C.near, W, 0.14), hd = J.head, s = J.shoulder, ux = hd[0] - s[0], uy = hd[1] - s[1], q = Math.hypot(ux, uy) || 1, vx = ux / q, vy = uy / q, P = (a, w) => [s[0] + vx * a - vy * w, s[1] + vy * a + vx * w], T = 9.4 + 5 * (r.wax ?? 1), bl = 1.1 + 1.7 * (1 - (r.wax ?? 1));      // (his tip wears down as he draws: wax.js)
    b.poly([t.at(-0.1, -4), t.at(1, -4.3), P(4, -4.3), P(4, 4.3), t.at(1, 4.3), t.at(-0.1, 4)], n); b.poly([P(3.6, -4.3), P(6, -3.6), P(T - 0.8, -bl), P(T, 0), P(T - 0.8, bl), P(6, 3.6), P(3.6, 4.3)], n);
    b.poly([t.at(0.12, -4.2), t.at(0.84, -4.3), t.at(0.84, 4.3), t.at(0.12, 4.2)], f); for (const a of [0.24, 0.72]) b.line(t.at(a, -3.7), t.at(a, 3.7), 1, n); b.poly([P(T - 2.4, -bl - 0.6), P(T, 0), P(T - 2.4, bl + 0.6)], g); const a = J.arms[0]; b.line(a.root, a.elbow, 3.4, n); b.line(a.elbow, a.hand, 3.4, n);
  },
  /** GLITCH: the plain stickman, torn sideways, with a red and a blue edge */
  glitch(b, J, C, r) {
    const F = r.F, c = b.c, im = c.getImageData(0, 0, F, F), d = im.data, src = new Uint8ClampedArray(d), t = r.fxT, on = Math.sin(t * 2.3) > 0.55 || Math.sin(t * 7.1) > 0.8 ? 1 : 0.25, u = Math.max(1, Math.round(r.S)), h = 4 * u; d.fill(0);
    for (let y = 0; y < F; y++) { const row = Math.floor(y / h), k = Math.sin(row * 12.9 + Math.floor(t * 14) * 78.2) * 43758.5, q = k - Math.floor(k), dx = q > 0.66 ? Math.round((q - 0.83) * 34 * on) * u : 0; for (let x = 0; x < F; x++) { const i = (y * F + x) * 4, at = (o) => { const xx = x - dx - o; return xx >= 0 && xx < F ? (y * F + xx) * 4 : -1; }, m = at(0), a = at(-u), z = at(u); if (m >= 0 && src[m + 3]) { d[i] = src[m]; d[i + 1] = src[m + 1]; d[i + 2] = src[m + 2]; d[i + 3] = 255; } else if (a >= 0 && src[a + 3]) { d[i] = 255; d[i + 1] = 40; d[i + 2] = 90; d[i + 3] = 255; } else if (z >= 0 && src[z + 3]) { d[i] = 40; d[i + 1] = 220; d[i + 2] = 255; d[i + 3] = 255; } } }
    c.putImageData(im, 0, 0);
  },
  /** MAGNET: a horseshoe magnet where his head was */
  magnet(b, J, C) {
    const h = [J.head[0], J.head[1] - 1], n = C.near; b.c.save(); b.c.globalCompositeOperation = 'destination-out'; b.disc([h[0], h[1] - 1.6], 5.6, 4.6, W); b.c.restore();
    b.disc([h[0], h[1] + 0.6], 7, 6.2, n); b.box([h[0] - 7, h[1] - 8], 4.6, 9, n); b.box([h[0] + 2.4, h[1] - 8], 4.6, 9, n); b.c.save(); b.c.globalCompositeOperation = 'destination-out'; b.box([h[0] - 2.4, h[1] - 9], 4.8, 7.6, W); b.disc([h[0], h[1] - 1.2], 2.4, 2.6, W); b.c.restore(); b.box([h[0] - 7, h[1] - 8], 4.6, 3.6, STEEL); b.box([h[0] + 2.4, h[1] - 8], 4.6, 3.6, STEEL);
  },
  /** FRIDGE: he wears one */
  fridge(b, J, C) {
    const t = torso(J), n = C.near, f = mixc(C.near, W, 0.34), g = mixc(C.near, W, 0.5), P = t.at, a = J.arms[0]; b.poly([P(-0.24, -7), P(-0.17, -7.8), P(0.99, -7.8), P(1.06, -7), P(1.06, 7), P(0.99, 7.8), P(-0.17, 7.8), P(-0.24, 7)], f); b.poly([P(-0.24, -7), P(-0.17, -7.8), P(0.99, -7.8), P(1.06, -7), P(1.04, -5.6), P(-0.22, -5.6)], g);
    b.line(P(0.64, -7.2), P(0.64, 7.2), 1.1, n); b.line(P(0.74, 4.6), P(0.92, 4.6), 1.5, STEEL); b.line(P(0.26, 4.6), P(0.54, 4.6), 1.5, STEEL); b.line(a.root, a.elbow, 3.6, n); b.line(a.elbow, a.hand, 3.6, n); b.disc(a.hand, 2.4, 2.4, n);
  },
  /** TINY KING: a tiny stickman with a crown on the back of a big frog. Both are plain shapes in his colour */
  frogking(b, J, C, r) {
    const c = b.c, F = r.F; c.clearRect(0, 0, F, F); const n = C.near, f = C.far, hip = J.hip, low = Math.max(J.legs[0].foot[1], J.legs[1].foot[1]), air = low < 57, x = hip[0], y = Math.min(low - 9, hip[1] + 8), q = air ? -1.6 : 0.7 * Math.sin((r.fxT || 0) * 3.4);
    for (const [i, col] of [[1, f], [0, n]]) { const g = J.legs[i].foot, k = [x + (i ? -8 : -10), y + 1]; b.line([x - 4, y + 3], k, 6.4, col); b.line(k, [Math.max(x - 14, Math.min(x + 5, g[0] - 3)), g[1] - 1.6], 3.8, col); b.line([g[0] - 5, g[1] - 1], [g[0] + 4, g[1] - 1], 2.6, col); }
    { const a = J.arms[1]; b.line([x + 7, y + 3], [x + 7 + (a.hand[0] - a.root[0]) * 0.7, Math.min(low - 1.4, y + 4 + (a.hand[1] - a.root[1]) * 0.5)], 3.4, f); } b.disc([x + 1, y + q * 0.5], 12.6, 8.4 - q, n); b.disc([x + 9, y - 3.4], 6.4, 5, n); b.disc([x + 6.4, y - 8 - q], 2.9, 2.9, n); b.disc([x + 11.6, y - 7.6 - q], 2.9, 2.9, n); b.line([x + 6, y - 0.2], [x + 14.4, y - 1.4], 0.9, f);
    { const a = J.arms[0]; b.line([x + 6, y + 3], [x + 6 + (a.hand[0] - a.root[0]) * 0.75, y + 3 + (a.hand[1] - a.root[1]) * 0.5], 3.6, n); }
    const kx = x - 4, ky = y - 8.4 - q, lean = 0.4 * (J.shoulder[0] - J.hip[0]); b.line([kx, ky + 1], [kx + 4.4, ky + 4], 2.4, f); b.line([kx, ky + 2], [kx + lean, ky - 6.4], 3, n); b.line([kx + lean, ky - 5.4], [kx + 4 + lean, ky - 2.2], 2, n); b.disc([kx + lean, ky - 9.6], 3.7, 3.7, n);
    const hx = kx + lean, hy = ky - 12.2; b.poly([[hx - 3.6, hy], [hx - 4.2, hy - 5], [hx - 1.7, hy - 2.6], [hx, hy - 6], [hx + 1.7, hy - 2.6], [hx + 4.2, hy - 5], [hx + 3.6, hy]], GOLD); r.fxHead = [hx, ky - 9.6];
  },
};

export function paintSkin(r, J) {
  const fn = FX[r.shape.fx]; if (!fn) return; const F = r.F; r.fxT = performance.now() / 1000; r.fxHead = null;
  if (!scratch || scratch.width !== F) { scratch = document.createElement('canvas'); scratch.width = scratch.height = F; }
  const c = scratch.getContext('2d', { willReadFrequently: true }); c.putImageData(r.out, 0, 0); fn(new Brush(r, c), J, r.colors, r); r.out.data.set(c.getImageData(0, 0, F, F).data);
}
