/** SKYFORGE: the draft (which parts, who wins them). Pure, tested by tools/skyforge/check_rules.mjs. Bids: bids[player][card] */
import { PARTS, RARITY, isEpic, partById } from './parts.js';

export const POINTS = 20, POOL = 6;

/** one random part, the rarer the less often */
export function roll(list, rng) {
  let r = rng() * list.reduce((a, p) => a + RARITY[p.rarity].weight, 0);
  for (const p of list) { r -= RARITY[p.rarity].weight; if (r <= 0) return p; }
  return list[list.length - 1];
}
/** 6 different parts: two kinds of plank (nothing is free, so there must be something to bridge with) and at least one Epic or Legendary */
const PLANKS = ['wood', 'beam', 'stone'];
export function makePool(rng = Math.random) {
  const left = PARTS.filter((p) => p.draft), out = [], take = (l) => { const p = roll(l, rng); out.push(p.id); left.splice(left.indexOf(p), 1); };
  for (let i = 0; i < 2; i++) take(left.filter((p) => PLANKS.includes(p.id))); take(left.filter(isEpic)); while (out.length < POOL) take(left);
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
/** a bid list made legal: whole numbers, never more than `points` in all */
export function cleanBid(b, n = POOL, points = POINTS) { let left = points; return Array.from({ length: n }, (_, i) => { const v = Math.max(0, Math.min(left, Math.floor(Number(b && b[i]) || 0))); left -= v; return v; }); }

/**
 * Who wins what: [{ winner, bid, tie }], winner -1 = nobody bid. A tie goes to the player with fewer match points, then the one who has won less in this draft, then a coin toss.
 */
export function resolveBids(bids, scores, rng = Math.random, budget = null) {
  const B = bids.map((b, i) => cleanBid(b, bids[0].length, budget ? budget[i] : POINTS)), won = B.map(() => 0);
  return B[0].map((_, c) => {
    const top = Math.max(...B.map((b) => b[c])); if (!top) return { winner: -1, bid: 0, tie: false };
    let l = B.map((_, i) => i).filter((i) => B[i][c] === top); const tie = l.length > 1;
    for (const by of [(i) => scores[i], (i) => won[i]]) { const m = Math.min(...l.map(by)); l = l.filter((i) => by(i) === m); }
    const winner = l[Math.floor(rng() * l.length)]; won[winner]++;
    return { winner, bid: top, tie };
  });
}

/** how good a part really is, for the bots that know what they are doing */
const WORTH = { guardian: 14, vortex: 12, laser: 11, cannon: 11, floater: 9, bombs: 7, goblin: 8, spider: 7, dart: 7, fan: 6, beam: 10, wood: 9, portal: 3, airplane: 5, bumper: 4, spring: 3, spikes: 3, barricade: 3, stone: 2, termites: 9, decoy: 6, fog: 2, crate: 5, bell: 4, bubble: 7, tax: 6, thief: 8, repo: 8, paint: 2, insurance: 3, double: 9, hornet: 4, zombie: 6, slime: 6, eye: 8, bomber: 6, ghost: 10, bigspider: 10, conveyor: 4, ice: 3, cloud: 2, vine: 2, trapdoor: 6, seesaw: 4, glass: 6, domino: 4, drawbridge: 6, elevator: 5, bubbles: 6, seed: 9, banana: 4, glove: 7, bear: 6, glue: 3, axe: 8, fakebox: 6, tesla: 8, mushroom: 6, piano: 10, mirror: 4, whoopee: 2, lava: 9, alarm: 4, slimegun: 8, bubblegun: 7, freeze: 9, harpoon: 9, chickengun: 6, catapult: 6, echo: 7, confetti: 2, magnet: 5, sun: 12, gatling: 8, umbrella: 3, grapple: 4, skates: 3, zip: 5, net: 7, glider: 5, swap: 8, flag: 11 };
/** a bot's bid. The better the bot, the better it knows what a part is worth, and the harder it goes for one or two of them instead of spreading its points */
export function botBid(pool, rng = Math.random, diff = 'normal', points = POINTS) {
  const smart = { easy: 0, normal: 0.35, hard: 0.75, insane: 1 }[diff] ?? 0.35, value = (id) => RARITY[partById(id).rarity].value * (1 - smart) + (WORTH[id] || 5) * smart;
  const like = pool.map((id, i) => ({ i, v: value(id) * (1 - 0.6 * (1 - smart * 0.7) + rng() * 1.2 * (1 - smart * 0.7)) })).sort((a, b) => b.v - a.v).slice(0, smart > 0.7 ? 2 : 2 + Math.floor(rng() * 2)), pow = 1 + smart;
  const sum = like.reduce((a, q) => a + q.v ** pow, 0), out = pool.map(() => 0);
  for (const q of like) out[q.i] = Math.max(1, Math.floor((points * q.v ** pow) / sum));
  if (smart > 0.7) { const left = points - out.reduce((a, v) => a + v, 0); if (left > 0) out[like[0].i] += left; }
  return cleanBid(out, pool.length, points);
}
