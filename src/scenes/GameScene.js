import { GAME_WIDTH, GAME_HEIGHT, CHARACTER_FRAME, FLOOR_Y, CONTROL_STYLES } from '../config.js';
import { Player } from '../entities/Player.js';
import { TouchControls } from '../input/TouchControls.js';
import { KeyboardControls } from '../input/KeyboardControls.js';

const loadStyle = () => { try { return localStorage.getItem('ruckus.controlStyle'); } catch (e) { return null; } };
const saveStyle = (s) => { try { localStorage.setItem('ruckus.controlStyle', s); } catch (e) { /* storage can be blocked */ } };

export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  preload() {
    this.load.spritesheet('stickman_idle', 'assets/character/stickman_idle.png', { frameWidth: CHARACTER_FRAME, frameHeight: CHARACTER_FRAME });
    for (const s of CONTROL_STYLES) {
      this.load.image(`stick_base_${s}`, `assets/ui/stick_base_${s}.png`);
      this.load.image(`stick_knob_${s}`, `assets/ui/stick_knob_${s}.png`);
      this.load.spritesheet(`btn_${s}`, `assets/ui/btn_${s}.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.spritesheet('style_btn', 'assets/ui/style_btn.png', { frameWidth: 20, frameHeight: 13 });
    this.load.image('title', 'assets/ui/title.png');
  }

  create() {
    // Test level: floor + two platforms (flat colour for now, real art later)
    this.platforms = this.physics.add.staticGroup();
    this.addBlock(0, FLOOR_Y, GAME_WIDTH, GAME_HEIGHT - FLOOR_Y, 0x5b6b7a, 0x3b4753);
    this.addBlock(200, FLOOR_Y - 34, 56, 6, 0x5b6b7a, 0x3b4753);
    this.addBlock(70, FLOOR_Y - 62, 56, 6, 0x5b6b7a, 0x3b4753);

    this.add.image(GAME_WIDTH / 2, 12, 'title').setOrigin(0.5, 0);

    this.anims.create({
      key: 'stickman_idle',
      frames: this.anims.generateFrameNumbers('stickman_idle', { start: 0, end: 5 }),
      frameRate: 4, repeat: -1,
    });

    // sprite centre is 32px above the frame bottom; the body bottom is at frame y=61
    this.player = new Player(this, GAME_WIDTH / 2, FLOOR_Y - 29);
    this.physics.add.collider(this.player, this.platforms);

    this.style = CONTROL_STYLES.includes(loadStyle()) ? loadStyle() : 'a';
    this.touch = new TouchControls(this, this.style);
    this.keyboard = new KeyboardControls(this);

    // small button, top right: tap to cycle joystick style
    this.styleBtn = this.add.sprite(GAME_WIDTH - 12, 8, 'style_btn', CONTROL_STYLES.indexOf(this.style))
      .setOrigin(1, 0).setDepth(1001).setInteractive();
    this.styleBtn.on('pointerdown', (p, lx, ly, ev) => {
      ev.stopPropagation();
      this.style = CONTROL_STYLES[(CONTROL_STYLES.indexOf(this.style) + 1) % CONTROL_STYLES.length];
      saveStyle(this.style);
      this.touch.setStyle(this.style);
      this.styleBtn.setFrame(CONTROL_STYLES.indexOf(this.style));
    });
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
