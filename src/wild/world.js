/**
 * MADE-UP WORLDS: a whole stage out of one number. generateWorld() decides (biome, hour, weather, floor, platforms), paintBackdrop() / paintLand() draw it, World is the living thing in a match:
 * platforms drift, bounce, crumble, and new ones grow while you fight. The same seed and size always give the same start, so a seed can be shared (?stage=wild&seed=CODE) and an online host only has to send a number.
 */
import { kit, worldName, mix, hexInt } from './seed.js';
import { poly, line, ell, disc, box, dither, canvas, tex } from './paint.js';
import { BIOMES, TIMES, palette, smoke } from './biomes.js';

const PAD = 60, RISE = 45;
const noise = (k) => { const v = Array.from({ length: 256 }, () => k.r()); return (x) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return v[i & 255] * (1 - s) + v[(i + 1) & 255] * s; }; };

export function generateWorld(W, H, gy, seed, o = {}) {
  const k = kit(seed), b = o.biome ? BIOMES.find((q) => q.id === o.biome) || BIOMES[0] : k.pick(BIOMES);
  const time = o.time || (b.night && k.ok(0.75) ? 'night' : k.pick(['dawn', 'day', 'day', 'dusk', 'night'])), weather = k.pick(b.weather), name = worldName(k, b.nouns);
  const shape = o.shape || k.pick(['flat', 'flat', 'island', 'island', 'twin', 'steps']);
  const segs = shape === 'flat' ? [{ x0: -300, x1: W + 300 }] : shape === 'twin' ? [{ x0: Math.round(W * 0.06), x1: Math.round(W / 2 - 24) }, { x0: Math.round(W / 2 + 24), x1: Math.round(W * 0.94) }] : [{ x0: Math.round(W * (shape === 'steps' ? 0.2 : 0.09)), x1: Math.round(W * (shape === 'steps' ? 0.8 : 0.91)) }];
  const plats = [], add = (x, t, w) => { w = Math.round(w); x = Math.round(Math.max(10, Math.min(W - w - 10, x))); const y = Math.round(gy - RISE * t); if (y < 84 || plats.some((p) => Math.abs(p.y - y) < 30 && x < p.x + p.w + 14 && x + w > p.x - 14)) return; const r = k.r(); plats.push({ x, y, w, h: 26, kind: o.still ? 'still' : r < b.bouncy ? 'bounce' : r < b.bouncy + 0.2 ? 'move' : r < b.bouncy + 0.42 ? 'crumble' : 'still', seed: k.i(1, 1e9) }); };
  const n = o.shape === 'bare' ? 0 : Math.max(2, Math.round(W / 190));
  if (shape === 'steps') { add(W * 0.03, 0.75, 74); add(W * 0.97 - 74, 0.75, 74); }
  for (let i = 0; i < n; i++) add(W * (i + 0.5) / n - 40 + k.f(-0.16, 0.16) * W / n, 1, k.f(58, 96));
  for (let i = 0; i < n; i++) { const p = plats[k.i(0, Math.max(0, plats.length - 1))]; if (p && Math.abs(p.y - (gy - RISE)) < 2) add(k.ok(0.5) ? p.x + p.w + k.f(6, 26) : p.x - 60 - k.f(6, 26), 2, k.f(50, 72)); }
  return { W, H, gy, seed, b, time, weather, name, shape, segs, plats, pal: palette(b, k, time) };
}

