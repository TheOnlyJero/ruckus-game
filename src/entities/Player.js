import { PLAYER } from '../config.js';

/** The stickman. Knows nothing about touch or keyboard: it only reads {moveX, jumpHeld, jumpPressed}. */
export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'stickman_idle', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setSize(PLAYER.bodyW, PLAYER.bodyH).setOffset(PLAYER.offsetX, PLAYER.offsetY);
    this.body.setGravityY(PLAYER.gravity);
    this.setCollideWorldBounds(true);
    this.play('stickman_idle');
  }

  /** inputs: array of control objects; their values are combined so touch and keyboard both work */
  step(inputs) {
    let moveX = 0, held = false, pressed = false;
    for (const c of inputs) {
      if (Math.abs(c.moveX) > Math.abs(moveX)) moveX = c.moveX;
      held = held || c.jumpHeld;
      pressed = c.jumpPressed || pressed;
    }
    this.setVelocityX(Math.round(moveX * PLAYER.speed));
    if (moveX !== 0) this.setFlipX(moveX < 0);

    const onGround = this.body.blocked.down || this.body.touching.down;
    if (pressed && onGround) this.setVelocityY(-PLAYER.jumpSpeed);
    if (!held && this.body.velocity.y < -80) this.setVelocityY(this.body.velocity.y * 0.5); // short hop on early release
  }
}
