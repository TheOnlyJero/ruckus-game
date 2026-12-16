// Draws the items (secondary-attack props) onto the game's pixel grid and writes:
//   assets/items/<id>.png     a sheet of the held frames, for looking at (the lobby tile shows the same picture)
//   src/items/itemData.js     the sprites as plain data (what the game reads)
// Run: node tools/items/make_items.js      (needs the codixel pixel core only for the preview sheet: set CODIXEL_CORE if it is not found)
// Palette: sampled from the ignited-bomb reference (a 21x16 sprite): outline, white fuse, flame (red / orange / yellow) and a 3-step blue-grey body.
// Each item has `hand` (the frames held in the stickman's hand, 1 sprite pixel = 1 game pixel at match size).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');

const PAL = {
  A: [26, 0, 50],       // outline
  B: [241, 241, 241],   // fuse
  C: [230, 104, 30],    // flame orange
  D: [184, 31, 33],     // flame red
  E: [94, 110, 143],    // body, mid
  F: [195, 207, 223],   // body, light
  G: [252, 223, 57],    // flame yellow
  H: [37, 34, 77],      // body, dark
  I: [143, 157, 184],   // body, between light and mid (smooths the step from the shine to the body)
  // the molotov (sampled from the two bottle references): green glass in 3 tones, a cream label with a red band, a cork, a cloth rag and a grey smoke
  J: [40, 62, 44],      // glass, dark
  K: [78, 108, 66],     // glass, mid
  L: [138, 176, 112],   // glass, light (the shine)
  M: [232, 214, 176],   // label
  N: [178, 130, 84],    // cork
  O: [150, 148, 144],   // rag, light
  Q: [92, 88, 92],      // rag, dark
  // the boomerang, in the colours of a real painted one (the product photo): honey-orange varnished wood in 3 tones, with the tips painted yellow then red
  R: [176, 104, 46],    // wood, dark (the underside)
  S: [228, 154, 72],    // wood, mid
  T: [246, 196, 118],   // wood, light (the top edge)
  U: [224, 56, 30],     // paint, red (the tips)
  V: [250, 200, 48],    // paint, yellow (where the red starts)
  W: [86, 44, 22],      // the boomerang's outline on the wood: a warm dark brown (not the cool purple of the other items: it would look cold on orange wood)
  Y: [210, 134, 60],    // wood grain: a streak a little darker than the mid tone
  Z: [244, 98, 62],     // the red paint's highlight
  P: [188, 38, 24],     // the red paint's shade
  X: [130, 24, 20],     // its outline round the red tips: a deep red
};

// the flame at the end of the fuse: 5x5, three flickering frames ('.' = clear)
const SPARK = [
  ['..D..', '.CGC.', 'DGGGD', '.CGC.', '..D..'],
  ['D...D', '.CGC.', '..G..', '.CGC.', 'D...D'],
  ['.....', '..D..', '.CGC.', '..C..', '.....'],
];

