/** SKYFORGE: what a match remembers from round to round (every round is a fresh start of GameScene). Lives on game.sf; the lobby and a rematch throw it away. */
import { makeMap } from './rules.js';
import { testMap, fullKit } from './testroom.js';
import { Fighter } from '../entities/Fighter.js';
import { SKINS, CHARACTER_LIST, savedSkin, savedCharacter } from '../character/characters.js';
import { HATS, savedHat, hatById } from '../cosmetics/hats.js';
import { ITEMS, savedItem, itemById } from '../items/items.js';
import { savedTraits } from '../traits/traits.js';

export const DIFFS = ['easy', 'normal', 'hard', 'insane'];
const pick = (l) => l[Math.floor(Math.random() * l.length)];

export function matchState(game, view) {
  const g = game.settings, test = g.bot === 'skytest', two = g.bot === 'sky2', n = test ? 2 : Math.max(2, Math.min(4, Number(g.skyN) || 2)), diff = DIFFS.includes(g.skyDiff) ? g.skyDiff : 'normal', o = game.sf;
  if (o && !o.over && !!o.test === test && o.n === n && o.two === two && o.diff === diff && o.h === view.h) return o;      // (the map does not depend on how wide the screen is)
  const free = SKINS.map((_, i) => i), take = (i) => { const k = free.includes(i) ? i : pick(free); free.splice(free.indexOf(k), 1); return k; };
  const looks = Array.from({ length: n }, (_, i) => (i === 0 || (two && i === 1)
    ? { human: true, skin: take(savedSkin(i + 1)), character: savedCharacter(i + 1), hat: (savedHat(i + 1) || {}).id || null, item: (savedItem(i + 1) || {}).id || null, traits: savedTraits(i + 1) }
    : { human: false, skin: take(pick(free)), character: pick(CHARACTER_LIST).id, hat: Math.random() < 0.7 ? pick(HATS).id : null, item: pick(ITEMS).id, traits: null }));
  const st = (game.sf = { n, two, diff, h: view.h, map: makeMap(n, two), round: 1, scores: Array(n).fill(0), kos: Array(n).fill(0), kits: looks.map(() => ({})) /* nothing is free: you build with what you won */, placed: [], pool: null, drafted: false, pairs: 0, looks, over: false,
    tax: [], insured: Array(n).fill(false), doubled: Array(n).fill(false), news: [] });
  if (test) { testMap(st.map); st.kits[0] = fullKit(); st.test = true; st.drafted = true; st.fight = false; }
  return st;
}
export function makeFighters(scene, st, isles, standY, gy) {
  return st.looks.map((l, i) => { const o = isles[i], x = Math.round(o.x + o.w / 2), f = new Fighter(scene, x, standY + o.y - gy, { name: l.human || st.n > 2 ? 'P' + (i + 1) : 'BOT', colors: SKINS[l.skin], facing: x <= scene.arena.w / 2 ? 1 : -1, character: l.character, hat: l.hat && hatById(l.hat), item: l.item && itemById(l.item), traits: l.traits }); f.stocks = 1; return f; });
}
