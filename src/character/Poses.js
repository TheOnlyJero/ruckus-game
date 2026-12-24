// Pose recipes. A pose is plain numbers so any two poses can be blended smoothly.
//   lean/headLean : torso and head tilt (+ = forward)       rise : chest lift (breathing)
//   headPitch : head looks down (+) / up (-); headYaw : head turn in radians, 0 = side view (facing forward), PI/2 = facing the camera, PI = facing away; negative = turned the other way
//   (only hats read these two: the stickman's head is a plain circle)
//   Which hat view each kind of move shows (headYaw): the default is qf (3/4 front: walking, running, jumping), idle faces front, anything that hits,
//   blocks or gets hit is side, and spins / turns are qb (3/4 back).
//   lift : extra body height (run flight)                   dx   : body shift forward
//   leg[i] = [thigh angle, knee bend]    arm[i] = [upper arm angle, elbow bend]     i: 0 = near, 1 = far
const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

export const YAW = { side: 0, qf: Math.PI / 4, front: Math.PI / 2, qb: (3 * Math.PI) / 4, back: Math.PI };
export const pose = (o) => ({
  lean: 0, headLean: 0, headPitch: 0, headYaw: YAW.qf, rise: 0, lift: 0, dx: 0,
  leg: [[0, 0], [0, 0]], arm: [[0, 0], [0, 0]], ...o,
});

export function lerpPose(a, b, t) {
  const l = (x, y) => x + (y - x) * t;
  const r = {};
  for (const k of ['lean', 'headLean', 'rise', 'lift', 'dx']) r[k] = l(a[k], b[k]);
  for (const k of ['headPitch', 'headYaw']) r[k] = l(a[k] ?? 0, b[k] ?? 0);
  r.leg = a.leg.map((v, i) => [l(v[0], b.leg[i][0]), l(v[1], b.leg[i][1])]);
  r.arm = a.arm.map((v, i) => [l(v[0], b.arm[i][0]), l(v[1], b.arm[i][1])]);
  return r;
}

/** Standing hero stance, breathing. b in 0..1 (0 = breathed out, 1 = breathed in). */
export function idlePose(b) {
  return pose({
    rise: 1.5 * b, dx: 0.1 * b, headYaw: YAW.front, headPitch: 0.2 * (b - 0.5), headLean: 0.05 * (b - 0.5),      // idle faces the camera and the head nods a little with every breath, so the hat moves too
    leg: [[-0.23, 0], [0.26, 0]],
    arm: [[-0.44 - 0.04 * b, 0.58], [0.51 + 0.05 * b, -0.57]],
  });
}

/** the ANGEL's idle: floating a little above the ground, one leg hanging, the other knee bent back, arms loose (after the drawing) */
export function floatIdle(b, t = 0) {
  const sw = Math.sin(t * 1.5), sw2 = Math.sin(t * 1.5 + 1.2);
  return pose({
    rise: 0.8 * b, dx: 0.7 * Math.sin(t * 0.9), lean: 0.04 + 0.05 * sw, headYaw: YAW.front, headPitch: 0.12 * (b - 0.5) + 0.05 * sw2, headLean: 0.06 + 0.06 * Math.sin(t * 1.1 + 0.5),
    leg: [[0.04 + 0.08 * sw2, 0.06 + 0.06 * sw], [0.62 + 0.12 * sw, 1.95 + 0.25 * sw2]],      // one leg straight down, the other knee bent with the foot tucked back behind it (the drawing), both drifting a little
    arm: [[-0.22 + 0.14 * sw2, 0.55 + 0.14 * sw], [0.3 + 0.12 * sw, 0.2 + 0.12 * Math.sin(t * 1.9)]],      // one arm hanging bent at the elbow, the other out and down (where the sword goes)
  });
}

/** Simple walk. ph = 0..1; the near leg is passing forward at ph = 0. */
export function walkPose(ph) {
  const s = (o) => Math.sin(TAU * (ph + o)), c = (o) => Math.cos(TAU * (ph + o));
  const leg = (o) => [0.44 * s(o), 1.0 * Math.pow(Math.max(0, c(o)), 2) + 0.12 * Math.max(0, -s(o))];
  return pose({
    lean: 0.06, headLean: 0.03, lift: 0,
    leg: [leg(0), leg(0.5)],
    arm: [[-0.5 * s(0), 0.35 + 0.25 * Math.max(0, s(0))], [0.5 * s(0), 0.35 + 0.25 * Math.max(0, -s(0))]],
  });
}

