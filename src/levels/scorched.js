// The scorched plaza stage: dark pillars, lava and fire under a glowing sky. Drawn by code at the exact size of the screen (landscape only), same rules as the desert
// (flat low-poly faces, light from the top left, one short palette). The fire is the only animated part: makeScorchedFire().draw(buf, t) paints it onto a clear layer.
// Needs the pixel helper (vendor/pixel.js) loaded as the global P.
const P = globalThis.P;
const A = (c) => [c[0], c[1], c[2], 255];
const INK = [18, 10, 12], FINK = [124, 43, 22];
const SKY_STOPS = [[0, [31, 30, 33]], [0.3, [59, 44, 43]], [0.55, [136, 68, 52]], [0.78, [244, 141, 93]], [1, [254, 208, 162]]];      // measured from the reference
const PT = [[24, 16, 18], [33, 20, 21], [46, 28, 30], [70, 40, 38], [98, 56, 48]];                 // pillar stone, dark -> light
const PF = [PT[0], PT[1], PT[1], PT[2], PT[2]], PS = [PT[0], PT[0], PT[0], PT[1], PT[1]];          // lit front face, shaded side face
const HAZE = [[150, 75, 56], [176, 88, 60], [204, 108, 70], [232, 134, 88], [250, 168, 118]];
const WISP = [[78, 42, 36], [136, 68, 52], [176, 85, 58], [239, 131, 81], [250, 172, 110]];
const SL = [                                                                                          // floor slabs by distance band, horizon -> near (measured from the reference)
  [[240, 194, 163], [226, 178, 156], [205, 163, 149], [190, 150, 142]],
  [[171, 143, 139], [160, 130, 128], [150, 120, 118], [137, 108, 108]],
  [[158, 124, 122], [146, 114, 112], [134, 104, 102], [122, 92, 92]],
  [[162, 104, 94], [146, 92, 84], [130, 80, 74], [114, 68, 64]]];
const JOINT = [84, 50, 52];
export const FIRE = [[92, 24, 14], [164, 42, 14], [224, 88, 18], [248, 144, 30], [255, 198, 72], [255, 240, 176]];      // ONE ramp for fire and lava (dark red -> near white), sampled from the fire reference
const LAVA = [FIRE[1], FIRE[2], FIRE[3], FIRE[4], FIRE[5]];
export const HORIZON_ABOVE_BOTTOM = 91;

