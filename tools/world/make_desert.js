/* Draws the desert stage art. Run from the repo root:  node tools/world/make_desert.js   -> assets/world/bg_desert.png
   Edit this script, never the PNG. Uses the pixel-art helper in tools/world/lib/pixel.js.
   480x270, one short palette. Horizon at y=179; the ground is one plain down to the bottom (no ground line), so the
   play floor (y=190) is simply somewhere on the sand. Light comes from the top left. */
const path = require("path");
const P = require("./lib/pixel.js");
const W = 480, H = 270, HZ = 179;                 // horizon at 66% down, like the reference
// ---- short palette from the reference ----
const SKY = [[38,112,186],[56,132,200],[84,158,214],[116,182,228],[160,208,238],[196,226,244]];
const CL = [[252,253,255],[208,226,242],[170,200,226]];
const FARC = [[126,160,198],[154,184,214]];
const R_L = [224,172,128], R_M = [184,126,92], R_D = [128,84,68], R_X = [96,62,56], INK = [66,42,42];
const G = [[240,192,142],[228,170,114],[214,142,86],[202,126,76],[190,110,68]];     // ground bands: horizon -> near
const SH = [170,96,62];                                                            // cast shadow on sand
const A = (c) => [c[0], c[1], c[2], 255];
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; Object.defineProperty(rnd, 'seed', { set(v) { seed = v * 977 + 11; } });
const bg = new P.Buf(W, H);
const layer = () => new P.Buf(W, H);
const alpha = (b, x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : (b.get(x, y) >>> 24);
function flatten(L, ink = true, inkc = INK) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (alpha(L, x, y)) bg.pset(x, y, L.get(x, y));
    else if (ink && (alpha(L, x - 1, y) || alpha(L, x + 1, y) || alpha(L, x, y - 1) || alpha(L, x, y + 1))) bg.pset(x, y, A(inkc));
  }
}
// ---- sky: smooth top-to-horizon blend (ordered dither between 10 close blues) ----
const STOPS = [[0,[36,108,184]],[0.45,[78,152,212]],[0.8,[150,202,236]],[1,[200,228,244]]];
const lerp = (t) => { let i = 0; while (i < STOPS.length - 2 && t > STOPS[i + 1][0]) i++; const [t0, c0] = STOPS[i], [t1, c1] = STOPS[i + 1], u = (t - t0) / (t1 - t0); return c0.map((v, k) => v + (c1[k] - v) * u); };
const LV = 10, SKYL = Array.from({ length: LV }, (_, k) => lerp(k / (LV - 1)).map(Math.round));
const BAY = [[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
for (let y = 0; y < HZ + 1; y++) for (let x = 0; x < W; x++) {
  const f = (y / HZ) * (LV - 1), k = Math.floor(f), fr = f - k;
  const c = (k < LV - 1 && fr > (BAY[y % 4][x % 4] + 0.5) / 16) ? SKYL[k + 1] : SKYL[k];
  bg.pset(x, y, A(c));
}
// ---- clouds: union of ellipses, flat bottom, lit top-left, blue-grey underside ----
function cloud(parts, base) {
  const inU = (x, y) => y <= base && parts.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);
  const x0 = Math.floor(Math.min(...parts.map(c => c[0] - c[2]))), x1 = Math.ceil(Math.max(...parts.map(c => c[0] + c[2])));
  const y0 = Math.floor(Math.min(...parts.map(c => c[1] - c[3])));
  for (let y = y0; y <= base; y++) for (let x = x0; x <= x1; x++) if (inU(x, y)) {
    let c = CL[0];
    if (!inU(x + 2, y + 2) || y >= base - 1) c = CL[1];
    if (y >= base - 1 && ((x + y) % 2 === 0)) c = CL[2];
    if (!inU(x + 1, y + 1) && inU(x - 1, y - 1) && y >= base - 3) c = CL[2];
    bg.pset(x, y, A(c));
  }
}
cloud([[60,76,16,9],[84,70,20,12],[108,72,18,10],[132,77,18,6],[44,80,12,5],[150,80,12,3]], 84);          // big left cumulus
cloud([[394,86,18,9],[418,80,24,13],[444,82,20,11],[466,88,16,7],[372,92,14,5]], 96);                       // big right cumulus
cloud([[420,104,30,5],[452,104,34,4],[360,101,18,3]], 108);                                                 // its low flat layer
cloud([[16,34,14,5],[38,30,16,7],[60,34,14,5],[78,38,10,3]], 42);
cloud([[142,40,12,4],[158,38,14,5]], 44);
cloud([[330,66,22,4],[352,64,16,5]], 70);
function wisp(x, y, w) { for (let i = 0; i < w; i++) { const dy = Math.round(Math.sin(i / w * Math.PI) * -1); bg.pset(x + i, y + dy, A(CL[0])); if (i > 3 && i < w - 3) bg.pset(x + i, y + dy + 1, A(CL[1])); } }
wisp(176, 100, 56); wisp(300, 118, 70); wisp(380, 128, 80); wisp(210, 124, 50); wisp(20, 60, 34); wisp(110, 112, 40); wisp(260, 80, 36);

// ---- rock formations: piles of angular blocks (lit top, lit-ish front, shaded right side) like the reference ----
const M2 = [198,142,104];
function block(L, x, y, w, h, t, sx, dy = 0, front = R_M) {
  const T = [[x, y], [x + w, y + dy], [x + w + sx, y + dy - t], [x + sx, y - t]];
  const F = [[x, y], [x + w, y + dy], [x + w, y + h + dy], [x, y + h]];
  const S = [[x + w, y + dy], [x + w + sx, y + dy - t], [x + w + sx, y + h + dy - t], [x + w, y + h + dy]];
  L.poly(F, A(front)); L.poly(T, A(R_L)); L.poly(S, A(R_D));
  L.line(x, y, x + w, y + dy, A([240,196,152]));                          // bright top edge
  L.line(x + w, y + dy, x + w, y + h + dy, A(R_X));                       // crease between front and shaded side
}
const HAZEC = { light: FARC[1], mid: FARC[0] };
function farRange(pts) { const L = layer(); L.poly([[pts[0][0], HZ + 2], ...pts, [pts[pts.length - 1][0], HZ + 2]], A(FARC[0]));
  for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; if (y1 < y0) L.poly([[x0, y0], [x1, y1], [x1 - 8, HZ + 2], [x0 - 8, HZ + 2]], A(FARC[1])); }
  flatten(L, false); }