/** Exaggerated run: big lean, huge strides, heels kick up, arms pump, a little flight. */
export function runPose(ph) {
  const s = (o) => Math.sin(TAU * (ph + o)), c = (o) => Math.cos(TAU * (ph + o));
  const leg = (o) => [0.18 + 0.78 * s(o), 0.5 + 1.55 * Math.pow(Math.max(0, c(o + 0.06)), 1.4)];
  const flight = 0.5 - 0.5 * Math.cos(TAU * 2 * (ph - 0.125));
  return pose({
    lean: 0.36, headLean: 0.12, lift: 4.2 * flight, dx: 1.0,
    leg: [leg(0), leg(0.5)],
    arm: [[-1.0 * s(0) - 0.1, 1.45 - 0.15 * s(0)], [1.0 * s(0) - 0.1, 1.45 + 0.15 * s(0)]],
  });
}

/** Crouch used for landing (and any squash). */
export const crouchPose = pose({
  lean: 0.38, headLean: 0.1,
  leg: [[0.85, 1.6], [0.55, 1.5]],
  arm: [[0.55, 0.45], [0.8, 0.3]],
});

// --- airborne key poses: rising, top of the jump, falling ---
const SIMPLE = {
  rise: pose({ lean: 0.03, headLean: -0.04, leg: [[0.35, 0.8], [-0.05, 0.55]], arm: [[2.5, 0.2], [2.1, 0.3]] }),
  apex: pose({ lean: 0.1, headLean: 0.02, leg: [[1.0, 1.55], [0.7, 1.45]], arm: [[1.7, 0.4], [1.35, 0.5]] }),
  fall: pose({ lean: 0.0, headLean: -0.02, leg: [[0.25, 0.3], [-0.3, 0.2]], arm: [[-1.5, 0.3], [2.0, 0.3]] }),
};
const RUNLEAP = {
  rise: pose({ lean: 0.34, headLean: 0.12, dx: 1, leg: [[1.15, 0.85], [-0.8, 1.2]], arm: [[-1.0, 1.0], [1.9, 0.6]] }),
  apex: pose({ lean: 0.4, headLean: 0.14, dx: 1.5, leg: [[1.1, 1.55], [0.55, 1.9]], arm: [[2.2, 0.4], [1.9, 0.6]] }),
  fall: pose({ lean: 0.26, headLean: 0.08, dx: 1, leg: [[0.95, 0.5], [0.25, 0.75]], arm: [[-1.3, 0.6], [1.5, 0.5]] }),
};

/** s = vertical speed from -1 (rising fast) through 0 (top) to +1 (falling fast). */
export function airPose(set, s) {
  return s < 0 ? lerpPose(set.rise, set.apex, smooth(0, 1, s + 1)) : lerpPose(set.apex, set.fall, smooth(0, 1, s));
}
export const simpleAir = (s) => airPose(SIMPLE, s);
export const runAir = (s) => airPose(RUNLEAP, s);

// --- fighting poses (boxing stance: fists up, knees bent, a little forward lean) ---
export const GUARD = pose({ headYaw: YAW.side, lean: 0.2, headLean: 0.1, dx: 0.5, leg: [[0.5, 0.8], [-0.45, 0.55]], arm: [[1.25, 1.6], [1.0, 1.9]] });
export const HURT = pose({ headYaw: YAW.side, lean: -0.35, headLean: -0.25, leg: [[0.3, 0.6], [-0.4, 0.4]], arm: [[2.3, 0.3], [1.9, 0.4]] });

