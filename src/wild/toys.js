/**
 * THE TOYS: black hole jar, DO NOT PRESS, vending machine, portal chalk, and what they let loose (cans, anvils, rubber chickens). One class; `mode` says what it is.
 * Works like the bombs (scene.bombs): the host simulates, an online guest shows it from [id, x, y, kind 9, facing, item, owner, aux], aux = mode index * 8 + state.
 */
import { UNITS } from '../config.js';
import { itemFrameTexture } from '../items/Bomb.js';
import { itemById } from '../items/items.js';
import { box, disc, ell, poly, line, thing, texOnce } from './paint.js';
import { ART as CC0, pic } from './cc0art.js';
const FOOD = Object.keys(CC0).filter((n) => n.startsWith('food_'));      // (the vending machine sells real food)

export const TOY_MODES = ['hole', 'button', 'vend', 'can', 'portal', 'anvil', 'chick'];
const rnd = (a, b) => a + Math.random() * (b - a), G = 620;
export const ART = {
  anvil: () => pic('weight'),
  portal: () => thing(24, 52, (c) => {
    const gem = (rx, ry, col) => poly(c, [[12 - rx * 0.45, 26 - ry], [12 + rx * 0.45, 26 - ry], [12 + rx, 26 - ry * 0.5], [12 + rx, 26 + ry * 0.5], [12 + rx * 0.45, 26 + ry], [12 - rx * 0.45, 26 + ry], [12 - rx, 26 + ry * 0.5], [12 - rx, 26 - ry * 0.5]], col);
    gem(11, 25, '#b48cff'); poly(c, [[1, 39], [1, 13], [7, 1], [17, 1], [17, 4], [8, 4], [4, 14], [4, 38]], '#f0e4ff'); poly(c, [[23, 13], [23, 39], [17, 51], [7, 51], [7, 48], [16, 48], [20, 38], [20, 14]], '#7c48d0');
    gem(8, 21, '#5a28b0'); gem(6, 17, '#8450e8'); gem(4, 12, '#c49cff'); gem(2, 7, '#fff4ff');
    for (const [x, y, w, h, col] of [[6, 14, 2, 7, '#c49cff'], [8, 11, 4, 2, '#c49cff'], [16, 31, 2, 7, '#c49cff'], [12, 39, 4, 2, '#c49cff'], [15, 14, 2, 3, '#ffb0ec'], [7, 36, 2, 3, '#ffb0ec']]) box(c, x, y, w, h, col);
  }, '#3d1f4a'),
};
const HOLES = { hole: 14, button: 9, vend: 19 };

