/** SKYFORGE: where a bot builds (it follows the same rules: whyNot in rules.js). Pure. nextBuild(...) -> { id, r, rot } for its next part, or null when it has nothing sensible left to do */
import { CELL, partById } from './parts.js';
import { snap, canPlace, mine, myFloors, surfaces, pointing } from './rules.js';

const REACH = 108;      // a gap this wide is a comfortable jump for a bot
const gapOf = (a, b) => Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w));

/** dir = which neighbour it prefers (-1 / 1) */
export function nextBuild({ kit, slot, W, grid: g, dir = 1, tries = 120, rng = Math.random }) {
  const own = mine(W, slot), home = W.isles[slot], mid = home.x + home.w / 2, F = myFloors(W, slot), land = [...W.isles.filter((i) => i !== home), ...W.placed.filter((q) => q.owner !== slot && partById(q.id).solid)];
  const has = (d) => W.isles.some((i) => (i.x - home.x) * d > 0), dirs = [dir, -dir].filter(has), d0 = dirs[0] || 1;
  /** the end of my own way toward d, and the next thing to reach */
  const way = (d) => { const end = own.filter((o) => o === home || (partById(o.id).solid === 'oneway' && o.w >= o.h) || o.w > o.h).sort((a, b) => (d > 0 ? b.x + b.w - a.x - a.w : a.x - b.x) || a.y - b.y)[0], goal = land.filter((l) => (d > 0 ? l.x >= end.x + end.w : l.x + l.w <= end.x)).sort((a, b) => gapOf(end, a) - gapOf(end, b) || Math.abs(a.y - end.y) - Math.abs(b.y - end.y))[0]; return { end, goal }; };
  function bridge(p) {
    for (const d of dirs) {
      const { end, goal } = way(d); if (!goal || (gapOf(end, goal) <= REACH && end.y - goal.y < 60)) continue;
      const up = Math.sign(goal.y - end.y), turn = Math.abs(goal.y - end.y) >= CELL && rng() < 0.6 ? up : rng() < 0.25 ? (rng() < 0.5 ? -1 : 1) : 0, w = p.cells[0] * CELL;
      for (const s of [turn, 0, -1, 1]) { const over = s ? CELL : 0, x = d > 0 ? end.x + end.w - over : end.x - w + over, r = snap(g, p, x + w / 2, end.y + s * CELL + (p.cells[1] * CELL) / 2); if (r.y > home.y + 24) continue; if (canPlace(g, p, r, W, slot)) return r; }
    }
    return null;
  }
  const order = (id) => (id === 'beam' || id === 'glass' ? -1 : id === 'wood' || partById(id).span ? 0 : partById(id).free && partById(id).solid ? 1 : id === 'stone' ? 2 : 3);
  for (const id of Object.keys(kit).filter((k) => kit[k] > 0 && partById(k).kind !== 'card').sort((a, b) => order(a) - order(b))) {
    const p = partById(id);
    if (id === 'wood' || id === 'beam' || id === 'stone' || p.span) { const r = bridge(p); if (r) return { id, r, rot: id === 'conveyor' && d0 < 0 ? 2 : 0 }; if ((id === 'wood' || id === 'beam') && rng() < 0.6) continue; }      // (it keeps some planks for the next round)
    if (p.free && (p.solid || p.id === 'vortex' || p.id === 'bubble')) { const { end, goal } = way(d0); if (goal && gapOf(end, goal) > REACH) { const r = snap(g, p, d0 > 0 ? end.x + end.w + 96 : end.x - 96, (end.y + goal.y) / 2 + 12); if (canPlace(g, p, r, W, slot)) return { id, r, rot: 0 }; } }
    const all = surfaces(own); let best = null, top = -1e9;
    for (let i = 0; i < tries; i++) {
      const m = own[Math.floor(rng() * own.length)], rot = p.turn === 'flip' ? (d0 > 0 ? 0 : 1) : p.turn === 'aim' ? (rng() < 0.85 ? (d0 > 0 ? 0 : 2) : 3) : p.solid === 'oneway' ? 0 : p.turn === 'turn' ? (rng() < 0.7 ? 0 : Math.floor(rng() * 4)) : 0;
      const r = snap(g, p, m.x + rng() * (m.w + 48) - 24, p.floor ? m.y - 20 : m.y - rng() * 48 + 12, rot, F); if (!canPlace(g, p, r, W, slot)) continue;
      const c = r.x + r.w / 2, under = all.find((f) => c > f.x0 && c < f.x1 && f.y === r.y + r.h), [nx, ny] = pointing(p, rot), out = (c - mid) * d0; let v = rng() * 14;
      if (p.solid && id !== 'barricade') { if (p.turn === 'turn' && rot % 2 ? !under : r.y < home.y - 60 || own.some((q) => q.x < r.x + r.w && q.x + q.w > r.x && Math.abs(q.y - r.y) < 48)) continue; }      // (no piles, and nothing low over its own way)
      if (p.kind === 'spring') v += (under && ny < 0 ? 30 : 0) + out * 0.05;
      if (p.kind === 'spikes') v += (nx === d0 || ny > 0 ? 25 : 0) - (under && ny < 0 ? 25 : 0) + out * 0.05;
      if (['dart', 'cannon', 'laser', 'fan', 'portal', 'bubblegun', 'freeze', 'slimegun', 'chickengun', 'gatling'].includes(p.kind) || id === 'barricade') v += (under ? 30 : 0) + (out > 0 ? 8 : 0);
      if (p.hang) v += out * 0.2 + 20; if (['glue', 'banana', 'bear', 'mushroom', 'whoopee'].includes(p.kind)) v += out * 0.2; if (p.kind === 'gatling') v += nx === d0 ? 30 : -40; if (p.kind === 'fan') v += nx === d0 ? 30 : ny > 0 ? -30 : 0; if (p.kind === 'summon') v += out * 0.1; if (p.bot === 'mid') v += out * 0.15; if (p.bot === 'own') v -= out * 0.12; if (p.kind === 'decoy') v += under ? 12 : 0; if (p.kind === 'bubble') v += r.y < home.y - 24 ? 8 : 0; if (p.pairOf) v += out * 0.3 + (p.kind === 'zip' ? (r.y - home.y) * 0.4 : 0); if (p.kind === 'zip' && !p.pairOf) v -= (r.y - home.y) * 0.4; if (p.kind === 'net') v += r.y > home.y - 12 ? 25 : 0;
      if (v > top) { top = v; best = { id, r, rot }; }
    }
    if (best) return best;
  }
  return null;
}