farRange([[176,178],[196,171],[214,168],[228,172],[240,178]]);
farRange([[318,178],[340,170],[362,166],[384,162],[404,158],[424,160],[442,166],[460,173],[470,178]]);
// ---- faceted rock: the silhouette is split into angular cut faces (a stretched Voronoi), each face one flat tone.
// Faces toward the top left are lit, faces toward the bottom right are in shade, edges between faces are a darker line.
const TONES = [R_X, R_D, R_M, M2, R_L];
function facets(sil, spacing, sd, theta = 0.55, stretch = 2.3) {
  rnd.seed = sd;
  const xs = sil.map(p => p[0]), ys = sil.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const L = layer(); L.poly(sil, A(R_M));
  const inside = (x, y) => alpha(L, x, y) > 0;
  const seeds = [];
  for (let n = 0; n < 4000 && seeds.length < 90; n++) {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
    if (!inside(Math.round(x), Math.round(y)) && n % 5) continue;
    if (seeds.every(([sx, sy]) => (sx - x) ** 2 + (sy - y) ** 2 > spacing * spacing)) seeds.push([x, y]);
  }
  const c = Math.cos(theta), s = Math.sin(theta);
  const cell = new Int16Array(W * H).fill(-1);
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
    if (x < 0 || x >= W || !inside(x, y)) continue;
    let best = 1e9, bi = 0;
    seeds.forEach(([sx, sy], i) => { const dx = x - sx, dy = y - sy, u = (dx * c - dy * s) / stretch, v = dx * s + dy * c, d = u * u + v * v; if (d < best) { best = d; bi = i; } });
    cell[y * W + x] = bi;
  }
  // one tone per face: lighter toward the top left, with some randomness so the faces differ
  const ph = rnd() * 6;
  const tone = seeds.map(([sx, sy]) => { const g = 0.62 * (1 - (sx - x0) / (x1 - x0)) + 0.38 * (1 - (sy - y0) / (y1 - y0)); const v = g * 0.9 + 0.32 * Math.sin(sx * 0.11 + sy * 0.07 + ph) + (rnd() - 0.5) * 0.18; return Math.max(0, Math.min(4, Math.floor(v * 4.6 + 0.6))); });
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
    const i = cell[y * W + x]; if (i < 0) continue;
    let t = tone[i];
    const r = x + 1 < W ? cell[y * W + x + 1] : i, d = y + 1 < H ? cell[(y + 1) * W + x] : i;
    if ((r >= 0 && r !== i) || (d >= 0 && d !== i)) { const o = r !== i && r >= 0 ? tone[r] : tone[d]; if (Math.abs(t - o) >= 2) t = Math.max(0, Math.min(t, o) - 1); }     // a darker line along the edge between two faces
    L.pset(x, y, A(TONES[t]));
  }
  flatten(L);
}
let sdv = 1; rnd.seed = 0;
facets([[0,110],[14,104],[30,100],[46,106],[56,120],[70,126],[84,138],[98,148],[114,158],[130,168],[148,176],[154,180],[0,180]], 26, 3);
facets([[232,180],[248,170],[262,164],[282,163],[300,166],[318,172],[336,180]], 16, 5);
facets([[108,180],[122,170],[140,166],[160,170],[178,180]], 14, 9);
facets([[352,180],[366,171],[384,165],[398,167],[410,158],[426,150],[442,142],[458,134],[470,130],[480,134],[480,180]], 22, 13);

