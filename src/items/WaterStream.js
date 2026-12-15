/**
 * The water gun's stream: a jet from the nozzle straight ahead. It stays on the gun while the special button is held (and for a short minimum), and is cut after MAX seconds
 * even if the button is still held. It does tiny damage but pushes everything in front of it back, again and again (heavy continuous pushback).
 * The HOST simulates it; the guest draws the same drops from the owner's position (oi) and the time.
 */
export const MAX = 2.0, MIN = 0.35, TICK = 0.11, RANGE = 128, HALF_H = 15, DAMAGE = 0.45;
const DROPS = 34;

export class WaterStream {
  constructor(scene, { id, owner = null, oi = -1, facing = 1, sim = true, item = null }) {
    this.scene = scene; this.id = id; this.owner = owner; this.oi = oi; this.facing = facing; this.sim = sim; this.kind = 'stream'; this.item = item;
    this.t = 0; this.tick = 0; this.dead = false; this.x = 0; this.y = 0; this.tx = 0; this.ty = 0; this.aux = 0;
    this.g = scene.add.graphics().setDepth(7);
    if (sim && owner) owner.tether = this;
    this.follow(); this.tx = this.x; this.ty = this.y; this.look();
  }
  who() { return this.owner || this.scene.fighters[this.oi] || null; }
  follow() { const o = this.who(); if (!o) return; this.x = o.x + o.facing * 15; this.y = (o.puppet ? o.y - 18 : o.body.top) + 23; this.facing = o.facing; }
  end() {
    this.dead = true;
    const o = this.owner; if (o && o.tether === this) o.tether = null;
    if (o && !o.dead) { o.specialCd = 4.5; if (o.move && o.move.special === 'wspray') { o.move = null; o.moveAt = 0; } }
  }
  /** the jet: a train of drops that fly out along a slightly falling arc, bigger drops near the nozzle */
  look() {
    const g = this.g, T = this.t, L = RANGE * Math.min(1, T / 0.12), d = this.facing; g.clear();
    for (let i = 0; i < DROPS; i++) {
      const s = ((i / DROPS) + T * 3.2) % 1 * L, ph = i * 1.7 + T * 9;
      const x = this.x + d * s, y = this.y + s * s * 0.0011 + Math.sin(ph) * 1.6 * (s / RANGE + 0.2);
      const c = i % 4 === 0 ? 0xdff6ff : i % 4 === 1 ? 0x6cd4f3 : 0x2f86c8, sz = s < 50 ? 4 : 3;
      g.fillStyle(c, 1).fillRect(Math.round(x), Math.round(y), sz, sz - (i % 2));
    }
  }
  update(dt) {
    const s = this.scene, o = this.owner;
    if (!o || o.dead || o.stun > 0) { this.end(); return; }
    this.t += dt; this.follow();
    if (this.t >= MAX || (this.t >= MIN && !o.specialHeld)) { this.end(); return; }
    this.tick -= dt;
    if (this.tick <= 0) {
      this.tick = TICK;
      const d = o.facing, x0 = this.x, x1 = this.x + d * RANGE * Math.min(1, this.t / 0.12);
      for (const f of s.fighters) {
        if (f === o || f.dead) continue;
        const b = f.body;
        if (Math.max(x0, x1) < b.left || Math.min(x0, x1) > b.right || b.bottom < this.y - HALF_H || b.top > this.y + HALF_H + 8) continue;
        s.waterHit(this, f, d);
      }
    }
    this.look();
  }
  view(dt) { this.t += dt; this.follow(); this.look(); }
  destroy() { this.dead = true; const o = this.owner; if (o && o.tether === this) o.tether = null; this.g.destroy(); }
}
