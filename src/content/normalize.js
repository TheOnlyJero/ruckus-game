// Turns the hand-written content files (src/content/...) into the exact data the game reads. Pure functions, no game code, so the check tool can use them too.
// Colours may be '#rrggbb' strings or [r, g, b]. Sizes (w, h) are worked out from the rows.

/** '#rrggbb' / '#rgb' / [r,g,b] -> [r,g,b] */
export function rgb(c) {
  if (Array.isArray(c)) return c.slice(0, 3);
  const h = String(c).replace('#', ''), f = h.length === 3 ? [...h].map((x) => x + x).join('') : h;
  if (!/^[0-9a-fA-F]{6}$/.test(f)) throw new Error(`bad colour "${c}" (use '#rrggbb')`);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
const palette = (pal) => Object.fromEntries(Object.entries(pal || {}).map(([k, v]) => [k, rgb(v)]));

/** one sprite: { rows, pal?, ax, ay } (+ the shared palette `base`) -> { w, h, ax, ay, pal, rows } */
export function sprite(v, base = {}) {
  const rows = v.rows, w = Math.max(...rows.map((r) => r.length));
  return { w, h: rows.length, ax: v.ax, ay: v.ay, pal: { ...palette(base), ...palette(v.pal) }, rows: rows.map((r) => r.padEnd(w, '.')) };
}

/**
 * a hat file -> the entry the game reads. Only `side` is needed: any view you leave out (qf, front, qb, back) uses the side view.
 * def = { id, name, rarity: 'COMMON'|'RARE'|'EPIC'|'LEGENDARY', pal?: { a: '#112233', ... }, views: { side: { rows, ax, ay }, front?: ..., ... } }
 */
export function normalizeHat(def) {
  if (def.views.side && def.views.side.w) return def;               // (already in the game's format: the generated hats)
  const side = sprite(def.views.side, def.pal), views = {};
  for (const n of ['side', 'qf', 'front', 'qb', 'back']) views[n] = def.views[n] ? sprite(def.views[n], def.pal) : side;
  const states = def.states && Object.fromEntries(Object.entries(def.states).map(([s, v]) => { const sd = sprite(v.side, def.pal); return [s, Object.fromEntries(['side', 'qf', 'front', 'qb', 'back'].map((n) => [n, v[n] ? sprite(v[n], def.pal) : sd]))]; }));      // other looks of the same hat
  return { id: def.id, name: def.name, rarity: def.rarity || 'COMMON', views, states };
}

/**
 * an item file -> the entry the game reads.
 * def = { id, name, kind: 'SPECIAL', behave: 'bomb' | 'molotov' | 'boomerang' (which existing behaviour it uses; default = its own id),
 *         pal?, hand: [ { rows, ax, ay }, ... ] (the frames held in the hand; more than one = it flickers), hold: [dx, dy], back?: [back, up], backFlip?, moves?: { throw, up, down } }
 */
export function normalizeItem(def) {
  if (def.hand[0].w) return def;                                    // (already in the game's format)
  return { id: def.id, name: def.name, kind: def.kind || 'SPECIAL', behave: def.behave, moves: def.moves, backFlip: def.backFlip, back: def.back, grip: def.grip, muzzle: def.muzzle, rot: def.rot, tip: def.tip, backLayer: def.backLayer, still: def.still, baseRot: def.baseRot || 0, handScale: def.handScale, backScale: def.backScale, hudScale: def.hudScale, hold: def.hold || [0, 0], hand: def.hand.map((v) => sprite(v, def.pal)) };
}
