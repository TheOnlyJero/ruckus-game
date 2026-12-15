// Shrinks the hat cut-outs (tools/cosmetics/cut_hats.py) to game pixels and writes:
//   assets/cosmetics/hats/<id>.png   the sprite, for looking at / editing
//   src/cosmetics/hatData.js         the same sprites as plain data (what the game reads: no loading needed)
// Run: python3 tools/cosmetics/cut_hats.py && node tools/cosmetics/make_hats.js
// Needs the pixel core from the codixel skill: set CODIXEL_CORE to its core/pixel.js if the default path is not there.
const fs = require('fs'), path = require('path');
const CORE = process.env.CODIXEL_CORE || fs.readdirSync('/root/.claude/skills/synced').map((d) => `/root/.claude/skills/synced/${d}/codixel/core/pixel.js`).find((f) => fs.existsSync(f));
const P = require(CORE);
const CUT = process.argv[2] || '/tmp/ruckus-hats-cut', ROOT = path.join(__dirname, '..', '..');
const meta = JSON.parse(fs.readFileSync(`${CUT}/meta.json`));

// The stickman's head is a circle of radius 5 (src/character/Rig.js, DESIGN.headR), so one hat pixel = one game pixel when the head
// is 10 px wide. `k` sets how big the hat is next to the head (1 = the size it has in the reference, a little over 1 = a bit oversized, like most game hats).
// flip: the reference shows the hat facing left; the game fighter faces right. colors: palette size.
const HATS = [
  { id: 'cap',     name: 'BASEBALL CAP',  rarity: 'COMMON', k: 1.3,  colors: 9, rim: 0.2 },
  { id: 'hardhat', name: 'HARD HAT',      rarity: 'COMMON', k: 1.1,  colors: 8, rim: 0.2 },
  { id: 'chef',    name: 'CHEF HAT',      rarity: 'COMMON', k: 1.05, colors: 6 },
  { id: 'cowboy',  name: 'COWBOY HAT',    rarity: 'RARE',   k: 1.1,  colors: 8 },
  { id: 'tophat',  name: 'TOP HAT',       rarity: 'RARE',   k: 1.2,  colors: 9, lift: 0.18, rim: 0.3 },
  { id: 'hachi',   name: 'HACHIMAKI',     rarity: 'RARE',   k: 1.15, colors: 5, flip: true },
  { id: 'pirate',  name: 'TRICORN',       rarity: 'RARE',   k: 1.2,  colors: 10, lift: 0.1, rim: 0.25 },
  { id: 'wizard',  name: 'WIZARD HAT',    rarity: 'EPIC',   k: 1.1,  colors: 10, lift: 0.12, rim: 0.25 },
  { id: 'viking',  name: 'VIKING HELM',   rarity: 'EPIC',   k: 1.15, colors: 9, rim: 0.3 },
  { id: 'kasa',    name: 'STRAW KASA',    rarity: 'EPIC',   k: 1.0,  colors: 8 },
  { id: 'military', name: 'ARMY HELMET',   rarity: 'COMMON', k: 1.1,  colors: 8, rim: 0.25 },
  { id: 'seraph',  name: 'SERAPH CROWN',  rarity: 'LEGENDARY', k: 0.95, colors: 14, keepEdge: true, lift: 0, flip: true, sat: 1.15, rim: 0.3, outline: [150, 96, 22] },
];
const HEAD_R = 5, CH = 'abcdefghijklmnopqrstuvwxyz';
const flipX = (b) => { const o = new P.Buf(b.w, b.h); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) o.px[y * b.w + x] = b.px[y * b.w + (b.w - 1 - x)]; return o; };

