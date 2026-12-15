import { itemById } from './items.js';
import { spinTexture } from './Molotov.js';

/**
 * The yo-yo: a thing on a string. It is always tied to its owner (a thin line is drawn between them) and the item is ready again when it is back in the hand.
 * Three modes (the three special moves):
 *   'throw' : SLEEP AND SNAPBACK. Shoots out to REACH, sleeps there (spinning in place, hurting whoever it touches again and again), then snaps back with one hard hit.
 *             Pressing special again while it sleeps pulls it back early (Fighter.step calls recall()).
 *   'up'    : ORBITAL ARC. Swings round over the owner's head from the front to the back (it follows him), and lifts him a little.
 *   'down'  : WALK THE DOG. Rolls along the floor in front of his feet for a moment: a short ground hazard.
 * The HOST simulates it (hits, timing); the online guest only draws it where the host says (and the string to its owner, see `oi`).
 */
export const YO_R = 6, REACH = 104, OUT_SPEED = 360, SLEEP = 1.1, CATCH = 12, ARC_R = 34, ARC_TIME = 0.55, GRIND_TIME = 1.3, GRIND_SPEED = 62;
const STEPS = 16;
const MODES = ['throw', 'up', 'down'];

export class YoYo {
  constructor(scene, { id, owner = null, oi = -1, mode = 'throw', x, y, facing = 1, sim = true, item = null }) {
    this.scene = scene; this.id = id; this.owner = owner; this.oi = oi; this.mode = mode; this.x = x; this.y = y; this.facing = facing; this.sim = sim;
    this.kind = 'yoyo'; this.item = item || itemById('yoyo'); this.t = 0; this.phase = 0; this.pt = 0; this.dead = false; this.hits = {}; this.tx = x; this.ty = y; this.cd = {};
    this.sprite = scene.add.image(x, y, spinTexture(scene, this.item, 0, 0, facing)).setDepth(6);
    this.string = scene.add.graphics().setDepth(5);
    if (sim && owner) owner.tether = this;
    this.look();
  }
  get aux() { return MODES.indexOf(this.mode) * 4 + this.phase; }                           // sent online: the mode and the phase
  who() { return this.owner || this.scene.fighters[this.oi] || null; }
  hand(o) { return [o.x + this.facing * 5, (o.puppet ? o.y - 18 : o.body.top) + 22]; }
  look() {
    const step = Math.floor(this.t * 30) % STEPS, o = this.who();
    this.sprite.setTexture(spinTexture(this.scene, this.item, 0, step, this.facing)).setPosition(Math.round(this.x), Math.round(this.y));
    const g = this.string; g.clear();
    if (o && !o.dead) { const [hx, hy] = this.hand(o); g.lineStyle(1, 0x2b2b3a, 1).lineBetween(Math.round(hx), Math.round(hy), Math.round(this.x), Math.round(this.y)); }
  }
  /** back to the hand: ready again soon */
  end(caught) {
    this.dead = true;
    const o = this.owner; if (o && o.tether === this) o.tether = null;
    if (o && !o.dead) { o.specialCd = caught ? 1.0 : 1.6; if (caught) this.scene.sfx.play('catch', { x: o.x, rate: 1.3 }); }
  }
  /** special pressed again while it sleeps: pull it back now */
  recall() { if (this.mode === 'throw' && this.phase === 1) { this.phase = 2; this.pt = 0; this.hits = {}; this.scene.sfx.play('whoosh', { x: this.x, rate: 1.4 }); } }
  touching(f, r = YO_R) { const b = f.body; return this.x > b.left - r && this.x < b.right + r && this.y > b.top - r && this.y < b.bottom + r; }
  /** hurt whoever it touches, each fighter at most once per `every` seconds */
  strike(every, hit) {
    for (const f of this.scene.fighters) {
      if (f === this.owner || f.dead || (this.cd[f.uid] || 0) > this.t || !this.touching(f)) continue;
      this.cd[f.uid] = this.t + every; this.scene.yoHit(this, f, hit);
    }
  }
  update(dt) {
    const s = this.scene, a = s.arena, o = this.owner;
    if (!o || o.dead) { this.dead = true; if (o && o.tether === this) o.tether = null; return; }
    this.t += dt; this.pt += dt;
    const [hx, hy] = this.hand(o);
    if (this.mode === 'throw') {
      if (this.phase === 0) {                                                            // out: straight along the throw
        const stop = Math.min(REACH, a.w - 8 - o.x), reach = this.facing > 0 ? stop : Math.min(REACH, o.x - 8);
        this.x += this.facing * OUT_SPEED * dt; this.y += (hy - this.y) * Math.min(1, dt * 4);
        if (Math.abs(this.x - o.x) >= reach || this.pt > 0.6) { this.phase = 1; this.pt = 0; }
        this.strike(0.12, { dmg: 2, angle: 0.5, mul: 0.35, small: true });
      } else if (this.phase === 1) {                                                     // asleep: spinning in place, tiny hits that keep them in the string's reach
        this.strike(0.2, { dmg: 2, angle: 0.4, mul: 0.3, small: true });
        if (this.pt >= SLEEP || Math.hypot(this.x - hx, this.y - hy) > REACH + 70) { this.phase = 2; this.pt = 0; this.hits = {}; }
      } else {                                                                           // snapback: faster and faster, one hard hit on the way
        const d = Math.hypot(hx - this.x, hy - this.y) || 1, sp = Math.min(560, 200 + 900 * this.pt);
        this.x += (hx - this.x) / d * sp * dt; this.y += (hy - this.y) / d * sp * dt;
        this.strike(0.5, { dmg: 6, angle: 0.55, mul: 0.8 });
        if (d < CATCH || this.pt > 1.4) { this.end(true); return; }
      }
    } else if (this.mode === 'up') {                                                     // from the front, over the head, to the back
      const k = Math.min(1, this.pt / ARC_TIME), ang = -Math.PI * k * 1.05, r = ARC_R + 6 * Math.sin(k * Math.PI);
      this.x = o.x + this.facing * Math.cos(ang) * r; this.y = (o.body.top + 10) + Math.sin(ang) * r + 10;
      this.strike(0.22, { dmg: 5, angle: 1.15, mul: 0.75 });
      if (this.pt >= ARC_TIME + 0.12) { this.end(true); return; }
    } else {                                                                             // walk the dog: along the floor in front of the feet
      if (this.pt === dt) this.x = o.x + this.facing * 16;
      this.x += this.facing * GRIND_SPEED * dt; this.y = a.gy - YO_R;
      if (this.x < YO_R || this.x > a.w - YO_R) this.pt = GRIND_TIME;
      this.strike(0.25, { dmg: 3, angle: 0.55, mul: 0.5, small: true });
      if (this.pt >= GRIND_TIME) { this.end(true); return; }
    }
    if (this.mode === 'throw') this.y = Math.min(this.y, a.gy - YO_R);
    this.look();
  }
  view(dt) {
    const k = Math.min(1, dt * 30 + 0.1);
    if (Math.abs(this.tx - this.x) + Math.abs(this.ty - this.y) > 60) { this.x = this.tx; this.y = this.ty; } else { this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; }
    this.t += dt; this.look();
  }
  destroy() { this.dead = true; const o = this.owner; if (o && o.tether === this) o.tether = null; this.sprite.destroy(); this.string.destroy(); }
}
