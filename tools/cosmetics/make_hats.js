// Draws the hats straight onto the game's pixel grid (no resizing of the reference art: at 10 to 20 px that only gives mush) and writes:
//   assets/cosmetics/hats/<id>.png   a sheet of the five views, for looking at
//   src/cosmetics/hatData.js         the sprites as plain data (what the game reads)
// Run: node tools/cosmetics/make_hats.js      (needs the codixel pixel core: set CODIXEL_CORE to its core/pixel.js if it is not found)
// The designs follow the reference sheets in tools/cosmetics/reference/ (front / side / back of each hat).
// Coordinates: the stickman's head is a circle of radius 5 centred on (0, 0); y points down, so the top of the head is y = -5.
// A hat is a few shapes painted with a 4-step colour ramp (light, base, shade, dark) lit from the top left, then outlined.
// Views: side (facing right), front, back; the in-between views (qf, qb) are blended from them.
const fs = require('fs'), path = require('path');
const CORE = process.env.CODIXEL_CORE || fs.readdirSync('/root/.claude/skills/synced').map((d) => `/root/.claude/skills/synced/${d}/codixel/core/pixel.js`).find((f) => fs.existsSync(f));
const P = require(CORE);
const ROOT = path.join(__dirname, '..', '..'), CH = 'abcdefghijklmnopqrstuvwxyz';
const W = 56, H = 48, OX = 28, OY = 32;                       // drawing canvas; (OX, OY) is the head centre

// ---------------------------------------------------------------- colours
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
/** [light, base, shade, dark] from one base colour: the light end shifts warm, the dark end cool */
const ramp = (base) => [mix(base, [255, 244, 206], 0.42), base, mix(base, [58, 40, 120], 0.34), mix(base, [26, 14, 58], 0.62)].map((c) => P.rgb(...c));
const C = (r, g, b) => P.rgb(r, g, b);

// ---------------------------------------------------------------- shapes (tests on head coordinates) and light (0 = lit .. 1 = shade)
const ell = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const rect = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const poly = (pts) => (x, y) => { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) on = !on; } return on; };
const and = (...f) => (x, y) => f.every((g) => g(x, y));
const sub = (a, b) => (x, y) => a(x, y) && !b(x, y);
const or = (...f) => (x, y) => f.some((g) => g(x, y));
const mirror = (pts) => pts.map(([x, y]) => [-x, y]);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const dome = (cx, cy, rx, ry) => (x, y) => clamp01((((x - cx) / rx) * 0.5 + ((y - cy) / ry) * 0.72) * 0.5 + 0.5);
const flatY = (y0, y1) => (x, y) => clamp01((y - y0) / (y1 - y0));
const flatX = (x0, x1) => (x, y) => clamp01((x - x0) / (x1 - x0));
const lit = (l) => (l < 0.3 ? 0 : l < 0.68 ? 1 : l < 0.92 ? 2 : 3);

class Canvas {
  constructor() { this.b = new P.Buf(W, H); }
  paint(test, rp, light = () => 0.45) {
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = i + 0.5 - OX, y = j + 0.5 - OY; if (test(x, y)) this.b.px[j * W + i] = rp[lit(light(x, y))]; }
  }
  /** one pixel: the one that contains the point (x, y) */
  dot(x, y, col) { this.b.px[(Math.floor(y + OY)) * W + Math.floor(x + OX)] = col; }
  /** a 1 px line between points (head coordinates) */
  stroke(pts, col) {
    for (let k = 0; k + 1 < pts.length; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2);
      for (let s = 0; s <= n; s++) { const t = s / n; this.dot(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, col); }
    }
  }
  /** a hand-drawn sprite: one string per row, a letter per pixel ('.' = clear, a key of `pal` = a colour), centred on the head, its top row at y = y0 */
  pix(rows, pal, y0) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') this.dot(i - r.length / 2 + 0.5, y0 + j + 0.5, pal[ch]); })); }
  /** keep only the pixels that are already painted (used for stripes and details on a shape) */
  over(test, col, mask = null) { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = i + 0.5 - OX, y = j + 0.5 - OY; if (test(x, y) && (this.b.px[j * W + i] >>> 24) > 127 && (!mask || mask(x, y))) this.b.px[j * W + i] = col; } }
}

