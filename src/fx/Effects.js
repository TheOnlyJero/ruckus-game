/**
 * Fight effects (the "epic" layer): slash arcs, ground shockwaves, rings, light pillars, speed lines, falling feathers.
 * Everything is one call, `vfx(scene, kind, x, y, dir, a, b)`, so GameScene.vfx can be sent to the online guest like spark() / fx().
 * Colours: 0 = white, 1 = gold (the ANGEL), 2 = cyan.
 */
const COLS = [[0xffffff, 0xcfe6ff], [0xfff1a8, 0xffc83c], [0xc8fbff, 0x4ad8ff], [0xffd0c8, 0xff3a30], [0xffe0f4, 0xff4fb8], [0xe8dcff, 0x9a5cff], [0xdfffd0, 0x4fd84a], [0xfff0c0, 0xff8a1e]];
export const FX_COLORS = ['white', 'gold', 'cyan', 'red', 'pink', 'violet', 'green', 'orange'];      // (the index is the `b` of vfx; the custom screen's ids)
export const fxHex = (i) => (COLS[i] || COLS[0])[0];      // (the bright core colour, for the ghosts)
const rnd = (a, b) => a + Math.random() * (b - a);
/** every arc style, by index (the `c` of vfx('arc')). The first four are the classic slashes, the last three are the big fire ones drawn from the notebook sketch */
export const ARC_STYLES = ['crescent', 'blade', 'twin', 'sparks', 'inferno', 'firewave', 'blaze'];

