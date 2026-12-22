// Tests for the SKYFORGE rules (parts, placement, draft, scoring):  node tools/skyforge/check_rules.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PARTS, RARITY, CELL, STARTER_KIT, ROUND_KIT, partById, isEpic, iconOf } from '../../src/skyforge/parts.js';
import { makeMap, placeMap, grid, whyNot, nearest, overlap, sizeOf, surfaces, turned, pointing, solidity, HOME_W, GAP } from '../../src/skyforge/rules.js';
import { makePool, resolveBids, botBid, cleanBid, POINTS } from '../../src/skyforge/draft.js';
import { nextBuild } from '../../src/skyforge/botBuild.js';
import { CARDS, budgets, payInsurance, openCrate, botCard } from '../../src/skyforge/cards.js';
import { Ledger, scoreRound, matchWinner } from '../../src/skyforge/score.js';

const png = (p) => new URL(`../../assets/${p}.png`, import.meta.url);
assert.equal(new Set(PARTS.map((p) => p.id)).size, PARTS.length, 'ids are unique');
for (const p of PARTS) { assert.ok(RARITY[p.rarity]); assert.ok(p.kind || p.solid, p.id + ' does something'); for (const f of [p.art ? 'skyforge/' + p.art : p.sheet ? 'enemies/' + p.sheet : null, 'skyforge/' + iconOf(p)].filter(Boolean)) assert.ok(existsSync(png(f)), f + '.png is missing'); assert.ok(!/[_,']/.test(p.name + p.text), p.id + ': the pixel font has no such letter'); }
for (const id of [...Object.keys(STARTER_KIT), ...Object.keys(ROUND_KIT)]) assert.ok(partById(id));

// --- maps: fair, on the grid, never two things in one place
let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let k = 0; k < 600; k++) for (const n of [2, 3, 4]) {
  const m = makeMap(n, k % 2 === 1, rng), all = m.isles, flip = (r) => m.w - r.x - r.w;
  assert.equal(new Set(m.isles.map((i) => i.y)).size, 1, 'islands at one height'); const xs = m.isles.map((i) => i.x).sort((a, b) => a - b); for (let i = 1; i < n; i++) assert.equal(xs[i] - xs[i - 1], HOME_W + GAP, 'the same distance');
  for (const r of all) { assert.ok(!(r.x % CELL) && !(r.y % CELL)); assert.ok(all.some((q) => q.x === flip(r) && q.y === r.y && q.w === r.w), 'the map is its own mirror image'); assert.ok(!all.some((q) => q !== r && overlap(q, r))); }
  if (k % 2) assert.equal(Math.abs(m.isles[0].x - m.isles[1].x), HOME_W + GAP, 'two on one screen are neighbours');
}
// --- placement: only attached to your own
{
  const gy = 186, m = makeMap(2, false, rng), W = { ...placeMap(m, gy), placed: [] }, g = grid(m.w, gy), P = partById, [A, B] = W.isles, at = (id, x, y, rot = 0) => ({ x, y, ...sizeOf(P(id), rot) }), why = (id, x, y, who = 0, rot = 0) => whyNot(g, P(id), at(id, x, y, rot), W, who), put = (id, x, y, owner, rot = 0) => W.placed.push({ id, owner, ...at(id, x, y, rot) });
  const R = A.x < B.x ? A.x + A.w : A.x - 48, s = A.x < B.x ? 1 : -1;
  assert.equal(why('wood', R, gy), null, 'against my island'); assert.equal(why('wood', R + s * 24, gy), 'ATTACH IT TO YOUR OWN PARTS', 'in the air'); assert.equal(why('floater', R + s * 120, gy), null, 'the floating platform may');
  assert.equal(why('wood', B.x - s * (s > 0 ? 48 : -96), gy), 'ATTACH IT TO YOUR OWN PARTS', 'not from his island'); assert.equal(why('spikes', B.x, gy - 12), 'ATTACH IT TO YOUR OWN PARTS'); assert.equal(why('goblin', B.x, gy - 36), 'PUT IT ON YOUR OWN FLOOR');
  { const q = nearest(g, P('beam'), R + s * 30, gy + 6, 0, W, 0); assert.equal(whyNot(g, P('beam'), q, W, 0), null, 'a long plank slides up against the island'); const far = nearest(g, P('beam'), R + s * 400, gy + 6, 0, W, 0); assert.ok(whyNot(g, P('beam'), far, W, 0)); }
  put('wood', R, gy, 0); assert.equal(why('wood', R + s * 48, gy), null, 'on from my plank'); assert.equal(why('wood', R + s * 48, gy, 1), 'ATTACH IT TO YOUR OWN PARTS', 'not from a rival plank'); assert.equal(why('wood', R + s * 48, gy - 12), 'ATTACH IT TO YOUR OWN PARTS', 'a corner is not enough'); assert.equal(why('wood', R + s * 36, gy - 12), null, 'a step up');
  assert.equal(why('goblin', R + 12, gy - 36), null); assert.equal(why('goblin', R + 12, gy - 36, 1), 'PUT IT ON YOUR OWN FLOOR'); assert.equal(why('spikes', R, gy - 12, 1), 'ATTACH IT TO YOUR OWN PARTS'); assert.equal(why('floater', R + s * 48, gy, 1), 'TOO CLOSE TO A RIVAL');
  put('floater', R + s * 120, gy, 0); assert.equal(why('wood', R + s * 168, gy), null, 'on from the floating platform'); put('spikes', R, gy - 12, 0); assert.equal(why('spikes', R, gy - 24), 'ATTACH IT TO YOUR OWN PARTS', 'a trap holds nothing');
  assert.equal(why('wood', A.x + 24, gy - 24), 'KEEP THE START FREE'); assert.equal(why('wood', A.x, gy + 12), 'SOMETHING IS IN THE WAY'); assert.equal(why('guardian', A.x + 12, gy - 84), null, 'the golem fits on an island');
  assert.equal(surfaces([A, at('wood', R, gy)]).length, 1, 'a plank against an island is one surface');
}
assert.deepEqual(sizeOf(partById('stone'), 1), { w: CELL, h: 4 * CELL }); assert.equal(turned(partById('cannon'), 3, 1), 0); assert.deepEqual(pointing(partById('cannon'), 3), [0, -1]); assert.deepEqual(sizeOf(partById('laser'), 1), { w: 36, h: 24 }); assert.equal(solidity(partById('beam'), 1), 'full'); assert.equal(solidity(partById('beam'), 0), 'oneway'); assert.equal(turned(partById('goblin'), 1, 1), 0);
// --- bots build by the same rules, and find a way to the middle in the first round or two
for (let k = 0; k < 60; k++) for (const n of [2, 4]) {
  const gy = 186, m = makeMap(n, false, rng), W = { ...placeMap(m, gy), placed: [] }, g = grid(m.w, gy);
  for (let who = 0; who < n; who++) { const kit = { ...STARTER_KIT, spikes: 1, goblin: 1, floater: 1, fan: 1, cannon: 1 }; for (let i = 0; i < 9; i++) { const b = nextBuild({ kit, slot: who, W, grid: g, dir: 1, rng }); if (!b) break; assert.equal(whyNot(g, partById(b.id), b.r, W, who), null); kit[b.id]--; W.placed.push({ ...b.r, id: b.id, rot: b.rot, owner: who }); } assert.ok(W.placed.filter((q) => q.owner === who).length >= 4, 'bot builds'); }
}

// --- draft
for (let i = 0; i < 3000; i++) {
  const p = makePool(rng); assert.equal(new Set(p).size, 6); assert.ok(p.some((id) => isEpic(partById(id)))); assert.ok(p.every((id) => partById(id).draft));
  const b = botBid(p, rng, ['easy', 'normal', 'hard', 'insane'][i % 4]); assert.ok(b.every((v) => v >= 0 && Number.isInteger(v)) && b.reduce((a, v) => a + v, 0) <= POINTS);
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
assert.deepEqual(scoreRound(3, { alive: [2], kos: [{ victim: 0, by: { slot: 2, build: true } }, { victim: 1, by: { slot: 0, build: false } }] }).map((q) => q.points), [0, 0, 1.5], 'a trap K.O. earlier on, then last one standing');
assert.deepEqual(scoreRound(2, { alive: [1], kos: [{ victim: 0, by: { slot: 1, build: true } }] }).map((q) => q.points), [0, 0.5], 'won by a trap: half a point');
assert.deepEqual(scoreRound(2, { alive: [1], kos: [{ victim: 0, by: { slot: 1, build: false } }] }).map((q) => q.points), [0, 1], 'won by hand: one point');
assert.deepEqual(scoreRound(2, { alive: [], kos: [{ victim: 0, by: null }, { victim: 1, by: null }] }).map((q) => q.points), [0, 0], 'everybody fell: a draw');
assert.equal(matchWinner([5, 5], 5), -1); assert.equal(matchWinner([5.5, 5], 5), 0); assert.equal(matchWinner([4.5, 2], 5), -1);
// --- cards
{
  const mk = () => ({ n: 3, scores: [2, 1, 0], kits: [{}, {}, {}], placed: [{ id: 'wood', owner: 1 }, { id: 'laser', owner: 1 }, { id: 'wood', owner: 2 }], tax: [], insured: [false, false, false], doubled: [false, false, false] });
  let s = mk(); assert.ok(CARDS.tax.why(s, 0), 'the leader may not tax'); assert.equal(CARDS.tax.why(s, 1), null); CARDS.tax.play(s, 1); assert.deepEqual(budgets(s), [17, 23, 17]); s.tax.push(2); assert.deepEqual(budgets(s), [14, 20, 20]);
  assert.deepEqual(cleanBid([23, 5], 2, 23), [23, 0]); assert.equal(resolveBids([[20], [23]], [0, 0], rng, [17, 23])[0].bid, 23);
  s = mk(); CARDS.thief.play(s, 0); assert.deepEqual(s.kits[0], { laser: 1 }, 'copies the laser, not the plank'); assert.equal(CARDS.thief.why(s, 1), 'NOTHING TO COPY YET');
  s = mk(); const q = s.placed[1]; assert.ok(!CARDS.repo.aims(s, 1).includes(q)); CARDS.repo.play(s, 0, q); assert.equal(s.placed.length, 2); assert.deepEqual(s.kits[1], { wood: 2 });
  s = mk(); assert.deepEqual(CARDS.paint.aims(s, 0), [s.placed[1]]); CARDS.paint.play(s, 0, s.placed[1]); assert.ok(CARDS.paint.why(s, 0)); assert.equal(CARDS.paint.why(s, 2), null);
  s = mk(); CARDS.insurance.play(s, 2); assert.deepEqual(payInsurance(s, 1, rng), []); assert.ok(!s.insured[2], 'only for one round'); CARDS.insurance.play(s, 2); assert.equal(payInsurance(s, 2, rng)[0].ids.length, 2); assert.ok(Object.keys(s.kits[2]).length >= 1);
  const won = (by) => scoreRound(2, { alive: [0], kos: [{ victim: 1, by }], doubled: [true, false] }).map((g) => g.points); assert.deepEqual(won({ slot: 0, build: false }), [2, 0]); assert.deepEqual(won({ slot: 0, build: true }), [2, 0]);
  assert.deepEqual(scoreRound(2, { alive: [1], kos: [{ victim: 0, by: null }], doubled: [true, false] }).map((g) => g.points), [-1, 1]);
  let ducks = 0; for (let i = 0; i < 4000; i++) { const id = openCrate(rng); assert.ok(partById(id) && id !== 'crate'); ducks += id === 'duck'; } assert.ok(ducks > 300 && ducks < 500, 'one in ten');
  s = mk(); s.kits[0] = { repo: 1 }; assert.equal(botCard(s, 0, 1, { rng }).target.id, 'laser');
}
{ const l = new Ledger(2), r = { alive: [0], kos: [{ victim: 1, by: null }], doubled: [true, false] }, p = (f) => scoreRound(2, { ...r, fought: f }).map((g) => g.points); assert.equal(l.fought, false); assert.deepEqual(p(false), [0, 0], 'nobody was touched: no points'); l.hit(1, 0, 3, false, 1); assert.ok(l.fought); assert.deepEqual(p(true), [2, 0]); }
console.log('SKYFORGE rules: all good.');