// ---------------------------------------------------------------- the hats. Each draws one view (v = 'side' | 'front' | 'back') on canvas c.
const HATS = [];
// lift: how many pixels higher the hat sits than the drawing says (the head circle is only 10 px, so a hat that is meant to sit ON the head has to be raised)
const LIFT = { cap: 2, hardhat: 3, chef: 2, cowboy: 3, pirate: 3, kasa: 3, military: 3 };
const hat = (id, name, rarity, outline, draw, raw = false) => HATS.push({ id, name, rarity, outline, draw, lift: LIFT[id] || 0, raw });      // raw: drawn pixel by pixel, no automatic outline

hat('cap', 'BASEBALL CAP', 'COMMON', [18, 26, 70], (c, v) => {
  const blue = ramp([44, 92, 178]), white = ramp([240, 244, 250]), red = ramp([208, 56, 56]);
  const body = and(ell(0, -0.4, 5.9, 5.9), (x, y) => y <= 0.6), L = dome(0, -0.4, 5.9, 5.9);
  c.paint(body, blue, L);
  if (v === 'side') {
    c.paint(and(body, (x) => x > 1.4), white, L);                                // white front panel
    c.paint(poly([[2.6, -0.6], [10.2, 0.6], [10.4, 2.2], [2.6, 1.8]]), red, flatY(-0.6, 2.2));        // the visor
    c.dot(-0.5, -6.4, blue[0]);
  } else if (v === 'front') {
    c.paint(and(body, rect(-3.2, -9, 3.2, 9)), white, L);                         // white front panel with a small logo
    c.over(rect(-1.2, -3.6, 1.2, -1.2), red[1]); c.over(rect(-0.2, -3, 0.2, -1.8), white[0]);
    c.paint(rect(-5.4, 0.2, 5.4, 2), red, flatY(0.2, 2));                          // the visor, seen head on
  } else {
    c.paint(rect(-3.2, -0.1, 3.2, 1.1), blue, () => 0.95);                        // the adjuster gap at the back
    c.over(rect(-2.2, -0.1, 2.2, 0.4), blue[0]);
    c.dot(-0.5, -6.4, blue[0]);
  }
});

hat('hardhat', 'HARD HAT', 'COMMON', [96, 50, 8], (c, v) => {
  const y = ramp([250, 196, 36]), body = and(ell(0, -1, 6.3, 6), (x, yy) => yy <= 1), L = dome(0, -1, 6.3, 6);
  c.paint(body, y, L);
  if (v === 'side') {
    c.paint(rect(-3.6, -6.6, 4.2, -5.2), y.map((_, i) => y[Math.max(0, i - 1)]), () => 0.5);    // the ridge along the top
    c.paint(poly([[-6.6, 0.2], [10.6, 0.5], [10.6, 2.1], [-6.6, 2.1]]), y, flatY(0.2, 2.1));    // brim, longer at the front
  } else {
    c.paint(rect(-1.2, -7.2, 1.2, 0.4), y, () => 0.12); c.over(rect(-1.2, -7.2, -0.6, 0), y[0]);    // the ridge, head on
    c.paint(rect(-7.2, 0.3, 7.2, 2.1), y, flatY(0.3, 2.1));
  }
});

hat('chef', 'CHEF HAT', 'COMMON', [96, 96, 122], (c, v) => {
  const w = ramp([248, 248, 252]), puff = or(ell(0, -6.6, 4.4, 3.3), ell(-3.6, -5.2, 2.7, 3), ell(3.6, -5.2, 2.7, 3));
  c.paint(puff, w, dome(0, -6, 6, 4));
  c.paint(rect(-5.2, -3.4, 5.2, -0.2), w, flatX(-5.2, 5.2));
  const lines = v === 'side' ? [-2, 1] : [-3, 0, 3];
  for (const x of lines) c.over(rect(x - 0.5, -9.5, x + 0.5, -0.5), w[2], (px, py) => py > -3.4 || py < -5);   // pleats
  c.over(rect(-5.2, -3.5, 5.2, -3.4), w[2]);                                        // where the puff meets the band
});