/** a round bomb with body radius R (pixels), a cap and a fuse going up and to the right, ending in flame frame `f` (anchor = the centre of the body) */
function bomb(R, f) {
  const W = Math.ceil(R * 2 + 16), H = Math.ceil(R * 2 + 14), cx = R + 3, cy = H - R - 3;
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const set = (x, y, ch) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; };
  const rx = R * 1.04, ry = R * 0.96;
  // the body: a lit sphere (light from the top left, in front), cut into 4 flat tones, then smoothed so the tones form clean shapes and not speckle
  const tone = Array.from({ length: H }, () => Array(W).fill(null)), L = [-0.38, -0.42, 0.82];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, r2 = u * u + v * v;
    if (r2 > 1) continue;
    const d = Math.max(0, u * L[0] + v * L[1] + Math.sqrt(1 - r2) * L[2]);
    tone[y][x] = d > 0.86 ? 'F' : d > 0.72 ? 'I' : d > 0.4 ? 'E' : 'H';
  }
  const smooth = tone.map((r) => r.slice());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {                           // each pixel takes the most common tone round it (it keeps its own on a tie)
    if (!tone[y][x]) continue;
    const n = {}; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const t = (tone[y + j] || [])[x + i]; if (t) n[t] = (n[t] || 0) + (i === 0 && j === 0 ? 1.5 : 1); }
    smooth[y][x] = Object.keys(n).sort((p, q) => n[q] - n[p])[0];
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (smooth[y][x]) g[y][x] = smooth[y][x];
  // the cap on top, slightly to the right of centre
  const capW = Math.max(3, Math.round(R * 0.62)), capH = Math.max(2, Math.round(R * 0.38)), cxl = Math.round(cx + R * 0.16), cyt = Math.round(cy - ry) - capH + 1;
  for (let j = 0; j < capH; j++) for (let i = 0; i < capW; i++) set(cxl + i, cyt + j, j === 0 ? 'E' : 'H');
  // the fuse: a little staircase up and to the right, then the flame
  const len = Math.max(3, Math.round(R * 0.85)), fx0 = cxl + capW - 1, fy0 = cyt - 1;
  let fx = fx0, fy = fy0;
  for (let k = 0; k < len; k++) { set(fx, fy, 'B'); if (k % 2) fy--; else fx++; }
  const sp = SPARK[f], ox = fx - 1, oy = fy - 3;
  sp.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') set(ox + i, oy + j, ch); }));
  // dark outline round everything that is drawn
  const src = g.map((r) => r.slice());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (src[y][x] !== '.') continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (src[y + dy] || [])[x + dx] && src[y + dy][x + dx] !== '.')) g[y][x] = 'A';
  }
  // crop to what is drawn
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] !== '.') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const rows = g.slice(y0, y1 + 1).map((r) => r.slice(x0, x1 + 1).join(''));
  const used = new Set(rows.join('')); used.delete('.');
  return { w: x1 - x0 + 1, h: y1 - y0 + 1, ax: +(cx - x0).toFixed(1), ay: +(cy - y0).toFixed(1), pal: Object.fromEntries([...used].map((c) => [c, PAL[c]])), rows };
}

/** a bottle lying at 45 degrees, neck up and to the right, a burning rag stuffed in it. S = size (1 = the held size). anchor = the middle of the body */
function bottle(S, f) {
  const s2 = Math.SQRT1_2, L = 19 * S, W = Math.ceil(L * 0.95 + 14 * S), H = Math.ceil(L * 0.95 + 14 * S);
  const bx = 3 + 2 * S, by = H - 3 - 2 * S;                       // where the bottom of the bottle is
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const half = (u) => {                                            // half the width of the bottle at u (from the bottom): round base, straight body, shoulder, neck, lip
    if (u < 0) return -1;
    if (u < 2.6 * S) return Math.sqrt(Math.max(0, (2.5 * S) ** 2 - (2.6 * S - u) ** 2));
    if (u < 9.4 * S) return 2.5 * S;
    if (u < 12 * S) return 2.5 * S - (u - 9.4 * S) / (2.6 * S) * 1.4 * S;
    if (u < 15.6 * S) return 1.1 * S;
    if (u < 16.8 * S) return 1.5 * S;
    return -1;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x + 0.5 - bx, dy = y + 0.5 - by, u = (dx - dy) * s2, v = (dx + dy) * s2;      // u along the bottle, v across it (+ = the lower right side)
    if (Math.abs(v) > half(u)) continue;
    let c = v < -1.4 * S ? 'L' : v > 1.6 * S ? 'J' : 'K';                                        // light from the upper left
    if (u > 3.6 * S && u < 7.8 * S && Math.abs(v) < 2.5 * S) c = u > 5.2 * S && u < 6.2 * S ? 'D' : 'M';       // the label: a cream band with a red stripe
    if (u > 15.6 * S) c = 'N';                                                                    // the cork
    g[y][x] = c;
  }
  const set = (x, y, ch) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; };
  const tip = (u, v) => [Math.round(bx + (u + v) * s2 - 0.5), Math.round(by + (v - u) * s2 - 0.5)];
  // the rag: it comes out of the cork and hangs over to the right
  const [rx, ry] = tip(16.4 * S, 0);
  const rag = [[0, 0, 'O'], [1, 0, 'O'], [1, 1, 'Q'], [2, 1, 'O'], [2, 2, 'Q'], [3, 2, 'Q']].map(([i, j, ch]) => [rx + i, ry + j, ch]);
  rag.forEach(([x, y, ch]) => set(x, y, ch));
  // the flame on top of the rag
  const sp = SPARK[f], ox = rx - 2 + Math.round(S), oy = ry - 3 - Math.round(S);
  sp.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') set(ox + i, oy + j, ch); }));
  const src = g.map((r) => r.slice());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {                                       // dark outline round everything
    if (src[y][x] !== '.') continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (src[y + dy] || [])[x + dx] && src[y + dy][x + dx] !== '.')) g[y][x] = 'A';
  }
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] !== '.') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const rows = g.slice(y0, y1 + 1).map((r) => r.slice(x0, x1 + 1).join(''));
  const used = new Set(rows.join('')); used.delete('.');
  const cu = 6 * S, cx = bx + cu * s2, cy = by - cu * s2;                                          // the middle of the body
  return { w: x1 - x0 + 1, h: y1 - y0 + 1, ax: +(cx - x0).toFixed(1), ay: +(cy - y0).toFixed(1), pal: Object.fromEntries([...used].map((c) => [c, PAL[c]])), rows };
}

