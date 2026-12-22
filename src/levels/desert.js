// The desert stage is drawn by code at the exact size of the screen (landscape only), so nothing is mirrored and nothing extra is shown.
// Low-poly look: every shape is a few flat faces with straight edges, light from the top left, one short palette.
// The scene is anchored to the bottom (horizon 91px above it, the floor you walk on 80px above it), so a wider or taller
// screen just gets more of the same: more mountains, more clouds, more sand.
// Needs the pixel helper (vendor/pixel.js) loaded as the global P.
const P = globalThis.P;
const A = (c) => [c[0], c[1], c[2], 255];

// ---- palette ----
const SKY_STOPS = [[0, [36, 108, 184]], [0.45, [78, 152, 212]], [0.8, [150, 202, 236]], [1, [200, 228, 244]]];
const CL = [[252, 253, 255], [208, 226, 242], [170, 200, 226]];                                          // clouds: lit, facet, underside
const FAR_L = [150, 184, 214], FAR_M = [118, 156, 196], FAR_D = [96, 132, 172];                          // distant blue range
const R_L = [224, 172, 128], M2 = [198, 142, 104], R_M = [184, 126, 92], R_D = [128, 84, 68], R_X = [96, 62, 56], INK = [66, 42, 42];
const ROCK_TONES = [R_X, R_D, R_M, M2, R_L];                                                              // dark -> light, shared by mountains and rocks
const FAR_TONES = [FAR_D, FAR_M, FAR_M, FAR_L, FAR_L];
const G = [[240, 192, 142], [228, 170, 114], [214, 142, 86], [202, 126, 76], [190, 110, 68]];            // ground, horizon -> near
const SHADOW = [104, 56, 44];                                                                           // shadow thrown on the sand
export const HORIZON_ABOVE_BOTTOM = 91;
const CLOUDS = false;                                                                                      // clouds are switched off for now; set to true to bring them (and the thin wisps) back

