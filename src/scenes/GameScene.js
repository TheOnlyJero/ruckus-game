import { GAME_WIDTH, GAME_HEIGHT, CHARACTER_FRAME, CHARACTER_SCALE } from '../config.js';

export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  preload() {
    this.load.spritesheet('stickman_idle', 'assets/character/stickman_idle.png', {
      frameWidth: CHARACTER_FRAME,
      frameHeight: CHARACTER_FRAME,
    });
  }

  create() {
    // Test floor
    const floorY = GAME_HEIGHT - 60;
    this.add.rectangle(GAME_WIDTH / 2, floorY + 30, GAME_WIDTH, 60, 0x5b6b7a);
    this.add.rectangle(GAME_WIDTH / 2, floorY + 1, GAME_WIDTH, 2, 0x3b4753);

    // Breathing idle: 6 frames, 250 ms each
    this.anims.create({
      key: 'stickman_idle',
      frames: this.anims.generateFrameNumbers('stickman_idle', { start: 0, end: 5 }),
      frameRate: 4,
      repeat: -1,
    });

    // The feet sit at y=60 of the 64px frame, so anchor there to stand exactly on the floor.
    this.player = this.add
      .sprite(GAME_WIDTH / 2, floorY, 'stickman_idle')
      .setOrigin(0.5, 61 / CHARACTER_FRAME)
      .setScale(CHARACTER_SCALE);
    this.player.play('stickman_idle');

    this.add.text(GAME_WIDTH / 2, 24, 'RUCKUS', {
      fontFamily: 'monospace', fontSize: '28px', color: '#1c2030',
    }).setOrigin(0.5, 0);
  }
}
