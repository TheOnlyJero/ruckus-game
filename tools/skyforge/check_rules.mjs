// Tests for the SKYFORGE rules (parts, placement, draft, scoring):  node tools/skyforge/check_rules.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PARTS, RARITY, CELL, STARTER_KIT, ROUND_KIT, partById, isEpic, iconOf } from '../../src/skyforge/parts.js';
import { islands, grid, snap, canPlace, spawnBox, sizeOf, surfaces, turned } from '../../src/skyforge/rules.js';
import { makePool, resolveBids, botBid, cleanBid, POINTS } from '../../src/skyforge/draft.js';
import { Ledger, scoreRound, matchWinner } from '../../src/skyforge/score.js';

const png = (p) => new URL(`../../assets/${p}.png`, import.meta.url);
assert.equal(new Set(PARTS.map((p) => p.id)).size, PARTS.length, 'ids are unique');
for (const p of PARTS) { assert.ok(RARITY[p.rarity]); assert.ok(p.kind || p.solid, p.id + ' does something'); for (const f of [p.art ? 'skyforge/' + p.art : 'enemies/' + p.sheet, 'skyforge/' + iconOf(p)]) assert.ok(existsSync(png(f)), f + '.png is missing'); assert.ok(!/[_,']/.test(p.name + p.text), p.id + ': the pixel font has no such letter'); }
for (const id of [...Object.keys(STARTER_KIT), ...Object.keys(ROUND_KIT)]) assert.ok(partById(id));

// --- islands and placement, for several screens
for (const [w, h] of [[480, 270], [586, 270], [634, 294], [720, 330]]) for (const n of [2, 3, 4]) {
  const gy = h - Math.round(h * 0.31), I = islands(w, h, gy, n), g = grid(w, h, gy, I), wood = partById('wood'), gob = partById('goblin'), F = surfaces(I, []);
  assert.equal(I.length, n);
  for (const i of I) {
    assert.ok(i.x >= 12 && i.x + i.w <= w - 12); assert.equal((i.x - g.ox + 1200) % CELL, i === I[0] ? (i.x - g.ox + 1200) % CELL : 0, 'on the grid');
    assert.ok(!canPlace(g, wood, snap(g, wood, i.x + i.w / 2, i.y + CELL), I, []), 'not into an island'); const s = spawnBox(i); assert.ok(!canPlace(g, wood, snap(g, wood, s.x + 12, s.y + 30), I, []), 'not on a spawn');
    const r = snap(g, gob, i.x + i.w / 2, i.y - 40, 0, F); assert.equal(r.y + r.h, i.y, 'the goblin drops onto the island'); assert.ok(canPlace(g, gob, r, I, [], F));
    const big = snap(g, partById('guardian'), i.x + i.w / 2, i.y - 40, 0, F); assert.ok(canPlace(g, partById('guardian'), big, I, [], F), 'the golem fits on every island');
  }
  const r = { x: I[0].x + I[0].w, y: gy, w: 48, h: 12 };
  assert.ok(canPlace(g, wood, r, I, [])); assert.ok(!canPlace(g, wood, r, I, [r]), 'no overlap');
  assert.equal(surfaces(I, [r]).length, F.length, 'a plank against an island is one surface');
  assert.ok(!canPlace(g, gob, snap(g, gob, w / 2, h, 0, F.filter((f) => f.y === gy)), I, [], F) || n > 2, 'no goblin in the air');
}
assert.deepEqual(sizeOf(partById('stone'), 1), { w: CELL, h: 4 * CELL }); assert.equal(turned(partById('cannon'), 0, 1), 1); assert.deepEqual(sizeOf(partById('cannon'), 1), { w: 48, h: 36 });

// --- draft
let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 3000; i++) {
  const p = makePool(rng); assert.equal(new Set(p).size, 6); assert.ok(p.some((id) => isEpic(partById(id)))); assert.ok(p.every((id) => partById(id).draft));
  const b = botBid(p, rng); assert.ok(b.every((v) => v >= 0 && Number.isInteger(v)) && b.reduce((a, v) => a + v, 0) <= POINTS);
}
assert.deepEqual(cleanBid([15, 9, -3, 'x']), [15, 5, 0, 0, 0, 0]);
assert.deepEqual(resolveBids([[5, 0, 3], [2, 0, 9]], [0, 0], rng).map((r) => r.winner), [0, -1, 1]);
assert.equal(resolveBids([[5], [5]], [2, 1], rng)[0].winner, 1, 'a tie goes to whoever is behind');
assert.deepEqual(resolveBids([[6, 5], [0, 5]], [1, 1], rng).map((r) => r.winner), [0, 1], 'then to whoever has won less');
let a = 0; for (let i = 0; i < 2000; i++) a += resolveBids([[5], [5]], [0, 0], rng)[0].winner; assert.ok(a > 850 && a < 1150, 'then a fair coin');

// --- scoring
const L = new Ledger(3); L.hit(0, 1, 30, false, 1); L.hit(0, 2, 5, true, 2);
assert.deepEqual(L.credit(0, 3), { slot: 2, build: true }, 'the last hit'); assert.deepEqual(L.credit(0, 20), { slot: 1, build: false }, 'long ago: the most damage');
assert.equal(L.credit(1, 5), null, 'walked off: nobody'); L.hit(1, 1, 50, true, 5); assert.equal(L.credit(1, 5), null, 'your own trap gives nobody a point');
L.touch(1, 0, 6); assert.deepEqual(L.credit(1, 7), { slot: 0, build: true }); assert.equal(L.credit(1, 12), null);
assert.deepEqual(scoreRound(3, { alive: [2], kos: [{ victim: 0, by: { slot: 2, build: true } }, { victim: 1, by: { slot: 0, build: false } }] }).map((q) => q.points), [0, 0, 1.5]);
assert.deepEqual(scoreRound(2, { alive: [], kos: [{ victim: 0, by: null }, { victim: 1, by: null }] }).map((q) => q.points), [0, 0], 'everybody fell: a draw');
assert.equal(matchWinner([5, 5], 5), -1); assert.equal(matchWinner([5.5, 5], 5), 0); assert.equal(matchWinner([4.5, 2], 5), -1);
console.log('SKYFORGE rules: all good.');