/** a 1 px outline round everything painted on the canvas (but not round the colour `skip`: steam and the like) */
function inked(cv, ink, skip) {
  const w = cv.width, h = cv.height, c = cv.getContext('2d'), im = c.getImageData(0, 0, w, h), d = new Uint32Array(im.data.buffer), v = hexInt(ink), col = (0xff000000 | (v & 255) << 16 | (v & 0xff00) | v >> 16) >>> 0;
  const s = skip ? hexInt(skip) : -1, sk = s < 0 ? 0 : (0xff000000 | (s & 255) << 16 | (s & 0xff00) | s >> 16) >>> 0, on = (i) => d[i] >>> 24 > 127 && d[i] !== sk, edge = [];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (!(d[i] >>> 24) && ((x && on(i - 1)) || (x < w - 1 && on(i + 1)) || (y && on(i - w)) || (y < h - 1 && on(i + w)))) edge.push(i);
  for (const i of edge) d[i] = col;
  c.putImageData(im, 0, 0);
}
const scratch = (w, h) => { const t = canvas(w, h); t.getContext('2d', { willReadFrequently: true }); return t; };
/** straight lines between corners about `step` px apart, one height per column 0..w-1; a corner's height is at(i) */
function angles(k, w, step, at) {
  const out = new Array(w); let x0 = 0, y0 = at(0), i = 0;
  while (x0 < w) { const x1 = x0 + Math.max(2, Math.round(k.f(step * 0.7, step * 1.3))), y1 = at(++i); for (let x = x0; x < Math.min(w, x1); x++) out[x] = y0 + (y1 - y0) * (x - x0) / (x1 - x0); x0 = x1; y0 = y1; }
  return out;
}
/** a low-poly cloud: lit on top, shaded facets on the right of every hump, a faceted belly, no outline */
function cloud(c, x, y, s, k, lit, side, under) {
  const n = k.i(3, 4) * 2, w = s * n * 0.75, x0 = x - w / 2, top = [[x0, y]];
  for (let i = 1; i < n; i++) { const t = i / n, hump = Math.sin(t * Math.PI) ** 0.6; top.push([x0 + t * w + k.f(-0.2, 0.2) * s, y - s * hump * (i % 2 ? k.f(0.95, 1.4) : k.f(0.55, 0.75))]); }
  top.push([x0 + w, y]);
  const belly = [[x0 + w * 0.84, y + s * 0.34], [x0 + w * 0.6, y + s * 0.22], [x0 + w * 0.38, y + s * 0.4], [x0 + w * 0.14, y + s * 0.28]];
  poly(c, [...top, ...belly], lit);
  for (let i = 1; i < n; i += 2) { const [px, py] = top[i], [qx, qy] = top[i + 1]; poly(c, [[px, py], [qx, qy], [qx + s * 0.1, y - (y - qy) * 0.3], [px + (qx - px) * 0.35, y - (y - py) * 0.35]], side); }
  poly(c, [[x0, y], [x0 + w * 0.22, y - s * 0.16], [x0 + w * 0.5, y], [x0 + w * 0.74, y - s * 0.22], [x0 + w, y], ...belly], side);
  poly(c, [[x0 + w * 0.08, y + s * 0.16], [x0 + w * 0.38, y + s * 0.08], [x0 + w * 0.6, y + s * 0.22], [x0 + w * 0.82, y + s * 0.06], [x0 + w, y], ...belly, [x0, y]], under);
}