// each attack = a windup pose and a strike pose; the animator blends current pose -> wind -> hit -> back
export const ATTACK_POSES = {
  jab:      { wind: pose({ lean: 0.12, headLean: 0.06, dx: 0.3, leg: [[0.5, 0.8], [-0.45, 0.55]], arm: [[0.4, 2.4], [1.0, 1.9]] }),
              hit:  pose({ lean: 0.3, headLean: 0.08, dx: 2, leg: [[0.7, 1.0], [-0.65, 0.25]], arm: [[1.52, 0.0], [1.0, 1.9]] }) },
  cross:    { wind: pose({ lean: -0.05, headLean: 0, dx: -0.5, leg: [[0.45, 0.8], [-0.5, 0.5]], arm: [[1.25, 1.6], [0.2, 2.5]] }),
              hit:  pose({ lean: 0.4, headLean: 0.12, dx: 3, leg: [[0.85, 1.1], [-0.8, 0.1]], arm: [[1.25, 1.6], [1.52, 0.0]] }) },
  hook:     { wind: pose({ lean: -0.15, headLean: -0.05, dx: -1, leg: [[0.4, 0.8], [-0.5, 0.5]], arm: [[-0.3, 1.2], [1.0, 1.9]] }),
              hit:  pose({ lean: 0.3, headLean: 0.1, dx: 2.2, leg: [[0.6, 0.9], [-0.6, 0.3]], arm: [[1.4, 1.4], [1.0, 1.9]] }) },
  uppercut: { wind: pose({ lean: 0.05, headLean: 0, leg: [[0.7, 1.5], [-0.4, 1.2]], arm: [[0.2, 0.5], [1.0, 1.9]] }),
              hit:  pose({ lean: 0.1, headLean: 0.05, dx: 1.5, lift: 1, leg: [[0.5, 0.7], [-0.3, 0.2]], arm: [[2.0, 0.3], [1.0, 1.9]] }) },
};

// --- kicks (a kick uses the near leg, the far leg is the planted one; angles from straight down, + = forward) ---
const G0 = [1.25, 1.6], G1 = [1.0, 1.9];       // the two guard arms
Object.assign(ATTACK_POSES, {
  front:     { wind: pose({ lean: -0.05, dx: -0.3, leg: [[1.45, 1.9], [-0.2, 0.15]], arm: [G0, G1] }),                                       // knee up, then the foot snaps straight out
               hit:  pose({ lean: -0.22, headLean: -0.05, dx: -0.8, leg: [[1.5, 0.05], [-0.1, 0.08]], arm: [[0.9, 1.2], [-0.7, 0.8]] }) },
  roundhouse:{ wind: pose({ lean: -0.12, dx: -0.4, leg: [[1.3, 2.0], [-0.15, 0.1]], arm: [G0, G1] }),                                         // high leg, body leans back
               hit:  pose({ lean: -0.5, headLean: -0.2, dx: -1.2, leg: [[2.15, 0.1], [-0.08, 0.05]], arm: [[-1.1, 0.6], [1.3, 1.2]] }) },
  upkick:    { wind: pose({ lean: 0.05, leg: [[0.9, 1.7], [-0.15, 0.1]], arm: [G0, G1] }),                                                    // stick up: the leg goes almost straight up
               hit:  pose({ lean: -0.5, headLean: -0.25, dx: -1.5, lift: 0.5, leg: [[2.85, 0.05], [-0.05, 0]], arm: [[-1.0, 0.5], [1.5, 1.0]] }) },
  sweep:     { wind: pose({ lean: 0.35, headLean: 0.1, leg: [[0.9, 1.8], [-0.3, 1.6]], arm: [[0.7, 0.4], [0.3, 0.5]] }),                      // stick down: drop low, the near leg sweeps along the floor
               hit:  pose({ lean: 0.45, headLean: 0.1, dx: 1, leg: [[1.5, 0.05], [0.35, 2.0]], arm: [[0.5, 0.2], [-0.4, 0.3]] }) },
  airkick:   { wind: pose({ lean: 0, leg: [[1.0, 1.9], [0.6, 1.7]], arm: [G0, G1] }),                                                         // in the air: legs tuck, then one shoots forward
               hit:  pose({ lean: -0.25, dx: -0.5, leg: [[1.4, 0.05], [0.7, 1.9]], arm: [[-1.2, 0.6], [1.3, 1.2]] }) },
  dive:      { wind: pose({ lean: 0.1, leg: [[1.0, 1.9], [0.6, 1.7]], arm: [[2.5, 0.3], [2.2, 0.3]] }),                                       // in the air + stick down: both feet drive down and forward
               hit:  pose({ lean: 0.55, headLean: 0.2, dx: 1, leg: [[0.6, 0], [0.35, 0.2]], arm: [[2.8, 0.2], [2.4, 0.3]] }) },
});

