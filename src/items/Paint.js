import { itemById } from './items.js';

/**
 * Wet paint. x = the middle, y = the floor it is on (its top for a platform).
 *   'wall'  : a painted wall. Solid for everybody for 2.4 s.
 *   'plat'  : a painted platform. You can jump up through it. 2.8 s.
 *   'floor' : a slippery stretch of floor, 5 s. Others slide on it, and slip if they run. Not you (and your team).
 *   'ink'   : INK's spot, 6 s: only INK himself, who runs faster on it.
 * The HOST has the solid boxes and the rules, the guest draws it (NetSession kind 8; aux = the mode). A solid one waits until nobody stands inside it.
 */
export const PAINT_MODES = ['wall', 'plat', 'floor', 'ink'], LIFE = { wall: 2.4, plat: 2.8, floor: 5, ink: 6 };
const SIZE = { wall: [12, 46], plat: [52, 8], floor: [96, 5], ink: [44, 4] };
const COLS = [[0x6b1040, 0xc02070, 0xf04aa0, 0xff86c4, 0xffe0f0], [0x0c3458, 0x2c94c4, 0x54c8e8, 0xa0ecfc, 0xffffff], [0x6b1340, 0xe3780a, 0xffb41e, 0xffdf4d, 0xfffbe0], [0x10342c, 0x359c2a, 0x54c82c, 0x8ae048, 0xe8ffd0], [0x28104c, 0x6c3cb4, 0x9860e4, 0xc898ff, 0xf6ecff]];
const INK = [0x05040c, 0x120e24, 0x221a3e, 0x3c3066, 0x8c84d0];

