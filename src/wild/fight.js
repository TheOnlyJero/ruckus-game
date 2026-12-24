/**
 * What a fight does to the world (the Wild director owns one of these, src/wild/Wild.js):
 *   crack   the glass of the screen splits       crater / outline   dents in the floor, a chalk drawing where he was last hit
 *   tear    a hole ripped in the backdrop: another made-up world shows through. The 4th one rips the whole backdrop away
 *   clash   two blows meet: mash HIT            ghosts   a knocked out fighter comes back as a ghost and throws banana peels
 *   comic   a combo of 10 turns the picture into a comic panel, 30 into the whole page     Replay   the final blow again, as a film
 */
import { pixelText } from '../ui/PixelText.js';
import { kit, anySeed, filmName, filmQuote, hexInt } from './seed.js';
import { poly, line, ell, disc, box, canvas, thing, tex, texOnce } from './paint.js';
import { generateWorld, paintBackdrop } from './world.js';
import { BIOMES } from './biomes.js';

const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WORDS = ['POW', 'BONK', 'BIFF', 'WHAM', 'THWACK', 'KRUNCH', 'SPLAT', 'OOF', 'BOING', 'YEET'];
/** a ragged ring of points */
const ragged = (x, y, r, n, amp, k) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, q = r * (1 + (k.r() - 0.5) * amp) * (i % 2 ? 0.9 : 1.08); return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.92]; });

export const peelTexture = (s) => texOnce(s, 'wild_peel', () => thing(19, 13, (c) => { const Y = '#ffd83a', D = '#e0a020'; poly(c, [[8, 3], [11, 3], [13, 9], [6, 9]], '#fff2b0'); for (const [x0, y0, x1, y1] of [[8, 4, 2, 10], [10, 4, 16, 10], [9, 5, 8, 11]]) { line(c, x0, y0, x1, y1, 3, Y); line(c, x1 - 1, y1, x1 + 1, y1, 2, D); } box(c, 8, 1, 3, 3, '#7a5a20'); }));

export class Fight {
  constructor(w) { this.w = w; this.s = w.s; this.cracks = []; this.decals = []; this.ghosts = []; this.peels = []; this.tears = 0; this.cl = null; this.clashCd = 4; this.page = null; this.st = new Map(); this.others = null; }
  get on() { return this.w.full; }

  // ---------------------------------------------------------------- the glass
  crack(x, y, p = 0.6) {
    const s = this.s, Q = s.camera.rect, Z = s.camera.z, g = s.uiAdd.graphics().setDepth(58), sx = (x - Q.x) * Z, sy = (y - Q.y) * Z, L = [], n = Math.round(6 + p * 6);
    for (let i = 0; i < n; i++) { let a = i / n * 6.28 + rnd(-0.2, 0.2), px = sx, py = sy; const q = [[px, py]]; for (let j = 0; j < 3 + p * 3; j++) { a += rnd(-0.5, 0.5); const d = rnd(8, 26) * (0.6 + p); px += Math.cos(a) * d; py += Math.sin(a) * d; q.push([px, py]); } L.push(q); }
    for (const [o, col, al] of [[1, 0x08060a, 0.45], [0, 0xffffff, 0.95]]) { g.lineStyle(1, col, al); for (const q of L) { g.beginPath(); q.forEach((v, i) => (i ? g.lineTo(Math.round(v[0]) + o, Math.round(v[1]) + o) : g.moveTo(v[0] + o, v[1] + o))); g.strokePath(); } for (let i = 0; i < n; i++) { const a = L[i], b = L[(i + 1) % n]; if (i % 3 !== 1) g.lineBetween(a[1][0] + o, a[1][1] + o, b[1][0] + o, b[1][1] + o); } }
    const bits = p > 0.8 ? Array.from({ length: 9 }, () => ({ x: sx, y: sy, vx: rnd(-150, 150), vy: rnd(-190, -20), r: rnd(3, 9), a: rnd(0, 6), g: s.uiAdd.graphics().setDepth(58) })) : [];
    this.cracks.push({ g, t: 0, life: 0.9 + p, bits }); if (this.cracks.length > 3) this.cracks[0].t = 9; s.sfx.play('glassBreak', { x, vol: 0.25 + 0.4 * p, rate: 1.4 });
  }
  crackTick(dt) {
    this.cracks = this.cracks.filter((c) => {
      c.t += dt; c.g.setAlpha(Math.min(1, (c.life - c.t) * 3)); for (const b of c.bits) { b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 7; b.g.clear().fillStyle(0xe8f8ff, 0.8 * Math.max(0, 1 - c.t / c.life)); b.g.fillTriangle(b.x + Math.cos(b.a) * b.r, b.y + Math.sin(b.a) * b.r, b.x + Math.cos(b.a + 2) * b.r, b.y + Math.sin(b.a + 2) * b.r * 0.6, b.x + Math.cos(b.a + 4) * b.r * 0.5, b.y + Math.sin(b.a + 4) * b.r); }
      if (c.t < c.life) return true; c.g.destroy(); c.bits.forEach((b) => b.g.destroy()); return false;
    });
  }

