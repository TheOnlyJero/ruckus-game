import { pixelText } from '../ui/PixelText.js';

export const WHITE = [244, 246, 250], GOLD = [255, 214, 70], RED = [255, 84, 56], GREY = [170, 176, 196], LAV = [205, 185, 255], GREEN = [120, 255, 140], DARK = [24, 14, 52];

/** A screen of the SKYFORGE phases: pictures on the HUD plus the places that can be tapped. A screen redraws itself with wipe() + draw() when something changes. */
export class Layer {
  constructor(sf) { this.sf = sf; this.s = sf.s; this.W = sf.s.view.w; this.H = sf.s.view.h; this.objs = []; this.hits = []; this.rep = null; }
  add(o, d = 66) { this.objs.push(o.setDepth(d)); return o; }
  rect(x, y, w, h, c, a = 1, d = 65) { return this.add(this.s.uiAdd.rectangle(Math.round(x), Math.round(y), w, h, c, a).setOrigin(0, 0), d); }
  img(x, y, tex, ox = 0, oy = 0, d = 66) { return this.add(this.s.uiAdd.image(Math.round(x), Math.round(y), tex).setOrigin(ox, oy), d); }
  /** ox: 0 left, 0.5 centre, 1 right (always on whole pixels) */
  text(x, y, str, col = WHITE, sc = 1, ox = 0, d = 68) { const k = pixelText(this.s, String(str), col, sc, 1), w = this.s.textures.get(k).getSourceImage().width - 1; return this.img(x - Math.round(w * ox), y, k, 0, 0, d); }
  panel(x, y, w, h) { this.rect(x, y, w, h, 0x120a30, 1, 64); this.rect(x, y, 3, h, 0xffe45a, 1, 65); }
  shade(a = 0.86) { this.rect(0, 0, this.W, this.H, 0x0a0618, a, 63); }
  /** the yellow (or violet) button of the lobby */
  button(x, y, w, h, str, fn, col = 0) { const [f, e] = [[0xffec28, 0xa88a00], [0xcdb9ff, 0x6a58b0], [0x4a4770, 0x302e50]][col]; this.rect(x, y + 3, w, h, e, 1, 66); this.rect(x, y, w, h, f, 1, 67); if (str) this.text(x + w / 2, y + Math.round(h / 2) - 5, str, col === 2 ? GREY : DARK, 2, 0.5, 68); this.zone(x - 2, y - 2, w + 4, h + 7, fn); }
  /**
   * The lobby's READY block, mirrored: the same dark panel and button as src/menu/lobbyModes.js buildModePanel (button 6 px in, 128 x 24, shadow 3 px, label scale 4 with no text shadow),
   * with the panel's 3 px yellow line on the RIGHT, and the same margin from the screen's edges. Used by READY and LOCK IN.
   */
  lobbyButton(str, fn) {
    const w = 140, h = 37, x = this.W - 10 - w, y = this.H - 10 - h, rx = x + 6, ry = y + 5, rw = w - 12, rh = 24;
    this.rect(x, y, w, h, 0x120a30, 1, 64); this.rect(x + w - 3, y, 3, h, 0xffe45a, 1, 65); this.rect(rx, ry + 3, rw, rh, 0xa88a00, 1, 66); this.rect(rx, ry, rw, rh, 0xffec28, 1, 67);
    this.img(rx + rw / 2, ry + rh / 2, pixelText(this.s, str, DARK, 4, 0), 0.5, 0.5, 68); this.zone(rx - 2, ry - 2, rw + 4, rh + 6, fn);
  }
  /** something to tap. hold = it repeats while the finger or the button stays down */
  zone(x, y, w, h, fn, hold = false) { this.hits.push({ x, y, w, h, fn, hold }); }
  at(x, y) { return this.hits.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h); }
  tap(x, y) { const b = this.at(x, y); if (!b) return false; this.rep = b.hold ? { fn: b.fn, t: 0.35 } : null; b.fn(); return true; }
  key() {}
  move() {}
  repeat(rdt) { const r = this.rep; if (!r) return; if (!this.sf.down) { this.rep = null; return; } if ((r.t -= rdt) <= 0) { r.t = 0.07; r.fn(); } }
  update(rdt) { this.repeat(rdt); }
  wipe() { this.objs.forEach((o) => o.destroy()); this.objs = []; this.hits = []; }
  destroy() { this.wipe(); }
}