export class Paint {
  constructor(scene, { id, owner = null, oi = -1, mode = 'floor', x, y, facing = 1, sim = true, item = null }) {
    Object.assign(this, { scene, id, owner, oi, mode, x: Math.round(x), y: Math.round(y), facing, sim }); this.kind = 'paint'; this.item = item || itemById('paintbrush'); this.t = 0; this.dead = false; this.tx = x; this.ty = y; this.slip = {}; [this.w, this.h] = SIZE[mode]; this.life = LIFE[mode];
    this.g = scene.add.graphics().setDepth(mode === 'wall' ? 7 : 3); this.solid = null; if (sim && mode === 'floor') this.fitFloor(); this.look();
  }
  get aux() { return PAINT_MODES.indexOf(this.mode); }
  box() { return this.mode === 'plat' ? { x: this.x - this.w / 2, y: this.y, w: this.w, h: this.h } : { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h }; }
  /** not over the edge of what it is on */
  fitFloor() { const s = this.scene; for (let i = 0; i < 12 && s.floorAt(this.x - this.w / 2 + 4, this.y - 2) !== s.floorAt(this.x, this.y - 2); i++) this.x += 4; for (let i = 0; i < 12 && s.floorAt(this.x + this.w / 2 - 4, this.y - 2) !== s.floorAt(this.x, this.y - 2); i++) this.x -= 4; }
  update(dt) {
    this.t += dt; if (this.t >= this.life) { this.dead = true; return; } const s = this.scene, r = this.box();
    if (this.mode === 'wall' || this.mode === 'plat') {
      if (!this.solid && !s.bodies.some((f) => { const b = f.body; return !f.dead && b.right > r.x - 1 && b.left < r.x + r.w + 1 && b.bottom > r.y + (this.mode === 'plat' ? 3 : 0) && b.top < r.y + r.h; })) { this.solid = s.addSolid(r.x, r.y, r.w, r.h); if (this.mode === 'plat') Object.assign(this.solid.body.checkCollision, { down: false, left: false, right: false }); }
    } else for (const f of s.bodies) {
      const b = f.body; if (f.dead || b.right < r.x || b.left > r.x + r.w || Math.abs(b.bottom - this.y) > 5 || !(b.blocked.down || b.touching.down)) continue;
      const mine = this.owner && f.team === this.owner.team;
      if (this.mode === 'ink') { if (f === this.owner) f.inkFast = 0.12; continue; } if (mine) continue;
      f.iceT = Math.max(f.iceT || 0, 0.2); if (Math.abs(b.velocity.x) > 105 && f.stun <= 0 && f.invuln <= 0 && !((this.slip[f.uid] || 0) > this.t)) { this.slip[f.uid] = this.t + 1.6; s.paintSlip(this, f); }
    }
    this.look();
  }
  look() {
    const g = this.g, C = this.mode === 'ink' ? INK : COLS[this.id % (this.mode === 'wall' ? 3 : COLS.length)], left = this.life - this.t, k = Math.min(1, this.t / 0.12), n = (i, m) => ((i * 7919 + this.id * 104729) % 997) % m; g.clear(); if (left < 0.6 && Math.floor(left * 14) % 2) return;
    const X = this.x - this.w / 2;
    if (this.mode === 'wall') {
      const h = Math.round(this.h * k), y = this.y - h; g.fillStyle(0x0a060e, 1).fillRect(X, y, this.w, h); g.fillStyle(C[2], 1).fillRect(X + 1, y + 1, this.w - 2, h - 1); g.fillStyle(C[3], 1).fillRect(X + 1, y + 1, 3, h - 1); g.fillStyle(C[1], 1).fillRect(X + this.w - 4, y + 2, 3, h - 2); g.fillStyle(C[4], 1).fillRect(X + 2, y + 3, 1, Math.min(9, h - 4)).fillRect(X + 2, y + 15, 1, 3);
      for (let i = 0; i < 4; i++) { const x = X + 1 + i * 3, d = 5 + n(i, 12) + Math.min(14, this.t * 9); g.fillStyle(C[1], 1).fillRect(x, y + 4 + n(i + 5, 9), 1, Math.min(h - 6, d)); g.fillStyle(C[4], 1).fillRect(x, y + 4 + n(i + 5, 9) + Math.min(h - 6, d), 1, 1); }
      g.fillStyle(0x0a060e, 1).fillRect(X - 3, this.y - 3, this.w + 6, 3); g.fillStyle(C[2], 1).fillRect(X - 2, this.y - 2, this.w + 4, 1);
    } else if (this.mode === 'plat') {
      const w = Math.round(this.w * k), x = this.x - w / 2; g.fillStyle(0x0a060e, 1).fillRect(x, this.y, w, this.h - 1); g.fillStyle(C[3], 1).fillRect(x + 1, this.y + 1, w - 2, 2); g.fillStyle(C[2], 1).fillRect(x + 1, this.y + 3, w - 2, 2); g.fillStyle(C[1], 1).fillRect(x + 1, this.y + 5, w - 2, 1); g.fillStyle(C[4], 1).fillRect(x + 4, this.y + 1, Math.min(w - 6, 12), 1);
      for (let i = 0; i < 6; i++) { const dx = x + 3 + n(i, Math.max(1, w - 6)), l = 2 + Math.min(3 + n(i + 3, 7), this.t * 8); g.fillStyle(0x0a060e, 1).fillRect(dx - 1, this.y + 6, 4, l + 1); g.fillStyle(C[2], 1).fillRect(dx, this.y + 5, 2, l); g.fillStyle(C[4], 1).fillRect(dx, this.y + 4 + l, 1, 1); }
    } else {
      const w = Math.round(this.w * k), x = Math.round(this.x - w / 2), y = this.y; g.fillStyle(C[0], 1).fillRect(x + 2, y - 3, w - 4, 1).fillRect(x, y - 2, w, 3); g.fillStyle(C[2], 1).fillRect(x + 3, y - 2, w - 6, 1).fillRect(x + 1, y - 1, w - 2, 1); g.fillStyle(C[3], 1).fillRect(x + 6, y - 2, Math.round(w * 0.3), 1).fillRect(x + Math.round(w * 0.6), y - 2, Math.round(w * 0.16), 1); g.fillStyle(C[4], 1).fillRect(x + 8 + (Math.floor(this.t * 6) % 5), y - 2, 5, 1);
      g.fillStyle(C[0], 1).fillRect(x - 4, y - 1, 2, 2).fillRect(x + w + 2, y - 1, 2, 2);
    }
  }
  view(dt) { this.t += dt; this.x = Math.round(this.tx); this.y = Math.round(this.ty); this.look(); }
  destroy() { this.dead = true; this.g.destroy(); if (this.solid) { this.scene.platforms.remove(this.solid, true, true); this.solid = null; } }
}
