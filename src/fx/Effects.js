/**
 * Fight effects (the "epic" layer): slash arcs, ground shockwaves, rings, light pillars, speed lines, falling feathers.
 * Everything is one call, `vfx(scene, kind, x, y, dir, a, b)`, so GameScene.vfx can be sent to the online guest like spark() / fx().
 * Colours: 0 = white, 1 = gold (the ANGEL), 2 = cyan ... 8 = dark. b = 99 is the INFERNO's own fire (an arc colour left on AUTO).
 */
import { INF } from './infernoSprite.js';
const COLS = [[0xffffff, 0xcfe6ff], [0xfff1a8, 0xffc83c], [0xc8fbff, 0x4ad8ff], [0xffd0c8, 0xff3a30], [0xffe0f4, 0xff4fb8], [0xe8dcff, 0x9a5cff], [0xdfffd0, 0x4fd84a], [0xfff0c0, 0xff8a1e], [0x8a7aae, 0x241f38]];
export const FX_COLORS = ['white', 'gold', 'cyan', 'red', 'pink', 'violet', 'green', 'orange', 'dark'];      // (the index is the `b` of vfx; the custom screen's ids)
export const fxHex = (i) => (COLS[i] || COLS[0])[0];      // (the bright core colour, for the ghosts)
const rnd = (a, b) => a + Math.random() * (b - a);
/** every arc style, by index (the `c` of vfx('arc')). The first four are the classic slashes, INFERNO is the big flame slash (with a fire burst on whoever it hits) */
export const ARC_STYLES = ['crescent', 'blade', 'twin', 'sparks', 'inferno'];      // (INFERNO is vfx style 4 swinging down, 5 swinging up)

