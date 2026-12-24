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

// ---- the DIAMOND SWORD: melee only. The blade turns with the forearm (see Rig.stampItem), so these arm angles ARE the sword's swing. The moves have hitboxes like the punches (Fighter.hitbox): the item's own special only plays the sound / lifts him ----
// arm angles: 0 = straight down, 1.57 = straight forward, 3.14 = straight up. keys = poses between wind and hit
export const SWORD_POSES = {
  slash: {
    wind: pose({ ...S, lean: -0.22, headLean: -0.08, dx: -1.2, leg: [[0.55, 0.6], [-0.5, 0.45]], arm: [[2.2, 0.25], [0.5, 0.4]] }),               // the sword raised high behind the head
    keys: [pose({ ...S, lean: 0.05, headLean: 0.02, dx: 0.4, leg: [[0.6, 0.55], [-0.5, 0.4]], arm: [[1.6, 0.05], [0.4, 0.4]] })],                  // through the top of the arc
    hit: pose({ ...S, lean: 0.38, headLean: 0.12, dx: 2.4, leg: [[0.8, 0.8], [-0.7, 0.3]], arm: [[0.7, 0.0], [0.5, 0.4]] }),                          // finished low in front: the blade points down and forward
    t: [0.14, 0.16, 0.24],
  },
  thrust: {
    wind: pose({ ...S, lean: 0.1, headLean: 0.05, leg: [[0.5, 0.7], [0.25, 0.6]], arm: [[1.2, 1.2], [0.3, 0.35]] }),                                  // the sword drawn back at the hip
    hit: pose({ ...S, lean: -0.06, headLean: -0.14, headPitch: -0.2, lift: 4, leg: [[0.5, 0.95], [0.1, 0.8]], arm: [[2.5, 0.0], [0.5, 0.35]] }),    // the sword up, he rises with it
    t: [0.1, 0.2, 0.24],
  },
  plunge: {
    wind: pose({ ...S, lean: 0.0, headLean: -0.1, lift: 5, leg: [[1.0, 1.9], [0.7, 1.7]], arm: [[2.3, 0.1], [2.0, 0.2]] }),                           // up in the air, the sword held high in both hands
    hit: pose({ ...S, lean: 0.3, headLean: 0.2, lift: 3, leg: [[0.9, 1.5], [0.4, 1.2]], arm: [[0.25, 0.0], [0.45, 0.1]] }),                           // the blade straight down under him
    t: [0.16, 0.5, 0.22],
  },
};
// ---- the REVOLVING DOOR: slam = a two-handed shove (the door leaves his hands as a thrown thing), lift = held overhead and spun, trap = set down on the floor ----
export const DOOR_POSES = {
  slam: {
    wind: pose({ ...S, lean: -0.14, headLean: -0.05, dx: -1.2, leg: [[0.6, 0.5], [-0.5, 0.4]], arm: [[1.0, 0.5], [0.8, 0.6]] }),
    hit: pose({ ...S, lean: 0.3, headLean: 0.1, dx: 2.4, leg: [[0.85, 0.7], [-0.75, 0.3]], arm: [[1.58, 0.04], [1.5, 0.1]] }),
    t: [0.2, 0.14, 0.26],
  },
  lift: {
    wind: pose({ ...S, lean: 0.2, headLean: 0.05, leg: [[0.7, 1.1], [0.4, 0.9]], arm: [[1.4, 0.9], [1.2, 0.9]] }),
    hit: pose({ ...S, lean: -0.08, headLean: -0.15, headPitch: -0.2, lift: 3, leg: [[0.6, 0.9], [0.15, 0.8]], arm: [[1.75, 0.04], [1.65, 0.04]] }),    // both arms raised, the door spinning up in front of his head
    t: [0.14, 0.4, 0.26],
  },
  trap: {
    wind: pose({ ...S, lean: 0.4, headLean: 0.12, leg: [[0.8, 1.55], [0.5, 1.35]], arm: [[0.9, 0.5], [0.7, 0.5]] }),
    hit: pose({ ...S, lean: 0.55, headLean: 0.2, leg: [[0.9, 1.7], [0.55, 1.5]], arm: [[1.0, 0.04], [0.8, 0.1]] }),
    t: [0.14, 0.14, 0.24],
  },
};
Object.assign(BOMB_MOVES, {
  // sword: smelee = just the sound (the blade hurts through the hitbox), slift = and he rises, sjump = he hops up first
  swslash: { name: 'swslash', ...SWORD_POSES.slash, special: 'smelee', spawnAt: SWORD_POSES.slash.t[0] + 0.03, cooldown: 4.0, keepHeld: true, dmg: 18, hitbox: { x0: 2, x1: 46, y0: -60, y1: -6 }, knock: { angle: 0.55, mul: 1.2 }, lunge: 0, fx: 'slash', reaction: 'snap' },
  swthrust: { name: 'swthrust', ...SWORD_POSES.thrust, special: 'slift', spawnAt: SWORD_POSES.thrust.t[0] + 0.02, cooldown: 4.0, keepHeld: true, dmg: 15, hitbox: { x0: -8, x1: 20, y0: -96, y1: -22 }, knock: { angle: 1.35, mul: 1.15 }, lunge: 0, fx: 'big', reaction: 'up' },
  swplunge: { name: 'swplunge', ...SWORD_POSES.plunge, special: 'sjump', spawnAt: SWORD_POSES.plunge.t[0] - 0.02, cooldown: 4.0, keepHeld: true, dmg: 24, hitbox: { x0: -8, x1: 22, y0: -6, y1: 36 }, knock: { angle: -0.9, mul: 1.25 }, lunge: 0, fx: 'big', reaction: 'down', crit: true },
  // door
  drslam: { name: 'drslam', ...DOOR_POSES.slam, special: 'dslam', spawnAt: DOOR_POSES.slam.t[0] + DOOR_POSES.slam.t[1] * 0.5, cooldown: 99 },      // (99 = until the door is gone: RevDoor.end sets the real wait)
  drlift: { name: 'drlift', ...DOOR_POSES.lift, special: 'dlift', spawnAt: DOOR_POSES.lift.t[0] + 0.02, cooldown: 8.0, keepHeld: true, dmg: 22, hitbox: { x0: -26, x1: 26, y0: -98, y1: -34 }, knock: { angle: 1.3, mul: 1.0 }, lunge: 0, fx: 'big', reaction: 'up' },
  drtrap: { name: 'drtrap', ...DOOR_POSES.trap, special: 'dtrap', spawnAt: DOOR_POSES.trap.t[0] + 0.06, cooldown: 99 },
});
ITEM_MOVES.sword = { throw: 'swslash', up: 'swthrust', down: 'swplunge' };
ITEM_MOVES.revdoor = { throw: 'drslam', up: 'drlift', down: 'drtrap' };