hat('cowboy', 'COWBOY HAT', 'RARE', [58, 32, 16], (c, v) => {
  const b = ramp([158, 100, 52]), band = ramp([92, 52, 30]);
  c.paint(ell(0, -0.6, 9.4, 2.4), b, flatY(-3, 1.8));                               // brim
  if (v === 'side') { c.paint(poly([[6, -1.2], [10.6, -3.4], [11, -1.4], [8.2, 0.4]]), b, flatY(-3.4, 0.4)); }       // the front of the brim curls up
  else { c.paint(poly([[-9.6, -0.6], [-8.2, -3.4], [-6.8, -1.2]]), b, flatY(-3.4, -0.6)); c.paint(poly([[9.6, -0.6], [8.2, -3.4], [6.8, -1.2]]), b, flatY(-3.4, -0.6)); }
  const crown = and(ell(0, -3.8, 4.6, 3.9), (x, y) => y <= -0.4);
  c.paint(crown, b, dome(0, -3.8, 4.6, 3.9));
  c.over(rect(-6, -2.8, 6, -1.2), band[1], (x, y) => crown(x, y) || true);
  c.paint(and(crown, rect(-6, -2.8, 6, -1.2)), band, flatY(-2.8, -1.2));
  c.paint(rect(-0.9, -7.6, 0.9, -6.4), b, () => 0.9);                                // the crease on top of the crown
});

hat('tophat', 'TOP HAT', 'RARE', [14, 12, 22], (c, v) => {
  const k = ramp([66, 66, 82]), red = ramp([186, 44, 58]);
  c.paint(ell(0, -1.8, 7, 1.9), k, flatY(-3.7, 0));
  const crown = and(rect(-3.8, -11.6, 3.8, -1.7));
  c.paint(crown, k, flatX(-3.8, 3.8));
  c.paint(ell(0, -11.4, 3.8, 1), k, () => 0.05);                                       // the flat top, catching the light
  c.paint(rect(-3.8, -4.9, 3.8, -3.2), red, flatY(-4.9, -3.2));                          // the band
  c.paint(ell(0, -1.9, 3.8, 0.6), k, () => 0.95);                                       // shadow where the crown meets the brim
});

hat('hachi', 'HACHIMAKI', 'RARE', [60, 8, 14], (c, v) => {
  const r = ramp([214, 38, 52]), w = ramp([250, 250, 252]);
  const band = and((x, y) => x * x + y * y <= 5.85 * 5.85, rect(-9, -3.6, 9, -1));
  c.paint(band, r, dome(0, -2.3, 6, 3));
  if (v === 'side') {
    c.paint(poly([[-5.4, -2.8], [-8, -0.4], [-9.6, 2.8], [-8.2, 3.2], [-6.8, 0.6], [-5, -1.4]]), r, flatY(-2.8, 3.2));     // the two tails of the knot
    c.paint(poly([[-5.4, -2.4], [-9.2, -3.4], [-10.6, -0.6], [-9.2, -0.2], [-8, -2]]), r, flatY(-3.4, 0));
  } else if (v === 'front') {
    c.paint(ell(0, -2.3, 1.5, 1.2), w, () => 0.4); c.paint(ell(0, -2.3, 0.7, 0.6), r, () => 0.4);     // the red sun
  } else {
    c.paint(ell(0, -2.4, 1.9, 1.5), r, dome(0, -2.4, 1.9, 1.5)); c.paint(rect(-0.4, -2.8, 0.4, -2), r, () => 0.95);
    c.paint(poly([[-0.6, -1.4], [-3.4, 2.8], [-2, 3.4], [0.4, 0]]), r, flatY(-1.4, 3.4));
    c.paint(poly([[0.6, -1.4], [3.4, 2.8], [2, 3.4], [-0.4, 0]]), r, flatY(-1.4, 3.4));
  }
});