/** sky, sun or moon, clouds, the far and the near scenery: one picture W + 2 pads wide, `low` px below the floor line. split = give them as separate layers */
export function paintBackdrop(g, low, split = false) {
  const { W, gy, b, pal: P } = g, k = kit(g.seed ^ 0x5bd1), w = W + PAD * 2, h = gy + low, sky = canvas(w, h), c = sky.getContext('2d'), T = TIMES[g.time], open = g.shape !== 'flat';
  if (b.paper) {
    box(c, 0, 0, w, h, P.sky0); for (let y = 14; y < h; y += 13) box(c, 0, y, w, 1, '#a9c0ec'); box(c, 74, 0, 1, h, '#e8909a'); box(c, 77, 0, 1, h, '#e8909a'); for (let y = 40; y < h; y += 86) { disc(c, 40, y, 7, '#cfc6a8'); disc(c, 41, y + 1, 6, '#6a6450'); }
    for (let i = 0; i < 26; i++) { const x = k.f(90, w), y = k.f(10, gy - 60); if (k.ok(0.5)) line(c, x, y, x + k.f(6, 26), y + k.f(-3, 3), 1, '#c6bfa6'); else ell(c, x, y, k.f(2, 9), k.f(1, 4), '#eadfbe'); }
  } else {
    const bands = 11, bh = (gy + 6) / bands;
    for (let i = 0; i < bands; i++) box(c, 0, Math.floor(i * bh), w, Math.ceil(bh) + 1, mix(P.sky0, P.sky1, i / (bands - 1)));
    for (let i = 1; i < bands; i++) { const col = mix(P.sky0, P.sky1, i / (bands - 1)), y = Math.floor(i * bh); dither(c, 0, y - 2, w, 2, col, 2); dither(c, 0, y - 4, w, 2, col, 4); }
    box(c, 0, gy + 6, w, h - gy - 6, P.sky1);
    if (g.time === 'night') for (let i = 0; i < 130; i++) { const x = k.f(0, w), y = k.r() ** 1.5 * gy * 0.85, big = k.ok(0.12); box(c, x, y, 1, 1, '#ffffff'); if (big) { box(c, x - 1, y, 3, 1, '#ffffff'); box(c, x, y - 1, 1, 3, '#ffffff'); } }
    const sx = k.f(0.16, 0.84) * w, sy = gy * T.sun, r = g.time === 'night' ? k.f(16, 26) : k.f(20, 34);
    const ball = (q, col, dx = 0, dy = 0) => poly(c, Array.from({ length: 14 }, (_, i) => [sx + dx + Math.cos((i + 0.5) / 7 * Math.PI) * q, sy + dy + Math.sin((i + 0.5) / 7 * Math.PI) * q]), col);
    for (let i = 3; i > 0; i--) ball(r + i * 9, mix(mix(P.sky0, P.sky1, T.sun), T.glow, 0.1 + 0.1 * (3 - i)));
    if (g.time === 'night') { ball(r, mix(T.glow, P.sky0, 0.18)); ball(r * 0.86, T.glow, -r * 0.12, -r * 0.12); for (let i = 0; i < 5; i++) { const q = r * k.f(0.09, 0.2), x = sx + k.f(-0.5, 0.5) * r, y = sy + k.f(-0.5, 0.5) * r; poly(c, [[x - q, y], [x - q * 0.4, y - q], [x + q * 0.8, y - q * 0.6], [x + q, y + q * 0.4], [x, y + q]], mix(T.glow, P.sky0, 0.24)); } }
    else { ball(r, T.glow); ball(r * 0.66, mix(T.glow, '#ffffff', 0.7), -r * 0.16, -r * 0.18); }
    if (!b.float) for (let i = 0; i < 7; i++) { const x = (i + k.f(0.1, 0.9)) * w / 7, y = k.f(0.13, 0.55) * gy, s = k.f(9, 19), white = mix(mix(P.sky0, P.sky1, y / gy), '#ffffff', g.time === 'night' ? 0.2 : 0.82); cloud(c, x, y, s, k, white, mix(white, P.sky0, 0.22), mix(white, P.sky0, 0.42)); }
    else for (let i = 0; i < 7; i++) { const x = k.f(0, w), ww = k.f(10, 34); poly(c, [[x, 0], [x + ww, 0], [x + ww - 70, gy], [x - ww - 70, gy]], mix(P.sky0, '#ffffff', 0.12)); }
  }
  // one row of scenery and the ground it stands on. ink: a thin outline round every thing (the near row only)
  const row = (cv, list, q, base, n, lo, hi, fade, ink) => {
    const cc = cv.getContext('2d'), col = {}; for (const a of Object.keys(q)) col[a] = fade ? mix(q[a], P.sky1, fade) : q[a];
    const edge = ink && mix(mix('#422a2a', col.d, 0.3), P.sky1, fade), it = Array.from({ length: n }, (_, i) => ({ x: (i + 0.5 + k.f(-0.35, 0.35)) * w / n, s: k.f(lo, hi), t: k.pick(list) })).sort((a, z) => z.s - a.s);
    for (const e of it) {
      const y = base + k.f(0, 5); if (!edge) { e.t(cc, e.x, y, e.s, k, col); continue; }
      const t = scratch(e.s * 2.3 + 10, e.s * 2.1 + 10), ox = Math.round(e.x - t.width / 2), foot = t.height - Math.ceil(e.s * 0.42) - 5;
      e.t(t.getContext('2d'), e.x - ox, foot, e.s, k, col); inked(t, edge, smoke(col)); cc.drawImage(t, ox, Math.round(y) - foot);
    }
    if (b.paper) return;
    const top = angles(k, w, 34, () => base + 3 - k.f(0, 10)); for (let x = 0; x < w; x++) { const y = Math.round(top[x]); box(cc, x, y, 1, h - y, col.a); box(cc, x, y, 1, 2, col.b); if (edge) box(cc, x, y - 1, 1, 1, edge); }
    for (let x = k.f(0, 40); x < w; x += k.f(40, 90)) { const y = base + k.f(8, 22), s = k.f(14, 34); poly(cc, [[x - s, y + s * 0.3], [x, y], [x + s * 0.4, y + s * 0.4]], mix(col.a, col.b, 0.5)); poly(cc, [[x, y], [x + s, y + s * 0.3], [x + s * 0.4, y + s * 0.4]], mix(col.a, col.d, 0.5)); }
  };
  const far = split ? canvas(w, h) : sky, mid = split ? canvas(w, h) : sky, fb = gy - (open ? 8 : 18), mb = gy + (open ? 22 : 4);
  row(far, b.back, P.far, fb, Math.round(w / 62), 48, 116, 0, false);
  row(mid, b.mid, P.mid, mb, Math.round(w / 78), 34, 88, b.paper ? 0.1 : 0.22, !b.paper);
  if (open && !b.paper) { const cc = mid.getContext('2d'); for (let i = 0; i < 4; i++) { const top = angles(k, w, 46, () => mb + 14 + i * 15 - k.f(0, 14)), col = mix(P.mid.a, P.sky1, 0.45 + i * 0.16); for (let x = 0; x < w; x++) { const y = Math.round(top[x]); box(cc, x, y, 1, h - y, col); box(cc, x, y, 1, 1, mix(col, '#ffffff', 0.18)); } } }
  return split ? [sky, far, mid] : sky;
}

