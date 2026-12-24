/**
 * Every stage has something living in it. Each entry of EVENTS is a function (w = the Wild director) that starts it and returns tick(dt) => true while it goes on.
 *   ruins: the floor is a sleeping COLOSSUS      desert: a SANDWORM that ends up swallowing the whole stage      chamber: the room turns over, and a mirror lets your EVIL TWIN out
 *   scorched: the VOLCANO is angry at whoever is winning      wild: meteors, lightning, a stampede
 */
import { kit, anySeed, mix, hexInt } from './seed.js';
import { poly, line, box, canvas, texOnce, tex } from './paint.js';
import { Fighter } from '../entities/Fighter.js';
import { BotBrain } from '../ai/Brain.js';
import { PLAYER } from '../config.js';

const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let ID = 70000;
export const hurt = (f, dmg, dir, angle, mul, reaction = 'snap') => f.receive({ id: ++ID, dmg, dir, knock: { angle, mul }, reaction });
const alive = (s) => s.bodies.filter((f) => !f.dead);
/** a blinking mark on the floor: something is coming here */
export function mark(s, g, x, y, w, k) { const on = Math.floor(k * 9) % 2; g.fillStyle(on ? 0xffffff : 0xff3b3b, 0.75).fillRect(Math.round(x - w / 2), y - 3, w, 3); g.fillStyle(0xff3b3b, 0.13 + 0.12 * on).fillRect(Math.round(x - w / 2), y - 90, w, 90); g.fillStyle(on ? 0xffffff : 0xff3b3b, 1).fillRect(Math.round(x - 1), y - 24, 3, 9).fillRect(Math.round(x - 1), y - 12, 3, 3); }

/** draw with fn(ctx), then a hard dark border n px wide: flat faces only, nothing see-through */
function inked(w, h, fn, ink = '#422a2a', n = 1) {
  const t = canvas(w, h), c = t.getContext('2d', { willReadFrequently: true }); fn(c);
  for (let p = 0; p < n; p++) { const d = c.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0, edge = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) edge.push([x, y]); c.fillStyle = ink; for (const [x, y] of edge) c.fillRect(x, y, 1, 1); }
  return t;
}
const run = (c, pts, col, w = 1) => { for (let i = 1; i < pts.length; i++) line(c, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], w, col); };
/** the moonlit stone of the ruins (the same purples as their pillars) and its moss */
const STONE = { hi: '#9874a8', l: '#76538c', m: '#573a6e', d: '#3d2755', x: '#281843', ink: '#1d0d2c' }, MOSS = ['#35605a', '#4e8a6a', '#7cb482'];
const moss = (c, pts) => { poly(c, pts, MOSS[1]); const top = Math.min(...pts.map((p) => p[1])); poly(c, pts.map(([x, y]) => [x, top + (y - top) * 0.45]), MOSS[2]); run(c, pts.slice(Math.floor(pts.length / 2)), MOSS[0], 1); };

