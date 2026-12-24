/**
 * The pickable IMPACT FRAMES (CUSTOM > IMPACT). Each style draws one whole picture on a 2D canvas, in game pixels, and is redrawn a few times
 * while it shows (the "boil" of a flip-book). The match (GameScene.impactFrame) and the lobby's preview box both call drawImpact().
 *   ink = ink + one colour comic   slash = slash poster   manga = manga shadow   void = thin lines on black   sketch = scribbled pencil
 * ('classic' is not here: it is the speed-line frame in GameScene.)
 */
const BLUE = '#00b4ff', BLACK = '#08060a', WHITE = '#ffffff';

/** how long a frame of each kind shows, ms */
export const IMPACT_MS = { heavy: 240, crit: 240, mega: 340, ko: 400, final: 800 };

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

/** a filled polygon with hard pixel edges */
function poly(c, pts, col) {
  let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  c.fillStyle = col;
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(c.canvas.height - 1, Math.ceil(y1)); y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= y + 0.5) !== (b[1] <= y + 0.5)) xs.push(a[0] + (y + 0.5 - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) c.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])), 1);
  }
}
function line(c, x0, y0, x1, y1, w, col) {
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1, s = Math.max(1, Math.round(w)); c.fillStyle = col;
  for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n - s / 2), Math.round(y0 + (y1 - y0) * i / n - s / 2), s, s);
}
/** a hand-drawn line: it wanders a little from start to end */
function wobble(c, pts, w, col, amp, rnd) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 9)); let px = ax, py = ay;
    for (let j = 1; j <= n; j++) { const x = ax + (bx - ax) * j / n + (j < n ? (rnd() - 0.5) * amp : 0), y = ay + (by - ay) * j / n + (j < n ? (rnd() - 0.5) * amp : 0); line(c, px, py, x, y, w, col); px = x; py = y; }
  }
}
function disc(c, x, y, r, col) { c.fillStyle = col; for (let j = -Math.round(r); j <= r; j++) { const h = Math.round(Math.sqrt(Math.max(0, r * r - j * j))); c.fillRect(Math.round(x) - h, Math.round(y) + j, h * 2, 1); } }
function arc(c, x, y, r, a0, a1, w, col, amp, rnd) { const pts = []; for (let i = 0; i <= 6; i++) { const a = a0 + (a1 - a0) * i / 6; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } wobble(c, pts, w, col, amp, rnd); }

const cache = new WeakMap();
/** the drawn part of a fighter's picture */
function boundsOf(img) {
  const t = document.createElement('canvas'); t.width = img.width; t.height = img.height; const g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, t.width, t.height).data; let x0 = t.width, y0 = t.height, x1 = 0, y1 = 0;
  for (let y = 0; y < t.height; y++) for (let x = 0; x < t.width; x++) if (d[(y * t.width + x) * 4 + 3] > 127) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  return x1 > x0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : { x: 0, y: 0, w: t.width, h: t.height };
}
function silhouette(img, col) {
  let m = cache.get(img); if (!m) cache.set(img, m = {});
  if (!m[col]) { const t = m[col] = document.createElement('canvas'); t.width = img.width; t.height = img.height; const g = t.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, t.width, t.height); }
  return m[col];
}
/** a fighter as a flat shape at (cx, cy) = the middle of his picture, with a border and a drop behind if asked */
function figure(c, a, cx, cy, s, fill, edge, ew = 0, drop = null, dd = 0) {
  if (!a) return;
  const w = a.img.width * s, h = a.img.height * s;
  const put = (col, dx, dy) => { c.save(); c.translate(Math.round(cx + dx), Math.round(cy + dy)); if (a.flip) c.scale(-1, 1); c.drawImage(silhouette(a.img, col), -w / 2, -h / 2, w, h); c.restore(); };
  const ring = (col, r, dx, dy) => { for (let i = 0; i < 8; i++) put(col, dx + Math.round(Math.cos(i * Math.PI / 4) * r), dy + Math.round(Math.sin(i * Math.PI / 4) * r)); };
  if (drop) ring(drop, ew, dd, dd);
  if (edge) ring(edge, ew, 0, 0);
  put(fill, 0, 0);
}
/** a close-up of a fighter: his drawn part `tall` pixels high, centred on (cx, cy). Returns where his head is */
function closeUp(c, a, cx, cy, tall, fill, edge, ew, drop, dd) {
  if (!a) return null;
  const b = boundsOf(a.img), s = tall / b.h, mx = (b.x + b.w / 2 - a.img.width / 2) * s * (a.flip ? -1 : 1), my = (b.y + b.h / 2 - a.img.height / 2) * s;
  figure(c, a, cx - mx, cy - my, s, fill, edge, ew, drop, dd);
  return { x: cx, y: cy - tall / 2 + tall * 0.13, s };
}
/** big comic lettering, tilted, with a border and a coloured drop */
function shout(c, o, str, x, y, size, col, tilt) {
  const k = Math.max(1, Math.round(size * Math.min(o.u, o.W / 540))), top = o.text(str, col, k), edge = o.text(str, [8, 6, 10], k), drop = o.text(str, [0, 180, 255], k), e = Math.max(1, Math.round(3 * o.u));
  c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(tilt);
  const put = (img, dx, dy) => c.drawImage(img, Math.round(dx - img.width / 2), Math.round(dy - img.height / 2));
  put(drop, e * 2.5, e * 2.5); for (let i = 0; i < 8; i++) put(edge, Math.cos(i * Math.PI / 4) * e, Math.sin(i * Math.PI / 4) * e); put(top, 0, 0);
  c.restore();
}

