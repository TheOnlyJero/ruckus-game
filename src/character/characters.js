import { YAW, pose, lerpPose, smooth, crouchPose } from './Poses.js';
import { EXTRA_CHARACTERS } from '../content/index.js';

/**
 * Characters are DATA on the one shared skeleton: a skin (colours), stats (multipliers on the shared movement / combat numbers)
 * and a victory dance (a pose recipe over time). Nothing here needs new art: a new character is a new entry, not new animation files.
 * Later: `moves` (a moveset that picks from, or adds to, src/combat/moves.js), `proportions` (limb lengths) and a signature move.
 */
// the far (back) limbs are the same colour a bit darker, so they sit closer to the body: 40% of the way from the light tint to the main colour
const deepen = (sk) => ({ ...sk, far: sk.far.map((v, i) => Math.round(v + (sk.near[i] - v) * 0.4)) });
export const SKINS = [
  { id: 'shadow', name: 'SHADOW', near: [12, 12, 12], far: [78, 78, 78] },
  { id: 'teal', name: 'TEAL', near: [30, 120, 128], far: [96, 178, 182] },
  { id: 'red', name: 'RED', near: [190, 36, 44], far: [232, 110, 112] },
  { id: 'gold', name: 'GOLD', near: [214, 160, 20], far: [240, 206, 96] },
  { id: 'violet', name: 'VIOLET', near: [112, 60, 190], far: [170, 136, 226] },
  { id: 'lime', name: 'LIME', near: [70, 160, 40], far: [140, 206, 100] },
  { id: 'pink', name: 'PINK', near: [226, 70, 150], far: [244, 150, 196] },
  { id: 'orange', name: 'ORANGE', near: [226, 110, 30], far: [246, 170, 100] },
].map(deepen);

// --- victory dance of the stickman: a looping cycle of key poses, eased from one to the next ---
const K = (o) => pose(o);
const WIDE = [[0.62, 0.12], [-0.62, 0.12]];       // wide, planted stance
const DANCE = [
  { t: 0.00, p: K({ lean: 0.32, headLean: 0.1, leg: [[1.0, 1.8], [0.55, 1.6]], arm: [[-0.7, 0.3], [-0.4, 0.3]] }) },                                 // load up
  { t: 0.24, p: K({ headYaw: YAW.qb, lean: -0.12, headLean: -0.2, lift: 18, leg: [[0.55, 0.6], [-0.55, 0.7]], arm: [[2.6, 0.0], [-2.6, 0.0]] }) },                // jump, arms up in a V
  { t: 0.52, p: K({ headYaw: YAW.front, lean: 0.24, headLean: 0.1, leg: [[0.95, 1.7], [-0.15, 1.5]], arm: [[0.4, 2.6], [-0.2, 2.5]] }) },                             // land, fists pulled in: YES
  { t: 0.90, p: K({ lean: -0.1, headLean: -0.1, lift: 5, leg: WIDE, arm: [[3.1, 0.0], [-0.9, -1.8]] }) },                                                  // near fist to the sky, other hand on the hip
  { t: 1.40, p: K({ lean: -0.1, headLean: -0.1, lift: 5, leg: WIDE, arm: [[0.9, 1.8], [-3.1, 0.0]] }) },                                        // other fist
  { t: 1.85, p: K({ headYaw: YAW.front, lean: -0.16, headLean: -0.16, lift: 3, leg: WIDE, arm: [[1.57, 1.57], [-1.57, -1.57]] }) },                                            // both arms flexed
];
const CYCLE = 2.2;

function danceAt(t) {
  const ph = ((t % CYCLE) + CYCLE) % CYCLE;
  let i = DANCE.length - 1;
  for (let k = 0; k < DANCE.length; k++) if (ph >= DANCE[k].t) i = k;
  const a = DANCE[i], b = DANCE[(i + 1) % DANCE.length], end = i + 1 < DANCE.length ? b.t : CYCLE;
  return lerpPose(a.p, b.p, smooth(0, 1, (ph - a.t) / (end - a.t)));
}

/** pose at `t` seconds after the winner appears: drops in, lands, then dances. Also gives the height above the ground (px at design scale). */
function stickVictory(t) {
  const DROP = 0.5;
  if (t < DROP) {
    const fall = smooth(0, 1, t / DROP);
    return { pose: K({ lean: 0.1, leg: [[0.3, 0.6], [-0.3, 0.9]], arm: [[2.2, 0.2], [2.0, 0.3]] }), rise: (1 - fall * fall) * 120 };
  }
  if (t < DROP + 0.25) return { pose: lerpPose(crouchPose, DANCE[0].p, smooth(0, 1, (t - DROP) / 0.25)), rise: 0 };
  return { pose: danceAt(t - DROP - 0.25), rise: 0 };
}

