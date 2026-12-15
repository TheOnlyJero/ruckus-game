import { PLAYER, CHARACTER, UNITS } from '../config.js';
import { StickmanAnimator } from '../character/StickmanAnimator.js';
import { clamp } from '../character/Poses.js';

// stick push (0..1) -> target speed: first half of the stick walks, the rest ramps up to a run
const speedFor = (n) => {
  const w = 0.55;
  return n <= w ? (n / w) * PLAYER.walkSpeed : PLAYER.walkSpeed + ((n - w) / (1 - w)) * (PLAYER.runSpeed - PLAYER.walkSpeed);
};

/** The stickman. Reads only {moveX, jumpHeld, jumpPressed}; knows nothing about touch or keyboard. */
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
  }

  step(inputs, dt) {
    let moveX = 0, held = false, pressed = false;
    for (const c of inputs) {
      if (Math.abs(c.moveX) > Math.abs(moveX)) moveX = c.moveX;
      held = held || c.jumpHeld;
      pressed = c.jumpPressed || pressed;
    }
    const b = this.body, onGround = b.blocked.down || b.touching.down;

    // --- horizontal: eased toward the target speed, never snapped ---
    const target = Math.sign(moveX) * speedFor(Math.abs(moveX));
    const braking = Math.abs(target) < Math.abs(b.velocity.x) || Math.sign(target) !== Math.sign(b.velocity.x);
    const rate = onGround ? (braking ? PLAYER.brake : PLAYER.accel) : PLAYER.airAccel;
    const diff = target - b.velocity.x;
    this.setVelocityX(b.velocity.x + clamp(diff, -rate * dt, rate * dt));
    if (Math.abs(moveX) > 0.05) this.facing = Math.sign(moveX);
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
    const img = this.animator.update(dt, { speed: Math.abs(b.velocity.x), vy: b.velocity.y, onGround });
    this.tex.context.putImageData(img, 0, 0);
    this.tex.refresh();
  }
}