// tone: `lift` brightens the dark colours (a black hat on a black head would vanish) and `rim` adds a light edge on the top-left, where the light comes from
function tone(b, lift = 0, rim = 0) {
  const o = new P.Buf(b.w, b.h), A = (x, y) => (x < 0 || y < 0 ? 0 : b.px[y * b.w + x] >>> 24);
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    const v = b.px[y * b.w + x]; if ((v >>> 24) < 128) continue;
    let c = P.unpack(v).map((q) => q / 255);
    const lum = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    if (lift) c = c.map((q) => q + lift * (1 - q) * (1 - lum) * (1 - lum));
    if (rim && (A(x - 1, y) < 128 || A(x, y - 1) < 128 || A(x - 1, y - 1) < 128)) c = c.map((q) => q + rim * (1 - q));
    o.px[y * b.w + x] = P.rgb(...c.map((q) => Math.max(0, Math.min(255, Math.round(q * 255)))));
  }
  return o;
}
// vibrance: push saturation up and give very dark / very pale pixels a little life (the reference art is muted at this size)
const OUTLINE = P.rgb(30, 18, 38), LIFT = 1.5;
function vibrant(b, SAT = 1.35) {
  const o = new P.Buf(b.w, b.h);
  for (let i = 0; i < b.px.length; i++) {
    const v = b.px[i]; if ((v >>> 24) < 128) continue;
    let [r, g, bl] = P.unpack(v).map((c) => c / 255);
    const mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), l = (mx + mn) / 2, d = mx - mn;
    if (d > 0.04) {                                                  // leave greys (metal, white chef hat) alone
      const gain = SAT, mid = (mx + mn) / 2;
      r = mid + (r - mid) * gain; g = mid + (g - mid) * gain; bl = mid + (bl - mid) * gain;
    }
    const c = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
    o.px[i] = P.rgb(c(r), c(g), c(bl));
  }
  return o;
}

