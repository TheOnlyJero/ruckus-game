import { GAME_WIDTH, GAME_HEIGHT, CHARACTER_FRAME, FLOOR_Y } from '../config.js';
import { Player } from '../entities/Player.js';
import { TouchControls } from '../input/TouchControls.js';
import { KeyboardControls } from '../input/KeyboardControls.js';

export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  preload() {
    this.load.spritesheet('stickman_idle', 'assets/character/stickman_idle.png', { frameWidth: CHARACTER_FRAME, frameHeight: CHARACTER_FRAME });
    this.load.image('stick_base', 'assets/ui/stick_base.png');
    this.load.image('stick_knob', 'assets/ui/stick_knob.png');
    this.load.spritesheet('btn', 'assets/ui/btn.png', { frameWidth: 33, frameHeight: 33 });
    this.load.image('title', 'assets/ui/title.png');
  }

  create() {
    // Test level: floor + two platforms (flat colour for now, real art later)
    this.platforms = this.physics.add.staticGroup();
    this.addBlock(0, FLOOR_Y, GAME_WIDTH, GAME_HEIGHT - FLOOR_Y, 0x5b6b7a, 0x3b4753);
    this.addBlock(200, FLOOR_Y - 34, 56, 6, 0x5b6b7a, 0x3b4753);
    this.addBlock(70, FLOOR_Y - 62, 56, 6, 0x5b6b7a, 0x3b4753);

    this.add.image(Math.floor((GAME_WIDTH - 35) / 2), 12, 'title').setOrigin(0, 0);

    this.anims.create({
      key: 'stickman_idle',
      frames: this.anims.generateFrameNumbers('stickman_idle', { start: 0, end: 5 }),
      frameRate: 4, repeat: -1,
    });

    // sprite centre is 32px above the frame bottom; the body bottom is at frame y=61
    this.player = new Player(this, GAME_WIDTH / 2, FLOOR_Y - 29);
    this.physics.add.collider(this.player, this.platforms);

    this.touch = new TouchControls(this);
    this.keyboard = new KeyboardControls(this);
  }

  addBlock(x, y, w, h, fill, edge) {
    const r = this.add.rectangle(x, y, w, h, fill).setOrigin(0, 0);
    this.add.rectangle(x, y, w, 2, edge).setOrigin(0, 0);
    this.physics.add.existing(r, true);
    this.platforms.add(r);
  }

  update() {
    this.player.step([this.touch, this.keyboard]);
  }
}
