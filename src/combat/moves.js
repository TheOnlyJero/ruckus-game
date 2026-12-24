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

// --- FIGHTING STYLES: a style swaps the moves a fighter picks (his body and stats stay). Each is a moveset like the ones above, picked in the lobby (TRAITS > STYLE).
// BOXER: punches only, fast, a little short and light; a counter-punch (after a blocked hit his next punch hits 50% harder, see Fighter.counterT).
// KICKER: kicks only, long legs (the reach is 25-30% longer) but slow, and a kick cannot hit someone standing right on top of him.
// GRAPPLER: short and heavy; the GRAB (stick down + hit) goes through guards, parries and bubbles and throws the foe over his head.
const sx = (base, name, { d = 1, r = 1, k = 1, x0, t, hb, ...rest } = {}) => ({
  ...base, name, dmg: Math.round(base.dmg * d * 10) / 10, t: t || base.t,
  hitbox: hb || { ...base.hitbox, x1: Math.round(base.hitbox.x1 * r), x0: x0 !== undefined ? x0 : base.hitbox.x0 },
  knock: { angle: base.knock.angle, mul: Math.round(base.knock.mul * k * 100) / 100 }, ...rest,
});
Object.assign(MOVES, {
  // boxer
  b_jab:   sx(MOVES.jab, 'b_jab', { d: 0.95, r: 0.95 }),
  b_cross: sx(MOVES.cross, 'b_cross', { d: 0.95, r: 0.92 }),
  b_hook:  sx(MOVES.hook, 'b_hook', { d: 0.95, r: 0.92 }),
  b_upper: sx(MOVES.uppercut, 'b_upper', { d: 0.95, r: 0.95 }),
  b_rise:  sx(MOVES.uppercut, 'b_rise', { d: 0.9, hb: { x0: 0, x1: 22, y0: -68, y1: -22 }, knock: { angle: 1.3, mul: 1.2 } }),
  b_body:  { name: 'b_body', ...ATTACK_POSES.b_body, t: [0.07, 0.07, 0.17], dmg: 6, hitbox: { x0: 3, x1: 24, y0: -30, y1: -8 }, knock: { angle: 0.9, mul: 0.95 }, lunge: 35 * U, fx: 'slash', reaction: 'fold' },
  b_rush:  { name: 'b_rush', ...ATTACK_POSES.b_rush, t: [0.12, 0.16, 0.26], dmg: 10, hitbox: { x0: 2, x1: 30, y0: -48, y1: -18 }, knock: { angle: 0.4, mul: 1.3 }, lunge: 170 * U, fx: 'big', reaction: 'snap' },
  b_air:   { name: 'b_air', ...ATTACK_POSES.b_air, t: [0.05, 0.16, 0.12], dmg: 6, hitbox: { x0: 4, x1: 26, y0: -40, y1: -12 }, knock: { angle: 0.3, mul: 1.0 }, lunge: 0, fx: 'slash', reaction: 'back' },
  b_drop:  { name: 'b_drop', ...ATTACK_POSES.b_drop, t: [0.07, 0.60, 0.15], dmg: 8, hitbox: { x0: -6, x1: 20, y0: -8, y1: 20 }, knock: { angle: -0.9, mul: 1.0 }, lunge: 0, fx: 'big', reaction: 'down', dive: true },
  // kicker
  k_flick: sx(MOVES.front, 'k_flick', { d: 0.9, r: 1.3, x0: 12 }),
  k_front: sx(MOVES.front, 'k_front', { r: 1.3, x0: 12 }),
  k_round: sx(MOVES.roundhouse, 'k_round', { r: 1.25, x0: 10 }),
  k_spin:  sx(MOVES.roundhouse, 'k_spin', { d: 1.3, r: 1.35, k: 1.25, x0: 10, t: [0.16, 0.09, 0.24], fx: 'big' }),
  k_axe:   { name: 'k_axe', ...ATTACK_POSES.k_axe, t: [0.16, 0.09, 0.24], dmg: 10, hitbox: { x0: 10, x1: 34, y0: -64, y1: -20 }, knock: { angle: -0.55, mul: 1.1 }, lunge: 15 * U, fx: 'big', reaction: 'down' },
  k_rise:  sx(MOVES.upkick, 'k_rise', { hb: { x0: -2, x1: 24, y0: -80, y1: -26 } }),
  k_sweep: sx(MOVES.sweep, 'k_sweep', { r: 1.3, x0: 8 }),
  k_fly:   sx(MOVES.airkick, 'k_fly', { r: 1.3, x0: 10 }),
  k_dive:  sx(MOVES.dive, 'k_dive', { d: 1.05 }),
  k_slide: { name: 'k_slide', ...ATTACK_POSES.k_slide, t: [0.10, 0.28, 0.30], dmg: 9, hitbox: { x0: 6, x1: 42, y0: -14, y1: 0 }, knock: { angle: 0.9, mul: 1.1 }, lunge: 200 * U, fx: 'slash', reaction: 'swept' },
  // drunken: sway = while he winds up, the first blow that would land misses him (Fighter.receive, 4 s between two of those)
  d_cup:   { name: 'd_cup', ...ATTACK_POSES.d_cup, t: [0.09, 0.07, 0.13], dmg: 4.5, hitbox: { x0: 2, x1: 27, y0: -44, y1: -20 }, knock: { angle: 0.35, mul: 0.9 }, lunge: 45 * U, fx: 'small', reaction: 'back', sway: true },
  d_swing: { name: 'd_swing', ...ATTACK_POSES.d_swing, t: [0.11, 0.08, 0.17], dmg: 7, hitbox: { x0: 0, x1: 32, y0: -48, y1: -18 }, knock: { angle: 0.3, mul: 1.1 }, lunge: 55 * U, fx: 'slash', reaction: 'snap', sway: true },
  d_lean:  { name: 'd_lean', ...ATTACK_POSES.d_lean, t: [0.14, 0.09, 0.20], dmg: 8, hitbox: { x0: 4, x1: 35, y0: -40, y1: -12 }, knock: { angle: 0.5, mul: 1.15 }, lunge: 0, fx: 'slash', reaction: 'fold', sway: true },
  d_toast: { name: 'd_toast', ...ATTACK_POSES.d_toast, t: [0.12, 0.10, 0.22], dmg: 8, hitbox: { x0: -4, x1: 22, y0: -72, y1: -24 }, knock: { angle: 1.35, mul: 1.15 }, lunge: 0, fx: 'big', reaction: 'up', sway: true },
  d_low:   { name: 'd_low', ...ATTACK_POSES.d_low, t: [0.10, 0.09, 0.26], dmg: 6, hitbox: { x0: 2, x1: 36, y0: -18, y1: -1 }, knock: { angle: 0.85, mul: 1.0 }, lunge: 30 * U, fx: 'slash', reaction: 'swept' },
  d_fall:  { name: 'd_fall', ...ATTACK_POSES.d_fall, t: [0.17, 0.11, 0.32], dmg: 11, hitbox: { x0: 2, x1: 42, y0: -50, y1: -8 }, knock: { angle: 0.6, mul: 1.4 }, lunge: 95 * U, fx: 'big', reaction: 'snap', sway: true },
  d_run:   { name: 'd_run', ...ATTACK_POSES.d_run, t: [0.11, 0.26, 0.30], dmg: 8, hitbox: { x0: -2, x1: 26, y0: -48, y1: -6 }, knock: { angle: 0.6, mul: 1.2 }, lunge: 165 * U, fx: 'big', reaction: 'back', sway: true },
  d_air:   { name: 'd_air', ...ATTACK_POSES.d_air, t: [0.07, 0.19, 0.14], dmg: 6, hitbox: { x0: 0, x1: 33, y0: -42, y1: -8 }, knock: { angle: 0.35, mul: 1.0 }, lunge: 0, fx: 'slash', reaction: 'fold' },
  d_drop:  { name: 'd_drop', ...ATTACK_POSES.d_drop, t: [0.07, 0.60, 0.18], dmg: 8.5, hitbox: { x0: -8, x1: 18, y0: -8, y1: 20 }, knock: { angle: -0.85, mul: 1.1 }, lunge: 0, fx: 'big', reaction: 'down', dive: true },
  // grappler
  g_shove: { name: 'g_shove', ...ATTACK_POSES.g_shove, t: [0.07, 0.07, 0.14], dmg: 5, hitbox: { x0: 2, x1: 20, y0: -44, y1: -18 }, knock: { angle: 0.2, mul: 1.1 }, lunge: 25 * U, fx: 'small', reaction: 'back' },
  g_knee:  { name: 'g_knee', ...ATTACK_POSES.g_knee, t: [0.08, 0.07, 0.16], dmg: 8, hitbox: { x0: 2, x1: 20, y0: -40, y1: -12 }, knock: { angle: 0.9, mul: 1.0 }, lunge: 20 * U, fx: 'slash', reaction: 'fold' },
  g_elbow: { name: 'g_elbow', ...ATTACK_POSES.g_elbow, t: [0.09, 0.07, 0.17], dmg: 8, hitbox: { x0: 2, x1: 21, y0: -46, y1: -22 }, knock: { angle: 0.3, mul: 1.15 }, lunge: 30 * U, fx: 'slash', reaction: 'snap' },
  g_upper: sx(MOVES.uppercut, 'g_upper', { d: 1.1, r: 0.85 }),
  g_slam:  sx(MOVES.overhead, 'g_slam', { d: 1.3, r: 0.85, k: 1.15, t: [0.18, 0.09, 0.26] }),
  g_air:   sx(MOVES.airkick, 'g_air', { r: 0.8 }),
  g_dive:  sx(MOVES.dive, 'g_dive', { d: 1.15, k: 1.15 }),
  g_tackle:{ name: 'g_tackle', ...ATTACK_POSES.g_tackle, t: [0.12, 0.28, 0.26], dmg: 10, hitbox: { x0: -2, x1: 22, y0: -52, y1: -6 }, knock: { angle: 0.5, mul: 1.3 }, lunge: 150 * U, fx: 'big', reaction: 'back' },
  g_grab:  { name: 'g_grab', ...ATTACK_POSES.g_grab, t: [0.14, 0.12, 0.34], dmg: 12, hitbox: { x0: 0, x1: 20, y0: -50, y1: -8 }, knock: { angle: 2.2, mul: 1.5 }, lunge: 20 * U, fx: 'big', reaction: 'up', grab: true },
});
export const STYLE_SETS = {
  boxer:    { sweep: MOVES.b_body, upkick: MOVES.b_rise, dive: MOVES.b_drop, airkick: MOVES.b_air, dash: MOVES.b_rush,
              chain: [['b_jab', 'b_cross'], ['b_jab', 'b_cross', 'b_hook'], ['b_cross', 'b_hook', 'b_upper']], finisher: 'b_upper', speed: 0.85 },
  kicker:   { sweep: MOVES.k_sweep, upkick: MOVES.k_rise, dive: MOVES.k_dive, airkick: MOVES.k_fly, dash: MOVES.k_slide,
              chain: [['k_flick', 'k_front'], ['k_flick', 'k_front', 'k_round', 'k_axe'], ['k_front', 'k_round', 'k_axe', 'k_spin']], finisher: 'k_spin', speed: 1.1 },
  grappler: { sweep: MOVES.g_grab, upkick: MOVES.g_upper, dive: MOVES.g_dive, airkick: MOVES.g_air, dash: MOVES.g_tackle,
              chain: [['g_shove', 'g_elbow'], ['g_shove', 'g_elbow', 'g_knee'], ['g_elbow', 'g_knee', 'g_upper']], finisher: 'g_slam', speed: 1.08 },
  drunken:  { sweep: MOVES.d_low, upkick: MOVES.d_toast, dive: MOVES.d_drop, airkick: MOVES.d_air, dash: MOVES.d_run,
              chain: [['d_cup', 'd_swing'], ['d_cup', 'd_swing', 'd_lean'], ['d_swing', 'd_lean', 'd_toast']], finisher: 'd_fall', speed: 1.2 },
};
// --- STYLE x CHARACTER: each style is tuned to the body doing it, so nothing looks odd. The moves above are drawn for the stick; the BRUTE gets his heavy poses (bpunch, tiger, charge, bodyslam),
// OCTO keeps his arms for punches and does every kick as a tentacle lash / whip / sweep (a `plan` in src/character/Tentacles.js, with the reach of a tentacle). Variants are made here, named name_b / name_o.
const BRUTE_POSE = { b_jab: 'bpunch', b_cross: 'bpunch', b_hook: 'bpunch', b_upper: 'tiger', b_rise: 'tiger', b_rush: 'charge', b_drop: 'bodyslam', k_slide: 'charge', k_dive: 'bodyslam', g_tackle: 'charge', g_dive: 'bodyslam', d_run: 'charge', d_drop: 'bodyslam' };
const BRUTE_EXTRA = { b_rush: { armor: true }, b_drop: { landSlam: true }, k_slide: { armor: true, fx: 'big', hitbox: { x0: -2, x1: 30, y0: -50, y1: -6 }, reaction: 'back', knock: { angle: 0.5, mul: 1.35 } }, k_dive: { landSlam: true }, g_tackle: { armor: true }, g_dive: { landSlam: true }, d_run: { armor: true }, d_drop: { landSlam: true } };
const OCTO_PLAN = { b_jab: 'o_jab', b_cross: 'o_cross', b_hook: 'o_cross', b_upper: 'o_jab', b_rise: 'o_jab', b_body: 'o_low', b_rush: 'o_cross', b_air: 'o_air', b_drop: 'o_dive',
  k_flick: 'o_lash', k_front: 'o_lash', k_round: 'o_whip', k_spin: 'o_whip', k_axe: 'o_whip', k_rise: 'o_up', k_sweep: 'o_low', k_fly: 'o_air', k_dive: 'o_dive', k_slide: 'o_low',
  g_shove: 'o_jab', g_elbow: 'o_cross', g_knee: 'o_jab', g_upper: 'o_jab', g_slam: 'o_cross', g_air: 'o_air', g_dive: 'o_dive', g_tackle: 'o_low', g_grab: 'reel',
  d_cup: 'o_jab', d_swing: 'o_cross', d_lean: 'o_lash', d_toast: 'o_up', d_low: 'o_low', d_fall: 'o_whip', d_run: 'o_low', d_air: 'o_air', d_drop: 'o_dive' };
