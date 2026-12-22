/** SKYFORGE: islands, the build grid and placement. Pure (no Phaser): tools/skyforge/check_rules.mjs tests it, and an online host can re-check a guest's placement with it. */
import { CELL } from './parts.js';

export const TIME = { draft: 25, reveal: 4.5, grab: 5, build: 60, buildTwo: 45, clash: 40, score: 4.5 };      // seconds. clash = until the void starts to rise
export const TARGET = 5;           // points that win the match
const ISLAND_H = 36, SPAWN_W = 24, SPAWN_H = 60, SPAN = 440;

/** the floating islands for 2 to 4 players, in player order. gy = the top of the two low ones. There is open air on both outer sides; every gap is a whole number of cells */
export function islands(w, h, gy, n) {
  const iw = n > 2 ? 72 : 96, x0 = Math.round((w - Math.min(SPAN + (n > 2 ? 40 : 0), w - 24)) / 2), at = (x, y) => ({ x, y, w: iw, h: ISLAND_H });
  const gap = Math.floor((w - 2 * x0 - 2 * iw) / CELL) * CELL, left = at(x0, gy), right = at(x0 + iw + gap, gy), cell = (v) => x0 + iw + Math.round((v - x0 - iw) / CELL) * CELL, mid = x0 + iw + gap / 2;
  if (n === 2) return [left, right];
  if (n === 3) return [left, right, at(cell(mid - iw / 2), gy - 72)];
  return [left, right, at(cell(mid - 24 - iw), gy - 72), at(cell(mid + 24), gy - 72)];
}

/** the build grid: CELL px squares lined up with the islands (so a plank can touch one with no gap) */
export function grid(w, h, gy, isles) {
  const ox = (isles[0].x + isles[0].w) % CELL, oy = gy % CELL;
  return { ox, oy, x1: ox + Math.floor((w - ox) / CELL) * CELL, y0: oy + Math.ceil((36 - oy) / CELL) * CELL, y1: gy + 36 };
}

export const sizeOf = (p, rot = 0) => { const [a, b] = p.cells; return p.turn === 'turn' && rot % 2 ? { w: b * CELL, h: a * CELL } : { w: a * CELL, h: b * CELL }; };
/** the next rotation of a part (d = +1 / -1) */
export const turned = (p, rot, d) => (p.turn === 'turn' ? (rot + d + 4) % 4 : p.turn === 'flip' ? 1 - rot : 0);
/** which way a part points: [x, y] */
export const pointing = (p, rot) => (p.turn === 'flip' ? [rot ? -1 : 1, 0] : [[0, -1], [1, 0], [0, 1], [-1, 0]][rot % 4]);

/** everything one can stand on: { id, x0, x1, y }. Tops at the same height that touch are one surface. solids = [{ x, y, w }] */
export function surfaces(isles, solids) {
  const l = isles.concat(solids).map((r) => ({ x0: r.x, x1: r.x + r.w, y: r.y })).sort((a, b) => a.y - b.y || a.x0 - b.x0), out = [];
  for (const s of l) { const p = out[out.length - 1]; if (p && p.y === s.y && s.x0 <= p.x1 + 1) p.x1 = Math.max(p.x1, s.x1); else out.push({ ...s }); }
  return out.map((s, id) => ({ id, ...s }));
}

/** the rect of a part whose middle is nearest to (x, y). A part that needs a floor drops onto the nearest one below the point */
export function snap(g, p, x, y, rot = 0, floors = []) {
  const s = sizeOf(p, rot), to = (v, o, lo, hi) => Math.max(lo, Math.min(hi, o + Math.round((v - o) / CELL) * CELL));
  const r = { x: to(x - s.w / 2, g.ox, g.ox, g.x1 - s.w), y: to(y - s.h / 2, g.oy, g.y0, g.y1 - s.h), w: s.w, h: s.h };
  if (p.floor) {
    const c = r.x + r.w / 2, f = floors.filter((q) => c > q.x0 + 3 && c < q.x1 - 3 && q.y >= y - CELL).sort((a, b) => a.y - b.y)[0];
    if (f) r.y = f.y - r.h;
  }
  return r;
}

export const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
/** the room over an island's middle where its owner appears */
export const spawnBox = (i) => ({ x: i.x + i.w / 2 - SPAWN_W / 2, y: i.y - SPAWN_H, w: SPAWN_W, h: SPAWN_H });

/** may part p be built at r? Inside the area, not in an island or another part, not on a spawn (creatures walk off, so they may), and on a floor if it needs one */
export function canPlace(g, p, r, isles, placed, floors = []) {
  if (r.x < g.ox || r.x + r.w > g.x1 || r.y < Math.min(g.y0, p.floor ? 12 : 1e9) || r.y + r.h > g.y1) return false;
  if (isles.some((i) => overlap(r, i) || (p.kind !== 'summon' && overlap(r, spawnBox(i))))) return false;
  if (placed.some((q) => overlap(r, q))) return false;
  const c = r.x + r.w / 2;
  return !p.floor || floors.some((f) => f.y === r.y + r.h && c > f.x0 + 3 && c < f.x1 - 3);
}