// --- the BRUTE's moves (characters.js 'brute'): big, slow, heavy. Both fists up, a huge arm swing, a crouch and a rising fist ---
const UP2 = [[3.0, 0.1], [3.0, 0.1]];
Object.assign(ATTACK_POSES, {
  bpunch:   { wind: pose({ lean: -0.18, headLean: -0.05, dx: -1.5, leg: [[0.6, 0.9], [-0.6, 0.5]], arm: [[-0.5, 2.0], [1.2, 1.8]] }),                      // a normal punch, but the whole body winds up behind it
              hit:  pose({ lean: 0.5, headLean: 0.12, dx: 4, leg: [[1.0, 1.2], [-0.9, 0.1]], arm: [[1.52, 0.0], [1.2, 1.6]] }) },
  overhead: { wind: pose({ lean: -0.3, headLean: -0.1, lift: 2, leg: [[0.4, 0.5], [-0.4, 0.5]], arm: UP2 }),                                               // both fists up, then chopped down on the head
              hit:  pose({ lean: 0.65, headLean: 0.25, dx: 2.5, leg: [[0.9, 1.3], [-0.5, 1.0]], arm: [[1.1, 0.1], [1.0, 0.2]] }) },
  haymaker: { wind: pose({ lean: -0.05, headLean: 0, dx: -1, leg: [[0.7, 1.0], [-0.7, 0.8]], arm: [[-2.4, 0.3], [0.9, 1.8]] }),                             // the giant punch: the arm goes back and up, swings down behind him and comes round
              keys: [pose({ lean: 0.25, headLean: 0.1, dx: -1.5, leg: [[0.8, 1.3], [-0.7, 1.0]], arm: [[-0.5, 0.1], [0.9, 1.8]] })],
              hit:  pose({ lean: 0.6, headLean: 0.15, dx: 5, leg: [[1.1, 1.3], [-1.0, 0.1]], arm: [[1.55, 0.0], [1.0, 1.9]] }) },
  tiger:    { wind: pose({ lean: 0.3, headLean: 0.1, leg: [[0.9, 1.6], [-0.5, 1.3]], arm: [[-0.5, 0.3], [0.8, 1.9]] }),                                    // the tiger uppercut: a crouch, then a fist straight up and the whole body goes with it
              hit:  pose({ lean: -0.12, headLean: -0.1, lift: 9, dx: 1.5, leg: [[1.0, 1.7], [-0.2, 0.3]], arm: [[3.0, 0.1], [0.9, 1.9]] }) },
  slam:     { wind: pose({ lean: -0.32, headLean: -0.1, lift: 3, leg: [[0.3, 0.2], [-0.3, 0.2]], arm: UP2 }),                                              // the ground smash: both fists up, then into the floor
              hit:  pose({ lean: 0.75, headLean: 0.3, dx: 2, leg: [[0.95, 1.6], [-0.75, 1.5]], arm: [[0.45, 0.1], [0.35, 0.1]] }) },
  charge:   { wind: pose({ lean: 0.4, headLean: 0.1, dx: -1, leg: [[0.9, 1.3], [-0.8, 1.0]], arm: [[0.8, 1.8], [0.6, 1.9]] }),                              // the shoulder charge: low and forward
              hit:  pose({ lean: 0.85, headLean: 0.2, dx: 5, leg: [[1.15, 0.8], [-0.7, 0.6]], arm: [[-0.9, 0.5], [-0.6, 0.6]] }) },
  bodyslam: { wind: pose({ lean: 0.05, leg: [[1.0, 1.9], [0.6, 1.7]], arm: UP2 }),                                                                         // in the air + stick down: arms up, then he drops like a boulder
              hit:  pose({ lean: 0.4, headLean: 0.2, leg: [[0.5, 0.2], [0.3, 0.2]], arm: [[2.3, 0.4], [2.1, 0.4]] }) },
});


