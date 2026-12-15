import { idlePose, walkPose, runPose, crouchPose, simpleAir, runAir, lerpPose, smooth, approach, clamp, GUARD, HURT } from './Poses.js';
import { solvePose, StickmanRenderer } from './Rig.js';
import { UNITS } from '../config.js';

const A = {
  walkMax: 52 * UNITS, runMin: 84 * UNITS,         // px/s: below walkMax pure walk, above runMin pure run, blended between
  strideWalk: 27 * UNITS, strideRun: 36 * UNITS,   // px travelled per full leg cycle (sets how fast the legs cycle)
  vyMax: 230 * UNITS,                              // vertical speed that counts as "full" for the air poses
  standing: [4 * UNITS, 16 * UNITS],               // speed range where idle blends into walking
  breathSeconds: 1.5,
};

/**
 * Turns physics (speed, vertical speed, on ground?) into a pose, with every change eased
 * so nothing ever snaps. Walk <-> run is one continuous blend; the jump look depends on how fast he runs.
 */
export class StickmanAnimator {
  constructor(opts) {
    this.renderer = new StickmanRenderer(opts);
    this.t = 0; this.phase = 0;
    this.moveW = 0;      // 0 = standing .. 1 = moving
    this.gait = 0;       // 0 = walk .. 1 = run
    this.air = 0;        // 0 = on ground .. 1 = airborne
    this.airGait = 0;    // which jump look: 0 = simple, 1 = running leap
    this.crouch = 0;     // landing squash, fades out
    this.vyBefore = 0; this.wasGround = true;
    this.guardW = 0; this.hurtW = 0;   // 0..1: how far the guard / hurt look is blended in
  }

  /** move = { wind, hit, t:[windup, strike, recover] } with `at` seconds into it, or null. guard / hurt = true while that state is on. */
  update(dt, { speed, vy, onGround, move = null, at = 0, guard = false, hurt = false }) {
    this.t += dt;
    // landing detection: remember how fast we were falling
    if (!onGround) this.vyBefore = vy;
    if (onGround && !this.wasGround) {
      const hard = clamp(this.vyBefore / A.vyMax, 0, 1);
      this.crouch = Math.max(this.crouch, hard * (1 - 0.65 * this.airGait));
    }
    this.wasGround = onGround;

    this.moveW = approach(this.moveW, smooth(A.standing[0], A.standing[1], speed), 14, dt);
    this.gait = approach(this.gait, smooth(A.walkMax, A.runMin, speed), 8, dt);
    this.air = approach(this.air, onGround ? 0 : 1, onGround ? 14 : 20, dt);
    if (!onGround) this.airGait = approach(this.airGait, smooth(A.walkMax, A.runMin, speed), 5, dt);
    else this.airGait = approach(this.airGait, smooth(A.walkMax, A.runMin, speed), 30, dt);
    this.crouch = approach(this.crouch, 0, 9, dt);

    const stride = A.strideWalk + (A.strideRun - A.strideWalk) * this.gait;
    if (speed > 1 * UNITS) this.phase = (this.phase + (speed / stride) * dt) % 1;

    const breath = 0.5 - 0.5 * Math.cos((this.t / A.breathSeconds) * Math.PI * 2);
    const moving = lerpPose(walkPose(this.phase), runPose(this.phase), this.gait);
    let ground = lerpPose(idlePose(breath), moving, this.moveW);
    ground = lerpPose(ground, crouchPose, this.crouch);
    const s = clamp(vy / A.vyMax, -1, 1);
    const airP = lerpPose(simpleAir(s), runAir(s), this.airGait);
    let final = lerpPose(ground, airP, this.air);
    this.guardW = approach(this.guardW, guard ? 1 : 0, 18, dt);
    this.hurtW = approach(this.hurtW, hurt ? 1 : 0, 22, dt);
    if (this.guardW > 0.01) final = lerpPose(final, GUARD, this.guardW);
    if (move) {                                                   // current pose -> windup -> strike -> back to the current pose
      const [w, a, r] = move.t;
      if (at < w) final = lerpPose(final, move.wind, smooth(0, w, at));
      else if (at < w + a) final = lerpPose(move.wind, move.hit, smooth(0, a * 0.7, at - w));
      else final = lerpPose(move.hit, final, smooth(0, r, at - w - a));
    }
    if (this.hurtW > 0.01) final = lerpPose(final, HURT, this.hurtW);
    return this.renderer.render(solvePose(final));
  }
}
