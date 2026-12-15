import { COMBAT } from '../config.js';
import { MOVES } from './moves.js';

/**
 * The punch chain of one fighter. Which punch comes out is random, but what it can be depends on how many hits in a row
 * have landed (without being blocked): early on jabs, crosses and front kicks, then hooks and roundhouses, then uppercuts. The more hits, the faster and
 * stronger the next punch. Every 5th hit is an uppercut finisher. A block or a long pause resets the chain.
 */
export class Combo {
  constructor() { this.count = 0; this.timer = 0; this.last = null; }
  update(dt) { if (this.count > 0) { this.timer -= dt; if (this.timer <= 0) this.count = 0; } }
  /** pick the next punch */
  next() {
    const c = this.count;
    let key;
    if (c > 0 && (c + 1) % COMBAT.finisherEvery === 0) key = 'uppercut';
    else {
      const pool = c < 2 ? ['jab', 'cross', 'front'] : c < 4 ? ['jab', 'cross', 'front', 'hook', 'roundhouse'] : ['cross', 'hook', 'roundhouse', 'uppercut'];
      const opts = pool.filter((k) => k !== this.last);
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
