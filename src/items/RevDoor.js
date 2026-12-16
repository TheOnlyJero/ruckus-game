import { itemById } from './items.js';
import { itemFrameTexture } from './Bomb.js';

/**
 * The revolving door: the big item. It is a thing in the world with two modes (the two moves that let go of it; the third, the carousel lift, keeps it in his hands):
 *   'slam' : DOOR SLAM. Shoved out in front of him, it tumbles forward (pivoting on its base), shoving whoever it touches, and crashes flat on the floor with a shockwave that launches
 *            everything just in front of it.
 *   'trap' : REVOLVING FLOOR TRAP. Set down in front of him, it spins for a few seconds: anyone who walks into it is shoved away again (it will not let them through).
 * The HOST simulates it (hits, timing); the online guest only draws it where the host says. The item is ready again some seconds after it is gone (end()).
 */
export const DOOR_H = 44, SLAM_TIME = 0.55, SLAM_LIFE = 1.7, TRAP_LIFE = 4.6, TRAP_R = 30, WAIT = 8.0;
const ease = (k) => (k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k));

export class RevDoor {
  constructor(scene, { id, owner = null, oi = -1, mode = 'slam', x, y, facing = 1, sim = true, item = null }) {
    this.scene = scene; this.id = id; this.owner = owner; this.oi = oi; this.mode = mode; this.x = x; this.y = y; this.facing = facing; this.sim = sim;
    this.kind = 'door'; this.vy = 0; this.item = item || itemById('revdoor'); this.t = 0; this.dead = false; this.tx = x; this.ty = y; this.cd = {}; this.landed = false;
    const tk = itemFrameTexture(scene, this.item, 0);
    this.sprite = scene.add.image(x, y, tk.key).setOrigin(0.5, 1).setDepth(7);
    this.ring = scene.add.graphics().setDepth(5);
    this.shadow = scene.add.ellipse(x, y, 30, 6, 0x000000, 0.18).setDepth(4);
    this.look();
  }
  get aux() { return this.mode === 'trap' ? 1 : 0; }
  who() { return this.owner || this.scene.fighters[this.oi] || null; }
  /** how far over it has tumbled, 0..1 (guests work it out from their own clock) */
  fall() { return this.mode === 'slam' ? ease(this.t / SLAM_TIME) : 0; }
  look() {
    const s = this.sprite, k = this.fall(), fr = this.mode === 'trap' ? Math.floor(this.t * 20) % this.item.frames.length : 0, tk = itemFrameTexture(this.scene, this.item, fr);
    s.setTexture(tk.key).setOrigin(this.mode === 'slam' ? (this.facing > 0 ? 1 : 0) : 0.5, 1).setPosition(Math.round(this.x + (this.mode === 'slam' ? this.facing * 15 : 0)), Math.round(this.y)).setAngle(this.facing * 90 * k);
    this.shadow.setPosition(Math.round(this.x + this.facing * 22 * k), Math.round(this.y)).setScale(1 + 1.2 * k, 1);
    this.ring.clear(); this.sprite.setAlpha(this.mode === 'slam' ? Math.min(1, (SLAM_LIFE - this.t) * 4) : Math.min(1, (TRAP_LIFE - this.t) * 4));
  }
  end() {
    this.dead = true; const o = this.owner;
    if (o && !o.dead) o.specialCd = WAIT;
  }
  /** the door's body as a box (it is tall and standing, or lying flat after the slam) */
  box() {                                                                               // standing, or (once it has gone over) lying flat, reaching forward from the corner it pivoted on
    const k = this.fall(), px = this.x + this.facing * 15;
    if (k < 0.5) return { x0: this.x - 15, x1: this.x + 15, y0: this.y - 46, y1: this.y };
    const ex = px + this.facing * 46; return { x0: Math.min(px, ex), x1: Math.max(px, ex), y0: this.y - 30, y1: this.y };
  }
  hits(f, pad = 0) { const b = f.body, r = this.box(); return b.right > r.x0 - pad && b.left < r.x1 + pad && b.bottom > r.y0 && b.top < r.y1; }
  strike(every, hit) {
    for (const f of this.scene.fighters) {
      if (f === this.owner || f.dead || (this.cd[f.uid] || 0) > this.t || !this.hits(f)) continue;
      this.cd[f.uid] = this.t + every; this.scene.doorHit(this, f, hit);
    }
  }
  /** gravity: the door stands on whatever floor is under it (the main floor or a platform), falls when there is none, and ends if it falls out of the world */
  settle(dt) {
    const fl = this.scene.floorAt(this.x, this.y - 6);
    if (fl != null && this.y >= fl - 0.5 && this.vy >= 0) { this.y = fl; this.vy = 0; return; }
    this.vy = (this.vy || 0) + 900 * dt; this.y += this.vy * dt;
    if (fl != null && this.y >= fl) { this.y = fl; this.vy = 0; }
    if (this.y > this.scene.scale.height + 120) this.t = 99;
  }
  update(dt) {
    const s = this.scene, o = this.owner;
    if (!o) { this.dead = true; return; }
    this.t += dt;
    this.settle(dt);
    if (this.mode === 'slam') {
      const k = this.fall(), v = 170 * (1 - 0.7 * k);
      if (this.t < SLAM_TIME) { this.x += this.facing * v * dt; this.strike(0.3, { dmg: 16, angle: 0.45, mul: 0.9, dir: this.facing }); }
      else if (!this.landed) {                                                          // it crashes down: dust, a shake and a shockwave just in front
        this.landed = true; s.sfx.play('land', { x: this.x, vol: 1.5 }); s.cameras.main.shake(200, 0.008);
        for (const sg of [-1, 1]) s.spark(Math.round(this.x + this.facing * 24 + sg * 18), Math.round(this.y + 6), [[214, 196, 164], [255, 255, 255], [246, 220, 138]], 8);
        this.cd = {}; for (const f of s.fighters) if (f !== o && !f.dead && Math.abs(f.x - (this.x + this.facing * 40)) < 52 && Math.abs(f.body.bottom - (this.y)) < 30) s.doorHit(this, f, { dmg: 22, angle: 1.0, mul: 1.25, dir: this.facing, big: true });
      }
      if (this.t >= SLAM_LIFE || (o.dead)) { this.end(); return; }
    } else {                                                                            // trap
      for (const f of s.fighters) {
        if (f === o || f.dead || (this.cd[f.uid] || 0) > this.t) continue;
        if (Math.abs(f.x - this.x) > TRAP_R + 6 || Math.abs(f.body.bottom - (this.y)) > 46) continue;
        this.cd[f.uid] = this.t + 0.22; s.doorHit(this, f, { dmg: 7.5, angle: 0.5, mul: 0.25, dir: Math.sign(f.x - this.x) || this.facing });
      }
      if (this.t >= TRAP_LIFE || o.dead) { this.end(); return; }
    }
    this.look();
  }
  view(dt) {
    const k = Math.min(1, dt * 30 + 0.1);
    if (Math.abs(this.tx - this.x) + Math.abs(this.ty - this.y) > 60) { this.x = this.tx; this.y = this.ty; } else { this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; }
    this.mode = this.aux_ ? 'trap' : this.mode; this.t += dt; this.look();
  }
  destroy() { this.dead = true; this.sprite.destroy(); this.ring.destroy(); this.shadow.destroy(); }
}
