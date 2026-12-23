/** SKYFORGE: the map, the build grid and placement. Pure (no Phaser): tools/skyforge/check_rules.mjs tests it, and an online host can re-check a guest's placement with it. */
import { CELL, partById } from './parts.js';

export const TIME = { show: 2.6, draft: 25, reveal: 4.5, grab: 5, build: 60, buildTwo: 45, clash: 80, outro: 2.6, score: 4.5 };      // seconds. show / outro = the whole map at the start and the end of a round; clash = until the void starts to rise
export const TARGET = 5;           // points that win the match
export const HOME_W = 96, GAP = 1008, MARGIN = 192;      // an island, the open air between two of them, and outside the last ones
const ISLAND_H = 36, SPAWN_W = 24, SPAWN_H = 60;

/** the map of a match for n players: { w, isles }, isles in player order. Nothing but the islands: all the same size and height with the same gap. Who gets which one is random (`pair` = players 1 and 2 are neighbours, for two on one screen). y is relative to the floor line */
export function makeMap(n, pair = false, rng = Math.random) {
  const step = HOME_W + GAP, seats = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
  if (pair && Math.abs(seats[0] - seats[1]) > 1) { const want = seats[0] > 0 ? seats[0] - 1 : 1, k = seats.indexOf(want); [seats[1], seats[k]] = [seats[k], seats[1]]; }
  return { w: 2 * MARGIN + n * HOME_W + (n - 1) * GAP, isles: seats.map((s) => ({ x: MARGIN + s * step, y: 0, w: HOME_W, h: ISLAND_H })) };
}
/** the map of a match at its floor line */
export const placeMap = (m, gy) => ({ isles: m.isles.map((i) => ({ ...i, y: i.y + gy })) });

/** the build grid: CELL px squares lined up with the islands (every x of the map is a whole number of cells) */
export const grid = (w, gy) => { const oy = gy % CELL; return { ox: 0, oy, x1: w, y0: oy + Math.ceil((36 - oy) / CELL) * CELL, y1: gy + 60 }; };

export const sizeOf = (p, rot = 0) => { const [a, b] = p.cells; return (p.turn === 'turn' || p.turn === 'aim') && rot % 2 ? { w: b * CELL, h: a * CELL } : { w: a * CELL, h: b * CELL }; };
/** the next rotation of a part (d = +1 / -1) */
export const turned = (p, rot, d) => (p.turn === 'turn' || p.turn === 'aim' || p.turn === 'cata' ? (rot + d + 4) % 4 : p.turn === 'flip' ? 1 - rot : 0);
/** which way a part points: [x, y] */
export const pointing = (p, rot) => (p.turn === 'flip' ? [rot ? -1 : 1, 0] : p.turn === 'cata' ? [rot < 2 ? 1 : -1, 0] : p.turn === 'aim' ? [[1, 0], [0, 1], [-1, 0], [0, -1]][rot % 4] : [[0, -1], [1, 0], [0, 1], [-1, 0]][rot % 4]);

/** how solid a placed part is: a plank you can jump through becomes a wall when it stands upright */
export const solidity = (p, rot = 0) => (p.solid === 'oneway' && p.turn === 'turn' && rot % 2 ? 'full' : p.solid);

/** everything one can stand on: { id, x0, x1, y }. Tops at the same height that touch are one surface. solids = [{ x, y, w }] */
export function surfaces(solids) {
  const l = solids.map((r) => ({ x0: r.x, x1: r.x + r.w, y: r.y })).sort((a, b) => a.y - b.y || a.x0 - b.x0), out = [];
  for (const s of l) { const p = out[out.length - 1]; if (p && p.y === s.y && s.x0 <= p.x1 + 1) p.x1 = Math.max(p.x1, s.x1); else out.push({ ...s }); }
  return out.map((s, id) => ({ id, ...s }));
}

/** W = { isles, placed }: what is on the map. What belongs to a player (his island and his solid parts), and what belongs to the others */
const solid = (q) => !!partById(q.id).solid;
export const mine = (W, who) => (W.test ? [...W.isles, ...W.placed.filter(solid)] : [W.isles[who], ...W.placed.filter((q) => q.owner === who && solid(q))]);      // (in the test room every floor will do)
export const theirs = (W, who) => [...W.isles.filter((_, i) => i !== who), ...W.placed.filter((q) => q.owner !== who && solid(q))];
export const myFloors = (W, who) => surfaces(mine(W, who));