// --- the brute's victory: drops in, lands heavy, then flexes: double biceps facing us, a pump, a side pose ---
const FLEX = [[-1.57, -1.57], [1.57, 1.57]], BWIDE = [[0.5, 0.1], [-0.5, 0.1]];
const FLEXES = [
  { t: 0.0, p: K({ headYaw: YAW.front, lean: 0, headLean: 0, lift: 0, leg: BWIDE, arm: FLEX }) },
  { t: 0.5, p: K({ headYaw: YAW.front, lean: 0.06, headLean: 0.1, lift: 0, leg: [[0.55, 0.2], [-0.55, 0.2]], arm: [[-1.35, -1.9], [1.35, 1.9]] }) },       // squeeze in
  { t: 1.0, p: K({ headYaw: YAW.front, lean: -0.05, headLean: -0.1, lift: 3, leg: BWIDE, arm: [[-1.75, -1.2], [1.75, 1.2]] }) },                           // flare out
];
const FLEX_CYCLE = 1.4;
function bruteVictory(t) {
  const DROP = 0.55;
  if (t < DROP) { const f = smooth(0, 1, t / DROP); return { pose: K({ lean: 0.08, leg: [[0.3, 0.6], [-0.3, 0.9]], arm: [[2.4, 0.2], [2.2, 0.3]] }), rise: (1 - f * f) * 120 }; }
  if (t < DROP + 0.3) return { pose: lerpPose(crouchPose, FLEXES[0].p, smooth(0, 1, (t - DROP) / 0.3)), rise: 0 };
  const ph = (((t - DROP - 0.3) % FLEX_CYCLE) + FLEX_CYCLE) % FLEX_CYCLE;
  let i = FLEXES.length - 1; for (let k = 0; k < FLEXES.length; k++) if (ph >= FLEXES[k].t) i = k;
  const a = FLEXES[i], b = FLEXES[(i + 1) % FLEXES.length], end = i + 1 < FLEXES.length ? b.t : FLEX_CYCLE;
  return { pose: lerpPose(a.p, b.p, smooth(0, 1, (ph - a.t) / (end - a.t))), rise: 0 };
}

const BUILT_IN = {
  stick: {
    id: 'stick', name: 'STICK',
    skins: SKINS,
    stats: { speed: 1, jump: 1, weight: 1, power: 1 },     // weight: higher = flies less far. power: multiplies damage dealt.
    victory: stickVictory,
    moveset: 'stick',
  },
  // the V-FLEX brute: a bigger body (bigger hitbox, bigger reach), slower swings, hits harder, hard to launch. Slower on his feet and a lower jump.
  brute: {
    id: 'brute', name: 'BRUTE',
    skins: SKINS,
    stats: { speed: 0.86, jump: 0.9, weight: 1.25, power: 1.3 },
    victory: bruteVictory,
    size: 1.12,          // body, reach and drawing scale
    attack: 1.35,        // every swing takes this much longer (windup and recovery)
    moveset: 'brute',    // its own moves: MOVESETS.brute in src/combat/moves.js
    shape: { d: { torsoW: 6, neckW: 3.6, headR: 4.4, legW: [6, 5.4], armW: [6.0, 5.2] }, v: [27, 8], delt: 4.6, fist: 3.6, back: 6, leg: 2.6 },
  },
  // OCTO: the default head and torso, two arms, and six tentacles instead of legs. They step over the floor, curl in the air and lash in attacks (src/character/Tentacles.js). Long reach, a little light.
  octo: {
    id: 'octo', name: 'OCTO',
    skins: SKINS,
    stats: { speed: 1.04, jump: 1, weight: 0.86, power: 0.92 },
    victory: stickVictory,
    moveset: 'octo',
    shape: { octo: true, d: { armW: [3.4, 3.0] } },
  },
};


/**
 * Fills in everything a character file leaves out, so a new character only has to say what is different (see src/content/_templates/character.template.js):
 * stats {speed, jump, weight, power} = 1, size = 1, attack = 1 (swing time multiplier), shape = null (the plain stickman), skins = SKINS, victory = the stick's dance,
 * moveset = 'stick' (a key of MOVESETS in src/combat/moves.js: which moves the stick directions pick).
 */
export const defineCharacter = (d) => ({ size: 1, attack: 1, shape: null, skins: SKINS, victory: stickVictory, moveset: 'stick', ...d, stats: { speed: 1, jump: 1, weight: 1, power: 1, ...(d.stats || {}) } });
export const CHARACTERS = Object.fromEntries([...Object.values(BUILT_IN), ...EXTRA_CHARACTERS].map((c) => [c.id, defineCharacter(c)]));
export const CHARACTER_LIST = Object.values(CHARACTERS);
export const DEFAULT_CHARACTER = 'stick';

/** your colour is remembered between visits (slot 1 = player 1, slot 2 = the second player in local 2-player; slot 2 starts as another colour) */
const SKIN_KEY = (slot) => (slot === 2 ? 'ruckus_skin2' : 'ruckus_skin');
export function savedSkin(slot = 1) {
  try { const i = SKINS.findIndex((s) => s.id === localStorage.getItem(SKIN_KEY(slot))); return i >= 0 ? i : (slot === 2 ? 1 : 0); } catch (e) { return slot === 2 ? 1 : 0; }
}
export function saveSkin(i, slot = 1) { try { localStorage.setItem(SKIN_KEY(slot), SKINS[i].id); } catch (e) { /* private mode: fine */ } }

/** the chosen character is remembered too (slot 2 = the second local player) */
const CHAR_KEY = (slot) => (slot === 2 ? 'ruckus_char2' : 'ruckus_char');
export function savedCharacter(slot = 1) {
  try { const id = localStorage.getItem(CHAR_KEY(slot)); return CHARACTERS[id] ? id : DEFAULT_CHARACTER; } catch (e) { return DEFAULT_CHARACTER; }
}
export function saveCharacter(id, slot = 1) { try { localStorage.setItem(CHAR_KEY(slot), id); } catch (e) { /* private mode: fine */ } }
