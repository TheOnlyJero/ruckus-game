import { partById } from './parts.js';
import { pointing, solidity, surfaces, overlap } from './rules.js';
import { KINDS as BASE } from './behaviors.js';
import { GEAR, track, grounded } from './gear.js';
import { TRAPS, statuses, chickens } from './traps.js';
import { ENEMY_TYPES } from '../horde/enemies.js';
import { itemById } from '../items/items.js';
import { key } from './stage.js';
const KINDS = { ...BASE, ...GEAR, ...TRAPS };
// (nothing built works in the first 1.2 seconds of a fight, so nobody is thrown off before he can move)

/** Everything that has been built: its pictures, its solid boxes, its health, and (in the clash) what it does. The list itself (sf.state.placed) is plain data: { id, x, y, w, h, rot, owner, pair } */
export class Works {
  constructor(sf) {
    this.sf = sf; this.s = sf.s; this.list = []; this.shots = []; this.chicks = []; this.bombItem = itemById('bomb'); this.now = 0; this.agents = {};
    this.g = this.s.add.graphics().setDepth(43); this.bars = this.s.add.graphics().setDepth(46);
    for (const r of sf.state.placed) this.add(r, true); this.changed();
  }
  /** a picture of a part at a rect: its own PNG, or the first frame of its enemy sheet standing on the rect's bottom */
  static picture(scene, p, img, r, rot) {
    const T = p.sheet && ENEMY_TYPES[p.type];
    if (T) return img.setTexture('en_' + p.sheet, 0).setOrigin(...T.origin).setPosition(r.x + r.w / 2, r.y + r.h - (p.type === 'plane' ? 6 : 0)).setAngle(0).setFlipX(p.turn === 'flip' ? !!rot : r.x > scene.arena.w / 2);
    return img.setTexture(key(p.art)).setOrigin(0.5, 0.5).setPosition(r.x + r.w / 2, r.y + r.h / 2).setAngle(p.turn === 'turn' ? rot * 90 : p.turn === 'aim' && rot % 2 ? (rot === 1 ? 90 : -90) : p.turn === 'cata' ? [0, 16, -16, 0][rot % 4] : 0).setFlipX((p.turn === 'flip' && !!rot) || (p.turn === 'aim' && rot === 2) || (p.turn === 'cata' && rot >= 2));
  }
  add(r, quiet = false) {
    const s = this.s, p = partById(r.id), rec = r; r = { ...rec };      // (what moves in the fight moves a copy: the record in state.placed stays where it was built)
    const o = { rec, boxes: [], r, p, cx: r.x + r.w / 2, cy: r.y + r.h / 2, dir: pointing(p, r.rot), solidity: solidity(p, r.rot), t: 0, cd: (p.every || 0) * (0.35 + Math.random() * 0.3), seen: {}, hp: p.hp, img: s.add.sprite(0, 0, '__DEFAULT').setDepth(p.solid ? -4 : p.kind === 'summon' ? -0.5 : -3), solid: null };
    o.depth = o.img.depth; Works.picture(s, p, o.img, r, r.rot); const sf = this.sf;
    o.blink = (on) => { if (on && Math.floor(s.time.now / 60) % 2) o.img.setTintFill(0xffe27a); else o.img.clearTint(); };
    o.pip = s.add.rectangle(r.x + 2, r.y + r.h - 5, 4, 4, sf.color(r.owner)).setOrigin(0, 0).setDepth(-2.9).setStrokeStyle(1, 0x0a060e).setVisible(!p.hide);      // whose it is
    if (p.solid && !p.custom) { o.solid = s.addSolid(r.x, r.y, r.w, r.h); if (o.solidity === 'oneway') { const c = o.solid.body.checkCollision; c.down = c.left = c.right = false; } }
    this.list.push(o); const k = KINDS[p.kind]; if (k && k.make) k.make(o, this); if (!quiet) this.changed(); return o;
  }
  /** taken away for good (a card) */
  remove(r) { const o = this.list.find((q) => q.rec === r); if (!o) return; o.boxes.forEach((b) => b.zone.destroy()); this.list.splice(this.list.indexOf(o), 1); this.s.spark(Math.round(o.cx), Math.round(o.cy), [[255, 255, 255], [180, 106, 52]], 12); for (const k of ['img', 'pip', 'solid', 'tag']) if (o[k]) o[k].destroy(); this.changed(); }
  changed() { this.sf.nav.set(surfaces(this.sf.land.concat(this.list.filter((o) => o.p.solid && !o.p.custom && !o.broken).map((o) => o.r), this.boxes().map((b) => b.r)))); }
  /** the solid boxes a kind made for itself (they can move, change shape or be switched off) */
  boxes() { const l = []; for (const o of this.list) if (!o.broken) for (const b of o.boxes) if (b.on) l.push(b); return l; }
  box(o, r, full = false) { const zone = this.s.addSolid(r.x, r.y, r.w, r.h), b = { zone, on: true, full: null, r: { ...r } }; o.boxes.push(b); this.shape(b, r, full, true); return b; }
  /** move / resize box b to rect r (null = switched off) */
  shape(b, r, full = false, quiet = false) {
    const z = b.zone, q = z.body;
    if (!r) { if (!b.on) return; b.on = q.enable = false; } else {
      b.on = q.enable = true; b.full = full; b.r = { ...r }; z.setPosition(r.x, r.y).setSize(r.w, r.h); q.updateFromGameObject(); const c = q.checkCollision; c.down = c.left = c.right = full;
    }
    if (!quiet) this.changed();
  }
  /** shift a whole part (the elevator and what stands on it) */
  carry(o, dx, dy) { o.r.x += dx; o.r.y += dy; o.cx += dx; o.cy += dy; for (const k of ['img', 'pip', 'tag']) if (o[k]) { o[k].x += dx; o[k].y += dy; } if (o.solid) { o.solid.x += dx; o.solid.y += dy; o.solid.body.updateFromGameObject(); } for (const b of o.boxes) if (b.on) this.shape(b, { ...b.r, x: b.r.x + dx, y: b.r.y + dy }, b.full, true); }
  /** the item button of fighter f: does anything built answer it? */
  use(f) { if (f.dead || f.stun > 0) return false; for (const o of this.list) { const k = KINDS[o.p.kind]; if (!o.broken && k && k.use && k.use(o, f, this)) return true; } return false; }
  /** the fight starts: the creatures step out of their pictures */
  start() { for (const o of this.list) { const k = KINDS[o.p.kind]; if (k && k.begin) k.begin(o, this); } const c = this.list.filter((o) => o.p.kind === 'summon'); c.forEach((o) => { o.img.setVisible(false); o.pip.setVisible(false); }); this.sf.crew.enter(c.map((o) => o.r)); }