const OCTO_REACH = { k_flick: 50, k_front: 54, k_round: 58, k_spin: 62, k_axe: 46, k_sweep: 54, k_fly: 44, k_slide: 54, g_grab: 44, d_lean: 50, d_low: 52, d_fall: 58, d_air: 44 };      // (a tentacle reaches much farther than a leg)
const MOVE_KEYS = ['sweep', 'upkick', 'dive', 'airkick', 'dash'];
export const CHAR_STYLE_SETS = {};
for (const [char, suffix, tf] of [
  ['brute', '_b', (m) => { const pn = BRUTE_POSE[m.name], P = pn && ATTACK_POSES[pn]; return { ...m, ...(P ? { wind: P.wind, hit: P.hit, keys: P.keys } : {}), ...(BRUTE_EXTRA[m.name] || {}) }; }],
  ['octo', '_o', (m) => ({ ...m, plan: OCTO_PLAN[m.name], hitbox: OCTO_REACH[m.name] ? { ...m.hitbox, x1: OCTO_REACH[m.name] } : m.hitbox })],
]) {
  CHAR_STYLE_SETS[char] = {};
  for (const [style, set] of Object.entries(STYLE_SETS)) {
    const names = new Set([...MOVE_KEYS.map((k) => set[k].name), ...set.chain.flat(), set.finisher]);
    for (const n of names) MOVES[n + suffix] = { ...tf(MOVES[n]), name: n + suffix };
    const v = { chain: set.chain.map((pool) => pool.map((n) => n + suffix)), finisher: set.finisher + suffix, speed: set.speed };
    for (const k of MOVE_KEYS) v[k] = MOVES[set[k].name + suffix];
    CHAR_STYLE_SETS[char][style] = v;
  }
}
// --- ANGEL: its wings are the weapon (the wing: flag tells Fighter.wingLook how to draw them). Wide, quick and a little lighter than the stick's kicks; the wing sweep launches more.
// SPECIALS it has by default: the GLIDE (run + hit: a fast wing-first dash that cannot be interrupted), the RISE (stick up: a leap with the wings thrown up), the SWOOP (in the air + down: a falcon dive) and the BURST (every 5th hit: both wings flare open, hits both sides and launches high).
Object.assign(MOVES, {
  a_slap:  { name: 'a_slap',  ...ATTACK_POSES.a_slap,  t: [0.09, 0.08, 0.16], dmg: 6,  hitbox: { x0: -2, x1: 34, y0: -52, y1: -6 },  knock: { angle: 0.4,  mul: 1.0 },  lunge: 40 * U, fx: 'slash', reaction: 'snap', wing: 'slap' },
  a_sweep: { name: 'a_sweep', ...ATTACK_POSES.a_sweep, t: [0.16, 0.10, 0.22], dmg: 10, hitbox: { x0: -8, x1: 44, y0: -62, y1: -4 },  knock: { angle: 0.5,  mul: 1.3 },  lunge: 55 * U, fx: 'big',   reaction: 'back', wing: 'sweep' },
  a_low:   { name: 'a_low',   ...ATTACK_POSES.a_low,   t: [0.12, 0.10, 0.20], dmg: 7,  hitbox: { x0: 0,  x1: 42, y0: -16, y1: 4 },   knock: { angle: -0.5, mul: 0.9 },  lunge: 30 * U, fx: 'slash', reaction: 'swept', wing: 'slap' },
  a_rise:  { name: 'a_rise',  ...ATTACK_POSES.a_rise,  t: [0.10, 0.20, 0.24], dmg: 9,  hitbox: { x0: -10, x1: 28, y0: -92, y1: -20 }, knock: { angle: 1.35, mul: 1.15 }, lunge: 0,       fx: 'big',   reaction: 'up',   wing: 'rise', hop: 215 * U },
  a_air:   { name: 'a_air',   ...ATTACK_POSES.a_air,   t: [0.06, 0.18, 0.12], dmg: 7,  hitbox: { x0: -6, x1: 40, y0: -50, y1: -2 },  knock: { angle: 0.3,  mul: 1.0 },  lunge: 0,       fx: 'slash', reaction: 'fold', wing: 'sweep' },
  a_dive:  { name: 'a_dive',  ...ATTACK_POSES.a_dive,  t: [0.07, 0.60, 0.15], dmg: 10, hitbox: { x0: -8, x1: 22, y0: -10, y1: 22 },  knock: { angle: -0.9, mul: 1.15 }, lunge: 0,       fx: 'big',   reaction: 'down', wing: 'dive', dive: true },
  a_glide: { name: 'a_glide', ...ATTACK_POSES.a_glide, t: [0.12, 0.30, 0.26], dmg: 11, hitbox: { x0: -4, x1: 34, y0: -52, y1: -6 },  knock: { angle: 0.45, mul: 1.35 }, lunge: 215 * U, fx: 'big',  reaction: 'back', wing: 'glide', armor: true },
  a_burst: { name: 'a_burst', ...ATTACK_POSES.a_burst, t: [0.20, 0.14, 0.30], dmg: 13, hitbox: { x0: -34, x1: 38, y0: -70, y1: 2 }, knock: { angle: 1.1,  mul: 1.5 },  lunge: 0,       fx: 'big',   reaction: 'up',   wing: 'burst', crit: true },
});
MOVESETS.angel = { sweep: MOVES.a_low, upkick: MOVES.a_rise, dive: MOVES.a_dive, airkick: MOVES.a_air, dash: MOVES.a_glide,
  chain: [['a_slap', 'jab', 'cross'], ['a_slap', 'a_sweep', 'cross', 'hook'], ['a_sweep', 'a_slap', 'uppercut']], finisher: 'a_burst' };
