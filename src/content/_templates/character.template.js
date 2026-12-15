// A NEW CHARACTER. Copy this file to src/content/characters/<id>.js, tune it, then add it to src/content/index.js.
// Everything you leave out gets a default (see defineCharacter in src/character/characters.js), so only write what is different.
// It shows up in the lobby FIGHTER picker, in 2 player, online and as a bot. No new art files are needed: the body is drawn by the shared stickman rig.
// import { pose, YAW } from '../../character/Poses.js';   // only if you write your own victory dance
export default {
  id: 'example',                 // lower case, never changed later
  name: 'EXAMPLE',               // the lobby shows this
  // multipliers on the normal numbers (1 = same as the stick)
  stats: {
    speed: 1,                    // walk / run speed
    jump: 1,                     // jump height
    weight: 1,                   // higher = launched less far
    power: 1,                    // higher = every punch / kick does more damage
  },
  size: 1,                       // body + reach + drawing size (the brute is 1.12): bigger = bigger hitbox
  attack: 1,                     // every swing takes this much longer (the brute is 1.35); below 1 = faster
  moveset: 'stick',              // which moves: 'stick' (jab / kicks) or 'brute' (smashes), or your own entry of MOVESETS in src/combat/moves.js
  // shape: { d: { torsoW: 6, headR: 4.4, legW: [6, 5.4], armW: [6, 5.2] }, v: [27, 8], delt: 4.6, fist: 3.6, back: 6, leg: 2.6 },   // the look: see the brute in src/character/characters.js. null = the plain stickman
  // victory: (t) => ({ pose: pose({ ... }), rise: 0 }),   // your own win dance (t = seconds); the default is the stick's
  // skins: [...],               // the colours; the default is the shared 8
};
