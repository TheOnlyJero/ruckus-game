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
export const YO_R = 6, REACH = 104, STRING = 118, GRAV = 520, SLEEP_GRAV = 150, OUT_SPEED = 430, SLEEP = 1.1, CATCH = 12, ARC_R = 34, ARC_TIME = 0.55, GRIND_TIME = 0.8, GRIND_SPEED = 190;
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
  hand(o) { return o.handPos(); }      // (the string is always tied to his real hand, wherever the pose puts it)
  look() {
    const step = Math.floor(this.t * (this.phase === 1 ? 44 : 30)) % STEPS, o = this.who();
    this.sprite.setTexture(spinTexture(this.scene, this.item, 0, step, this.facing)).setPosition(Math.round(this.x), Math.round(this.y));
    const g = this.string; g.clear();
    if (o && !o.dead) {
      const [hx, hy] = this.hand(o), d = Math.hypot(this.x - hx, this.y - hy), slack = Math.max(0, 1 - d / STRING), sag = this.mode === 'throw' && this.phase !== 2 ? slack * STRING * 0.45 : 0;
      let px = hx, py = hy;                                                              // a curve: the string hangs in a slack arc and pulls straight when it is tight
      for (let i = 1; i <= 14; i++) {
        const u = i / 14, x = hx + (this.x - hx) * u, y = hy + (this.y - hy) * u + Math.sin(u * Math.PI) * sag;
        g.lineStyle(1, 0x0c0c14, 1).lineBetween(Math.round(px), Math.round(py) + 1, Math.round(x), Math.round(y) + 1);
        g.lineStyle(1, 0x2b2b3a, 1).lineBetween(Math.round(px), Math.round(py), Math.round(x), Math.round(y));
        px = x; py = y;
      }
      g.fillStyle(0x2b2b3a, 1).fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 3, 3);      // the loop round his finger
    }
  }
  /** back to the hand: ready again soon */
  end(caught) {
    this.dead = true;
    const o = this.owner; if (o && o.tether === this) o.tether = null;
    if (o && !o.dead) { o.specialCd = caught ? 1.0 : 1.6; if (caught) this.scene.sfx.play('catch', { x: o.x, rate: 1.3 }); }
  }
  /** move by its own speed, kept inside the length of the string (a taut string takes the outward speed away: it swings round), and bounce a little on the floor */
  integrate(dt, hx, hy) {
    const a = this.scene.arena;
    const y0 = this.y + YO_R; this.x += this.vx * dt; this.y += this.vy * dt;
    const dx = this.x - hx, dy = this.y - hy, d = Math.hypot(dx, dy);
    if (d > STRING) { const nx = dx / d, ny = dy / d, out = this.vx * nx + this.vy * ny; this.x = hx + nx * STRING; this.y = hy + ny * STRING; if (out > 0) { this.vx -= nx * out; this.vy -= ny * out; } }
    const gy = this.scene.groundAt(this.x, y0); if (this.y > gy - YO_R) { this.y = gy - YO_R; if (this.vy > 0) this.vy = -this.vy * 0.35; this.vx *= 0.9; }
    if (this.x < YO_R || this.x > a.w - YO_R) { this.x = Math.max(YO_R, Math.min(a.w - YO_R, this.x)); this.vx = -this.vx * 0.3; }
  }
  /** special pressed again while it sleeps: pull it back now */
  recall() { if ((this.mode === 'throw' && this.phase === 1) || (this.mode === 'down' && this.phase === 0)) { this.phase = 2; this.pt = 0; this.hits = {}; this.scene.sfx.play('whoosh', { x: this.x, rate: 1.4 }); } }
  touching(f, r = YO_R) { const b = f.body; return this.x > b.left - r && this.x < b.right + r && this.y > b.top - r && this.y < b.bottom + r; }
  /** hurt whoever it touches, each fighter at most once per `every` seconds */
  strike(every, hit) {
    for (const f of this.scene.targets) {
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
      if (this.vx === undefined) { this.vx = this.facing * OUT_SPEED + o.body.velocity.x * 0.3; this.vy = -60; }
      if (this.phase === 0) {                                                            // out: flung along the throw, only a little gravity, the string stops it
        this.vy += GRAV * 0.35 * dt; this.integrate(dt, hx, hy);
        if (Math.hypot(this.x - hx, this.y - hy) >= STRING - 2 || this.pt > 0.55) { this.phase = 1; this.pt = 0; this.vx *= 0.25; this.vy *= 0.25; }
        this.strike(0.12, { dmg: 2, angle: 0.5, mul: 0.35, small: true });
      } else if (this.phase === 1) {                                                     // asleep: spins on the end of its string, sinking slowly and bouncing on the floor
        this.vy += SLEEP_GRAV * dt; this.vx *= Math.pow(0.12, dt); this.integrate(dt, hx, hy);
        this.strike(0.2, { dmg: 2, angle: 0.4, mul: 0.3, small: true });
        if (this.pt >= SLEEP || Math.hypot(this.x - hx, this.y - hy) > STRING + 40) { this.phase = 2; this.pt = 0; this.hits = {}; }
      } else {                                                                           // snapback: pulled straight home, faster and faster, one hard hit on the way
        const d = Math.hypot(hx - this.x, hy - this.y) || 1, sp = Math.min(600, 220 + 1000 * this.pt);
        this.vx = (hx - this.x) / d * sp; this.vy = (hy - this.y) / d * sp; this.x += this.vx * dt; this.y += this.vy * dt;
        this.strike(0.5, { dmg: 6, angle: 0.55, mul: 0.8 });
        if (d < CATCH || this.pt > 1.4) { this.end(true); return; }
      }
    } else if (this.mode === 'up') {                                                     // from the front, over the head, to the back
      const k = Math.min(1, this.pt / ARC_TIME), ang = -Math.PI * k * 1.05, r = ARC_R + 6 * Math.sin(k * Math.PI);
      this.x = o.x + this.facing * Math.cos(ang) * r; this.y = (o.body.top + 10) + Math.sin(ang) * r + 10;
      this.strike(0.22, { dmg: 5, angle: 1.15, mul: 0.75 });
      if (this.pt >= ARC_TIME + 0.12) { this.end(true); return; }
    } else if (this.phase === 2) {                                                       // walk the dog, part 2: reeled back to the hand along the string, like the snapback
      const d = Math.hypot(hx - this.x, hy - this.y) || 1, sp = Math.min(560, 200 + 900 * this.pt);
      this.vx = (hx - this.x) / d * sp; this.vy = (hy - this.y) / d * sp; this.x += this.vx * dt; this.y += this.vy * dt;
      this.strike(0.4, { dmg: 3, angle: 0.8, mul: 0.5, small: true });
      if (d < CATCH || this.pt > 1.2) { this.end(true); return; }
    } else {                                                                             // walk the dog: along the floor in front of the feet
      if (this.pt === dt) this.x = o.x + this.facing * 16;
      this.x += this.facing * GRIND_SPEED * (1 - 0.55 * Math.min(1, this.pt / GRIND_TIME)) * dt; this.y = o.body.bottom - YO_R;      // (on the floor HE stands on, a platform too)
      if (this.x < YO_R || this.x > a.w - YO_R || Math.abs(this.x - o.x) > STRING - 8) this.pt = GRIND_TIME;
      this.strike(0.25, { dmg: 3, angle: 0.55, mul: 0.5, small: true });
      if (this.pt >= GRIND_TIME) { this.phase = 2; this.pt = 0; this.hits = {}; this.cd = {}; this.scene.sfx.play('whoosh', { x: this.x, rate: 1.3 }); }      // now it comes back
    }
    this.look();
  }
  view(dt) {
    const k = Math.min(1, dt * 30 + 0.1);
    if (Math.abs(this.tx - this.x) + Math.abs(this.ty - this.y) > 60) { this.x = this.tx; this.y = this.ty; } else { this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; }
    this.t += dt; this.look();
  }
  destroy() { this.dead = true; const o = this.owner; if (o && o.tether === this) o.tether = null; this.sprite.destroy(); this.string.destroy(); }
}
