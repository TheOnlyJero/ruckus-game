import { CHARACTER, STOCKS, UNITS } from '../config.js';
import { FLOOR_H, BLAST, STAGES, DEFAULT_STAGE } from '../levels/arena.js';
import { buildDesert, HORIZON_ABOVE_BOTTOM } from '../levels/desert.js';
import { buildScorched, makeScorchedFire } from '../levels/scorched.js';
import { Clouds, CLOUD_KEYS } from '../levels/clouds.js';
import { Player } from '../entities/Player.js';
import { Dummy } from '../entities/Dummy.js';
import { pixelText } from '../ui/PixelText.js';
import { TouchControls } from '../input/TouchControls.js';
import { KeyboardControls } from '../input/KeyboardControls.js';

const FX_NAMES = ['small', 'big', 'slash', 'block'];      // hit effect sprites, see tools/fx/make_hit_fx.py
const INK = 0x14121a;   // cartoon outline colour
const T = 24;           // tile size

/** The arena is the whole screen: a closed white-tile room built to the game size. Fixed camera. */
export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  preload() {
    this.load.image('title', 'assets/ui/title.png');
    for (const k of ['wall_tile', 'ground_tile']) this.load.image(k, `assets/world/${k}.png`);
    for (const n of FX_NAMES) for (let i = 0; i < 3; i++) this.load.image(`fx_${n}_${i}`, `assets/fx/fx_${n}_${i}.png`);
    for (const k of CLOUD_KEYS) this.load.image('cloud_' + k, `assets/world/clouds/cloud_${k}.png`);
  }

  create() {
    const name = new URLSearchParams(location.search).get('stage');
    const st = STAGES[name] || STAGES[DEFAULT_STAGE];
    const W = this.scale.width, H = this.scale.height;
    const gy = H - (st.floorFrac ? Math.round(H * st.floorFrac) : FLOOR_H);    // ground top (the line you stand on)
    this.arena = { w: W, h: H, gy };
    this.clouds = null; this.fire = null;
    this.cameras.main.setScroll(0, 0);

    this.physics.world.setBounds(-1000, -1000, W + 2000, H + 2000);
    this.physics.world.setBoundsCollision(false, false, false, false);
    this.platforms = this.physics.add.staticGroup();

    if (st.look === 'painted') {
      // the whole stage is drawn by code at exactly the screen's size: no mirroring, nothing extra to see. The ground is part
      // of the picture (no ground line); the floor itself is just an invisible solid.
      const key = 'stage_live';
      if (this.textures.exists(key)) this.textures.remove(key);
      const tex = this.textures.createCanvas(key, W, H);
      const build = st.art === 'scorched' ? buildScorched : buildDesert;
      P.blit(build(W, H, gy, { sky: !st.clouds }), tex.getContext(), 0, 0); tex.refresh();
      this.add.image(0, 0, key).setOrigin(0, 0).setDepth(-20);
      if (st.clouds) {
        // clouds float between the sky and the mountains, so the scenery is drawn without its sky and the sky goes behind
        const skyKey = 'sky_live';
        if (this.textures.exists(skyKey)) this.textures.remove(skyKey);
        const sk = this.textures.createCanvas(skyKey, W, H);
        P.blit(build(W, H, gy), sk.getContext(), 0, 0); sk.refresh();
        this.add.image(0, 0, skyKey).setOrigin(0, 0).setDepth(-22);
        this.clouds = new Clouds(this, W, H - HORIZON_ABOVE_BOTTOM, -21, st.cloudTint ?? null);
      }
      if (st.art === 'scorched') {
        // the fire is the one animated part: redrawn ~12 times a second onto its own clear layer in front of the scenery
        const fk = 'fire_live';
        if (this.textures.exists(fk)) this.textures.remove(fk);
        const ft = this.textures.createCanvas(fk, W, H);
        this.add.image(0, 0, fk).setOrigin(0, 0).setDepth(-19);
        this.fire = { tex: ft, buf: new P.Buf(W, H), maker: makeScorchedFire(W, H), acc: 1, t: 0 };
      }
      this.addSolid(-300, gy, W + 600, H - gy + 40);        // runs past the edges so you walk off the side (and lose a stock) instead of dropping
    } else {
      // back wall: white tiles over the whole view. Tile seams land on y = gy + 24k, matching the floor.
      const back = this.add.tileSprite(0, 0, W, gy, 'wall_tile').setOrigin(0, 0).setDepth(-20);
      back.tilePositionY = ((-gy % T) + T) % T;

      // floor: same tiles, shaded, with an outline where it meets the room
      this.add.tileSprite(0, gy, W, FLOOR_H, 'ground_tile').setOrigin(0, 0).setDepth(-5);
      this.add.rectangle(0, gy - 2, W, 2, INK).setOrigin(0, 0).setDepth(-4);
      this.addSolid(0, gy, W, FLOOR_H + 40);
    }

    if (st.walls) {                         // closed room: solid walls and ceiling right at the edges of the screen
      this.addSolid(-40, -40, 40, H + 80);                // left
      this.addSolid(W, -40, 40, H + 80);                  // right
      this.addSolid(-40, -40, W + 80, 40);                // ceiling
    }
    this.open = !st.walls;

    this.add.image(Math.floor((W - 35) / 2), 10, 'title').setOrigin(0, 0).setDepth(50);

    // --- player ---
    this.stocks = STOCKS;
    this.standY = gy - (CHARACTER.feetRow - CHARACTER.frame / 2) - 1;
    this.player = new Player(this, Math.floor(W / 2) - 80, this.standY);
    this.physics.add.collider(this.player, this.platforms);
    this.dummy = new Dummy(this, Math.floor(W / 2) + 90, this.standY);
    this.physics.add.collider(this.dummy, this.platforms);
    this.lastCombo = 0;
    this.pips = [];
    this.drawStocks();

    this.touch = this.game.touch || (this.game.touch = new TouchControls());   // own layer, own scale, drawn over the game (made once, kept across rebuilds)
    this.keyboard = new KeyboardControls(this);

    // the screen size changed (rotation, resize): rebuild the room to the new size
    this.scale.once('resize', () => this.scene.restart());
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
    if (this.clouds) this.clouds.update(dt);
    if (this.fire) {
      const f = this.fire; f.t += dt * 5.5; f.acc += dt;
      if (f.acc >= 1 / 12) { f.acc = 0; f.buf.px.fill(0); f.maker.draw(f.buf, f.t); P.blit(f.buf, f.tex.getContext(), 0, 0); f.tex.refresh(); }
    }
    this.player.step([this.touch, this.keyboard], dt);

    const { w, h } = this.arena, p = this.player, d = this.dummy;
    this.fight(p, d);
    d.update(dt, p.x);
    if (p.combo.count !== this.lastCombo) { this.lastCombo = p.combo.count; d.showCombo(p.combo.count); }
    if (p.x < -BLAST || p.x > w + BLAST || p.y < -BLAST - 50 || p.y > h + BLAST) this.knockedOut();
    if (d.x < -BLAST || d.x > w + BLAST || d.y < -BLAST - 50 || d.y > h + BLAST) { d.reset(Math.floor(w / 2) + 90, 20); this.cameras.main.shake(120, 0.004); }
  }

  /** player's punch vs the dummy */
  fight(p, d) {
    const hb = p.hitbox();
    if (!hb || d.lastHit === p.moveId) return;
    const b = d.body;
    if (hb.x > b.right || hb.x + hb.w < b.left || hb.y > b.bottom || hb.y + hb.h < b.top) return;
    const m = p.move, dir = p.facing, mul = p.combo.damageMul;
    const res = d.receive({ id: p.moveId, dmg: m.dmg * mul, dir, knock: m.knock, reaction: m.reaction });
    const px = Math.round(dir > 0 ? b.left : b.right), py = Math.round((hb.y + hb.h / 2));
    if (res === 'hit') {
      p.combo.landed();
      const big = m.fx === 'big' || p.combo.count >= 4;
      this.fx(big ? 'big' : m.fx, px, py, dir);
      if (m.dive) { p.setVelocityY(-230 * UNITS); p.endActive(); }        // the dive kick bounces you back up off the hit
      this.spark(px, py, [[255, 226, 96], [255, 150, 50]], 3 + Math.min(4, p.combo.count));
      if (m.fx === 'big' || p.combo.count >= 4) this.cameras.main.shake(90, 0.003 + 0.0006 * Math.min(6, p.combo.count));
    } else {
      p.combo.blocked();
      this.fx('block', px, py, dir);
    }
  }

  /** manga-style impact burst: 3 frames (grow, peak, break up) at the hit point. 'slash' points the way the punch went. */
  fx(name, x, y, dir) {
    const img = this.add.image(x, y, `fx_${name}_0`).setDepth(72);
    if (name === 'slash') { img.setOrigin(dir > 0 ? 0.75 : 0.25, 0.5); img.setFlipX(dir < 0); }
    const seq = [[1, 70], [2, 80]];
    let t = 0; for (const [f, ms] of seq) { t += ms; this.time.delayedCall(t - ms + (f === 1 ? 50 : 0), () => img.setTexture(`fx_${name}_${f}`)); }
    this.time.delayedCall(50 + 70 + 80, () => img.destroy());
  }

  /** little burst of square sparks */
  spark(x, y, cols, n) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6, d = 7 + Math.random() * 9, c = cols[i % cols.length];
      const r = this.add.rectangle(x, y, 2, 2, (c[0] << 16) | (c[1] << 8) | c[2]).setDepth(70);
      this.tweens.add({ targets: r, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, duration: 170, onComplete: () => r.destroy() });
    }
  }

  knockedOut() {
    this.stocks = this.stocks > 1 ? this.stocks - 1 : STOCKS;      // (back to full for now; real match rules come with combat)
    this.drawStocks();
    this.player.setPosition(Math.floor(this.arena.w / 2), 10);
    this.player.setVelocity(0, 0);
  }
}
