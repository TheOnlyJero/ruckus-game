/** SKYFORGE: island layout and placement rules. Pure (no Phaser), so tools/skyforge/check_rules.mjs can test it and an online host can re-check a guest's placement. */
import { CELL } from './parts.js';

export const BUILD_TIME = 60;      // seconds
const ISLAND_H = 36, SPAWN_W = 24, SPAWN_H = 60;

/** the floating islands for 2 to 4 players in a w x h arena whose main floor line is gy. Returned in player order. */
export function islands(w, h, gy, n) {
  const iw = n > 2 ? 72 : 96, hi = gy - 72;
  const at = (x, y) => ({ x: Math.round(x), y, w: iw, h: ISLAND_H });
  const left = at(0, gy), right = at(w - iw, gy);
  if (n === 2) return [left, right];
  if (n === 3) return [left, right, at((w - iw) / 2, hi)];
  return [left, right, at(w * 0.3 - iw / 2, hi), at(w * 0.7 - iw / 2, hi)];
}

/** the build grid: CELL px squares, lined up so that the islands' top (gy) is a grid line. Parts may go from y0 to y1. */
export function grid(w, h, gy) {
  const ox = Math.floor((w % CELL) / 2), oy = gy % CELL;
  return { ox, oy, w, x1: w - ox, y0: oy + Math.ceil((36 - oy) / CELL) * CELL, y1: oy + Math.floor((gy + 36 - oy) / CELL) * CELL };
}

/** size in px of a part turned `rot` quarter turns */
export const sizeOf = (p, rot = 0) => { const [a, b] = p.cells; return rot % 2 ? { w: b * CELL, h: a * CELL } : { w: a * CELL, h: b * CELL }; };

/** the rect of a part whose middle is nearest to (x, y), on the grid and inside the build area */
export function snap(g, p, x, y, rot = 0) {
  const s = sizeOf(p, rot);
  const to = (v, o, lo, hi) => Math.max(lo, Math.min(hi, o + Math.round((v - o) / CELL) * CELL));
  return { x: to(x - s.w / 2, g.ox, g.ox, g.x1 - s.w), y: to(y - s.h / 2, g.oy, g.y0, g.y1 - s.h), w: s.w, h: s.h };
}

const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
/** the room over an island's middle where its owner appears: nothing may be built in it */
export const spawnBox = (i) => ({ x: i.x + i.w / 2 - SPAWN_W / 2, y: i.y - SPAWN_H, w: SPAWN_W, h: SPAWN_H });

/** may `r` be built? Not outside the area, not into an island, another part or a spawn */
export function canPlace(g, r, isles, placed) {
  if (r.x < g.ox || r.x + r.w > g.x1 || r.y < g.y0 || r.y + r.h > g.y1) return false;
  return !isles.some((i) => hit(r, i) || hit(r, spawnBox(i))) && !placed.some((q) => hit(r, q));
}