  // ---------------------------------------------------------------- marks that stay
  decal(o) { this.decals.push(o); while (this.decals.length > 12) this.decals.shift().destroy(); return o; }
  crater(x, y, p = 0.5) {
    const s = this.s; if (Math.abs(y - s.arena.gy) > 6 || s.floorAt(x, y - 4) == null) return;
    const w = Math.round(26 + 30 * p), k = kit(anySeed()), cv = canvas(w + 24, 26), c = cv.getContext('2d'), m = cv.width / 2;
    for (let i = 0; i < 6; i++) { let px = m + k.f(-w * 0.4, w * 0.4), py = 9; for (let j = 0; j < 4; j++) { const nx = px + k.f(-6, 6), ny = py + k.f(2, 6); line(c, px, py, nx, ny, 1, 'rgba(10,5,20,0.7)'); px = nx; py = ny; } }
    ell(c, m, 8, w / 2, 5 + 4 * p, '#120a1a', 0, 1); ell(c, m, 8, w / 2 - 3, 3 + 3 * p, '#2a1a30', 0, 1);
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const r = k.f(2, 4.5); ell(c, m + d * (w / 2 + i * 3 - 1), 8, r + 1, r, i % 2 ? '#6a5a68' : '#8d7c88', -1, 0); }
    this.decal(s.add.image(Math.round(x), y - 8, tex(s, `wild_crater${(this.cn = ((this.cn || 0) + 1) % 12)}`, cv)).setOrigin(0.5, 0).setDepth(-3.9));
    s.vfx('wave', Math.round(x), y, 1, 2, 0); s.cameras.main.shake(140, 0.006); s.spark(Math.round(x), y - 4, [[214, 196, 164], [140, 120, 130], [255, 255, 255]], 12);
  }
  /** the police were here */
  outline(f, x, y) {
    const s = this.s, src = f.tex.getSourceImage ? f.tex.getSourceImage() : f.tex.canvas, w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data, cv = canvas(w, h), c = cv.getContext('2d'), a = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 100;
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) if (!a(i, j) && (a(i + 1, j) || a(i - 1, j) || a(i, j + 1) || a(i, j - 1)) && Math.random() < 0.86) box(c, i, j, Math.random() < 0.3 ? 2 : 1, 1, '#ffffff');
    const n = this.on_ = (this.on_ || 0) + 1, A = s.arena; box(c, w / 2 + 16, h - 22, 9, 10, '#1a1020'); box(c, w / 2 + 17, h - 21, 7, 8, '#ffd83a');
    this.decal(s.add.image(Math.round(clamp(x, 30, A.w - 30)), Math.round(clamp(y, 60, A.gy - 34)), tex(s, `wild_chalk${n % 8}`, cv)).setDepth(-3.8).setAlpha(0.85).setAngle(rnd(-14, 14)));
  }
  /** a hole in the backdrop */
  other() {
    if (this.others) return this.others; const s = this.s, a = s.arena, W = Math.min(a.w, s.view.w), now = s.wildWorld ? s.wildWorld.g.b.id : '', l = BIOMES.filter((b) => b.id !== now), g = generateWorld(W, a.h, a.gy, anySeed(), { biome: l[Math.floor(Math.random() * l.length)].id, shape: 'flat' });
    return (this.others = { cv: paintBackdrop(g, 200), g, W });
  }
  tear(x, y, R = 56) {
    const s = this.s, a = s.arena, o = this.other(), k = kit(anySeed()); x = Math.round(clamp(x, 60, a.w - 60)); y = Math.round(clamp(y, 64, a.gy - R - 6));
    if (++this.tears === 4) { this.rip(x, y); return; }
    const z = R * 2 + 24, m = z / 2, cv = canvas(z, z), c = cv.getContext('2d'), hole = ragged(m, m, R, 22, 0.34, k), rim = hole.map(([px, py]) => [m + (px - m) * 1.1 + k.f(-2, 2), m + (py - m) * 1.1 + k.f(-2, 2)]);
    poly(c, rim.map(([px, py]) => [px + 2, py + 3]), 'rgba(10,5,20,0.4)'); poly(c, rim, '#f6f0e2'); const h2 = canvas(z, z), q = h2.getContext('2d'); poly(q, hole, '#000'); q.globalCompositeOperation = 'source-in'; q.drawImage(o.cv, -(60 + (x % o.W) - m), -(y - m)); c.drawImage(h2, 0, 0);
    for (let i = 0; i < 6; i++) { const [px, py] = hole[k.i(0, 21)], dx = (m - px) * 0.3, dy = (m - py) * 0.3; poly(c, [[px - dy * 0.5, py + dx * 0.5], [px + dx, py + dy], [px + dy * 0.5, py - dx * 0.5]], i % 2 ? '#ffffff' : '#d9cfb8'); }
    const im = s.add.image(x, y, tex(s, `wild_tear${this.tears}`, cv)).setDepth(-6).setScale(0.1); s.tweens.add({ targets: im, scale: 1, duration: 160, ease: 'Back.easeOut' }); (this.holes || (this.holes = [])).push(im); this.scraps(x, y, 8); s.sfx.play('whoosh', { x, rate: 0.6, vol: 1.3 });
  }
  scraps(x, y, n) { const s = this.s; for (let i = 0; i < n; i++) { const r = s.add.rectangle(x, y, rnd(3, 8), rnd(2, 5), i % 2 ? 0xffffff : 0xe6dcc4).setDepth(-3).setAngle(rnd(0, 180)); s.tweens.add({ targets: r, x: x + rnd(-90, 90), y: y + rnd(40, 150), angle: rnd(-400, 400), alpha: 0, duration: rnd(700, 1400), onComplete: () => r.destroy() }); } }
  /** the whole backdrop comes down */
  rip(x, y) {
    const s = this.s, a = s.arena, o = this.other(), wild = !!s.wildWorld, key = tex(s, 'wild_rip', o.cv), big = a.w > o.W + 10, objs = [], W0 = o.cv.width;
    for (let i = big ? -1 : 0; i < (big ? Math.ceil(a.w / W0) + 1 : 1); i++) { const im = s.add.image(-60 + i * W0, 0, key).setOrigin(0, 0).setDepth(-6.2).setFlipX(!!(i & 1)); if (!wild) im.setCrop(0, 0, W0, a.gy - 3); objs.push(im); }
    const mg = s.make.graphics({ add: false }), mask = mg.createGeometryMask(); objs.forEach((im) => im.setMask(mask)); const rim = s.add.graphics().setDepth(-6.1), k = kit(anySeed()), base = ragged(0, 0, 1, 40, 0.3, k), st = { r: 30 };
    s.match.banner('NEW WORLD', [255, 255, 255], 5, 0.7, 0.26); s.match.flash(0.5, 0.2); s.cameras.main.shake(420, 0.012); s.sfx.play('koFinal'); this.w.say('NEW WORLD'); this.scraps(x, y, 26);
    s.tweens.add({ targets: st, r: a.w * 1.3, duration: 760, ease: 'Quad.easeIn', onUpdate: () => { const p = base.map(([px, py]) => ({ x: x + px * st.r, y: y + py * st.r })); mg.clear().fillStyle(0xffffff).fillPoints(p, true); rim.clear().lineStyle(9, 0xf6f0e2, 1).strokePoints(p, true); }, onComplete: () => { objs.forEach((im) => im.clearMask()); (this.holes || []).splice(0).forEach((im) => im.destroy()); mg.destroy(); rim.destroy(); this.others = null; this.tears = 0; } });
    if (this.ripped) this.ripped.forEach((im) => s.time.delayedCall(900, () => im.destroy())); this.ripped = objs; for (const l of objs) l.setDepth(-6.2 + (this.ripN = ((this.ripN || 0) + 1)) * 0.001);
  }

  // ---------------------------------------------------------------- two blows meet
  clashCheck(all) {
    if (!this.on || this.cl || this.clashCd > 0 || this.s.netSession || this.s.fighters.length !== 2) return;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j]; if (a.team === b.team || !a.move || !b.move || a.move.special || b.move.special || a.move.grab || b.move.grab || a.facing === b.facing || !this.s.fighters.includes(a) || !this.s.fighters.includes(b)) continue;
      const p = a.hitbox(), q = b.hitbox(); if (!p || !q || p.x > q.x + q.w || q.x > p.x + p.w || p.y > q.y + q.h || q.y > p.y + p.h) continue;
      this.cl = { a, b, t: 1.35, x: (a.x + b.x) / 2, y: (Math.max(p.y, q.y) + Math.min(p.y + p.h, q.y + q.h)) / 2, na: a.mashN || 0, nb: b.mashN || 0, bot: [0, 0], ax: a.x, bx: b.x, g: this.s.add.graphics().setDepth(80), txt: this.s.add.image(0, 0, pixelText(this.s, 'MASH HIT!', [255, 255, 255], 3, 2)).setDepth(81) };
      this.s.sfx.play('parryChime', { x: this.cl.x }); this.s.sfx.play('hitBig', { x: this.cl.x }); this.crack(this.cl.x, this.cl.y, 0.4); this.s.match.flash(0.35, 0.12); this.w.say('CLASH'); return;
    }
  }
  clashTick(rdt) {
    const c = this.cl; if (!c) return; const s = this.s; s.freezeT = Math.max(s.freezeT, 0.12); c.t -= rdt;
    const human = (f) => f === s.fighters[0] || s.two, rate = 4.4 + 4.2 * (s.brain ? s.brain.level ?? 0.95 : 0.5); if (!human(c.a)) c.bot[0] += rate * rdt * rnd(0.6, 1.4); if (!human(c.b)) c.bot[1] += rate * rdt * rnd(0.6, 1.4);
    const A = (human(c.a) ? (c.a.mashN || 0) - c.na : c.bot[0]), B = (human(c.b) ? (c.b.mashN || 0) - c.nb : c.bot[1]), k = clamp(0.5 + (A - B) * 0.07, 0.06, 0.94), left = c.ax < c.bx ? k : 1 - k, cl = (f) => (f.colors.near[0] << 16) | (f.colors.near[1] << 8) | f.colors.near[2], L = c.ax < c.bx ? c.a : c.b, R = L === c.a ? c.b : c.a, g = c.g.clear(), y = Math.round(c.y - 62);
    c.a.x = c.ax + rnd(-1.5, 1.5); c.b.x = c.bx + rnd(-1.5, 1.5); c.txt.setPosition(Math.round(c.x), y - 14).setScale(1 + 0.12 * Math.sin(c.t * 30));
    g.fillStyle(0x08060a).fillRect(c.x - 47, y - 1, 94, 11).fillStyle(0xffffff).fillRect(c.x - 46, y, 92, 9).fillStyle(cl(L)).fillRect(c.x - 45, y + 1, Math.round(90 * left), 7).fillStyle(cl(R)).fillRect(c.x - 45 + Math.round(90 * left), y + 1, 90 - Math.round(90 * left), 7).fillStyle(0xffffff).fillRect(c.x - 46 + Math.round(90 * left), y - 3, 3, 15);
    for (let i = 0; i < 7; i++) { let a = rnd(0, 6.28), px = c.x, py = c.y; g.lineStyle(i % 3 ? 1 : 2, i % 2 ? 0xffffff : 0x00b4ff, 1).beginPath().moveTo(px, py); for (let j = 0; j < 4; j++) { a += rnd(-0.8, 0.8); px += Math.cos(a) * rnd(5, 13); py += Math.sin(a) * rnd(5, 13); g.lineTo(px, py); } g.strokePath(); }
    g.fillStyle(0xffffff).fillCircle(c.x, c.y, 5 + 3 * Math.sin(c.t * 40));
    if (c.t > 0 && k > 0.07 && k < 0.93) return;
    c.g.destroy(); c.txt.destroy(); c.a.x = c.ax; c.b.x = c.bx; this.cl = null; this.clashCd = 7; s.freezeT = 0.05; c.a.move = c.b.move = null; c.a.lastHitBy = {}; c.b.lastHitBy = {};
    if (Math.abs(A - B) < 1.5) { for (const [f, d] of [[c.a, Math.sign(c.ax - c.bx) || 1], [c.b, Math.sign(c.bx - c.ax) || -1]]) f.setVelocity(d * 230, -110); s.popText(c.x, c.y - 30, 'DRAW!', [255, 255, 255]); s.vfx('ring', Math.round(c.x), Math.round(c.y), 1, 50, 0); return; }
    const win = A > B ? c.a : c.b, lose = A > B ? c.b : c.a, dir = Math.sign(lose.x - win.x) || win.facing; lose.guarding = false; lose.invuln = 0;
    if (lose.receive({ id: -7, dmg: 14, dir, knock: { angle: 0.55, mul: 1.35 }, reaction: 'snap', src: win }) === 'hit') { win.stats.hits++; win.stats.dealt += 14; } s.popText(win.x, win.y - 38, 'OVERPOWERED!', [0, 180, 255]); this.crack(c.x, c.y, 1); s.fx('big', Math.round(c.x), Math.round(c.y), dir); s.sfx.play('hitBig', { x: c.x, rate: 0.8 }); s.cameras.main.shake(260, 0.012); s.impactFrame(c.x, c.y, dir, 'heavy', s.impactWho(win, lose)); this.w.medal('clash', win);
  }

  // ---------------------------------------------------------------- ghosts
  ghost(f, x, y) {
    const s = this.s, Q = s.camera.rect, src = f.tex.getSourceImage ? f.tex.getSourceImage() : f.tex.canvas, w = src.width, cv = canvas(w, src.height + 4), c = cv.getContext('2d'); c.drawImage(src, 0, 4); c.globalCompositeOperation = 'source-atop'; box(c, 0, 0, w, cv.height, '#dff2ff'); c.globalCompositeOperation = 'source-over';
    c.clearRect(0, cv.height * 0.74, w, cv.height); for (let i = -6; i < 7; i++) box(c, w / 2 + i, cv.height * 0.72, 1, 6 + 4 * Math.sin(i * 1.1), '#dff2ff'); ell(c, w / 2 + 2, 30, 8, 2, '#ffd83a'); ell(c, w / 2 + 2, 30, 5, 1, '#fff6c8');
    this.ghosts.push({ f, t: 0, x: clamp(x, Q.x + 40, Q.x + Q.w - 40), y: clamp(y, Q.y + 70, s.arena.gy - 60), n: 0, was: f.mashN || 0, img: s.add.image(0, 0, tex(s, `wild_ghost${f.uid}`, cv)).setDepth(60).setAlpha(0) }); s.sfx.play('respawn', { x, rate: 0.5 });
  }
  peel(x, y, vx, by) { const s = this.s; this.peels.push({ x, y, vx, vy: -60, by, t: 0, on: false, img: s.add.image(x, y, peelTexture(s)).setDepth(7) }); if (this.peels.length > 7) this.peels[0].t = 99; s.sfx.play('whoosh', { x, rate: 1.8 }); }
  ghostTick(dt) {
    const s = this.s;
    this.ghosts = this.ghosts.filter((g) => {
      g.t += dt; const foe = s.fighters.find((o) => o !== g.f && !o.dead && o.team !== g.f.team), q = g.f, me = q === s.fighters[0] || (s.two && !!s.fighters.includes(q)), press = me && (q.mashN || 0) > g.was; g.was = q.mashN || 0;
      const tx = foe ? foe.x : g.x, drive = me && Math.abs(q.ghostX || 0) > 0.2 ? q.ghostX : clamp((tx - g.x) / 60, -1, 1) * 0.7; g.x = clamp(g.x + drive * 130 * dt, 20, s.arena.w - 20); const hover = s.arena.gy - 125 + 8 * Math.sin(g.t * 3); g.y += (hover - g.y) * Math.min(1, dt * 3);
      if (g.n < 3 && g.t > 0.5 && (press || g.t > 1.2 + g.n * 1.15) && foe) { g.n++; this.peel(g.x, g.y + 14, clamp((foe.x + foe.body.velocity.x * 0.4 - g.x) * 1.1, -170, 170), q); }
      g.img.setPosition(Math.round(g.x), Math.round(g.y)).setAlpha(Math.min(0.82, g.t * 3) * Math.min(1, (5 - g.t) * 2)).setFlipX(drive < 0); if (g.t < 5 && s.match.state === 'fight') return true; g.img.destroy(); return false;
    });
    this.peels = this.peels.filter((p) => {
      p.t += dt; if (!p.on) { p.vy += 620 * dt; p.x += p.vx * dt; const y0 = p.y; p.y += p.vy * dt; p.img.setAngle(p.t * 500); const fl = s.floorAt(p.x, y0 - 2); if (fl != null && p.y >= fl - 5 && p.vy > 0) { p.on = true; p.y = fl - 5; p.img.setAngle(0); } if (p.y > s.arena.h + 60) p.t = 99; }
      p.img.setPosition(Math.round(p.x), Math.round(p.y)).setAlpha(Math.min(1, (13 - p.t) * 2));
      for (const f of s.targets) if (p.t < 90 && f !== p.by && f.team !== (p.by ? p.by.team : -9) && !f.dead && Math.abs(f.x - p.x) < 11 && f.body.bottom > p.y - 5 && f.body.top < p.y + 6 && (!p.on || Math.abs(f.body.velocity.x) > 26)) { const dir = Math.sign(f.body.velocity.x) || 1, r = f.receive({ src: p.by, id: 61000 + Math.floor(Math.random() * 1e5), dmg: 6, dir, knock: { angle: 0.95, mul: 0.7 }, reaction: 'swept' }); if (r === 'hit') { s.popText(f.x, f.y - 32, 'BANANA!', [255, 216, 58]); s.sfx.play('whoosh', { x: f.x, rate: 1.9 }); this.w.medal('banana', p.by); p.t = 99; } }
      if (p.t < 13) return true; p.img.destroy(); return false;
    });
  }

  // ---------------------------------------------------------------- the comic page
  word(x, y, str) {
    const s = this.s, k = kit(anySeed()), w = str.length * 12 + 34, h = 44, key = `wild_word_${str}`; texOnce(s, key, () => thing(w, h, (c) => { const p = ragged(w / 2, h / 2, 20, 22, 0.5, k).map(([px, py]) => [w / 2 + (px - w / 2) * (w / 44) * 0.92, py]); poly(c, p, '#ff3b4a'); poly(c, p.map(([px, py]) => [w / 2 + (px - w / 2) * 0.82, h / 2 + (py - h / 2) * 0.8]), '#ffe23a'); c.drawImage(s.textures.get(pixelText(s, str, [255, 255, 255], 3, 2)).getSourceImage(), Math.round(w / 2 - str.length * 6), 15); }));
    const im = s.add.image(x + rnd(-14, 14), y - rnd(18, 34), key).setDepth(79).setScale(0.3).setAngle(rnd(-16, 16)); s.tweens.add({ targets: im, scale: 1, duration: 90, ease: 'Back.easeOut' }); s.tweens.add({ targets: im, alpha: 0, y: im.y - 8, delay: 420, duration: 160, onComplete: () => im.destroy() });
  }
  comic(level, who) {
    const s = this.s, W = s.view.w, H = s.view.h; if (this.page && this.page.level >= level) { this.page.t = level > 1 ? 7 : 3; return; } if (this.page) this.unpage();
    texOnce(s, 'wild_dots', () => { const t = canvas(6, 6), c = t.getContext('2d'); disc(c, 3, 3, 1.6, '#08060a'); return t; });
    const o = [], g = s.uiAdd.graphics().setDepth(36), d = s.uiAdd.tileSprite(0, 0, W, H, 'wild_dots').setOrigin(0, 0).setDepth(34).setAlpha(level > 1 ? 0.2 : 0.1), tint = s.uiAdd.rectangle(0, 0, W, H, level > 1 ? 0xffe9b0 : 0xffffff, level > 1 ? 0.26 : 0.08).setOrigin(0, 0).setDepth(33), e = 7, J = () => rnd(-3, 3); o.push(g, d, tint);
    g.fillStyle(0xffffff); g.fillPoints([{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: e + J() }, { x: 0, y: e + J() }], true).fillPoints([{ x: 0, y: H }, { x: W, y: H }, { x: W, y: H - e + J() }, { x: 0, y: H - e + J() }], true).fillPoints([{ x: 0, y: 0 }, { x: e + J(), y: 0 }, { x: e + J(), y: H }, { x: 0, y: H }], true).fillPoints([{ x: W, y: 0 }, { x: W - e + J(), y: 0 }, { x: W - e + J(), y: H }, { x: W, y: H }], true); g.lineStyle(3, 0x08060a, 1).strokeRect(e, e, W - 2 * e, H - 2 * e);
    if (level > 1) { g.fillStyle(0xffffff).fillPoints([{ x: W * 0.24, y: 0 }, { x: W * 0.24 + 7, y: 0 }, { x: W * 0.17 + 7, y: 74 }, { x: W * 0.17, y: 74 }], true).fillPoints([{ x: 0, y: 70 }, { x: W * 0.17 + 7, y: 70 }, { x: W * 0.17 + 7, y: 77 }, { x: 0, y: 77 }], true); }
    const cap = level > 1 ? `ISSUE 30: ${who} CANNOT BE STOPPED` : `MEANWHILE ${who} WILL NOT STOP HITTING`, cw = cap.length * 4 + 14, cx = Math.round(W / 2 - cw / 2), cy = H * 0.24; g.fillStyle(0x08060a).fillRect(cx - 2, cy - 2, cw + 4, 17).fillStyle(0xffe23a).fillRect(cx, cy, cw, 13); o.push(s.uiAdd.image(W / 2, cy + 7, pixelText(s, cap, [8, 6, 10], 1, 0)).setDepth(37));
    this.page = { level, t: level > 1 ? 7 : 3, o }; s.sfx.play('critPop', { vol: 1 }); if (level > 1) { s.match.flash(0.8, 0.2); this.w.say('COMIC COMBO'); }
  }
  unpage() { if (this.page) this.page.o.forEach((q) => q.destroy()); this.page = null; }

  // ---------------------------------------------------------------- called by the director
  hit(att, vic, px, py, dir, dmg) {
    const n = att.combo ? att.combo.count : 0, pc = vic.percent || 0; if (this.st.get(vic)) Object.assign(this.st.get(vic), { hx: vic.x, hy: vic.y, src: true });
    if (n >= 4 || this.page) this.word(px, py, WORDS[Math.floor(Math.random() * WORDS.length)]); if (this.on && n >= 30) this.comic(2, att.fname || 'P1'); else if (this.on && n >= 10) this.comic(1, att.fname || 'P1');
    if (pc > 95 && dmg >= 8 || pc > 160) this.crack(px, py, Math.min(1, 0.25 + pc / 260)); if (pc >= 210 && Math.random() < 0.5) this.tear(px, py - 20, 46);
  }
  ko(f, ex, ey, fin) {
    const s = this.s, m = this.st.get(f), r = s.camera.rect; this.crack(clamp(ex, r.x + 10, r.x + r.w - 10), clamp(ey, r.y + 30, r.y + r.h - 40), 1); if (m && m.src && f.tex) this.outline(f, m.hx, m.hy); if (!s.horde && !s.skyforge) this.tear(clamp(ex, r.x + 70, r.x + r.w - 70), clamp(ey, 80, s.arena.gy - 70)); if (m) m.src = false;
    if (this.on && !fin && !s.netSession && !s.skyforge && !s.horde) this.ghost(f, ex, ey);
  }
  update(rdt, dt) {
    this.crackTick(rdt); this.clashTick(rdt); this.clashCd = Math.max(0, this.clashCd - dt); this.ghostTick(dt); if (this.page && (this.page.t -= rdt) <= 0) this.unpage();
    for (const f of this.s.fighters) { let m = this.st.get(f); if (!m) this.st.set(f, m = { vy: 0, hx: f.x, hy: f.y }); if (f.dead || f.puppet) { m.vy = 0; continue; } const b = f.body, g = b.blocked.down || b.touching.down; if (g && m.vy > 430 && f.stun > 0) this.crater(f.x, b.bottom, clamp((m.vy - 430) / 500, 0.2, 1)); m.vy = g ? 0 : b.velocity.y; }
  }
}