// ---- fire arcs: layered flame shapes (dark red edge, orange body, yellow core) like the sketch. All of them are pure functions of the progress e (0..1), so the lobby can show them slowly.
const FIRE = [0xd92b17, 0xff8a1c, 0xffd83a, 0xfff6b4];
const shade = (c, k) => ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k);
/** [edge, body, core, hot]: the classic fire when the colour is left on AUTO (b = 99), otherwise the colour picked (0 = a real white now) */
const DARKF = [0x0b0912, 0x2a2340, 0x5b4c85, 0x9a8ac8];
const firePal = (b) => { if (b === 99) return FIRE; if (b === 8) return DARKF; const C = COLS[b] || COLS[0]; return [shade(C[1], b ? 0.62 : 0.5), C[1], C[0], 0xffffff]; };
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
/** the INFERNO slash (src/fx/infernoSprite.js): one atlas texture per colour and direction, one animation frame after the other, built once */
function infernoTex(scene, b, up) {
  const key = `inf_${b}_${up ? 'u' : 'd'}`, S = up ? INF.up : INF.down; if (scene.textures.exists(key)) return key;
  const P = firePal(b), n = S.frames.length, t = scene.textures.createCanvas(key, INF.w * n, INF.h), ctx = t.getContext();
  S.frames.forEach((rows, f) => { rows.forEach((row, y) => { let x = 0; for (const m of row.matchAll(/(\d*)([a-c.])/g)) { const k = m[1] ? +m[1] : 1; if (m[2] !== '.') { ctx.fillStyle = '#' + P['abc'.indexOf(m[2])].toString(16).padStart(6, '0'); ctx.fillRect(f * INF.w + x, y, k, 1); } x += k; } }); t.add(f, 0, f * INF.w, 0, INF.w, INF.h); });
  t.refresh(); return key;
}
/** how big the slash is drawn for a radius a, and how long it lasts (a hard hit is bigger and hangs a little longer, a jab is quick) */
const infernoScale = (a) => Math.max(1, Math.round(Math.max(a || 30, 22) * 1.5 / 40 * 4) / 4);
const infernoDur = (a) => Math.max(250, Math.min(370, 230 + (a || 30) * 2.4));
/** which frame is showing at e (0..1 of the swing): the frames hold for their own times (INF.delays), then it is gone */
const INF_TOT = INF.delays.reduce((a, b) => a + b, 0);
function infernoFrame(e) { let acc = 0; const k = e * INF_TOT; for (let i = 0; i < INF.delays.length; i++) { acc += INF.delays[i]; if (k < acc) return i; } return INF.delays.length - 1; }
/** INFERNO HIT: the fire that bursts on whoever got hit: a hot flash, a ring and flame spikes in all directions. a = strength (1 normal, 1.6 finisher) */
function fireHit(g, k, e, P) {
  const R = 22 * k, fade = 1 - e, flash = Math.max(0, 1 - e / 0.3);
  g.fillStyle(P[3], flash); g.fillCircle(0, 0, R * 0.8 * (0.5 + e));
  g.lineStyle(Math.max(1, 3 * fade), P[1], fade); g.strokeCircle(0, 0, R * (0.4 + 1.1 * ease(e)));
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + 0.3, L = R * (i % 2 ? 1.0 : 1.5) * ease(Math.min(1, e / 0.5)) * (1 - e * 0.5), w = R * 0.16 * fade, d0 = R * 0.3 * ease(e);
    const bx = Math.cos(a) * d0, by = Math.sin(a) * d0;
    g.fillStyle(i % 2 ? P[1] : P[0], fade); g.fillTriangle(bx + Math.cos(a + 1.57) * w, by + Math.sin(a + 1.57) * w, bx + Math.cos(a - 1.57) * w, by + Math.sin(a - 1.57) * w, Math.cos(a) * (d0 + L), Math.sin(a) * (d0 + L));
    g.fillStyle(P[2], fade); g.fillTriangle(bx + Math.cos(a + 1.57) * w * 0.45, by + Math.sin(a + 1.57) * w * 0.45, bx + Math.cos(a - 1.57) * w * 0.45, by + Math.sin(a - 1.57) * w * 0.45, Math.cos(a) * (d0 + L * 0.7), Math.sin(a) * (d0 + L * 0.7));
  }
  embers(g, P, 0, 0, R * 1.4, e, 1, 10, 1.2);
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
  if (kind === 'arc' && c >= 4) {      // INFERNO. c = 4 swings downward, 5 swings upward
    const up = c >= 5, sc = infernoScale(a), key = infernoTex(scene, b, up), S = up ? INF.up : INF.down, st = { t: 0 }, fol = scene.vfxFollow;
    if (!scene.vfxMask) x += dir * (S.px - 8) * sc;      // x is the FRONT of the fighter: the slash starts there and sweeps out ahead, not around the fighter
    const img = scene.add.image(x, y, key, 0).setOrigin(S.px / INF.w, S.py / INF.h).setScale(sc).setFlipX(dir < 0).setDepth(D), ox = fol ? x - fol.x : 0, oy = fol ? y - fol.y : 0;
    if (scene.vfxMask) img.setMask(scene.vfxMask);
    const done = () => { img.destroy(); };
    const tw = scene.tweens.add({ targets: st, t: 1, duration: infernoDur(a) * (scene.vfxDur || 1), onUpdate: () => { if (!img.active) return; img.setFrame(infernoFrame(st.t)); if (fol && fol.active) img.setPosition(fol.x + ox, fol.y + oy); }, onComplete: done });      // (it rides along with a fighter who is running)
    if (scene.vfxMask && scene.vfxLive) scene.vfxLive.push({ g: { destroy: done }, tw });      // (the lobby preview: closed together with its mask)
  } else if (kind === 'firehit') {      // the burst on the victim of an INFERNO slash. a = strength, b = colour
    const g = scene.add.graphics().setDepth(D + 1), P = firePal(b), st = { t: 0 };
    g.setPosition(x, y); scene.tweens.add({ targets: st, t: 1, duration: 340, onUpdate: () => { if (!g.active) return; g.clear(); fireHit(g, a || 1, st.t, P); }, onComplete: () => g.destroy() });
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