hat('pirate', 'TRICORN', 'RARE', [24, 14, 10], (c, v) => {
  const b = ramp([84, 54, 38]), gold = C(228, 178, 60), gold2 = C(150, 106, 30);
  const edge = v === 'side' ? [[-9.2, -0.4], [-6, -4.6], [-2, -6.4], [3, -6.4], [6.6, -4.4], [9.8, -0.4]]
    : v === 'front' ? [[-9.4, -1], [-5.6, -5.2], [0, -6.8], [5.6, -5.2], [9.4, -1]] : [[-9.4, -1], [-5.2, -5.2], [0, -6], [5.2, -5.2], [9.4, -1]];
  const lower = v === 'side' ? [[5.4, 0.9], [-5.4, 0.9]] : v === 'front' ? [[4.4, 0.7], [0, 2.4], [-4.4, 0.7]] : [[5.4, 0.7], [-5.4, 0.7]];
  const shape = poly([...edge, ...lower]);
  c.paint(shape, b, dome(0, -3, 10, 5));
  c.stroke(edge, gold); c.stroke(edge.map(([x, y]) => [x, y + 1]), gold2);          // the gold trim, with its shadow underneath
  if (v === 'front') {                                                               // a skull
    for (const [x, y] of [[-1.5, -4.5], [-0.5, -4.5], [0.5, -4.5], [-1.5, -3.5], [-0.5, -3.5], [0.5, -3.5], [-1, -2.5], [0, -2.5]]) c.dot(x, y, C(244, 240, 230));
    c.dot(-1.5, -3.5, C(30, 20, 20)); c.dot(0.5, -3.5, C(30, 20, 20));
  }
});

hat('wizard', 'WIZARD HAT', 'EPIC', [30, 14, 60], (c, v) => {
  const p = ramp([102, 66, 160]), band = ramp([58, 34, 104]), gold = ramp([236, 190, 60]);
  c.paint(ell(0, -1.6, 7.8, 2), p, flatY(-3.6, 0.4));
  const cone = poly([[-4.8, -1.8], [4.8, -1.8], [3.2, -6.6], [1, -9.6], [-2.4, -11.8], [-1.2, -7.6], [-3.2, -4.6]]);
  c.paint(cone, p, flatX(-5, 5));
  c.paint(and(cone, rect(-6, -4, 6, -2.4)), band, flatY(-4, -2.4));
  if (v === 'side') c.paint(rect(1.6, -4, 3.6, -2.4), gold, () => 0.3);
  else if (v === 'front') { c.paint(rect(-1, -4, 1, -2.4), gold, () => 0.3); c.dot(0, -3.2, band[3]); }
});

hat('viking', 'VIKING HELM', 'EPIC', [44, 46, 58], (c, v) => {
  const g = ramp([154, 158, 172]), horn = ramp([238, 228, 190]), rim = ramp([102, 106, 122]);
  const dm = and(ell(0, -1.6, 6.1, 5.3), (x, y) => y <= 1.1);
  c.paint(dm, g, dome(0, -1.6, 6.1, 5.3));
  if (v === 'side') c.paint(poly([[-1.6, -4.4], [2, -5.2], [4.6, -9.6], [3.2, -11.4], [0.6, -7.4], [-2.6, -5.2]]), horn, flatX(-2, 4.6));
  else { const h = [[-4.4, -2.4], [-8.2, -2.8], [-10.4, -8.4], [-8.8, -10.2], [-7.6, -6.2], [-4.2, -4.4]]; c.paint(poly(h), horn, flatY(-10, -2.4)); c.paint(poly(mirror(h)), horn, flatY(-10, -2.4)); }
  c.paint(rect(-6.3, -0.6, 6.3, 1.2), rim, flatY(-0.6, 1.2));
  for (const x of v === 'side' ? [-3.5, 0, 3.5] : [-4, 4]) c.dot(x, 0.2, rim[0]);        // rivets
  if (v === 'front') c.paint(rect(-0.7, 1.2, 0.7, 3.4), g, flatX(-0.7, 0.7));            // the nose guard
  if (v !== 'side') c.over(rect(-0.4, -6.4, 0.4, -0.7), g[2]);                            // the ridge down the middle
});

hat('kasa', 'STRAW KASA', 'EPIC', [96, 62, 24], (c, v) => {
  const s = ramp([222, 182, 108]), hw = v === 'side' ? 8.6 : 9.4;
  const cone = poly([[-hw, 0.4], [hw, 0.4], [0.6, -7]]);
  c.paint(or(cone, ell(0, 0.2, hw, 1.5)), s, flatX(-hw, hw));
  for (const y of [-1.6, -3.6, -5.4]) c.over(rect(-hw, y - 0.5, hw, y + 0.5), s[2]);         // the weave
  c.over(rect(-hw, 1.2, hw, 1.9), s[2], (x, y) => y > 1.1);                                 // the underside of the rim
});