// --- INK: gooey, a bit longer reach, light hits. `puddle` = he is a puddle while it lasts: low as the floor, so anything higher goes over him (Fighter.setPuddle); he comes up under your feet at the end.
Object.assign(MOVES, {
  i_slap:   sx(MOVES.cross, 'i_slap', { d: 0.9, hb: { x0: 3, x1: 34, y0: -42, y1: -20 }, lunge: 35 * U }),
  i_lash:   sx(MOVES.front, 'i_lash', { d: 0.9, hb: { x0: 6, x1: 40, y0: -36, y1: -12 } }),
  i_whip:   sx(MOVES.roundhouse, 'i_whip', { d: 0.9, hb: { x0: 4, x1: 43, y0: -54, y1: -22 } }),
  i_spout:  sx(MOVES.upkick, 'i_spout', { d: 0.95, hb: { x0: -10, x1: 24, y0: -84, y1: -20 }, hop: 190 * U }),
  i_splat:  sx(MOVES.uppercut, 'i_splat', { d: 1.05, hb: { x0: 0, x1: 34, y0: -58, y1: -10 }, knock: { angle: 0.95, mul: 1.35 } }),
  i_air:    sx(MOVES.airkick, 'i_air', { d: 0.95, hb: { x0: 0, x1: 36, y0: -44, y1: -6 } }),
  i_drop:   sx(MOVES.dive, 'i_drop', { d: 0.95 }),
  i_puddle: { name: 'i_puddle', ...ATTACK_POSES.i_melt, t: [0.10, 0.36, 0.30], dmg: 7, hitbox: { x0: -14, x1: 20, y0: -13, y1: 0 }, knock: { angle: 1.15, mul: 0.95 }, lunge: 205 * U, fx: 'slash', reaction: 'swept', puddle: true },
});
MOVESETS.ink = { sweep: MOVES.i_puddle, upkick: MOVES.i_spout, dive: MOVES.i_drop, airkick: MOVES.i_air, dash: MOVES.i_puddle,
  chain: [['jab', 'i_slap', 'i_lash'], ['jab', 'i_slap', 'i_lash', 'hook'], ['i_slap', 'i_lash', 'i_whip']], finisher: 'i_splat' };
// (with a fighting style he keeps the puddle: stick down, or running for the grappler, whose grab is on stick down)
CHAR_STYLE_SETS.ink = Object.fromEntries(Object.entries(STYLE_SETS).map(([k, set]) => [k, k === 'grappler' ? { ...set, dash: MOVES.i_puddle } : { ...set, sweep: MOVES.i_puddle }]));

/** the moveset a fighter really uses: his character's, or his fighting style's tuned to his body (traits.style) */
export const movesetFor = (character, style) => (STYLE_SETS[style] ? (CHAR_STYLE_SETS[character.moveset] && CHAR_STYLE_SETS[character.moveset][style]) || STYLE_SETS[style] : MOVESETS[character.moveset] || MOVESETS.stick);

/** any move by name (the punches and kicks, and the items' specials): the online guest sees moves by name */
export const moveByName = (n) => MOVES[n] || BOMB_MOVES[n] || null;
