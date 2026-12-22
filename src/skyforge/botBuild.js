/** SKYFORGE: where a bot builds. Pure. next(...) -> { id, r, rot } for its next part, or null when it has nothing sensible left to do */
import { CELL, partById } from './parts.js';
import { snap, canPlace, surfaces, turned, pointing } from './rules.js';

const REACH = 5 * CELL;      // a gap this wide is a comfortable jump
export function nextBuild({ kit, slot, isles, grid: g, placed, tries = 90, rng = Math.random }) {
  const solids = placed.filter((q) => partById(q.id).solid), F = surfaces(isles, solids), home = isles[slot], mid = home.x + home.w / 2, foes = isles.filter((_, i) => i !== slot);
  const foe = foes.slice().sort((a, b) => Math.abs(a.x - home.x) + Math.abs(a.y - home.y) - Math.abs(b.x - home.x) - Math.abs(b.y - home.y))[0], fx = foe.x + foe.w / 2, d = Math.sign(fx - mid) || 1;
  const ids = Object.keys(kit).filter((id) => kit[id] > 0).sort((a, b) => (partById(a).bot === 'path' ? 0 : 1) - (partById(b).bot === 'path' ? 0 : 1));
  for (const id of ids) {
    const p = partById(id);
    if (id === 'wood' || id === 'stone') { const r = bridge(p); if (r) return { id, r, rot: 0 }; }
    let best = null, top = -1e9;
    for (let i = 0; i < tries; i++) {
      const rot = p.turn === 'flip' ? (d > 0 ? 0 : 1) : p.turn === 'turn' ? (rng() < 0.75 ? 0 : Math.floor(rng() * 4)) : 0, near = p.bot === 'own' ? home : p.bot === 'foe' ? foe : null;
      const x = near ? near.x + rng() * near.w * 1.3 - near.w * 0.15 : home.x + (foe.x - home.x) * rng() + home.w / 2, y = near ? near.y - rng() * 40 : Math.min(home.y, foe.y) - rng() * 90 + 24;
      const r = snap(g, p, x, y, rot, F); if (!canPlace(g, p, r, isles, placed, F)) continue;
      const c = r.x + r.w / 2, under = F.find((f) => c > f.x0 && c < f.x1 && Math.abs(f.y - r.y - r.h) < 2), [nx, ny] = pointing(p, rot); let v = rng() * 12;
      if (['spring', 'spikes'].includes(p.kind)) v += (under && ny < 0 ? 40 : 0) - (p.kind === 'spikes' && Math.abs(c - mid) < home.w / 2 + 6 && under ? 60 : 0);
      if (['dart', 'cannon', 'laser', 'fan', 'portal'].includes(p.kind) || id === 'barricade') v += under ? 30 : 0;
      if (p.kind === 'fan') v += nx === d ? 30 : 0; if (p.kind === 'summon') v += (c - mid) * d * 0.3; if (p.bot === 'mid') v -= Math.abs(c - (mid + fx) / 2) * 0.2 + (under ? 10 : 0);
      if (id === 'stone' && (rot % 2 ? !under : r.y < Math.max(home.y, foe.y))) continue;      // a slab overhead only blocks its own jumps: low, or as a wall on a floor
      // room to stand between two floors: no piles
      if (p.solid === 'oneway' || id === 'stone') { if (solids.some((q) => q.x < r.x + r.w && q.x + q.w > r.x && Math.abs(q.y - r.y) < 48) || isles.some((q) => q.x < r.x + r.w && q.x + q.w > r.x && q.y - r.y < 60 && q.y > r.y)) continue; }
      if (v > top) { top = v; best = { id, r, rot }; }
    }
    if (best) return best;
  }
  return null;

  /** the next plank of the way to the nearest foe: from what I can reach, one jump further */
  function bridge(p) {
    const can = new Set(F.filter((f) => f.y === home.y && f.x0 <= mid && f.x1 >= mid)); let grew = true;
    const gap = (a, b) => Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1)), ok = (a, b) => gap(a, b) <= REACH + 6 && a.y - b.y <= 50 && b.y - a.y < 100;
    while (grew) { grew = false; for (const a of [...can]) for (const b of F) if (!can.has(b) && ok(a, b)) { can.add(b); grew = true; } }
    const goal = F.find((f) => f.y === foe.y && f.x0 <= fx && f.x1 >= fx); if (can.has(goal)) return null;
    const from = [...can].sort((a, b) => gap(a, goal) + Math.abs(a.y - goal.y) - gap(b, goal) - Math.abs(b.y - goal.y))[0], up = Math.sign(goal.y - from.y);
    for (const hop of [3, 4, 2, 5, 1, 0]) for (const dy of up ? [up * 4, up * 3, up * 2] : rng() < 0.6 ? [0, -1, 1, -2] : [-2, -1, 0, 1]) {
      const x = d > 0 ? from.x1 + hop * CELL : from.x0 - hop * CELL - 4 * CELL, r = snap(g, p, x + 2 * CELL, from.y + dy * CELL + CELL / 2, 0); if (!(p.solid === 'full' && r.y < from.y) && canPlace(g, p, r, isles, placed)) return r;
    }
    return null;
  }
}
export { turned };