// --- FIGHTING STYLES (src/traits/traits.js, STYLES in moves.js): the moves a style adds that the stick does not have. Boxer = b_*, Kicker = k_*, Grappler = g_* ---
const GA = [G0, G1];
Object.assign(ATTACK_POSES, {
  // BOXER: a low hook to the body, a lunging superman punch (running + hit), a punch thrown in the air, an overhand smash on the dive
  b_body:   { wind: pose({ lean: 0.42, headLean: 0.1, dx: -0.5, leg: [[0.8, 1.5], [-0.5, 1.2]], arm: [[-0.4, 1.6], [1.0, 1.9]] }),
              hit:  pose({ lean: 0.38, headLean: 0.1, dx: 2.2, leg: [[0.9, 1.5], [-0.6, 1.2]], arm: [[1.15, 1.3], [1.0, 1.9]] }) },
  b_rush:   { wind: pose({ lean: 0.3, headLean: 0.05, dx: -1, leg: [[0.9, 1.3], [-0.8, 1.0]], arm: [[-0.4, 1.8], [1.0, 1.9]] }),
              hit:  pose({ lean: 0.78, headLean: 0.2, dx: 5, lift: 2, leg: [[1.0, 1.0], [-1.1, 0.2]], arm: [[1.55, 0.0], [1.0, 1.9]] }) },
  b_air:    { wind: pose({ lean: 0.05, leg: [[1.0, 1.9], [0.6, 1.7]], arm: [[0.4, 2.2], [1.0, 1.9]] }),
              hit:  pose({ lean: 0.3, headLean: 0.08, dx: 1.5, leg: [[1.0, 1.9], [0.6, 1.7]], arm: [[1.55, 0.0], [0.6, 1.9]] }) },
  b_drop:   { wind: pose({ lean: 0.05, leg: [[1.0, 1.9], [0.6, 1.7]], arm: [[2.9, 0.2], [2.4, 0.4]] }),
              hit:  pose({ lean: 0.6, headLean: 0.2, dx: 1, leg: [[0.5, 0.3], [0.2, 0.3]], arm: [[1.2, 0.1], [2.0, 0.3]] }) },
  // KICKER: the axe kick (leg straight up, then chopped down) and the slide kick (running + hit: low, leaning back, leg out along the floor)
  k_axe:    { wind: pose({ lean: -0.3, headLean: -0.1, dx: -0.8, leg: [[2.9, 0.1], [-0.05, 0.05]], arm: [[-1.0, 0.6], [1.4, 1.1]] }),
              hit:  pose({ lean: 0.1, headLean: 0.05, dx: 0.5, leg: [[1.1, 0.05], [-0.1, 0.1]], arm: [[-0.6, 0.6], [1.2, 1.0]] }) },
  k_slide:  { wind: pose({ lean: -0.4, headLean: -0.1, leg: [[1.2, 1.0], [0.7, 1.6]], arm: [[0.8, 0.5], [-0.4, 0.6]] }),
              hit:  pose({ lean: -1.1, headLean: -0.3, lift: -6, dx: 1, leg: [[1.5, 0.05], [1.3, 0.3]], arm: [[-0.5, 0.4], [0.2, 0.5]] }) },
  // GRAPPLER: a two-handed shove, a knee, an elbow, the grab (arms out, then hoisted overhead), a shoulder tackle
  g_shove:  { wind: pose({ lean: 0.05, dx: -0.5, leg: [[0.6, 0.9], [-0.5, 0.6]], arm: [[0.8, 1.8], [0.7, 1.9]] }),
              hit:  pose({ lean: 0.45, headLean: 0.1, dx: 3, leg: [[0.9, 1.1], [-0.8, 0.3]], arm: [[1.52, 0.0], [1.4, 0.1]] }) },
  g_knee:   { wind: pose({ lean: 0.2, headLean: 0.05, leg: [[0.6, 1.0], [-0.4, 0.5]], arm: [[1.3, 1.0], [1.0, 1.0]] }),
              hit:  pose({ lean: 0.35, headLean: 0.1, dx: 1.5, lift: 1, leg: [[1.7, 1.9], [-0.05, 0.1]], arm: [[0.9, 1.6], [0.6, 1.7]] }) },
  g_elbow:  { wind: pose({ lean: -0.15, dx: -1, leg: [[0.5, 0.9], [-0.5, 0.6]], arm: [[-0.6, 2.2], [1.0, 1.9]] }),
              hit:  pose({ lean: 0.4, headLean: 0.1, dx: 2.5, leg: [[0.8, 1.0], [-0.7, 0.3]], arm: [[1.4, 2.4], [1.0, 1.9]] }) },
  g_grab:   { wind: pose({ lean: 0.3, headLean: 0.1, dx: 1, leg: [[0.9, 1.4], [-0.6, 1.1]], arm: [[1.5, 0.1], [1.4, 0.1]] }),
              keys: [pose({ lean: 0.05, headLean: 0, dx: 1, lift: 1, leg: [[0.7, 1.2], [-0.5, 0.9]], arm: [[2.3, 0.3], [2.2, 0.3]] })],
              hit:  pose({ lean: -0.4, headLean: -0.2, lift: 2.5, leg: [[0.5, 0.8], [-0.5, 0.7]], arm: [[3.0, 0.1], [3.0, 0.1]] }) },
  g_tackle: { wind: pose({ lean: 0.45, headLean: 0.1, dx: -1, leg: [[1.0, 1.3], [-0.9, 1.0]], arm: [[0.9, 1.8], [0.7, 1.8]] }),
              hit:  pose({ lean: 0.9, headLean: 0.25, dx: 5, leg: [[1.2, 0.8], [-0.8, 0.6]], arm: [[1.5, 1.6], [1.3, 1.7]] }) },
});
// --- the ANGEL's moves (characters content/angel.js): the WINGS are the weapon, so the body only sets them up: arms thrown wide, a turn, a leap. (Fighter.wingLook swings the wings.)
Object.assign(ATTACK_POSES, {
  a_slap:   { wind: pose({ lean: -0.18, headLean: -0.1, dx: -1, leg: [[0.45, 0.8], [-0.5, 0.5]], arm: [[-1.5, 0.3], [-1.2, 0.4]] }),                // a turn away, arms back: the wing loads up
              hit:  pose({ lean: 0.3, headLean: 0.1, dx: 2, leg: [[0.75, 1.0], [-0.65, 0.3]], arm: [[0.9, 0.5], [1.5, 0.3]] }) },                  // snaps round to the front
  a_sweep:  { wind: pose({ lean: -0.3, headLean: -0.15, dx: -1.5, leg: [[0.5, 0.9], [-0.6, 0.7]], arm: [[-1.75, 0.0], [-1.6, 0.1]] }),            // arms flung wide behind
              hit:  pose({ lean: 0.4, headLean: 0.15, dx: 3, leg: [[1.0, 1.1], [-0.8, 0.3]], arm: [[1.7, 0.1], [1.3, 0.2]] }) },                  // a big spin to the front, arms sweeping through
  a_low:    { wind: pose({ lean: 0.35, headLean: 0.1, leg: [[0.9, 1.8], [-0.3, 1.6]], arm: [[-1.2, 0.3], [-0.9, 0.4]] }),
              hit:  pose({ lean: 0.5, headLean: 0.1, dx: 1.5, leg: [[1.5, 0.05], [0.35, 2.0]], arm: [[1.4, 0.2], [1.0, 0.3]] }) },                 // low and sweeping along the floor
  a_rise:   { wind: pose({ lean: 0.25, headLean: 0.1, leg: [[0.8, 1.5], [-0.6, 1.4]], arm: [[-0.5, 0.3], [-0.3, 0.3]] }),                          // a crouch
              hit:  pose({ lean: -0.2, headLean: -0.2, lift: 4, leg: [[0.15, 0.4], [-0.25, 0.55]], arm: [[2.9, 0.1], [2.8, 0.1]] }) },              // a leap, arms thrown up
  a_air:    { wind: pose({ lean: 0, leg: [[0.5, 1.2], [0.2, 1.0]], arm: [[-1.6, 0.2], [-1.3, 0.3]] }),
              hit:  pose({ lean: 0.2, dx: 1, leg: [[0.6, 1.0], [0.3, 0.9]], arm: [[1.6, 0.2], [1.3, 0.2]] }) },
  a_dive:   { wind: pose({ lean: 0.1, leg: [[0.6, 1.2], [0.3, 1.0]], arm: [[-2.4, 0.2], [-2.2, 0.2]] }),                                          // wings and arms tucked back like a falcon
              hit:  pose({ lean: 0.75, headLean: 0.25, dx: 1.5, leg: [[0.3, 0.1], [0.1, 0.1]], arm: [[-2.7, 0.1], [-2.5, 0.1]] }) },
  a_glide:  { wind: pose({ lean: 0.35, headLean: 0.1, dx: -1.5, leg: [[0.8, 1.3], [-0.7, 1.0]], arm: [[-1.5, 0.3], [-1.3, 0.3]] }),                // the dash: leaning right into it, wings swept back
              hit:  pose({ lean: 1.0, headLean: 0.3, dx: 4, lift: 1, leg: [[0.2, 0.3], [-0.9, 0.5]], arm: [[-2.4, 0.1], [-2.2, 0.1]] }) },
  a_burst:  { wind: pose({ lean: 0.05, headLean: 0.1, lift: 1, leg: [[0.4, 0.9], [-0.4, 0.7]], arm: [[-0.2, 1.8], [0.2, 1.8]] }),                  // gathering: fists pulled in
              hit:  pose({ lean: -0.1, headLean: -0.15, lift: 4, leg: [[0.25, 0.3], [-0.25, 0.3]], arm: [[2.6, 0.1], [-2.6, 0.1]] }) },            // arms flung open, a flash of wings
});