export class Toy {
  constructor(scene, { id, owner = null, oi = -1, mode, x, y, vx = 0, vy = 0, facing = 1, sim = true, item = null, set = false, small = false, col = 0 }) {
    Object.assign(this, { scene, id, owner, oi, mode, x, y, vx, vy, facing, sim, item, set, small, col }); this.kind = 'toy'; this.t = 0; this.st = 0; this.dead = false; this.tx = x; this.ty = y; this.on = false; this.cd = {}; this.n = 0; this.R = HOLES[mode] || 6;
    const id0 = { hole: 'holejar', button: 'button', vend: 'vending', chick: 'chicken' }[mode], it = id0 && itemById(id0), t = it && itemFrameTexture(scene, it, 0);
    this.img = scene.add.image(x, y, t ? t.key : mode === 'can' ? ((f) => texOnce(scene, 'toy_' + f, () => pic(f)))(FOOD[id % FOOD.length]) : texOnce(scene, `toy_${mode}`, ART[mode])).setDepth(mode === 'portal' ? -1 : 6); if (mode === 'portal') this.img.setTint(col ? 0xffb0e0 : 0xffffff).setScale(0.1); this.g = scene.add.graphics().setDepth(mode === 'hole' ? 64 : 5); this.look();
  }
  get aux() { return TOY_MODES.indexOf(this.mode) * 8 + this.st; }
  look() {
    const m = this.img, g = this.g.clear(), t = this.t; m.setPosition(Math.round(this.x), Math.round(this.y));
    if (this.mode === 'hole') {
      m.setVisible(this.st === 0).setAngle(this.on ? 0 : t * 400 * this.facing); if (this.st !== 1) return; const k = Math.min(1, this.ot * 4) * Math.min(1, Math.max(0, 2.3 - this.ot) * 5), r = (this.small ? 11 : 21) * k * (1 + 0.06 * Math.sin(t * 30));
      for (let i = 0; i < 22; i++) { const u = (t * 1.6 + i / 22) % 1, a = i * 2.4 + t * 5 + u * 3, q = r + (1 - u) * (this.small ? 40 : 92) * k; g.fillStyle([0xffffff, 0xff8a3c, 0xb48aff, 0x5ad8ff][i % 4], u).fillRect(Math.round(this.x + Math.cos(a) * q), Math.round(this.y + Math.sin(a) * q * 0.75), 2 + (i % 2), 2); }
      g.fillStyle(0xff8a3c, 0.95).fillEllipse(this.x, this.y, r * 3.2, r * 0.9 + 3 * Math.sin(t * 20)).fillStyle(0xffe08a, 1).fillEllipse(this.x, this.y, r * 2.6, r * 0.5).fillStyle(0x7a2cc8, 1).fillCircle(this.x, this.y, r + 2).fillStyle(0x08040f, 1).fillCircle(this.x, this.y, r); g.fillStyle(0xffe08a, 1).fillRect(this.x - r * 1.2, this.y + r * 0.45, r * 2.4, 2);
    } else if (this.mode === 'button') { m.setAngle(this.on ? 0 : t * 300 * this.facing); if (this.on) { const on = Math.floor(t * 4) % 2; g.fillStyle(0xff3b3b, on ? 0.35 : 0.12).fillCircle(this.x, this.y - 4, 17); } m.setTexture(texOnce(this.scene, this.st ? 'toy_btn1' : 'toy_btn0', () => pic(this.st ? 'button_down' : 'button'))); }
    else if (this.mode === 'vend') { m.setAngle(this.on ? 0 : this.vx * 0.05).setAlpha(t > 5.3 && Math.floor(t * 12) % 2 ? 0.4 : 1); if (this.on && Math.floor(t * 3) % 2) g.fillStyle(0x5ad8ff, 0.2).fillCircle(this.x - 3, this.y - 6, 20); }
    else if (this.mode === 'portal') { const k = Math.min(1, t * 5); m.setScale(k * (1 + 0.08 * Math.sin(t * 7)), k * (1 + 0.04 * Math.sin(t * 9))).setAlpha(t > 14 ? Math.max(0, 15 - t) : 1); for (let i = 0; i < 5; i++) { const a = t * 3 + i * 1.257; g.fillStyle(this.col ? 0xff8ad8 : 0xb48aff, 0.9).fillRect(Math.round(this.x + Math.cos(a) * 14), Math.round(this.y + Math.sin(a) * 27), 2, 2); } }
    else if (this.mode === 'chick') m.setAngle(t * 420 * this.facing).setScale(0.6); else if (this.mode === 'can') m.setAngle(t * 700);
    else if (this.mode === 'anvil' && this.n < 0) { g.fillStyle(0x08060a, 0.35).fillEllipse(this.x, this.gy, 34, 6); }
  }
  hit(f, dmg, dir, angle, mul, reaction = 'snap') {
    const s = this.scene, o = this.owner, r = f.receive({ src: o, id: ++s.bombId + 9500, dmg, dir, knock: { angle, mul }, reaction }), x = Math.round(f.x), y = Math.round(f.y - 4);
    if (r === 'hit') { if (o && o.stats) { o.stats.hits++; o.stats.dealt += dmg; } if (dmg > 2) { s.fx(dmg > 9 ? 'big' : 'small', x, y, dir); s.hitStop(dmg > 9 ? 0.08 : 0.03); s.sfx.play(dmg > 9 ? 'hitBig' : 'hitSmall', { x }); } } else if (r === 'blocked') { s.fx('block', x, y, dir); s.sfx.play('block', { x }); } return r;
  }
  near(f, w, h) { const b = f.body; return this.x > b.left - w && this.x < b.right + w && this.y > b.top - h && this.y < b.bottom + h; }
  fall(dt, bounce = 0) {
    const s = this.scene, y0 = this.y + this.R; if (this.on) { const g = s.groundAt(this.x, y0 - 3), p = s.floorAt(this.x, y0 - 3); if (Math.min(g, p ?? 1e9) > y0 + 4) this.on = false; return; }
    this.vy += G * dt; this.x += this.vx * dt; this.y += this.vy * dt; const p = s.floorAt(this.x, y0 - 2), fl = p == null ? 1e9 : p; if (!s.open && (this.x < this.R || this.x > s.arena.w - this.R)) { this.x = Math.max(this.R, Math.min(s.arena.w - this.R, this.x)); this.vx *= -0.5; }
    if (this.vy > 0 && this.y + this.R >= fl) { this.y = fl - this.R; if (bounce && this.vy > 90) { this.vy *= -bounce; this.vx *= 0.7; return true; } this.on = true; this.vx = this.vy = 0; return true; } if (this.y > s.arena.h + 90) this.dead = true;
  }
  update(dt) {
    const s = this.scene, o = this.owner; this.t += dt; const foes = s.targets.filter((f) => f !== o && !f.dead && (!o || f.team !== o.team));
    if (this.mode === 'hole') {
      if (this.st === 0) { if (!this.small) this.fall(dt); if (this.small || (this.on && (!this.set || (this.t > 0.6 && foes.some((f) => Math.abs(f.x - this.x) < 44 && Math.abs(f.y - this.y) < 60)))) || (!this.set && foes.some((f) => this.near(f, 8, 8))) || this.t > 9) { this.st = 1; this.ot = 0; this.y -= this.small ? 0 : 26; s.sfx.play('bossIn', { x: this.x, rate: 1.4 }); } }
      else {
        this.ot += dt; const R = this.small ? 80 : 135, P = this.small ? 700 : 1150; for (const f of foes) { const dx = this.x - f.x, dy = this.y - (f.body.top + f.body.bottom) / 2, d = Math.hypot(dx, dy) || 1; if (d > R) continue; const k = P * (1 - d / R * 0.55) * dt; f.setVelocityX(f.body.velocity.x + dx / d * k); f.setVelocityY(f.body.velocity.y + dy / d * k * 1.25 - (d < 40 ? 500 * dt : 0)); if (d < 30 && !(this.cd[f.uid] > this.ot)) { this.cd[f.uid] = this.ot + 0.4; f.percent += 2; if (o && o.stats) o.stats.dealt += 2; f.flash = 0.06; s.sfx.play('hitSmall', { x: f.x, rate: 1.5, vol: 0.5 }); } }
        for (const b of s.bombs) if (b !== this && b.vx !== undefined && Math.hypot(b.x - this.x, b.y - this.y) < R) { b.vx += Math.sign(this.x - b.x) * 900 * dt; b.vy += Math.sign(this.y - b.y) * 900 * dt; }
        if (this.ot > (this.small ? 0.9 : 2.2)) { for (const f of foes) if (Math.hypot(f.x - this.x, f.y - this.y) < 48) this.hit(f, this.small ? 5 : 10, Math.sign(f.x - this.x) || 1, 0.9, 1.15); s.vfx('ring', Math.round(this.x), Math.round(this.y), 1, 56, 5); s.popText(this.x, this.y - 30, 'BURP!', [180, 138, 255]); s.sfx.play('burp', { x: this.x }); s.cameras.main.shake(160, 0.007); this.dead = true; }
      }
    } else if (this.mode === 'button') {
      this.fall(dt, 0.35); if (this.st) { if ((this.n += dt) > 0.45) this.dead = true; } else { const l = s.targets.find((f) => !f.dead && f.receive && (f !== o || this.t > 0.9) && this.near(f, 5, 5)); if (l) { this.st = 1; press(s, l, this); } else if (this.t > 11) this.dead = true; }
    } else if (this.mode === 'vend') {
      if (!this.on) { if (this.fall(dt)) { s.cameras.main.shake(200, 0.009); s.sfx.play('hitBig', { x: this.x, rate: 0.6 }); s.vfx('wave', Math.round(this.x), Math.round(this.y + this.R), 1, 2, 0); if (s.wild) s.wild.fight.crater(this.x, this.y + this.R, 0.5); } if (Math.abs(this.vx) + Math.abs(this.vy) > 60) for (const f of foes) if (!this.cd[f.uid] && this.near(f, 13, 17)) { this.cd[f.uid] = 1; this.hit(f, 15, Math.sign(this.vx) || Math.sign(f.x - this.x) || 1, 0.55, 1.15); } }
      else if ((this.n += dt) > 0.85 && this.t < 5.6) { this.n = 0; const f = foes.sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0]; if (f && Math.abs(f.x - this.x) < 240) { const d = Math.sign(f.x - this.x) || 1; s.addToy({ owner: o, oi: this.oi, mode: 'can', x: this.x + d * 16, y: this.y - 6, vx: d * 330, vy: -70 - Math.min(120, Math.max(0, this.y - f.y)), facing: d, item: this.item }); s.sfx.play('bombSet', { x: this.x, rate: 1.7 }); } }
      if (this.t > 6) { this.dead = true; s.spark(Math.round(this.x), Math.round(this.y), [[224, 64, 78], [90, 216, 255], [255, 255, 255]], 16); }
    } else if (this.mode === 'can' || this.mode === 'chick') {
      const b = this.fall(dt, 0.55); if (b && this.mode === 'chick') s.sfx.play('honk', { x: this.x, vol: 0.4, rate: rnd(0.9, 1.4) }); for (const f of foes) if (!this.cd[f.uid] && this.near(f, 5, 5) && Math.abs(this.vx) + Math.abs(this.vy) > 40) { this.cd[f.uid] = 1; this.hit(f, this.mode === 'can' ? 4 : 3, Math.sign(this.vx) || 1, 0.6, 0.55); if (this.mode === 'can') this.dead = true; } if (this.t > 2.6) this.dead = true;
    } else if (this.mode === 'anvil') {
      this.gy = s.floorAt(this.x, this.y) ?? s.arena.gy; if (this.t < 0.7) { this.n = -1; } else { this.n = 1; this.vy += 1500 * dt; this.y += this.vy * dt; for (const f of s.targets) if (!f.dead && f !== o && !this.cd[f.uid] && this.near(f, 14, 10)) { this.cd[f.uid] = 1; this.hit(f, 13, Math.sign(f.x - this.x) || 1, 0.35, 1.05, 'fold'); } if (this.y + 11 >= this.gy) { s.cameras.main.shake(150, 0.007); s.sfx.play('block', { x: this.x, rate: 0.5, vol: 1.3 }); if (s.wild) s.wild.fight.crater(this.x, this.gy, 0.3); this.dead = true; s.spark(Math.round(this.x), Math.round(this.gy - 4), [[143, 152, 180], [255, 255, 255]], 10); } }
    } else if (this.mode === 'portal') {
      const twin = s.bombs.find((b) => b !== this && b.kind === 'toy' && b.mode === 'portal' && b.owner === o && !b.dead); this.lk = this.lk || new Map(); if (this.t > 15) this.dead = true;
      if (twin && this.t > 0.25 && twin.t > 0.25) for (const f of s.targets.concat(s.bombs.filter((b) => b.kind !== 'toy' && b.vx !== undefined))) { if (f.dead || !Number.isFinite(f.x)) continue; const body = !!f.body, k = f.portalT || 0; if (s.time.now < k || Math.abs(f.x - this.x) > 9 || Math.abs((body ? (f.body.top + f.body.bottom) / 2 : f.y) - this.y) > 28) continue;
        f.portalT = s.time.now + 700; const dy = body ? f.y - (f.body.top + f.body.bottom) / 2 : 0; if (body && f.setPosition) { const v = { x: f.body.velocity.x, y: f.body.velocity.y }; f.setPosition(twin.x, twin.y + dy); if (f.body.reset) { f.body.reset(twin.x, twin.y + dy); f.setVelocity(v.x * 1.25, Math.min(v.y, 0) - 60); } if (f !== o) f.dizzyT = Math.max(f.dizzyT || 0, 0.9); } else { f.x = twin.x; f.y = twin.y; } s.sfx.play('critPop', { x: this.x, rate: 1.4 }); s.spark(Math.round(twin.x), Math.round(twin.y), [[180, 138, 255], [255, 138, 216], [255, 255, 255]], 14); }
    }
    this.look();
  }
  view(dt) { const k = Math.min(1, dt * 30 + 0.1); if (Math.abs(this.tx - this.x) + Math.abs(this.ty - this.y) > 70) { this.x = this.tx; this.y = this.ty; } else { this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; } this.on = Math.abs(this.ty - this.ly) < 0.5; this.ly = this.ty; this.t += dt; if (this.mode === 'hole' && this.st === 1) this.ot = (this.ot || 0) + dt; this.look(); }
  destroy() { this.dead = true; this.img.destroy(); this.g.destroy(); }
}

