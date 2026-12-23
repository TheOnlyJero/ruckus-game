/**
 * SKYFORGE's TEST ROOM (?skyforge=test, or the lobby): every part free and unlimited, built anywhere, tried on a dummy. No draft, no points, no void, nobody stays out.
 * game.sf.test is what switches it on; the few places that care ask for it.
 */
import { Layer, DARK } from './Layer.js';
import { PARTS } from './parts.js';

export const CATS = ['PLANKS', 'MOVE', 'TRAPS', 'TURRETS', 'ALLIES', 'TRICKS'];
const FOLDER = { platforms: 'PLANKS', gadgets: 'MOVE', portals: 'MOVE', traps: 'TRAPS', turrets: 'TURRETS' };
export const category = (p) => (p.kind === 'summon' ? 'ALLIES' : FOLDER[String(p.art).split('/')[0]] || 'TRICKS');
export const ENDLESS = 99;
/** everything that can be built (not the draft cards, and not the second half of a pair: that comes with the first) */
export const fullKit = () => Object.fromEntries(PARTS.filter((p) => p.kind !== 'card' && p.kind !== 'crate' && !p.pairOf && p.draft).map((p) => [p.id, ENDLESS]));

/** the room itself: the two islands close together and level */
export function testMap(map) {
  const [a, b] = map.isles; a.x = Math.min(a.x, b.x); b.x = a.x + a.w + 288; return map;      // (you are always the left one, whatever seats were drawn)
}

/** the buttons on top of the fight */
export class TestBar extends Layer {
  constructor(sf) { super(sf); this.isTest = true; this.draw(); }
  draw() {
    this.wipe(); const sf = this.sf, st = sf.state, list = [['BUILD', 56, () => sf.retest(false)], ['AGAIN', 56, () => sf.retest(true)], [st.fight ? 'BOT FIGHTS' : 'BOT STANDS', 108, () => { st.fight = !st.fight; sf.s.sfx.play('color'); this.draw(); }]];
    let x = Math.round((this.W - list.reduce((a, b) => a + b[1] + 6, -6)) / 2); for (const [label, w, fn] of list) { this.button(x, 4, w, 18, label, fn); x += w + 6; }
  }
  key(c) { if (c === 'KeyB') this.sf.retest(false); else if (c === 'KeyR') this.sf.retest(true); }
}
