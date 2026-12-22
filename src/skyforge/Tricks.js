import { key } from './stage.js';
import { asFoe } from './senses.js';
import { LAUNCH } from './traps.js';
import { PLAYER } from '../config.js';

const FOG = { x: 150, y: 98 };      // half the size of what a fog machine hides, px (the picture is a little bigger: assets/skyforge/sabotage/fogbank.png)

/** The parts that work on what the others SEE or BELIEVE: the fog bank, the paint and the decoy's disguise. What is fair to know is decided here (hidden), so the cards, the bots and the screens agree. */
export class Tricks {
  constructor(sf) { this.sf = sf; this.s = sf.s; this.n = 0; this.lifted = false; this.g = this.s.add.graphics().setDepth(39.6); this.dummies = new Map(); this.banks = []; }
  /** may `who` not see this built part yet? (who = -1: everybody is looking) */
  hidden(q, who) {
    if (this.lifted || q.owner === who || (q.painted && q.painted.length)) return false; const x = q.x + q.w / 2, y = q.y + q.h / 2;
    return this.sf.state.placed.some((m) => m.id === 'fog' && m.owner === q.owner && ((m.x + m.w / 2 - x) / FOG.x) ** 2 + ((m.y + m.h / 2 - y) / FOG.y) ** 2 < 1);
  }
  /** who is looking at the screen now */
  viewer() { const sf = this.sf; return sf.phase === 'build' && sf.view && sf.view.who !== undefined ? sf.view.who : sf.state.two ? -1 : 0; }
  /** FIGHT: the fog is gone */
  lift() {
    if (this.lifted) return; this.lifted = true; const l = this.sf.works.list; l.forEach((o) => { o.img.setVisible(true).setDepth(o.depth); o.pip.setVisible(!o.p.hide); if (o.tag) o.tag.setVisible(true); });
    if (this.banks.length) this.s.sfx.play('whooshLow', { x: this.banks[0].x, vol: 1 }); this.banks.forEach((b) => this.s.tweens.add({ targets: b, alpha: 0, scaleX: 1.35, scaleY: 1.2, duration: 700, onComplete: () => b.destroy() })); this.banks = [];
  }
  /** every frame, in every phase */
  tick() {
    const W = this.sf.works, t = this.s.time.now / 1000, g = this.g; g.clear(); this.n++;
    if (this.n > 6 && this.sf.phase !== 'clash') for (const o of W.list) if (o.p.kind === 'decoy' && !o.dressed) this.dress(o);      // (his picture has been drawn by then, and he stands still)
    if (!this.lifted) {
      const who = this.viewer(); this.banks = this.banks.filter((b) => { if (W.list.includes(b.o)) return true; b.destroy(); return false; });
      for (const o of W.list) {
        if (o.p.kind === 'fog') { if (!o.bank) { o.bank = this.s.add.image(o.cx, o.cy, key('sabotage/fogbank')).setDepth(39); o.bank.o = o; this.banks.push(o.bank); } o.bank.setPosition(Math.round(o.cx + Math.sin(t * 0.5 + o.cx) * 5), Math.round(o.cy + Math.sin(t * 0.8) * 2)).setAlpha(o.r.owner === who ? 0.28 : 1); }
        const v = !this.hidden(o.r, who); o.img.setVisible(v).setDepth(o.r.painted ? 39.4 : o.depth); o.pip.setVisible(v && !o.p.hide); if (o.tag) o.tag.setVisible(v);
      }
    }
    if (this.sf.phase === 'build') for (const o of W.list) if (o.p.kind === 'catapult' && !this.hidden(o.r, this.viewer())) {      // where it will throw
      const [vx, vy] = LAUNCH[o.r.rot % 4]; for (let i = 1; i <= 16; i++) { const q = i * 0.1; g.fillStyle(0xffffff, 0.9 - i * 0.04).fillRect(Math.round(o.cx + vx * q) - 1, Math.round(o.r.y + vy * q + PLAYER.gravity * q * q / 2) - 1, 2, 2); }
    }
    for (const o of W.list) if (o.r.painted && o.r.painted.length && !o.broken) {      // wet paint
      const r = o.r, a = 0.55 + 0.45 * Math.sin(t * 5); g.fillStyle(0x8cff5a, a); g.fillRect(r.x - 2, r.y - 2, r.w + 4, 1).fillRect(r.x - 2, r.y + r.h + 1, r.w + 4, 1).fillRect(r.x - 2, r.y - 1, 1, r.h + 2).fillRect(r.x + r.w + 1, r.y - 1, 1, r.h + 2); g.fillStyle(0x58c83c, 0.28).fillRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2); for (let i = 0; i < 3; i++) g.fillStyle(0x8cff5a, 0.9).fillRect(Math.round(r.x + (i + 0.6) * r.w / 3.2), r.y + r.h + 2, 1, 2 + Math.floor((t * 3 + i * 2) % 5));
    }
  }

  /** the dummy puts on its owner's face: a still photo of his picture (and wings), standing on the same feet */
  dress(o) {
    const s = this.s, f = s.fighters[o.r.owner], src = f.texture.getSourceImage(), wing = f.wingTex && f.wingImg && f.wingImg.visible ? f.wingTex.getSourceImage() : null, w = wing ? wing.width : src.width, k = 'sf_dummy_' + f.slot; o.dressed = true;
    if (s.textures.exists(k) && !(this.shot || (this.shot = new Set())).has(k)) s.textures.remove(k);      // (a picture from an earlier round)
    if (!s.textures.exists(k)) { const c = s.textures.createCanvas(k, w, w), d = c.context; if (wing) d.drawImage(wing, 0, 0); d.drawImage(src, (w - src.width) / 2, (w - src.height) / 2); c.refresh(); } this.shot = (this.shot || new Set()).add(k);
    const up = f.y - f.body.bottom; o.img.setTexture(k).setOrigin(0.5, 0.5).setPosition(Math.round(o.cx), Math.round(o.r.y + o.r.h + up)).setFlipX(!!o.r.rot); o.depth = f.depth - 0.2; o.img.setDepth(o.depth);
    if (s.tags) { o.tag = s.add.image(Math.round(o.cx), Math.round(o.img.y - 24), s.tags[f.slot].texture.key).setOrigin(0.5, 1).setDepth(54); }
  }
  /** a standing decoy as something that can be aimed at and hit like a fighter (creatures and bots use it) */
  dummy(o) {
    if (this.dummies.has(o)) return this.dummies.get(o); const r = o.r, W = this.sf.works, f = this.s.fighters[r.owner];
    const d = asFoe({ x: o.cx, y: r.y + r.h - 28, uid: 8000 + this.dummies.size, slot: r.owner, team: f.team, thing: o, stats: { hits: 0, dealt: 0 }, lastHitBy: {}, setVelocity() {}, setVelocityX() {}, setVelocityY() {}, receive: (h) => { if (o.broken) return 'none'; W.damage(o, h.dmg); return 'hit'; },
      body: { left: o.cx - 8, right: o.cx + 8, top: r.y, bottom: r.y + r.h, x: o.cx - 8, y: r.y, width: 16, height: r.h, velocity: { x: 0, y: 0 }, blocked: { down: true }, touching: { down: true } } });
    this.dummies.set(o, d); return d;
  }
  /** the standing decoys of the rivals of `slot` within `reach` px of x, nearest first */
  decoys(slot, x = 0, y = 0, reach = 1e9) { return this.sf.works.list.filter((o) => o.p.kind === 'decoy' && !o.broken && o.r.owner !== slot).map((o) => [Math.abs(o.cx - x) + Math.abs(o.cy - y), o]).filter((q) => q[0] < reach).sort((a, b) => a[0] - b[0]).map((q) => this.dummy(q[1])); }
}
