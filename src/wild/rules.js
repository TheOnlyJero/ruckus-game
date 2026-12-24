/** MUTATORS (one or two strange rules a made-up world can have) and the PARTY games. w = the Wild director. */
import { PLAYER, UNITS } from '../config.js';
import { pixelText } from '../ui/PixelText.js';
import { thing, texOnce, box, disc, ell, poly, line } from './paint.js';
import { hurt } from './events.js';
import { peelTexture } from './fight.js';

const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), feet = (f) => f.body.blocked.down || f.body.touching.down;
void peelTexture;
/** id: { name, start(w), step(w, f, dt) for every body, tick(w, dt), bend(w, f, hit) -> hit, struck(w, v, o, hit) } */
export const MUTATORS = {
  moon: { name: 'MOON GRAVITY', start: (w) => { w.baseG = 0.52; } },
  heads: { name: 'BIG HEADS', start: (w) => { for (const f of w.s.fighters) f.animator.renderer.headMul = 1.9; } },
  spring: { name: 'RUBBER FLOOR', step: (w, f) => { const v = f.wasVy || 0; if (feet(f) && v > 190) { f.setVelocityY(-v * 0.62); f.wasVy = 0; w.s.sfx.play('jump', { x: f.x, rate: 0.7, vol: 0.5 }); } else f.wasVy = f.body.velocity.y; } },
  ice: { name: 'SOMEONE WAXED IT', step: (w, f) => { f.iceT = Math.max(f.iceT || 0, 0.1); } },
  glass: { name: 'GLASS BONES', bend: (w, f, h) => ({ ...h, dmg: h.dmg * 1.7 }) },
  espresso: { name: 'TOO MUCH COFFEE', start: (w) => { for (const f of w.s.fighters) { f.hordeSpeed = 1.45; f.styleSpeed *= 0.72; } } },
  bananas: { name: 'BANANA RAIN', tick: (w, dt) => { if (Math.random() < dt * 0.55 && w.fight.peels.length < 6) w.fight.peel(rnd(30, w.s.arena.w - 30), w.s.camera.rect.y + 4, rnd(-40, 40), null); } },
  wind: { name: 'VERY WINDY', tick: (w, dt) => { w.windT = (w.windT || 0) - dt; if (w.windT <= 0) { w.windT = rnd(4, 7); w.windTo = rnd(70, 130) * (Math.random() < 0.5 ? -1 : 1); } w.wind += ((w.windTo || 0) - w.wind) * dt; }, step: (w, f, dt) => { if (!feet(f)) f.setVelocityX(f.body.velocity.x + w.wind * 2.4 * dt); } },
  vampire: { name: 'VAMPIRE RULES', struck: (w, v, o, h) => { if (o && o.percent) o.percent = Math.max(0, o.percent - h.dmg * 0.5); } },
  hops: { name: 'FREE AIR JUMP', start: (w) => { for (const f of w.s.fighters) f.skyJumps = 1; } },
  clingy: { name: 'CLINGY', step: (w, f, dt) => { const o = w.s.fighters.find((q) => q !== f && !q.dead); if (o && Math.abs(o.x - f.x) > 34) f.setVelocityX(f.body.velocity.x + Math.sign(o.x - f.x) * 170 * dt); } },
  junk: { name: 'GARBAGE DAY', start: (w) => { w.garbage = true; } },
};