// ---- fire arcs: layered flame shapes (dark red edge, orange body, yellow core) like the sketch. All of them are pure functions of the progress e (0..1), so the lobby can show them slowly.
const FIRE = [0xd92b17, 0xff8a1c, 0xffd83a, 0xfff6b4];
const shade = (c, k) => ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k);
/** [edge, body, core, hot]: the classic fire unless the player picked a colour for their arcs (index 0 = white / auto = fire) */
const firePal = (b) => { if (!b) return FIRE; const C = COLS[b] || COLS[0]; return [shade(C[1], 0.62), C[1], C[0], 0xffffff]; };
const ease = (t) => 1 - (1 - t) * (1 - t);
/** a tapered ribbon along a centre line: pts[i] = [x, y], wid[i] = half width. Filled as one polygon */
function ribbon(g, pts, wid, color, alpha) {
  const n = pts.length; if (n < 2) return; const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
    L.push({ x: pts[i][0] - ty * wid[i], y: pts[i][1] + tx * wid[i] }); R.push({ x: pts[i][0] + ty * wid[i], y: pts[i][1] - tx * wid[i] });
  }
  g.fillStyle(color, alpha); g.fillPoints(L.concat(R.reverse()), true);
}
/** glowing embers that fly out of a fire arc: deterministic from e, so a replay is identical */
function embers(g, P, cx, cy, R, e, dir, n, up) {
  for (let k = 0; k < n; k++) {
    const a = k * 2.399 + 0.6, sp = 0.5 + ((k * 37) % 10) / 12, d = R * (0.35 + sp * 1.05 * ease(e)), life = 1 - Math.max(0, e - 0.3 - (k % 5) * 0.08) / 0.5;
    if (life <= 0) continue;
    const x = cx + Math.cos(a) * d * dir, y = cy + Math.sin(a) * d * 0.8 - e * e * R * up * (0.4 + (k % 4) * 0.2), sz = k % 3 === 0 ? 2 : 1;
    g.fillStyle(k % 2 ? P[2] : P[3], Math.min(1, life * 1.3)); g.fillRect(Math.round(x), Math.round(y), sz, sz);
  }
}
/** INFERNO: a spinning vortex of three flame arms (the swirl pages of the sketch) with a hot core and embers */
function inferno(g, R, dir, e, P) {
  const grow = Math.min(1, e / 0.3), fade = e < 0.62 ? 1 : Math.max(0, 1 - (e - 0.62) / 0.38), cut = Math.max(0, (e - 0.42) * 1.5), spin = ease(e) * 5.4, cx = dir * R * 0.42, cy = 0, n = 26;
  const sc = [1, 0.66, 0.34], col = [P[0], P[1], P[2]];
  for (let l = 0; l < 3; l++) for (let i = 0; i < 3; i++) {
    const pts = [], wid = [];
    for (let k = 0; k <= n; k++) {
      const s = k / n; if (s > grow || s < cut) continue;
      const th = i * 2.094 - spin + s * 3.7, rho = R * (0.1 + 0.9 * s), wob = l === 0 ? 1 + 0.24 * Math.sin(s * 40 + e * 46 + i * 2.1) : 1;
      pts.push([cx + Math.cos(th) * rho * dir, cy + Math.sin(th) * rho * 0.86]); wid.push(R * 0.3 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.04)), 0.7) * sc[l] * wob * (0.55 + 0.45 * fade));
    }
    ribbon(g, pts, wid, col[l], 0.96 * fade);
  }
  const cr = R * 0.2 * (1 - e * 0.6); g.fillStyle(P[1], 0.9 * fade); g.fillCircle(cx, cy, cr * 1.3); g.fillStyle(P[2], fade); g.fillCircle(cx, cy, cr); g.fillStyle(P[3], fade); g.fillCircle(cx, cy, cr * 0.5);
  embers(g, P, cx, cy, R, e, dir, 18, 0.5);
}
/** FIREWAVE: a roaring jet of flame that rushes forward and curls up at the tip (the breath / wave pages) */
function firewave(g, r, dir, e, P) {
  const L = r * 2.5 * ease(Math.min(1, e / 0.5)), tail = Math.max(0, (e - 0.45) / 0.55) * L * 0.95, fade = e < 0.7 ? 1 : Math.max(0, 1 - (e - 0.7) / 0.3), H = r * 0.6, sc = [1, 0.66, 0.36], col = [P[0], P[1], P[2]], m = 30;
  for (let l = 0; l < 3; l++) {
    const top = [], bot = [];
    for (let k = 0; k <= m; k++) {
      const x = tail + (L - tail) * (k / m), u = L > 0 ? x / L : 0, prof = Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)), 0.75), jag = 1 + (l === 0 ? 0.28 : 0.14) * Math.sin(u * 28 - e * 52 + l * 1.7);
      const back = tail > 0 ? Math.min(1, (k / m) * 4) : 1, h = H * prof * sc[l] * jag * back * (0.6 + 0.4 * fade), yo = -u * u * H * 1.05 * (0.4 + 0.6 * ease(e));      // the tip curls upward
      top.push({ x: dir * (x + r * 0.15), y: yo - h }); bot.push({ x: dir * (x + r * 0.15), y: yo + h * 0.5 });
    }
    g.fillStyle(col[l], 0.96 * fade); g.fillPoints(top.concat(bot.reverse()), true);
  }
  embers(g, P, dir * L * 0.55, -H * 0.3, L * 0.5, e, dir, 16, 0.9);
}
/** BLAZE: a fan of curling flame petals bursting up from a burning ground line (the explosion pages) */
function blaze(g, r, dir, e, P) {
  const R = r * 1.55, grow = ease(Math.min(1, e / 0.38)), fade = e < 0.6 ? 1 : Math.max(0, 1 - (e - 0.6) / 0.4), cx = dir * r * 0.5, cy = r * 0.3, N = 7, sc = [1, 0.66, 0.34], col = [P[0], P[1], P[2]];
  for (let l = 0; l < 3; l++) {
    for (let k = 0; k < N; k++) {      // the petals: curved teardrops fanning over the top
      const phi = -Math.PI + ((k + 0.5) / N) * Math.PI, len = R * (0.7 + 0.45 * (((k * 7) % 5) / 5)) * grow, curl = (k % 2 ? 1 : -1) * 0.42, pts = [], wid = [];
      for (let s = 0; s <= 1.001; s += 1 / 14) {
        const a = phi + curl * s * s, d = len * s;
        pts.push([cx + Math.cos(a) * d * dir, cy + Math.sin(a) * d]); wid.push(len * 0.135 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.02)), 0.8) * sc[l] * (0.6 + 0.4 * fade) * (1 + 0.15 * Math.sin(s * 20 + e * 40 + k)));
      }
      ribbon(g, pts, wid, col[l], 0.95 * fade);
    }
    for (let k = -5; k <= 5; k++) {      // the burning ground: little tongues along the floor
      const x = cx + dir * k * R * 0.17, h = R * 0.3 * grow * (0.55 + 0.45 * Math.sin(k * 5 + e * 34)) * sc[l] * fade, w = R * 0.07 * (1.1 - l * 0.25);
      g.fillStyle(col[l], 0.95 * fade); g.fillTriangle(x - w, cy, x + w, cy, x + dir * w * 0.4, cy - h);
    }
  }
  embers(g, P, cx, cy - R * 0.3, R, e, dir, 20, 1.1);
}

