import { itemById } from './items.js';
import { itemFrameTexture } from './Bomb.js';

/**
 * The revolving door: the big item. It is a thing in the world with two modes (the two moves that let go of it; the third, the carousel lift, keeps it in his hands):
 *   'slam' : DOOR SLAM. Shoved out in front of him, it tumbles forward (pivoting on its base), shoving whoever it touches, and crashes flat on the floor with a shockwave that launches
 *            everything just in front of it.
 *   'trap' : REVOLVING FLOOR TRAP. Set down in front of him, it spins for a few seconds: anyone who walks into it is shoved away again (it will not let them through).
 * The HOST simulates it (hits, timing); the online guest only draws it where the host says. The item is ready again some seconds after it is gone (end()).
 */
export const DOOR_H = 44, SLAM_TIME = 0.55, SLAM_LIFE = 0.9, TRAP_LIFE = 2.6, TRAP_R = 30, WAIT = 10.0;
const ease = (k) => (k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k));

export class RevDoor {
  constructor(scene, { id, owner = null, oi = -1, mode = 'slam', x, y, facing = 1, sim = true, item = null }) {
    this.scene = scene; this.id = id; this.owner = owner; this.oi = oi; this.mode = mode; this.x = x; this.y = y; this.facing = facing; this.sim = sim;
    this.kind = 'door'; this.item = item || itemById('revdoor'); this.t = 0; this.dead = false; this.tx = x; this.ty = y; this.cd = {}; this.landed = false;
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
    const s = this.sprite, k = this.fall(), fr = this.mode === 'trap' ? Math.floor(this.t * 14) % this.item.frames.length : 0, tk = itemFrameTexture(this.scene, this.item, fr);
    s.setTexture(tk.key).setOrigin(0.5, 1).setPosition(Math.round(this.x), Math.round(this.y)).setAngle(this.facing * 90 * k);
    this.shadow.setPosition(Math.round(this.x + this.facing * 20 * k), Math.round(this.y)).setScale(1 + 1.2 * k, 1);
    const g = this.ring; g.clear();
    if (this.mode === 'trap') {                                                         // the spinning floor: a swirl of dust and glass-blue streaks that winds out from the door and round it
      const a = this.t * 6, fade = Math.min(1, (TRAP_LIFE - this.t) * 3, this.t * 6), fy = this.y - 1;
      for (let i = 0; i < 3; i++) {                                                     // three arms of a spiral, drawn as dashes of pixels (ellipse: it lies on the floor)
        for (let k = 0; k < 14; k++) {
          const r = 8 + k * 1.7, ang = a + i * 2.094 + k * 0.28, px = Math.round(this.x + Math.cos(ang) * r), py = Math.round(fy + Math.sin(ang) * r * 0.28);
          g.fillStyle(k % 3 === 0 ? 0xf6dc8a : k % 2 ? 0x3d8fa3 : 0x1f5f73, (0.95 - k * 0.03) * fade).fillRect(px, py, k < 6 ? 2 : 1, k < 6 ? 2 : 1);
        }
      }
      g.lineStyle(1, 0x7a4e12, 0.8 * fade).strokeEllipse(this.x, fy, TRAP_R * 2, TRAP_R * 0.56);
      g.lineStyle(1, 0x1f5f73, 0.7 * fade).strokeEllipse(this.x, fy, TRAP_R * 1.3, TRAP_R * 0.36);
      this.puff = (this.puff || 0) - 1;
      if (this.sim && this.puff <= 0) { this.puff = 5; const sg = Math.random() < 0.5 ? -1 : 1; this.scene.spark(Math.round(this.x + sg * (TRAP_R - 4)), Math.round(fy - 1), [[138, 122, 90], [214, 196, 164], [61, 143, 163]], 3); }
    }
  }
  end() {
    this.dead = true; const o = this.owner;
    if (o && !o.dead) o.specialCd = WAIT;
  }
  /** the door's body as a box (it is tall and standing, or lying flat after the slam) */
  box() { const k = this.fall(), up = DOOR_H * (1 - k) + 14 * k, half = 14 + 30 * k; return { x0: this.x + this.facing * (half * 0.6 * k) - half, x1: this.x + this.facing * (half * 0.6 * k) + half, y0: this.y - up, y1: this.y }; }
  hits(f, pad = 0) { const b = f.body, r = this.box(); return b.right > r.x0 - pad && b.left < r.x1 + pad && b.bottom > r.y0 && b.top < r.y1; }
  strike(every, hit) {
    for (const f of this.scene.fighters) {
      if (f === this.owner || f.dead || (this.cd[f.uid] || 0) > this.t || !this.hits(f)) continue;
      this.cd[f.uid] = this.t + every; this.scene.doorHit(this, f, hit);
    }
  }
  update(dt) {
    const s = this.scene, o = this.owner;
    if (!o) { this.dead = true; return; }
    this.t += dt;
    if (this.mode === 'slam') {
      const k = this.fall(), v = 170 * (1 - 0.7 * k);
      if (this.t < SLAM_TIME) { this.x += this.facing * v * dt; this.strike(0.3, { dmg: 6, angle: 0.45, mul: 0.9, dir: this.facing }); }
      else if (!this.landed) {                                                          // it crashes down: dust, a shake and a shockwave just in front
        this.landed = true; s.sfx.play('land', { x: this.x, vol: 1.5 }); s.cameras.main.shake(200, 0.008);
        for (const sg of [-1, 1]) s.spark(Math.round(this.x + this.facing * 24 + sg * 18), Math.round(this.y + 6), [[214, 196, 164], [255, 255, 255], [246, 220, 138]], 8);
        this.cd = {}; for (const f of s.fighters) if (f !== o && !f.dead && Math.abs(f.x - (this.x + this.facing * 24)) < 46 && Math.abs(f.body.bottom - (this.y)) < 30) s.doorHit(this, f, { dmg: 8, angle: 1.0, mul: 1.25, dir: this.facing, big: true });
      }
      if (this.t >= SLAM_LIFE || (o.dead)) { this.end(); return; }
    } else {                                                                            // trap
      for (const f of s.fighters) {
        if (f === o || f.dead || (this.cd[f.uid] || 0) > this.t) continue;
        if (Math.abs(f.x - this.x) > TRAP_R + 6 || Math.abs(f.body.bottom - (this.y)) > 46) continue;
        this.cd[f.uid] = this.t + 0.22; s.doorHit(this, f, { dmg: 1.5, angle: 0.5, mul: 0.65, dir: Math.sign(f.x - this.x) || this.facing });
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