// ---------------------------------------------------------------------------------------------------- the party games
export const GAMES = {
  wild: { name: 'WILD WORLD', text: 'A NEW WORLD EVERY MATCH WITH STRANGE RULES', opt: {}, muts: 2 },
  stickball: { name: 'STICKBALL', text: 'HIT THE BALL INTO THEIR NET', opt: { shape: 'flat', o: 'bare' }, make: (w) => new Ball(w, false), walls: true },
  hockey: { name: 'BOMB HOCKEY', text: 'THE PUCK IS A BOMB. THE FLOOR IS ICE', opt: { shape: 'flat', biome: 'frost' }, make: (w) => new Ball(w, true), walls: true },
  lava: { name: 'FLOOR IS LAVA', text: 'THE LAVA RISES. CLIMB OR COOK', opt: { rich: true, shape: 'flat', time: 'dusk' }, make: (w) => new Lava(w) },
  potato: { name: 'HOT POTATO', text: 'HIT SOMEONE TO HAND OVER THE BOMB', opt: { shape: 'flat' }, make: (w) => new Potato(w) },
  king: { name: 'KING OF THE HILL', text: 'STAND IN THE LIGHT UNTIL IT IS FULL', opt: { shape: 'flat' }, make: (w) => new King(w) },
};
export const GAME_IDS = Object.keys(GAMES);
const colOf = (f) => (f.colors.near[0] << 16) | (f.colors.near[1] << 8) | f.colors.near[2];
/** a stand-in rival for a bot: walk here, hit this */
const aim = (x, y, me) => ({ x, y, dead: false, stun: 0, percent: 40, guarding: false, move: null, moveAt: 0, facing: me && x > me.x ? -1 : 1, body: { velocity: { x: 0, y: 0 }, blocked: { down: true }, touching: { down: true }, top: y - 20, bottom: y + 20 } });
const lose = (w, f, why) => { const s = w.s; if (f.dead || s.match.state !== 'fight') return; s.match.banner(why, [255, 255, 255], 6, 0.8, 0.27); w.say(why.replace('!', '')); s.match.knockOut(f); };