export function buildDesert(W, H, gy, { sky = true, below = 0 } = {}) {      // sky:false leaves the sky clear, so clouds can drift between the sky and the mountains
  const HZ = H - HORIZON_ABOVE_BOTTOM;
  H += below;                                                // more ground under the screen, for a camera that sits lower (touch screens)
  const GH = H - HZ;
  const bg = new P.Buf(W, H);
  let seed = 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const reseed = (v) => { seed = (Math.abs(Math.round(v)) * 977 + 11) % 2147483647 || 11; };
  const poly = (b, pts, c) => b.poly(pts, A(c));
  const local = (x0, y0, w, h) => { const b = new P.Buf(Math.max(1, w), Math.max(1, h)); b.ox = x0; b.oy = y0; return b; };
  const sameCol = (v, c) => (v & 255) === c[0] && ((v >>> 8) & 255) === c[1] && ((v >>> 16) & 255) === c[2];
  const solid = (b, x, y) => (b.get(x, y) >>> 24) > 0;
  // copy a local buffer onto the scene; with ink, a one pixel outline goes around it
  function flatten(L, ink = 2, skipShadowBottom = false) {                                              // ink = outline thickness in pixels (0 = none)
    const n = ink === true ? 1 : ink | 0;
    for (let y = L.oy - n; y < L.oy + L.h + n; y++) for (let x = L.ox - n; x < L.ox + L.w + n; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (solid(L, x, y)) { bg.pset(x, y, L.get(x, y)); continue; }
      let near = false;
      for (let dy = -n; dy <= n && !near; dy++) for (let dx = -n; dx <= n; dx++) if (Math.abs(dx) + Math.abs(dy) <= n && (dx || dy) && solid(L, x + dx, y + dy)) { near = true; break; }
      if (near && skipShadowBottom && solid(L, x, y - 1) && sameCol(bg.get(x, y), SHADOW)) continue;   // rock sits in its own shadow there: no outline needed
      if (near) bg.pset(x, y, A(INK));
    }
  }

  // ================= sky: smooth blend, ordered dither between 10 close blues =================
  const lerpSky = (t) => { let i = 0; while (i < SKY_STOPS.length - 2 && t > SKY_STOPS[i + 1][0]) i++; const [t0, c0] = SKY_STOPS[i], [t1, c1] = SKY_STOPS[i + 1], u = (t - t0) / (t1 - t0); return c0.map((v, k) => v + (c1[k] - v) * u); };
  const LV = 10, SKYL = Array.from({ length: LV }, (_, k) => lerpSky(k / (LV - 1)).map(Math.round));
  const BAY = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  for (let y = 0; y <= HZ && sky; y++) for (let x = 0; x < W; x++) {
    const f = (y / HZ) * (LV - 1), k = Math.min(LV - 1, Math.floor(f)), fr = f - k;
    bg.pset(x, y, A(k < LV - 1 && fr > (BAY[y % 4][x % 4] + 0.5) / 16 ? SKYL[k + 1] : SKYL[k]));
  }

  // ================= clouds: low-poly. Flat bottom, an angular top of a few straight facets, lit top left, bluish underside =================
  const cy = (y) => HZ - (179 - y);                                          // v5 heights were drawn for a horizon at 179
  function cloud(x0, base, w, h, n, sd) {
    reseed(sd);
    const top = [];
    for (let i = 0; i <= n; i++) { const t = i / n, hump = Math.sin(t * Math.PI) ** 0.7, j = i % 2 ? 0.55 + 0.45 * rnd() : 0.9 + 0.1 * rnd(); top.push([x0 + t * w, base - Math.max(2, h * hump * j)]); }
    poly(bg, [[x0, base], ...top, [x0 + w, base]], CL[0]);
    poly(bg, [[x0 + w * 0.03, base - 2], [x0 + w * 0.5, base - 3 - h * 0.1], [x0 + w * 0.97, base - 2], [x0 + w * 0.97, base], [x0 + w * 0.03, base]], CL[1]);
    for (let i = 1; i < top.length - 1; i += 2) {                            // one shaded facet on the right of each hump
      const [px, py] = top[i], [nx, ny] = top[i + 1];
      poly(bg, [[px, py], [nx, ny], [nx, ny + (base - ny) * 0.55], [px + (nx - px) * 0.3, py + (base - py) * 0.5]], CL[1]);
    }
    poly(bg, [[x0 + w * 0.05, base - 1], [x0 + w * 0.95, base - 1], [x0 + w * 0.9, base], [x0 + w * 0.1, base]], CL[2]);
  }
  function wisp(x, y, w) { poly(bg, [[x, y + 1], [x + w * 0.25, y - 1], [x + w, y - 1], [x + w * 0.75, y + 1]], CL[0]); }
  if (CLOUDS) {
  // first 480 px: the original arrangement
  [[6, 44, 78, 22, 6, 1], [130, 48, 42, 13, 4, 2], [30, 88, 124, 40, 8, 3], [326, 74, 60, 14, 4, 4], [358, 100, 120, 44, 8, 5], [404, 112, 74, 10, 5, 6]].forEach(([x, y, w, h, n, sd]) => cloud(x, cy(y), w, h, n, sd));
  [[176, 101, 56], [300, 119, 70], [380, 129, 80], [210, 125, 50], [20, 61, 34], [110, 113, 40], [260, 81, 36]].forEach(([x, y, w]) => wisp(x, cy(y), w));
  // wider screens: another arrangement for every extra 480 px, never a mirror
  for (let k = 1; k * 480 < W + 120; k++) {
    const o = k * 480;
    [[12, 40, 70, 20, 6, 11], [74, 92, 112, 38, 8, 12], [196, 56, 66, 16, 5, 13], [262, 108, 78, 12, 5, 14], [352, 46, 96, 28, 7, 15], [400, 84, 56, 12, 4, 16]].forEach(([x, y, w, h, n, sd]) => cloud(o + x, cy(y), w, h, n, sd + k * 10));
    [[30, 104, 60], [150, 122, 70], [240, 78, 44], [330, 130, 76], [60, 66, 36]].forEach(([x, y, w]) => wisp(o + x, cy(y), w));
  }
  }

  // ================= faceted rock: the silhouette is split into straight-edged faces (a stretched Voronoi), one flat tone each =================
  function facets(sil, spacing, sd, o = {}) {
    const { theta = 0.55, stretch = 2.3, bias = 0, tones = ROCK_TONES, ink = 2, maxSeeds = 600, dark = 0, shadowBottom = false } = o;
    reseed(sd);
    const xs = sil.map((p) => p[0]), ys = sil.map((p) => p[1]);
    const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(W - 1, Math.ceil(Math.max(...xs)));
    const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)));
    const L = local(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    poly(L, sil, tones[2]);
    const seeds = [];
    for (let n = 0; n < 5000 && seeds.length < maxSeeds; n++) {
      const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
      if (!solid(L, Math.round(x), Math.round(y)) && n % 5) continue;
      if (seeds.every(([sx, sy]) => (sx - x) ** 2 + (sy - y) ** 2 > spacing * spacing)) seeds.push([x, y]);
    }
    if (!seeds.length) seeds.push([(x0 + x1) / 2, (y0 + y1) / 2]);
    const c = Math.cos(theta), s = Math.sin(theta), cell = new Int16Array(L.w * L.h).fill(-1);
    const at = (x, y) => (x < x0 || y < y0 || x > x1 || y > y1 ? -1 : cell[(y - y0) * L.w + (x - x0)]);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!solid(L, x, y)) continue;
      let best = 1e9, bi = 0;
      for (let i = 0; i < seeds.length; i++) { const dx = x - seeds[i][0], dy = y - seeds[i][1], u = (dx * c - dy * s) / stretch, v = dx * s + dy * c, d = u * u + v * v; if (d < best) { best = d; bi = i; } }
      cell[(y - y0) * L.w + (x - x0)] = bi;
    }
    const ph = rnd() * 6, bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
    const tone = seeds.map(([sx, sy]) => { const g = 0.62 * (1 - (sx - x0) / bw) + 0.38 * (1 - (sy - y0) / bh); const v = g * 0.9 + 0.32 * Math.sin(sx * 0.11 + sy * 0.07 + ph) + (rnd() - 0.5) * 0.18 + bias - dark * Math.max(0, (sx - x0) / bw - 0.3) * 1.6 - dark * Math.max(0, (sy - y0) / bh - 0.55) * 0.8; return Math.max(0, Math.min(4, Math.floor(v * 4.6 + 0.6))); });
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = at(x, y); if (i < 0) continue;
      let t = tone[i];
      const r = at(x + 1, y), d = at(x, y + 1);
      if ((r >= 0 && r !== i) || (d >= 0 && d !== i)) { const o2 = r >= 0 && r !== i ? tone[r] : tone[d]; if (Math.abs(t - o2) >= 2) t = Math.max(0, Math.min(t, o2) - 1); }     // a darker line between two faces that differ a lot
      L.pset(x, y, A(tones[t]));
    }
    flatten(L, ink, shadowBottom);
  }

  // ================= mountains: faceted piles on the horizon (the cliff hugs the left edge, the pile hugs the right edge, mesas fill the gap) =================
  const off = HZ - 179;                                                      // v5 shapes were drawn for a horizon at 179
  const sh = (pts, dx = 0) => pts.map(([x, y]) => [x + dx, y + off]);
  const farRange = (x0, x1, sd) => {                                         // pale blue ranges far behind, across the whole width
    reseed(sd); const pts = [[x0, 180]]; let x = x0;
    while (x < x1) { x += 22 + rnd() * 26; pts.push([Math.min(x, x1), 156 + rnd() * 22]); }
    pts.push([x1, 180]); facets(sh(pts), 11, sd, { tones: FAR_TONES, ink: 0, stretch: 1.8 });
  };
  farRange(-10, W + 10, 21);
  const mesa = (x, w, h, sd) => { reseed(sd); const j = () => (rnd() - 0.5) * 0.12 * h; facets(sh([[x, 180], [x + w * 0.1, 180 - h * 0.45 + j()], [x + w * 0.3, 180 - h * 0.82 + j()], [x + w * 0.55, 180 - h + j()], [x + w * 0.78, 180 - h * 0.7 + j()], [x + w * 0.92, 180 - h * 0.3 + j()], [x + w, 180]]), Math.max(7, h * 0.55), sd); };
  const gapA = 150, gapB = W - 140;                                          // free stretch between the cliff and the right pile
  mesa(108, 70, 14, 9);                                                      // small mound under the cliff
  if (gapB - gapA > 200) { let x = 226; for (let i = 0; x < gapB - 60; i++) { const w = 90 + ((i * 37) % 36), h = 16 + ((i * 11) % 14); mesa(x, w, h, 5 + i); x += w + 8 + ((i * 13) % 22); } }
  else mesa(232, 104, 17, 5);
  facets(sh([[0, 110], [14, 104], [30, 100], [46, 106], [56, 120], [70, 126], [84, 138], [98, 148], [114, 158], [130, 168], [148, 176], [154, 180], [0, 180]]), 26, 3);                                                  // the big cliff
  facets(sh([[352, 180], [366, 171], [384, 165], [398, 167], [410, 158], [426, 150], [442, 142], [458, 134], [470, 130], [480, 134], [480, 180]], W - 480), 22, 13);                               // the pile on the right

  // ================= ground: one plain from the horizon to the bottom (no ground line), flat strips and patches that widen toward you =================
  const GE = [0, 5, 19, 43, 67].map((o) => HZ + o), JA = 4, SEG = 44, NS = Math.ceil(W / SEG) + 2;
  reseed(77);
  const jag = GE.map((_, k) => (k ? Array.from({ length: NS }, () => (rnd() - 0.5) * 2 * JA) : null));
  const edgeY = (k, x) => { const t = x / SEG, i = Math.floor(t), u = t - i; return GE[k] + jag[k][i] * (1 - u) + jag[k][i + 1] * u; };
  for (let y = HZ; y < H; y++) for (let x = 0; x < W; x++) { let i = 0; while (i < 4 && y >= edgeY(i + 1, x)) i++; bg.pset(x, y, A(G[i])); }
  const areaK = W / 480;
  for (let n = 0; n < Math.round(44 * areaK); n++) {
    const y = HZ + 6 + Math.floor(rnd() * (GH - 14)), k = (y - HZ) / GH, w = 16 + k * 70 * (0.5 + rnd()), h = 2 + k * 6 * (0.6 + rnd()), x = Math.floor(rnd() * (W + 40)) - 20;
    let i = 0; while (i < 4 && y >= GE[i + 1]) i++;
    const c = rnd() < 0.55 ? G[Math.max(0, i - 1)] : G[Math.min(4, i + 1)], sk = Math.round((rnd() - 0.5) * 4);
    poly(bg, [[x - w / 2, y], [x + w * 0.45, y + sk], [x + w / 2, y + h], [x - w * 0.4, y + h - sk]], c);
  }

  const mtn = new Set([...ROCK_TONES, INK].map((c) => P.col(c)));                                 // outline only the open horizon: not where a mountain stands on it
  for (let x = 0; x < W; x++) { if (mtn.has(bg.get(x, HZ - 2))) continue; bg.pset(x, HZ - 1, A(INK)); bg.pset(x, HZ, A(INK)); }

  // ================= rocks: same faces and palette as the mountains, each throws a flat shadow to the right =================
  const rocks = [];
  for (let tries = 0; tries < 4000 && rocks.length < Math.round(30 * areaK); tries++) {
    const y = HZ + 3 + rnd() * (GH - 8), k = (y - HZ) / GH, w = Math.round(6 + 34 * k * (0.45 + 0.9 * rnd())), h = Math.max(3, Math.round(w * (0.42 + 0.2 * rnd()))), x = rnd() * W;
    if (y > gy - 3 && y - h < gy + 3) continue;                                              // keep the line you walk on clear
    if (rocks.some((r) => Math.abs(r.x - x) < (r.w + w) * 0.5 && Math.abs(r.y - y) < (r.h + h) * 0.6)) continue;
    rocks.push({ x, y: Math.round(y), w, h });
  }
  rocks.sort((a, b) => a.y - b.y);
  for (const { x: cx, y: base, w, h } of rocks) {
    reseed(cx * 7 + base * 13);
    const j = () => (rnd() - 0.5) * 0.16, p = (a, b) => [cx + w * (a + j()), base - h * Math.max(0, b + j())];
    const sil = [[cx - w * 0.5, base], p(-0.5, 0.32), p(-0.22, 0.8), p(0.04, 1), p(0.34, 0.84), p(0.5, 0.34), [cx + w * 0.5, base]];
    poly(bg, [[cx - w * 0.3, base], [cx + w * 0.5, base], [cx + w * 1.25, base + h * 0.34], [cx - w * 0.02, base + h * 0.34]], SHADOW);   // thrown shadow
    facets(sil, Math.max(3, w * 0.42), cx + base * 3, { theta: 0.9, stretch: 1.4, bias: 0.15, dark: 0.55, shadowBottom: true, maxSeeds: 3, ink: w < 10 ? 1 : 2 });
  }
  for (let n = 0; n < Math.round(60 * areaK); n++) {                                     // pebbles: tiny two-face wedges
    const y = HZ + 6 + Math.floor(rnd() * (GH - 12)), x = Math.floor(rnd() * W), k = (y - HZ) / GH, w = 3 + Math.floor(k * 4), h = 2 + Math.floor(k * 2);
    if (y > gy - 3 && y < gy + 3) continue;
    poly(bg, [[x, y + h], [x + w * 0.45, y], [x + w * 0.55, y + h]], R_L); poly(bg, [[x + w * 0.45, y], [x + w, y + h], [x + w * 0.55, y + h]], R_D);
    for (let i = 1; i <= w; i++) bg.pset(x + i, y + h, A(SHADOW));
  }
  return bg;
}
