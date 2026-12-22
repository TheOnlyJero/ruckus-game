// Tests for the SKYFORGE placement rules:  node tools/skyforge/check_rules.mjs
import assert from 'node:assert/strict';
import { PARTS, RARITY, CELL, STARTER_KIT, partById } from '../../src/skyforge/parts.js';
import { islands, grid, snap, canPlace, spawnBox, sizeOf } from '../../src/skyforge/rules.js';
import { existsSync } from 'node:fs';

assert.equal(new Set(PARTS.map((p) => p.id)).size, PARTS.length, 'ids are unique');
for (const p of PARTS) {
  assert.ok(RARITY[p.rarity], p.id + ' rarity');
  for (const a of [p.art, p.art2].filter(Boolean)) assert.ok(existsSync(new URL(`../../assets/skyforge/${a}.png`, import.meta.url)), a + '.png is missing');
}
for (const id of Object.keys(STARTER_KIT)) assert.ok(partById(id).ready, id + ' is in the kit so it must work');
for (const [w, h] of [[480, 270], [586, 270], [720, 330]]) for (const n of [2, 3, 4]) {
  const gy = h - Math.round(h * 0.31), isles = islands(w, h, gy, n), g = grid(w, h, gy), wood = partById('wood');
  assert.equal(isles.length, n);
  for (const i of isles) { assert.ok(i.x >= 0 && i.x + i.w <= w); assert.ok(!canPlace(g, snap(g, wood, i.x + i.w / 2, i.y + CELL), isles, []), 'not into an island'); const s = spawnBox(i); assert.ok(!canPlace(g, snap(g, wood, s.x + 12, s.y + 30), isles, []), 'not on a spawn'); }
  const r = snap(g, wood, w / 2, gy + 6);
  assert.ok(canPlace(g, r, isles, []), 'open air is free');
  assert.ok(!canPlace(g, r, isles, [r]), 'no overlap');
  assert.ok(canPlace(g, { ...r, y: r.y - CELL }, isles, [r]), 'touching is fine');
  const c = snap(g, wood, -500, 5000); assert.ok(c.x >= g.ox && c.y + c.h <= g.y1, 'clamped into the area');
}
assert.deepEqual(sizeOf(partById('stone'), 1), { w: CELL, h: 4 * CELL });
console.log('SKYFORGE rules: all good.');