// ---- the ground: one plain from the horizon to the bottom (no line where the floor is) ----
const GE = [HZ, 184, 198, 222, 246];
for (let y = HZ; y < H; y++) for (let x = 0; x < W; x++) {
  let i = 0; while (i < 4 && y >= GE[i + 1]) i++;
  let c = G[i];
  if (i > 0) { const u = y - GE[i]; if (u === 0 && (x + y) % 2 === 0) c = G[i - 1]; else if (u === 1 && (x + y) % 4 === 0) c = G[i - 1]; }
  bg.pset(x, y, A(c));
}
// pale sand patches and dark ripples, flat shapes
const patch = (cx, cy, rx, ry, c) => { for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) bg.pset(x, y, A(c)); };
patch(380, 262, 70, 5, G[2]); patch(90, 214, 60, 3, G[1]); patch(250, 236, 80, 3, G[2]); patch(440, 196, 36, 2, G[1]); patch(30, 244, 40, 3, G[1]);
for (let n = 0; n < 170; n++) {
  const y = HZ + 3 + Math.floor(rnd() * (H - HZ - 4)), k = (y - HZ) / (H - HZ), x = Math.floor(rnd() * W);
  const len = 3 + Math.floor((0.3 + k) * 14 * (0.4 + rnd())), light = rnd() < 0.5;
  for (let i = 0; i < len; i++) bg.pset(x + i, y, A(light ? G[Math.max(0, Math.floor(k * 3))] : [SH[0] + 8, SH[1] + 6, SH[2] + 4]));
}
// ---- slab rocks: lit top, mid front, dark side, and a shadow thrown to the right ----
function slab(cx, base, w, h) {
  const p = (a, b) => [cx + w * a, base - h * b];
  // cast shadow on the sand (light from the top left)
  for (let y = Math.round(base - h * .08); y <= Math.round(base + h * .22); y++) for (let x = Math.round(cx - w * .35); x <= Math.round(cx + w * .95); x++) {
    const t = (y - (base - h * .08)) / (h * .3);
    if (x > cx - w * .35 + t * w * .4 && x < cx + w * .55 + w * .4 * (1 - Math.abs(t - .3))) bg.pset(x, y, A(SH));
  }
  const L = layer();
  L.poly([p(-.5,0),p(-.5,.38),p(-.28,.72),p(.1,.82),p(.44,.6),p(.5,.35),p(.5,0)], A(R_M));
  L.poly([p(-.5,.38),p(-.28,.72),p(.1,.82),p(.44,.6),p(.1,.52),p(-.35,.34)], A(R_L));          // lit top plane
  L.poly([p(.5,0),p(.5,.35),p(.44,.6),p(.1,.52),p(.16,0)], A(R_D));                              // side in shade
  if (w > 18) { const a = p(-.15,.45), b = p(-.08,.08); L.line(a[0], a[1], b[0], b[1], A(R_X)); }
  if (w > 30) { const a = p(.2,.4), b = p(.27,.05); L.line(a[0], a[1], b[0], b[1], A(R_X)); }
  flatten(L);
}
const rocks = [  // far -> near so the near ones overlap
  [40,182,8,4],[96,183,10,5],[186,182,7,3],[262,183,9,4],[320,182,8,4],[410,184,10,5],[456,183,8,4],[20,186,9,4],
  [70,194,12,6],[150,196,16,8],[222,193,10,5],[300,196,14,7],[374,195,12,6],[470,197,12,6],
  [124,218,14,7],[84,221,10,5],[150,221,30,15],[340,230,16,8],[382,231,40,19],[428,212,16,8],[300,214,12,6],[240,212,8,4],
  [24,246,18,9],[200,248,14,7],[330,252,22,11],
  [62,262,42,18],[100,262,20,9],[14,264,26,12],[424,262,36,14],[466,255,30,16],[250,266,16,7]
];
for (const [x, y, w, h] of rocks) { const k = 1 + Math.max(0, (y - 200) / 160); slab(x, y, Math.round(w * k), Math.round(h * k)); }
// scattered pebbles
for (let n = 0; n < 60; n++) {
  const y = HZ + 5 + Math.floor(rnd() * 84), x = Math.floor(rnd() * W), k = (y - HZ) / (H - HZ), w = 2 + Math.floor(k * 3);
  for (let i = 0; i < w; i++) { bg.pset(x + i, y, A(R_L)); bg.pset(x + i, y + 1, A(R_M)); }
  for (let i = 1; i <= w; i++) bg.pset(x + i, y + 2, A(SH));
}
P.save(bg, path.join(__dirname, "..", "..", "assets", "world", "bg_desert.png"));
console.log(P.colorCount(bg).length, "colors");