void GA;

// --- DRUNKEN style: leaning, stumbling, falling into it (angles after the drunken-fist forms: lean back with the cup hand, crane toast, stumble, falling strike)
Object.assign(ATTACK_POSES, {
  d_cup:   { wind: pose({ lean: -0.5, headLean: -0.25, dx: -1.5, leg: [[0.75, 0.2], [-0.2, 1.0]], arm: [[1.05, 1.75], [-0.7, 0.5]] }),                 // leaning far back, the cup at his mouth
             hit:  pose({ lean: 0.35, headLean: -0.25, dx: 2.5, leg: [[0.8, 0.9], [-0.7, 0.4]], arm: [[1.6, 0.25], [-0.9, 0.6]] }) },
  d_swing: { wind: pose({ lean: 0.25, headLean: -0.35, dx: -1, leg: [[0.45, 0.6], [-0.45, 0.7]], arm: [[-1.0, 0.7], [0.6, 1.5]] }),                    // swaying, then a loose backfist
             hit:  pose({ lean: 0.45, headLean: 0.3, dx: 3, leg: [[1.0, 1.0], [-0.8, 0.2]], arm: [[1.75, 0.0], [-1.5, 0.2]] }) },
  d_lean:  { wind: pose({ lean: -0.65, headLean: -0.3, dx: -2, leg: [[1.3, 1.6], [-0.2, 0.5]], arm: [[1.2, 1.7], [-0.9, 0.4]] }),                      // he almost falls over backwards, and the leg comes up
             hit:  pose({ lean: -0.85, headLean: -0.3, dx: -1, leg: [[1.75, 0.05], [-0.15, 0.4]], arm: [[1.5, 1.5], [-1.4, 0.2]] }) },
  d_toast: { wind: pose({ lean: -0.18, headLean: -0.35, leg: [[1.4, 1.75], [0, 0.35]], arm: [[1.75, 1.9], [0.35, 1.5]] }),                            // the crane: one knee up, a toast to you. Then the knee and the cup go up together
             hit:  pose({ lean: -0.25, headLean: -0.4, lift: 4, leg: [[1.9, 1.5], [-0.15, 0.1]], arm: [[2.7, 0.3], [-0.6, 0.5]] }) },
  d_low:   { wind: pose({ lean: 0.6, headLean: 0.1, leg: [[0.9, 1.7], [-0.3, 1.5]], arm: [[-0.3, 0.2], [-1.4, 0.3]] }),                                // sits down on the floor, legs out
             hit:  pose({ lean: -0.95, headLean: -0.2, dx: 1.5, leg: [[1.5, 0.05], [1.2, 0.5]], arm: [[-0.9, 0.2], [-1.3, 0.2]] }) },
  d_fall:  { wind: pose({ lean: -0.45, headLean: -0.3, lift: 1, leg: [[1.0, 1.2], [-0.2, 0.6]], arm: [[2.4, 0.4], [-0.7, 0.5]] }),                     // toppling forward with the whole body behind the fist
             keys: [pose({ lean: 0.4, headLean: -0.1, dx: 1, leg: [[0.9, 1.2], [-0.6, 0.5]], arm: [[2.0, 0.1], [-1.3, 0.2]] })],
             hit:  pose({ lean: 1.12, headLean: 0.35, dx: 4, leg: [[1.05, 1.4], [-0.95, 0.15]], arm: [[1.62, 0.0], [-1.75, 0.0]] }) },
  d_run:   { wind: pose({ lean: 0.2, headLean: -0.3, leg: [[0.9, 0.9], [-0.6, 1.4]], arm: [[-0.35, 0.3], [-1.4, 0.4]] }),                              // he trips over his own feet, into you, shoulder first
             hit:  pose({ lean: 0.95, headLean: 0.2, dx: 3, leg: [[0.9, 0.9], [-1.1, 0.4]], arm: [[-1.3, 0.3], [-1.6, 0.2]] }) },
  d_air:   { wind: pose({ lean: -0.3, leg: [[0.9, 1.6], [0.4, 1.4]], arm: [[2.2, 0.5], [-1.0, 0.5]] }),
             hit:  pose({ lean: -0.9, headLean: -0.2, leg: [[1.65, 0.05], [1.0, 1.3]], arm: [[-1.2, 0.3], [-1.6, 0.3]] }) },
  d_drop:  { wind: pose({ lean: -0.2, leg: [[1.3, 1.6], [1.0, 1.5]], arm: [[2.4, 0.3], [-2.2, 0.3]] }),                                                // sits on you
             hit:  pose({ lean: -0.45, headLean: 0.1, leg: [[1.55, 0.3], [1.3, 0.5]], arm: [[2.0, 0.2], [-1.8, 0.2]] }) },
  i_melt:  { wind: pose({ lean: 0.3, headLean: 0.1, leg: [[1.0, 1.9], [0.7, 1.8]], arm: [[0.6, 0.2], [0.3, 0.2]] }), hit: pose({ lean: 0.5, leg: [[1.1, 2.1], [0.8, 2.0]], arm: [[0.8, 0.2], [0.2, 0.2]] }) },      // INK melts (the puddle itself is drawn by Rig.puddle)
});