export function buildScorched(W, H, gy, { sky = true, below = 0 } = {}) {      // sky:false leaves the sky (and its glow) clear, so clouds can drift between the sky and the pillars
  const HZ = H - HORIZON_ABOVE_BOTTOM;
  H += below;                                                // more ground under the screen, for a camera that sits lower (touch screens)
  const GH = H - HZ;
  const bg = new P.Buf(W, H);
  let seed = 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const reseed = (v) => { seed = (Math.abs(Math.round(v)) * 977 + 11) % 2147483647 || 11; };
  const ch = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255];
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
  // ================= sky: dark top to a glowing horizon, 10 blended levels with ordered dither =================
  const lerpSky = (t) => { let i = 0; while (i < SKY_STOPS.length - 2 && t > SKY_STOPS[i + 1][0]) i++; const [t0, c0] = SKY_STOPS[i], [t1, c1] = SKY_STOPS[i + 1], u = (t - t0) / (t1 - t0); return c0.map((v, k) => v + (c1[k] - v) * u); };
  const LV = 10, SKYL = Array.from({ length: LV }, (_, k) => lerpSky(k / (LV - 1)).map(Math.round));
  const BAY = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  for (let y = 0; y <= HZ && sky; y++) for (let x = 0; x < W; x++) {
    const f = (y / HZ) * (LV - 1), k = Math.min(LV - 1, Math.floor(f)), fr = f - k;
    bg.pset(x, y, A(k < LV - 1 && fr > (BAY[y % 4][x % 4] + 0.5) / 16 ? SKYL[k + 1] : SKYL[k]));
  }

  const areaK = W / 480;
  // ---- bright bloom at the horizon (peach to near white), flat bands with dither where they meet ----
  for (let y = 0; y <= HZ + 1 && sky; y++) for (let x = 0; x < W; x++) {
    const dx = (x - W / 2) / (W * 0.34), dy = (y - HZ) / (HZ * 0.62), d = Math.hypot(dx, dy) + (BAY[y % 4][x % 4] - 7.5) / 16 * 0.1;
    const c = d < 0.2 ? [255, 244, 214] : d < 0.42 ? [254, 214, 168] : d < 0.7 ? [250, 168, 116] : null; if (c) bg.pset(x, y, A(c));
  }
  // ---- far spires on the horizon: thin hazy monoliths, two depths ----
  const spires = (x0, x1, hmax, sd, tones) => { reseed(sd); let x = x0; while (x < x1) { const w = 3 + rnd() * 5, h = 5 + rnd() * hmax * (0.2 + 0.8 * rnd()), tl = (rnd() - 0.5) * 3; facets([[x, HZ + 2], [x, HZ - h + 1], [x + w * 0.5 + tl, HZ - h - 1 - rnd() * 3], [x + w, HZ - h + 1 + rnd() * 3], [x + w, HZ + 2]], 6, sd + Math.floor(x), { tones, ink: 0, stretch: 1.5, theta: 1.5, maxSeeds: 2 }); x += w + 2 + rnd() * 12; } };
  spires(W * 0.1, W * 0.9, 26, 7, [[196, 104, 74], [214, 120, 84], [230, 138, 98], [244, 158, 116], [250, 176, 130]]);
  spires(W * 0.16, W * 0.84, 18, 9, [[120, 62, 52], [140, 72, 58], [160, 84, 64], [186, 100, 72], [210, 120, 84]]);

  // ================= floor: slabs in true perspective (joints run toward the vanishing point), flat tones, dark joints and cracks, glowing seams =================
  const rows = 12, RY = Array.from({ length: rows + 1 }, (_, k) => Math.round(HZ + GH * Math.pow(k / rows, 1.6)));
  const wkAt = (y) => W * 0.3 * ((y - HZ) + 9) / (GH + 9);
  const seams = [];
  for (let k = 0; k < rows; k++) {
    const y0 = RY[k], y1 = RY[k + 1]; if (y1 <= y0) continue;
    const t = (k + 0.5) / rows, band = Math.min(3, Math.floor(t * 4.4)); reseed(300 + k);
    const off = (k % 2) * 0.5 + (rnd() - 0.5) * 0.12, w0 = wkAt(y0), w1 = wkAt(y1), thick = t > 0.5 ? 2 : 1;
    for (let j = -Math.ceil(W / w0) - 2; j <= Math.ceil(W / w0) + 2; j++) {
      const a0 = W / 2 + (j + off) * w0, b0 = W / 2 + (j + 1 + off) * w0, a1 = W / 2 + (j + off) * w1, b1 = W / 2 + (j + 1 + off) * w1;
      if (b1 < -4 && b0 < -4 || a1 > W + 4 && a0 > W + 4) continue;
      const tone = SL[band][Math.floor(rnd() * 4)];
      poly(bg, [[a0, y0], [b0, y0], [b1, y1], [a1, y1]], tone);
      const hi = tone.map((v) => Math.min(255, v + 20)), lo = JOINT;
      bg.line(a0, y0, b0, y0, A(hi));                                                                 // lit top edge
      bg.line(a0, y0, a1, y1, A(lo)); if (thick > 1) bg.line(a0 + 1, y0, a1 + 1, y1, A(lo));         // joint toward the vanishing point
      bg.line(a1, y1 - 1, b1, y1 - 1, A(lo)); if (thick > 1) bg.line(a1, y1 - 2, b1, y1 - 2, A(lo));
      if (t > 0.35 && rnd() < 0.55) { const cx0 = a0 + (b0 - a0) * (0.2 + 0.6 * rnd()), cy0 = y0 + 1; let px = cx0, py = cy0; const n = 3 + Math.floor(rnd() * 4); for (let i = 0; i < n; i++) { const nx = px + (rnd() - 0.4) * (b0 - a0) * 0.22, ny = Math.min(y1 - 2, py + (y1 - y0) / n); bg.line(px, py, nx, ny, A([84, 50, 52])); px = nx; py = ny; } }     // dark cracks in the slab
      if (rnd() < 0.14 + 0.12 * t) seams.push([a0, b0, y0, a1, b1, y1, t]);
    }
  }
  const glow = (x0, y0, x1, y1, th) => { bg.line(x0, y0, x1, y1, A(LAVA[3])); if (th > 1) { bg.line(x0, y0 + 1, x1, y1 + 1, A(LAVA[3])); bg.line(x0, y0 - 1, x1, y1 - 1, A(LAVA[2])); } bg.line(x0, y0, x1, y1, A(LAVA[4])); };
  for (const [a0, b0, y0, a1, b1, y1, t] of seams) { const th = t > 0.55 ? 2 : 1; if (rnd() < 0.55) glow(a0, y1 - 1, b1, y1 - 1, th); else glow(a0, y0, a1, y1, th); }
  // lava flood: pours across both sides of the floor from the horizon to the bottom corners (kept off the line you walk on, widening below it)
  const pool = (pts) => {        // lava: crust and rivers. Value = flow noise (long horizontal streaks, warped) + distance from the edge; flat bands of the fire ramp with a thin dither strip
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.max(0, Math.floor(Math.min(...xs))), y0 = Math.max(0, Math.floor(Math.min(...ys))), x1 = Math.min(W - 1, Math.ceil(Math.max(...xs))), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)));
    const w = x1 - x0 + 1, h = y1 - y0 + 1, L = local(x0, y0, w, h); poly(L, pts, FIRE[2]);
    const d = new Int16Array(w * h).fill(999);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(L, x0 + x, y0 + y)) { const o = (xx, yy) => (xx < 0 || yy < 0 || xx >= w || yy >= h ? 0 : d[yy * w + xx]); d[y * w + x] = (x === 0 || y === 0 || !solid(L, x0 + x - 1, y0 + y) || !solid(L, x0 + x, y0 + y - 1)) ? 1 : Math.min(999, 1 + Math.min(o(x - 1, y), o(x, y - 1))); }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) if (d[y * w + x] < 999) { const o = (xx, yy) => (xx < 0 || yy < 0 || xx >= w || yy >= h ? 1 : d[yy * w + xx]); d[y * w + x] = Math.min(d[y * w + x], 1 + Math.min(o(x + 1, y), o(x, y + 1))); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dd = d[y * w + x]; if (dd >= 999) continue; const X = x0 + x, Y = y0 + y;
      const wy = (Y - HZ) / GH, stretch = 0.03 + 0.05 * (1 - wy);                                        // streaks get longer toward the horizon (perspective)
      const warp = (P.fbm(X * 0.02, Y * 0.06, 2, 5) - 0.5) * 18, n = P.fbm((X + warp) * stretch, Y * 0.14, 4, 17);
      const edge = Math.min(1, dd / 11);
      const v = 0.1 + 0.34 * edge + 0.95 * (n - 0.3) * (0.5 + 0.5 * edge);
      const k = dd < 2 ? 2 : P.band(P.clamp(v), 6, X, Y);
      bg.pset(X, Y, A(FIRE[Math.max(1, Math.min(5, k))]));
    }
  };
  reseed(901);
  const edge = (pts, n) => { const out = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n; out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t + (rnd() - 0.5) * 7, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t + (rnd() - 0.5) * 5]); } out.push(pts[pts.length - 1]); return out; };
  const fl = (m) => { const X = (v) => (m < 0 ? v : W - v), pts = [[X(-6), HZ + 2], [X(W * 0.15), HZ + 1], [X(W * 0.28), HZ + 3], [X(W * 0.25), HZ + 10], [X(W * 0.15), HZ + GH * 0.3], [X(W * 0.075), HZ + GH * 0.5], [X(W * 0.04), gy - 4], [X(W * 0.09), gy + 10], [X(W * 0.17), H + 4], [X(-6), H + 4]]; pool(edge(pts, 5)); };
  fl(-1); fl(1);
  pool(edge([[W * 0.38, H + 4], [W * 0.44, H - 7], [W * 0.5, H - 3], [W * 0.56, H - 8], [W * 0.62, H + 4]], 2));

  // ================= pillars: dark cracked stone, lit front + shaded side, warm glow at the foot =================
  const ptones = new Set([...PT, INK, ...HAZE].map((c) => P.col(c)));
  const pillar = (cx, base, w, h, sd, ink) => {
    reseed(sd); const x0 = cx - w / 2, fw = w * 0.64, top = base - h, tl = (rnd() - 0.2) * w * 0.5, tr = (rnd() - 0.2) * w * 0.5;
    facets([[x0 + fw, base], [x0 + fw, top + tr], [x0 + w, top + tr + (rnd() - 0.3) * 6], [x0 + w, base]], Math.max(8, h / 9), sd + 1, { tones: PS, theta: 1.5, stretch: 2, ink, maxSeeds: Math.ceil(h / 22) });
    facets([[x0, base], [x0, top + tl], [x0 + fw * 0.5, top + (tl + tr) / 2 - 2], [x0 + fw, top + tr], [x0 + fw, base]], Math.max(8, h / 9), sd, { tones: PF, theta: 1.5, stretch: 2, ink, maxSeeds: Math.ceil(h / 22), bias: 0.1 });
    for (let y = Math.max(0, top + 14); y < base - 6; y += 16 + Math.floor(rnd() * 10)) for (let x = x0; x < x0 + w; x++) { const v = bg.get(Math.round(x), Math.round(y)); if (ptones.has(v) && rnd() < 0.8) bg.pset(Math.round(x), Math.round(y), A(PT[0])); }            // block seams
    for (let n = 0; n < Math.round(h / 40); n++) { let cx2 = x0 + 4 + rnd() * (fw - 8), cy2 = top + 10 + rnd() * (h - 40); for (let i = 0; i < 5 + rnd() * 6; i++) { const nx = cx2 + (rnd() - 0.5) * 3, ny = cy2 + 2 + rnd() * 2; if (ptones.has(bg.get(Math.round(cx2), Math.round(cy2)))) bg.pset(Math.round(cx2), Math.round(cy2), A(PT[0])); cx2 = nx; cy2 = ny; } }   // cracks
    for (let y = Math.max(0, Math.round(base - 30)); y <= base; y++) for (let x = Math.floor(x0) - 1; x <= x0 + w + 1; x++) {      // fire glow on the foot: two flat bands
      if (x < 0 || x >= W) continue; const v = bg.get(x, y); if (!ptones.has(v)) continue; const m = Math.floor(Math.max(0, 0.66 * Math.pow(1 - (base - y) / 34, 1.4)) * 6) / 6, c = ch(v), g = [235, 110, 60];
      bg.pset(x, y, A(c.map((q, i) => Math.round(q + (g[i] - q) * m))));
    }
  };
  const side = (dir) => {       // clusters hug the left and right edges: tall near ones, shorter ones toward the middle
    const spec = [[16, 52, 400, 1], [66, 38, 260, 0], [112, 30, 196, 1], [150, 24, 112, 0], [186, 20, 78, 1], [214, 15, 52, 0]];
    spec.forEach(([x, w, h, hi], i) => { const px = dir < 0 ? x : W - x, base = HZ + 4 + Math.round((1 - i / spec.length) * 5); pillar(px, base, w * (1 + (i < 2 ? areaK * 0.1 : 0)), h, 11 * i + (dir < 0 ? 3 : 8), i < 3 ? 2 : 1); });
  };
  side(-1); side(1);
  [[W * 0.36, 14, 38], [W * 0.62, 12, 30]].forEach(([x, w, h], i) => pillar(x, HZ + 2, w, h, 70 + i, 1));

  // ================= embers drifting in the air =================
  reseed(555);
  for (let n = 0; n < Math.round(46 * areaK); n++) { const x = Math.floor(rnd() * W), y = Math.floor(rnd() * (HZ + 8)), v = bg.get(x, y); if (ptones.has(v)) continue; const c = rnd() < 0.7 ? LAVA[3] : LAVA[4]; bg.pset(x, y, A(c)); if (rnd() < 0.25) bg.pset(x + 1, y, A(c)); }
  return bg;
}

