import { Layer, WHITE, GOLD, RED, LAV } from './Layer.js';
import { RARITY, CELL, partById, iconOf } from './parts.js';
import { snap, canPlace, turned } from './rules.js';
import { Works } from './Works.js';
import { key } from './stage.js';

const SLOT = 32, GAP = 4;

/** PHASE B for one human: the tray, the ghost, turning and placing. sf.place() does the building; sf.built() is called when he is ready or out of time */
export class BuildView extends Layer {
  constructor(sf, who, time) {
    super(sf); this.who = who; this.left = time; this.sec = -1; this.page = 0; this.rot = 0; this.at = null; this.kit = sf.state.kits[who]; this.sel = this.ids()[0] || null; this.per = Math.floor((this.W / 2 - 24) / (SLOT + GAP));
    this.ghost = this.s.add.sprite(0, 0, '__DEFAULT').setVisible(false); this.tiles = []; this.draw();
  }
  ids() { return Object.keys(this.kit).filter((id) => this.kit[id] > 0); }
  part() { return this.sel && partById(this.sel); }
  floors() { return this.sf.nav.nodes(); }
  ok() { return !!this.at && this.kit[this.sel] > 0 && canPlace(this.sf.g, this.part(), this.at, this.sf.isles, this.sf.state.placed, this.floors()); }
  aim(x, y) {
    if (!this.sel || this.at0(x, y)) { if (this.sf.mouse) { this.at = null; this.paint(); } return false; }
    const r = this.s.camera.rect, z = this.s.camera.z; this.at = snap(this.sf.g, this.part(), r.x + x / z, r.y + y / z, this.rot, this.floors()); this.paint(); return true;
  }
  at0(x, y) { return !!this.at_(x, y); }
  at_(x, y) { return this.hits.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h); }
  move(x, y) { this.aim(x, y); }
  /** the mouse places at once; a finger shows the ghost first, and a second tap on it (or the tick) places it */
  tap(x, y) {
    if (this.sf.mouse && this.sf.button === 2) { this.turn(1); return; }
    const b = this.at_(x, y); if (b) { b.fn(); return; }
    const was = this.at; if (!this.aim(x, y)) return;
    const again = was && x >= 0 && this.inside(was, x, y); if (again) this.at = was;
    if (this.sf.mouse || again) this.put(); else { this.s.sfx.play('color', { vol: 0.6 }); this.draw(); this.paint(); }
  }
  inside(r, x, y) { const c = this.s.camera.rect, z = this.s.camera.z, wx = c.x + x / z, wy = c.y + y / z; return wx > r.x - 6 && wx < r.x + r.w + 6 && wy > r.y - 8 && wy < r.y + r.h + 8; }
  pick(id) { if (!id) return; this.sel = id; this.rot = 0; this.at = null; this.s.sfx.play('color'); this.draw(); this.paint(); }
  turn(d) { const p = this.part(); if (!p || !p.turn) return; this.rot = turned(p, this.rot, d); if (this.at) this.at = snap(this.sf.g, p, this.at.x + this.at.w / 2, this.at.y + this.at.h / 2, this.rot, this.floors()); this.s.sfx.play('color', { rate: 1.2 }); this.draw(); this.paint(); }
  put() {
    if (!this.ok()) { this.s.sfx.play('block', { vol: 0.5 }); this.draw(); this.paint(); return; }
    const id = this.sel; this.sf.place(this.who, id, this.at, this.rot); this.at = null;
    if (id === 'portal') { this.sel = 'portal_out'; this.rot = 0; } else if (!(this.kit[id] > 0)) { this.sel = this.ids()[0] || null; this.rot = 0; }
    this.page = Math.max(0, Math.floor(this.ids().indexOf(this.sel) / this.per)); this.draw(); this.paint();
  }
  key(c) {
    if (c === 'KeyQ') this.turn(-1); else if (c === 'KeyE') this.turn(1); else if (c === 'Enter') this.done(); else if (/^Digit[1-9]$/.test(c)) this.pick(this.ids()[Number(c[5]) - 1]);
  }
  done() { if (this.over) return; this.over = true; this.s.sfx.play('select'); this.sf.built(); }
  update(rdt) { this.left -= rdt; const sec = Math.ceil(this.left); if (sec !== this.sec) { this.sec = sec; if (sec <= 5 && sec > 0) this.s.sfx.play('color', { vol: 0.4, rate: 1.4 }); this.draw(); } if (this.left <= 0) this.done(); }

  paint() {
    this.tiles.forEach((t) => t.destroy()); this.tiles = []; const r = this.at, p = this.part(); if (!r || !p) { this.ghost.setVisible(false); return; }
    const ok = this.ok(), tile = key(ok ? 'ui/preview_ok' : 'ui/preview_bad'); Works.picture(this.s, p, this.ghost, r, this.rot).setVisible(true).setAlpha(0.65).setDepth(40).setTint(ok ? 0xa8ffa8 : 0xff6a6a);
    for (let x = r.x; x < r.x + r.w; x += CELL) for (let y = r.y; y < r.y + r.h; y += CELL) this.tiles.push(this.s.add.image(x, y, tile).setOrigin(0, 0).setDepth(41));
  }
  draw() {
    this.wipe(); const { W, H } = this, ids = this.ids(), y = H - SLOT - 6, p = this.part(), two = this.sf.state.two, pages = Math.ceil(ids.length / this.per); if (this.page >= pages) this.page = 0;
    const many = this.sf.state.n > 2; this.text(many ? W - 8 : W / 2, many ? y - 16 : 8, `${two ? `P${this.who + 1} ` : ''}BUILD ${Math.max(0, this.sec)}`, this.sec <= 10 && this.sec >= 0 ? RED : GOLD, many ? 2 : 3, many ? 1 : 0.5);      // (3 or 4 fighters fill the top of the screen)
    let x = 8; ids.slice(this.page * this.per, (this.page + 1) * this.per).forEach((id) => {
      const q = partById(id), on = id === this.sel; this.img(x, y, key(on ? 'ui/slot_selected' : 'ui/slot')); this.img(x + 16, y + 15, key(iconOf(q)), 0.5, 0.5, 67); this.img(x + 1, y + 1, key('ui/rarity_' + q.rarity), 0, 0, 68); this.text(x + SLOT - 3, y + SLOT - 8, 'x' + this.kit[id], WHITE, 1, 1); this.zone(x - 2, y - 3, SLOT + GAP, SLOT + 8, () => this.pick(id)); x += SLOT + GAP;
    });
    if (p) { this.rect(8, y - 21, Math.max(p.name.length * 8, p.text.length * 4) + 6, 19, 0x120a30, 0.85, 65); this.text(11, y - 19, p.name, RARITY[p.rarity].col, 1); this.text(11, y - 10, p.text, LAV, 1); }
    const rx = W - 8 - 76; this.button(rx, y, 76, 27, 'READY', () => this.done()); let bx = rx - 8 - SLOT;
    const ic = (n, fn) => { this.img(bx, y, key('ui/' + n)); this.zone(bx - 2, y - 3, SLOT + 4, SLOT + 8, fn); bx -= SLOT + GAP; };
    if (!this.sf.mouse && this.at) ic(this.ok() ? 'confirm' : 'invalid', () => this.put()); if (p && p.turn) ic('rotate', () => this.turn(1)); if (pages > 1) ic('more', () => { this.page = (this.page + 1) % pages; this.sel = ids[this.page * this.per]; this.rot = 0; this.at = null; this.draw(); this.paint(); });
    if (this.sf.keys && this.sec > this.left - 1 && p && p.turn) this.text(bx + SLOT + GAP, y - 9, 'Q OR E', LAV, 1, 0);
  }
  destroy() { super.destroy(); this.tiles.forEach((t) => t.destroy()); this.ghost.destroy(); }
}