// --- hit reactions, one per kind of hit ---
export const HURT_POSES = {
  back:  HURT,                                                                                                                                  // straight punches: snapped back, arms up
  up:    pose({ lean: -0.55, headLean: -0.3, lift: 2, leg: [[0.9, 0.9], [0.4, 0.6]], arm: [[2.6, 0.3], [2.3, 0.4]] }),                          // launched upward: arched, legs trailing
  swept: pose({ lean: -0.9, headLean: -0.4, lift: 2, leg: [[1.2, 0.3], [0.9, 0.2]], arm: [[2.4, 0.3], [2.0, 0.5]] }),                          // feet taken out: tipped over backwards
  down:  pose({ lean: 0.55, headLean: 0.35, leg: [[-0.4, 0.8], [-0.7, 0.6]], arm: [[1.9, 2.0], [1.6, 2.2]] }),                                  // stomped: hunched, covering the head
  fold:  pose({ lean: 0.5, headLean: 0.3, leg: [[0.3, 0.9], [-0.3, 0.6]], arm: [[0.9, 1.9], [0.6, 1.9]] }),                                    // gut kick: doubled over
  snap:  pose({ lean: -0.4, headLean: -0.55, leg: [[0.2, 0.5], [-0.5, 0.4]], arm: [[2.0, 0.8], [1.6, 0.9]] }),                                  // head kick / hook: head snapped around
};

// fighting poses all show the hat from the side; the spinning kicks turn the head away (qb)
for (const [name, m] of Object.entries(ATTACK_POSES)) {
  const spin = name === 'roundhouse';
  m.wind.headYaw = spin ? YAW.qf : YAW.side; m.hit.headYaw = spin ? YAW.qb : YAW.side;
}
for (const p of Object.values(HURT_POSES)) p.headYaw = YAW.side;
for (const n of ['overhead', 'slam', 'bodyslam']) { ATTACK_POSES[n].wind.headYaw = YAW.front; ATTACK_POSES[n].hit.headYaw = YAW.front; }      // the two-fisted ones face us: the V shows
for (const n of ['g_grab', 'a_burst']) { ATTACK_POSES[n].wind.headYaw = YAW.front; ATTACK_POSES[n].hit.headYaw = YAW.front; }
ATTACK_POSES.tiger.wind.headYaw = YAW.qf; ATTACK_POSES.haymaker.wind.headYaw = YAW.qf;
