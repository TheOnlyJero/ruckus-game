import { itemById } from './items.js';
import { spinTexture } from './Molotov.js';

/**
 * The boomerang: thrown out, it slows, turns and comes back to wherever its owner is now. It hurts everyone it touches once on the way out and once on the way back
 * (not the thrower), and the item is ready again when it is caught. The HOST simulates it; the online guest only shows it where the host says.
 * Out: its speed fades to nothing over OUT seconds while it is pulled a little upward (so a flat throw curves up). Back: it speeds up toward the owner.
 */
export const BOOM_R = 6, OUT = 0.5, MAX_LIFE = 3.2, CATCH = 14;
const SPIN_STEPS = 16;

export class Boomerang {
  /** v = the first velocity (px / s), lift = how much it is pulled up while going out (px / s^2) */
  constructor(scene, { id, owner = null, x, y, vx = 0, vy = 0, lift = 120, skim = false, sim = true, facing = 1, item = null }) {
    this.scene = scene; this.id = id; this.owner = owner; this.x = x; this.y = y; this.vx0 = vx; this.vy0 = vy; this.lift = lift; this.skim = skim;
    this.vx = vx; this.vy = vy; this.kind = 'boomerang'; this.sim = sim; this.facing = facing; this.t = 0; this.pass = 0; this.hits = {}; this.dead = false;
    this.tx = x; this.ty = y; this.item = item || itemById('boomerang');
    this.sprite = scene.add.image(x, y, spinTexture(scene, this.item, 0, 0, facing)).setDepth(6);
    this.look();
  }
  look() {
    const step = Math.floor(this.t * 26) % SPIN_STEPS;
    this.sprite.setTexture(spinTexture(this.scene, this.item, 0, step, this.facing)).setPosition(Math.round(this.x), Math.round(this.y));
  }
  /** back to the owner's hand, ready again soon */
  end(caught) { this.dead = true; if (this.owner && !this.owner.dead) { this.owner.specialCd = caught ? 0.5 : 1.2; if (caught) this.scene.sfx.play('catch', { x: this.owner.x }); } }
  update(dt) {
    const s = this.scene, a = s.arena, o = this.owner, R = BOOM_R;
    if (!o || o.dead) { this.dead = true; return; }
    this.t += dt;
    if (this.t < OUT) {                                                     // out: the speed fades away
      const k = 1 - this.t / OUT; this.vx = this.vx0 * k; this.vy = this.vy0 * k - (this.skim ? 0 : this.lift * this.t);
    } else {                                                                // back: toward the owner, faster and faster
      if (this.pass === 0) { this.pass = 1; this.vx = 0; this.vy = 0; }
      const tx = o.x, ty = (o.body.top + o.body.bottom) / 2, dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy) || 1, back = this.t - OUT;
      const sp = Math.min(470, 150 + 560 * back);
      this.vx += (dx / d * sp - this.vx) * Math.min(1, dt * 9); this.vy += (dy / d * sp - this.vy) * Math.min(1, dt * 9);
      if (d < CATCH) { this.end(true); return; }
    }
    const y0 = this.y + R; this.x += this.vx * dt; this.y += this.vy * dt; const gy = s.groundAt(this.x, y0);
    if (this.y + R > gy) { this.y = gy - R; if (this.vy > 0) this.vy = 0; }      // it skims along the floor, never into it
    if (!s.open) {                                                          // a wall or the ceiling turns it back at once
      if ((this.x < R || this.x > a.w - R || this.y < R) && this.t < OUT) { this.x = Math.max(R, Math.min(a.w - R, this.x)); this.y = Math.max(R, this.y); this.t = OUT; this.pass = 0; }
    }
    if (this.x < -140 || this.x > a.w + 140 || this.y < -160 || this.y > a.h + 160 || this.t > MAX_LIFE) { this.end(false); return; }
    const pass = this.t < OUT ? 0 : 1;
    for (const f of s.targets) {
      if (f === o || f.dead || this.hits[f.uid] === pass + 1) continue;
      const b = f.body;
      if (this.x > b.left - R && this.x < b.right + R && this.y > b.top - R && this.y < b.bottom + R) { this.hits[f.uid] = pass + 1; s.boomHit(this, f, pass); }
    }
    this.look();
  }
  view(dt) {
    const k = Math.min(1, dt * 30 + 0.1);
    if (Math.abs(this.tx - this.x) + Math.abs(this.ty - this.y) > 60) { this.x = this.tx; this.y = this.ty; } else { this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; }
    this.t += dt; this.look();
  }
  destroy() { this.dead = true; this.sprite.destroy(); }
}
