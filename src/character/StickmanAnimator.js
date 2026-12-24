import { idlePose, floatIdle, walkPose, runPose, crouchPose, simpleAir, runAir, lerpPose, smooth, approach, clamp, GUARD, HURT } from './Poses.js';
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
    this.t = 0; this.phase = 0;
    this.moveW = 0;      // 0 = standing .. 1 = moving
    this.gait = 0;       // 0 = walk .. 1 = run
    this.air = 0;        // 0 = on ground .. 1 = airborne
    this.airGait = 0;    // which jump look: 0 = simple, 1 = running leap
    this.crouch = 0;     // landing squash, fades out
    this.vyBefore = 0; this.wasGround = true;
    this.guardW = 0; this.hurtW = 0; this.hurtPose = HURT;   // 0..1: how far the guard / hurt look is blended in
  }

  /** OCTO's tentacles, or null for everyone else. Decided from the renderer's CURRENT shape every time (the lobby swaps the shape when you pick another fighter), never remembered from before */
  get tent() { const sp = this.renderer.shape; if (!sp || !sp.octo) return null; return this._tent || (this._tent = new TentacleSet()); }
  /** OCTO's own body motion on top of the stick's: a slow weaving float when still, a forward-leaning glide when moving (the torso undulates with the tentacle wave, the arms trail behind) */
  octoBody(p, speed) {
    const t = this.t, mv = this.moveW, g = this.gait, ph = this.phase * Math.PI * 2;
    const idle = { ...p, lean: 0.07 * Math.sin(t * 1.3), headLean: -0.06 * Math.sin(t * 1.3 + 0.4), headPitch: 0.1 * Math.sin(t * 2.1), rise: 1.6 + 2.4 * (0.5 + 0.5 * Math.sin(t * 2.2)), dx: 0.4 * Math.sin(t * 1.3),
      arm: [[-0.25 + 0.3 * Math.sin(t * 2.1), 0.7 + 0.35 * Math.sin(t * 2.7)], [0.4 + 0.25 * Math.sin(t * 1.7 + 1), -0.6 + 0.3 * Math.sin(t * 2.3)]] };
    const run = { ...p, lean: 0.22 + 0.2 * g + 0.08 * Math.sin(ph * 2), headLean: -0.1 - 0.08 * g, rise: 1 + 1.4 * Math.sin(ph * 2 + 1) * 0.5, dx: 1.5 * g, lift: 1.2 * g * (0.5 + 0.5 * Math.sin(ph * 2)),
      arm: [[-1.0 - 0.5 * g + 0.25 * Math.sin(ph * 2), 0.5 + 0.4 * g], [-0.7 - 0.4 * g + 0.25 * Math.sin(ph * 2 + 1.5), 0.4]] };
    return lerpPose(idle, run, mv);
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
    let ground = lerpPose(this.floatIdle ? floatIdle(breath, this.t) : idlePose(breath), moving, this.moveW);      // (floatIdle: the ANGEL hovers when he stands)
    ground = lerpPose(ground, crouchPose, this.crouch);
    if (this.tent) ground = this.octoBody(ground, speed);                    // OCTO does not walk like the stick: he floats, weaves and trails his arms
    const s = clamp(vy / A.vyMax, -1, 1);
    let airP = lerpPose(simpleAir(s), runAir(s), this.airGait);
    if (this.tent) airP = { ...airP, lean: 0.06 + 0.1 * s, headLean: -0.05, arm: [[2.7 - 0.5 * s, 0.5 + 0.2 * Math.sin(this.t * 9)], [2.3 - 0.4 * s, 0.4]] };      // OCTO in the air: arms up and out, the tentacles stream behind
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
    if (this.drunk) {                                             // DRUNKEN style: he never stands quite still
      const k = (1 - this.hurtW) * (1 - 0.7 * this.guardW) * (move ? 0.35 : 1), t = this.t, w = 1 - 0.5 * this.moveW; final = { ...final, lean: final.lean + k * w * (0.2 * Math.sin(t * 2.1) + 0.08 * Math.sin(t * 3.7)), headLean: final.headLean - k * (0.22 * Math.sin(t * 2.1 + 0.8)), dx: final.dx + k * w * 1.6 * Math.sin(t * 2.1 + 0.3) };
    }
    if (this.hurtW > 0.01) final = lerpPose(final, this.hurtPose, this.hurtW);
    { const k = this.hurtW * this.air, r = this.t; if (k > 0.05) final = { ...final, lean: final.lean + k * 0.35 * Math.sin(r * 9), arm: final.arm.map((q, i) => [q[0] + k * 1.1 * Math.sin(r * 15 + i * 2.4), q[1] + k * 0.7 * Math.sin(r * 19 + i)]), leg: final.leg.map((q, i) => [q[0] + k * 0.75 * Math.sin(r * 13 + i * 2.9 + 1), q[1] + k * 0.6 * Math.abs(Math.sin(r * 11 + i))]) }; }      // sent flying: arms and legs go everywhere
    this.puddle = approach(this.puddle || 0, this.melt ? 1 : 0, 24, dt); this.renderer.puddle = this.puddle > 0.02 ? this.puddle : 0; this.renderer.inkGround = onGround;
    if (this.floatIdle) {      // the ANGEL hovers only while he stands: walking, jumping, guarding, attacking and being hit put him back on the floor
      const want = (1 - this.moveW) * (1 - this.air) * (1 - this.guardW) * (1 - this.hurtW) * (move ? 0 : 1);
      this.hover = approach(this.hover || 0, want, 7, dt);
      final = { ...final, lift: final.lift + this.hover * (9 + 2.2 * Math.sin(this.t * 2.2)) };
    }
    if (this.tent && world) {                                      // OCTO: the body hovers on a fixed height; the legs of the pose only steer the two lashing tentacles
      const J = solvePose({ ...final, leg: [[0, 0], [0, 0]] });
      let ux = J.shoulder[0] - J.hip[0], uy = J.shoulder[1] - J.hip[1]; const len = Math.hypot(ux, uy) || 1; ux /= len; uy /= len;
      J.tent = this.tent.update(dt, { ...world, vy, hurt: this.hurtW > 0.3, move, at, hip: J.hip, torso: [ux, uy] });
      return this.renderer.render(J);
    }
    return this.renderer.render(solvePose(this.tent ? { ...final, leg: [[0, 0], [0, 0]] } : final));
  }
}