/** one piece of ground, w wide: the picture has UP px of air on top for what grows there. full = it goes on for ever downwards, else it hangs in the air and tapers */
const UP = 26;
export function paintLand(g, w, deep, seed, full, sheer = false) {
  const { b, pal: P } = g, L = P.land, k = kit(seed), cv = canvas(w + 2, deep + UP + 2), c = cv.getContext('2d'), G = UP;
  // the shape of the underside: a few straight cuts, every other corner drawn up so it reads as hanging rock
  const corners = [0]; while (corners[corners.length - 1] < w - 1) corners.push(Math.min(w - 1, corners[corners.length - 1] + Math.round(k.f(9, 36))));
  const depth = corners.map((x, i) => { const e = Math.min(x, w - 1 - x), t = Math.min(1, e / (w * 0.5)); return full ? deep : Math.max(5, Math.min(deep, Math.round((sheer ? 0.5 + 0.5 * Math.min(1, e / 26) : Math.pow(t, 0.55)) * deep * (i % 2 ? k.f(0.84, 1.05) : k.f(0.66, 0.94)) + (e > 2 ? 5 : 0)))); });
  const Ds = []; for (let i = 0; i + 1 < corners.length; i++) for (let x = corners[i]; x <= corners[i + 1]; x++) Ds[x] = Math.round(depth[i] + (depth[i + 1] - depth[i]) * (x - corners[i]) / (corners[i + 1] - corners[i] || 1));
  const d1 = angles(k, w, 46, () => Math.round(k.f(14, 19))), d2 = angles(k, w, 46, () => Math.round(k.f(30, 39))), r = (x) => { const e = Math.min(x, w - 1 - x); return !full && e < 3 ? 3 - e : 0; };
  for (let x = 0; x < w; x++) {
    const D = Ds[x], a = Math.round(d1[x]), z = Math.round(d2[x]);
    box(c, x, G + r(x), 1, Math.max(1, D - r(x)), L.a); if (D > a) { box(c, x, G + a, 1, D - a, L.d); box(c, x, G + a, 1, 1, mix(L.d, P.ink, 0.35)); } if (D > z) { box(c, x, G + z, 1, D - z, L.dd); box(c, x, G + z, 1, 1, mix(L.dd, P.ink, 0.35)); }
  }
  c.save(); c.globalCompositeOperation = 'source-atop';
  if (!full && !b.paper) for (let i = 0; i + 1 < corners.length; i++) {      // big flat faces on the hanging rock
    const x0 = corners[i], x1 = corners[i + 1], a = depth[i], z = depth[i + 1], m = k.f(x0, x1), top = G + Math.max(10, Math.min(a, z) - k.f(6, deep * 0.4));
    poly(c, [[x0, G + a + 1], [m, top], [x1, G + z + 1]], z >= a ? mix(L.d, L.a, 0.35) : mix(L.dd, P.ink, 0.2));
    poly(c, [[x0, G + a + 1], [m, top], [m + (x1 - x0) * 0.1, G + Math.max(a, z) + 2]], z >= a ? L.d : L.dd);
  }
  const low = Math.min(deep, 92), rocks = [];
  for (let i = 0; i < w * low / 700 && rocks.length < w * low / 2100; i++) {      // a few angular stones, gems and lost things in the earth
    const x = k.f(6, w - 6), y = G + k.f(13, low), s = k.f(3, 9), q = k.r(), j = () => k.f(-0.22, 0.22) * s; if (rocks.some(([px, py]) => Math.abs(px - x) < 22 && Math.abs(py - y) < 12)) continue; rocks.push([x, y]);
    const yy = y - G, base = yy > d2[Math.floor(x)] ? L.dd : yy > d1[Math.floor(x)] ? L.d : L.a, P6 = [[x - s * 1.4, y + j()], [x - s * 0.8 + j(), y - s * 0.65], [x + s * 0.4 + j(), y - s * 0.75 + j()], [x + s * 1.3, y + j()], [x + s * 0.7 + j(), y + s * 0.55], [x - s * 0.7 + j(), y + s * 0.6]];
    if (q < 0.82) { poly(c, P6, mix(base, P.ink, 0.35)); poly(c, [P6[0], P6[1], P6[2], [x - s * 0.1, y]], mix(base, L.b, 0.75)); poly(c, [P6[2], P6[3], [x - s * 0.1, y]], mix(base, L.b, 0.3)); poly(c, [P6[0], [x - s * 0.1, y], P6[5]], mix(base, L.b, 0.15)); }
    else if (q < 0.92) { const col = mix(L.ac, base, 0.2), t = s * 0.7; poly(c, [[x - t * 0.7, y], [x, y - t], [x + t * 0.7, y], [x, y + t]], mix(col, P.ink, 0.25)); poly(c, [[x - t * 0.7, y], [x, y - t], [x, y]], mix(col, '#fff6d0', 0.45)); poly(c, [[x, y - t], [x + t * 0.7, y], [x, y]], col); }
    else b.small[0](c, x, y, k, { ...L });
  }
  if (b.paper) for (let y = G + 9; y < G + deep; y += 9) box(c, 0, y, w, 1, '#b9c8ea');
  c.restore();
  if (!full) for (let x = 0; x < w; x++) {      // warm brown outline, 2 px
    const from = Math.min(Ds[x], x ? Ds[x - 1] : 0, x < w - 1 ? Ds[x + 1] : 0), D = Ds[x];
    box(c, x, G + Math.max(r(x), Math.min(from, D - 2)), 1, D + 1 - Math.max(r(x), Math.min(from, D - 2)), P.ink); if (x < 2 || x > w - 3) box(c, x, G + r(x), 1, D - r(x), P.ink);
  }
  // the skin on top
  const top = P.top, q = b.top === 'grass' ? angles(k, w, 5, (i) => i % 2 ? k.f(6.5, 11) : k.f(4.5, 6)) : b.top === 'drip' ? angles(k, w, 6, (i) => i % 3 === 1 ? k.f(9, 15) : k.f(4.5, 6)) : b.top === 'snow' ? angles(k, w, 17, (i) => i % 2 ? k.f(8, 12) : k.f(5, 7)) : b.top === 'paper' ? angles(k, w, 6, () => k.f(3, 5)) : null;
  for (let x = 0; x < w; x++) {
    const t = Math.round(q ? q[x] : 6), y = G + r(x), turn = q && x && q[x] < q[x - 1];
    box(c, x, y + t, 1, 2, mix(L.a, P.ink, 0.4)); box(c, x, y, 1, t, top.a); box(c, x, y, 1, 2, top.b); if (turn && t > 5) box(c, x, y + 4, 1, t - 4, mix(top.a, top.d, 0.6)); box(c, x, y + t - 1, 1, 1, top.d);
    if (b.top === 'plate') { if (x % 24 < 1) box(c, x, y + 1, 1, t - 1, top.d); if (x % 24 === 1) box(c, x, y + 1, 1, t - 2, top.b); if (x % 24 === 5 || x % 24 === 20) box(c, x, y + 3, 1, 1, L.hi); }
    box(c, x, y - 1, 1, 1, P.ink); if (!full && (x < 2 || x > w - 3)) box(c, x, y, 1, t, P.ink);
  }
  for (let i = 0; i < w / 30; i++) if (k.ok(0.7)) {
    const make = k.pick(b.small), x = Math.round(k.f(8, w - 8)), col = { ...L, a: top.a, b: top.b };
    if (b.paper || make.name === 'tuft' || make.name === 'weed') { make(c, x, G - 1, k, col); continue; }
    const t = scratch(30, 30); make(t.getContext('2d'), 15, 26, k, col); inked(t, P.ink); c.drawImage(t, x - 15, G - 27);
  }
  return cv;
}