// One hat = 3 views cut from the reference (front, side, back) + 2 in-between views made here (qf, qb), all at the same scale and anchored on the head centre.
// flip: the reference draws the SIDE view facing left (hachimaki, seraph); the game wants it facing right.
function view(h, name, pal0) {
  const key = name === 'side' ? h.id : `${h.id}_${name}`, m = meta[key];
  let src = P.load(`${CUT}/${key}.png`), hx = m.hc[0];
  if (h.flip && name === 'side') { src = flipX(src); hx = src.w - 1 - hx; }
  const k = (HEAD_R / m.r) * h.k;
  const q = P.quantize(src, h.colors, pal0 ? { palette: pal0, dither: false } : { dither: false });
  let b = P.resize(q.buf, Math.max(4, Math.round(src.w * k)), Math.max(4, Math.round(src.h * k)), { mode: true });
  let ax = hx * k, ay = m.hc[1] * k;
  b = P.cleanup(b, { tol: 20 }); if (!h.keepEdge) b = P.smoothEdge(b);
  b = tone(vibrant(b, h.sat), h.lift, h.rim);
  const bb = P.bounds(b);
  b = P.crop(b, bb.x, bb.y, bb.w, bb.h); ax -= bb.x; ay -= bb.y;
  b = P.outline(b, h.outline ? P.rgb(...h.outline) : OUTLINE); ax += 1; ay += 1;
  ay += h.lift === undefined ? LIFT : h.lift;
  return { b, ax, ay, palette: q.palette };
}
// In-between view: each row is the average of the two views' extents; the left half of it is sampled from `L`, the right half from `R`.
// (A 3/4 view of a hat shows the side of it on one side and the front or back on the other.)
function morph(L, R) {
  const ext = (v, dy) => { const y = Math.round(v.ay) + dy; if (y < 0 || y >= v.b.h) return null; let lo = -1, hi = -1;
    for (let x = 0; x < v.b.w; x++) if ((v.b.px[y * v.b.w + x] >>> 24) > 127) { if (lo < 0) lo = x; hi = x; }
    return lo < 0 ? null : { lo: lo - Math.round(v.ax), hi: hi - Math.round(v.ax), y }; };
  const dys = []; for (let dy = -Math.max(Math.round(L.ay), Math.round(R.ay)) - 2; dy <= Math.max(L.b.h, R.b.h); dy++) dys.push(dy);
  const rows = dys.map((dy) => { const a = ext(L, dy), c = ext(R, dy); if (!a && !c) return null;
    const lo = a && c ? Math.round((a.lo + c.lo) / 2) : (a || c).lo, hi = a && c ? Math.round((a.hi + c.hi) / 2) : (a || c).hi; return { dy, a, c, lo, hi }; });
  const real = rows.filter(Boolean), minDy = Math.min(...real.map((r) => r.dy)), maxDy = Math.max(...real.map((r) => r.dy));
  const minX = Math.min(...real.map((r) => r.lo)), maxX = Math.max(...real.map((r) => r.hi));
  const o = new P.Buf(maxX - minX + 1, maxDy - minDy + 1);
  for (const r of real) for (let x = r.lo; x <= r.hi; x++) {
    const t = (x - r.lo + 0.5) / (r.hi - r.lo + 1), useL = (t < 0.5 && r.a) || !r.c, v = useL ? L : R, e = useL ? r.a : r.c;
    const sx = e.lo + Math.min(Math.floor(t * (e.hi - e.lo + 1)), e.hi - e.lo) + Math.round(v.ax);
    o.px[(r.dy - minDy) * o.w + (x - minX)] = v.b.px[e.y * v.b.w + sx];
  }
  return { b: o, ax: -minX + (L.ax % 1 ? 0 : 0), ay: -minDy };
}
function encode(v) {
  const { b } = v, pal = {}, rows = []; let n = 0;
  for (let y = 0; y < b.h; y++) {
    let r = '';
    for (let x = 0; x < b.w; x++) {
      const px = b.px[y * b.w + x];
      if ((px >>> 24) < 128) { r += '.'; continue; }
      const key = px & 0xffffff; if (!(key in pal)) pal[key] = CH[n++];
      r += pal[key];
    }
    rows.push(r);
  }
  const colors = {}; for (const [px, c] of Object.entries(pal)) { const n2 = +px; colors[c] = [n2 & 255, (n2 >> 8) & 255, (n2 >> 16) & 255]; }
  return { w: b.w, h: b.h, ax: +v.ax.toFixed(1), ay: +v.ay.toFixed(1), pal: colors, rows };
}
const out = [], prev = [];
for (const h of HATS) {
  const side = view(h, 'side'), front = view(h, 'front', side.palette), back = view(h, 'back', side.palette);
  const qf = morph(side, front), qb = morph(back, side);   // qf: side on the left, front on the right. qb: back on the left, side on the right.
  const V = { side, front, back, qf, qb };
  P.save(P.sheet(Object.entries(V).map(([n, v]) => ({ buf: v.b, label: `${h.id} ${n}` })), { cols: 5, scale: 6, gap: 4 }), `${ROOT}/assets/cosmetics/hats/${h.id}.png`);
  out.push({ id: h.id, name: h.name, rarity: h.rarity, views: Object.fromEntries(Object.entries(V).map(([n, v]) => [n, encode(v)])) });
  for (const [n, v] of Object.entries(V)) prev.push({ buf: v.b, label: `${h.id} ${n}` });
}
const js = `// GENERATED by tools/cosmetics/make_hats.js from the reference sheets in tools/cosmetics/reference/. Do not edit by hand; change the tool and run it again.
// One entry per hat, with 5 views (all facing right): side, front, back, and the in-between views qf (front 3/4) and qb (back 3/4).
// view.rows: the sprite, one string per pixel row ('.' = clear, a letter = a colour of view.pal).
// view.(ax, ay) = the pixel of the sprite that sits on the CENTRE of the stickman's head (his head is a circle of radius 5 at 1x).
export const HAT_DATA = ${JSON.stringify(out)};
`;
fs.mkdirSync(`${ROOT}/src/cosmetics`, { recursive: true });
fs.writeFileSync(`${ROOT}/src/cosmetics/hatData.js`, js);
P.save(P.sheet(prev, { cols: 5, scale: 5, gap: 4 }), `${CUT}/_hats_game_px.png`);
console.log(out.map((o) => `${o.id}: ` + Object.entries(o.views).map(([n, v]) => `${n} ${v.w}x${v.h}`).join('  ')).join('\n'));