// Round glasses (reference: a glossy dark round frame, clear lenses, thin arms). Worn at EYE level, not on top: no lift.
// Drawn by hand, pixel by pixel (the little shapes only come out clean that way), with no automatic outline: the frame is a dark blue-grey with a lit top left and a shaded bottom right,
// so it still shows up on the black stickman. The lenses are clear (the head shows through) with a white / cyan glint.
const SPECS_PAL = { K: C(58, 60, 96), L: C(132, 136, 182), D: C(26, 26, 48), G: C(255, 255, 255), C: C(170, 236, 255) };
const SPECS = {
  front: ['..LKK...LKK..',
          'KLG..KKLG..KK',
          '.KC..K.KC..K.',
          '.K...D.K...D.',
          '..KDD...KDD..'],
  side:  ['........LK',
          'KKKKKKKKGK',
          'K......K.K',
          'K......K.D',
          '........KD'],
  back:  ['.............',
          '.KK.......KK.',
          '.K.........K.',
          '.D.........D.',
          '.............'],
};
hat('specs', 'ROUND SPECS', 'EPIC', [10, 10, 26], (c, v) => c.pix(SPECS[v], SPECS_PAL, -3), true);

hat('military', 'ARMY HELMET', 'COMMON', [24, 36, 14], (c, v) => {
  const o = ramp([100, 126, 62]), rim = ramp([70, 92, 42]);
  const dm = and(ell(0, -1.6, 6.5, 5.5), (x, y) => y <= 1.3);
  c.paint(dm, o, dome(0, -1.6, 6.5, 5.5));
  for (const [x, y] of [[-3, -4], [-2, -4], [1, -5], [2, -5], [3, -3], [-1, -2], [0, -2], [-4, -1.4]]) c.over(rect(x - 0.5, y - 0.5, x + 0.5, y + 0.5), o[2]);     // camouflage
  c.paint(v === 'side' ? poly([[-7.2, 0.3], [8, 0.5], [8, 2], [-7.2, 2]]) : rect(-7.2, 0.3, 7.2, 2), rim, flatY(0.3, 2));
  if (v === 'side') c.paint(rect(-0.4, 2, 0.4, 5), rim, () => 0.5);                      // chin strap
});

hat('seraph', 'SERAPH CROWN', 'LEGENDARY', [140, 92, 24], (c, v) => {
  const gold = ramp([236, 190, 72]), wing = [C(255, 250, 236), C(248, 232, 196), C(214, 178, 120), C(160, 112, 56)], halo = C(255, 242, 170), halo2 = C(222, 180, 70), jewel = C(90, 230, 220);
  /** a feather: a leaf shape from a pivot, `ang` degrees from straight up (negative = to the left), `len` long */
  const feather = (px, py, ang, len, wid) => { const a = (ang * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a), nx = -dy, ny = dx;
    return poly([[px, py], [px + dx * len * 0.5 + nx * wid, py + dy * len * 0.5 + ny * wid], [px + dx * len, py + dy * len], [px + dx * len * 0.5 - nx * wid, py + dy * len * 0.5 - ny * wid]]); };
  const fan = (s, px, py, angs) => angs.forEach(([ang, len]) => { const f = feather(px, py, s * ang, len, 1.9); c.paint(f, wing, flatY(py - len, py)); c.stroke([[px, py], [px + Math.sin((s * ang * Math.PI) / 180) * len * 0.8, py - Math.cos((s * ang * Math.PI) / 180) * len * 0.8]], wing[2]); });
  if (v === 'side') fan(-1, -3.2, -2.4, [[30, 10.5], [72, 8.5]]);           // one wing, behind the head
  else { fan(-1, -5.4, -2.4, [[30, 11], [74, 9]]); fan(1, 5.4, -2.4, [[30, 11], [74, 9]]); }
  const hw = v === 'side' ? 4.6 : 5.2;
  c.paint(rect(-hw, -3.1, hw, -1.5), gold, flatX(-hw, hw));                                // the crown
  for (const x of v === 'side' ? [-3, 0, 3] : [-3.6, 0, 3.6]) c.paint(poly([[x - 1.3, -3.1], [x + 1.3, -3.1], [x, x === 0 ? -6.8 : -5.4]]), gold, flatX(x - 1.3, x + 1.3));
  if (v !== 'back') c.dot(v === 'side' ? 3.4 : 0, -2.3, jewel);
  c.paint(ell(0, -10.4, v === 'side' ? 4.6 : 5.6, 1.5), [halo, halo, halo2, halo2], flatY(-11.9, -8.9));     // the halo: a flat gold disc seen edge-on
});

