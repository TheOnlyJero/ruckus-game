/**
 * SKYFORGE, inside a normal match (GameScene makes one when the address has ?skyforge, the way the Horde has its own controller).
 * BUILD: the match is held at its start, the player places parts. Then the ordinary Match runs: READY, FIGHT, one life each.
 * Not here yet: the draft, traps and summons, rounds and points, online. See docs/SKYFORGE.md.
 */
import { PARTS, RARITY, CELL, STARTER_KIT, partById } from './parts.js';
import { BUILD_TIME, islands, grid, snap, canPlace } from './rules.js';
import { pixelText } from '../ui/PixelText.js';
import { isPC } from '../input/device.js';

const UI_FILES = ['slot', 'slot_selected', 'confirm', 'invalid', 'rotate', 'preview_ok', 'preview_bad', ...Object.keys(RARITY).map((r) => 'rarity_' + r)];
const WHITE = [244, 246, 250], GOLD = [255, 214, 70], RED = [255, 84, 56];
const SLOT = 32, GAP = 4;
const key = (art) => 'sf_' + art;

export function preloadSkyforge(scene) {
  const load = (a) => scene.load.image(key(a), `assets/skyforge/${a}.png`);
  for (const p of PARTS.filter((q) => q.ready)) { load(p.art); load('icons/' + p.art.split('/')[1]); }
  load('platforms/island'); load('platforms/island_small');
  UI_FILES.forEach((n) => load('ui/' + n));
}

/** the arena: a flat-banded sky and one floating island per player. Returns the islands */
export function buildSkyforgeStage(scene, W, H, gy, players) {
  const sky = scene.add.graphics().setDepth(-30);
  [0x6fa8dc, 0x85bbe6, 0x9ccdee, 0xbcd6e6].forEach((col, i) => sky.fillStyle(col, 1).fillRect(-200, i ? Math.round(H * i / 4) : -200, W + 400, H + 400));
  const isles = islands(W, H, gy, players);
  for (const i of isles) { scene.add.image(i.x, i.y, key(i.w > 72 ? 'platforms/island' : 'platforms/island_small')).setOrigin(0, 0).setDepth(-5); scene.addSolid(i.x, i.y, i.w, 26); }
  return isles;
}

export class Skyforge {
  constructor(scene, isles) {
    this.s = scene; this.isles = isles; this.g = grid(scene.arena.w, scene.arena.h, scene.arena.gy);
    this.building = true; this.left = BUILD_TIME; this.placed = []; this.kit = { ...STARTER_KIT }; this.sel = Object.keys(this.kit)[0]; this.rot = 0;
    this.at = null; this.mouse = !!isPC(); this.ui = []; this.shownSec = -1;
    scene.titleImg.setVisible(false);
    this.ghost = scene.add.image(0, 0, key(partById(this.sel).art)).setDepth(40).setVisible(false);
    this.cells = scene.add.graphics().setDepth(39);
    this.listen();
    this.drawUi();
  }

  listen() {
    const s = this.s, t = s.touch;
    t.show(false); t.onTap = (fx, fy) => this.tap(fx * s.view.w, fy * s.view.h);
    const down = (e) => { this.mouse = e.pointerType === 'mouse'; this.button = e.button; };
    const move = (e) => {
      if (e.pointerType !== 'mouse') return;
      const c = document.querySelector('#game canvas'); if (!c) return; const r = c.getBoundingClientRect();
      this.mouse = true; this.aim((e.clientX - r.left) / r.width * s.view.w, (e.clientY - r.top) / r.height * s.view.h);
    };
    const press = (e) => {
      if (e.repeat) return;
      if (e.code === 'KeyQ') this.turn(-1); else if (e.code === 'KeyE') this.turn(1); else if (e.code === 'Enter') this.finish();
      else if (/^Digit[1-9]$/.test(e.code)) this.pick(Object.keys(this.kit)[Number(e.code[5]) - 1]);
    };
    window.addEventListener('pointerdown', down, true); window.addEventListener('pointermove', move); window.addEventListener('keydown', press);
    this.unlisten = () => { window.removeEventListener('pointerdown', down, true); window.removeEventListener('pointermove', move); window.removeEventListener('keydown', press); };
    s.events.once('shutdown', () => { this.unlisten(); if (this.building) t.onTap = null; });
  }