// ================= animated fire: ONE connected body of flame along each side (a height field of tongues that merge), not separate little fires =================
// Per column a tongue height comes from slow noise; per pixel, rising noise tears the edges; the value is cut and cut into flat bands of the shared fire ramp
// with a thin dither strip. Stateless: draw(buf, t) depends only on t, so it can run at any frame rate. Built for the game too (needs the global P).
export function makeScorchedFire(W, H) {
  const HZ = H - HORIZON_ABOVE_BOTTOM, base = HZ + 9, pal = FIRE.map(P.col), n = pal.length;
  const regions = [[-8, W * 0.3, 1, +1], [W * 0.7, W + 8, 1, -1]];      // fire only stands on the lava, so it follows the lava along the horizon (no fire on bare stone)            // [x0, x1, height scale, which edge is the tall end (+1 left, -1 right, 0 none)]
  return {
    draw(buf, t) {
      for (const [x0, x1, sc, dir] of regions) {
        const inner0 = (x) => { const q = Math.min(1, Math.max(0, (dir > 0 ? (x1 - x) : (x - x0)) / (span * 0.4))); return q * q * (3 - 2 * q); };
        const X0 = Math.max(0, Math.floor(x0)), X1 = Math.min(W - 1, Math.ceil(x1)), span = x1 - x0, env = new Float32Array(X1 - X0 + 1), bw = new Float32Array(X1 - X0 + 1);
        for (let x = X0; x <= X1; x++) {
          const u = dir > 0 ? (x - x0) / span : dir < 0 ? (x1 - x) / span : 0.5 - Math.abs(0.5 - (x - x0) / span);
          const fall = dir ? 1 - 0.5 * Math.min(1, u * 1.3) : 1;                                           // tallest at the outer edge, lower toward the middle
          const e = P.fbm(x * 0.05, t * 0.3, 3, 9);
          const lift = dir ? 8 * (1 - inner0(x)) : 0;                                                       // toward the inner end the lava edge is farther away: the fire's foot climbs toward the horizon
          bw[x - X0] = 11 * (P.fbm(x * 0.03, 11 + t * 0.15, 2, 21) - 0.5) + 4 * (P.fbm(x * 0.12, 31, 2, 23) - 0.5) - lift;      // the base wanders up and down: no straight line
          const e2 = P.fbm(x * 0.14, t * 0.6, 2, 13), inner = dir ? Math.min(1, (dir > 0 ? (x1 - x) : (x - x0)) / (span * 0.4)) : 1;      // tongues inside the big humps; the inner end fades out so there is no vertical cut
          env[x - X0] = Math.max(0, 10 + 104 * Math.pow(Math.max(0, e - 0.18) / 0.82, 1.15)) * (0.5 + 1.0 * e2) * fall * sc * Math.pow(inner * inner * (3 - 2 * inner), 1.3) - 9;      // minus 9: the tail tapers down to nothing instead of stopping with a vertical cut
        }
        const top = Math.floor(base - 130 * sc);
        for (let y = Math.max(0, top); y <= Math.min(H - 1, base + 9); y++) {
          const h0 = base - y, sway = (P.fbm(y * 0.045, t * 0.9, 2, 3) - 0.5) * 12 * Math.min(1, Math.max(0, h0) / 40);
          for (let x = X0; x <= X1; x++) {
            const h = h0 + bw[x - X0];
            let sx = x - sway, xi = Math.min(X1, Math.max(X0, Math.round(sx)));
            const hm = env[xi - X0]; if (hm <= 1 || h > hm * 1.45 + 6) continue;      // too small to be a flame: no flat strip
            const nz = P.fbm(sx * 0.095, y * 0.07 + t * 2.4, 3, 1);
            const v = 1.04 - (h >= 0 ? h / hm : -h * 0.17) + (nz - 0.5) * 1.25 * (0.2 + Math.max(0, h) / (hm + 12));
            if (v <= 0.06) continue;      // below the base the fire fades out raggedly, so the bottom is never a straight line
            let k = P.ditherIndex(P.clamp(v * 0.9), n, x, y, 0.18); if (h < 2) k = Math.max(k, hm > 18 ? 3 : 2);      // the foot of the fire melts into the lava: bright, never a dark outline
            buf.pset(x, y, pal[k]);
          }
        }
        // sparks climbing off the fire
        for (let i = 0; i < Math.round(12 * (sc > 0.5 ? 1 : 0.3)); i++) {
          const ph = (i * 0.618 + 0.13 * Math.floor(i / 3)) % 1, life = 34 + (i % 5) * 7, a = ((t * 7 + ph * life) % life) / life;
          const sx = x0 + ((i * 37 + 11) % 100) / 100 * span + Math.sin(a * 9 + i) * 3, sy = base - 6 - a * (46 + (i % 4) * 14) * Math.max(0.5, sc);
          if (a < 0.85 && sx >= 0 && sx < W && sy >= 0) buf.pset(Math.round(sx), Math.round(sy), pal[a < 0.4 ? 4 : a < 0.7 ? 3 : 2]);
        }
      }
    }
  };
}