class Ball {
  constructor(w, puck) {
    this.w = w; this.puck = puck; const s = w.s, A = s.arena; this.R = puck ? 8 : 10; this.hits = new Map(); this.wait = 1; this.fuse = 13; this.reset(); this.trail = [];
    texOnce(s, 'pg_ball', () => thing(24, 24, (c) => { disc(c, 12, 12, 10, '#ffffff'); disc(c, 12, 12, 3.4, '#1a1020'); for (let i = 0; i < 5; i++) { const a = i * 1.257 - 0.4; disc(c, 12 + Math.cos(a) * 9, 12 + Math.sin(a) * 9, 2.4, '#1a1020'); line(c, 12 + Math.cos(a) * 3, 12 + Math.sin(a) * 3, 12 + Math.cos(a) * 8, 12 + Math.sin(a) * 8, 1, '#a8b0c8'); } }));
    texOnce(s, 'pg_puck', () => thing(24, 24, (c) => { disc(c, 12, 14, 8, '#2a2438'); ell(c, 9, 10, 3, 2, '#8a84a8'); box(c, 11, 4, 3, 3, '#8a90a6'); line(c, 12, 4, 17, 1, 1, '#f0c078'); }));
    texOnce(s, 'pg_net', () => thing(34, 78, (c) => { box(c, 0, 0, 34, 4, '#ffffff'); box(c, 30, 0, 4, 78, '#ffffff'); for (let y = 4; y < 78; y += 7) for (let x = 0; x < 30; x++) if (x % 7 === 0 || y % 7 === 4) { box(c, x, y, 1, x % 7 === 0 ? 7 : 1, 'rgba(255,255,255,0.75)'); } }));
    this.im = s.add.image(0, 0, puck ? 'pg_puck' : 'pg_ball').setDepth(6); this.g = s.add.graphics().setDepth(5); s.add.image(-2, A.gy, 'pg_net').setOrigin(0, 1).setDepth(8).setTint(0xffffff); s.add.image(A.w + 2, A.gy, 'pg_net').setOrigin(1, 1).setFlipX(true).setDepth(8);
  }
  reset() { const A = this.w.s.arena; this.x = A.w / 2; this.y = A.gy - 120; this.vx = this.vy = 0; this.wait = 1.1; this.fuse = 13; this.last = null; }
  update(dt) {
    const w = this.w, s = w.s, A = s.arena, R = this.R, GH = 74, GW = 26; if (this.puck) { for (const f of s.bodies) f.iceT = 0.2; this.fuse -= dt; }
    if (this.wait > 0) this.wait -= dt; else { this.vy += (this.puck ? 620 : 430) * dt; }
    this.x += this.vx * dt; const y0 = this.y; this.y += this.vy * dt; this.spin = (this.spin || 0) + this.vx * dt * 5; const fl = s.floorAt(this.x, y0 + R - 2) ?? A.gy;
    if (this.vy > 0 && this.y + R > fl) { this.y = fl - R; this.vy *= this.puck ? -0.25 : -0.78; if (Math.abs(this.vy) < 40) this.vy = 0; else s.sfx.play('bombSet', { x: this.x, vol: 0.5 }); this.vx *= this.puck ? 1 - 0.12 * dt : 0.985; } if (this.y < R + 6) { this.y = R + 6; this.vy = Math.abs(this.vy) * 0.7; } this.vx *= 1 - (this.puck ? 0.18 : 0.28) * dt;
    const low = this.y > A.gy - GH; for (const [side, wx] of [[-1, R], [1, A.w - R]]) if (side < 0 ? this.x < wx : this.x > wx) { if (!low) { this.x = wx; this.vx *= -0.8; } }
    if (low && (this.x < GW - 4 || this.x > A.w - GW + 4) && this.wait <= 0) { const f = s.fighters[this.x < A.w / 2 ? 0 : 1], by = s.fighters[this.x < A.w / 2 ? 1 : 0]; s.vfx('ring', Math.round(this.x), Math.round(this.y), 1, 80, 2); s.sfx.play('critPop'); w.alive.roar(); w.medal('goal', by); this.reset(); lose(w, f, 'GOAL!'); return; }
    for (const f of s.bodies) {
      if (f.dead) continue; const b = f.body, hb = f.move && f.moveAt >= f.move.t[0] && f.moveAt < f.move.t[0] + f.move.t[1] ? f.hitbox() : null;
      if (hb && this.hits.get(f) !== f.moveId && this.x > hb.x - R && this.x < hb.x + hb.w + R && this.y > hb.y - R - 6 && this.y < hb.y + hb.h + R) { this.hits.set(f, f.moveId); const m = f.move, k = Math.min(620, 250 + (m.dmg || 8) * 17), a = clamp(m.knock ? m.knock.angle : 0.5, -0.3, 1.25); this.vx = f.facing * Math.cos(a) * k + b.velocity.x * 0.4; this.vy = -Math.sin(Math.max(this.puck ? 0.08 : 0.3, a)) * k * (this.puck ? 0.7 : 0.95); this.last = f; this.wait = 0; s.hitStop(0.05); s.sfx.play('hitMed', { x: this.x, rate: 1.3 }); s.fx('small', Math.round(this.x), Math.round(this.y), f.facing); s.cameras.main.shake(70, 0.004); }
      else if (this.x > b.left - R && this.x < b.right + R && this.y > b.top - R && this.y < b.bottom + R && this.wait <= 0) { const d = Math.sign(this.x - f.x) || f.facing; if (Math.abs(this.vx) < 150 || Math.sign(this.vx) !== d) { this.vx = d * Math.max(70, Math.abs(b.velocity.x) * 1.15); if (this.y < b.top + 12) this.vy = -170; } }
    }
    if (this.puck && this.fuse <= 0) { s.explode({ x: Math.round(this.x), y: Math.round(this.y), owner: null, kind: 'blast', dmg: 14, radius: 52 }); s.cameras.main.shake(260, 0.012); this.reset(); }
    const g = this.g.clear(); this.trail.unshift([this.x, this.y]); if (this.trail.length > 9) this.trail.pop(); const fast = Math.hypot(this.vx, this.vy) > 260; if (fast) this.trail.forEach(([x, y], i) => g.fillStyle(this.last ? colOf(this.last) : 0xffffff, 0.4 - i * 0.04).fillCircle(x, y, R * (1 - i / 10)));
    if (this.y < 24) g.fillStyle(0xffffff).fillTriangle(this.x - 5, 34, this.x + 5, 34, this.x, 26); this.im.setPosition(Math.round(this.x), Math.round(this.y)).setAngle(this.puck ? 0 : this.spin * 11); if (this.puck) { const hot = this.fuse < 4 && Math.floor(this.fuse * 8) % 2; if (hot) this.im.setTintFill(0xff5a3c); else this.im.clearTint(); g.fillStyle(0xffd23c).fillRect(this.x + 4 + rnd(-1, 1), this.y - 13, 2, 2); }
  }
  aim(me) { const s = this.w.s, dir = me === s.fighters[0] ? 1 : -1, behind = (this.x - me.x) * dir > 6; return behind ? aim(this.x, Math.max(this.y, me.y - 34), me) : aim(this.x - dir * 74, me.y, me); }
}
class Lava {
  constructor(w) { this.w = w; this.t = 0; this.g = w.s.add.graphics().setDepth(9); this.y = w.s.arena.gy + 40; this.cd = new Map(); this.n = 0; }
  update(dt) {
    const w = this.w, s = w.s, A = s.arena; this.t += dt; const P = 13, u = this.t % P, n = Math.floor(this.t / P), top = A.gy - Math.min(34 + n * 9, 66), k = u < 5.5 ? 0 : u < 7 ? (u - 5.5) / 1.5 : u < 11 ? 1 : 1 - (u - 11) / 2; if (u > 3.8 && this.n === n) { this.n++; s.match.banner('LAVA!', [255, 120, 40], 5, 0.8, 0.26); s.sfx.play('bossIn'); w.say('THE FLOOR IS LAVA'); } this.rise = u > 3.6 && u < 11.4;
    this.y = A.gy + 40 - (A.gy + 40 - top) * k * k * (3 - 2 * k) + 2 * Math.sin(this.t * 2); const g = this.g.clear(); if (u > 3.8 && u < 5.6 && Math.floor(this.t * 8) % 2) g.fillStyle(0xff6a2a, 0.35).fillRect(-200, A.gy - 8, A.w + 400, 12); if (this.y > A.gy + 36) return;
    for (let x = -120; x < A.w + 120; x += 4) { const y = this.y + 3 * Math.sin(x * 0.05 + this.t * 3) + 2 * Math.sin(x * 0.13 - this.t * 2); g.fillStyle(0xffe08a).fillRect(x, y, 4, 3).fillStyle(0xff9a2e).fillRect(x, y + 3, 4, 7).fillStyle(0xf0502a, 0.94).fillRect(x, y + 10, 4, 320); } for (let i = 0; i < 9; i++) { const q = (this.t * 0.6 + i * 0.37) % 1, x = (i * 97 + n * 31) % A.w; g.fillStyle(0xffd24a, 1 - q).fillCircle(x, this.y + 4 - q * 18, 3 * (1 - q) + 1); }
    for (const f of s.bodies) if (!f.dead && f.body.bottom > this.y + 6 && !((this.cd.get(f) || 0) > this.t)) { this.cd.set(f, this.t + 0.75); f.invuln = 0; hurt(f, 13, f.x < A.w / 2 ? 1 : -1, 1.42, 1.1, 'up'); f.setVelocityY(Math.min(f.body.velocity.y, -430)); s.spark(Math.round(f.x), Math.round(this.y), [[255, 224, 138], [255, 106, 42]], 14); s.sfx.play('fireCrackle', { x: f.x, vol: 1.3 }); s.popText(f.x, f.y - 38, 'HOT!', [255, 120, 40]); }
  }
  aim(me, foe) { if (!this.rise || me.y < this.w.s.arena.gy - 70) return foe; const l = (this.w.s.wildWorld ? this.w.s.wildWorld.plats : []).filter((p) => p.st === 'on').sort((a, b) => Math.abs(a.x + a.w / 2 - me.x) - Math.abs(b.x + b.w / 2 - me.x))[0]; if (!l) return foe; const q = aim(l.x + l.w / 2, l.y - 25, me); q.climb = true; return q; }
}
class Potato {
  constructor(w) { this.w = w; const s = w.s; this.im = s.add.image(0, 0, texOnce(s, 'pg_potato', () => thing(24, 22, (c) => { ell(c, 12, 13, 9, 7, '#c8924c'); ell(c, 9, 10, 4, 2.4, '#e8bc7a'); for (const [x, y] of [[7, 14], [15, 11], [13, 17]]) box(c, x, y, 2, 1, '#8a5a2c'); box(c, 11, 3, 2, 4, '#5a4a3a'); disc(c, 12, 2, 1.6, '#ff6a2a'); }))).setDepth(61); this.f = null; this.t = 0; this.wait = 1.5; }
  hit(o, v) { if (o === this.f && this.cd <= 0 && this.w.s.fighters.includes(v)) { this.f = v; this.cd = 0.7; this.w.s.popText(v.x, v.y - 48, 'YOURS!', [255, 210, 60]); this.w.s.sfx.play('critPop', { x: v.x }); } }
  update(dt) {
    const w = this.w, s = w.s; this.cd = Math.max(0, (this.cd || 0) - dt); if (!this.f || this.f.dead) { this.im.setVisible(false); if ((this.wait -= dt) <= 0) { const l = s.fighters.filter((f) => !f.dead); this.f = l[Math.floor(Math.random() * l.length)]; this.t = rnd(9, 15); this.wait = 2.2; this.beep = 0; if (this.f) s.popText(this.f.x, this.f.y - 48, 'HOT POTATO', [255, 210, 60]); } return; }
    this.t -= dt; this.beep -= dt; if (this.beep <= 0) { this.beep = clamp(this.t * 0.09, 0.09, 0.8); s.sfx.play('bombSet', { x: this.f.x, rate: 2 }); this.big = 1; } this.big = Math.max(0, (this.big || 0) - dt * 6); this.im.setVisible(true).setPosition(Math.round(this.f.x), Math.round(this.f.body.top - 13)).setScale(1 + this.big * 0.35); if (this.t < 3 && this.big > 0.5) this.im.setTintFill(0xff5a3c); else this.im.clearTint(); this.f.hordeSpeed = 1.18; for (const q of s.fighters) if (q !== this.f) q.hordeSpeed = 1;
    if (this.t <= 0) { const f = this.f; this.f = null; s.boom(Math.round(f.x), Math.round(f.y), 'blast'); s.boom(Math.round(f.x), Math.round(f.body.bottom), 'pillar'); s.cameras.main.shake(320, 0.014); lose(w, f, 'BAKED!'); }
  }
  aim(me, foe) { return this.f && me !== this.f ? aim(clamp(me.x + (Math.sign(me.x - foe.x) || 1) * 90, 60, this.w.s.arena.w - 60), me.y, me) : foe; }
}
class King {
  constructor(w) { this.w = w; this.g = w.s.add.graphics().setDepth(-2.5); this.h = w.s.uiAdd.graphics().setDepth(59); this.p = new Map(); this.t = 99; this.x = w.s.arena.w / 2; this.to = this.x; }
  update(dt) {
    const w = this.w, s = w.s, A = s.arena, R = 38; this.t += dt; if (this.t > 13) { this.t = 0; const l = w.s.wildWorld ? w.s.wildWorld.g : null; void l; this.to = rnd(80, A.w - 80); s.sfx.play('respawn', { x: this.to }); } this.x += (this.to - this.x) * Math.min(1, dt * 2.4);
    const inn = s.fighters.filter((f) => !f.dead && Math.abs(f.x - this.x) < R && f.body.bottom > A.gy - 100), one = inn.length === 1 ? inn[0] : null, col = one ? colOf(one) || 0x222028 : 0xffe066, g = this.g.clear(), T = s.time.now / 1000; g.fillStyle(col, 0.2).fillPoints([{ x: this.x - R * 0.5, y: -40 }, { x: this.x + R * 0.5, y: -40 }, { x: this.x + R, y: A.gy }, { x: this.x - R, y: A.gy }], true).fillStyle(0xffffff, 0.8).fillRect(this.x - R, A.gy - 2, R * 2, 2); for (let i = 0; i < 6; i++) { const u = (T * 0.5 + i / 6) % 1; g.fillStyle(0xffffff, 1 - u).fillRect(Math.round(this.x - R + ((i * 37) % (R * 2))), Math.round(A.gy - u * 90), 2, 2); }
    if (one) { const v = (this.p.get(one) || 0) + dt / 11; this.p.set(one, v); if (Math.random() < dt * 6) s.sfx.play('color', { x: one.x, rate: 0.8 + v, vol: 0.4 }); if (v >= 1) { this.p.clear(); this.t = 99; const l = s.fighters.find((f) => f !== one && !f.dead); if (l) lose(w, l, 'DETHRONED!'); } }
    const h = this.h.clear(), W = s.view.w; s.fighters.forEach((f, i) => { const v = this.p.get(f) || 0, x = i ? W - 8 - 74 : 8; h.fillStyle(0x08060a, 0.9).fillRect(x, 68, 74, 7).fillStyle(0x00b4ff).fillRect(x + 1, 69, Math.round(72 * v), 5); });
  }
  aim(me, foe) { return Math.abs(foe.x - this.x) < 46 && Math.abs(me.x - foe.x) < 60 ? foe : Math.abs(me.x - this.x) > 20 ? aim(this.x + (me.x < this.x ? 34 : -34), me.y, me) : foe; }
}
void poly; void pixelText; void UNITS; void PLAYER;
