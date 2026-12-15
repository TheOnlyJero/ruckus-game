import { GAME_WIDTH, GAME_HEIGHT, FLOOR_Y, CHARACTER } from '../config.js';
import { Player } from '../entities/Player.js';
import { TouchControls } from '../input/TouchControls.js';
import { KeyboardControls } from '../input/KeyboardControls.js';

export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  preload() {
    this.load.image('stick_base', 'assets/ui/stick_base.png');
    this.load.image('stick_knob', 'assets/ui/stick_knob.png');
    this.load.spritesheet('btn', 'assets/ui/btn.png', { frameWidth: 33, frameHeight: 33 });
    this.load.image('title', 'assets/ui/title.png');
  }

  create() {
    // Test level: floor + two platforms (flat colour for now, real art later)
    this.platforms = this.physics.add.staticGroup();
    this.addBlock(0, FLOOR_Y, GAME_WIDTH, GAME_HEIGHT - FLOOR_Y, 0x5b6b7a, 0x3b4753);
    this.addBlock(310, FLOOR_Y - 37, 84, 8, 0x5b6b7a, 0x3b4753);
    this.addBlock(100, FLOOR_Y - 76, 84, 8, 0x5b6b7a, 0x3b4753);

    this.add.image(Math.floor((GAME_WIDTH - 35) / 2), 12, 'title').setOrigin(0, 0);

    // spawn a little above the floor and let gravity set him down
    this.player = new Player(this, GAME_WIDTH / 2, FLOOR_Y - CHARACTER.feetRow + CHARACTER.frame / 2 - 6);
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

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    this.keyboard.update(dt);
    this.player.step([this.touch, this.keyboard], dt);
  }
}
