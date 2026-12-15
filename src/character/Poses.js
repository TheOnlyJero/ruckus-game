// Pose recipes. A pose is plain numbers so any two poses can be blended smoothly.
//   lean/headLean : torso and head tilt (+ = forward)       rise : chest lift (breathing)
//   lift : extra body height (run flight)                   dx   : body shift forward
//   leg[i] = [thigh angle, knee bend]    arm[i] = [upper arm angle, elbow bend]     i: 0 = near, 1 = far
const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

export const pose = (o) => ({
  lean: 0, headLean: 0, rise: 0, lift: 0, dx: 0,
  leg: [[0, 0], [0, 0]], arm: [[0, 0], [0, 0]], ...o,
});

export function lerpPose(a, b, t) {
  const l = (x, y) => x + (y - x) * t;
  const r = {};
  for (const k of ['lean', 'headLean', 'rise', 'lift', 'dx']) r[k] = l(a[k], b[k]);
  r.leg = a.leg.map((v, i) => [l(v[0], b.leg[i][0]), l(v[1], b.leg[i][1])]);
  r.arm = a.arm.map((v, i) => [l(v[0], b.arm[i][0]), l(v[1], b.arm[i][1])]);
  return r;
}

/** Standing hero stance, breathing. b in 0..1 (0 = breathed out, 1 = breathed in). */
export function idlePose(b) {
  return pose({
    rise: 1.5 * b, dx: 0.1 * b,
    leg: [[-0.23, 0], [0.26, 0]],
    arm: [[-0.44 - 0.04 * b, 0.58], [0.51 + 0.05 * b, -0.57]],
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
export const GUARD = pose({ lean: 0.2, headLean: 0.1, dx: 0.5, leg: [[0.5, 0.8], [-0.45, 0.55]], arm: [[1.25, 1.6], [1.0, 1.9]] });
export const HURT = pose({ lean: -0.35, headLean: -0.25, leg: [[0.3, 0.6], [-0.4, 0.4]], arm: [[2.3, 0.3], [1.9, 0.4]] });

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