/** THE FILM: the last seconds are kept as they happen; after the last K.O. a title card and the final blow again in slow motion. A press skips it */
const FPS = 30, KEEP = 62;
export class Replay {
  constructor(w) { this.w = w; this.s = w.s; this.fr = []; this.acc = 0; this.phase = null; this.tail = 0.5; }
  record(rdt) {
    const s = this.s, m = s.match; if (this.phase || !(m.state === 'fight' || (m.state === 'finish' && (this.tail -= rdt) > 0))) return; this.acc += rdt; if (this.acc < 1 / FPS) return; this.acc = 0;
    const old = this.fr.length >= KEEP ? this.fr.shift() : null; this.fr.push(s.fighters.map((f, i) => { const src = f.tex.getSourceImage ? f.tex.getSourceImage() : f.tex.canvas, cv = old ? old[i].cv : canvas(src.width, src.height), c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); if (!f.dead) c.drawImage(src, 0, 0); return { cv, x: f.x, y: f.y, fl: f.flipX, dead: f.dead }; }));
  }
  /** true while the film runs (the results wait for it) */
  play(rdt) {
    const s = this.s, m = s.match; if (this.phase === 'done' || this.fr.length < 20) return false; const W = s.view.w, H = s.view.h, mash = s.fighters.reduce((n, f) => n + (f.mashN || 0), 0);
    if (!this.phase) {
      this.phase = 'card'; this.t = 0; this.mash = mash; const k = kit(anySeed()), win = m.winner, who = (win.epi || win.fname || 'P1'), col = win.colors.near, o = this.o = [], add = (q) => { o.push(q); return q; }; add(s.uiAdd.rectangle(0, 0, W, H, 0x08060a).setOrigin(0, 0).setDepth(96));
      const g = add(s.uiAdd.graphics().setDepth(97)); g.fillStyle((col[0] << 16) | (col[1] << 8) | col[2]).fillPoints([{ x: 0, y: H * 0.33 }, { x: W, y: H * 0.27 }, { x: W, y: H * 0.66 }, { x: 0, y: H * 0.72 }], true).fillStyle(0x00b4ff).fillPoints([{ x: 0, y: H * 0.72 }, { x: W, y: H * 0.66 }, { x: W, y: H * 0.68 }, { x: 0, y: H * 0.74 }], true);
      const T = (y, str, c, z, sh) => add(s.uiAdd.image(W / 2, y, pixelText(s, str, c, Math.min(z, Math.max(1, Math.floor((W - 30) / (str.length * 4)))), sh)).setDepth(98)); T(H * 0.24, `${who} IN`, [255, 255, 255], 2, 0); T(H * 0.5, filmName(k), [255, 255, 255], 5, 3); T(H * 0.8, filmQuote(k), [170, 176, 196], 1, 0); this.card = o.slice(); this.w.say('INSTANT REPLAY'); s.sfx.play('ready', { rate: 0.6 }); return true;
    }
    this.t += rdt; if (this.t > 0.35 && mash > this.mash) { this.end(); return false; }
    if (this.phase === 'card') { if (this.t < 1.55) return true; this.card.forEach((q) => q.destroy()); this.phase = 'film'; this.t = 0; this.ims = s.fighters.map((f, i) => { f.setVisible(false); if (f.wingImg) f.wingImg.setVisible(false); return s.add.image(0, 0, tex(s, `wild_rp${i}`, canvas(this.fr[0][i].cv.width, this.fr[0][i].cv.height))).setDepth(70); }); const g = s.uiAdd.graphics().setDepth(96); g.fillStyle(0x08060a).fillRect(0, 0, W, 26).fillRect(0, H - 26, W, 26); g.fillStyle(0x08060a, 0.13); for (let y = 26; y < H - 26; y += 3) g.fillRect(0, y, W, 1); this.o = [g, s.uiAdd.image(22, 13, pixelText(s, 'REPLAY', [255, 255, 255], 2, 0)).setOrigin(0, 0.5).setDepth(97), (this.rec = s.uiAdd.circle(13, 13, 4, 0xff2d2d).setDepth(97)), s.uiAdd.image(W - 10, H - 13, pixelText(s, 'HIT TO SKIP', [170, 176, 196], 1, 0)).setOrigin(1, 0.5).setDepth(97)]; }
    const i = Math.floor(this.t * FPS * (this.t < 0.7 ? 0.8 : 0.48)), F = this.fr[Math.min(i, this.fr.length - 1)]; this.rec.setVisible(Math.floor(this.t * 3) % 2 === 0); if (i >= this.fr.length + 4) { this.end(); return false; }
    const L = s.fighters.indexOf(m.loser); F.forEach((q, n) => { const t = s.textures.get(`wild_rp${n}`), c = t.getSourceImage().getContext('2d'); c.clearRect(0, 0, q.cv.width, q.cv.height); c.drawImage(q.cv, 0, 0); t.source[0].update(); this.ims[n].setPosition(q.x, q.y).setFlipX(q.fl).setVisible(!q.dead); });
    const v = F[Math.max(0, L)]; if (!v.dead) s.camera.punch = { x: clamp(v.x, 0, s.arena.w), y: v.y, t: 0.5 }; return true;
  }
  end() { this.phase = 'done'; this.o && this.o.forEach((q) => q.destroy()); this.ims && this.ims.forEach((q) => q.destroy()); for (const f of this.s.fighters) if (!f.dead) f.setVisible(true); this.fr = []; }
}
export { hexInt };