/** the boomerang: the silhouette of the pixel-art reference (tools/items/reference/boomerang_pixel.webp, read cell by cell), drawn in the colours of a real painted one:
 *  honey wood in 3 tones (light on the top edge, dark underneath), the tips painted yellow then red, a warm brown outline (deep red round the paint). anchor = the middle (it spins about it) */
const BOOM_ROWS = [".............WWWW..........", "...........WWTTTTW.........", "..........WTTSSSSTW........", "........WWTSYYSSYSTW.......", ".......WWTSYYSSSYYSTW......", "......WWTSYYSRRRSYSSTW.....", "....WWTTSSSRRWWWRSYSSW.....", "...XTTSYSRRWW...WRYSSTW....", "..XVSYSSRWW......WRYSSTW...", ".XZVVSRRW.........WSYSSW...", "XZZUURWW..........WRSSSTX..", "XUUPXX.............WRSSVUX.", "XUPX................WRVVUX.", ".XX..................XZUUPX", "......................XUPPX", ".......................XXX."];
function boomerang() {
  const rows = BOOM_ROWS, w = rows[0].length, h = rows.length, used = new Set(rows.join('')); used.delete('.');
  return { w, h, ax: w / 2, ay: h / 2 + 0.5, pal: Object.fromEntries([...used].map((c) => [c, PAL[c]])), rows };
}

const ITEMS = [
  {
    id: 'bomb', name: 'BOMB', kind: 'SPECIAL',
    hand: [0, 1, 0, 2].map((f) => bomb(3.9, f)),       // flame flicker: 4 steps (0 1 0 2)
    hold: [0, -3],                                     // where the body centre sits relative to the hand, in game pixels (the bomb rests on top of the fist)
  },
  {
    id: 'molotov', name: 'MOLOTOV', kind: 'SPECIAL', backFlip: true, back: [6, -1],
    hand: [0, 1, 0, 2].map((f) => bottle(1, f)),
    hold: [0, -3],
  },
  {
    id: 'boomerang', name: 'BOOMERANG', kind: 'SPECIAL', back: [10, 0],
    hand: [boomerang()],                            // one picture: it does not flicker
    hold: [0, -3],
  },
];

const js = `// GENERATED by tools/items/make_items.js. Do not edit by hand; change the tool and run it again.
// One entry per item: hand = the frames held in the left hand (flicker); hold = [dx, dy] offset of the sprite anchor from the hand.
// view.rows: the sprite, one string per pixel row ('.' = clear, a letter = a colour of view.pal). view.(ax, ay) = the anchor pixel (the centre of the body).
export const ITEM_DATA = ${JSON.stringify(ITEMS)};
`;
fs.mkdirSync(`${ROOT}/src/items`, { recursive: true });
fs.writeFileSync(`${ROOT}/src/items/itemData.js`, js);

// a picture to look at (optional)
try {
  const CORE = process.env.CODIXEL_CORE || fs.readdirSync('/root/.claude/skills/synced').map((d) => `/root/.claude/skills/synced/${d}/codixel/core/pixel.js`).find((f) => fs.existsSync(f));
  const P = require(CORE);
  fs.mkdirSync(`${ROOT}/assets/items`, { recursive: true });
  for (const it of ITEMS) {
    const toBuf = (v) => { const b = new P.Buf(v.w, v.h); v.rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') b.px[y * v.w + x] = P.rgb(...PAL[ch]); })); return b; };
    P.save(P.sheet([...it.hand.map((v, i) => ({ buf: toBuf(v), label: `${it.id} hand ${i}` }))], { cols: 5, scale: 8, gap: 6 }), `${ROOT}/assets/items/${it.id}.png`);
  }
} catch (e) { console.log('(no preview sheet: ' + e.message + ')'); }
console.log(ITEMS.map((it) => `${it.id}: hand ${it.hand[0].w}x${it.hand[0].h}`).join('\n'));
