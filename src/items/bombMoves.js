import { pose, YAW } from '../character/Poses.js';

// The bomb's special moves: how he looks (poses) and when things happen. Same shape as the moves in src/combat/moves.js:
// wind -> (keys...) -> hit, with t = [windup, strike, recover] seconds. Angles are from straight down, + = forward; arm 0 / leg 0 = the near ones.
//   throw: the near hand throws. A pitch in six beats (reference: the baseball pitching sequence): lift -> arms apart, foot down -> cocked back -> release -> follow-through
//   blast: from the crouch (bomb under the feet) to the blast jump: knees tucked high, one arm thrown back and up, the other forward and low
//   drop:  a quick crouch that puts the bomb down at his feet (a mine)
// special = what the move does (src/scenes/GameScene.js useSpecial), spawnAt = seconds into the move when it happens, cooldown = seconds until the bomb is back on his back.
const S = { headYaw: YAW.side };
export const BOMB_POSES = {
  throw: {
    wind: pose({ ...S, lean: -0.12, headLean: -0.05, dx: -0.5, leg: [[1.45, 1.95], [-0.1, 0.2]], arm: [[0.3, 2.0], [0.5, 1.9]] }),                    // the knee comes up, the bomb is held at the chest
    keys: [
      pose({ ...S, lean: 0.0, headLean: 0.02, dx: 0.5, leg: [[0.95, 0.25], [-0.55, 0.15]], arm: [[-1.7, 0.3], [1.55, 0.1]] }),                       // foot down, arms apart
      pose({ ...S, lean: -0.3, headLean: -0.1, dx: 0.8, leg: [[0.95, 0.2], [-0.6, 0.15]], arm: [[-1.5, -1.6], [1.2, 0.9]] }),                        // cocked: the throwing arm back with the forearm up
      pose({ ...S, lean: 0.45, headLean: 0.15, dx: 2.5, leg: [[0.7, 0.3], [-0.9, 0.3]], arm: [[2.7, 0.1], [0.6, 1.9]] }),                            // release: the arm snaps over the top
    ],
    hit: pose({ ...S, lean: 0.85, headLean: 0.35, dx: 4, leg: [[0.55, 0.5], [-1.5, 0.6]], arm: [[0.8, 0.2], [-0.6, 0.6]] }),                          // follow-through: the back leg swings up
    t: [0.14, 0.34, 0.24],
  },
  blast: {
    wind: pose({ ...S, lean: 0.45, headLean: 0.15, leg: [[0.9, 1.7], [0.6, 1.5]], arm: [[0.3, 0.2], [0.4, 0.2]] }),                                   // crouched over the bomb under his feet
    hit: pose({ ...S, lean: 0.3, headLean: 0.25, headPitch: 0.4, lift: 6, leg: [[1.75, 1.9], [0.95, 2.1]], arm: [[-2.5, 0.35], [1.0, -0.4]] }),         // flung up, legs tucked high
    t: [0.1, 0.4, 0.16],
  },
  drop: {
    wind: pose({ ...S, lean: 0.4, headLean: 0.12, leg: [[0.8, 1.6], [0.5, 1.4]], arm: [[0.3, 0.2], [0.4, 0.2]] }),
    hit: pose({ ...S, lean: 0.55, headLean: 0.2, leg: [[0.9, 1.8], [0.6, 1.6]], arm: [[0.7, 0.1], [0.2, 0.3]] }),                                    // down low, the bomb set on the floor
    t: [0.08, 0.1, 0.14],
  },
};

/** which move an item does for each stick direction (Fighter.startSpecial) */
export const ITEM_MOVES = { bomb: { throw: 'bombthrow', up: 'bombblast', down: 'bombdrop' }, molotov: { throw: 'molothrow', up: 'molojump', down: 'molosmash' }, boomerang: { throw: 'boomthrow', up: 'boomup', down: 'boomdown' }, yoyo: { throw: 'yothrow', up: 'youp', down: 'yodown' }, watergun: { throw: 'wgspray', up: 'wgboost', down: 'wgsplash' } };
// The boomerang is a plain straight throw (no baseball pitch): the arm goes back, then sweeps through straight and flat; no big leg lift. Up: the arm sweeps up overhead with a small hop.
// Down: a low sidearm throw from a crouch, along the floor.
export const BOOM_POSES = {
  throw: {
    wind: pose({ ...S, lean: -0.12, headLean: -0.04, dx: -0.4, leg: [[0.55, 0.35], [-0.45, 0.25]], arm: [[-1.25, 0.35], [0.55, 0.3]] }),            // the throwing arm back and a little bent, the other forward for balance
    hit: pose({ ...S, lean: 0.22, headLean: 0.08, dx: 1.6, leg: [[0.6, 0.3], [-0.5, 0.3]], arm: [[1.58, 0.04], [-0.7, 0.3]] }),                        // the arm straight out, level with the shoulder
    t: [0.12, 0.2, 0.2],
  },
  up: {
    wind: pose({ ...S, lean: 0.1, headLean: 0.05, leg: [[0.5, 0.6], [0.25, 0.55]], arm: [[-0.5, 0.35], [0.4, 0.3]] }),
    hit: pose({ ...S, lean: -0.08, headLean: -0.12, headPitch: -0.2, lift: 3, leg: [[0.6, 0.85], [0.15, 0.75]], arm: [[2.95, 0.04], [0.5, 0.35]] }),   // the arm straight up overhead, a small hop
    t: [0.1, 0.22, 0.2],
  },
  down: {
    wind: pose({ ...S, lean: 0.4, headLean: 0.12, leg: [[0.8, 1.55], [0.5, 1.35]], arm: [[-1.0, 0.25], [0.4, 0.3]] }),
    hit: pose({ ...S, lean: 0.55, headLean: 0.2, leg: [[0.9, 1.7], [0.55, 1.5]], arm: [[1.25, 0.04], [-0.4, 0.3]] }),                                 // low and level: a sidearm throw along the floor
    t: [0.08, 0.14, 0.16],
  },
};

