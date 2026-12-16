import { UNITS } from '../config.js';
import { ATTACK_POSES } from '../character/Poses.js';
import { BOMB_MOVES } from '../items/bombMoves.js';

// One entry per punch. t = [windup, strike, recover] seconds. hitbox is relative to the fighter (x forward, y from the feet, up = negative).
// knock = launch angle (radians above flat) and a strength multiplier. lunge = small step forward when the punch lands.
const U = UNITS;
export const MOVES = {
  jab:      { name: 'jab',      ...ATTACK_POSES.jab,      t: [0.05, 0.06, 0.10], dmg: 4, hitbox: { x0: 3, x1: 24, y0: -41, y1: -22 }, knock: { angle: 0.25, mul: 0.8 }, lunge: 30 * U, fx: 'small', reaction: 'back' },
  cross:    { name: 'cross',    ...ATTACK_POSES.cross,    t: [0.08, 0.07, 0.15], dmg: 7, hitbox: { x0: 3, x1: 27, y0: -41, y1: -22 }, knock: { angle: 0.35, mul: 1.0 }, lunge: 55 * U, fx: 'slash', reaction: 'back' },
  hook:     { name: 'hook',     ...ATTACK_POSES.hook,     t: [0.10, 0.07, 0.17], dmg: 9, hitbox: { x0: 2, x1: 25, y0: -46, y1: -24 }, knock: { angle: 0.2,  mul: 1.15 }, lunge: 45 * U, fx: 'slash', reaction: 'snap' },
  uppercut: { name: 'uppercut', ...ATTACK_POSES.uppercut, t: [0.12, 0.08, 0.22], dmg: 11, hitbox: { x0: 2, x1: 20, y0: -56, y1: -22 }, knock: { angle: 1.15, mul: 1.3 }, lunge: 25 * U, fx: 'big', reaction: 'up' },
  // kicks. front + roundhouse join the random pool; the other four are picked by the stick direction (see Player.js)
  front:      { name: 'front',      ...ATTACK_POSES.front,      t: [0.09, 0.07, 0.16], dmg: 8,  hitbox: { x0: 6,  x1: 34, y0: -36, y1: -14 }, knock: { angle: 0.3,  mul: 1.1 },  lunge: 20 * U, fx: 'slash', reaction: 'fold' },
  roundhouse: { name: 'roundhouse', ...ATTACK_POSES.roundhouse, t: [0.13, 0.08, 0.20], dmg: 11, hitbox: { x0: 4,  x1: 36, y0: -54, y1: -26 }, knock: { angle: 0.55, mul: 1.25 }, lunge: 30 * U, fx: 'slash', reaction: 'snap' },
  upkick:     { name: 'upkick',     ...ATTACK_POSES.upkick,     t: [0.09, 0.09, 0.20], dmg: 9,  hitbox: { x0: -4, x1: 22, y0: -70, y1: -28 }, knock: { angle: 1.35, mul: 1.2 },  lunge: 0,      fx: 'big',   reaction: 'up' },
  sweep:      { name: 'sweep',      ...ATTACK_POSES.sweep,      t: [0.09, 0.08, 0.22], dmg: 7,  hitbox: { x0: 4,  x1: 36, y0: -16, y1: -1 },  knock: { angle: 0.8,  mul: 0.95 }, lunge: 40 * U, fx: 'slash', reaction: 'swept' },
  airkick:    { name: 'airkick',    ...ATTACK_POSES.airkick,    t: [0.06, 0.20, 0.12], dmg: 7,  hitbox: { x0: 4,  x1: 32, y0: -42, y1: -10 }, knock: { angle: 0.3,  mul: 1.0 },  lunge: 0,      fx: 'slash', reaction: 'fold' },
  dive:       { name: 'dive',       ...ATTACK_POSES.dive,       t: [0.07, 0.60, 0.15], dmg: 9,  hitbox: { x0: -6, x1: 18, y0: -8,  y1: 20 },  knock: { angle: -0.9, mul: 1.1 },  lunge: 0,      fx: 'big',   reaction: 'down', dive: true },
};
// --- the BRUTE's moves (see characters.js). Slow (the brute's `attack` multiplier makes every swing longer still), big hitboxes, heavy knockback ---
// slam: also hits behind him and pops grounded fighters up, dust + shake when the strike starts. hop: he leaves the ground with it. armor: he is not flinched during the strike. landSlam: a shockwave when he lands
Object.assign(MOVES, {
  bpunch:   { name: 'bpunch',   ...ATTACK_POSES.bpunch,   t: [0.12, 0.08, 0.20], dmg: 11, hitbox: { x0: 3, x1: 30, y0: -44, y1: -20 }, knock: { angle: 0.3,  mul: 1.3 },  lunge: 50 * U,  fx: 'slash', reaction: 'back' },
  overhead: { name: 'overhead', ...ATTACK_POSES.overhead, t: [0.16, 0.08, 0.24], dmg: 12, hitbox: { x0: 3, x1: 32, y0: -66, y1: -6 }, knock: { angle: -0.5, mul: 1.15 }, lunge: 25 * U,  fx: 'big',   reaction: 'down' },
  haymaker: { name: 'haymaker', ...ATTACK_POSES.haymaker, t: [0.20, 0.13, 0.30], dmg: 18, hitbox: { x0: 2, x1: 44, y0: -52, y1: -14 }, knock: { angle: 0.45, mul: 1.9 },  lunge: 60 * U,  fx: 'big',   reaction: 'snap', shake: 1 },
  tiger:    { name: 'tiger',    ...ATTACK_POSES.tiger,    t: [0.10, 0.16, 0.26], dmg: 14, hitbox: { x0: -2, x1: 24, y0: -84, y1: -18 }, knock: { angle: 1.4,  mul: 1.6 },  lunge: 20 * U,  fx: 'big',   reaction: 'up',   hop: 250 * U },
  slam:     { name: 'slam',     ...ATTACK_POSES.slam,     t: [0.18, 0.10, 0.30], dmg: 12, hitbox: { x0: -42, x1: 42, y0: -24, y1: 2 },  knock: { angle: 1.15, mul: 1.35 }, lunge: 0,         fx: 'big',   reaction: 'up',   slam: true },
  charge:   { name: 'charge',   ...ATTACK_POSES.charge,   t: [0.14, 0.34, 0.26], dmg: 12, hitbox: { x0: -2, x1: 24, y0: -54, y1: -6 },  knock: { angle: 0.5,  mul: 1.45 }, lunge: 190 * U, fx: 'big',   reaction: 'back', armor: true },
  bodyslam: { name: 'bodyslam', ...ATTACK_POSES.bodyslam, t: [0.08, 0.60, 0.20], dmg: 14, hitbox: { x0: -12, x1: 22, y0: -12, y1: 26 }, knock: { angle: -0.8, mul: 1.3 },  lunge: 0,         fx: 'big',   reaction: 'down', dive: true, landSlam: true },
});
// --- OCTO's moves: the stick's poses, but every kick is a tentacle lash (the two front tentacles follow the pose's "legs"), so the reach is much longer and the hits a little lighter.
// reel: a tentacle wraps round a foe far away and pulls him in (the knock angle points back at OCTO), the combo starts from there.
Object.assign(MOVES, {
  o_jab:   { ...MOVES.jab,   name: 'o_jab',   hitbox: { x0: 3, x1: 28, y0: -41, y1: -22 } },
  o_cross: { ...MOVES.cross, name: 'o_cross', hitbox: { x0: 3, x1: 32, y0: -41, y1: -22 } },
  o_lash:  { ...MOVES.front, name: 'o_lash',  dmg: 7,  t: [0.09, 0.08, 0.17], hitbox: { x0: 6, x1: 52, y0: -34, y1: -10 }, lunge: 10 * U },
  o_whip:  { ...MOVES.roundhouse, name: 'o_whip', dmg: 10, t: [0.13, 0.09, 0.22], hitbox: { x0: 4, x1: 62, y0: -52, y1: -20 }, knock: { angle: 0.5, mul: 1.2 }, lunge: 12 * U },
  o_up:    { ...MOVES.upkick, name: 'o_up',    dmg: 9,  hitbox: { x0: -14, x1: 28, y0: -84, y1: -26 } },
  o_low:   { ...MOVES.sweep,  name: 'o_low',   dmg: 6,  hitbox: { x0: 4, x1: 56, y0: -14, y1: 0 }, lunge: 10 * U },
  o_air:   { ...MOVES.airkick, name: 'o_air',  dmg: 6,  hitbox: { x0: 4, x1: 46, y0: -44, y1: -8 } },
  o_dive:  { ...MOVES.dive,   name: 'o_dive',  dmg: 8 },
  reel:    { ...MOVES.front,  name: 'reel',    dmg: 2,  t: [0.14, 0.10, 0.30], hitbox: { x0: 8, x1: 82, y0: -34, y1: -6 }, knock: { angle: 2.7, mul: 0.8 }, lunge: 0, fx: 'small', reaction: 'fold' },
});
/** which move the stick direction / the situation picks, per character: the stick has kicks, the brute smashes */
export const MOVESETS = {
  // sweep = stick down on the ground, upkick = stick up, dive = in the air + down, airkick = in the air, dash = running + hit (or null).
  // chain = the random combo: names of moves for the first hits, the middle ones and from the 4th hit on; finisher = every 5th hit
  stick: { sweep: MOVES.sweep, upkick: MOVES.upkick, dive: MOVES.dive, airkick: MOVES.airkick, dash: null,
           chain: [['jab', 'cross', 'front'], ['jab', 'cross', 'front', 'hook', 'roundhouse'], ['cross', 'hook', 'roundhouse', 'uppercut']], finisher: 'uppercut' },
  brute: { sweep: MOVES.slam, upkick: MOVES.tiger, dive: MOVES.bodyslam, airkick: MOVES.airkick, dash: MOVES.charge,
           chain: [['bpunch', 'overhead'], ['bpunch', 'overhead', 'haymaker'], ['bpunch', 'overhead', 'haymaker']], finisher: 'haymaker' },
  octo:  { sweep: MOVES.o_low, upkick: MOVES.o_up, dive: MOVES.o_dive, airkick: MOVES.o_air, dash: MOVES.reel,
           chain: [['o_jab', 'o_cross', 'o_lash'], ['o_jab', 'o_cross', 'o_lash', 'hook'], ['o_cross', 'o_lash', 'o_whip']], finisher: 'o_whip' },
};
/** any move by name (the punches and kicks, and the items' specials): the online guest sees moves by name */
export const moveByName = (n) => MOVES[n] || BOMB_MOVES[n] || null;
