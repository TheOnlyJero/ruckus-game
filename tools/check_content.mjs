// Checks everything in src/content (and the built-in hats / items / characters) and prints a list. Run:  node tools/check_content.mjs
// It stops with an error message in plain words when something is wrong, so a mistake is found here and not as a blank screen in the browser.
const R = new URL('../src/', import.meta.url).pathname;
let bad = 0;
const fail = (m) => { console.log('  ERROR: ' + m); bad++; };
const { HATS } = await import(R + 'cosmetics/hats.js');
const { ITEMS } = await import(R + 'items/items.js');
const { CHARACTERS } = await import(R + 'character/characters.js');
const { MOVESETS, MOVES } = await import(R + 'combat/moves.js');
const { ITEM_MOVES, BOMB_MOVES } = await import(R + 'items/bombMoves.js');
const { EXTRA_HATS, EXTRA_ITEMS, EXTRA_CHARACTERS } = await import(R + 'content/index.js');

const ids = (list, what) => { const seen = new Set(); for (const x of list) { if (!/^[a-z0-9_]+$/.test(x.id)) fail(`${what} id "${x.id}": use lower case letters, digits and _ only`); if (seen.has(x.id)) fail(`two ${what}s have the id "${x.id}"`); seen.add(x.id); } };
const sprite = (v, what) => {
  if (!v) return fail(`${what}: missing`);
  if (!(v.w > 0 && v.h > 0)) fail(`${what}: no rows`);
  for (const row of v.rows) for (const ch of row) if (ch !== '.' && !v.pal[ch]) fail(`${what}: the letter "${ch}" is used in the rows but is not in pal`);
  if (!(Number.isFinite(v.ax) && Number.isFinite(v.ay) && Math.abs(v.ax - v.w / 2) <= v.w + 12 && Math.abs(v.ay - v.h / 2) <= v.h + 12)) fail(`${what}: the anchor (ax ${v.ax}, ay ${v.ay}) is far away from the ${v.w}x${v.h} picture (a hat's anchor may be a little below its picture: that is the head)`);
  if (!v.rows.some((r) => /[^.]/.test(r))) fail(`${what}: the picture is empty`);
};

console.log(`HATS (${HATS.length}, ${EXTRA_HATS.length} from src/content)`); ids(HATS, 'hat');
for (const h of HATS) { if (!['COMMON', 'RARE', 'EPIC', 'LEGENDARY'].includes(h.rarity)) fail(`hat ${h.id}: rarity "${h.rarity}" is not COMMON / RARE / EPIC / LEGENDARY`); for (const [n, v] of Object.entries(h.views)) sprite(v, `hat ${h.id} (${n})`); console.log(`  ${h.id.padEnd(14)} ${h.name}  [${h.rarity}]  ${h.views.side.w}x${h.views.side.h}`); }
console.log(`ITEMS (${ITEMS.length}, ${EXTRA_ITEMS.length} from src/content)`); ids(ITEMS, 'item');
for (const it of ITEMS) {
  it.frames.forEach((f, i) => sprite(f, `item ${it.id} (frame ${i})`));
  const set = it.moves || ITEM_MOVES[it.behave];
  if (!set) fail(`item ${it.id}: behave "${it.behave}" is not one of ${Object.keys(ITEM_MOVES).join(' / ')}`);
  else for (const k of ['throw', 'up', 'down']) if (!BOMB_MOVES[set[k]]) fail(`item ${it.id}: moves.${k} "${set[k]}" is not a move in src/items/bombMoves.js`);
  if (!Array.isArray(it.hold) || it.hold.length !== 2) fail(`item ${it.id}: hold must be [dx, dy]`);
  console.log(`  ${it.id.padEnd(14)} ${it.name}  behaves like: ${it.behave}  ${it.frames.length} frame(s)`);
}
console.log(`CHARACTERS (${Object.keys(CHARACTERS).length}, ${EXTRA_CHARACTERS.length} from src/content)`); ids(Object.values(CHARACTERS), 'character');
for (const c of Object.values(CHARACTERS)) {
  if (!MOVESETS[c.moveset]) fail(`character ${c.id}: moveset "${c.moveset}" is not one of ${Object.keys(MOVESETS).join(' / ')}`);
  for (const [k, v] of Object.entries(c.stats)) if (!(v > 0 && v < 5)) fail(`character ${c.id}: stats.${k} = ${v} (use a number above 0, 1 = normal)`);
  if (!(c.size >= 0.6 && c.size <= 1.5)) fail(`character ${c.id}: size ${c.size} (keep it between 0.6 and 1.5: the picture frame is 64 px)`);
  if (typeof c.victory !== 'function') fail(`character ${c.id}: victory must be a function (t) => ({ pose, rise })`); else { const v = c.victory(1.2); if (!v || !v.pose) fail(`character ${c.id}: victory(t) must return { pose, rise }`); }
  console.log(`  ${c.id.padEnd(14)} ${c.name}  size ${c.size}  attack x${c.attack}  speed ${c.stats.speed} jump ${c.stats.jump} weight ${c.stats.weight} power ${c.stats.power}  moves: ${c.moveset}`);
}
for (const [k, s] of Object.entries(MOVESETS)) { for (const n of [...s.chain.flat(), s.finisher]) if (!MOVES[n]) fail(`moveset ${k}: "${n}" is not a move in src/combat/moves.js`); }
console.log(bad ? `\n${bad} problem(s) found.` : '\nAll good.'); process.exit(bad ? 1 : 0);