// The water gun: the spray holds a two-handed aim straight ahead for as long as the stream runs (the stream ends the move itself, see src/items/WaterStream.js; the 3 s is only a safety net).
// The boost and the splash reuse the blast jump (knees tucked, nozzle under the feet) and the drop (a crouch with the nozzle at the floor).
export const WATER_POSES = {
  spray: {
    wind: pose({ ...S, lean: -0.1, headLean: -0.04, dx: -0.6, leg: [[0.6, 0.4], [-0.5, 0.3]], arm: [[1.2, 0.5], [1.0, 0.6]] }),
    hit: pose({ ...S, lean: -0.05, headLean: 0.0, dx: 0.2, leg: [[0.65, 0.35], [-0.55, 0.3]], arm: [[1.55, 0.04], [1.45, 0.1]] }),            // both arms level, the gun out in front
    t: [0.08, 3.0, 0.1],
  },
};

export const BOMB_MOVES = {
  bombthrow: { name: 'bombthrow', ...BOMB_POSES.throw, special: 'throw', spawnAt: BOMB_POSES.throw.t[0] + BOMB_POSES.throw.t[1] * 0.7 * 0.75, cooldown: 2.4 },     // (the release is the 4th of 5 poses of the strike, which runs for 70% of the strike time)
  bombblast: { name: 'bombblast', ...BOMB_POSES.blast, special: 'blast', spawnAt: BOMB_POSES.blast.t[0] + 0.02, cooldown: 4.0 },
  // the molotov uses the same three poses: throw the bottle, a fire jump (it is smashed at his feet and the flames push him up), smash it down at his feet
  molothrow: { name: 'molothrow', ...BOMB_POSES.throw, special: 'mthrow', spawnAt: BOMB_POSES.throw.t[0] + BOMB_POSES.throw.t[1] * 0.7 * 0.75, cooldown: 3.0 },
  molojump: { name: 'molojump', ...BOMB_POSES.blast, special: 'mjump', spawnAt: BOMB_POSES.blast.t[0] + 0.02, cooldown: 4.5 },
  molosmash: { name: 'molosmash', ...BOMB_POSES.drop, special: 'msmash', spawnAt: BOMB_POSES.drop.t[0] + 0.04, cooldown: 3.5 },
  // the boomerang: thrown straight, thrown up (and a small hop with it), or skimmed along the floor
  boomthrow: { name: 'boomthrow', ...BOOM_POSES.throw, special: 'bthrow', spawnAt: BOOM_POSES.throw.t[0] + BOOM_POSES.throw.t[1] * 0.7 * 0.6, cooldown: 99 },
  boomup: { name: 'boomup', ...BOOM_POSES.up, special: 'bup', spawnAt: BOOM_POSES.up.t[0] + BOOM_POSES.up.t[1] * 0.7 * 0.6, cooldown: 99 },
  boomdown: { name: 'boomdown', ...BOOM_POSES.down, special: 'bdown', spawnAt: BOOM_POSES.down.t[0] + BOOM_POSES.down.t[1] * 0.7 * 0.6, cooldown: 99 },      // (cooldown 99 = until it is caught: Boomerang.end sets the real wait)
  // the yo-yo: the same three poses as the boomerang. cooldown 99 = until it is back (YoYo.end sets the real wait)
  yothrow: { name: 'yothrow', ...BOOM_POSES.throw, special: 'ythrow', spawnAt: BOOM_POSES.throw.t[0] + BOOM_POSES.throw.t[1] * 0.7 * 0.6, cooldown: 99 },
  youp: { name: 'youp', ...BOOM_POSES.up, special: 'yup', spawnAt: BOOM_POSES.up.t[0] + BOOM_POSES.up.t[1] * 0.7 * 0.6, cooldown: 99 },
  yodown: { name: 'yodown', ...BOOM_POSES.down, special: 'ydown', spawnAt: BOOM_POSES.down.t[0] + BOOM_POSES.down.t[1] * 0.7 * 0.6, cooldown: 99 },
  // the water gun: a held stream (cooldown 99 until it stops: WaterStream.end sets the wait), a rocket jump from a blast of water under the feet, a splash around the feet
  wgspray: { name: 'wgspray', ...WATER_POSES.spray, special: 'wspray', spawnAt: WATER_POSES.spray.t[0] + 0.02, cooldown: 99, keepHeld: true },
  wgboost: { name: 'wgboost', ...BOMB_POSES.blast, special: 'wboost', spawnAt: BOMB_POSES.blast.t[0] + 0.02, cooldown: 4.5 },
  wgsplash: { name: 'wgsplash', ...BOMB_POSES.drop, special: 'wsplash', spawnAt: BOMB_POSES.drop.t[0] + 0.04, cooldown: 4.5 },
  bombdrop: { name: 'bombdrop', ...BOMB_POSES.drop, special: 'drop', spawnAt: BOMB_POSES.drop.t[0] + 0.04, cooldown: 3.0 },
};
