import { GAME_WIDTH, GAME_HEIGHT, CHARACTER, STOCKS } from '../config.js';
import { STAGE } from '../levels/arena.js';
import { Player } from '../entities/Player.js';
import { TouchControls } from '../input/TouchControls.js';
import { KeyboardControls } from '../input/KeyboardControls.js';

/** Smash-style arena: one fixed screen, a floating stage, blast zones all around. */
export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  preload() {
    this.load.image('title', 'assets/ui/title.png');
    this.load.image('bg', 'assets/world/bg_volcano.png');
    this.load.image('stage_main', 'assets/world/stage_main.png');
    this.load.image('stage_plat', 'assets/world/stage_plat.png');
  }

  create() {
    this.add.image(0, 0, 'bg').setOrigin(0, 0).setDepth(-20);

    // no world walls: the only edges are the blast zones
    this.physics.world.setBounds(-1000, -1000, 3000, 3000);
    this.physics.world.setBoundsCollision(false, false, false, false);
    this.platforms = this.physics.add.staticGroup();

    const m = STAGE.main;
    this.add.image(m.x, m.y, 'stage_main').setOrigin(0, 0).setDepth(-5);
    this.addSolid(m.x + 3, m.y, m.w - 6, m.solidH, false);
    for (const p of STAGE.platforms) {
      this.add.image(p.x, p.y, 'stage_plat').setOrigin(0, 0).setDepth(-5);
      this.addSolid(p.x, p.y, p.w, 8, true);
    }

    this.add.image(Math.floor((GAME_WIDTH - 35) / 2), 10, 'title').setOrigin(0, 0).setDepth(50);

    // --- player ---
    this.stocks = STOCKS;
    const feet = CHARACTER.feetRow - CHARACTER.frame / 2;           // sprite centre -> feet
    this.standY = STAGE.main.y - feet - 1;
    this.player = new Player(this, STAGE.spawns[0].x, this.standY);
    this.physics.add.collider(this.player, this.platforms);
    this.pips = [];
    this.drawStocks();

    this.touch = new TouchControls();      // own layer, own scale (see TouchControls.js)
    this.keyboard = new KeyboardControls(this);
  }

  /** an invisible collision box. oneWay: solid only from above */
  addSolid(x, y, w, h, oneWay) {
    const r = this.add.rectangle(x, y, w, h, 0x000000, 0).setOrigin(0, 0);
    this.physics.add.existing(r, true);
    if (oneWay) Object.assign(r.body.checkCollision, { down: false, left: false, right: false });
    this.platforms.add(r);
  }

  drawStocks() {
    this.pips.forEach((p) => p.destroy()); this.pips = [];
    for (let i = 0; i < this.stocks; i++) {
      this.pips.push(this.add.rectangle(8 + i * 9, 8, 6, 6, 0xf4f6fa).setOrigin(0, 0).setStrokeStyle(1, 0x16171f).setDepth(60));
    }
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    this.keyboard.update(dt);
    this.player.step([this.touch, this.keyboard], dt);

    const B = STAGE.blast, p = this.player;
    if (p.x < B.left || p.x > B.right || p.y < B.top || p.y > B.bottom) this.knockedOut();
  }

  knockedOut() {
    this.stocks = this.stocks > 1 ? this.stocks - 1 : STOCKS;      // (back to full for now; real match rules come with combat)
    this.drawStocks();
    this.player.setPosition(STAGE.respawn.x, STAGE.respawn.y);
    this.player.setVelocity(0, 0);
  }
}
