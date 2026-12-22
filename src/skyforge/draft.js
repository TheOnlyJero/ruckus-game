/** SKYFORGE: the draft (which parts, who wins them). Pure, tested by tools/skyforge/check_rules.mjs. Bids: bids[player][card] */
import { PARTS, RARITY, isEpic, partById } from './parts.js';

export const POINTS = 20, POOL = 6;

/** one random part, the rarer the less often */
function roll(list, rng) {
  let r = rng() * list.reduce((a, p) => a + RARITY[p.rarity].weight, 0);
  for (const p of list) { r -= RARITY[p.rarity].weight; if (r <= 0) return p; }
  return list[list.length - 1];
}
/** 6 different parts, at least one Epic or Legendary */
export function makePool(rng = Math.random) {
  const left = PARTS.filter((p) => p.draft), out = [], take = (l) => { const p = roll(l, rng); out.push(p.id); left.splice(left.indexOf(p), 1); };
  take(left.filter(isEpic)); while (out.length < POOL) take(left);
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
/** a bid list made legal: whole numbers, never more than POINTS in all */
export function cleanBid(b, n = POOL) { let left = POINTS; return Array.from({ length: n }, (_, i) => { const v = Math.max(0, Math.min(left, Math.floor(Number(b && b[i]) || 0))); left -= v; return v; }); }

/**
 * Who wins what: [{ winner, bid, tie }], winner -1 = nobody bid. A tie goes to the player with fewer match points, then the one who has won less in this draft, then a coin toss.
 */
export function resolveBids(bids, scores, rng = Math.random) {
  const B = bids.map((b) => cleanBid(b, bids[0].length)), won = B.map(() => 0);
  return B[0].map((_, c) => {
    const top = Math.max(...B.map((b) => b[c])); if (!top) return { winner: -1, bid: 0, tie: false };
    let l = B.map((_, i) => i).filter((i) => B[i][c] === top); const tie = l.length > 1;
    for (const by of [(i) => scores[i], (i) => won[i]]) { const m = Math.min(...l.map(by)); l = l.filter((i) => by(i) === m); }
    const winner = l[Math.floor(rng() * l.length)]; won[winner]++;
    return { winner, bid: top, tie };
  });
}

/** a bot's bid: it likes rare parts, puts its points on 2 or 3 cards, and is a little unpredictable */
export function botBid(pool, rng = Math.random) {
  const like = pool.map((id, i) => ({ i, v: RARITY[partById(id).rarity].value * (0.4 + rng() * 1.2) })).sort((a, b) => b.v - a.v).slice(0, 2 + Math.floor(rng() * 2));
  const sum = like.reduce((a, q) => a + q.v, 0), out = pool.map(() => 0);
  for (const q of like) out[q.i] = Math.max(1, Math.floor((POINTS * q.v) / sum));
  return cleanBid(out, pool.length);
}