  /** screen -> world (the camera of this arena does not move while building) */
  world(x, y) { const r = this.s.camera.rect; return [r.x + x / this.s.camera.z, r.y + y / this.s.camera.z]; }
  overUi(x, y) { return this.ui.find((b) => b.tap && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h); }

  /** move the ghost to the screen point */
  aim(x, y) {
    if (!this.building) return;
    if (this.overUi(x, y) || !(this.kit[this.sel] > 0)) { if (this.mouse) { this.at = null; this.paint(); } return; }
    const [wx, wy] = this.world(x, y), r = snap(this.g, partById(this.sel), wx, wy, this.rot);
    if (this.at && r.x === this.at.x && r.y === this.at.y && r.w === this.at.w) return;
    this.at = r; this.paint();
  }
  /** a click places at once; a finger shows the ghost first, and a second tap on it (or the tick) places it */
  tap(x, y) {
    if (!this.building) return;
    if (this.mouse && this.button === 2) { this.turn(1); return; }
    const b = this.overUi(x, y); if (b) { b.tap(); return; }
    const was = this.at; this.at = null; this.aim(x, y);
    if (!this.at) { this.at = was; this.paint(); return; }
    if (this.mouse || (was && was.x === this.at.x && was.y === this.at.y)) this.place(); else { this.s.sfx.play('select'); this.drawUi(); }
  }

  pick(id) { if (!id || !this.building) return; this.sel = id; this.rot = 0; this.at = null; this.s.sfx.play('select'); this.drawUi(); this.paint(); }
  turn(d) {
    const p = partById(this.sel); if (!this.building || !p.rotates) return;
    this.rot = (this.rot + d + 4) % 4;
    if (this.at) this.at = snap(this.g, p, this.at.x + this.at.w / 2, this.at.y + this.at.h / 2, this.rot);
    this.drawUi(); this.paint();
  }
  ok() { return !!this.at && this.kit[this.sel] > 0 && canPlace(this.g, this.at, this.isles, this.placed); }

  place() {
    if (!this.ok()) { this.s.sfx.play('block', { vol: 0.5 }); this.drawUi(); this.paint(); return; }
    const s = this.s, p = partById(this.sel), r = this.at;
    this.placed.push({ ...r, id: p.id, rot: this.rot, owner: s.player.slot });
    s.add.image(r.x + r.w / 2, r.y + r.h / 2, key(p.art)).setAngle(this.rot * 90).setDepth(-4);
    const solid = s.addSolid(r.x, r.y, r.w, r.h);
    if (p.solid === 'oneway') { const k = solid.body.checkCollision; k.down = k.left = k.right = false; }
    s.spark(r.x + r.w / 2, r.y, [[255, 255, 255], [214, 196, 164]], 8); s.sfx.play('land', { x: r.x });
    this.kit[this.sel]--; this.at = null;
    if (!(this.kit[this.sel] > 0)) { this.sel = Object.keys(this.kit).find((k) => this.kit[k] > 0) || this.sel; this.rot = 0; }
    this.drawUi(); this.paint();
  }