const STYLES = {
  ink(c, o, rnd) {
    const { W, H, u, dir } = o, ch = Math.max(5, Math.round(16 * u)), t = H * 0.13, b = H * 0.85, lean = H * 0.05 * dir, j = () => (rnd() - 0.5) * 3 * u;
    c.fillStyle = BLACK; c.fillRect(0, 0, W, H);
    poly(c, [[0, t + lean], [W, t - lean], [W, b - lean], [0, b + lean]], o.paper);
    c.save(); c.globalCompositeOperation = 'source-atop';
    c.fillStyle = o.dim ? '#7ba2b4' : '#c4ecff';
    for (let y = 0; y < H; y += ch) for (let x = ((y / ch) % 2) * ch; x < W; x += ch * 2) if (y > t - Math.abs(lean) && y + ch < b + Math.abs(lean)) c.fillRect(x, y, ch, ch);
    c.restore();
    poly(c, [[0, 0], [W, 0], [W, t - lean], [0, t + lean]], BLACK); poly(c, [[0, b + lean], [W, b - lean], [W, H], [0, H]], BLACK);
    const L = dir > 0 ? 0.3 : 0.7;
    closeUp(c, o.att, W * L + j(), H * 0.6 + j(), H * 0.92, WHITE, BLACK, Math.max(2, 5 * u), BLUE, 11 * u);
    closeUp(c, o.vic, W * (1 - L) + j() + dir * o.k * 24 * u, H * 0.56 + j(), H * 0.42, BLACK, WHITE, Math.max(1, 3 * u), BLUE, 7 * u);
    shout(c, o, o.label, W * (1 - L) + j(), H * 0.21 + j(), 9, [255, 255, 255], -0.14 * dir);
    shout(c, o, '!!', W * (1 - L + dir * 0.17) + j(), H * 0.5 + j(), 6, [0, 180, 255], 0.18 * dir);
  },
  slash(c, o, rnd) {
    const { W, H, u, x, y, dir } = o, j = () => (rnd() - 0.5) * 3 * u, P = o.dim ? ['#1c0a18', '#8e2c46', '#94402a', '#521638'] : ['#2a0f22', '#e8486a', '#ff6a3d', '#7a1f4a'];
    c.fillStyle = P[0]; c.fillRect(0, 0, W, H);
    const band = (x0, w, col) => poly(c, [[x0, 0], [x0 + w, 0], [x0 + w - H * 0.55 * dir, H], [x0 - H * 0.55 * dir, H]], col);
    band(W * 0.02, W * 0.3, P[1]); band(W * 0.34, W * 0.06, P[2]); band(W * 0.46, W * 0.24, P[3]); band(W * 0.74, W * 0.2, P[1]); band(W * 0.97, W * 0.05, P[2]);
    const g = Math.max(3, Math.round(5 * u)); c.fillStyle = 'rgba(8,6,10,0.35)';
    for (let gy = 0, r = 0; gy < H; gy += g, r++) for (let gx = (r % 2) * (g / 2); gx < W * 0.6; gx += g) { const s = Math.max(0, Math.round((1 - gx / (W * 0.6)) * g * 0.7)); if (s) c.fillRect(Math.round(dir > 0 ? gx : W - gx), gy, s, s); }
    for (let sy = 0; sy < H; sy += Math.max(3, Math.round(4 * u))) c.fillRect(0, sy, W, 1);
    // the cut itself: one long tapered blade right through the point of impact, behind the two of them
    const a = -0.42 * dir + (rnd() - 0.5) * 0.05, ca = Math.cos(a), sa = Math.sin(a), R = Math.hypot(W, H), th = (o.k < 0.4 ? 15 : 8) * u;
    const blade = (t, col, off) => poly(c, [[x - ca * R, y - sa * R + off], [x - sa * t, y + ca * t + off], [x + ca * R, y + sa * R + off], [x + sa * t, y - ca * t + off]], col);
    blade(th * 1.9, BLACK, 2 * u); blade(th, WHITE, 0);
    const L = dir > 0 ? 0.34 : 0.66;
    closeUp(c, o.att, W * L + j(), H * 0.58 + j(), H * 0.95, WHITE, BLACK, Math.max(2, 4 * u), '#ff2e55', 13 * u);
    closeUp(c, o.vic, W * (1 - L) + dir * o.k * 30 * u, H * 0.5 + j(), H * 0.4, BLACK, '#ffd9a0', Math.max(1, 3 * u));
    shout(c, o, o.label, W * (1 - L), H * 0.82, 7, [255, 255, 255], -0.1 * dir);
  },
  manga(c, o, rnd) {
    const { W, H, u, dir } = o, cx = W * (dir > 0 ? 0.36 : 0.64);
    c.fillStyle = BLACK; c.fillRect(0, 0, W, H);
    poly(c, [[cx - H * 0.82, 0], [cx + H * 0.82, 0], [cx + H * 0.5, H], [cx - H * 0.5, H]], o.paper);
    for (let i = 0; i < 90; i++) { const lx = cx + (rnd() - 0.5) * H * 1.5, ly = rnd() * H * 1.1 - H * 0.1, len = (8 + rnd() * rnd() * 80) * u; line(c, lx, ly, lx - len * 0.12 * dir, ly + len, (rnd() < 0.12 ? 3 : 1) * Math.max(1, u), '#2a2830'); }
    for (let i = 0; i < 40; i++) disc(c, cx + (rnd() - 0.5) * H * 1.3, rnd() * H, (1 + rnd() * 2.5) * u, BLACK);
    const head = closeUp(c, o.att, cx + (rnd() - 0.5) * 2 * u, H * 0.68, H * 1.02, BLACK, '#2a2830', Math.max(1, 3 * u));
    if (head) {      // one white eye looking out of the shadow
      const ex = head.x + dir * 11 * u, ey = head.y;
      disc(c, ex, ey, 7 * u, WHITE); disc(c, ex + dir * 2 * u, ey, 2.5 * u, BLACK); line(c, ex - 13 * u, ey - 8 * u * dir, ex + 11 * u, ey - 8 * u + 8 * u * dir, 3 * u, BLACK);
    }
    closeUp(c, o.vic, W * (dir > 0 ? 0.8 : 0.2) + dir * o.k * 26 * u, H * 0.4, H * 0.3, WHITE, null, 0);
    for (let i = 0; i < 9; i++) { const vy = H * (0.22 + rnd() * 0.4), vx = W * (dir > 0 ? 0.74 : 0.26) - dir * (10 + rnd() * 40) * u; line(c, vx, vy, vx - dir * (30 + rnd() * 80) * u, vy, Math.max(1, u), WHITE); }
    shout(c, o, o.label, W * (dir > 0 ? 0.8 : 0.2), H * 0.78, 7, [255, 255, 255], 0);
  },
  void(c, o, rnd) {
    const { W, H, u, x, y, dir } = o, flip = o.kind !== 'heavy' && o.k > 0.5 && !o.dim, ink = flip ? BLACK : WHITE;
    c.fillStyle = BLACK; c.fillRect(0, 0, W, H);
    if (flip) { c.fillStyle = WHITE; c.fillRect(0, Math.round(H * 0.11), W, Math.round(H * 0.78)); }
    const lw = Math.max(1, Math.round(1.6 * u)), back = dir > 0 ? Math.PI : 0;
    // the arcs of the blow behind him, and the torn trail he leaves as he flies off
    for (let i = 0; i < 3; i++) arc(c, x + dir * 8 * u * o.k, y, (30 + i * 15) * u, back - 1.1 + i * 0.12, back + 1.1 - i * 0.12, i ? lw : lw * 2, ink, 3 * u, rnd);
    for (const off of [-24, 26]) {
      const pts = []; for (let i = 0; i <= 9; i++) pts.push([x + dir * (30 + i * 30 * (0.5 + o.k)) * u, y + off * u * (1 + i * 0.12) - i * 7 * u + (rnd() - 0.5) * 16 * u]);
      wobble(c, pts, lw, ink, 6 * u, rnd);
      for (let i = 0; i < 14; i++) { const px = x + dir * (40 + rnd() * 240) * u, py = y + off * u * 1.6 - rnd() * 50 * u; line(c, px, py, px + dir * 7 * u, py - 2 * u, lw, ink); }
    }
    for (const a of o.real) figure(c, a, a.x, a.y, a.s, ink, null);
    if (o.real.length === 0) { closeUp(c, o.vic, x, y, H * 0.26, ink, null, 0); }
    // the count in its bubble
    const bx = x - dir * 70 * u, by = Math.max(H * 0.24, y - 62 * u);
    disc(c, bx, by, 27 * u, ink); line(c, bx + dir * 16 * u, by + 18 * u, x - dir * 24 * u, y - 22 * u, lw * 2, ink);
    const k = Math.max(1, Math.round(3 * u)), t = o.text(o.bubble, flip ? [255, 255, 255] : [8, 6, 10], k); c.drawImage(t, Math.round(bx - t.width / 2), Math.round(by - t.height / 2));
  },
  sketch(c, o, rnd) {
    const { W, H, u, x } = o, y = o.y + 22 * o.u, flip = o.kind === 'final' && o.k > 0.3 && o.k < 0.5, paper = flip ? BLACK : o.paper, ink = flip ? WHITE : BLACK, lw = Math.max(1, Math.round(1.4 * u));
    c.fillStyle = paper; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {      // the scribbled burst, wide and flat
      const a = rnd() * Math.PI * 2, r0 = rnd() * 10 * u, r1 = (26 + rnd() * 62) * u * (0.8 + o.k * 0.4);
      wobble(c, [[x + Math.cos(a) * r0, y + Math.sin(a) * r0 * 0.5], [x + Math.cos(a) * r1, y + Math.sin(a) * r1 * 0.55]], rnd() < 0.25 ? lw * 2 : lw, ink, 3 * u, rnd);
    }
    for (const s of [-1, 1]) for (let twice = 0; twice < 2; twice++) {      // two pencil lines going up the page from it, each gone over twice
      const q = () => (rnd() - 0.5) * 8 * u;
      wobble(c, [[x + s * 62 * u + q(), y + q()], [x + s * 72 * u + q(), y - 24 * u + q()], [x + s * 46 * u + q(), y - 70 * u + q()], [x + s * 56 * u + q(), y - 140 * u + q()], [x + s * 112 * u + q(), Math.min(-4, y - 250 * u)]], lw, ink, 5 * u, rnd);
    }
    for (const a of o.real) figure(c, a, a.x, a.y, a.s, ink, paper, Math.max(2, 3 * u));
    if (o.real.length === 0) { closeUp(c, o.vic, x, y - 40 * u, H * 0.3, ink, paper, Math.max(2, 3 * u)); }
    const bx = x + o.dir * 92 * u, by = Math.max(H * 0.2, y - 80 * u); shout(c, o, o.label, bx, by, 5, flip ? [8, 6, 10] : [255, 255, 255], -0.12);
  },
};
export const hasImpactStyle = (s) => !!STYLES[s];

/**
 * Draw one impact frame on the 2D context.
 * o: { style, kind, k (0..1 through the frame), seed, W, H, x, y (point of impact, canvas pixels), dir, att, vic (close-ups: { img, flip } or null),
 *      real (figures where they stand: { img, flip, x, y, s }), n (damage %), combo, dim (FLASHES: LOW), text(str, rgb, scale) -> canvas }
 */
export function drawImpact(ctx, o) {
  const fn = STYLES[o.style]; if (!fn) return false;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const big = o.kind === 'ko' || o.kind === 'final';
  fn(ctx, { ...o, u: o.H / 270, paper: o.dim ? '#8a8a94' : WHITE, label: big ? 'K.O.!' : `${o.n}%`, bubble: o.combo >= 2 ? `x${o.combo}` : `${o.n}%` }, seeded(1 + Math.abs(o.seed | 0)));
  ctx.restore();
  return true;
}