  // ---------------------------------------------------------------- what the behaviours use
  /** who can be touched. Given a part: only the creatures that are not on its owner's side (every fighter always counts) */
  bodies(o = null) { const l = this.s.fighters.filter((f) => !f.dead); for (const e of this.sf.crew.list) if (!e.dying && !e.d.fly && (!o || e.slot !== o.r.owner)) l.push(e); return l; }
  isFoe(o, f) { return f.slot !== o.r.owner; }
  /** the "attacker" of a part's hits: on its owner's side, or on nobody's (all = the owner can be hurt too) */
  agent(slot, all = false, painted = null) {
    const k = slot + (all ? 'a' : '') + (painted ? 'p' + painted.join('') : ''); if (this.agents[k]) return this.agents[k]; const f = this.s.fighters[slot];
    return (this.agents[k] = { uid: 9000 + slot * 2 + (all ? 1 : 0), team: all ? -9 : f.team, slot, build: true, painted, facing: 1, stats: { hits: 0, dealt: 0 }, dead: false, percent: 0 });
  }
  hurt(o, f, { dmg, mul, angle, dir, all = false, min = 0 }) {
    const s = this.s, res = f.receive({ src: this.agent(o.r.owner, all, o.r.painted), id: ++s.bombId + 11000, dmg, dir, knock: { angle, mul }, reaction: 'snap' }), x = Math.round(f.x), y = Math.round((f.body.top + f.body.bottom) / 2);
    if (res === 'none') return res;
    if (min && f.body) { const v = f.body.velocity, sp = Math.hypot(v.x, v.y); if (res === 'hit' && sp < min) { f.setVelocityX(dir * Math.cos(angle) * min); f.setVelocityY(-Math.sin(angle) * min); } }
    if (res === 'hit') { s.spark(x, y, [[255, 255, 255], [255, 226, 96]], 5); s.fx(dmg > 9 ? 'big' : 'small', x, y, dir); s.hitStop(0.03 + Math.min(0.04, dmg / 300)); s.sfx.play(dmg > 9 ? 'hitMed' : 'hitSmall', { x }); if (dmg > 7) s.cameras.main.shake(90, 0.004); } else { s.fx('block', x, y, dir); s.sfx.play('block', { x }); }
    return res;
  }
  touch(o, f) { if (f.body && this.s.fighters.includes(f)) this.sf.ledger.touch(f.slot, o.r.owner, this.now); }
  /** the time that passes for fighter f while dt passes for part o (one of them may be in a time bubble) */
  own(f, o, dt) { return dt * this.sf.pace(f.x, f.y) / this.sf.pace(o.cx, o.cy); }
  every(o, dt) { o.cd -= dt; if (o.cd > 0) return false; o.cd = o.p.every; return true; }
  /** a little jolt of the picture */
  kick(o, back = 0) { const x = o.r.x + o.r.w / 2, y = o.r.y + o.r.h / 2, [dx, dy] = o.dir; o.img.setPosition(x - dx * back, y + (back ? -dy * back : 2)); this.s.time.delayedCall(80, () => o.img.active && o.img.setPosition(x, y)); }
  partner(o) { return o.r.pair == null ? null : this.list.find((q) => q !== o && q.p.kind === o.p.kind && q.r.pair === o.r.pair && q.r.owner === o.r.owner) || null; }
  warp(f, x, y) { const v = { ...f.body.velocity }; if (f.setPosition) { f.body.reset(x, y); f.setVelocity(v.x, v.y); } else { f.x = x; f.y = y; f.sync(); } }
  bomb(o, x, y) { this.s.addBomb({ owner: this.agent(o.r.owner, false, o.r.painted), x, y, vx: 0, vy: 20, kind: 'throw', fuse: 1.9, facing: 1, item: itemById('bomb') }); this.s.sfx.play('bombSet', { x }); }
  /** how far a straight beam gets from (x, y) before something solid stops it */
  ray(x, y, [dx, dy], self, max) {
    let len = max; for (const r of this.solids(self).concat(this.list.filter((q) => q.p.kind === 'decoy' && !q.broken && q.r.owner !== self.r.owner).map((q) => q.r))) {      // (a decoy catches it)
      if (dx ? y > r.y && y < r.y + r.h : x > r.x && x < r.x + r.w) { const e = dx ? ((dx > 0 ? r.x : r.x + r.w) - x) * dx : ((dy > 0 ? r.y : r.y + r.h) - y) * dy; if (e >= 0 && e < len) len = e; }
    } return len;
  }
  solids(self) { return this.sf.land.concat(this.list.filter((o) => o !== self && o.solidity === 'full' && !o.p.custom && !o.broken).map((o) => o.r), this.boxes().filter((b) => b.full).map((b) => b.r)); }
  shoot(o, q) { this.shots.push({ o, t: 0, g: 0, ...q, img: this.s.add.image(q.x, q.y, key(q.art)).setDepth(6).setRotation(q.spin ? 0 : Math.atan2(q.vy, q.vx)) }); }
  /** a point of a turret's picture (from its middle, drawn facing right) after it has been turned */
  spot(o, x, y) { const [dx, dy] = o.dir; return dx ? [o.cx + dx * x, o.cy + y] : [o.cx - dy * y, o.cy + dy * x]; }

