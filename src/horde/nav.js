// How the Horde's ground enemies find a way to a player who is standing somewhere else.
//
// The stage is a few SURFACES you can stand on (the ground and, on the Ruins map, the floating platforms), read from `scene.ruins.layout`
// (a flat stage is just the ground, and then none of this changes anything). Between two surfaces there is an EDGE if an enemy can get from one
// to the other: a jump up (or across), or just walking off the side to drop down. `goal(e, tgt)` finds the cheapest chain of edges from the
// surface the enemy stands on to the one the player stands on, and says where the enemy should walk NOW:
//   { x, proxy, jump }   x: the spot to walk to (the player's own x when they share a surface)   proxy: true while it is only a waypoint,
//                        so the AI must not attack that spot   jump: { vx, vy, xt } when it stands at the launch point and should jump now
// The AIs call `goal` instead of reading the player's x, and `nav.jump(e, goal.jump)` makes the leap. Enemies also land on platforms and drop
// off their edges through `floor(x, y)` (the platforms are one-way, like for players).
import { UNITS } from '../config.js';
const G = 640 * UNITS, JUMP_V = 345;                                  // every ground enemy can jump about 60 px (the floors are at most 49 px apart)
const hGap = (a, b) => Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1));

export class Nav {
  constructor(scene) { this.s = scene; this.L = null; this._n = null; }
  /** every surface: { id, x0, x1, y }. Rebuilt when the stage's layout changes */
  nodes() {
    const L = this.s.ruins && this.s.ruins.layout || null;
    if (this._n && L === this.L) return this._n;
    this.L = L; const a = this.s.arena;
    this._n = L ? L.ground.concat(L.platforms) : [{ id: 0, x0: -300, x1: a.w + 300, y: a.gy }];
    this.flat = this._n.length < 2;
    return this._n;
  }
  /** the top of the floor under world x for something whose feet were at y: the highest surface that is not above... that is, at or below the feet (one-way: platforms above are ignored) */
  floor(x, y) {
    let best = null; const n = this.nodes();
    for (let i = 0; i < n.length; i++) { const q = n[i]; if (x >= q.x0 + 1 && x <= q.x1 - 1 && q.y >= y - 2 && (best === null || q.y < best)) best = q.y; }
    return best === null ? (this.L && this.L.pits.length ? 1e9 : this.s.arena.gy) : best;
  }
  /** the surface under (x, y): the one floor() would land on */
  surf(x, y) {
    let best = null; const n = this.nodes();
    for (let i = 0; i < n.length; i++) { const q = n[i]; if (x >= q.x0 - 2 && x <= q.x1 + 2 && q.y >= y - 4 && (best === null || q.y < best.y)) best = q; }
    return best;
  }
  /** which surface a player counts as being on: where they stand; in the air, the last one they stood on (so a jump does not make everyone change their mind) */
  tsurf(t) {
    const b = t.body, down = b && (b.blocked && b.blocked.down || b.touching && b.touching.down);
    if (down || !t._ns) t._ns = this.surf(t.x, b ? b.bottom : t.y);
    return t._ns;
  }

  /** can an enemy with these numbers get from a to b? returns the cost, or -1 */
  edge(a, b, e) {
    const rise = a.y - b.y, gap = hGap(a, b), v = e.d.jump ?? JUMP_V, cap = (v * v) / (2 * G) - 8, dist = Math.abs((a.x0 + a.x1) / 2 - (b.x0 + b.x1) / 2);
    if (rise < -3) return gap <= 44 ? dist * 0.5 + 14 : -1;                                    // down: walk off the side
    if (rise > cap) return -1;
    const d = v * v - 2 * G * rise; if (d < 0) return -1;
    const reach = Math.min(46, Math.max(e.speed, 40) * ((v + Math.sqrt(d)) / G) * 0.8);        // how far sideways it gets while in the air
    return gap <= reach ? dist * 0.5 + 36 : -1;
  }
  /** the first edge on the cheapest chain from surface `from` to surface `to` (Dijkstra over a dozen nodes), or null */
  route(from, to, e) {
    const n = this.nodes(), dist = new Map([[from.id, 0]]), prev = new Map(), done = new Set();
    for (;;) {
      let a = null; for (const q of n) if (dist.has(q.id) && !done.has(q.id) && (a === null || dist.get(q.id) < dist.get(a.id))) a = q;
      if (!a) return null; if (a === to) break; done.add(a.id);
      for (const b of n) { if (done.has(b.id)) continue; const c = this.edge(a, b, e); if (c < 0) continue; const nd = dist.get(a.id) + c; if (!dist.has(b.id) || nd < dist.get(b.id)) { dist.set(b.id, nd); prev.set(b.id, a); } }
    }
    let b = to, a = prev.get(b.id); while (a && a !== from) { b = a; a = prev.get(b.id); }
    return a === from ? { a: from, b } : null;
  }

  goal(e, tgt) {
    const here = { x: tgt ? tgt.x : e.x, proxy: false, jump: null };
    if (!tgt) return here;
    this.nodes(); if (this.flat) return here;                                                    // a flat stage: walk straight at them, as before
    if (!e.onGround) return e.navAir && e.navLand != null ? { x: e.navLand, proxy: true, jump: null } : here;      // in the air after a planned jump: aim for the landing spot
    e.navAir = false;
    const me = this.surf(e.x, e.y), to = this.tsurf(tgt);
    if (!me || !to || me === to) return here;
    if (!e.navR || e.navR.from !== me || e.navR.to !== to || e.navR.t < e.t - 0.6) e.navR = { from: me, to, t: e.t, edge: this.route(me, to, e) };
    const ed = e.navR.edge; if (!ed) return here;                                                // no way up: it just walks at them
    const a = ed.a, b = ed.b, rise = a.y - b.y;
    if (rise < -3) {                                                                             // down: walk off the edge on the side that leads to b
      const side = b.x1 < a.x0 ? -1 : b.x0 > a.x1 ? 1 : (Math.sign(tgt.x - (a.x0 + a.x1) / 2) || 1);
      return { x: side < 0 ? a.x0 - 16 : a.x1 + 16, proxy: true, jump: null };
    }
    const v = e.d.jump ?? JUMP_V, vj = Math.min(v, Math.sqrt(2 * G * (rise + 14))), T = (vj + Math.sqrt(Math.max(0, vj * vj - 2 * G * rise))) / G;      // jump just high enough: it comes down onto b
    const reach = Math.min(46, Math.max(e.speed, 40) * T * 0.8), lo = Math.max(a.x0 + 4, b.x0 - reach), hi = Math.min(a.x1 - 4, b.x1 + reach);
    const xl = lo <= hi ? Math.max(lo, Math.min(hi, e.x)) : Math.max(a.x0 + 4, Math.min(a.x1 - 4, (b.x0 + b.x1) / 2));
    const xt = Math.max(b.x0 + 12, Math.min(b.x1 - 12, xl));
    const out = { x: xl, proxy: true, jump: null };
    if (Math.abs(e.x - xl) < 5) out.jump = { vy: vj, vx: (xt - xl) / T, xt };
    return out;
  }
  /** make the planned leap */
  jump(e, j) {
    e.vy = -j.vy; e.vx = j.vx; e.navAir = true; e.navLand = j.xt; e.facing = Math.sign(j.vx) || e.facing;
    if (e.scene.sfx) e.scene.sfx.play('whoosh', { x: e.x, vol: 0.25, rate: 1.5 });
  }
}