// ---- the FISHING ROD: the rod follows the forearm like the sword, so these arm angles are the cast ----
export const ROD_POSES = {
  cast: {
    wind: pose({ ...S, lean: -0.22, headLean: -0.06, dx: -1.2, leg: [[0.55, 0.45], [-0.5, 0.35]], arm: [[2.7, 0.75], [0.6, 0.6]] }),                  // the rod back over his shoulder
    hit: pose({ ...S, lean: 0.12, headLean: 0.05, dx: 1.4, leg: [[0.7, 0.5], [-0.6, 0.3]], arm: [[1.45, 0.45], [1.0, 0.9]] }),                          // forward, the tip a bit up. He keeps it like this while the hook is out
    t: [0.12, 1.4, 0.1],
  },
  up: {
    wind: pose({ ...S, lean: 0.15, headLean: 0.05, leg: [[0.6, 0.8], [0.3, 0.7]], arm: [[0.7, 0.5], [0.4, 0.6]] }),
    hit: pose({ ...S, lean: -0.1, headLean: -0.15, headPitch: -0.25, lift: 2, leg: [[0.6, 0.95], [0.15, 0.8]], arm: [[2.5, 0.25], [2.1, 0.3]] }),
    t: [0.08, 0.9, 0.12],
  },
  low: {
    wind: pose({ ...S, lean: 0.3, headLean: 0.1, leg: [[0.8, 1.5], [0.5, 1.3]], arm: [[2.0, 0.6], [0.8, 0.6]] }),
    hit: pose({ ...S, lean: 0.45, headLean: 0.12, leg: [[0.9, 1.6], [0.55, 1.45]], arm: [[1.1, 0.2], [0.9, 0.5]] }),
    t: [0.09, 0.8, 0.12],
  },
};
// ---- the PAINTBRUSH: big strokes: down (the wall), overhead (the platform), along the floor ----
export const BRUSH_POSES = {
  wall: {
    wind: pose({ ...S, lean: -0.2, headLean: -0.08, dx: -1, leg: [[0.55, 0.5], [-0.5, 0.4]], arm: [[2.6, 0.3], [0.6, 0.5]] }),
    keys: [pose({ ...S, lean: 0.1, headLean: 0.02, dx: 1, leg: [[0.65, 0.5], [-0.55, 0.35]], arm: [[1.7, 0.1], [0.4, 0.5]] })],
    hit: pose({ ...S, lean: 0.35, headLean: 0.1, dx: 2.2, leg: [[0.85, 0.9], [-0.7, 0.3]], arm: [[0.95, 0.05], [0.5, 0.5]] }),
    t: [0.13, 0.15, 0.24],
  },
  plat: {
    wind: pose({ ...S, lean: 0.35, headLean: 0.1, leg: [[0.9, 1.6], [0.6, 1.5]], arm: [[-0.4, 0.2], [0.5, 0.4]] }),
    hit: pose({ ...S, lean: 0.2, headLean: 0.15, headPitch: 0.3, lift: 5, leg: [[1.5, 1.9], [0.9, 2.0]], arm: [[0.7, 0.0], [1.4, 0.4]] }),              // knees up, the brush sweeps under his feet
    t: [0.09, 0.2, 0.18],
  },
  floor: {
    wind: pose({ ...S, lean: 0.4, headLean: 0.12, leg: [[0.8, 1.55], [0.5, 1.35]], arm: [[-0.3, 0.1], [0.4, 0.4]] }),
    hit: pose({ ...S, lean: 0.6, headLean: 0.2, dx: 1.5, leg: [[1.0, 1.7], [0.4, 1.4]], arm: [[1.0, 0.0], [0.5, 0.4]] }),
    t: [0.1, 0.18, 0.22],
  },
};
Object.assign(BOMB_MOVES, {
  // (cooldown 99 = until the hook is back: FishHook.end sets the real wait)
  rodcast: { name: 'rodcast', ...ROD_POSES.cast, special: 'hthrow', spawnAt: ROD_POSES.cast.t[0] + 0.04, cooldown: 99, keepHeld: true },
  rodup: { name: 'rodup', ...ROD_POSES.up, special: 'hup', spawnAt: ROD_POSES.up.t[0] + 0.03, cooldown: 99, keepHeld: true },
  rodlow: { name: 'rodlow', ...ROD_POSES.low, special: 'hdown', spawnAt: ROD_POSES.low.t[0] + 0.04, cooldown: 99, keepHeld: true },
  brwall: { name: 'brwall', ...BRUSH_POSES.wall, special: 'pwall', spawnAt: BRUSH_POSES.wall.t[0] + 0.08, cooldown: 4.6, keepHeld: true, dmg: 8, hitbox: { x0: 2, x1: 42, y0: -58, y1: -4 }, knock: { angle: 0.45, mul: 1.0 }, lunge: 0, fx: 'slash', reaction: 'snap' },
  brplat: { name: 'brplat', ...BRUSH_POSES.plat, special: 'pplat', spawnAt: BRUSH_POSES.plat.t[0] + 0.02, cooldown: 4.2, keepHeld: true, dmg: 6, hitbox: { x0: -18, x1: 26, y0: -10, y1: 22 }, knock: { angle: -0.6, mul: 0.8 }, lunge: 0, fx: 'small', reaction: 'down' },
  brfloor: { name: 'brfloor', ...BRUSH_POSES.floor, special: 'pfloor', spawnAt: BRUSH_POSES.floor.t[0] + 0.06, cooldown: 4.5, keepHeld: true, dmg: 6, hitbox: { x0: 0, x1: 44, y0: -18, y1: 0 }, knock: { angle: 0.8, mul: 0.8 }, lunge: 0, fx: 'slash', reaction: 'swept' },
});
ITEM_MOVES.rod = { throw: 'rodcast', up: 'rodup', down: 'rodlow' };
ITEM_MOVES.brush = { throw: 'brwall', up: 'brplat', down: 'brfloor' };

// ---- the TOYS (src/wild/toys.js): thrown, used under the feet, or put down. The RUBBER CHICKEN swings like the sword, only softer and sooner again
Object.assign(BOMB_MOVES, {
  toythrow: { ...BOMB_MOVES.bombthrow, name: 'toythrow', special: 'tthrow', cooldown: 6.5 },
  toyup: { ...BOMB_MOVES.bombblast, name: 'toyup', special: 'tup', cooldown: 6 },
  toydown: { ...BOMB_MOVES.bombdrop, name: 'toydown', special: 'tdown', cooldown: 6.5 },
  chslap: { ...BOMB_MOVES.swslash, name: 'chslap', cooldown: 2.6, dmg: 9, knock: { angle: 0.6, mul: 1.05 } },
  chrise: { ...BOMB_MOVES.swthrust, name: 'chrise', cooldown: 2.8, dmg: 8, knock: { angle: 1.3, mul: 1.0 } },
  chdrop: { ...BOMB_MOVES.swplunge, name: 'chdrop', cooldown: 3, dmg: 12, knock: { angle: -0.8, mul: 1.0 } },
});
ITEM_MOVES.toy = { throw: 'toythrow', up: 'toyup', down: 'toydown' };
