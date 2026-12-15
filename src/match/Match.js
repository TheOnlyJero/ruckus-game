import { pixelText } from '../ui/PixelText.js';
import { BLAST } from '../levels/arena.js';
import { Victory } from './Victory.js';
import { itemFrameTexture } from '../items/Bomb.js';

const WHITE = [244, 246, 250], GOLD = [255, 214, 70], RED = [255, 84, 56], GREY = [190, 196, 210];
const pctColor = (p) => (p < 30 ? WHITE : p < 60 ? [255, 226, 96] : p < 100 ? [255, 150, 50] : RED);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * The match: READY / FIGHT intro, the damage + stock HUD, knock-outs (slow motion, a burst at the edge, respawn),
 * the final K.O. and the results screen with a rematch. All timing here runs on REAL time, so slow motion never stretches the waits.
 */
export class Match {
  constructor(scene, fighters, { client = false } = {}) {
    this.client = client;      // online guest: no rules run here, the host's state is shown (syncState)
    this.s = scene; this.f = fighters; this.W = scene.arena.w; this.H = scene.arena.h;
    this.state = 'intro'; this.t = 0; this.koT = 0; this.slowT = 0; this.over = null; this.banners = []; this.flashes = []; this.resultItems = [];
    this.buildHud();
    fighters.forEach((f) => { f.locked = true; });
  }
  get fighting() { return this.state === 'fight'; }