// ---------------------------------------------------------------- the five views of each hat
function view(h, name) {
  const c = new Canvas(); h.draw(c, name);
  const bb = P.bounds(c.b);
  let b = P.crop(c.b, bb.x, bb.y, bb.w, bb.h), ax = OX - bb.x, ay = OY - bb.y;
  if (h.raw) ay += h.lift; else { b = P.outline(b, P.rgb(...mix(h.outline, [6, 4, 10], 0.6))); ax += 1; ay += 1 + h.lift; }      // outlines are the hat's darkest colour, pushed nearly to black
  return { b, ax, ay };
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
  return { b: dropSpecks(o), ax: -minX, ay: -minDy };
}
/** remove little loose bits (groups of fewer than 5 pixels): the blend of two views can leave a few */
function dropSpecks(b) {
  const seen = new Uint8Array(b.w * b.h), on = (i) => (b.px[i] >>> 24) > 127;
  for (let i0 = 0; i0 < b.px.length; i0++) {
    if (seen[i0] || !on(i0)) continue;
    const stack = [i0], comp = []; seen[i0] = 1;
    while (stack.length) { const i = stack.pop(); comp.push(i); const x = i % b.w, y = (i - x) / b.w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h) continue; const j = ny * b.w + nx; if (!seen[j] && on(j)) { seen[j] = 1; stack.push(j); } } }
    if (comp.length < 5) for (const i of comp) b.px[i] = 0;
  }
  return b;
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
  const side = view(h, 'side'), front = view(h, 'front'), back = view(h, 'back');
  const qf = morph(side, front), qb = morph(back, side);   // qf: side on the left, front on the right. qb: back on the left, side on the right.
  const V = { side, front, back, qf, qb };
  fs.mkdirSync(`${ROOT}/assets/cosmetics/hats`, { recursive: true });
  P.save(P.sheet(Object.entries(V).map(([n, v]) => ({ buf: v.b, label: `${h.id} ${n}` })), { cols: 5, scale: 6, gap: 4 }), `${ROOT}/assets/cosmetics/hats/${h.id}.png`);
  out.push({ id: h.id, name: h.name, rarity: h.rarity, views: Object.fromEntries(Object.entries(V).map(([n, v]) => [n, encode(v)])) });
  for (const [n, v] of Object.entries(V)) prev.push({ buf: v.b, label: `${h.id} ${n}` });
}
const js = `// GENERATED by tools/cosmetics/make_hats.js. Do not edit by hand; change the tool and run it again.
// One entry per hat, with 5 views (all facing right): side, front, back, and the in-between views qf (front 3/4) and qb (back 3/4).
// view.rows: the sprite, one string per pixel row ('.' = clear, a letter = a colour of view.pal).
// view.(ax, ay) = the pixel of the sprite that sits on the CENTRE of the stickman's head (his head is a circle of radius 5 at 1x).
export const HAT_DATA = ${JSON.stringify(out)};
`;
fs.mkdirSync(`${ROOT}/src/cosmetics`, { recursive: true });
fs.writeFileSync(`${ROOT}/src/cosmetics/hatData.js`, js);
P.save(P.sheet(prev, { cols: 5, scale: 5, gap: 4 }), '/tmp/_hats_game_px.png');
console.log(out.map((o) => `${o.id}: ` + Object.entries(o.views).map(([n, v]) => `${n} ${v.w}x${v.h}`).join('  ')).join('\n'));