export class World {
  constructor(scene, W, H, gy, opt = {}) {
    this.s = scene; const g = this.g = generateWorld(W, H, gy, opt.seed, opt); this.still = !!opt.still; this.t = 0; this.next = 9; this.k = kit(g.seed ^ 0x77); this.objs = []; this.plats = []; this.uid = 0;
    const low = Math.max(200, (opt.low || 0) + 120), S = `wild_`; const [sky, far, mid] = paintBackdrop(g, low, true);
    const lay = (cv, n, d, f) => { const im = scene.add.image(-PAD, 0, tex(scene, S + n, cv)).setOrigin(0, 0).setDepth(d); im.par = f; this.objs.push(im); return im; };
    this.rect(-900, -900, W + 1800, 901, g.pal.sky0, -24); this.rect(-900, gy + low - 1, W + 1800, 900, g.shape === 'flat' ? g.pal.land.dd : mix(g.pal.mid.a, g.pal.sky1, g.b.paper ? 0 : 0.8), -24); for (const x of [-900, W + PAD]) this.rect(x, 0, 900 - PAD, gy + low, g.pal.sky1, -24);
    this.sky = lay(sky, 'sky', -23, 0.01); this.far = lay(far, 'far', -21, 0.02); this.mid = lay(mid, 'mid', -18, 0.045);
    this.night = scene.add.rectangle(-900, -900, W + 1800, H + 1800, 0x140a3c, 0).setOrigin(0, 0).setDepth(-3.2); this.objs.push(this.night);      // the hours pass (over the scenery, under the fighters)
    for (const q of g.segs) {
      const w = q.x1 - q.x0, full = g.shape === 'flat', cv = paintLand(g, w, full ? H - gy + low : 74, g.seed ^ q.x1, full, true), key = tex(scene, `${S}seg${q.x0}`, cv);
      this.objs.push(scene.add.image(q.x0, gy - UP, key).setOrigin(0, 0).setDepth(-5)); q.solid = scene.addSolid(q.x0, gy, w, full ? H - gy + 40 : 30);
    }
    for (const p of g.plats) this.addPlat(p, false);
  }
  rect(x, y, w, h, col, d) { const r = this.s.add.rectangle(x, y, w, h, hexInt(col)).setOrigin(0, 0).setDepth(d); this.objs.push(r); return r; }
  addPlat(p, grow) {
    const s = this.s, cv = paintLand(this.g, p.w, p.h, p.seed, false), q = { ...p, id: ++this.uid, x0: p.x, t: 0, st: 'on', wear: 0, sq: 0, ph: p.seed % 6 };
    if (p.kind === 'bounce') { const c = cv.getContext('2d'), a = this.g.pal.land; ell(c, p.w / 2, UP + 3, p.w / 2 - 1, 11, this.g.pal.ink, -1, 0.3); ell(c, p.w / 2, UP + 3, p.w / 2 - 2, 10, a.ac, -1, 0.2); ell(c, p.w * 0.42, UP - 1, p.w * 0.32, 4, mix(a.ac, '#ffffff', 0.35), -1, 0.2); for (let i = 0; i < 5; i++) disc(c, p.w * (0.14 + i * 0.18), UP - 1 + (i % 2) * 3, 2, a.hi); }
    if (p.kind === 'crumble') { const c = cv.getContext('2d'), k = kit(p.seed); for (let i = 0; i < 4; i++) { let x = k.f(8, p.w - 8), y = UP + 1; for (let j = 0; j < 4; j++) { const nx = x + k.f(-5, 5), ny = y + 5; line(c, x, y, nx, ny, 1, this.g.pal.ink); x = nx; y = ny; } } }
    q.img = s.add.image(p.x + p.w / 2, p.y, tex(s, `wild_p${q.id}`, cv)).setOrigin(0.5, UP / cv.height).setDepth(-4);
    q.solid = s.addSolid(p.x + 2, p.y, p.w - 4, 7); const cc = q.solid.body.checkCollision; cc.down = cc.left = cc.right = false;
    if (grow) { q.st = 'grow'; q.solid.body.enable = false; q.img.setScale(0.02, 0.02); } this.plats.push(q); return q;
  }
  /** who stands on it */
  on(q) { return this.s.bodies.filter((f) => !f.dead && (f.body.blocked.down || f.body.touching.down) && Math.abs(f.body.bottom - q.y) < 4 && f.x > q.x - 4 && f.x < q.x + q.w + 4); }
  bits(q, n) { const p = this.g.pal.land, c = [p.a, p.d, this.g.pal.top.a].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))); for (let i = 0; i < n; i++) this.s.spark(Math.round(q.x + q.w * (i + 0.5) / n), q.y + 6, c, 4); }
  break(q) { if (q.st === 'off') return; q.st = 'off'; q.t = 0; q.solid.body.enable = false; this.bits(q, 5); this.s.sfx.play('land', { x: q.x + q.w / 2, vol: 1.2, rate: 0.7 }); }
  /** an explosion near a platform takes it down */
  blast(x, y, R) { if (this.still) return; for (const q of this.plats) if (q.st === 'on' && x > q.x - R * 0.6 && x < q.x + q.w + R * 0.6 && Math.abs(y - q.y) < R) this.break(q); }
  /** something new grows where there is room */
  grow() {
    const { W, gy } = this.g, k = this.k; if (this.plats.length > W / 80) return false;
    for (let i = 0; i < 14; i++) { const w = k.i(50, 88), x = Math.round(k.f(20, W - w - 20)), y = Math.round(gy - RISE * k.pick([1, 1, 2])); if (y < 84 || this.plats.some((p) => Math.abs(p.y - y) < 30 && x < p.x + p.w + 16 && x + w > p.x - 16)) continue; const q = this.addPlat({ x, y, w, h: 26, kind: k.pick(['still', 'bounce', 'crumble', 'move']), seed: k.i(1, 1e9) }, true); this.s.sfx.play('respawn', { x: x + w / 2, rate: 0.7 }); this.bits(q, 3); return true; }
    return false;
  }
  update(dt, look = 0) {
    this.t += dt; for (const l of [this.sky, this.far, this.mid]) l.x = -PAD - Math.round(look * l.par);
    if (this.g.time !== 'night' && !this.g.b.paper) this.night.setAlpha(0.42 * Math.max(0, Math.sin((this.t - 30) / 70 * Math.PI)) * (this.t > 30 ? 1 : 0));
    if (!this.still && this.t > this.next) { this.next = this.t + this.k.f(8, 14); if (!this.grow()) { const l = this.plats.filter((q) => q.st === 'on'); if (l.length > 1) this.k.pick(l).doom = 1.3; } }
    for (const q of this.plats) {
      q.t += dt; const im = q.img;
      if (q.st === 'grow') { const u = Math.min(1, q.t / 0.9), e = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; im.setScale(Math.max(0.02, e)); if (u >= 1) { q.st = 'on'; im.setScale(1); q.solid.body.enable = true; } continue; }
      if (q.st === 'off') { im.y += dt * (60 + q.t * 420); im.setAlpha(Math.max(0, 1 - q.t * 1.6)); im.setAngle(q.t * 24 * (q.id % 2 ? 1 : -1)); if (q.t > (q.gone ? 1 : 6.5)) { if (q.gone) { q.dead = true; continue; } q.st = 'grow'; q.t = 0; q.wear = 0; q.doom = 0; im.setPosition(q.x + q.w / 2, q.y).setAngle(0).setAlpha(1).setScale(0.02); } continue; }
      if (this.still) { if (q.kind === 'bounce') this.boing(q); continue; }
      if (q.doom > 0) { q.doom -= dt; im.x = q.x + q.w / 2 + (Math.floor(q.t * 30) % 2 ? 1 : -1); if (q.doom <= 0) { q.gone = true; this.break(q); continue; } }
      if (q.kind === 'move') { const nx = q.x0 + Math.round(Math.sin(q.t * 0.7 + q.ph) * 26 - Math.sin(q.ph) * 26), d = nx - q.x; if (d && nx > 6 && nx + q.w < this.g.W - 6) { for (const f of this.on(q)) { f.body.position.x += d; f.x += d; f.body.updateCenter(); } q.x = nx; q.solid.setPosition(nx + 2, q.y); q.solid.body.reset(nx + 2, q.y); im.x = nx + q.w / 2; } }
      if (q.kind === 'crumble') { const l = this.on(q).length; q.wear = Math.max(0, q.wear + (l ? dt : -dt * 0.5)); if (q.wear > 0.5) im.x = q.x + q.w / 2 + (Math.floor(q.t * 30) % 2 ? 1 : -1); else im.x = q.x + q.w / 2; if (q.wear > 1.5) this.break(q); }
      if (q.kind === 'bounce') this.boing(q);
      if (q.sq > 0) { q.sq = Math.max(0, q.sq - dt * 3.4); im.setScale(1 + 0.12 * Math.sin(q.sq * 9) * q.sq, 1 - 0.34 * Math.sin(q.sq * 9) * q.sq); }
    }
    this.plats = this.plats.filter((q) => { if (!q.dead) return true; q.img.destroy(); q.solid.destroy(); return false; });
  }
  boing(q) { if (this.s.guest) return; for (const f of this.on(q)) if (f.body.velocity.y >= -5) { f.setVelocityY(-520); f.jumpAge = 0; f.coyote = 0; q.sq = 1; this.s.sfx.play('jump', { x: f.x, rate: 0.7, vol: 1.2 }); } }
}
export { UP };
