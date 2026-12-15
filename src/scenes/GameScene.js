import { GAME_WIDTH, GAME_HEIGHT, CHARACTER, STOCKS } from '../config.js';
import { STAGE, STAGES, DEFAULT_STAGE } from '../levels/arena.js';
import { Player } from '../entities/Player.js';
import { TouchControls } from '../input/TouchControls.js';
import { KeyboardControls } from '../input/KeyboardControls.js';

const FAR = 432;   // how far the decoration reaches past the 480 wide play area, each side (a multiple of the 24px tile)
const INK = 0x14121a;   // cartoon outline colour

/** Flat ground arena, fixed camera. The game fills the screen; the 480x270 play area sits bottom-centre. */
export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  preload() {
    this.load.image('title', 'assets/ui/title.png');
    for (const k of ['bg_chamber', 'wall_tile', 'ground_tile']) this.load.image(k, `assets/world/${k}.png`);
  }

  create() {
    const name = new URLSearchParams(location.search).get('stage');
    const st = STAGES[name] || STAGES[DEFAULT_STAGE];
    const gy = STAGE.groundY;

    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT, st.bg).setOrigin(0.5, 1).setDepth(-20);

    this.physics.world.setBounds(-1000, -1000, 3000, 3000);
    this.physics.world.setBoundsCollision(false, false, false, false);
    this.platforms = this.physics.add.staticGroup();

    // tile grid: seams at world x = 24k and y = 190 + 24k, so the walls, floor and background line up
    // ground: one slab of (shaded) tiles across the whole width, sunk into the bottom of the screen
    this.add.tileSprite(-FAR, gy, GAME_WIDTH + FAR * 2, 90, 'ground_tile').setOrigin(0, 0).setDepth(-5);
    this.addSolid(-FAR, gy, GAME_WIDTH + FAR * 2, 90);
    const g = this.add.graphics().setDepth(-4);
    g.fillStyle(INK).fillRect(-FAR, gy - 2, GAME_WIDTH + FAR * 2, 2);      // outline where the floor meets the room

    if (st.walls) {                         // closed room: the same white tiles all around the play area
      const wall = (x, y, w, h) => {
        const t = this.add.tileSprite(x, y, w, h, 'wall_tile').setOrigin(0, 0).setDepth(-6);
        t.tilePositionY = 2;                // seams land on y = 190 + 24k (-432 is a multiple of 24, 190 is 22 mod 24)
        this.addSolid(x, y, w, h);
      };
      wall(-FAR, -FAR, FAR, gy + FAR);                    // left
      wall(GAME_WIDTH, -FAR, FAR, gy + FAR);              // right
      wall(-FAR, -FAR, GAME_WIDTH + FAR * 2, FAR);        // ceiling
      g.fillRect(-2, 0, 2, gy - 2).fillRect(GAME_WIDTH, 0, 2, gy - 2).fillRect(-2, -2, GAME_WIDTH + 4, 2);   // outline on the inner edges
    }
    this.open = !st.walls;

    this.add.image(Math.floor((GAME_WIDTH - 35) / 2), 10, 'title').setOrigin(0, 0).setDepth(50);

    // --- player ---
    this.stocks = STOCKS;
    this.standY = gy - (CHARACTER.feetRow - CHARACTER.frame / 2) - 1;
    this.player = new Player(this, STAGE.spawns[0].x, this.standY);
    this.physics.add.collider(this.player, this.platforms);
    this.pips = [];
    this.drawStocks();

    this.touch = new TouchControls();      // own layer, own scale, drawn over the game
    this.keyboard = new KeyboardControls(this);

    this.layout();
    this.scale.on('resize', this.layout, this);
  }

  /** the screen can be bigger than 480x270: keep the play area bottom-centre */
  layout() {
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setScroll(-Math.floor((W - GAME_WIDTH) / 2), GAME_HEIGHT - H);
  }

  /** an invisible collision box (solid) */
  addSolid(x, y, w, h) {
    const r = this.add.rectangle(x, y, w, h, 0x000000, 0).setOrigin(0, 0);
    this.physics.add.existing(r, true);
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
