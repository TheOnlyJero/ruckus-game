import { Layer, WHITE, GOLD, RED, LAV, DARK } from './Layer.js';
import { RARITY, CELL, partById, iconOf } from './parts.js';
import { nearest, whyNot, turned, mine } from './rules.js';
import { Works } from './Works.js';
import { CATS, category } from './testroom.js';
import { key } from './stage.js';
import { pixelText } from '../ui/PixelText.js';

const SLOT = 32, GAP = 4, EDGE = 16, PAN = 300, READY_W = 146;      // the mouse at the edge of the screen, or A / D, moves the camera: px of the edge, px per second

/** PHASE B for one human: the tray, the ghost, turning and placing. sf.place() does the building; sf.built() is called when he is ready or out of time */
export class BuildView extends Layer {
  constructor(sf, who, time) {
    super(sf); this.who = who; this.left = this.full = time; this.sec = -1; this.page = 0; this.rot = 0; this.at = null; this.kit = sf.state.kits[who]; this.test = !!sf.state.test; this.cat = sf.state.cat || CATS[0]; this.sel = (this.test && this.kit[sf.state.sel] > 0 ? sf.state.sel : this.ids()[0]) || null; this.per = Math.floor((this.W - 4 - READY_W - 10) / (SLOT + GAP));
    const h = sf.isles[who]; this.px = this.test ? sf.state.px || (h.x + sf.isles[1].x + sf.isles[1].w) / 2 : h.x + h.w / 2; this.map = false; this.mx = null; this.hold = null; this.look(); this.own = this.s.add.graphics().setDepth(38);
    this.ghost = this.s.add.sprite(0, 0, '__DEFAULT').setVisible(false); this.tiles = []; if (this.test) this.page = Math.max(0, Math.floor(this.ids().indexOf(this.sel) / this.per)); this.draw();
  }
  card() { const p = this.part(); return !!p && p.kind === 'card'; }
  ids() { return Object.keys(this.kit).filter((id) => this.kit[id] > 0 && (!this.test || category(partById(id)) === this.cat)); }
  /** the test room: another shelf of parts */
  shelf(c) { this.cat = this.sf.state.cat = c; this.page = 0; this.pick(this.ids()[0]); }
  /** the test room: take back the last thing built, or everything */
  undo(all) { const l = this.sf.state.placed; if (!l.length) return; do { const r = l.pop(), p = partById(r.id); this.sf.works.remove(r); if (p.pair) this.kit[p.pair] = 0; if (p.pairOf) this.kit[r.id] = 1; } while (all && l.length); if (all) for (const id of Object.keys(this.kit)) if (partById(id).pairOf) this.kit[id] = 0; if (!(this.kit[this.sel] > 0)) this.sel = this.ids()[0] || null; this.at = null; this.s.sfx.play('color', { rate: 0.8 }); this.draw(); this.paint(); }
  part() { return this.sel && partById(this.sel); }
  /** why the ghost cannot be built where it is (null = it can) */
  why() { return this.at && this.kit[this.sel] > 0 ? whyNot(this.sf.g, this.part(), this.at, this.sf.W, this.who) : 'NOTHING LEFT'; }
  ok() { return !!this.at && !this.why(); }
  /** point the camera at px, or at the whole map */
  look() { const V = this.s.view.w / 2; this.px = Math.max(V, Math.min(this.s.arena.w - V, this.px)); this.s.camera.direct = this.map ? { all: true } : { x: this.px }; }
  toggleMap() { this.map = !this.map; this.at = null; this.look(); this.s.sfx.play('color'); this.draw(); this.paint(); }
  aim(x, y) {
    if (this.card()) return false;
    if (!this.sel || this.at0(x, y)) { if (this.sf.mouse) { this.at = null; this.paint(); } return false; }
    const r = this.s.camera.rect, z = this.s.camera.z; this.at = nearest(this.sf.g, this.part(), r.x + x / z, r.y + y / z, this.rot, this.sf.W, this.who); this.paint(); return true;
  }
  at0(x, y) { return !!this.at_(x, y); }
  at_(x, y) { return this.hits.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h); }
  move(x, y) { this.mx = x; this.my = y; if (!this.map) this.aim(x, y); }
  /** a finger: on the ghost it moves the ghost, anywhere else it moves the map; without moving it is a tap */
  drag(x, y) {
    const h = this.hold; if (!h) return; if (!h.moved && Math.hypot(x - h.x, y - h.y) < 7) return; h.moved = true;
    if (h.ghost) { this.aim(x + h.dx, y + h.dy); return; } this.px = h.px - (x - h.x); this.look(); this.s.camera.cx = this.px;
  }
  lift(x, y) { const h = this.hold; this.hold = null; if (!h) return; if (h.moved) { this.draw(); return; } if (h.ghost) this.put(); else if (this.card()) this.touchCard(x, y); else if (this.aim(x, y)) { this.s.sfx.play('color', { vol: 0.6 }); this.draw(); this.paint(); } }
  /** the mouse places at once; a finger shows the ghost first, and a second tap on it (or the tick) places it (see lift) */
  tap(x, y) {
    if (this.sf.mouse && this.sf.button === 2) { this.turn(1); return; }
    const b = this.at_(x, y); if (b) { b.fn(); return; }
    if (this.map) { const r = this.s.camera.rect; this.px = r.x + x / this.s.camera.z; this.toggleMap(); return; }      // (a tap on the big map goes there)
    if (this.sf.mouse) { if (this.card()) this.touchCard(x, y); else if (this.aim(x, y)) this.put(); return; }
    const on = this.at && this.inside(this.at, x, y), c = this.s.camera.rect; this.hold = { x, y, px: this.px, ghost: on, moved: false, dx: on ? this.at.x + this.at.w / 2 - c.x - x : 0, dy: on ? this.at.y + this.at.h / 2 - c.y - y : 0 };
  }
  inside(r, x, y) { const c = this.s.camera.rect, z = this.s.camera.z, wx = c.x + x / z, wy = c.y + y / z; return wx > r.x - 6 && wx < r.x + r.w + 6 && wy > r.y - 8 && wy < r.y + r.h + 8; }
  /** a card that needs a target: a tap on a rival's part marks it, a tap on the marked one plays the card */
  touchCard(x, y) { const l = this.sf.aims(this.who, this.sel), q = l && l.find((r) => this.inside(r, x, y)); if (!q) return; if (q === this.mark) this.use(); else { this.mark = q; this.s.sfx.play('color'); this.draw(); } }
  /** the next target (the camera goes there) */
  step(d) { const l = this.sf.aims(this.who, this.sel); if (!l || !l.length) { this.mark = null; return; } this.mark = l[(l.indexOf(this.mark) + d + l.length) % l.length]; this.px = this.mark.x + this.mark.w / 2; this.map = false; this.look(); }
  use() { if (!this.card()) return; if (this.sf.whyCard(this.who, this.sel) || !this.sf.play(this.who, this.sel, this.mark)) { this.s.sfx.play('block', { vol: 0.5 }); return; } this.mark = null; if (!(this.kit[this.sel] > 0)) this.pick(this.ids()[0]); else this.step(1); this.draw(); this.paint(); }
  pick(id) { if (!id) { this.sel = null; return; } this.sel = id; this.rot = 0; this.at = null; this.mark = null; if (this.card()) this.step(1); this.s.sfx.play('color'); this.draw(); this.paint(); }
  turn(d) { const p = this.part(); if (!p || !p.turn) return; this.rot = turned(p, this.rot, d); if (this.at) this.at = nearest(this.sf.g, p, this.at.x + this.at.w / 2, this.at.y + this.at.h / 2, this.rot, this.sf.W, this.who); this.s.sfx.play('color', { rate: 1.2 }); this.draw(); this.paint(); }
  put() {
    if (!this.ok()) { this.s.sfx.play('block', { vol: 0.5 }); this.draw(); this.paint(); return; }
    const id = this.sel; this.sf.place(this.who, id, this.at, this.rot); this.at = null;
    const other = partById(id).pair; if (this.test && partById(id).pairOf) { this.sel = partById(id).pairOf; this.rot = 0; } else if (other && this.kit[other] > 0) { this.sel = other; this.rot = 0; } else if (!(this.kit[id] > 0)) { this.sel = this.ids()[0] || null; this.rot = 0; }
    this.page = Math.max(0, Math.floor(this.ids().indexOf(this.sel) / this.per)); this.draw(); this.paint();
  }
  key(c) {
    if (c === 'KeyF') this.toggleMap(); else if (c === 'KeyQ') this.turn(-1); else if (c === 'KeyE') this.turn(1); else if (c === 'Enter') this.done(); else if (c === 'Space') this.use(); else if (/^Digit[1-9]$/.test(c)) this.pick(this.ids()[Number(c[5]) - 1]);
  }
  done() { if (this.over) return; this.over = true; if (this.test) Object.assign(this.sf.state, { px: this.px, sel: this.sel }); this.s.sfx.play('select'); this.sf.built(); }
  /** the camera: A / D or the arrows, or the mouse at the edge of the screen */
  pan(rdt) {
    if (this.map) return; const K = this.sf.held, side = (a, b) => (K.has(a) || K.has(b) ? 1 : 0); let d = side('KeyD', 'ArrowRight') - side('KeyA', 'ArrowLeft');
    if (!d && this.sf.mouse && this.mx !== null && !this.at_(this.mx, this.my)) d = this.mx < EDGE ? -1 : this.mx > this.W - EDGE ? 1 : 0;
    if (!d) return; this.px += d * PAN * rdt; this.look(); if (this.sf.mouse && this.mx !== null) this.aim(this.mx, this.my);
  }
  update(rdt) { this.pan(rdt); this.outline(); if (this.test) return; this.left -= rdt; const sec = Math.ceil(this.left); if (sec !== this.sec) { this.sec = sec; if (sec <= 5 && sec > 0) this.s.sfx.play('color', { vol: 0.4, rate: 1.4 }); this.draw(); } if (this.left <= 0) this.done(); }

  /** what is yours (that is where you can attach things) glows softly in your colour */
  outline() {
    const g = this.own, c = this.sf.color(this.who), a = 0.45 + 0.35 * Math.sin(this.s.time.now / 260); g.clear(); if (!this.sel || this.map) return;
    if (this.card()) { for (const r of this.sf.aims(this.who, this.sel) || []) { const on = r === this.mark; g.fillStyle(on ? 0xffe45a : 0xff5a5a, on ? 1 : a); const k = on ? 3 : 2; g.fillRect(r.x - k, r.y - k, r.w + 2 * k, 1).fillRect(r.x - k, r.y + r.h + k - 1, r.w + 2 * k, 1).fillRect(r.x - k, r.y - k, 1, r.h + 2 * k).fillRect(r.x + r.w + k - 1, r.y - k, 1, r.h + 2 * k); if (on) { const x = Math.round(r.x + r.w / 2), y = r.y - 14 - Math.round(2 * Math.sin(this.s.time.now / 120)); for (let i = 0; i < 5; i++) g.fillRect(x - 5 + i, y + i, 10 - 2 * i, 1); } } return; }
    g.fillStyle(c, a);
    for (const r of mine(this.sf.W, this.who)) { const h = r.id ? r.h : 24; g.fillRect(r.x - 1, r.y - 1, r.w + 2, 1); g.fillRect(r.x - 1, r.y, 1, h); g.fillRect(r.x + r.w, r.y, 1, h); if (r.id) g.fillRect(r.x - 1, r.y + r.h, r.w + 2, 1); }
  }
  paint() {
    const y = this.card() ? this.sf.whyCard(this.who, this.sel) : this.why(), tell = (this.at || this.card()) && y && !this.map ? y : ''; if (tell !== this.told) { this.told = tell; if (this.note) this.note.destroy(); this.note = tell ? this.s.uiAdd.image(Math.round(this.W / 2), Math.round(this.H * 0.24), pixelText(this.s, tell, RED, 2, 1)).setDepth(68) : null; }
    this.tiles.forEach((t) => t.destroy()); this.tiles = []; const r = this.at, p = this.part(); if (!r || !p) { this.ghost.setVisible(false); return; }
    const ok = this.ok(), tile = key(ok ? 'ui/preview_ok' : 'ui/preview_bad'); Works.picture(this.s, p, this.ghost, r, this.rot).setVisible(true).setAlpha(0.65).setDepth(40).setTint(ok ? 0xa8ffa8 : 0xff6a6a);
    for (let x = r.x; x < r.x + r.w; x += CELL) for (let y = r.y; y < r.y + r.h; y += CELL) this.tiles.push(this.s.add.image(x, y, tile).setOrigin(0, 0).setDepth(41));
  }
  draw() {
    this.wipe(); const { W, H } = this, ids = this.ids(), y = H - SLOT - 6, p = this.part(), two = this.sf.state.two, pages = Math.ceil(ids.length / this.per); if (this.page >= pages) this.page = 0;
    const many = this.sf.state.n > 2; if (this.test) this.testTools(); else this.text(many ? W - 8 : W / 2, many ? H - 47 - SLOT - (this.card() ? 54 : 30) : 8, `${two ? `P${this.who + 1} ` : ''}BUILD ${Math.max(0, this.sec)}`, this.sec <= 10 && this.sec >= 0 ? RED : GOLD, many ? 2 : 3, many ? 1 : 0.5);      // (3 or 4 fighters fill the top of the screen)
    let x = 8; ids.slice(this.page * this.per, (this.page + 1) * this.per).forEach((id) => {
      const q = partById(id), on = id === this.sel; this.img(x, y, key(on ? 'ui/slot_selected' : 'ui/slot')); this.img(x + 16, y + 15, key(iconOf(q)), 0.5, 0.5, 67); this.img(x + 1, y + 1, key('ui/rarity_' + q.rarity), 0, 0, 68); if (!this.test || q.kind === 'card') this.text(x + SLOT - 3, y + SLOT - 8, q.kind === 'card' ? 'CARD' : 'x' + this.kit[id], q.kind === 'card' ? GOLD : WHITE, 1, 1); this.zone(x - 2, y - 3, SLOT + GAP, SLOT + 8, () => this.pick(id)); x += SLOT + GAP;
    });
    if (p) { this.rect(8, y - 21, Math.max(p.name.length * 4 + 40, p.text.length * 4) + 6, 19, 0x120a30, 0.85, 65); this.text(11, y - 19, p.kind === 'summon' ? p.name + '  ONE USE' : p.kind === 'card' ? p.name + '  CARD' : p.name, RARITY[p.rarity].col, 1); this.text(11, y - 10, p.text, LAV, 1); }
    this.lobbyButton(this.test ? 'TEST' : 'READY', () => this.done()); const ty = H - 47 - SLOT - 8; let bx = W - 4 - SLOT;      // (the tools: a row above READY)
    const ic = (n, fn) => { this.img(bx, ty, key('ui/' + n)); this.zone(bx - 2, ty - 3, SLOT + 4, SLOT + 8, fn); bx -= SLOT + GAP; };
    if (!this.sf.mouse && this.at) ic(this.ok() ? 'confirm' : 'invalid', () => this.put()); if (p && p.turn) { const lx = bx; ic('rotate', () => this.turn(1)); this.text(lx + SLOT / 2, ty - 9, p.turn === 'flip' ? 'FLIP' : 'ROTATE', WHITE, 1, 0.5); } ic('map', () => this.toggleMap()); if (pages > 1) ic('more', () => { this.page = (this.page + 1) % pages; this.sel = ids[this.page * this.per]; this.rot = 0; this.at = null; this.draw(); this.paint(); });
    if (this.card()) { const l = this.sf.aims(this.who, this.sel), no = this.sf.whyCard(this.who, this.sel); if (l && !l.includes(this.mark)) this.mark = l[0] || null; this.button(bx - 44, ty + 2, 76, 25, 'USE', () => this.use(), no ? 2 : 1); if (l && l.length > 1) { this.button(bx - 44, ty - 30, 76, 24, 'NEXT', () => { this.step(1); this.s.sfx.play('color'); this.draw(); }, 1); } }
    if (this.card() && this.mark && !this.map) this.text(W / 2, H * 0.24, 'TAP THE PART OR USE', WHITE, 2, 0.5); if (this.map) this.text(W / 2, H * 0.24, 'TAP WHERE YOU WANT TO GO', WHITE, 2, 0.5); else if (!this.test && this.left > this.full - 9 && !this.card() && this.sf.feed.length < 2) this.text(W / 2, H * 0.42, this.sf.keys ? 'A AND D MOVE THE VIEW   Q AND E ROTATE' : 'DRAG TO MOVE THE VIEW', WHITE, 2, 0.5);
  }
  /** the test room's top: the shelves, and taking things back */
  testTools() {
    const w = Math.min(64, Math.floor((this.W - 12) / CATS.length) - 3); let x = Math.round((this.W - CATS.length * (w + 3) + 3) / 2);
    for (const c of CATS) { this.button(x, 4, w, 18, '', () => this.shelf(c), c === this.cat ? 0 : 1); this.text(x + w / 2, 8, c, DARK, 2, 0.5, 68); x += w + 3; }
    this.button(8, 28, 48, 18, 'UNDO', () => this.undo(false), 1); this.button(60, 28, 56, 18, 'CLEAR', () => this.undo(true), 1);
  }
  destroy() { super.destroy(); this.tiles.forEach((t) => t.destroy()); this.ghost.destroy(); this.own.destroy(); if (this.note) this.note.destroy(); }
}
