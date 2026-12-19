import { pose, lerpPose, smooth, YAW } from '../../character/Poses.js';

// ANGEL: a plain stickman with feathered wings. One extra jump in the air (a flap), wing attacks (slap, sweep, rise, dive) and the guard wraps the wings round its front.
// A little light and a little weaker than the stick, to pay for the double jump (see MOVESETS.angel in src/combat/moves.js, wings in src/character/Rig.js and Fighter.wingLook).

// the win: he glides down out of the light with the wings beating, then hovers, one hand raised with a glowing orb, head tipped up, drifting a little (like the painting)
const GLIDE = pose({ lean: -0.05, headYaw: YAW.front, headPitch: -0.1, leg: [[0.15, 0.2], [-0.2, 0.5]], arm: [[2.0, 0.3], [-1.5, 0.3]] });
function angelVictory(t) {
  const DESC = 1.3, d = smooth(0, 1, t / DESC), hover = 4 + 2.5 * Math.sin(t * 2.0), sw = Math.sin(t * 1.4);
  const rise = t < DESC ? 4 + (1 - d) * (1 - d) * 130 : hover;
  const idle = pose({
    lean: -0.14 + 0.03 * sw, headYaw: YAW.front, headPitch: -0.32 + 0.05 * sw, headLean: -0.12 + 0.04 * Math.sin(t * 1.1), dx: 0.4 * Math.sin(t * 0.8),
    leg: [[0.28 + 0.06 * sw, 0.12], [-0.34 + 0.08 * Math.sin(t * 1.4 + 1), 1.35 + 0.12 * sw]],      // one leg trails straight, the other bends back
    arm: [[2.35 + 0.08 * Math.sin(t * 1.7), 0.18], [-0.9 + 0.1 * sw, 0.45]],      // the near arm reaches up and out (the orb), the other floats behind
  });
  const wing = t < DESC ? 0.55 + 0.4 * Math.abs(Math.sin(t * 9)) : 0.9 + 0.08 * Math.sin(t * 2.6) + 0.1 * Math.pow(Math.max(0, Math.sin(t * 1.5)), 3);
  return { pose: t < DESC ? lerpPose(GLIDE, idle, d) : idle, rise, land: t > DESC - 0.05, wing: Math.min(1, wing), orb: t > DESC - 0.3 };
}

export default {
  id: 'angel',
  name: 'ANGEL',
  stats: { speed: 1, jump: 0.96, weight: 0.88, power: 0.92 },
  moveset: 'angel',
  wings: true,
  airJumps: 1,
  float: true,      // hovers when he stands (the idle pose floats a little above the ground)
  victory: angelVictory,
};