function colossusArt(s) {
  texOnce(s, 'ev_face', () => inked(170, 150, (c) => {
    const { hi, l, m, d, x, ink } = STONE;
    // the skull: a broken crown, temples, jaw
    poly(c, [[16, 150], [8, 100], [8, 64], [26, 30], [52, 13], [66, 16], [74, 6], [96, 4], [104, 13], [122, 12], [146, 32], [162, 66], [162, 102], [154, 150]], m);
    poly(c, [[52, 13], [66, 16], [74, 6], [96, 4], [104, 13], [122, 12], [112, 30], [86, 24], [58, 32]], hi); poly(c, [[26, 30], [52, 13], [58, 32], [34, 52], [8, 64]], hi); poly(c, [[122, 12], [146, 32], [138, 50], [112, 30]], l);
    poly(c, [[58, 32], [86, 24], [112, 30], [138, 50], [86, 58], [34, 52]], l); poly(c, [[8, 64], [34, 52], [36, 96], [28, 150], [16, 150], [8, 100]], l); poly(c, [[146, 32], [162, 66], [162, 102], [154, 150], [136, 150], [140, 96], [138, 50]], d);
    // heavy blocks where the ears would be
    for (const [bx, a, b] of [[2, hi, m], [150, m, x]]) { poly(c, [[bx + 2, 68], [bx + 16, 68], [bx + 18, 108], [bx, 108]], ink); poly(c, [[bx + 3, 70], [bx + 15, 70], [bx + 16, 82], [bx + 2, 82]], a); poly(c, [[bx + 2, 82], [bx + 16, 82], [bx + 17, 106], [bx + 1, 106]], b); box(c, bx + 6, 90, 6, 10, x); }
    // eye pits (the fire in them is lit by the game)
    for (const P of [[[40, 70], [74, 72], [70, 90], [46, 90]], [[96, 72], [130, 70], [124, 90], [100, 90]]]) { poly(c, P, ink); poly(c, [[P[3][0], 86], [P[2][0], 86], [P[2][0] - 2, 90], [P[3][0] + 2, 90]], d); }
    // the brow: two great slabs, frowning
    poly(c, [[22, 52], [82, 64], [82, 74], [70, 75], [28, 68]], d); poly(c, [[22, 52], [34, 46], [82, 58], [82, 64]], hi); poly(c, [[22, 52], [82, 64], [82, 69], [26, 60]], l);
    poly(c, [[150, 52], [88, 64], [88, 74], [100, 75], [142, 68]], x); poly(c, [[150, 52], [138, 46], [88, 58], [88, 64]], l); poly(c, [[150, 52], [88, 64], [88, 69], [146, 60]], m); run(c, [[28, 69], [70, 76], [80, 75]], ink, 2); run(c, [[142, 69], [100, 76], [90, 75]], ink, 2);
    // a crescent moon set in the forehead
    poly(c, [[85, 30], [96, 37], [97, 49], [85, 57], [73, 49], [74, 37]], x); poly(c, [[86, 34], [80, 38], [78, 44], [81, 51], [88, 53], [93, 49], [86, 48], [83, 43]], '#cdbcf4'); poly(c, [[86, 34], [80, 38], [78, 44], [82, 43], [83, 39]], '#f6eeff');
    // nose: a wedge of three planes
    poly(c, [[80, 62], [90, 62], [92, 92], [100, 106], [92, 112], [78, 112], [70, 106], [78, 92]], m); poly(c, [[80, 62], [85, 62], [84, 100], [78, 112], [70, 106], [78, 92]], hi); poly(c, [[90, 62], [92, 92], [100, 106], [92, 112], [88, 100]], d); poly(c, [[70, 106], [78, 112], [92, 112], [100, 106], [96, 114], [74, 114]], x);
    // cheeks
    poly(c, [[36, 92], [66, 94], [62, 112], [42, 116]], l); poly(c, [[42, 116], [62, 112], [54, 124], [36, 132]], d); poly(c, [[134, 92], [104, 94], [108, 112], [128, 116]], m); poly(c, [[128, 116], [108, 112], [116, 124], [134, 132]], x);
    // a long grim mouth of broken stone teeth
    poly(c, [[50, 120], [66, 116], [104, 116], [120, 120], [118, 134], [52, 134]], ink);
    for (const [tx, tw, th, ty] of [[56, 9, 8, 120], [67, 11, 10, 118], [80, 10, 6, 118], [92, 11, 9, 118], [105, 9, 6, 120]]) { poly(c, [[tx, ty], [tx + tw, ty], [tx + tw - 1, ty + th], [tx + 2, ty + th - 2]], l); poly(c, [[tx, ty], [tx + tw, ty], [tx + tw - 1, ty + 3], [tx, ty + 3]], hi); }
    // chin blocks
    poly(c, [[50, 135], [120, 135], [126, 150], [44, 150]], m); poly(c, [[50, 135], [84, 135], [82, 139], [49, 139]], l); for (const q of [66, 86, 108]) line(c, q, 137, q - 2, 150, 2, x); run(c, [[36, 134], [50, 135], [120, 135], [136, 134]], ink, 1);
    // cracks
    for (const q of [[[120, 14], [115, 26], [121, 36], [116, 46]], [[30, 94], [36, 102], [32, 110], [38, 122]], [[146, 92], [140, 100], [146, 112]], [[62, 34], [66, 44], [60, 50]]]) { run(c, q, x, 1); run(c, q.map(([a, b]) => [a + 1, b]), l, 1); }
    // moss, draped over the crown and caught on the brow
    moss(c, [[26, 30], [44, 18], [62, 15], [72, 20], [66, 24], [66, 34], [60, 34], [58, 26], [46, 28], [44, 42], [38, 42], [36, 32]]); moss(c, [[102, 12], [122, 11], [140, 26], [134, 30], [134, 40], [128, 40], [126, 28], [114, 24], [112, 32], [106, 32]]); moss(c, [[118, 50], [138, 46], [144, 52], [132, 56], [132, 62], [128, 62], [126, 56]]); moss(c, [[8, 64], [22, 58], [26, 66], [18, 68], [18, 76], [12, 76]]);
  }, STONE.ink, 2));
  texOnce(s, 'ev_fist', () => inked(54, 100, (c) => {
    const { hi, l, m, d, x, ink } = STONE;
    // forearm
    poly(c, [[14, 44], [42, 44], [45, 100], [9, 100]], m); poly(c, [[14, 44], [22, 44], [19, 100], [9, 100]], l); poly(c, [[34, 44], [42, 44], [45, 100], [36, 100]], d); run(c, [[11, 78], [26, 80], [44, 77]], x, 2); run(c, [[11, 80], [26, 82]], hi, 1); run(c, [[29, 82], [25, 88], [30, 94]], x, 1);
    // a carved band at the wrist
    poly(c, [[10, 45], [46, 45], [45, 57], [11, 57]], ink); poly(c, [[11, 46], [45, 46], [44, 55], [12, 55]], d); poly(c, [[11, 46], [45, 46], [45, 49], [11, 49]], l); poly(c, [[28, 48], [32, 51], [28, 55], [24, 51]], '#cdbcf4');
    // the fist: a palm and four knuckles
    poly(c, [[5, 18], [49, 18], [49, 40], [42, 46], [11, 46], [5, 40]], m);
    for (let i = 0; i < 4; i++) { const a = 5 + i * 11, top = [5, 2, 3, 6][i]; poly(c, [[a, top + 4], [a + 3, top], [a + 8, top], [a + 11, top + 4], [a + 11, 26], [a, 26]], i < 3 ? m : d); poly(c, [[a, top + 4], [a + 3, top], [a + 8, top], [a + 11, top + 4], [a + 7, top + 7], [a + 3, top + 7]], i < 3 ? hi : l); box(c, a, top + 7, 3, 24 - top - 7, i < 3 ? l : m); box(c, a + 10, top + 3, 1, 26 - top, ink); box(c, a + 1, 24, 9, 2, x); }
    // the thumb, folded across
    poly(c, [[4, 30], [12, 27], [34, 29], [39, 34], [34, 40], [12, 41], [4, 38]], ink); poly(c, [[5, 31], [12, 28], [33, 30], [37, 34], [33, 39], [12, 40], [5, 37]], m); poly(c, [[5, 31], [12, 28], [33, 30], [37, 34], [12, 33]], hi); poly(c, [[31, 32], [36, 34], [33, 37], [30, 36]], l);
    moss(c, [[16, 3], [25, 2], [27, 6], [23, 7], [23, 12], [20, 12], [19, 7], [16, 7]]); moss(c, [[36, 56], [44, 56], [44, 64], [41, 64], [40, 60], [36, 60]]);
  }, STONE.ink, 1));
}
const EVENTS = {
  colossus(w) {
    const s = w.s, A = s.arena; colossusArt(s); w.warn('THE FLOOR IS WAKING UP'); const cx = clamp(s.camera.cx, 110, A.w - 110), face = s.add.image(cx, A.gy + 160, 'ev_face').setOrigin(0.5, 1).setDepth(-5.5), g = s.add.graphics().setDepth(-5.4), h = s.add.graphics().setDepth(8), fists = []; let t = 0, n = 0; s.sfx.play('bossIn');
    return (dt) => {
      t += dt; const up = clamp((t - 0.8) / 1.4, 0, 1) * clamp((11.5 - t) / 1.2, 0, 1), e = up * up * (3 - 2 * up), y = A.gy + 160 - 134 * e + 2 * Math.sin(t * 2); if (t < 2.4 && Math.random() < dt * 20) s.cameras.main.shake(90, 0.004); face.setPosition(cx + (t < 2.2 ? rnd(-1, 1) : 0), y); g.clear(); h.clear();
      if (e > 0.6) { const l = alive(s)[0], look = l ? clamp((l.x - cx) / 40, -5, 5) : 0, b = Math.sin(t * 1.3) > 0.97 ? 1 : 6; for (const q of [-30, 28]) { g.fillStyle(0xffb03a, 0.3).fillRect(cx + q - 13, y - 78, 28, 14); g.fillStyle(0xffd86a, 1).fillRect(cx + q - 9, y - 74, 20, b); g.fillStyle(0xffffff, 1).fillRect(cx + q - 2 + look, y - 74, 6, b); } }
      if (t > 2.6 && t < 9.4 && t > 2.6 + n * 1.5) { n++; const l = alive(s).filter((f) => Math.abs(f.x - cx) < 420), f = l[Math.floor(Math.random() * l.length)]; if (f) { fists.push({ x: Math.round(clamp(f.x + f.body.velocity.x * 0.3, 30, A.w - 30)), t: 0, hit: new Set(), im: s.add.image(0, 0, 'ev_fist').setOrigin(0.5, 0).setDepth(-3).setVisible(false) }); s.sfx.play('tell', { x: f.x }); } }
      for (const q of fists) { q.t += dt; if (q.t < 0.85) { mark(s, h, q.x, A.gy, 46, q.t); continue; } const u = q.t - 0.85, H = u < 0.12 ? u / 0.12 : u < 0.9 ? 1 : Math.max(0, 1 - (u - 0.9) / 0.35); if (!q.on) { q.on = true; q.im.setVisible(true); s.cameras.main.shake(200, 0.01); s.sfx.play('hitBig', { x: q.x, rate: 0.6 }); s.spark(q.x, A.gy - 6, [[138, 114, 170], [70, 54, 96], [255, 255, 255]], 16); w.alive.scare(q.x, A.gy); } q.im.setPosition(q.x, A.gy - 78 * H + 2).setCrop(0, 0, 60, Math.max(1, 78 * H)); if (u < 0.3) for (const f of alive(s)) if (!q.hit.has(f) && Math.abs(f.x - q.x) < 28 && f.body.bottom > A.gy - 82) { q.hit.add(f); hurt(f, 12, Math.sign(f.x - q.x) || 1, 1.25, 1.15, 'up'); s.fx('big', Math.round(f.x), Math.round(f.y), 1); s.hitStop(0.07); } if (u > 1.3) { q.im.destroy(); q.dead = true; } }
      for (let i = fists.length - 1; i >= 0; i--) if (fists[i].dead) fists.splice(i, 1); if (t < 12) return true; face.destroy(); g.destroy(); h.destroy(); fists.forEach((q) => q.im.destroy()); return false;
    };
  },
  worm(w) {
    const s = w.s, A = s.arena, eat = (w.worms = (w.worms || 0) + 1) % 2 === 0;
    texOnce(s, 'ev_worm', () => inked(40, 38, (c) => {
      const L = '#e89c74', M = '#c8735a', S = '#ac5c50', D = '#7e3c42', X = '#5a2838';
      for (const [a, b, z] of [[12, 2, D], [22, 2, D], [12, 36, X], [22, 36, X]]) poly(c, [[a, b === 2 ? 7 : 31], [a + 3, b], [a + 6, b === 2 ? 7 : 31]], z);      // bristles
      poly(c, [[10, 4], [30, 4], [37, 11], [37, 27], [30, 34], [10, 34], [3, 27], [3, 11]], M); poly(c, [[10, 4], [30, 4], [37, 11], [3, 11]], L); poly(c, [[3, 11], [10, 14], [10, 24], [3, 27]], M); poly(c, [[3, 27], [37, 27], [30, 34], [10, 34]], D); poly(c, [[3, 23], [37, 23], [37, 27], [3, 27]], S);
      for (const q of [13, 26]) { run(c, [[q - 1, 4], [q + 3, 12], [q + 3, 26], [q - 1, 34]], D, 2); run(c, [[q + 2, 6], [q + 5, 12], [q + 5, 22]], L, 1); }
    }, '#422a2a', 2));
    texOnce(s, 'ev_wormhead', () => inked(58, 58, (c) => {
      const L = '#e89c74', M = '#c8735a', S = '#ac5c50', D = '#7e3c42', X = '#5a2838', T = '#fff2d4', U = '#d8ac90';
      poly(c, [[16, 3], [38, 3], [50, 10], [55, 20], [55, 38], [50, 48], [38, 55], [16, 55], [6, 45], [2, 29], [6, 13]], M);
      poly(c, [[16, 3], [38, 3], [30, 14], [14, 16], [6, 13]], L); poly(c, [[6, 13], [14, 16], [12, 30], [2, 29]], L); poly(c, [[2, 29], [12, 30], [16, 44], [6, 45]], S); poly(c, [[6, 45], [16, 44], [32, 48], [38, 55], [16, 55]], D); poly(c, [[32, 48], [50, 48], [38, 55]], X);
      run(c, [[16, 4], [13, 16], [11, 30], [15, 44], [17, 54]], D, 2); run(c, [[18, 7], [16, 16], [14, 28]], L, 1);
      for (const [q, z] of [[[21, 9], [26, 7]], [[9, 36], [11, 40]]].map((v, i) => [v, i ? X : D])) run(c, q, z, 2);
      // the mouth: a thick lip, a throat, two rings of teeth
      const ring = (rx, ry, col, cx = 36, cy = 29) => poly(c, Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 + 0.31; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }), col);
      ring(21, 25, X); ring(20, 24, S); ring(19, 22, L, 35, 27); ring(18, 21, S, 36, 29); ring(16, 19, '#6e2432'); ring(11, 13, '#4a1426', 37, 30); ring(6, 7, '#24081a', 38, 31);
      const fang = (n, rx, ry, len, w, col, off) => { for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n + off, at = (da, k) => [36 + Math.cos(a + da) * rx * k, 29 + Math.sin(a + da) * ry * k]; poly(c, [at(-w, 1), at(0, len), at(w, 1)], col); } };
      fang(7, 10, 12, 0.5, 0.2, U, 0.45); fang(10, 17, 20, 0.6, 0.2, T, 0);
    }, '#422a2a', 2));
    if (eat) return swallow(w); w.warn('SOMETHING IS DIGGING'); const g = s.add.graphics().setDepth(5), L = alive(s), tg = L[Math.floor(Math.random() * L.length)], from = Math.random() < 0.5 ? -40 : A.w + 40, dir = from < 0 ? 1 : -1; let t = 0, x = from, tx = tg ? tg.x : A.w / 2, up = null, hit = new Set(); const seg = Array.from({ length: 13 }, (_, i) => s.add.image(-99, -99, i ? 'ev_worm' : 'ev_wormhead').setDepth(7 - i * 0.01).setScale(i ? 1 - i * 0.045 : 1).setVisible(false));
    return (dt) => {
      t += dt; g.clear(); if (up === null) { if (tg && !tg.dead && t < 1.7) tx = tg.x - dir * 60; x += (tx - x) * Math.min(1, dt * 2.2); for (let i = 0; i < 6; i++) { const q = 1 - i / 6; g.fillStyle(i % 2 ? 0xe0a868 : 0xc88a50, 1).fillEllipse(x - dir * i * 13, A.gy + 2, 34 * q + 8, 15 * q + 3 * Math.sin(t * 20 + i)); } if (Math.random() < dt * 30) s.spark(Math.round(x), A.gy - 5, [[240, 200, 144], [200, 138, 80]], 4); if (t > 1.8) mark(s, g, x, A.gy, 50, t); if (t > 2.6) { up = 0; s.sfx.play('bossIn', { x }); s.cameras.main.shake(350, 0.012); w.alive.scare(x, A.gy, 300); seg.forEach((q) => q.setVisible(true)); } return true; }
      up += dt; let any = false; seg.forEach((q, i) => { const u = (up - i * 0.062) / 1.25; if (u < 0 || u > 1) { q.setPosition(-200, -200); if (u < 1) any = true; return; } any = true; const px = x + dir * 215 * u, py = A.gy + 34 - Math.sin(u * Math.PI) * 175; q.setPosition(Math.round(px), Math.round(py)).setAngle(Math.atan2(-Math.cos(u * Math.PI) * 175 * Math.PI, dir * 215) * 57.3 + (i ? 0 : 0)); if (py > A.gy - 6 && i % 3 === 0 && Math.random() < 0.4) s.spark(Math.round(px), A.gy - 4, [[240, 200, 144], [255, 255, 255]], 3); for (const f of alive(s)) if (!hit.has(f) && Math.hypot(f.x - px, f.y - py) < (i ? 26 : 38)) { hit.add(f); hurt(f, i ? 9 : 15, dir, 1.0, i ? 0.95 : 1.25, 'up'); s.fx('big', Math.round(f.x), Math.round(f.y), dir); s.hitStop(0.08); } });
      if (any) return true; seg.forEach((q) => q.destroy()); g.destroy(); return false;
    };
  },
  flip(w) {
    const s = w.s; w.warn('GRAVITY IS TIRED'); let t = 0; return (dt) => { t += dt; const k = t < 1.6 ? 1 : t < 2.1 ? 1 - 4 * (t - 1.6) : t < 9 ? -1 : t < 9.5 ? -1 + 4 * (t - 9) : 1; if (t > 1.6 && !w.lowG) { w.lowG = 0.5; s.sfx.play('whoosh', { rate: 0.4, vol: 1.5 }); s.cameras.main.shake(250, 0.01); } if (t > 9) w.lowG = 0; s.camera.flip = Math.abs(k) < 0.08 ? 0.08 * (Math.sign(k) || 1) : k; if (t < 9.5) return true; s.camera.flip = 1; w.lowG = 0; return false; };
  },
  twin(w) {
    const s = w.s, A = s.arena, L = s.fighters.filter((f) => !f.dead), src = L[Math.floor(Math.random() * L.length)]; if (!src || src.character.twins) return EVENTS.flip(w); w.warn('WHO IS IN THE MIRROR?');
    texOnce(s, 'ev_mirror', () => inked(46, 82, (c) => {
      const H = '#ffe68a', G = '#f0b83c', B = '#b8742e', X = '#7c4628';
      const oval = (rx, ry, col, cy = 43) => poly(c, [[23 - rx * 0.45, cy - ry], [23 + rx * 0.45, cy - ry], [23 + rx * 0.85, cy - ry * 0.68], [23 + rx, cy - ry * 0.28], [23 + rx, cy + ry * 0.28], [23 + rx * 0.85, cy + ry * 0.68], [23 + rx * 0.45, cy + ry], [23 - rx * 0.45, cy + ry], [23 - rx * 0.85, cy + ry * 0.68], [23 - rx, cy + ry * 0.28], [23 - rx, cy - ry * 0.28], [23 - rx * 0.85, cy - ry * 0.68]], col);
      for (const q of [8, 38]) poly(c, [[q - 3, 72], [q + 3, 72], [q + (q < 23 ? -2 : 6), 81], [q + (q < 23 ? -6 : 2), 81]], q < 23 ? G : B);      // claw feet
      oval(21, 35, G); poly(c, [[2, 33], [5, 19], [14, 8], [23, 8], [23, 13], [15, 14], [8, 24], [6, 43], [2, 53]], H); poly(c, [[44, 33], [44, 53], [41, 67], [32, 78], [14, 78], [15, 73], [31, 73], [38, 63], [40, 43]], B);
      oval(16, 30, X); oval(14, 28, '#3c3470');
      poly(c, [[9, 30], [16, 17], [30, 15], [33, 18], [10, 56], [9, 52]], '#5470b4'); poly(c, [[12, 28], [18, 19], [24, 18], [10, 40], [9, 36]], '#9cc8ee'); poly(c, [[35, 24], [37, 30], [22, 71], [17, 70]], '#4a5698');
      // someone is waiting in there
      poly(c, [[21, 33], [27, 33], [30, 37], [30, 43], [27, 47], [21, 47], [18, 43], [18, 37]], '#2a0c2c'); poly(c, [[22, 46], [26, 46], [28, 62], [31, 70], [27, 70], [24, 62], [21, 70], [17, 70], [20, 62]], '#2a0c2c'); run(c, [[23, 50], [15, 56]], '#2a0c2c', 3); run(c, [[25, 50], [33, 55]], '#2a0c2c', 3);
      // crest with a ruby
      poly(c, [[10, 10], [17, 7], [19, 3], [23, 1], [27, 3], [29, 7], [36, 10], [30, 13], [16, 13]], G); poly(c, [[10, 10], [17, 7], [19, 3], [23, 1], [21, 8], [16, 13]], H); poly(c, [[23, 3], [27, 7], [23, 12], [19, 7]], '#e0404e'); poly(c, [[23, 3], [19, 7], [23, 7]], '#ff9a94'); poly(c, [[23, 12], [27, 7], [23, 7]], '#98244a');
      for (const [a, b] of [[4, 43], [40, 43], [21, 74]]) { box(c, a, b - 1, 3, 3, X); box(c, a, b - 1, 2, 2, H); }
    }, '#422a2a', 1));
    const x = clamp(A.w - src.x, 60, A.w - 60), m = s.add.image(x, A.gy + 2, 'ev_mirror').setOrigin(0.5, 1).setDepth(-3).setScale(1, 0.02); let t = 0, tw = null;
    return (dt) => {
      t += dt; if (t < 1.8) { m.setScale(1, Math.min(1, t * 1.6)); return true; }
      if (!tw) { tw = new Fighter(s, x, s.standY, { name: 'EVIL', colors: { near: [120, 10, 30], far: [214, 60, 70] }, facing: src.x < x ? -1 : 1, character: src.character.id, hat: src.hat, item: null, traits: { ...src.traits } }); s.physics.add.collider(tw, s.platforms); tw.uid += 0; tw.team = -50; tw.slot = 9; tw.evil = true; tw.combo.comboDamage = 0; w.extras.push(tw); tw.brain = new BotBrain(0.7); s.vfx('ring', x, Math.round(A.gy - 40), 1, 60, 3); s.sfx.play('glassBreak', { x, vol: 1.2 }); w.fight.crack(x, A.gy - 40, 0.8); s.popText(x, A.gy - 96, 'HELLO ME', [255, 60, 80]); s.tweens.add({ targets: m, alpha: 0, delay: 300, duration: 300 }); }
      if (tw.dead) { tw = null; } else { const foes = s.fighters.filter((f) => !f.dead), f = foes.sort((a, b) => Math.abs(a.x - tw.x) - Math.abs(b.x - tw.x))[0]; if (f && dt > 0) { tw.brain.think(tw, f, dt, A); } tw.step([tw.brain], dt); if (tw.x < -40 || tw.x > A.w + 40 || tw.y > A.h + 40 || tw.percent > 110) t = 99; }
      if (t < 15 && tw) return true; if (tw) { s.spark(Math.round(tw.x), Math.round(tw.y), [[214, 60, 70], [120, 10, 30], [255, 255, 255]], 20); s.sfx.play('glassBreak', { x: tw.x }); s.popText(tw.x, tw.y - 36, tw.percent > 60 ? 'SHATTERED!' : 'BYE ME', [255, 60, 80]); w.extras.splice(w.extras.indexOf(tw), 1); tw.destroy(); } m.destroy(); return false;
    };
  },
  volcano(w) {
    const s = w.s, A = s.arena; w.warn('THE VOLCANO IS JEALOUS'); const L = s.fighters.filter((f) => !f.dead).sort((a, b) => b.stocks - a.stocks || a.percent - b.percent), lead = L[0], g = s.add.graphics().setDepth(8), glow = s.add.rectangle(-300, -300, A.w + 600, A.h + 600, 0xff3a10, 0).setOrigin(0, 0).setDepth(-3.3), balls = []; let t = 0, n = 0;
    texOnce(s, 'ev_lava', () => inked(22, 22, (c) => {
      poly(c, [[7, 1], [14, 2], [19, 6], [21, 13], [17, 19], [9, 21], [3, 17], [1, 9]], '#8a2c30');
      poly(c, [[7, 3], [14, 4], [18, 8], [19, 13], [15, 17], [9, 19], [4, 15], [3, 9]], '#ff6a2a'); poly(c, [[7, 3], [14, 4], [11, 8], [5, 13], [3, 9]], '#ff9c32');
      poly(c, [[8, 6], [13, 7], [15, 11], [12, 15], [7, 13], [6, 9]], '#ffd24a'); poly(c, [[8, 7], [12, 8], [10, 11], [7, 11]], '#fff4b4');
      poly(c, [[15, 4], [19, 8], [15, 9]], '#5a2430'); poly(c, [[4, 15], [8, 14], [9, 19]], '#5a2430'); poly(c, [[17, 14], [21, 13], [17, 19], [15, 17]], '#5a2430');
    }, '#422a2a', 1));
    return (dt) => {
      t += dt; glow.setAlpha(0.14 * Math.min(1, t) * Math.min(1, Math.max(0, 9 - t))); g.clear(); if (Math.random() < dt * 6) s.cameras.main.shake(80, 0.003);
      if (t > 1.2 && n < 9 && t > 1.2 + n * 0.62) { n++; const f = lead && !lead.dead ? lead : alive(s)[0]; if (f) { const x = Math.round(clamp(f.x + f.body.velocity.x * 0.45 + rnd(-24, 24), 14, A.w - 14)); balls.push({ x, t: 0, im: s.add.image(x + 60, -60, 'ev_lava').setDepth(9) }); s.sfx.play('fireCrackle', { x }); if (n === 1) s.popText(f.x, f.y - 42, 'IT HATES YOU', [255, 110, 40]); } }
      for (const b of balls) { if (b.done) continue; b.t += dt; const u = b.t / 1.05, fl = s.floorAt(b.x, 10) ?? A.gy; mark(s, g, b.x, fl, 30, b.t); b.im.setPosition(b.x + 90 * (1 - u), -50 + (fl + 44) * u * u).setAngle(b.t * 500); g.fillStyle(0xffb03a, 0.6).fillCircle(b.im.x + 7, b.im.y - 12, 6).fillStyle(0xff6a2a, 0.4).fillCircle(b.im.x + 13, b.im.y - 23, 4); if (u >= 1) { b.done = true; b.im.destroy(); s.explode({ x: b.x, y: Math.round(fl - 6), owner: null, kind: 'blast', dmg: 10, radius: 30 }); if (n % 3 === 0) s.addPatch(null, b.x, fl); } }
      if (t < 8.6) return true; g.destroy(); glow.destroy(); balls.forEach((b) => !b.done && b.im.destroy()); return false;
    };
  },
  meteors(w) { const s = w.s, k = EVENTS.volcano, r = k({ ...w, s, fight: w.fight, warn: () => w.warn('METEOR SHOWER') }); return r; },
  lightning(w) {
    const s = w.s, A = s.arena, g = s.add.graphics().setDepth(8); w.warn('DO NOT STAND UP HIGH'); let t = 0, n = 0, x = 0; return (dt) => { t += dt; g.clear(); const c = t - 1 - n * 1.5; if (t > 1 && n < 5 && c > 0) { if (c < 0.95) { if (c < 0.55) { const f = alive(s).sort((a, b) => a.y - b.y)[0]; x = f ? f.x : A.w / 2; } mark(s, g, x, s.floorAt(x, 10) ?? A.gy, 26, c); } else { n++; w.bolt(x, s.floorAt(x, 10) ?? A.gy); s.match.flash(0.5, 0.16, 0xe8f4ff); s.cameras.main.shake(220, 0.011); s.sfx.play('boom', { x, vol: 1, rate: 1.4 }); w.alive.scare(x, A.gy, 260); for (const f of alive(s)) if (Math.abs(f.x - x) < 21) { hurt(f, 13, Math.sign(f.x - x) || 1, 1.2, 1.0, 'up'); f.stun = Math.max(f.stun, 0.5); } } } if (t < 9.2) return true; g.destroy(); return false; };
  },
  stampede(w) {
    const s = w.s, A = s.arena, b = w.alive.beasts[0], kind = b ? b.k : null; if (!kind) return EVENTS.lightning(w); w.warn('STAMPEDE'); const dir = Math.random() < 0.5 ? 1 : -1, herd = Array.from({ length: 16 }, (_, i) => ({ x: (dir > 0 ? -40 : A.w + 40) - dir * i * rnd(16, 34), y: A.gy, vy: 0, z: rnd(1.1, i % 5 === 0 ? 2.6 : 1.7), im: s.add.image(-99, 0, `beast_${kind}0`).setOrigin(0.5, 1).setDepth(5).setFlipX(dir < 0) })), cd = new Map(); let t = 0;
    return (dt) => { t += dt; if (t < 1.2) { if (Math.random() < dt * 14) s.cameras.main.shake(70, 0.003); return true; } let any = false; for (const q of herd) { q.x += dir * 215 * dt; q.vy += 700 * dt; q.y = Math.min(A.gy, q.y + q.vy * dt); if (q.y >= A.gy) q.vy = -rnd(60, 130); q.im.setPosition(Math.round(q.x), Math.round(q.y)).setScale(q.z).setTexture(`beast_${kind}${Math.floor(t * 14) % 2}`); if (dir > 0 ? q.x < A.w + 60 : q.x > -60) any = true; for (const f of alive(s)) if (!((cd.get(f) || 0) > t) && Math.abs(f.x - q.x) < 8 * q.z && f.body.bottom > q.y - 11 * q.z) { cd.set(f, t + 0.7); hurt(f, 5, dir, 0.9, 0.65, 'swept'); s.sfx.play('hitSmall', { x: f.x, rate: 1.4 }); } } if (any) return true; herd.forEach((q) => q.im.destroy()); return false; };
  },
};

