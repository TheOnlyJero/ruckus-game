import { COMBAT } from '../config.js';
import { MOVES, MOVESETS } from './moves.js';

/**
 * The punch chain of one fighter. Which punch comes out is random, but what it can be depends on how many hits in a row
 * have landed (without being blocked): early on jabs, crosses and front kicks, then hooks and roundhouses, then uppercuts. The more hits, the faster and
 * stronger the next punch. Every 5th hit is an uppercut finisher. A block or a long pause resets the chain.
 */
export class Combo {
  constructor(moveset = 'stick') { this.character = moveset; this.count = 0; this.timer = 0; this.last = null; }
  update(dt) { if (this.count > 0) { this.timer -= dt; if (this.timer <= 0) this.count = 0; } }
  /** pick the next punch (the pools are in MOVESETS, src/combat/moves.js) */
  next() {
    const c = this.count, set = typeof this.character === 'object' ? this.character : MOVESETS[this.character] || MOVESETS.stick;      // (a key, or a whole moveset: a fighting style)
    let key;
    if (c > 0 && (c + 1) % COMBAT.finisherEvery === 0) key = set.finisher;
    else {
      const pool = set.chain[c < 2 ? 0 : c < 4 ? 1 : 2], opts = pool.filter((k) => k !== this.last);
      key = opts[Math.floor(Math.random() * opts.length)];
    }
    this.last = key;
    return MOVES[key];
  }
  get speed() { return Math.max(COMBAT.comboSpeedMin, 1 - COMBAT.comboSpeedUp * this.count); }
  get damageMul() { return 1 + COMBAT.comboDamageUp * this.count; }
  landed() { this.count++; this.timer = COMBAT.comboWindow; }
  blocked() { this.count = 0; }
}
