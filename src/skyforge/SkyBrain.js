import { DummyBrain, BotBrain, InsaneBrain } from '../ai/Brain.js';

import { SKILL, prey, danger } from './senses.js';

const LEVEL = { easy: 0.2, normal: 0.5, hard: 0.85 }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GIVE_UP = 14, ANYBODY = { speed: 75, d: { jump: 430 }, maxGap: SKILL.insane.gap, stretch: 1.35 };      // seconds (plus up to 5) without a way to anybody; the best jumper there is

/** A bot that knows about the void: the usual fighting brain when somebody is in reach, the path finder (SkyNav) to get to him, and a way back when it has been knocked off. */
export class SkyBrain extends DummyBrain {
  constructor(sf, diff) {
    super(); this.sf = sf; this.core = diff === 'insane' ? new InsaneBrain() : new BotBrain(LEVEL[diff] ?? 0.5); this.hunter = new BotBrain(diff === 'insane' ? 1 : LEVEL[diff] ?? 0.5);      // (hunter: against creatures and turrets, so the insane bot does not learn from them)
    this.skill = SKILL[diff] || SKILL.normal; this.seen = new Map(); this.clock = 0; this.hold = 0; this.stuck = 0;
    this.p = { x: 0, y: 0, t: 0, speed: 75, d: { jump: 430 }, onGround: false, facing: 1, maxGap: this.skill.gap, stretch: this.skill.gap > 130 ? 1.35 : 1, navAir: false };      // what the path finder needs to know about a walker
  }
  think(me, foe, dt) { this.dodging = false; this.wandering = this.wandering && !me.dead; this.decide(me, foe, dt); this.settle(me); }
  /** no twitching: on the ground it may not turn round again within a moment of having turned (getting out of the way of something is the exception) */
  settle(me) {
    const b = me.body, on = b.blocked.down || b.touching.down, s = Math.sign(this.moveX); if (!on || this._jump || me.move || this.dodging || !s || s === this.way) return;
    if (this.way && this.clock - this.turnT < 0.4) { this.moveX = 0; return; } this.way = s; this.turnT = this.clock;
  }
  /** no way to where it wants to be: it strolls about its floor, stops, looks at the other one, strolls again */
  wander(me, mine, foe) {
    let w = this.stroll; if (!w || w.id !== mine.id || this.clock > w.until) { const m = Math.min(16, (mine.x1 - mine.x0) / 2); w = this.stroll = { id: mine.id, x: mine.x0 + m + Math.random() * Math.max(0, mine.x1 - mine.x0 - 2 * m), until: this.clock + 2 + Math.random() * 2, there: false }; }
    const d = w.x - me.x; if (Math.abs(d) < 5) w.there = true; this.moveX = w.there ? 0 : Math.sign(d) * 0.45;
    if (w.there && foe) { const f = Math.sign(foe.x - me.x); if (f && f !== me.facing) this.moveX = 0.07 * f; }
  }
  decide(me, foe, dt) {
    const nav = this.sf.nav, p = this.p, b = me.body, feet = b.bottom, on = b.blocked.down || b.touching.down, a = this.sf.s.arena;
    this.clock += dt; this.hold -= dt; const strolled = this.wandering; this.wandering = false; this.moveX = 0; this.moveY = 0; this.guardHeld = false; this.hitHeld = false; this.jumpHeld = this.hold > 0; this._specialHold = Math.max(0, this._specialHold - dt);
    p.x = me.x; p.y = feet; p.t = this.clock; p.onGround = on; if (me.locked || me.dead) return;
    if (me.stun > 0) { p.navAir = false; this.core.think(me, foe, dt, { ...a, gy: 1e5 }); this.guardHeld = this.core.guardHeld; this.core._jump = this.core._hit = this.core._special = false; return; }
    if (this.seen.size > 60) this.seen.clear();
    this.strolled = strolled; if (this.hopeless(me, dt, nav, feet, on)) { this.jumpOff(me, nav, feet, on); return; }
    const bad = danger(me, this.sf, this.skill, this.seen, this.clock); if (bad && this.dodge(me, bad, on, nav, feet)) { this.dodging = true; return; }
    const tired = this.tired || (this.tired = new Map()); for (const [k, t] of tired) if (t < this.clock) tired.delete(k);
    const hunt = prey(me, foe, this.sf, this.skill, tired), th = hunt && hunt.thing; if (th !== this.thing) { this.thing = th; this.thingT = 0; this.thingHp = th && th.hp; } else if (th) { if (th.hp < this.thingHp) { this.thingHp = th.hp; this.thingT = 0; } if ((this.thingT += dt) > 2.5) tired.set(th, this.clock + 12); }      // (it cannot reach it: it stops trying for a while)
    if (hunt) { this.bored = 0; foe = hunt; } else foe = this.aim(me, foe, dt, nav, feet, on);
    const alive = foe && !foe.dead, dx = alive ? foe.x - me.x : 0, dy = alive ? foe.y - me.y : 0, mine = on ? nav.surf(me.x, feet) : null, g = alive ? nav.goal(p, foe) : { x: me.x, proxy: true };
    if (!on) {
      if (p.navAir) {      // on a planned leap or drop: steer for the landing spot, with the second jump if the first one will not do
        const vx = b.velocity.x, vy = b.velocity.y, left = p.navLand - me.x; this.moveX = clamp((left - vx * 0.09) / 12, -1, 1); if (feet > this.fromY + 34 || (this.leap && vy > 20 && !(me.airJumps > 0) && feet > this.leap.y + 4)) p.navAir = false;
        if (vy > 0 && me.airJumps > 0 && this.leap && (feet > this.leap.y - 2 || (feet > this.leap.y - 30 && Math.abs(left) > 26))) { this._jump = true; this.hold = 0.4; this.jumpHeld = true; }
      }
      if (!p.navAir && nav.floor(me.x, feet) > 1e8) { this.recover(me, feet, nav); return; }
      if (p.navAir) return;
    }
    if (!on) { if (alive && !foe.spot && Math.abs(dx) < 62 && Math.abs(dy) < 52) this.fight(me, foe, dt, a, mine, on); this.hover(me, feet, nav, alive ? foe.x : me.x); return; }
    if (alive && !foe.spot && Math.abs(dx) < 62 && Math.abs(dy) < 52) { this.fight(me, foe, dt, a, mine, on); return; }
    if (alive && g.same && !foe.spot) { this.fight(me, foe, dt, a, mine, on); if (this.guardHeld || this._hit) return; }
    if (g.jump && this.lid(me.x, Math.sign(g.jump.xt - me.x), feet, Math.max(feet - g.jump.to.y + 10, Math.abs(g.jump.xt - me.x) > 60 ? 50 : 6))) {      // it would only hit its head: that way counts as bad for a while, and it looks for another
      const k = g.jump.from.id + '>' + g.jump.to.id; (p.navFail || (p.navFail = new Map())).set(k, 9); p.navR = null; if (this.clock - (this.lidT || -9) < 1) this.bored = 9; this.lidT = this.clock; return;
    }
    if (g.jump) { this._jump = true; this.hold = 0.42; this.jumpHeld = true; p.navAir = true; p.navLand = g.jump.xt; p.navJ = { from: g.jump.from, to: g.jump.to }; this.leap = g.jump.to; this.fromY = Math.max(feet, g.jump.to.y); this.moveX = Math.sign(g.jump.xt - me.x); return; }
    if (g.drop) { p.navAir = true; p.navLand = g.land; p.navJ = null; this.leap = null; this.fromY = g.to.y; }
    const lost = g.lost && !g.drop, idle = lost || (foe && foe.spot && g.same && Math.abs(g.x - me.x) < 12);
    if (idle && mine) {
      this.wandering = true; this.stuck = 0; this.wander(me, mine, alive && !foe.spot ? foe : null);
      if (lost && alive && !foe.spot && me.item && me.itemReady && Math.abs(dx) < 230 && Math.random() < dt * 0.6) { this.moveX = 0.07 * Math.sign(dx); this._special = true; this._specialHold = 1; }      // no way across: throw something
      this.keepOn(me, mine, on, g); return;
    }
    const d = g.x - me.x; this.moveX = Math.abs(d) < 3 ? 0 : Math.sign(d) * clamp(Math.abs(d) / 26, 0.3, 0.9);
    if (Math.abs(d) < 6 && !g.drop && alive) this.moveX = this.moveX || 0.07 * Math.sign(dx);
    // a wall in the way: break it (or hop over)
    this.stuck = on && Math.abs(this.moveX) > 0.25 && Math.abs(b.velocity.x) < 8 ? this.stuck + dt : 0; if (this.stuck > 0.25) { this._hit = true; if (this.stuck > 1.6) { this._jump = true; this.hold = 0.4; this.stuck = 0; } }
    this.keepOn(me, mine, on, g);
  }
  /**
   * Nothing left to do this round: for GIVE_UP seconds there has been no way to anybody and no way for anybody to it, and nobody has hurt anybody near it (or it has been stuck on one spot for a lot longer).
   * Looked at twice a second. A way that opens up, or a blow, gives it hope again.
   */
  hopeless(me, dt, nav, feet, on) {
    const sf = this.sf, now = sf.works.now; if (this.patience === undefined) this.patience = GIVE_UP + Math.random() * 5;
    if (!this.strolled && Math.abs(me.x - (this.spotX ?? 1e9)) > 40) { this.spotX = me.x; this.stillT = now; } if ((sf.hitT[me.slot] || 0) > (this.calmT || 0)) { this.calmT = this.stillT = sf.hitT[me.slot]; this.alone = false; }
    if (on && (this.lookT = (this.lookT || 0) - dt) <= 0) {
      this.lookT = 0.5; const my = nav.surf(me.x, feet), W = sf.works, at = (o) => nav.surf(o.cx, o.r.y + o.r.h - 4), pairs = W.list.filter((o) => o.r.id === 'portal').map((o) => [o, W.partner(o)]).filter((q) => q[1]).map(([a, b]) => [at(a), at(b)]).filter((q) => q[0] && q[1]);
      const way = sf.s.fighters.some((f) => { if (f === me || f.dead) return false; const t = nav.tsurf(f); return nav.linked(my, t, this.p, pairs) || nav.linked(t, my, ANYBODY, pairs); });
      if (way) { this.calmT = now; this.alone = false; } else this.alone = true;
    }
    return (this.givenUp = (this.alone && now - (this.calmT || 0) > this.patience) || now - (this.stillT || 0) > this.patience + 14);
  }
  /** off the nearest edge with nothing under it, and no saving itself */
  jumpOff(me, nav, feet, on) {
    this.p.navAir = false; if (!on) { this.moveX = nav.floor(me.x, feet) > 1e8 ? 0 : this.offD || 0; return; } const q = nav.surf(me.x, feet); if (!q) return;
    const open = (d) => nav.floor(d < 0 ? q.x0 - 14 : q.x1 + 14, feet) > 1e8, far = (d) => (d < 0 ? me.x - q.x0 : q.x1 - me.x) + (open(d) ? 0 : 400); if (!this.offD || this.offId !== q.id) { this.offId = q.id; this.offD = far(-1) < far(1) ? -1 : 1; }      // (it picks a side once)
    this.moveX = this.offD * 0.8;
    this.offT = Math.abs(me.body.velocity.x) < 8 ? (this.offT || 0) + 1 : 0; if (this.offT > 25) { this._hit = true; this._jump = true; this.hold = 0.4; this.jumpHeld = true; this.offT = 0; }      // (a wall in the way)
  }
  /** out of the way: guard toward it, jump over it, or walk away from it (never off an edge). false = it cannot */
  dodge(me, d, on, nav, feet) {
    if (d.do === 'guard') { if (me.move) return false; this.guardHeld = true; this.moveX = 0.07 * (Math.sign(d.x - me.x) || 1); return true; }
    const q = on ? nav.surf(me.x, feet) : null; if (!q) return false;
    if (d.do === 'jump') { this._jump = true; this.hold = 0.3; this.jumpHeld = true; if (d.on) this.moveX = Math.sign(me.body.velocity.x); else this.moveX = 0; return true; }
    const way = Math.sign(me.x - d.x) || 1; if (way > 0 ? q.x1 - me.x > 24 : me.x - q.x0 > 24) { this.moveX = way; return true; }
    this._jump = true; this.hold = 0.3; this.jumpHeld = true; this.moveX = -way * 0.8; return true;      // at the edge: over it
  }
  fight(me, foe, dt, a, mine, on) {
    const c = foe.prey ? this.hunter : this.core; c.think(me, foe, dt, { ...a, gy: 1e5 }); this.moveX = c.moveX; this.moveY = c.moveY; this.guardHeld = c.guardHeld; this.hitHeld = c.hitHeld; this.jumpHeld = c.jumpHeld;
    this._hit = c._hit; this._jump = c._jump; this._special = c._special; this._specialHold = Math.max(this._specialHold, c._specialHold); c._hit = c._jump = c._special = false;
    if (foe.thing && on) { const d = Math.abs(foe.x - me.x); this.guardHeld = false; this.moveX = d > 22 ? Math.sign(foe.x - me.x) * 0.8 : 0.07 * Math.sign(foe.x - me.x || 1); if (d < 34) this._hit = true; }      // a turret does not hit back at arm's length: just break it
    else if (this.skill.push && !foe.prey && mine && on && Math.abs(foe.x - me.x) < 50) {      // the good ones fight for the middle: they do not stand with their back to the void
      const back = foe.x > me.x ? me.x - mine.x0 : mine.x1 - me.x; if (back < 40 && !me.move && !c.guardHeld && Math.random() < this.skill.push * dt * 6) { this._jump = true; this.hold = 0.35; this.jumpHeld = true; this.moveX = Math.sign(foe.x - me.x); return; }
    }
    if (this._jump && mine && (me.x < mine.x0 + 26 || me.x > mine.x1 - 26)) { this._jump = false; this.jumpHeld = false; }
    this.keepOn(me, mine, on, null);
  }
  /** (a wall that stands on the floor does not count: it jumps over that)  something solid in the way of a jump `up` px high that starts at x and goes toward d? */
  lid(x, d, feet, up) { const x0 = Math.min(x, x + d * 34) - 7, x1 = Math.max(x, x + d * 34) + 7; return this.sf.works.solids(null).some((r) => r.x < x1 && r.x + r.w > x0 && r.y + r.h > feet - 47 - up && r.y + r.h < feet - 2 && r.y < feet - 40); }
  /** who (or where) it goes for: the foe; the highest floor when the void is coming; and when it has got nowhere for a while, some other floor, to try another way round */
  aim(me, foe, dt, nav, feet, on) {
    const near = !foe || foe.dead || (Math.abs(foe.x - me.x) < 80 && Math.abs(foe.y - me.y) < 56), all = nav.nodes(), v = this.sf.voidY; this.bored = near ? 0 : (this.bored || 0) + dt; this.spotT = (this.spotT || 0) - dt;
    const go = (q, t) => { this.spotT = t; this.spot = { x: (q.x0 + q.x1) / 2, y: q.y - 30, body: { bottom: q.y, blocked: { down: true } }, spot: true }; };
    if (v !== null && feet > v - 90 && !(this.spotT > 0)) { const up = all.filter((q) => q.y < feet - 10 && q.y > 30); if (up.length) go(up[Math.floor(Math.random() * up.length)], 2); }
    else if (this.bored > 6 && on) { this.bored = 0; this.p.navFail = null; const o = all.filter((q) => Math.abs(q.y - feet) > 6 || me.x < q.x0 || me.x > q.x1); if (o.length) go(o[Math.floor(Math.random() * o.length)], 3.5); }
    return this.spotT > 0 && !near ? this.spot : foe;
  }
  /** never walks off an edge by accident */
  keepOn(me, s, on, g) { if (!on || !s || (g && (g.drop || g.jump))) return; const v = me.body.velocity.x * 0.1, x = me.x + v + Math.sign(this.moveX) * 7; if ((x < s.x0 && (this.moveX < 0 || v < -3)) || (x > s.x1 && (this.moveX > 0 || v > 3))) this.moveX = Math.abs(v) > 3 ? (x < s.x0 ? 0.3 : -0.3) : 0; }      // (standing at the edge it just stops)
  /** in the air with a floor below: come down on it, on the side of the foe */
  hover(me, feet, nav, x) { let q = null; for (const f of nav.nodes()) if (me.x >= f.x0 - 2 && me.x <= f.x1 + 2 && f.y >= feet - 2 && (!q || f.y < q.y)) q = f; if (q) this.moveX = clamp((clamp(x, q.x0 + 11, q.x1 - 11) - me.x - me.body.velocity.x * 0.13) / 12, -1, 1); }
  /** over the void: steer for the nearest floor that is not too high, and use everything that lifts */
  recover(me, feet, nav) {
    let best = null, bd = 1e9; for (const q of nav.nodes()) { const x = clamp(me.x, q.x0 + 8, q.x1 - 8), d = Math.abs(x - me.x) + Math.max(0, feet + 12 - q.y) * 1.4; if (d < bd) { bd = d; best = { x, y: q.y }; } }
    if (!best) return; this.moveX = clamp((best.x - me.x - me.body.velocity.x * 0.06) / 10, -1, 1); const v = me.body.velocity.y; if (v < 20) { this.jumpHeld = true; return; }
    if (me.airJumps > 0 && v > 60) { this._jump = true; this.hold = 0.4; } else if (feet > best.y - 26 && me.item && me.itemReady && !me.blastUsed) { this.moveY = -1; this._special = true; }
  }
}
