import { PLAYER, CHARACTER, UNITS, COMBAT } from '../config.js';
import { Combo } from '../combat/Combo.js';
import { MOVES } from '../combat/moves.js';
import { StickmanAnimator } from '../character/StickmanAnimator.js';
import { clamp } from '../character/Poses.js';

// stick push (0..1) -> target speed: first half of the stick walks, the rest ramps up to a run
const speedFor = (n) => {
  const w = 0.55;
  return n <= w ? (n / w) * PLAYER.walkSpeed : PLAYER.walkSpeed + ((n - w) / (1 - w)) * (PLAYER.runSpeed - PLAYER.walkSpeed);
};

/** The stickman. Reads only {moveX, jumpHeld, jumpPressed, hitPressed, guardHeld}; knows nothing about touch or keyboard. */
export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    const F = CHARACTER.frame;
    if (scene.textures.exists('stickman_live')) scene.textures.remove('stickman_live');   // scene rebuilt (screen resized)
    const tex = scene.textures.createCanvas('stickman_live', F, F);
    super(scene, x, y, 'stickman_live');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.tex = tex;
    this.animator = new StickmanAnimator({ size: F, scale: CHARACTER.scale, feetRow: CHARACTER.feetRow, thick: CHARACTER.thick, headMul: CHARACTER.headMul, cover: CHARACTER.cover });
    this.body.setSize(PLAYER.bodyW, PLAYER.bodyH).setOffset((F - PLAYER.bodyW) / 2, CHARACTER.feetRow - PLAYER.bodyH);
    this.body.setGravityY(PLAYER.gravity);
    this.setCollideWorldBounds(false);   // arena: leaving the blast zone costs a stock
    this.coyote = 0; this.buffered = 0; this.facing = 1; this.prevVy = 0;
    this.combo = new Combo(); this.move = null; this.moveT = 0; this.moveSpeed = 1; this.moveId = 0; this.hitBuf = 0; this.guarding = false; this.lunged = false;
  }

  step(inputs, dt) {
    let moveX = 0, moveY = 0, held = false, pressed = false, hitP = false, hitH = false, guardH = false;
    for (const c of inputs) {
      hitP = c.hitPressed || hitP; hitH = c.hitHeld || hitH; guardH = c.guardHeld || guardH;
      if (Math.abs(c.moveY || 0) > Math.abs(moveY)) moveY = c.moveY;
      if (Math.abs(c.moveX) > Math.abs(moveX)) moveX = c.moveX;
      held = held || c.jumpHeld;
      pressed = c.jumpPressed || pressed;
    }
    const b = this.body, onGround = b.blocked.down || b.touching.down;

    // --- punch / guard ---
    this.combo.update(dt);
    this.hitBuf = hitP || hitH ? 0.12 : this.hitBuf - dt;      // holding the button keeps hitting
    if (this.move) {
      this.moveT += dt;
      const [w, a, r] = this.move.t, T = (w + a + r) * this.moveSpeed;
      if (this.moveT >= T) this.move = null;
      else if (this.move.dive && onGround && this.moveAt > this.move.t[0] && this.moveAt < this.move.t[0] + this.move.t[1]) this.endActive();      // the dive kick stops when you land
    }
    this.guarding = guardH && !this.move;
    if (!this.move && !this.guarding && this.hitBuf > 0) {            // start a punch: random, but the chain decides what it can be
      const down = moveY > 0.5, up = moveY < -0.5;
      this.move = !onGround ? (down ? MOVES.dive : MOVES.airkick) : down ? MOVES.sweep : up ? MOVES.upkick : this.combo.next();     // stick direction picks the kick, otherwise random
      if (this.move.dive) this.setVelocity(this.facing * 70 * UNITS, 260 * UNITS);
      this.moveT = 0; this.moveSpeed = this.combo.speed; this.moveId++; this.hitBuf = 0; this.lunged = false;
    }
    this.moveAt = this.move ? this.moveT / this.moveSpeed : 0;         // time in the move at normal speed (what the pose uses)

    // --- horizontal: eased toward the target speed, never snapped ---
    const busy = this.move && onGround ? 0.3 : this.guarding && onGround ? COMBAT.guardMove : 1;
    const target = Math.sign(moveX) * speedFor(Math.abs(moveX)) * busy;
    const braking = Math.abs(target) < Math.abs(b.velocity.x) || Math.sign(target) !== Math.sign(b.velocity.x);
    const rate = onGround ? (braking ? PLAYER.brake : PLAYER.accel) : PLAYER.airAccel;
    const diff = target - b.velocity.x;
    this.setVelocityX(b.velocity.x + clamp(diff, -rate * dt, rate * dt));
    if (Math.abs(moveX) > 0.05 && !this.move) this.facing = Math.sign(moveX);
    this.setFlipX(this.facing < 0);

    // --- jump: coyote time + buffer, and a faster run = a higher jump ---
    this.coyote = onGround ? PLAYER.coyote : this.coyote - dt;
    this.buffered = pressed ? PLAYER.buffer : this.buffered - dt;
    if (this.buffered > 0 && this.coyote > 0) {
      const run = clamp(Math.abs(b.velocity.x) / PLAYER.runSpeed, 0, 1);
      this.setVelocityY(-(PLAYER.jumpSpeed + PLAYER.jumpRunBonus * run));
      this.buffered = 0; this.coyote = 0;
    }
    if (!held && b.velocity.y < -80 * UNITS) this.setVelocityY(b.velocity.y * (1 - (1 - PLAYER.jumpCut) * Math.min(1, dt * 14)));

    // --- animation ---
    const img = this.animator.update(dt, { speed: Math.abs(b.velocity.x), vy: b.velocity.y, onGround, move: this.move, at: this.moveAt, guard: this.guarding });
    this.tex.context.putImageData(img, 0, 0);
    this.tex.refresh();
  }

  /** the punch's hit area while its strike is on (null otherwise): { x, y, w, h } in world pixels */
  hitbox() {
    const m = this.move; if (!m) return null;
    const [w, a] = m.t;
    if (this.moveAt < w || this.moveAt >= w + a) return null;
    const hb = m.hitbox, feet = this.body.bottom, f = this.facing, x0 = this.x + f * hb.x0, x1 = this.x + f * hb.x1;
    if (!this.lunged) { this.lunged = true; this.setVelocityX(this.body.velocity.x + f * m.lunge); }
    return { x: Math.min(x0, x1), y: feet + hb.y0, w: Math.abs(x1 - x0), h: hb.y1 - hb.y0 };
  }

  /** skip to the recovery of the current move (the strike is over: landed on the ground, or bounced off a hit) */
  endActive() { if (this.move) this.moveT = Math.max(this.moveT, (this.move.t[0] + this.move.t[1]) * this.moveSpeed); }
}
