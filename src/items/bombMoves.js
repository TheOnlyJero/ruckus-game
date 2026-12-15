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
export const ITEM_MOVES = { bomb: { throw: 'bombthrow', up: 'bombblast', down: 'bombdrop' }, molotov: { throw: 'molothrow', up: 'molojump', down: 'molosmash' } };
export const BOMB_MOVES = {
  bombthrow: { name: 'bombthrow', ...BOMB_POSES.throw, special: 'throw', spawnAt: BOMB_POSES.throw.t[0] + BOMB_POSES.throw.t[1] * 0.7 * 0.75, cooldown: 2.4 },     // (the release is the 4th of 5 poses of the strike, which runs for 70% of the strike time)
  bombblast: { name: 'bombblast', ...BOMB_POSES.blast, special: 'blast', spawnAt: BOMB_POSES.blast.t[0] + 0.02, cooldown: 4.0 },
  // the molotov uses the same three poses: throw the bottle, a fire jump (it is smashed at his feet and the flames push him up), smash it down at his feet
  molothrow: { name: 'molothrow', ...BOMB_POSES.throw, special: 'mthrow', spawnAt: BOMB_POSES.throw.t[0] + BOMB_POSES.throw.t[1] * 0.7 * 0.75, cooldown: 3.0 },
  molojump: { name: 'molojump', ...BOMB_POSES.blast, special: 'mjump', spawnAt: BOMB_POSES.blast.t[0] + 0.02, cooldown: 4.5 },
  molosmash: { name: 'molosmash', ...BOMB_POSES.drop, special: 'msmash', spawnAt: BOMB_POSES.drop.t[0] + 0.04, cooldown: 3.5 },
  bombdrop: { name: 'bombdrop', ...BOMB_POSES.drop, special: 'drop', spawnAt: BOMB_POSES.drop.t[0] + 0.04, cooldown: 3.0 },
};
