/**
 * The water gun's stream: real drops. Every drop leaves the nozzle with a speed and a little spread, falls under gravity, and is stopped by the floor (it splashes into a few small drops)
 * or by a fighter (it bursts into mist). Every few hundredths of a second the drops that struck a fighter push him back: tiny damage, a hard steady shove. The jet therefore bends
 * down at its far end and a fighter shields whoever stands behind him.
 * The stream runs while the owner holds the button (at least MIN, at most MAX seconds). The HOST simulates the hits; the online guest runs the same drops only to draw them.
 */
export const MAX = 2.0, MIN = 0.35, TICK = 0.11, SPEED = 345, GRAV = 360, RATE = 170, DAMAGE = 0.45, MAX_DROPS = 300;
const COLS = [0xffffff, 0xdff6ff, 0x8fe0ff, 0x4fb6ee, 0x2f86c8];

export class WaterStream {
  constructor(scene, { id, owner = null, oi = -1, facing = 1, sim = true, item = null }) {
    this.scene = scene; this.id = id; this.owner = owner; this.oi = oi; this.facing = facing; this.sim = sim; this.kind = 'stream'; this.item = item;
    this.t = 0; this.tick = 0; this.dead = false; this.x = 0; this.y = 0; this.tx = 0; this.ty = 0; this.aux = 1; this.ending = false; this.drops = []; this.acc = 0; this.struck = new Set();
    this.g = scene.add.graphics().setDepth(7);
    if (sim && owner) owner.tether = this;
    this.follow(); this.tx = this.x; this.ty = this.y; this.look();
  }
  who() { return this.owner || this.scene.fighters[this.oi] || null; }
  follow() { const o = this.who(); if (!o) return; this.facing = o.facing; const m = o.muzzlePos(); this.x = m[0]; this.y = m[1]; }      // (the nozzle of the gun in his hand)
  end() {
    if (this.ending) return;
    this.ending = true; this.aux = 0;
    const o = this.owner; if (o && o.tether === this) o.tether = null;
    if (o && !o.dead) { o.specialCd = 4.5; if (o.move && o.move.special === 'wspray') { o.move = null; o.moveAt = 0; } }
  }
  /** the box of a fighter, for drops to hit (a puppet on the guest has no body of its own) */
  box(f) { return f.puppet ? { l: f.x - 6, r: f.x + 6, t: f.y - 18, b: f.y + 29 } : { l: f.body.left, r: f.body.right, t: f.body.top, b: f.body.bottom }; }
  emit(n) {
    const d = this.facing;
    for (let i = 0; i < n && this.drops.length < MAX_DROPS; i++) {
      const sp = SPEED * (0.9 + Math.random() * 0.2), ang = (Math.random() - 0.5) * 0.13 - 0.02;
      this.drops.push({ x: this.x + d * Math.random() * 3, y: this.y + (Math.random() - 0.5) * 2, vx: d * Math.cos(ang) * sp, vy: Math.sin(ang) * sp, a: 0, life: 1.1, sz: Math.random() < 0.3 ? 3 : 2, c: Math.floor(Math.random() * 5), mist: false });
    }
  }
  burst(x, y, vx, up, n, life) {
    for (let i = 0; i < n && this.drops.length < MAX_DROPS; i++) this.drops.push({ x, y, vx: vx * (0.2 + Math.random() * 0.5) + (Math.random() - 0.5) * 60, vy: -up * (0.4 + Math.random() * 0.9), a: 0, life, sz: 1, c: 1 + Math.floor(Math.random() * 3), mist: true });
  }
  step(dt, emitting, fighters) {
    if (emitting) { this.acc += RATE * dt; const n = Math.floor(this.acc); this.acc -= n; this.emit(n); }
    const boxes = fighters.filter((f) => f !== this.who() && !f.dead).map((f) => [f, this.box(f)]);
    for (const p of this.drops) {
      const px = p.x, py = p.y;
      p.vy += GRAV * dt; p.vx *= 1 - 0.25 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += dt;
      if (p.a >= p.life) { p.dead = true; continue; }
      if (p.mist) continue;
      const gy = this.scene.groundAt(p.x, py);
      if (p.y >= gy - 1) { p.dead = true; this.burst(p.x, gy - 2, p.vx * 0.3, 90, 2, 0.28); continue; }          // the floor: it splashes into a few small drops
      for (const [f, b] of boxes) {
        if (p.x > b.l && p.x < b.r && p.y > b.t && p.y < b.b + 4 && px <= b.r + 12) { p.dead = true; this.struck.add(f); this.burst(p.x, p.y, -p.vx * 0.4, 70, 2, 0.22); break; }      // a fighter stops it
      }
    }
    this.drops = this.drops.filter((p) => !p.dead);
  }
  look() {
    const g = this.g; g.clear();
    for (const p of this.drops) {
      if (p.mist) { g.fillStyle(COLS[p.c], Math.max(0.15, 1 - p.a / p.life)).fillRect(Math.round(p.x), Math.round(p.y), 1, 1); continue; }
      const px = p.x - p.vx * 0.012, py = p.y - p.vy * 0.012;                                // a short streak behind each drop: they are fast
      g.fillStyle(0x8fe0ff, 0.55).fillRect(Math.round(px), Math.round(py), 1, 1);
      g.fillStyle(COLS[p.c], 1).fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz);
    }
    const o = this.who();
    if (!this.ending && o) { g.fillStyle(0xdff6ff, 0.9).fillRect(Math.round(this.x) - 1, Math.round(this.y) - 1, 3, 3); }      // the spray at the nozzle
  }
  update(dt) {
    const s = this.scene, o = this.owner;
    if (!this.ending) {
      if (!o || o.dead || o.stun > 0) this.end();
      else { this.t += dt; if (this.t >= MAX || (this.t >= MIN && !o.specialHeld)) this.end(); }
    }
    if (o && !o.dead) this.follow();
    this.step(dt, !this.ending, s.targets);
    this.tick -= dt;
    if (this.tick <= 0) {
      this.tick = TICK;
      for (const f of this.struck) if (!f.dead) s.waterHit(this, f, Math.sign(f.x - this.x) || this.facing);
      this.struck.clear();
    }
    this.look();
    if (this.ending && !this.drops.length) { this.dead = true; }
  }
  view(dt) { this.t += dt; this.follow(); this.ending = this.aux === 0; this.step(dt, !this.ending, this.scene.targets); this.struck.clear(); this.look(); }
  destroy() { this.dead = true; const o = this.owner; if (o && o.tether === this) o.tether = null; this.g.destroy(); }
}