/** a crescent: the outer edge is a circle of radius r, the inner edge is the same circle pushed over by `thick`, so it is thick in the middle and sharp at the ends */
function crescent(g, x, y, r, a0, a1, thick, color, alpha) {
  const n = 14, pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); pts.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r }); }
  const mid = (a0 + a1) / 2;
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * (i / n), k = Math.sin((i / n) * Math.PI); pts.push({ x: x + Math.cos(a) * (r - thick * k) + Math.cos(mid) * 0, y: y + Math.sin(a) * (r - thick * k) }); }
  g.fillStyle(color, alpha); g.fillPoints(pts, true);
}

export function vfx(scene, kind, x, y, dir = 1, a = 0, b = 0, c = 0) {
  const C = COLS[b] || COLS[0], D = scene.vfxDepth || 74;
  if (kind === 'arc' && c >= 4) {      // the fire arcs: bigger than the swing they come from, and they linger
    const r = Math.max(a || 30, 26) * 1.35, P = firePal(b), dur = ([520, 480, 580][c - 4] || 520) * (scene.vfxDur || 1), g = scene.add.graphics().setDepth(D), st = { t: 0 }, fn = [inferno, firewave, blaze][c - 4] || inferno;
    g.setPosition(x, y); if (scene.vfxMask) g.setMask(scene.vfxMask);
    scene.tweens.add({ targets: st, t: 1, duration: dur, onUpdate: () => { g.clear(); fn(g, r, dir, st.t, P); }, onComplete: () => g.destroy() });
  } else if (kind === 'arc') {      // a swing. a = radius, b = colour, c = style: 0 crescent, 1 blade (thin and long), 2 twin (two arcs), 3 sparks (a trail of dots)
    const r = a || 30, g = scene.add.graphics().setDepth(D), wide = c === 1 ? 1.35 : 1, s0 = dir > 0 ? -1.15 * wide : Math.PI + 1.15 * wide, s1 = dir > 0 ? 0.95 * wide : Math.PI - 0.95 * wide;
    g.setPosition(x, y); if (scene.vfxMask) g.setMask(scene.vfxMask);      // (the lobby's preview box clips it)
    const st = { t: 0 }, th = c === 1 ? 0.2 : 0.5;
    scene.tweens.add({ targets: st, t: 1, duration: c === 1 ? 170 : 210, onUpdate: () => {
      g.clear(); const e = st.t, lead = s0 + (s1 - s0) * Math.min(1, e * 2.6), tail = s0 + (s1 - s0) * Math.max(0, Math.min(1, (e - 0.12) * 1.5)), al = 1 - e * e;      // the front races round the swing, the tail follows, then it fades
      if (Math.abs(lead - tail) < 0.05) return;
      const lo = Math.min(lead, tail), hi = Math.max(lead, tail);
      if (c === 3) {      // sparks: dots along the swing, bigger at the front
        const n = 16; for (let i = 0; i <= n; i++) { const q = lo + (hi - lo) * (i / n), sz = 1 + 2 * (i / n); g.fillStyle(i % 3 ? C[1] : C[0], al); g.fillRect(Math.round(Math.cos(q) * r - sz / 2), Math.round(Math.sin(q) * r - sz / 2), Math.ceil(sz), Math.ceil(sz)); }
        return;
      }
      crescent(g, 0, 0, r, lo, hi, r * th, C[1], al);
      crescent(g, 0, 0, r - 1, lo, hi, r * th * 0.52, C[0], al);
      if (c === 2) { crescent(g, 0, 0, r * 0.66, lo, hi, r * 0.22, C[1], al * 0.9); crescent(g, 0, 0, r * 0.66 - 1, lo, hi, r * 0.1, C[0], al * 0.9); }
    }, onComplete: () => g.destroy() });
  } else if (kind === 'wave') {      // a ground shockwave: flat rings run along the floor and dust jumps up. a = strength (1 = a landing, 2 = a smash)
    const k = a || 1, g = scene.add.graphics().setDepth(D - 4), st = { t: 0 };
    scene.tweens.add({ targets: st, t: 1, duration: 260, onUpdate: () => {
      g.clear(); const e = st.t, w = (14 + 40 * k) * Math.sqrt(e), h = 3 + 2 * k * (1 - e);
      g.lineStyle(2, C[0], 1 - e); g.strokeEllipse(x, y - 1, w * 2, h * 2); g.lineStyle(1, C[1], (1 - e) * 0.8); g.strokeEllipse(x, y - 1, w * 1.4, h * 1.3);
    }, onComplete: () => g.destroy() });
    for (let i = 0; i < 5 + 3 * k; i++) {      // grey rock-dust shards flying out low and fast
      const sd = i % 2 ? 1 : -1, w = rnd(2, 4) * (k > 1 ? 1.2 : 1), r = scene.add.triangle(x + sd * rnd(2, 8), y - 1, 0, w * 2, w, w * 2, w / 2, 0, i % 3 ? 0xcfcfd6 : 0x8c8c96).setOrigin(0.5, 1).setDepth(D - 5).setAngle(sd * rnd(30, 70));
      scene.tweens.add({ targets: r, x: x + sd * rnd(14, 26 + 14 * k), y: y - rnd(2, 6 + 5 * k), scaleY: 0.3, alpha: 0, duration: rnd(200, 330), ease: 'Quad.easeOut', onComplete: () => r.destroy() });
    }
  } else if (kind === 'ring') {      // a light ring that grows out (the ANGEL's burst, the KO of a heavy)
    const g = scene.add.graphics().setDepth(D), st = { t: 0 }, R = a || 40;
    scene.tweens.add({ targets: st, t: 1, duration: 320, ease: 'Quad.easeOut', onUpdate: () => {
      g.clear(); const e = st.t; g.lineStyle(Math.max(1, 5 * (1 - e)), C[1], 1 - e * 0.6); g.strokeCircle(x, y, R * e + 4); g.lineStyle(Math.max(1, 2 * (1 - e)), C[0], 1 - e); g.strokeCircle(x, y, R * e * 0.8);
    }, onComplete: () => g.destroy() });
  } else if (kind === 'pillar') {      // a column of light shooting up from the ground
    const g = scene.add.graphics().setDepth(D - 6), st = { t: 0 }, H = a || 90;
    scene.tweens.add({ targets: st, t: 1, duration: 340, onUpdate: () => {
      g.clear(); const e = st.t, w = 12 * (1 - e) + 2; g.fillStyle(C[1], 0.55 * (1 - e)); g.fillRect(x - w, y - H * Math.min(1, e * 3), w * 2, H * Math.min(1, e * 3)); g.fillStyle(C[0], 0.9 * (1 - e)); g.fillRect(x - w / 2, y - H * Math.min(1, e * 3), w, H * Math.min(1, e * 3));
    }, onComplete: () => g.destroy() });
  } else if (kind === 'streak') {      // speed lines trailing behind a fast move
    for (let i = 0; i < 6; i++) {
      const len = rnd(20, 44), yy = y + rnd(-22, 4), r = scene.add.rectangle(x - dir * rnd(4, 14), yy, len, i % 3 ? 1 : 2, i % 2 ? C[0] : C[1]).setOrigin(dir > 0 ? 1 : 0, 0.5).setDepth(D - 3).setAlpha(0.9);
      scene.tweens.add({ targets: r, x: r.x - dir * rnd(14, 30), scaleX: 0.2, alpha: 0, duration: rnd(140, 240), onComplete: () => r.destroy() });
    }
  } else if (kind === 'feather') {      // white feathers drifting down
    for (let i = 0; i < (a || 6); i++) {
      const r = scene.add.rectangle(x + rnd(-16, 16), y + rnd(-18, 6), 3, 1, i % 4 ? 0xffffff : 0xffe9a0).setDepth(D - 2).setAngle(rnd(-40, 40)), t0 = rnd(0, 6);
      scene.tweens.add({ targets: r, y: r.y + rnd(26, 50), x: r.x + rnd(-18, 18), angle: r.angle + rnd(-120, 120), alpha: 0, duration: rnd(600, 1000), ease: 'Sine.easeInOut', onComplete: () => r.destroy() });
    }
  }
}