/** somebody pressed it. Ten things can happen */
export function press(s, f, b) {
  const x = f.x, W = s.arena.w, foes = s.targets.filter((q) => q !== f && !q.dead && q.team !== f.team), say = (t, c = [255, 90, 90]) => s.popText(x, f.y - 42, t, c), U = UNITS, all = s.bodies.filter((q) => !q.dead); s.sfx.play('tell', { x, vol: 1.4 }); s.match.flash(0.3, 0.12, 0xff5a5a);
  const list = {
    anvils() { say('ANVILS'); for (let i = 0; i < 6; i++) { const t = all[i % all.length], ax = Math.max(20, Math.min(W - 20, t.x + rnd(-60, 60))); s.time.delayedCall(i * 230, () => s.match.state === 'fight' && s.addToy({ mode: 'anvil', x: Math.round(ax), y: Math.max(20, s.camera.rect.y + 14), item: b.item })); } },
    swap() { const q = foes[0]; if (!q || !q.setPosition || !q.body.reset) { list.boom(); return; } say('SWAPPED', [180, 138, 255]); const a = [f.x, f.y], c = [q.x, q.y]; f.body.reset(c[0], c[1]); q.body.reset(a[0], a[1]); f.setPosition(c[0], c[1]); q.setPosition(a[0], a[1]); for (const p of [a, c]) s.spark(Math.round(p[0]), Math.round(p[1]), [[180, 138, 255], [255, 255, 255]], 14); s.sfx.play('critPop', { x }); },
    quake() { say('EARTHQUAKE'); s.cameras.main.shake(500, 0.014); s.sfx.play('bossIn', { x }); for (const q of all) if (q !== f && (q.body.blocked.down || q.body.touching.down)) q.receive({ src: f, id: ++s.bombId + 9600, dmg: 7, dir: Math.sign(q.x - x) || 1, knock: { angle: 1.45, mul: 1.0 }, reaction: 'up' }); },
    heal() { say('FREE SOUP -30%', [122, 224, 90]); f.percent = Math.max(0, f.percent - 30); s.spark(Math.round(x), Math.round(f.y), [[122, 224, 90], [255, 255, 255]], 18); s.sfx.play('respawn', { x }); },
    boom() { say('SELF DESTRUCT'); s.explode({ x: Math.round(b.x), y: Math.round(b.y - 6), owner: null, kind: 'blast', dmg: 12, radius: 46 }); s.cameras.main.shake(220, 0.01); },
    nothing() { say('NOTHING HAPPENED', [255, 255, 255]); s.time.delayedCall(2200, () => { if (s.match.state === 'fight' && !f.dead) { s.popText(f.x, f.y - 42, '...YET', [255, 90, 90]); s.addToy({ mode: 'anvil', x: Math.round(f.x), y: Math.max(20, s.camera.rect.y + 14), item: b.item }); } }); },
    chickens() { say('CHICKENS', [255, 224, 102]); for (let i = 0; i < 9; i++) s.time.delayedCall(i * 120, () => s.match.state === 'fight' && s.addToy({ owner: f, oi: s.fighters.indexOf(f), mode: 'chick', x: Math.max(20, Math.min(W - 20, x + rnd(-150, 150))), y: Math.max(10, s.camera.rect.y), vx: rnd(-70, 70), vy: 60, facing: Math.random() < 0.5 ? 1 : -1, item: b.item })); },
    dizzy() { say('SPINNY', [255, 140, 210]); for (const q of all) q.dizzyT = 3; s.sfx.play('whoosh', { x, rate: 0.5 }); },
    freeze() { say('EVERYBODY FREEZE', [150, 220, 255]); for (const q of foes) if (q.setPosition) { q.holdT = 1.5; q.iceT = 3; s.spark(Math.round(q.x), Math.round(q.y), [[150, 220, 255], [255, 255, 255]], 14); } s.sfx.play('parryChime', { x, rate: 0.7 }); },
    fling() { say('EJECT'); if (f.setVelocityY) f.setVelocityY(-520 * U); s.sfx.play('blastJump', { x }); s.vfx('pillar', Math.round(x), Math.round(f.body.bottom), 1, 90, 3); },
  };
  const k = Object.keys(list); list[k[Math.floor(Math.random() * k.length)]](); if (s.wild) s.wild.medal('button', f);
}

