/** SKYFORGE: who hurt whom, who gets the K.O., and the points of a round. Pure, tested by tools/skyforge/check_rules.mjs */
const RECENT = 4;      // seconds: a fall this soon after a hit or a shove belongs to whoever did it

export class Ledger {
  constructor(n) { this.damageByAttacker = Array.from({ length: n }, () => Array.from({ length: n }, () => ({ own: 0, build: 0 }))); this.last = Array(n).fill(null); }
  /** attacker hurt victim. build = with something he built or summoned, not with his own hands or item */
  hit(victim, attacker, dmg, build, t) {
    if (victim === attacker || attacker == null || attacker < 0) return;
    this.damageByAttacker[victim][attacker][build ? 'build' : 'own'] += dmg; this.last[victim] = { slot: attacker, build: !!build, t };
  }
  /** a shove without damage (fan, spring, vortex): it only counts for a fall right after it */
  touch(victim, attacker, t) { if (victim === attacker || attacker == null || attacker < 0) return; const l = this.last[victim]; if (!l || t - l.t > 0.6 || l.shove) this.last[victim] = { slot: attacker, build: true, t, shove: true }; }
  /** has anybody hurt or shoved anybody at all? */
  get fought() { return this.last.some(Boolean); }
  /** who gets the K.O. of this victim: the last one to touch him, or, when that is too long ago, the one who did the most damage. null = nobody */
  credit(victim, t) {
    const l = this.last[victim]; if (l && t - l.t <= RECENT) return { slot: l.slot, build: l.build };
    let best = null, top = 0; this.damageByAttacker[victim].forEach((d, slot) => { const s = d.own + d.build; if (s > top) { top = s; best = { slot, build: d.build > d.own }; } });
    return best;
  }
}

/**
 * The scoring rules. A K.O. by something you built or summoned is worth HALF, also when it wins the round: if the last rival fell to your trap, you get the half for that, not the half and the whole point.
 * A new bonus = a new entry: r = { alive: [slots], kos: [{ victim, by: { slot, build } | null }] } (kos in the order they happened) -> add(slot, points, label)
 */
export const SCORING = [
  (r, add) => { const last = r.kos[r.kos.length - 1], me = r.alive[0]; if (r.alive.length === 1 && !(last && last.by && last.by.build && last.by.slot === me)) add(me, 1, 'LAST ONE STANDING'); },
  (r, add) => { (r.doubled || []).forEach((on, slot) => { if (!on) return; if (r.alive.length === 1 && r.alive[0] === slot) { const last = r.kos[r.kos.length - 1]; add(slot, last && last.by && last.by.build && last.by.slot === slot ? 1.5 : 1, 'DOUBLE!'); } else add(slot, -1, 'NOTHING'); }); },      // (winning is worth 2 in all, however he won)
  (r, add) => { for (const k of r.kos) if (k.by && k.by.build) add(k.by.slot, 0.5, 'TRAP K.O.'); },
];
/** [{ points, why: [labels] }] per player. r.doubled[slot] = he played DOUBLE OR NOTHING */
export function scoreRound(n, r) {
  const out = Array.from({ length: n }, () => ({ points: 0, why: [] }));
  if (r.fought === false) return out;      // everybody just jumped, nobody was touched: no last one standing, nothing won and nothing lost
  for (const rule of SCORING) rule(r, (slot, pts, label) => { out[slot].points += pts; out[slot].why.push(label); });
  return out;
}
/** the winner's slot once somebody has `target` points and nobody else as many, or -1 */
export function matchWinner(scores, target) { const top = Math.max(...scores); return top >= target && scores.filter((s) => s === top).length === 1 ? scores.indexOf(top) : -1; }
