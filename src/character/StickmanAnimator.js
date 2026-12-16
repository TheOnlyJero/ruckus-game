import { idlePose, walkPose, runPose, crouchPose, simpleAir, runAir, lerpPose, smooth, approach, clamp, GUARD, HURT } from './Poses.js';
import { solvePose, StickmanRenderer } from './Rig.js';
import { UNITS } from '../config.js';
import { TentacleSet } from './Tentacles.js';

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
    this.tent = opts.shape && opts.shape.octo ? new TentacleSet() : null;      // OCTO: tentacles instead of legs
    this.t = 0; this.phase = 0;
    this.moveW = 0;      // 0 = standing .. 1 = moving
    this.gait = 0;       // 0 = walk .. 1 = run
    this.air = 0;        // 0 = on ground .. 1 = airborne
    this.airGait = 0;    // which jump look: 0 = simple, 1 = running leap
    this.crouch = 0;     // landing squash, fades out
    this.vyBefore = 0; this.wasGround = true;
    this.guardW = 0; this.hurtW = 0; this.hurtPose = HURT;   // 0..1: how far the guard / hurt look is blended in
  }

  /** move = { wind, hit, keys?, t:[windup, strike, recover] } (keys = optional poses between wind and hit) with `at` seconds into it, or null. guard = true while the guard is up. hurt = a pose from HURT_POSES while in hit-stun (or false). */
  update(dt, { speed, vy, onGround, move = null, at = 0, guard = false, hurt = false, world = null }) {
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
    if (hurt) this.hurtPose = hurt === true ? HURT : hurt;
    this.hurtW = approach(this.hurtW, hurt ? 1 : 0, 22, dt);
    if (this.guardW > 0.01) {                                      // guard: arms, lean and head always in the boxing stance; the legs keep walking / jumping
      const legsFollow = Math.max(this.moveW, this.air);          // standing = guard stance legs, moving or airborne = the normal legs (a bit shorter steps)
      const g = lerpPose(GUARD, { ...GUARD, leg: final.leg.map((l, i) => [GUARD.leg[i][0] + (l[0] * 0.75 - GUARD.leg[i][0]) * 1, GUARD.leg[i][1] + (l[1] - GUARD.leg[i][1]) * 1]), lift: final.lift * 0.5 }, legsFollow);
      final = lerpPose(final, g, this.guardW);
    }
    if (move) {                                                   // current pose -> windup -> strike -> back to the current pose
      const [w, a, r] = move.t;
      if (at < w) final = lerpPose(final, move.wind, smooth(0, w, at));
      else if (at < w + a) {                                      // strike: wind -> hit, or through the extra poses in move.keys (a throw: lift -> cock -> release -> follow-through)
        const ks = [move.wind, ...(move.keys || []), move.hit], p = clamp((at - w) / (a * 0.7), 0, 1) * (ks.length - 1), i = Math.min(Math.floor(p), ks.length - 2);
        final = lerpPose(ks[i], ks[i + 1], smooth(0, 1, p - i));
      }
      else final = lerpPose(move.hit, final, smooth(0, r, at - w - a));
    }
    if (this.hurtW > 0.01) final = lerpPose(final, this.hurtPose, this.hurtW);
    if (this.tent && world) {                                      // OCTO: the body hovers on a fixed height; the legs of the pose only steer the two lashing tentacles
      const J = solvePose({ ...final, leg: [[0, 0], [0, 0]] }), Jr = solvePose(final), dh = [J.hip[0] - Jr.hip[0], J.hip[1] - Jr.hip[1]];
      let ux = J.shoulder[0] - J.hip[0], uy = J.shoulder[1] - J.hip[1]; const len = Math.hypot(ux, uy) || 1; ux /= len; uy /= len;
      J.tent = this.tent.update(dt, { ...world, vy, hurt: this.hurtW > 0.3, moving: !!move, hip: J.hip, torso: [ux, uy], lashFoot: Jr.legs.map((l) => [l.foot[0] + dh[0], l.foot[1] + dh[1]]) });
      return this.renderer.render(J);
    }
    return this.renderer.render(solvePose(this.tent ? { ...final, leg: [[0, 0], [0, 0]] } : final));
  }
}
