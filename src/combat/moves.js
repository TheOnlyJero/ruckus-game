import { UNITS } from '../config.js';
import { ATTACK_POSES } from '../character/Poses.js';

// One entry per punch. t = [windup, strike, recover] seconds. hitbox is relative to the fighter (x forward, y from the feet, up = negative).
// knock = launch angle (radians above flat) and a strength multiplier. lunge = small step forward when the punch lands.
const U = UNITS;
export const MOVES = {
  jab:      { name: 'jab',      ...ATTACK_POSES.jab,      t: [0.05, 0.06, 0.10], dmg: 4, hitbox: { x0: 3, x1: 24, y0: -41, y1: -22 }, knock: { angle: 0.25, mul: 0.8 }, lunge: 30 * U },
  cross:    { name: 'cross',    ...ATTACK_POSES.cross,    t: [0.08, 0.07, 0.15], dmg: 7, hitbox: { x0: 3, x1: 27, y0: -41, y1: -22 }, knock: { angle: 0.35, mul: 1.0 }, lunge: 55 * U },
  hook:     { name: 'hook',     ...ATTACK_POSES.hook,     t: [0.10, 0.07, 0.17], dmg: 9, hitbox: { x0: 2, x1: 25, y0: -46, y1: -24 }, knock: { angle: 0.2,  mul: 1.15 }, lunge: 45 * U },
  uppercut: { name: 'uppercut', ...ATTACK_POSES.uppercut, t: [0.12, 0.08, 0.22], dmg: 11, hitbox: { x0: 2, x1: 20, y0: -56, y1: -22 }, knock: { angle: 1.15, mul: 1.3 }, lunge: 25 * U },
};