  // ---------------------------------------------------------------- HUD
  icon(col) {
    const key = `stock_${col.join('-')}`, s = this.s;
    if (s.textures.exists(key)) return key;
    const tex = s.textures.createCanvas(key, 9, 9), c = tex.getContext();
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
      const d = Math.hypot(x - 4, y - 4);
      if (d <= 4.3) { c.fillStyle = d > 3.2 ? `rgb(${WHITE})` : `rgb(${col})`; c.fillRect(x, y, 1, 1); }
    }
    tex.refresh(); return key;
  }
  buildHud() {
    const s = this.s, W = this.W;
    this.hud = this.f.map((f, i) => {
      const left = i === 0, x = left ? 8 : W - 8, o = left ? 0 : 1;
      const name = s.add.image(x, 6, pixelText(s, f.fname, WHITE, 2)).setOrigin(o, 0).setDepth(60);
      const pct = s.add.image(x, 19, pixelText(s, '0%', WHITE, 3)).setOrigin(o, 0).setDepth(60);
      const pips = [];
      for (let k = 0; k < f.stocks; k++) pips.push(s.add.image(left ? x + k * 11 : x - 9 - k * 11, 43, this.icon(f.colors.near)).setOrigin(0, 0).setDepth(60));
      const it = f.item ? s.add.image(left ? x + 1 : x - 1, 54, itemFrameTexture(s, f.item, 0).key).setOrigin(o, 0).setDepth(60) : null;      // the item: lit when it is ready, dim while it grows back
      return { name, pct, pips, it, shown: -1, shake: 0 };
    });
  }
  updateHud(rdt) {
    this.f.forEach((f, i) => {
      const h = this.hud[i], p = Math.min(999, Math.round(f.percent));
      if (p !== h.shown) { if (p > h.shown && h.shown >= 0) h.shake = 0.18; h.shown = p; h.pct.setTexture(pixelText(this.s, `${p}%`, pctColor(p), 3)); }
      h.shake = Math.max(0, h.shake - rdt);
      h.pct.y = 19 + (h.shake > 0 ? (Math.floor(h.shake * 40) % 2 ? -2 : 2) : 0);
      h.pips.forEach((pip, k) => pip.setAlpha(k < f.stocks ? 1 : 0.22));
      if (h.it) h.it.setAlpha(f.itemReady ? 1 : 0.25);
    });
  }

  // ---------------------------------------------------------------- effects (real time)
  banner(text, col, scale, hold = 0.9, y = 0.3) {
    const s = this.s, cx = Math.round(this.W / 2), cy = Math.round(this.H * y);
    const big = pixelText(s, text, col, scale + 4), fin = pixelText(s, text, col, scale);
    const img = s.add.image(cx, cy, big).setDepth(90).setAlpha(0.6);
    this.banners.push({ img, big, fin, t: 0, hold, cx, cy }); return img;
  }
  flash(alpha = 0.7, dur = 0.18, col = 0xffffff) {
    const r = this.s.add.rectangle(0, 0, this.W, this.H, col, alpha).setOrigin(0, 0).setDepth(95);
    this.flashes.push({ r, t: 0, dur, a: alpha });
  }
  slow(f, dur) { this.s.setSlow(f); this.slowT = dur; }
  tickFx(rdt) {
    for (const b of this.banners) {
      b.t += rdt;
      if (b.t < 0.06) b.img.setTexture(b.big).setPosition(b.cx, b.cy).setAlpha(0.6);                       // slams in big...
      else if (b.t < 0.22) b.img.setTexture(b.fin).setAlpha(1).setPosition(b.cx + (Math.floor(b.t * 60) % 2 ? 2 : -2), b.cy);   // ...lands with a shake
      else if (b.t < 0.22 + b.hold) b.img.setPosition(b.cx, b.cy);
      else { b.img.setAlpha(1 - (b.t - 0.22 - b.hold) / 0.25); if (b.t > 0.47 + b.hold) { b.img.destroy(); b.dead = true; } }
    }
    this.banners = this.banners.filter((b) => !b.dead);
    for (const f of this.flashes) { f.t += rdt; f.r.setAlpha(Math.max(0, f.a * (1 - f.t / f.dur))); if (f.t >= f.dur) { f.r.destroy(); f.dead = true; } }
    this.flashes = this.flashes.filter((f) => !f.dead);
    if (this.slowT > 0) { this.slowT -= rdt; if (this.slowT <= 0) this.s.setSlow(1); }
  }

  /** the big burst where a fighter leaves the screen */
  koBurst(x, y) {
    const s = this.s, cx = this.W / 2, cy = this.H / 2, ang = Math.atan2(cy - y, cx - x);
    const img = s.add.image(Math.round(x), Math.round(y), 'fx_big_1').setScale(2).setDepth(80);
    s.time.delayedCall(140, () => img.setTexture('fx_big_2'));
    s.time.delayedCall(300, () => img.destroy());
    for (let i = 0; i < 16; i++) {
      const a = ang + (Math.random() - 0.5) * 1.8, d = 24 + Math.random() * 46, c = i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xffd646 : 0xff8c32;
      const r = s.add.rectangle(Math.round(x), Math.round(y), 3, 3, c).setDepth(81);
      s.tweens.add({ targets: r, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, duration: 380 + Math.random() * 200, onComplete: () => r.destroy() });
    }
    s.cameras.main.shake(220, 0.008); this.flash(0.35, 0.12);
    s.sfx.play('ko', { x });
  }

  // ---------------------------------------------------------------- flow
  /** online guest: take the match state from a host snapshot. Only the win screen needs more than remembering it. */
  syncState(state, win) {
    if (state === 'over' && this.state !== 'over') { this.winner = this.f[win] || this.f[0]; this.loser = this.f.find((o) => o !== this.winner); this.showResults(); }
    else if (state !== 'over' && this.state !== 'over') this.state = state;
  }
  update(rdt) {
    this.t += rdt; this.tickFx(rdt); this.updateHud(rdt);
    if (this.client) {            // online guest: only the win screen runs here (and its buttons ask the host)
      if (this.state === 'over') { this.koT += rdt; this.vic.update(rdt); if (this.koT > 1.0) { if (this.pressed) this.rematch(); else if (this.lobbyKey) this.toLobby(); } }
      return;
    }
    if (this.state === 'intro') {
      if (!this.sawReady && this.t > 0.5) { this.sawReady = true; this.banner('READY?', WHITE, 5, 0.7); this.s.sfx.play('ready'); }
      if (this.t > 1.5) {
        this.banner('FIGHT!', GOLD, 7, 0.45); this.s.sfx.play('fight'); this.flash(0.8, 0.2); this.s.cameras.main.shake(180, 0.006);
        this.f.forEach((f) => { f.locked = false; }); this.state = 'fight';
      }
    } else if (this.state === 'fight') {
      for (const f of this.f) {
        if (f.dead) continue;
        const { x, y } = f;
        // out of the arena = out. Three ways to be out: past the blast zone, a broken position (NaN / infinity, which no comparison catches), or stuck off the screen for a while
        // (knocked hard enough to be hidden past the edge, but not yet past the blast zone, and never getting back)
        const off = x < -10 || x > this.W + 10 || y < -40 || y > this.H + 10;
        f.offT = off ? (f.offT || 0) + rdt : 0;
        if (!Number.isFinite(x) || !Number.isFinite(y) || x < -BLAST || x > this.W + BLAST || y < -BLAST - 50 || y > this.H + BLAST || f.offT > 1.5) { f.offT = 0; this.knockOut(f); break; }
      }
    } else if (this.state === 'ko') {
      this.koT += rdt;
      if (this.koT > 1.1) {
        const f = this.koFighter, i = this.f.indexOf(f);
        f.respawn(Math.round(this.W / 2 + (i === 0 ? -60 : 60)), 10); f.facing = i === 0 ? 1 : -1; f.setFlipX(f.facing < 0);
        this.state = 'fight'; this.s.sfx.play('respawn', { x: f.x });
      }
    } else if (this.state === 'finish') {
      this.koT += rdt;
      if (this.koT > 1.9) this.showResults();
    } else if (this.state === 'over') {
      this.koT += rdt; this.vic.update(rdt);
      if (this.koT > 1.0) {
        if (this.pressed) this.rematch();
        else if (this.lobbyKey) this.toLobby();
      }
    }
  }

  /** online: a rematch needs BOTH players to press it. Each side shows who is ready on the button. */
  rematch() {
    const n = this.s.netSession;
    if (n && !n.host) { if (!this.asked) { this.asked = true; n.client.send({ k: 'rematch' }); this.s.sfx.play('select'); this.paintReady(); } return; }      // the guest says it is ready, the host decides
    if (n) { if (!this.hostReady) { this.hostReady = true; this.s.sfx.play('select'); this.tellReady(); } this.checkBoth(); return; }
    this.go();
  }
  guestReady() { this.guestIsReady = true; this.tellReady(); this.checkBoth(); }
  /** host: both ready? then start */
  checkBoth() { if (this.hostReady && this.guestIsReady) this.go(); }
  tellReady() { const n = this.s.netSession; if (n && n.host) n.client.send({ k: 'rm', h: !!this.hostReady, g: !!this.guestIsReady }); this.paintReady(); }
  /** guest: the host says whether it is ready */
  setReady(h) { this.hostIsReady = !!h; this.paintReady(); }
  paintReady() {
    const n = this.s.netSession; if (!n || !this.vic || !this.vic.setRematchText) return;
    const mine = n.host ? this.hostReady : this.asked, theirs = n.host ? this.guestIsReady : this.hostIsReady;
    this.vic.setRematchText(mine && !theirs ? 'WAITING...' : !mine && theirs ? 'OPPONENT READY' : 'REMATCH');
  }
  go() {
    const n = this.s.netSession;
    if (n && !this.restarting) n.client.send({ k: 'restart' });
    if (this.restarting) return; this.restarting = true; this.s.sfx.play('select'); this.leave(); this.s.setSlow(1); this.s.scene.restart(); }
  toLobby() {
    const n = this.s.netSession;
    if (n && !this.restarting) { if (n.host) n.client.send({ k: 'lobby' }); this.restarting = true; this.leave(); this.s.setSlow(1); n.end(); this.s.scene.start('LobbyScene'); return; }
    if (this.restarting) return; this.restarting = true; this.s.sfx.play('select'); this.leave(); this.s.setSlow(1); this.s.scene.start('LobbyScene'); }
  leave() { const t = this.s.touch; t.onTap = null; t.show(true); }

  knockOut(f) {
    const ex = clamp(f.x, 0, this.W), ey = clamp(f.y, 0, this.H);
    f.stocks--; f.die(); this.koFighter = f; this.koT = 0;
    this.koBurst(ex, ey);
    if (f.stocks <= 0) {
      this.state = 'finish'; this.loser = f; this.winner = this.f.find((o) => o !== f);
      this.f.forEach((o) => { o.locked = true; });
      this.slow(0.16, 1.9); this.s.hitStop(0.2);
      this.banner('K.O.!', RED, 10, 1.3, 0.34); this.flash(0.9, 0.3); this.s.sfx.play('koFinal');
    } else {
      this.state = 'ko'; this.slow(0.35, 0.55); this.s.hitStop(0.12);
    }
  }

  showResults() {
    const s = this.s; if (s.netSession) s.netSession.record = false;      // online: the win screen runs by itself on each side
    this.state = 'over'; this.koT = 0; s.setSlow(1);
    this.hud.forEach((h) => { h.name.setVisible(false); h.pct.setVisible(false); h.pips.forEach((p) => p.setVisible(false)); if (h.it) h.it.setVisible(false); });
    this.f.forEach((f) => f.comboLabel.setVisible(false));
    this.vic = new Victory(s, this, this.winner);
    s.touch.show(false); s.touch.onTap = (fx, fy) => { if (this.koT > 0.8) this.vic.tap(fx, fy); };
    s.events.once('shutdown', () => this.leave());
    this.flash(0.9, 0.25);
  }
}