  paint() {
    const g = this.cells; g.clear();
    const r = this.at; if (!this.building || !r) { this.ghost.setVisible(false); return; }
    const ok = this.ok(), p = partById(this.sel), tile = key(ok ? 'ui/preview_ok' : 'ui/preview_bad');
    this.ghost.setTexture(key(p.art)).setPosition(r.x + r.w / 2, r.y + r.h / 2).setAngle(this.rot * 90).setAlpha(0.6).setVisible(true).setTint(ok ? 0x9cff9c : 0xff6a6a);
    (this.tiles || (this.tiles = [])).forEach((t) => t.destroy()); this.tiles = [];
    for (let x = r.x; x < r.x + r.w; x += CELL) for (let y = r.y; y < r.y + r.h; y += CELL) this.tiles.push(this.s.add.image(x, y, tile).setOrigin(0, 0).setDepth(41));
  }

  /** the tray, bottom left (the sound button has the bottom middle): parts, rotate, confirm, READY; the timer at the top */
  drawUi() {
    const s = this.s, H = s.view.h;
    this.clearUi();
    if (!this.building) return;
    const add = (x, y, tex, tap, w = SLOT, h = SLOT) => { const img = s.uiAdd.image(x, y, tex).setOrigin(0, 0).setDepth(62); this.ui.push({ img, x, y, w, h, tap }); return img; };
    const ids = Object.keys(this.kit), extra = [];
    if (partById(this.sel).rotates) extra.push(['ui/rotate', () => this.turn(1)]);
    if (this.at && !this.mouse) extra.push([this.ok() ? 'ui/confirm' : 'ui/invalid', () => this.place()]);
    const readyW = 56, y = H - SLOT - 6;
    let x = 8;
    for (const id of ids) {
      const p = partById(id), n = this.kit[id];
      add(x, y, key(id === this.sel ? 'ui/slot_selected' : 'ui/slot'), () => this.pick(id));
      add(x, y, key('icons/' + p.art.split('/')[1]), null).setAlpha(n ? 1 : 0.25);
      add(x + 2, y + 2, key('ui/rarity_' + p.rarity), null);
      add(x + SLOT - 14, y + SLOT - 9, pixelText(s, 'x' + n, n ? WHITE : RED, 1, 1), null);
      x += SLOT + GAP;
    }
    for (let i = 0; i < 2; i++) { const e = extra[i]; if (e) add(x, y + 3, key(e[0]), e[1], 25, 25); x += 25 + GAP; }
    x += 8;
    const box = s.uiAdd.graphics().setDepth(61); box.fillStyle(0x14121a, 1).fillRect(x, y, readyW, SLOT); box.fillStyle(0x3ca046, 1).fillRect(x + 1, y + 1, readyW - 2, SLOT - 2);
    this.ui.push({ img: box, x, y, w: readyW, h: SLOT, tap: () => this.finish() });
    add(x + 9, y + 11, pixelText(s, 'READY', WHITE, 2, 1), null);
    this.shownSec = -1; this.drawClock();
  }
  clearUi() { this.ui.forEach((b) => b.img.destroy()); this.ui = []; if (this.clock) { this.clock.destroy(); this.clock = null; } }
  drawClock() {
    const sec = Math.ceil(this.left); if (sec === this.shownSec) return; this.shownSec = sec;
    if (this.clock) this.clock.destroy();
    this.clock = this.s.uiAdd.image(Math.round(this.s.view.w / 2), 8, pixelText(this.s, `BUILD ${sec}`, sec <= 10 ? RED : GOLD, 2, 1)).setOrigin(0.5, 0).setDepth(62);
  }

  /** every frame while building */
  update(rdt, dt) {
    for (const f of this.s.fighters) f.step([], dt);      // (locked: they only stand and breathe)
    this.s.match.updateHud(rdt);
    this.left -= rdt; this.drawClock();
    if (this.left <= 0) this.finish();
  }

  /** building is over: hand the match back to the normal rules */
  finish() {
    if (!this.building) return;
    this.building = false; this.at = null; this.paint(); (this.tiles || []).forEach((t) => t.destroy()); this.tiles = []; this.clearUi();
    this.unlisten();
    const t = this.s.touch; t.onTap = null; t.show(true);
    this.s.sfx.play('select');
  }
}
