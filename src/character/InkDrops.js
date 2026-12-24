/**
 * The drops that come off INK. Only for the eye: every screen makes its own, nothing is sent online and nobody is hurt by them.
 *   drip    : he always drips a little, more when he runs
 *   burst   : a handful at once (a punch, a landing, melting into the puddle, a hit he takes)
 * A drop has a tail against its way, and leaves a small flat splat on the floor that dries up.
 * u = the size of one art pixel (1 in a fight, bigger in the lobby).
 */
const G = 620, MAX = 44, rnd = (a, b) => a + Math.random() * (b - a);
const hex = (c) => (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2]), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

export class InkDrops {
  constructor(scene, depth, u = 1) { this.g = scene.add.graphics().setDepth(depth); this.u = u; this.l = []; this.splats = []; this.wait = 0.3; this.vy = 0; this.ground = true; this.mv = null; this.pc = 0; this.wet = false; }
  /** r = 1 (small), 2 or 3 (a fat drop) */
  add(x, y, vx, vy, r) { if (this.l.length < MAX) this.l.push({ x, y, vx, vy, r, t: 0 }); }
  /** n drops fanned out round the angle a (0 = right, up is negative), v = how fast */
  burst(x, y, n, a, spread, v) { for (let i = 0; i < n; i++) { const b = a + rnd(-spread, spread), s = v * rnd(0.5, 1) * this.u; this.add(x + rnd(-3, 3) * this.u, y + rnd(-3, 3) * this.u, Math.cos(b) * s, Math.sin(b) * s, i % 4 === 0 ? 3 : i % 2 ? 1 : 2); } }
  /** what a fighter does this frame -> drops */
  follow(f, dt, ground, vx, vy, hand) {
    const x = f.x, feet = f.body.bottom, mid = feet - 24, dir = f.facing || 1, run = Math.abs(vx) > 60, m = f.move ? f.move.name : null, wet = f.puddled || !!f.animator.melt;
    if (wet && !this.wet) { this.burst(x, feet - 6, 6, -0.5, 0.5, 170); this.burst(x, feet - 6, 6, -2.64, 0.5, 170); }        // he falls apart: a splash to both sides
    else if (ground && !this.ground && this.vy > 120) { const n = this.vy > 330 ? 4 : 2; this.burst(x + 5, feet - 3, n, -0.7, 0.4, 130); this.burst(x - 5, feet - 3, n, -2.44, 0.4, 130); }
    else if (!ground && this.ground && vy < -120) this.burst(x, feet - 4, 4, 1.57, 0.9, 70);                                   // pushed off: drops stay behind
    if (f.percent > this.pc + 0.5) this.burst(x, mid, Math.min(14, 6 + Math.round((f.percent - this.pc) * 0.6)), vx < 0 ? -2.5 : -0.64, 0.9, 230);      // hit: it flies out on the far side
    if (m && m !== this.mv) this.swing = !wet && f.move.t ? f.move.t[0] : 0; if (!m) this.swing = 0; this.mv = m;
    if (this.swing > 0 && (this.swing -= dt) <= 0 && hand) this.burst(hand[0], hand[1], 4, dir > 0 ? -0.35 : -2.79, 0.5, 190);      // the fist stops, the ink does not
    this.wait -= dt * (wet ? 5 : run || !ground ? 2.6 : 1);
    if (this.wait <= 0) { this.wait = rnd(0.16, 0.42); if (wet) this.add(x - Math.sign(vx) * rnd(4, 12), feet - 3, -vx * 0.15, -rnd(50, 110), rnd(0, 1) < 0.5 ? 1 : 2); else { const h = hand && Math.random() < 0.4; this.add(h ? hand[0] : x + rnd(-5, 5), h ? hand[1] + 2 : mid + rnd(-6, 8), vx * 0.25, run ? -rnd(10, 50) : 0, Math.random() < 0.3 ? 3 : 2); } }
    this.wet = wet; this.ground = ground; this.vy = vy; this.pc = f.percent;
  }
  /** standing still in the lobby: now and then one lets go. (x, y) = the middle of his body */
  idle(x, y, dt) { this.wait -= dt; if (this.wait <= 0) { this.wait = rnd(0.35, 0.8); this.add(x + rnd(-8, 8) * this.u, y + rnd(-4, 8) * this.u, 0, 0, Math.random() < 0.4 ? 3 : 2); } }
  /** move and draw them. floorAt(x, y) = the floor under a point, or null */
  update(dt, colors, floorAt) {
    const g = this.g, u = this.u, near = colors.near, body = hex(near), lite = hex(mix(near, [196, 188, 255], 0.65)), P = (x, y, w, h) => g.fillRect(Math.round(x / u) * u, Math.round(y / u) * u, w * u, h * u); g.clear();
    this.splats = this.splats.filter((s) => (s.t += dt) < 0.8);
    for (const s of this.splats) { const k = s.t / 0.8, w = s.r * 3 + 2 + (s.t > 0.05 ? 2 : 0) - (k > 0.7 ? 3 : 0); g.fillStyle(body, k > 0.75 ? 0.5 : 0.9); P(s.x - (w >> 1) * u, s.y - u, w, 1); if (s.r > 1 && k < 0.6) P(s.x - (w >> 2) * u, s.y - 2 * u, Math.max(1, w >> 1), 1); }
    this.l = this.l.filter((d) => {
      d.t += dt; d.vy += G * u * dt; const y0 = d.y; d.x += d.vx * dt; d.y += d.vy * dt; if (d.t > 1.4) return false;
      const fl = d.vy > 0 ? floorAt(d.x, y0) : null; if (fl != null && d.y >= fl) { if (this.splats.length < 24) this.splats.push({ x: d.x, y: fl, r: d.r, t: 0 }); return false; }
      const v = Math.hypot(d.vx, d.vy) || 1, r = d.r, L = Math.min(r + 2, Math.round(v / (60 * u))), D = [2, 3, 5][r - 1], o = (D >> 1) * u, dx = d.vx / v, dy = d.vy / v; g.fillStyle(body, 1);
      for (let i = L; i > 0; i--) { const w = i > L / 2 || r === 1 ? 1 : r; P(d.x - dx * (D / 2 + i - 1) * u - (w >> 1) * u, d.y - dy * (D / 2 + i - 1) * u - (w >> 1) * u, w, w); }      // the tail gets thinner
      if (r === 3) { P(d.x - u, d.y - o, 3, 5); P(d.x - o, d.y - u, 5, 3); } else P(d.x - o, d.y - o, D, D);
      if (r > 1) { g.fillStyle(lite, 1); P(d.x - u, d.y - u, 1, r - 1); } return true;
    });
  }
  clear() { this.l = []; this.splats = []; this.g.clear(); }
  destroy() { this.g.destroy(); }
}
