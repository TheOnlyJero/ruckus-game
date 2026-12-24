import { itemById } from './items.js';

/**
 * The FISHING ROD's hook, on a line from the tip of the rod.
 *   'throw' : flies out; the first one it catches is reeled in to right in front of you. A shield stops it.
 *   'up'    : looks for the nearest edge of a floor and pulls you up to it. Nothing near: a small hop. It also hurts whoever is right above.
 *   'down'  : runs along the floor and is yanked back: whoever stands there loses his feet.
 * phase 0 = going out, 1 = pulling, 2 = coming home. The HOST simulates it, the guest draws it (NetSession kind 7). The rod is ready again some time after it is back (end).
 */
export const LINE = 150, UP_REACH = 190;
const MODES = ['throw', 'up', 'down'], OUT = 640;

export class FishHook {
  constructor(scene, { id, owner = null, oi = -1, mode = 'throw', x, y, facing = 1, sim = true, item = null }) {
    Object.assign(this, { scene, id, owner, oi, mode, x, y, facing, sim }); this.kind = 'hook'; this.item = item || itemById('fishingrod'); this.t = 0; this.pt = 0; this.phase = 0; this.dead = false; this.tx = x; this.ty = y; this.prey = null; this.wait = 2; this.hits = {};
    this.g = scene.add.graphics().setDepth(6); if (sim && owner) { owner.tether = this; if (mode === 'up') this.aim(); }
    this.look();
  }
  get aux() { return MODES.indexOf(this.mode) * 4 + this.phase; }
  who() { return this.owner || this.scene.fighters[this.oi] || null; }
  /** the tip of the rod: it follows the forearm (Rig.stampItem) */
  tip(o) {
    const J = o.animator.renderer.lastJ, f = o.facing || 1; if (!J || !(o.move && o.move.keepHeld)) { const h = o.handPos(); return [h[0] + f * 8, h[1] - 12]; }
    const e = J.arms[0].elbow, h = J.arms[0].hand, a = Math.atan2(h[1] - e[1], h[0] - e[0]), p = o.spriteToWorld(h[0], h[1], f), L = this.item.tip || 40; return [p[0] + Math.cos(a) * L * f, p[1] + Math.sin(a) * L];
  }
  /** the nearest edge of a floor he could be pulled to (not the one he stands on) */
  aim() {
    const o = this.owner, feet = o.body.bottom, on = o.body.blocked.down || o.body.touching.down; let best = null, bs = 1e9;
    for (const r of this.scene.platforms.getChildren()) {
      const b = r.body, W = this.scene.arena.w; if (!b || !b.enable || b.top < 24 || b.top > feet + 70 || (on && b.top > feet - 24)) continue;
      let x = Math.max(b.left + 7, 16, Math.min(b.right - 7, W - 16, o.x)), side = 0; if (x < b.left || x > b.right) continue;
      if (b.checkCollision.down && b.top < o.y && o.x > b.left - 8 && o.x < b.right + 8) { side = o.x - b.left < b.right - o.x ? 1 : -1; x = side > 0 ? b.left - 9 : b.right + 9; if (x < 10 || x > W - 10) continue; }      // (solid from below: round the end of it)
      const d = Math.hypot(x - o.x, b.top - o.y); if (d > UP_REACH) continue; const sc = d - (on ? 1.3 * (feet - b.top) : 0) + ((x - o.x) * o.facing < -12 ? 25 : 0); if (sc < bs) { bs = sc; best = { x, y: b.top, side }; }
    }
    this.at = best;
  }
  end(ok) { this.dead = true; const o = this.owner; if (o && o.tether === this) o.tether = null; if (o && !o.dead) { o.specialCd = this.wait; if (ok) this.scene.sfx.play('catch', { x: o.x, rate: 1.2 }); if (o.move && o.move.keepHeld) o.endActive(); } }
  home(dt, sp) { const [tx, ty] = this.tip(this.owner), d = Math.hypot(tx - this.x, ty - this.y) || 1, m = Math.min(d, sp * dt); this.x += (tx - this.x) / d * m; this.y += (ty - this.y) / d * m; return d < 12; }
  touching(f, r = 6) { const b = f.body; return this.x > b.left - r && this.x < b.right + r && this.y > b.top - r && this.y < b.bottom + r; }
  /** did the hook go through him on its way from `from` to where it is now? */
  passed(f, from, r = 6) { const b = f.body, a = Math.min(from, this.x), c = Math.max(from, this.x); return c > b.left - r && a < b.right + r && this.y > b.top - r - 8 && this.y < b.bottom + r; }
  each(fn) { for (const f of this.scene.targets) if (f !== this.owner && !f.dead && !f.dying && f.team !== this.owner.team && !this.hits[f.uid]) fn(f); }
  update(dt) {
    const s = this.scene, o = this.owner; if (!o || o.dead) { this.dead = true; if (o && o.tether === this) o.tether = null; return; }
    this.t += dt; this.pt += dt; if (o.stun > 0 && this.phase < 2) { this.phase = 2; this.pt = 0; }      // (hit while fishing: the line goes slack)
    if (this.t > 2.2) { this.end(false); return; }
    if (this.phase === 2) { if (!this.free) { this.free = true; if (o.move && o.move.keepHeld) o.endActive(); } if (this.home(dt, 900)) this.end(true); }      // (he can move again while the hook comes home)
    else if (this.mode === 'throw') {
      if (this.phase === 0) {
        const from = this.swept ? this.x : o.x; this.swept = true; this.x += this.facing * OUT * dt;      // (the first step starts at his own body: the rod's tip is already past someone who stands close)
        this.y += 60 * this.pt * dt; const gy = s.groundAt(this.x, this.y); if (this.y > gy - 3) this.y = gy - 3;
        this.each((f) => { if (this.phase || !this.passed(f, from)) return; this.hits[f.uid] = 1; const r = s.hookHit(this, f, { dmg: 6, dir: this.facing, angle: 0.3, mul: 0.25 }); this.pt = 0; if (r === 'hit') { this.phase = 1; this.prey = f; this.wait = 3; } else this.phase = 2; });
        if (this.phase === 0 && Math.abs(this.x - o.x) > LINE + 30) { this.phase = 2; this.pt = 0; }
      } else {                                                                            // reeled in: he comes to just in front of you
        const f = this.prey, to = o.x + this.facing * 26, dx = to - f.x; this.x = f.x; this.y = f.y - 4;
        if (f.dead || f.dying || this.pt > 0.45 || Math.abs(dx) < 8) { if (!f.dead && f.setVelocity && f.stun !== undefined) { f.setVelocityX(0); f.stun = 0.42; } this.phase = 2; this.pt = 0; this.prey = null; }
        else if (f.setVelocity && f.stun !== undefined) { f.stun = Math.max(f.stun, 0.12); f.setVelocity(Math.sign(dx) * Math.min(430, 120 + Math.abs(dx) * 6), this.pt < 0.1 ? -110 : f.body.velocity.y); } else if (f.vx !== undefined) f.vx = Math.sign(dx) * 260;
      }
    } else if (this.mode === 'up') {
      if (this.phase === 0) {
        const to = this.at || { x: o.x + this.facing * 26, y: o.y - 96 }, d = Math.hypot(to.x - this.x, to.y - this.y) || 1, m = Math.min(d, 900 * dt); this.x += (to.x - this.x) / d * m; this.y += (to.y - this.y) / d * m;
        this.each((f) => { if (this.touching(f, 9)) { this.hits[f.uid] = 1; s.hookHit(this, f, { dmg: 6, dir: this.facing, angle: 1.35, mul: 0.7 }); } });
        if (d <= m + 1) { this.pt = 0; if (this.at) { this.phase = 1; s.sfx.play('bombSet', { x: this.x, rate: 1.5 }); } else { this.phase = 2; o.setVelocityY(Math.min(o.body.velocity.y, -330)); } }
      } else {
        const dx = this.at.x - o.x, dy = this.at.y - 34 - o.y, d = Math.hypot(dx, dy) || 1; o.setVelocity(dx / d * 470, dy / d * 470);
        if (d < 14 || this.pt > 0.5) { o.setVelocity(this.at.side ? this.at.side * 150 : o.body.velocity.x * 0.3, this.at.side ? -250 : -190); this.phase = 2; this.pt = 0; }
      }
    } else {                                                                              // along the floor, then the yank
      const fl = s.floorAt(o.x, o.body.bottom - 4) ?? o.body.bottom, reach = 104, k = this.phase === 0 ? Math.min(1, this.pt / 0.2) : 1 - Math.min(1, (this.pt - 0) / 0.2); this.y = fl - 3; this.x = o.x + this.facing * (18 + reach * k);
      if (this.phase === 0 && this.pt >= 0.24) { this.phase = 1; this.pt = 0; s.sfx.play('whoosh', { x: this.x, rate: 1.5 }); }
      else if (this.phase === 1) { this.each((f) => { if (Math.abs(f.x - this.x) < 16 && Math.abs(f.body.bottom - fl) < 14) { this.hits[f.uid] = 1; s.hookHit(this, f, { dmg: 8, dir: -this.facing, angle: 1.1, mul: 0.75, trip: true }); this.wait = 2.8; } }); if (this.pt >= 0.2) { this.phase = 2; this.pt = 0; } }
    }
    if (!this.dead) this.look();
  }
  look() {
    const g = this.g, o = this.who(); g.clear(); if (!o || o.dead) return; const [tx, ty] = this.tip(o), x = Math.round(this.x), y = Math.round(this.y), d = Math.hypot(x - tx, y - ty), sag = this.phase === 1 ? 0 : Math.min(14, d * 0.12); let px = tx, py = ty;
    for (let i = 1; i <= 12; i++) { const u = i / 12, qx = tx + (x - tx) * u, qy = ty + (y - ty) * u + Math.sin(u * Math.PI) * sag; g.lineStyle(1, 0x0a060e, 0.55).lineBetween(Math.round(px), Math.round(py) + 1, Math.round(qx), Math.round(qy) + 1); g.lineStyle(1, 0xf0e8e4, 1).lineBetween(Math.round(px), Math.round(py), Math.round(qx), Math.round(qy)); px = qx; py = qy; }
    const f = this.facing;      // a red and white float, and the hook under it
    g.fillStyle(0x0a060e, 1).fillRect(x - 3, y - 7, 6, 7); g.fillStyle(0xe03c3c, 1).fillRect(x - 2, y - 6, 4, 3); g.fillStyle(0xffffff, 1).fillRect(x - 2, y - 3, 4, 2); g.fillStyle(0xff7a50, 1).fillRect(x - 2, y - 6, 1, 1);
    g.fillStyle(0x0a060e, 1).fillRect(x - 1, y, 3, 5).fillRect(x - f * 4 + (f < 0 ? -2 : 0), y + 2, 4, 4); g.fillStyle(0xbccadf, 1).fillRect(x, y, 1, 4).fillRect(x - f * 2, y + 4, 2, 1).fillRect(x - f * 3, y + 3, 1, 1);
  }
  view(dt) { const k = Math.min(1, dt * 30 + 0.1); if (Math.abs(this.tx - this.x) + Math.abs(this.ty - this.y) > 90) { this.x = this.tx; this.y = this.ty; } else { this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; } this.t += dt; this.look(); }
  destroy() { this.dead = true; const o = this.owner; if (o && o.tether === this) o.tether = null; this.g.destroy(); }
}
