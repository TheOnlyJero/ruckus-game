/**
 * SKYFORGE cards: parts that are never built. They lie in the tray and are PLAYED while building; what they do is here. Pure (they only change the match state), tested by tools/skyforge/check_rules.mjs.
 *   why(st, slot)            a short text when it cannot be played right now (it stays in the tray), or null
 *   aims(st, slot)           for a card that needs a target: the built parts it may be played on
 *   play(st, slot, target)   does it. Returns { say } (everybody reads it) and, when a built part goes away, { gone: record }
 * A new card = an entry in parts.js (kind 'card') + one here + its icon.
 */
import { PARTS, partById } from './parts.js';
import { roll, POINTS } from './draft.js';

export const TAX = 3;      // points moved by the Tax Collector, from each rival
const PLAIN = ['wood', 'beam', 'stone'];
export const HURTS = ['spikes', 'bumper', 'dart', 'cannon', 'laser', 'vortex', 'bombs', 'glove', 'axe', 'tesla', 'piano', 'lava', 'sun', 'gatling', 'banana', 'bear', 'glue', 'mushroom', 'whoopee', 'fakebox'];
const give = (st, slot, id, n = 1) => { st.kits[slot][id] = (st.kits[slot][id] || 0) + n; };
/** the last thing a rival has built that is worth copying (planks are not) */
const lastOf = (st, slot) => st.placed.slice().reverse().find((q) => q.owner !== slot && !PLAIN.includes(q.id) && partById(q.id).draft) || null;

export const CARDS = {
  tax: {
    why: (st, slot) => { const top = Math.max(...st.scores); return top > 0 && st.scores[slot] === top ? 'NOT WHILE YOU ARE IN THE LEAD' : st.tax.includes(slot) ? 'ALREADY PLAYED' : null; },
    play: (st, slot) => { st.tax.push(slot); return { say: 'TAXES EVERYBODY' }; },
  },
  thief: {
    why: (st, slot) => (lastOf(st, slot) ? null : 'NOTHING TO COPY YET'),
    play: (st, slot) => { const p = partById(lastOf(st, slot).id); give(st, slot, p.id); return { say: 'COPIED ' + p.name, id: p.id }; },
  },
  repo: {
    aims: (st, slot) => st.placed.filter((q) => q.owner !== slot),
    why: (st, slot) => (CARDS.repo.aims(st, slot).length ? null : 'NO RIVAL HAS BUILT ANYTHING'),
    play: (st, slot, q) => { st.placed.splice(st.placed.indexOf(q), 1); return { say: 'TOOK A ' + partById(q.id).name, gone: q }; },
  },
  paint: {
    aims: (st, slot) => st.placed.filter((q) => q.owner !== slot && HURTS.includes(q.id) && !(q.painted || []).includes(slot)),
    why: (st, slot) => (CARDS.paint.aims(st, slot).length ? null : 'NO RIVAL TRAP TO PAINT'),
    play: (st, slot, q) => { (q.painted || (q.painted = [])).push(slot); return { say: 'PAINTED A ' + partById(q.id).name, on: q }; },
  },
  insurance: {
    why: (st, slot) => (st.insured[slot] ? 'YOU ARE INSURED ALREADY' : null),
    play: (st, slot) => { st.insured[slot] = true; return { say: 'IS INSURED' }; },
  },
  double: {
    why: (st, slot) => (st.doubled[slot] ? 'ALREADY PLAYED' : null),
    play: (st, slot) => { st.doubled[slot] = true; return { say: 'DOUBLE OR NOTHING!' }; },
  },
};

/** the points everybody has for the next draft, after the tax. Playing it uses it up */
export function budgets(st) {
  const b = Array(st.n).fill(POINTS); for (const who of st.tax) for (let i = 0; i < st.n; i++) b[i] += i === who ? TAX : -TAX; return b.map((v) => Math.max(5, v));
}
/** a round is over: who fell first (or -1). The insured one gets 2 parts. Returns [{ slot, ids }] */
export function payInsurance(st, first, rng = Math.random) {
  const out = []; if (first >= 0 && st.insured[first]) { const ids = [0, 1].map(() => roll(PARTS.filter((p) => p.draft && p.kind !== 'card'), rng).id); ids.forEach((id) => give(st, first, id, partById(id).count)); out.push({ slot: first, ids }); }
  st.insured.fill(false); return out;
}

/** what comes out of a Mystery Crate: any part at all, one time in ten a joke */
export const openCrate = (rng = Math.random) => (rng() < 0.1 ? 'duck' : roll(PARTS.filter((p) => p.draft && p.id !== 'crate'), rng).id);

const rank = (q) => (['wood', 'beam', 'stone', 'spring', 'spikes'].includes(q.id) ? 0 : 5 + HURTS.indexOf(q.id));
/** the best target first */
export const byWorth = (l) => l.slice().sort((a, b) => rank(b) - rank(a));
/** which card a bot plays now: { id, target } or null. smart 0..1; bold = it dares DOUBLE OR NOTHING this round; sees(q) = it knows about that part (fog) */
export function botCard(st, slot, smart, { rng = Math.random, bold = true, sees = () => true } = {}) {
  for (const id of Object.keys(CARDS)) {
    if (!(st.kits[slot][id] > 0) || CARDS[id].why(st, slot)) continue;
    if (id === 'double' && !bold) continue;
    if (!CARDS[id].aims) return { id, target: null };
    const aims = byWorth(CARDS[id].aims(st, slot).filter(sees)); if (aims.length) return { id, target: aims[smart > 0.3 ? 0 : Math.floor(rng() * aims.length)] };
  }
  return null;
}
