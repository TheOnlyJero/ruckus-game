import { Horde } from '../horde/Horde.js';
import { Enemy, registerEnemyAnims } from '../horde/Enemy.js';
import { UNITS } from '../config.js';
import { partById } from './parts.js';
import { ENEMY_TYPES } from '../horde/enemies.js';

const CAP = 10;      // never more creatures than this at once (phones)

/**
 * The summoned creatures. They ARE the Horde's enemies (Enemy + its AIs, sheets and numbers), each on its owner's side: an Enemy only knows `scene.horde`, `scene.nav` and who it may
 * hurt through the scene it is given, so every owner gets a view of the scene (sceneFor) in which "the humans" are his opponents.
 * A new creature = an entry in parts.js with the `type` of an enemy from horde/enemies.js.
 */
export class Crew {
  constructor(sf) { this.sf = sf; this.s = sf.s; this.list = []; this.views = {}; registerEnemyAnims(this.s); this.fx = this.s.add.graphics().setDepth(44); this.marks = this.s.add.graphics().setDepth(46); Horde.prototype.cyanFx.call({ s: this.s }); }
  sceneFor(slot) {
    if (this.views[slot]) return this.views[slot];
    const s = this.s, crew = this, H = Horde.prototype, bound = new Map();
    const horde = {
      s: null, streak: 0, fx: this.fx, get humans() { return s.fighters.filter((f) => f.slot !== slot).concat(crew.sf.tricks.decoys(slot)); }, get bodies() { return this.humans.concat(s.partners.filter((f) => f.slot !== slot)); }, get enemies() { return crew.list; },
      scale: () => 1, summon() {},
      // the eyes' lasers and the big spider's webs, drawn and flown by the Horde's own code, one list per owner
      shots: [], bursts: [], stampPool: [], stampN: 0, stampRec: null, shotG: s.add.graphics().setDepth(43.6), shot: H.shot, shotsTick: H.shotsTick, stamp: H.stamp, stampBegin: H.stampBegin, orb: H.orb, burst: H.burst, burstsTick: H.burstsTick,
      enemyTouch: H.enemyTouch, hurtPlayer: H.hurtPlayer, parryEnemy: H.parryEnemy, parryFx: H.parryFx,
      enemyStrike(en, def) {                       // like the Horde's, but the golem's shockwave runs along whatever floor he stands on
        const dir = en.facing, slam = def.slam, r = def.reach, x0 = slam ? en.x - r * 1.5 : dir > 0 ? en.x - 6 : en.x - r, x1 = slam ? en.x + r * 1.5 : dir > 0 ? en.x + r : en.x + 6;
        if (slam) { s.vfx('wave', Math.round(en.x), Math.round(en.y), 1, 2, 0); s.cameras.main.shake(300, 0.011); s.sfx.play('land', { x: en.x, vol: 1.4 }); } else s.sfx.play('whoosh', { x: en.x, rate: 0.8, vol: 0.7 });
        for (const p of this.bodies) { const b = p.body; if (p.dead || x0 > b.right || x1 < b.left || en.y - en.h > b.bottom || en.y < b.top || (slam && Math.abs(b.bottom - en.y) > 14)) continue; this.hurtPlayer(en, p, def, Math.sign(p.x - en.x) || dir); }
      },
      onKill(en) { const x = Math.round(en.x), y = Math.round(en.y - en.h / 2); s.sfx.play('enemyDie', { x }); s.spark(x, y, [[255, 255, 255], [255, 226, 96], [200, 80, 60]], 10); if (en.d.split) for (const d of [-1, 1]) { const e = crew.spawn(en.d.split, en.x + d * 6, en.y, en.slot, d); e.vx = d * 80; e.vy = -175; } },
    };
    const over = { horde, nav: this.sf.nav, gates: null, big: true };
    const v = new Proxy(s, { get: (t, k) => { if (k in over) return over[k]; const x = t[k]; if (typeof x !== 'function' || k === 'constructor') return x; if (!bound.has(x)) bound.set(x, x.bind(t)); return bound.get(x); }, set: (t, k, x) => { t[k] = x; return true; } });
    horde.s = v; return (this.views[slot] = v);
  }
  /** every summon that has been built steps into the fight. Newest first when there are too many */
  enter(recs) { recs.slice(-CAP).forEach((r) => this.add(r)); }
  add(r) {
    const p = partById(r.id), n = p.type, y = r.y + r.h - (ENEMY_TYPES[n].fly ? 6 : 0), x = r.x + r.w / 2;
    return this.spawn(n, x, y, r.owner, p.turn === 'flip' ? (r.rot ? -1 : 1) : x < this.s.arena.w / 2 ? 1 : -1);
  }
  spawn(type, x, y, slot, facing) {
    const e = new Enemy(this.sceneFor(slot), type, x, y, {}), f = this.s.fighters[slot];
    e.facing = facing; e.team = f.team; e.slot = slot; e.build = true; e.maxGap = 64;
    const take = e.receive.bind(e); e.receive = (h) => (h.src && h.src.team === e.team ? 'none' : take(h));
    e.sync(); this.list.push(e); return e;
  }
  update(dt, walls, bottom) {
    this.fx.clear(); const s = this.s, views = Object.values(this.views).map((v) => v.horde);
    for (const h of views) h.stampBegin();
    for (const e of this.list) {
      const x = e.x; if (e.ai === 'bomber' && e.hasBomb && !s.fighters.some((f) => f.slot !== e.slot && !f.dead && Math.abs(f.x - x) < 220)) e.fuse = Math.max(e.fuse, 4.6);      // (the fuse waits until a foe is near)
      const bait = this.sf.tricks.decoys(e.slot, e.x, e.y, 340), foes = bait.length ? bait : s.fighters.filter((f) => f.slot !== e.slot), d = dt * this.sf.pace(e.x, e.y - e.h / 2); e.update(d, foes);      // (a decoy in sight comes first)
      if (e.d.fly || e.dying || e.dead) { if (e.y > bottom) e.dead = true; continue; }
      for (const o of walls) {                      // a wall stops it: it hammers its way through (unless it is the owner's wall: then it just waits)
        const r = o.r; if (e.y <= r.y + 4 || e.y - Math.min(e.h, 26) >= r.y + r.h || e.body.right <= r.x || e.body.left >= r.x + r.w) continue;
        const side = x < r.x + r.w / 2 ? -1 : 1; if (Math.sign(e.x - x) !== side) { e.x = x; e.vx = 0; e.sync(); if (o.hp && r.owner !== e.slot) this.sf.works.damage(o, 14 * dt); }
      }
      if (e.y > bottom) { s.spark(Math.round(e.x), Math.round(bottom), [[176, 120, 255], [255, 255, 255]], 6); e.dead = true; }
    }
    Horde.prototype.separate.call({ enemies: this.list }, dt);
    this.list = this.list.filter((e) => { if (e.dead) { e.destroy(); return false; } return true; });
    const stop = this.sf.works.solids(null);
    for (const h of views) { h.shotsTick(dt); h.shots = h.shots.filter((q) => !stop.some((r) => q.x > r.x && q.x < r.x + r.w && q.y > r.y && q.y < r.y + r.h)); h.burstsTick(dt); }      // (a wall or a floor stops a shot)
    this.melee(); this.draw();
  }
  /** the fighters' punches land on other people's creatures */
  melee() {
    for (const p of this.s.bodies) {
      if (p.dead) continue; const hb = p.hitbox(); if (!hb) continue;
      for (const e of this.list) { const b = e.body; if (e.dying || e.team === p.team || hb.x > b.right || hb.x + hb.w < b.left || hb.y > b.bottom || hb.y + hb.h < b.top || e.hitBy[p.uid] === p.moveId) continue; e.hitBy[p.uid] = p.moveId; Horde.prototype.playerHit.call({ s: this.s }, p, e, hb); }
    }
  }
  /** a dot in the owner's colour over its head, and its health once it is hurt */
  draw() {
    const g = this.marks; g.clear();
    for (const e of this.list) {
      if (e.dying) continue; const x = Math.round(e.x), y = Math.round(e.y - e.h - 8), c = this.sf.color(e.slot);
      g.fillStyle(0x0a060e, 1).fillRect(x - 3, y - 3, 6, 6); g.fillStyle(c, 1).fillRect(x - 2, y - 2, 4, 4);
      if (e.hp < e.hpMax && e.type !== 'plane') { g.fillStyle(0x0a060e, 1).fillRect(x - 11, y - 8, 22, 4); g.fillStyle(0x9af27a, 1).fillRect(x - 10, y - 7, Math.max(1, Math.round(20 * e.hp / e.hpMax)), 2); }
    }
  }
}
export const GRAVITY = 640 * UNITS;