/** the worm eats the stage: teeth close over the screen, and you are fighting in its belly until it feels sick */
function swallow(w) {
  const s = w.s, A = s.arena, V = s.view, ui = s.uiAdd.graphics().setDepth(57); w.warn('IT IS HUNGRY NOW'); let t = 0, bel = null, st = 0; const drops = [], g = s.add.graphics().setDepth(8);
  const teeth = (k) => { ui.clear(); if (k <= 0) return; const h = (V.h / 2 + 22) * k, n = Math.ceil(V.w / 34); ui.fillStyle(0x5a1424).fillRect(0, 0, V.w, Math.max(0, h - 18)).fillRect(0, V.h - Math.max(0, h - 18), V.w, V.h); for (let i = 0; i <= n; i++) { ui.fillStyle(0xfff6dc).fillTriangle(i * 34 - 17, h - 20, i * 34 + 17, h - 20, i * 34, h + 12).fillTriangle(i * 34 - 34, V.h - h + 20, i * 34, V.h - h + 20, i * 34 - 17, V.h - h - 12); ui.fillStyle(0xd8c89a).fillTriangle(i * 34 + 4, h - 20, i * 34 + 17, h - 20, i * 34, h + 12); } };
  const belly = () => {      // flat planes of flesh, two rows of ribs (the far one paler and cooler), a gum floor with what it ate last
    const cv = canvas(A.w + 120, A.gy + 220), c = cv.getContext('2d'), k = kit(anySeed()), W = cv.width, G = A.gy;
    const sheet = (y0, y1, cw, ch, tones, pick) => { const nx = Math.ceil(W / cw) + 1, ny = Math.ceil((y1 - y0) / ch), P = []; for (let j = 0; j <= ny; j++) { P[j] = []; for (let i = 0; i <= nx; i++) P[j][i] = [i * cw - (j % 2) * cw / 2 + (i && i < nx ? Math.round(k.f(-cw * 0.22, cw * 0.22)) : 0), y0 + j * ch + (j && j < ny ? Math.round(k.f(-ch * 0.2, ch * 0.2)) : 0)]; } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = P[j][i], b = P[j][i + 1], d = P[j + 1][i], e = P[j + 1][i + 1], n = pick(j / ny) + (k.f(0, 1) > 0.7 ? 1 : 0); poly(c, [a, b, d], tones[Math.min(tones.length - 1, n + 1)]); poly(c, [b, e, d], tones[Math.min(tones.length - 1, n)]); } };
    box(c, 0, 0, W, G, '#4c1c3c'); sheet(0, G, 56, 46, ['#3c1436', '#4c1a3c', '#5a2042', '#6a2846', '#7a304a', '#8a3a50'], (u) => Math.floor(u * 3.6));
    const rib = (x0, wd, bend, tones) => { const n = 7, pt = (i, o) => { const u = i / n; return [x0 + Math.sin(u * Math.PI) * bend + o * (1 - 0.35 * Math.sin(u * Math.PI)), G * u]; }; for (let i = 0; i < n; i++) { poly(c, [pt(i, -wd - 2), pt(i, wd + 2), pt(i + 1, wd + 2), pt(i + 1, -wd - 2)], tones[3]); poly(c, [pt(i, -wd), pt(i, wd), pt(i + 1, wd), pt(i + 1, -wd)], tones[1]); poly(c, [pt(i, -wd), pt(i, 0), pt(i + 1, -wd * 0.2), pt(i + 1, -wd)], tones[0]); poly(c, [pt(i, wd * 0.4), pt(i, wd), pt(i + 1, wd), pt(i + 1, wd * 0.4)], tones[2]); const a = pt(i + 1, -wd - 1), b = pt(i + 1, wd + 1); line(c, a[0], a[1], b[0], b[1], 2, tones[3]); } };
    for (let i = 0; i * 86 < W + 40; i++) rib(i * 86 + 62, 3, 16, ['#96546c', '#844660', '#6e3656', '#5a2a4c']);
    for (let i = 0; i * 86 < W + 40; i++) { const x = i * 86 + 18; rib(x, 7, 26, ['#e2bca8', '#c4929a', '#9a6684', '#4a1c38']); poly(c, [[x - 18, 0], [x + 18, 0], [x + 7, 13], [x, 22], [x - 7, 13]], '#7c3048'); poly(c, [[x - 18, 0], [x, 0], [x, 22], [x - 7, 13]], '#94405a'); }
    // lumps clinging to the wall
    for (let i = 0; i < W / 60; i++) { const x = Math.round(k.f(0, W)), y = Math.round(i % 2 ? G - k.f(2, 14) : k.f(20, G - 40)), r = Math.round(k.f(5, 11)); poly(c, [[x - r - 1, y], [x - r * 0.4, y - r * 0.8 - 1], [x + r * 0.6, y - r * 0.7 - 1], [x + r + 1, y], [x + r * 0.5, y + r * 0.7 + 1], [x - r * 0.6, y + r * 0.6 + 1]], '#4a1632'); poly(c, [[x - r, y], [x - r * 0.4, y - r * 0.8], [x + r * 0.6, y - r * 0.7], [x + r, y], [x + r * 0.5, y + r * 0.7], [x - r * 0.6, y + r * 0.6]], '#a84460'); poly(c, [[x - r, y], [x - r * 0.4, y - r * 0.8], [x + r * 0.6, y - r * 0.7], [x, y - r * 0.1]], '#d06878'); }
    // the floor: a flat walkable lip, then great wet folds
    box(c, 0, G, W, 220, '#5c1832'); sheet(G + 12, G + 220, 62, 34, ['#3e0e28', '#4e132e', '#5c1832', '#6c1e38', '#7c2640'], (u) => Math.floor((1 - u) * 3.4));
    for (let x = -10, i = 0; x < W; i++) { const w = Math.round(k.f(26, 46)), h = Math.round(k.f(11, 18)); poly(c, [[x, G], [x + w, G], [x + w - 4, G + h - 4], [x + w * 0.6, G + h], [x + 5, G + h - 3]], '#b8445e'); poly(c, [[x, G], [x + w * 0.55, G], [x + w * 0.35, G + h - 5], [x + 5, G + h - 3]], '#dc6a78'); run(c, [[x, G], [x + 5, G + h - 3], [x + w * 0.6, G + h], [x + w - 4, G + h - 4], [x + w, G]], '#4a1230', 1); x += w; }
    box(c, 0, G, W, 3, '#f29a9c'); box(c, 0, G, W, 1, '#ffd0c4');
    // half digested: bones and a skull
    const bone = (x, y, a) => { const dx = Math.cos(a) * 9, dy = Math.sin(a) * 9; for (const [col, t] of [['#4a1c38', 5], ['#d8bcb0', 3]]) { line(c, x - dx, y - dy, x + dx, y + dy, t, col); for (const q of [-1, 1]) for (const z of [-2, 2]) box(c, x + q * dx - dy * z / 9 - t / 2, y + q * dy + dx * z / 9 - t / 2, t, t, col); } };
    for (let i = 0; i < W / 130; i++) bone(Math.round(i * 130 + k.f(10, 90)), Math.round(G + k.f(30, 56)), k.f(-0.7, 0.7));
    const sx = Math.round(W * k.f(0.25, 0.7)), sy = G + 30; poly(c, [[sx - 10, sy - 3], [sx - 6, sy - 10], [sx + 6, sy - 10], [sx + 10, sy - 3], [sx + 7, sy + 4], [sx + 4, sy + 9], [sx - 4, sy + 9], [sx - 7, sy + 4]], '#4a1c38'); poly(c, [[sx - 8, sy - 3], [sx - 5, sy - 8], [sx + 5, sy - 8], [sx + 8, sy - 3], [sx + 5, sy + 3], [sx + 3, sy + 7], [sx - 3, sy + 7], [sx - 5, sy + 3]], '#d8bcb0'); poly(c, [[sx - 8, sy - 3], [sx - 5, sy - 8], [sx + 5, sy - 8], [sx, sy - 5]], '#f4e0cc'); for (const q of [-5, 2]) box(c, sx + q, sy - 3, 4, 4, '#4a1c38'); for (const q of [-2, 1]) box(c, sx + q, sy + 4, 1, 3, '#4a1c38');
    return cv;
  };
  return (dt) => {
    t += dt; if (st === 0) { if (t < 1.4) { if (Math.random() < dt * 14) s.cameras.main.shake(90, 0.006); return true; } const k = clamp((t - 1.4) / 0.5, 0, 1); teeth(k); if (k >= 1) { st = 1; t = 0; s.sfx.play('hitBig', { rate: 0.5 }); s.cameras.main.shake(400, 0.014); s.textures.exists('ev_belly') && s.textures.remove('ev_belly'); s.textures.addCanvas('ev_belly', belly()); bel = s.add.image(-60, 0, 'ev_belly').setOrigin(0, 0).setDepth(-3.7); } return true; }
    if (st === 1) { teeth(1 - clamp((t - 0.25) / 0.5, 0, 1)); if (t > 0.3 && t < 0.35) s.match.banner('INSIDE THE WORM', [255, 180, 190], 4, 0.9, 0.28); bel.y = Math.round(1.5 * Math.sin(t * 5)); g.clear(); if (t > 1.5 && Math.random() < dt * 2.4) drops.push({ x: rnd(16, A.w - 16), y: 10, v: 0 }); for (const d of drops) { d.v += 420 * dt; d.y += d.v * dt; g.fillStyle(0x9aff5a, 0.95).fillCircle(d.x, d.y, 4).fillStyle(0xe8ffc8, 1).fillRect(d.x - 1, d.y - 3, 2, 2); for (const f of alive(s)) if (!d.hit && Math.abs(f.x - d.x) < 11 && d.y > f.body.top && d.y < f.body.bottom) { d.hit = true; f.percent += 3; f.flash = 0.08; s.spark(Math.round(d.x), Math.round(d.y), [[154, 255, 90], [232, 255, 200]], 7); s.sfx.play('splash', { x: d.x, vol: 0.6 }); } if (d.y > A.gy) { d.hit = true; } } for (let i = drops.length - 1; i >= 0; i--) if (drops[i].hit) drops.splice(i, 1); if (t < 13) return true; st = 2; t = 0; s.sfx.play('burp', { vol: 1.4 }); s.match.banner('BUUURP', [154, 255, 90], 7, 0.7, 0.3); return true; }
    const k = t < 0.35 ? t / 0.35 : 1 - clamp((t - 0.4) / 0.4, 0, 1); teeth(k); if (t > 0.35 && bel) { bel.destroy(); bel = null; g.destroy(); s.cameras.main.shake(400, 0.014); for (const f of alive(s)) { hurt(f, 6, f.facing * -1, 1.5, 1.1, 'up'); } } if (t < 0.9) return true; ui.destroy(); return false;
  };
}
export const STAGE_EVENTS = { ruins: ['colossus'], desert: ['worm'], chamber: ['twin', 'flip'], scorched: ['volcano'], wild: ['meteors', 'lightning', 'stampede', 'twin', 'flip'] };
export const startEvent = (w, name) => EVENTS[name](w);
void hexInt; void tex; void PLAYER;
