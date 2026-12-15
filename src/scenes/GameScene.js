import { GAME_WIDTH, GAME_HEIGHT, FLOOR_Y, CHARACTER, FALL_LIMIT } from '../config.js';
import { LEVEL } from '../levels/testLevel.js';
import { Player } from '../entities/Player.js';
import { TouchControls } from '../input/TouchControls.js';
import { KeyboardControls } from '../input/KeyboardControls.js';

const GROUND = 0x5b6b7a, EDGE = 0x3b4753;

export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  preload() {
    this.load.image('stick_base', 'assets/ui/stick_base.png');
    this.load.image('stick_knob', 'assets/ui/stick_knob.png');
    this.load.spritesheet('btn', 'assets/ui/btn.png', { frameWidth: 33, frameHeight: 33 });
    this.load.image('title', 'assets/ui/title.png');
    this.load.image('hills_far', 'assets/world/hills_far.png');
    this.load.image('hills_near', 'assets/world/hills_near.png');
  }

  create() {
    // --- parallax hills: fixed to the screen, their texture slides slower than the camera ---
    this.far = this.add.tileSprite(0, FLOOR_Y, GAME_WIDTH, 110, 'hills_far').setOrigin(0, 1).setScrollFactor(0).setDepth(-20);
    this.near = this.add.tileSprite(0, FLOOR_Y, GAME_WIDTH, 80, 'hills_near').setOrigin(0, 1).setScrollFactor(0).setDepth(-10);

    // dark void under the floor line, so pits read as pits
    this.add.rectangle(0, FLOOR_Y, GAME_WIDTH, GAME_HEIGHT - FLOOR_Y, 0x232636).setOrigin(0, 0).setScrollFactor(0).setDepth(-5);

    // --- level ---
    this.physics.world.setBounds(0, 0, LEVEL.width, GAME_HEIGHT);
    this.physics.world.setBoundsCollision(true, true, true, false); // no floor at the bottom: pits are real
    this.platforms = this.physics.add.staticGroup();
    for (const [x, w] of LEVEL.floors) this.addBlock(x, FLOOR_Y, w, GAME_HEIGHT - FLOOR_Y);
    for (const [x, h, w] of LEVEL.platforms) this.addBlock(x, FLOOR_Y - h, w, 8, true);

    this.add.image(Math.floor((GAME_WIDTH - 35) / 2), 12, 'title').setOrigin(0, 0).setScrollFactor(0);

    // --- player ---
    this.spawn = { x: LEVEL.spawn, y: FLOOR_Y - CHARACTER.feetRow + CHARACTER.frame / 2 - 6 };
    this.player = new Player(this, this.spawn.x, this.spawn.y);
    this.safe = { ...this.spawn }; this.safeTimer = 0;
    this.physics.add.collider(this.player, this.platforms);

    // --- camera: follows with a little look-ahead; sprites are pixel-snapped by roundPixels ---
    const cam = this.cameras.main;
    cam.setBounds(0, 0, LEVEL.width, GAME_HEIGHT);
    cam.startFollow(this.player, true, 0.12, 0.12);
    this.lookAhead = 0;

    this.touch = new TouchControls(this);
    this.keyboard = new KeyboardControls(this);
  }

  /** oneWay: solid only from above, so he can jump up through it and land on top */
  addBlock(x, y, w, h, oneWay = false) {
    const r = this.add.rectangle(x, y, w, h, GROUND).setOrigin(0, 0);
    this.add.rectangle(x, y, w, 2, EDGE).setOrigin(0, 0);
    this.physics.add.existing(r, true);
    if (oneWay) Object.assign(r.body.checkCollision, { down: false, left: false, right: false });
    this.platforms.add(r);
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    this.keyboard.update(dt);
    this.player.step([this.touch, this.keyboard], dt);

    // look a little way ahead of where he is facing, eased
    const want = Math.abs(this.player.body.velocity.x) > 20 ? this.player.facing * 36 : 0;
    this.lookAhead += (want - this.lookAhead) * (1 - Math.exp(-3 * dt));
    this.cameras.main.setFollowOffset(-Math.round(this.lookAhead), 0);

    // parallax: whole pixels only
    const sx = this.cameras.main.scrollX;
    this.far.tilePositionX = Math.floor(sx * 0.25);
    this.near.tilePositionX = Math.floor(sx * 0.5);

    // remember the last safe spot; respawn if he falls into a pit
    const b = this.player.body;
    this.safeTimer -= dt;
    if (b.blocked.down && this.safeTimer <= 0) { this.safe = { x: this.player.x, y: this.player.y }; this.safeTimer = 0.4; }
    if (this.player.y > GAME_HEIGHT + FALL_LIMIT) {
      this.player.setPosition(this.safe.x, this.safe.y - 4);
      this.player.setVelocity(0, 0);
    }
  }
}