/** the rect of a part whose middle is nearest to (x, y). A part that needs a floor drops onto the nearest of the given floors below the point */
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
/** they share a piece of an edge (a corner is not enough). The ragged underside of an island does not count: its side is as high as two cells */
export function touching(a, b) {
  const bh = b.h === ISLAND_H && !b.id ? 24 : b.h, side = (a.x + a.w === b.x || b.x + b.w === a.x) && a.y < b.y + bh && a.y + a.h > b.y, stack = (a.y + a.h === b.y || (b.id && b.y + bh === a.y)) && a.x < b.x + b.w && a.x + a.w > b.x;
  return side || stack;
}
/** the room over an island's middle where its owner appears */
export const spawnBox = (i) => ({ x: i.x + i.w / 2 - SPAWN_W / 2, y: i.y - SPAWN_H, w: SPAWN_W, h: SPAWN_H });

/**
 * Why player `who` may not build p at r: a short text for the screen, or null = he may.
 * The main rule: everything must be ATTACHED to what is his: it touches his own island or one of his own solid parts, and creatures stand on his own floor. Only a `free` part (the floating platform, clouds, portals, the vortex, flying creatures...) can be put anywhere.
 * Nothing goes on the others' islands or parts; only a solid part may meet them, so a bridge can arrive.
 */
export function whyNot(g, p, r, W, who) {
  if (p.kind === 'card') return 'A CARD IS NOT BUILT';
  if (r.x < g.ox || r.x + r.w > g.x1 || r.y < Math.min(g.y0, p.floor ? 12 : 1e9) || r.y + r.h > g.y1) return 'TOO FAR OUT';
  if ([...W.isles, ...W.placed].some((i) => overlap(r, i))) return 'SOMETHING IS IN THE WAY';
  if (!W.test && (p.kind !== 'summon' || p.free) && W.isles.some((i) => overlap(r, spawnBox(i)))) return 'KEEP THE START FREE';
  if (p.floor) { const c = r.x + r.w / 2; return mine(W, who).some((m) => m.y === r.y + r.h && c > m.x + 3 && c < m.x + m.w - 3) ? null : 'PUT IT ON YOUR OWN FLOOR'; }
  if (p.hang) { const c = r.x + r.w / 2; return mine(W, who).some((m) => m.id && m.y + m.h === r.y && c > m.x && c < m.x + m.w) ? null : 'HANG IT UNDER YOUR OWN PARTS'; }
  if (W.test) return null;      // (the test room: anywhere)
  const foe = theirs(W, who).some((m) => touching(r, m));
  if (p.free) return foe ? 'TOO CLOSE TO A RIVAL' : null;
  if (!mine(W, who).some((m) => touching(r, m))) return 'ATTACH IT TO YOUR OWN PARTS';
  return foe && !p.solid ? 'NOT ON A RIVAL' : null;
}
/** the ghost for a point: the spot under it, or, when that is not allowed, the nearest allowed spot at most `reach` px away (so a plank slides up against your island by itself). Nothing near: the spot under the point, which the screen then shows in red */
export function nearest(g, p, x, y, rot, W, who, reach = 66) {
  const F = p.floor ? myFloors(W, who) : [], r = snap(g, p, x, y, rot, F); if (canPlace(g, p, r, W, who)) return r;
  const on = [...W.isles, ...W.placed].some((q) => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h);      // (pointing at something that is already there: only look sideways, never tuck it underneath)
  const n = Math.ceil(reach / CELL); let best = null, bd = reach;
  for (let i = -n; i <= n; i++) for (let j = p.floor || on ? 0 : -n; j <= (p.floor || on ? 0 : n); j++) {
    const q = snap(g, p, x + i * CELL, y + j * CELL, rot, F), d = Math.hypot(q.x + q.w / 2 - x, (q.y + q.h / 2 - y) * 1.3); if (d < bd && canPlace(g, p, q, W, who)) { bd = d; best = q; }
  }
  return best || r;
}
export const canPlace = (g, p, r, W, who) => whyNot(g, p, r, W, who) === null;