  // ---------------------------------------------------------------- every frame of the fight
  update(dt) {
    this.now += dt; this.g.clear(); const s = this.s, all = this.bodies(); track(all); statuses(this, dt); chickens(this, dt);
    for (const o of this.list) { if (o.broken) continue; o.t += dt; const k = KINDS[o.p.kind]; if (k && this.now > 1.2) k.run(o, k.pace ? dt : dt * this.sf.pace(o.cx, o.cy), this); }
    for (const f of all) if (f.body && grounded(f)) f.fell = 0;
    for (const q of this.shots) {
      if (q.dead) continue; const d = dt * this.sf.pace(q.x, q.y); q.t += d; q.vy += q.g * d; q.x += q.vx * d; q.y += q.vy * d; q.img.setPosition(Math.round(q.x), Math.round(q.y));
      if (q.x < -60 || q.x > s.arena.w + 60 || q.y > s.arena.h + 60 || q.t > (q.life || 2.2)) { q.dead = true; continue; }
      const at = { x: q.x - 4, y: q.y - 3, w: 8, h: 6 }, m = this.list.find((w) => w.p.kind === 'mirror' && w !== q.o && !w.broken && overlap(at, w.r));
      if (m) {      // it comes back the way it came, and now it is the mirror owner's shot
        if (m.r.h >= m.r.w) { q.vx = -q.vx; q.x = q.vx > 0 ? m.r.x + m.r.w + 5 : m.r.x - 5; } else { q.vy = -q.vy; q.y = q.vy > 0 ? m.r.y + m.r.h + 4 : m.r.y - 4; }
        q.o = m; q.on = null; q.t = 0; q.img.setPosition(Math.round(q.x), Math.round(q.y)); if (!q.spin) q.img.setRotation(Math.atan2(q.vy, q.vx)); s.sfx.play('block', { x: q.x, rate: 1.6 }); s.spark(Math.round(q.x), Math.round(q.y), [[255, 255, 255], [216, 250, 255]], 6); continue;
      }
      const foe = this.bodies(q.o).find((f) => this.isFoe(q.o, f) && f.body.right > at.x && f.body.left < at.x + 8 && f.body.bottom > at.y && f.body.top < at.y + 6);
      const wall = !foe && (this.sf.land.some((r) => overlap(at, r)) ? {} : this.list.find((w) => w !== q.o && !w.broken && (w.solidity === 'full' || (w.hp > 0 && w.r.owner !== q.o.r.owner)) && overlap(at, w.r)));
      if (!foe && !wall) continue; q.dead = true;
      if (q.boom) { s.explode({ x: Math.round(q.x), y: Math.round(q.y), owner: this.agent(q.o.r.owner, false, q.o.r.painted), kind: 'blast', dmg: q.boom, radius: 32 }); s.cameras.main.shake(140, 0.006); }
      else if (foe) { const res = this.hurt(q.o, foe, { dmg: q.dmg, mul: q.mul, angle: Math.abs(q.vx) > Math.abs(q.vy) ? 0.4 : q.vy < 0 ? 1.2 : -0.6, dir: Math.sign(q.vx) || Math.sign(foe.x - q.x) || 1 }); if (q.on && res === 'hit' && !foe.dead) q.on(foe); }
      else { if (wall.r) this.damage(wall, q.dmg); s.spark(Math.round(q.x), Math.round(q.y), [[255, 255, 255], [180, 106, 52]], 3); }
    }
    this.shots = this.shots.filter((q) => { if (q.dead) q.img.destroy(); return !q.dead; });
    this.melee(); this.drawBars();
  }
  /** punches break what can be broken (not your own) */
  melee() {
    for (const p of this.s.fighters) {
      const hb = !p.dead && p.hitbox(); if (!hb) continue;
      for (const c of this.chicks) if (overlap(hb, { x: c.x - 6, y: c.y - 6, w: 12, h: 12 })) c.dead = true;
      for (const o of this.list) { const k = KINDS[o.p.kind], ring = k && k.strike; if ((!ring && (!(o.hp > 0) || o.r.owner === p.slot)) || o.broken || o.seen['m' + p.uid] === p.moveId || !overlap(hb, o.r)) continue; o.seen['m' + p.uid] = p.moveId; if (ring) { k.strike(o, p, this); continue; } this.s.fx('small', Math.round(p.x + p.facing * 16), Math.round(hb.y + hb.h / 2), p.facing); this.s.sfx.play('hitMed', { x: o.cx }); this.s.hitStop(0.03); this.damage(o, p.move.dmg * p.stat.power); }
    }
  }
  /** an explosion (GameScene.explode calls this) */
  blast(x, y, R, dmg, owner) { for (const c of this.chicks) if (Math.hypot(c.x - x, c.y - y) < R) c.dead = true; for (const o of this.list) { const r = o.r; const k = KINDS[o.p.kind]; if (o.broken) continue; if (!o.p.burns && !(k && k.boom) && (!(o.hp > 0) || (owner && owner.slot === r.owner))) continue; const dx = Math.max(r.x, Math.min(x, r.x + r.w)) - x, dy = Math.max(r.y, Math.min(y, r.y + r.h)) - y; if (Math.hypot(dx, dy) >= R) continue; if (o.p.burns) this.breakPart(o); else if (k && k.boom) k.boom(o, this); else this.damage(o, dmg * 1.6); } }
  damage(o, dmg) {
    if (!(o.hp > 0) || o.broken) return; o.hp -= dmg; o.hurtT = this.now + 0.08;
    if (o.hp <= 0) this.breakPart(o);
  }
  /** it is gone until the next round */
  breakPart(o) {
    if (o.broken) return; o.broken = true; const s = this.s, x = Math.round(o.cx), y = Math.round(o.cy);
    s.spark(x, y, [[255, 210, 70], [180, 106, 52], [120, 120, 140], [255, 255, 255]], 16); s.sfx.play('glassBreak', { x, rate: 0.7 }); s.cameras.main.shake(120, 0.005); o.img.setVisible(false); o.pip.setVisible(false); if (o.tag) o.tag.setVisible(false); if (o.solid) o.solid.destroy(); o.boxes.forEach((b) => b.zone.destroy()); if (o.solid || o.boxes.length) this.changed(); if (o.p.id === 'seed') { const i = this.sf.state.placed.indexOf(o.rec); if (i >= 0) this.sf.state.placed.splice(i, 1); }
  }
  drawBars() {
    const g = this.bars; g.clear();
    for (const o of this.list) { if (!(o.hp > 0) || o.broken) continue; if (o.hurtT > this.now) o.img.setTintFill(0xffffff); else if (o.hurtT) { o.img.clearTint(); o.hurtT = 0; } if (o.hp >= o.p.hp) continue; const x = Math.round(o.cx) - 11, y = o.r.y - 7; g.fillStyle(0x0a060e, 1).fillRect(x, y, 22, 4); g.fillStyle(0xffc040, 1).fillRect(x + 1, y + 1, Math.max(1, Math.round(20 * o.hp / o.p.hp)), 2); }
  }
  /** what a creature cannot walk through */
  walls() { return this.list.filter((o) => o.solidity === 'full' && !o.p.custom && !o.broken && o.r.h >= 24).concat(this.boxes().filter((b) => b.full && b.r.h >= 24).map((b) => ({ r: { ...b.r, owner: -1 } }))); }
}
