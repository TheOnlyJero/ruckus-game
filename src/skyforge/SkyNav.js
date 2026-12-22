import { Nav } from '../horde/nav.js';
import { UNITS } from '../config.js';

const G = 640 * UNITS, JUMP = 345, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** The Horde's path finding, on islands and built parts instead of the Ruins. The differences: between two floors there is NOTHING, so nobody walks off an edge unless he lands on something, and he waits at the edge when there is no way. */
export class SkyNav extends Nav {
  constructor(scene) { super(scene); this._n = []; this.flat = false; }
  /** the floors have changed (something was built or broken) */
  set(list) { this._n = list; for (const f of this.s.fighters || []) f._ns = null; }
  nodes() { return this._n; }
  floor(x, y) { let best = 1e9; for (const q of this._n) if (x >= q.x0 - 2 && x <= q.x1 + 2 && q.y >= y - 2 && q.y < best) best = q.y; return best; }
  edge(a, b, e) {
    const rise = a.y - b.y, gap = Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1)), v = e.d.jump ?? JUMP, dist = Math.abs(a.x0 + a.x1 - b.x0 - b.x1) / 2, X = Math.max(e.speed * 2.2, 140);
    if (rise < -3 && this.sides(a, b).length) return dist * 0.5 + 14;
    const q = v * v - 2 * G * Math.max(-60, rise); if (rise > (v * v) / (2 * G) - 8 || q < 0) return -1;
    return gap + 10 <= Math.min(e.maxGap || 70, X * ((v + Math.sqrt(q)) / G) * 0.85 * (e.stretch || 1)) ? dist * 0.5 + 36 + 40 * ((e.navFail && e.navFail.get(a.id + '>' + b.id)) || 0) : -1;
  }
  /** is there any way at all from floor a to floor b for this walker? (portals count: pairs = [[floor, floor], ...]) */
  linked(a, b, e, pairs = []) {
    if (!a || !b) return false; const seen = new Set([a]), todo = [a], all = this.nodes(); while (todo.length) { const q = todo.pop(); if (q === b) return true; for (const n of all) if (!seen.has(n) && (this.edge(q, n, e) >= 0 || pairs.some(([x, y]) => (x === q && y === n) || (x === n && y === q)))) { seen.add(n); todo.push(n); } }
    return false;
  }
  /** the ends of floor a from which a step off lands on floor b */
  sides(a, b) { const l = []; if (b.x0 <= a.x0 - 24 && b.x1 >= a.x0 - 3) l.push(-1); if (b.x1 >= a.x1 + 24 && b.x0 <= a.x1 + 3) l.push(1); return l; }
  /** a leap across a gap to a floor that is lower (the Horde would just walk off there) */
  over(e, a, b) {
    const d = b.x0 >= a.x1 ? 1 : b.x1 <= a.x0 ? -1 : Math.sign(b.x0 + b.x1 - a.x0 - a.x1) || 1, x = d > 0 ? a.x1 - 6 : a.x0 + 6, xt = d > 0 ? Math.max(b.x0 + 12, a.x1 + 12) : Math.min(b.x1 - 12, a.x0 - 12); if (Math.abs(e.x - x) > 5) return { x, proxy: true, jump: null };
    const v = e.d.jump ?? JUMP, T = (v + Math.sqrt(v * v - 2 * G * (a.y - b.y))) / G, X = Math.max(e.speed * 2.2, 140); return { x, proxy: true, jump: { vy: v, vx: clamp((xt - e.x) / T, -X, X), xt, T, from: a, to: b } };
  }
  goal(e, t) {
    const r = super.goal(e, t); if (!t || !e.onGround || r.jump) return r;
    const me = this.surf(e.x, e.y), to = this.tsurf(t); if (!me) return r;
    const lim = (x) => clamp(x, me.x0 + 8, me.x1 - 8);
    if (me === to) { const x = lim(t.x); return { x, proxy: Math.abs(x - t.x) > 26, jump: null, same: true }; }
    const ed = e.navR && e.navR.from === me ? e.navR.edge : null; if (!ed) return { x: lim(t.x), proxy: true, jump: null, lost: true };
    if (ed.a.y - ed.b.y < -3) { const s = this.sides(ed.a, ed.b); if (s.length) { const d = s.includes(Math.sign(r.x - (me.x0 + me.x1) / 2)) ? Math.sign(r.x - (me.x0 + me.x1) / 2) : s[0]; return { x: d < 0 ? me.x0 - 14 : me.x1 + 14, proxy: true, jump: null, drop: true, land: clamp((d < 0 ? me.x0 : me.x1) + d * 16, ed.b.x0 + 9, ed.b.x1 - 9), to: ed.b }; } return this.over(e, ed.a, ed.b); }
    return { ...r, x: lim(r.x) };
  }
}