/** a fighter uses a toy (GameScene.useSpecial) */
export function useToy(s, f, kind, aim, moveX) {
  const id = f.item ? f.item.id : 'holejar', dir = f.facing, up = kind === 'tup', down = kind === 'tdown', oi = s.fighters.indexOf(f), o = { owner: f, oi, facing: dir, item: f.item }, top = f.body.top, feet = f.body.bottom, thr = aim < 0 ? [100, -320] : aim > 0 ? [160, -40] : [215, -190], vx = dir * thr[0] * UNITS + f.body.velocity.x * 0.4, vy = thr[1] * UNITS * 0.8;
  const hop = (v = 400) => { f.setVelocity(f.body.velocity.x * 0.5 + Math.sign(moveX || 0) * 70 * UNITS, -v * UNITS); f.blastUsed = true; s.sfx.play('blastJump', { x: f.x }); };
  if (id === 'holejar') { if (up) { hop(); s.addToy({ ...o, mode: 'hole', x: f.x, y: feet - 6, small: true }); } else s.addToy({ ...o, mode: 'hole', x: f.x + dir * (down ? 10 : 12), y: down ? feet - 12 : top + 18, vx: down ? 0 : vx, vy: down ? 0 : vy, set: down }); }
  else if (id === 'button') { if (up) { hop(330); press(s, f, { x: f.x, y: f.y, item: f.item }); } else s.addToy({ ...o, mode: 'button', x: f.x + dir * (down ? 24 : 14), y: down ? feet - 10 : top + 18, vx: down ? 0 : vx * 1.1, vy: down ? 0 : vy }); }
  else if (id === 'vending') { if (up) { hop(380); s.addToy({ ...o, mode: 'vend', x: f.x, y: feet + 4, vy: 260 }); } else s.addToy({ ...o, mode: 'vend', x: f.x + dir * (down ? 26 : 16), y: down ? feet - 20 : top + 6, vx: down ? 0 : vx * 0.95, vy: down ? 0 : vy }); }
  else { const mine = s.bombs.filter((b) => b.kind === 'toy' && b.mode === 'portal' && b.owner === f && !b.dead); if (mine.length > 1) mine[0].dead = true; const last = mine[mine.length - 1], W = s.arena.w, px = Math.max(24, Math.min(W - 24, f.x + dir * (up ? 20 : down ? 14 : 110))), fl = s.floorAt(px, feet - 30); if (up) hop(340); s.addToy({ ...o, mode: 'portal', x: Math.round(px), y: Math.round(up ? Math.max(60, feet - 130) : (fl != null && Math.abs(fl - feet) < 90 ? fl : feet) - 26), col: last && last.col === 0 ? 1 : 0 }); f.specialCd = 1.4; f.portalT = s.time.now + 500; s.sfx.play('critPop', { x: f.x, rate: 1.2 }); }
  if (!up) s.sfx.play('whoosh', { x: f.x, rate: 0.8 });
}
void line; void disc;
