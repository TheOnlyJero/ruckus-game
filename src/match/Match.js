import { pixelText } from '../ui/PixelText.js';
import { BLAST } from '../levels/arena.js';
import { LEVEL } from '../levels/bigLevel.js';
import { Victory } from './Victory.js';
import { itemFrameTexture } from '../items/Bomb.js';

const WHITE = [244, 246, 250], GOLD = [0, 180, 255], RED = [255, 84, 56], GREY = [190, 196, 210];
const pctColor = (p) => (p < 30 ? WHITE : p < 60 ? [255, 226, 96] : p < 100 ? [255, 150, 50] : RED);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * The match: READY / FIGHT intro, the damage + stock HUD, knock-outs (slow motion, a burst at the edge, respawn),
 * the final K.O. and the results screen with a rematch. All timing here runs on REAL time, so slow motion never stretches the waits.
 */
export class Match {
  constructor(scene, fighters, { client = false } = {}) {
    this.client = client;      // online guest: no rules run here, the host's state is shown (syncState)
    this.s = scene; this.f = fighters; this.W = scene.view.w; this.H = scene.view.h;      // the SCREEN (HUD, banners). The level is this.A, and may be much wider
    this.A = scene.arena;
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
  /** the colour of a fighter's team in a 2v2 (blue / orange), or white */
  teamCol(f) { return this.s.teams ? (f.team ? [255, 150, 60] : [90, 160, 255]) : WHITE; }
  buildHud() {
    const s = this.s, W = this.W, N = this.f.length, many = N > 2, cw = (W - 16) / N, sc = many && cw < 118 ? 1 : 2, hz = many && s.isHorde;      // (Horde with 3 or 4: two small ones in each top corner, the middle belongs to the wave banner)
    this.hud = this.f.map((f, i) => {
      const left = hz ? i < 2 : !many ? i === 0 : true, small = hz || (many && cw < 118), x = hz ? (left ? 8 + i * 66 : W - 8 - (N - 1 - i) * 66) : many ? Math.round(8 + i * cw) : left ? 8 : W - 8, o = left ? 0 : 1;
      const name = s.uiAdd.image(x, 6, pixelText(s, many ? `P${i + 1}` : f.fname, this.teamCol(f), small ? 1 : sc)).setOrigin(o, 0).setDepth(60);
      const pct = s.uiAdd.image(x, 19, pixelText(s, '0%', WHITE, small ? 2 : 3)).setOrigin(o, 0).setDepth(60);
      const pips = [], py = small ? 36 : 43;
      for (let k = 0; k < f.stocks; k++) pips.push(s.uiAdd.image(left ? x + k * 11 : x - 9 - k * 11, py, this.icon(f.colors.near)).setOrigin(0, 0).setDepth(60));
      const it = f.item ? s.uiAdd.image(left ? x + 1 : x - 1, py + 11, itemFrameTexture(s, f.item, 0).key).setOrigin(o, 0).setDepth(60).setScale(f.item.hudScale || 1) : null;      // the item: lit when it is ready, dim while it grows back
      const tw = f.twins ? s.uiAdd.image(left ? x + (small ? 34 : 62) : x - (small ? 34 : 62), small ? 21 : 25, pixelText(s, '0%', WHITE, small ? 1 : 2)).setOrigin(o, 0).setDepth(60) : null;      // (the second twin's own damage)
      return { name, pct, pips, it, tw, twp: -1, shown: -1, shake: 0, small, left, x };
    });
  }
  updateHud(rdt) {
    this.f.forEach((f, i) => {
      const h = this.hud[i], p = Math.min(999, Math.round(f.percent));
      if (p !== h.shown) { if (p > h.shown && h.shown >= 0) h.shake = 0.18; h.shown = p; h.pct.setTexture(pixelText(this.s, `${p}%`, pctColor(p), h.small ? 2 : 3)); }
      h.pct.setAlpha(this.s.big && p >= LEVEL.boomWarn && Math.floor(this.t * 8) % 2 ? 0.35 : 1);      // about to blow up
      h.shake = Math.max(0, h.shake - rdt);
      h.pct.y = 19 + (h.shake > 0 ? (Math.floor(h.shake * 40) % 2 ? -2 : 2) : 0);
      h.pips.forEach((pip, k) => pip.setAlpha(k < f.stocks ? 1 : 0.22));
      if (h.tw) { const q = f.twins.alive ? Math.min(999, Math.round(f.twins.b.percent)) : -2; h.tw.setX(h.left ? h.x + h.pct.width + 6 : h.x - h.pct.width - 6); if (q !== h.twp) { h.twp = q; h.tw.setTexture(pixelText(this.s, q < 0 ? 'OUT' : `${q}%`, q < 0 ? GREY : pctColor(q), h.small ? 1 : 2)); } }
      if (h.it) h.it.setAlpha(f.itemReady ? 1 : 0.25);
    });
  }

  // ---------------------------------------------------------------- effects (real time)
  banner(text, col, scale, hold = 0.9, y = 0.3) {
    const s = this.s, cx = Math.round(this.W / 2), cy = Math.round(this.H * y);
    const big = pixelText(s, text, col, scale + 4), fin = pixelText(s, text, col, scale);
    const img = s.uiAdd.image(cx, cy, big).setDepth(90).setAlpha(0.6);
    this.banners.push({ img, big, fin, t: 0, hold, cx, cy }); return img;
  }
  flash(alpha = 0.7, dur = 0.18, col = 0xffffff) {
    const r = this.s.uiAdd.rectangle(0, 0, this.W, this.H, col, alpha).setOrigin(0, 0).setDepth(95);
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
    const s = this.s, r0 = s.camera.rect, cx = r0.x + r0.w / 2, cy = r0.y + r0.h / 2, ang = Math.atan2(cy - y, cx - x);
    s.fxAt = { x, t: s.time.now };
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
    if (state === 'over' && this.state !== 'over') { this.winner = this.f[win] || this.f[0]; this.showResults(); }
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
        if (f.dead) {                                                           // knocked out: back after a moment, unless that was his last stock
          if (f.stocks > 0 && f.respawnT > 0 && (f.respawnT -= rdt) <= 0) this.respawn(f);
          continue;
        }
        const { x, y } = f;
        // out of the arena = out. Three ways to be out: past the blast zone, a broken position (NaN / infinity, which no comparison catches), or stuck off the screen for a while
        // (knocked hard enough to be hidden past the edge, but not yet past the blast zone, and never getting back)
        const off = x < -10 || x > this.A.w + 10 || y < -40 || y > this.A.h + 10;
        f.offT = off ? (f.offT || 0) + rdt : 0;
        if (this.s.skyforge && this.s.skyforge.floats(f)) { f.offT = 0; continue; }      // (SKYFORGE's low gravity: a jump out of the top of the screen comes down again)
        if (!Number.isFinite(x) || !Number.isFinite(y) || x < -BLAST || x > this.A.w + BLAST || y < -BLAST - 50 || y > this.A.h + BLAST || f.offT > 1.5) { f.offT = 0; if (this.s.skyforge && this.s.skyforge.save(f)) continue; this.knockOut(f); break; }
        if (this.s.big && !this.s.training && f.percent >= LEVEL.boomPct) { this.boomOut(f); break; }
      }
    } else if (this.state === 'finish') {
      this.koT += rdt;
      if (this.koT > 1.9 && !(this.s.wild && this.s.wild.film(rdt))) this.showResults();      // (the replay of the final blow comes first)
    } else if (this.state === 'over') {
      this.koT += rdt; this.vic.update(rdt);
      if (this.koT > 1.0) {
        if (this.pressed) this.rematch();
        else if (this.lobbyKey) this.toLobby();
      }
    }
  }

  /** online: a rematch needs EVERY player to press it (a player who left does not count). Each side shows how many are ready on the button. */
  rematch() {
    const n = this.s.netSession;
    if (n && !n.host) { if (!this.asked) { this.asked = true; n.client.send({ k: 'rematch' }); this.s.sfx.play('select'); this.paintReady(); } return; }      // a guest says it is ready, the host decides
    if (n) { if (!this.hostReady) { this.hostReady = true; this.s.sfx.play('select'); this.tellReady(); } this.checkAll(); return; }
    this.go();
  }
  /** host: guest `slot` pressed rematch */
  guestReady(slot = 1) { (this.ready || (this.ready = new Set())).add(slot); this.tellReady(); this.checkAll(); }
  /** host: a guest left while the win screen was up */
  guestGone() { this.tellReady(); this.checkAll(); }
  /** host: who has to press it: the host and every guest still playing (not a slot a bot has taken over) */
  humans() { const n = this.s.netSession; return [...n.client.slots].filter((sl) => !this.s.slotBrains[sl]); }
  checkAll() { const r = this.ready || new Set(); if (this.hostReady && this.humans().every((sl) => r.has(sl))) this.go(); }
  tellReady() {
    const n = this.s.netSession; if (!n || !n.host) { return; }
    const r = this.ready || new Set(), hs = this.humans(); this.readyN = (this.hostReady ? 1 : 0) + hs.filter((sl) => r.has(sl)).length; this.readyOf = 1 + hs.length;
    n.client.send({ k: 'rm', n: this.readyN, of: this.readyOf, h: !!this.hostReady }); this.paintReady();
  }
  /** guest: the host says how many are ready */
  setReady(n, of, h) { this.readyN = n; this.readyOf = of; this.hostIsReady = !!h; this.paintReady(); }
  paintReady() {
    const n = this.s.netSession; if (!n || !this.vic || !this.vic.setRematchText) return;
    const mine = n.host ? this.hostReady : this.asked, c = this.readyN || 0, of = this.readyOf || (n.loadout ? n.loadout.players.length : 2);
    this.vic.setRematchText(mine ? (c >= of ? 'STARTING' : `WAITING ${c}/${of}`) : c > 0 ? `REMATCH ${c}/${of}` : 'REMATCH');
  }
  go() {
    const n = this.s.netSession;
    if (n && !this.restarting) n.client.send({ k: 'restart', r: ++n.round });
    if (this.restarting) return; this.restarting = true; this.s.sfx.play('select'); this.leave(); this.s.setSlow(1);
    this.s.game.sf = null;      // (SKYFORGE: a rematch starts at round 1)
    if (!n) { this.s.game.keepSize = false; this.s.game.refit(); }      // (between two matches it may take the new size of the window)
    if (!n && this.s.botRoll) this.s.game.rematchLoad = { bot: this.s.botWhich, roll: this.s.botRoll };      // a rematch: same rules, stage, fighters, traits and cosmetics (the opponent's look is kept)
    this.s.scene.restart(); }
  toLobby() {
    const n = this.s.netSession;
    if (n && !this.restarting) { if (n.host) n.client.send({ k: 'lobby' }); this.restarting = true; this.leave(); this.s.setSlow(1); n.end(); this.s.scene.start('LobbyScene'); return; }
    if (this.restarting) return; this.restarting = true; this.s.sfx.play('select'); this.leave(); this.s.setSlow(1); this.s.scene.start('LobbyScene'); }
  leave() { const t = this.s.touch; t.onTap = null; t.show(true); }

  /** the HUD icon follows the fighter's (new) item */
  refreshItem(f) { const h = this.hud && this.hud[this.f.indexOf(f)]; if (h && h.it && f.item) h.it.setTexture(itemFrameTexture(this.s, f.item, 0).key).setScale(f.item.hudScale || 1); }
  respawn(f) {
    const i = this.f.indexOf(f), N = this.f.length, W = this.A.w; let x = N === 2 ? W / 2 + (i === 0 ? -60 : 60) : W * (i + 1) / (N + 1);
    if (this.s.big) {                                                             // beside the nearest one still in, or where he was
      const at = Number.isFinite(f.x) ? f.x : W / 2, o = this.f.filter((q) => q !== f && !q.dead).sort((a, b) => Math.abs(a.x - at) - Math.abs(b.x - at))[0];
      x = o ? o.x + (o.x > W / 2 ? -1 : 1) * LEVEL.respawnDist : at; x = clamp(x, 90, W - 90); f.gateX = null;
    }
    if (this.s.itemRandom && !this.s.guest) this.s.rerollItem(f);
    if (this.s.wildWorld && this.s.wildWorld.g.shape !== 'flat') { const l = this.s.wildWorld.g.segs.slice().sort((a, b) => Math.abs((a.x0 + a.x1) / 2 - x) - Math.abs((b.x0 + b.x1) / 2 - x))[0]; x = clamp(x, l.x0 + 30, l.x1 - 30); }
    f.respawn(Math.round(x), 10); if (this.s.wild) this.s.wild.back(f); f.facing = x < W / 2 ? 1 : -1; f.setFlipX(f.facing < 0); if (f.twins) f.twins.back();
    this.s.sfx.play('respawn', { x: f.x });
  }
  /** BIG LEVEL: too much damage. No need to be thrown out: he goes up in a blast where he stands, and that is a lost stock */
  boomOut(f) {
    const s = this.s, x = Math.round(f.x), y = Math.round(f.y);
    s.boom(x, y, 'blast'); s.vfx('ring', x, y, 1, 60, 2); s.popText(x, y - 34, 'BOOM!', RED); this.knockOut(f);
  }
  /** HORDE: nobody has a stock left */
  hordeOver(f) {
    if (this.state === 'finish' || this.state === 'over') return;
    this.state = 'finish'; this.koT = 0; this.loser = f; this.winner = this.f.slice().sort((x, y) => (y.stats.dealt || 0) - (x.stats.dealt || 0))[0]; this.f.forEach((o) => { o.locked = true; });
    this.slow(0.2, 1.7); this.s.hitStop(0.2); this.banner('GAME OVER', RED, 8, 1.3, 0.34); this.flash(0.9, 0.3); this.s.sfx.play('koFinal'); if (this.s.horde) this.s.horde.onOver(); else { this.titleText = 'ERASED'; this.winLabel = 'THE DOODLER WINS THIS PAGE'; }
  }
  knockOut(f) {
    if (f.twins && f.twins.takeOver()) return;      // (TWINS: the other one fights on, no stock is lost)
    const ex = clamp(f.x, 0, this.A.w), ey = clamp(f.y, Math.max(0, this.s.camera.rect.y), this.A.h), mid = this.s.camera.cx;
    f.stocks--; f.die(); f.respawnT = 1.1;
    this.koBurst(ex, ey);
    { const fin = !this.s.horde && !this.s.boss && !this.s.skyforge && this.f.filter((o) => o.stocks > 0 && o !== f).length <= 1; const by = this.f.includes(f.lastAtt) ? f.lastAtt : this.f.find((o) => o !== f && o.team !== f.team); this.s.impactFrame(ex, ey, ex < mid ? 1 : -1, fin ? 'final' : 'ko', this.s.impactWho(by, f)); if (this.s.wild) this.s.wild.ko(f, ex, ey, fin, by); }      // every K.O. gets an impact frame; the match-ending one is the big 3-frame one
    const alive = this.f.filter((o) => o.stocks > 0), sides = new Set(alive.map((o) => o.team));      // the match is over when one fighter (or one team) is left
    if (this.s.horde || this.s.boss) {                                                           // HORDE: it ends when every human is out of stocks, not when one side is left
      if (alive.length === 0) this.hordeOver(f);
      else { this.banner(`P${this.f.indexOf(f) + 1} OUT`, RED, 3, 0.9, 0.3); this.slow(0.35, 0.55); this.s.hitStop(0.12); }
      return;
    }
    if (this.s.skyforge) { this.s.skyforge.onKo(f); return; }                       // SKYFORGE counts rounds and points itself
    if (sides.size <= 1) {
      this.state = 'finish'; this.koT = 0; this.loser = f; this.winner = alive[0] || f;
      const s = this.s; if (s.teams) this.winLabel = this.winner.team ? 'ORANGE TEAM WINS' : 'BLUE TEAM WINS';
      this.f.forEach((o) => { o.locked = true; });
      this.slow(0.16, 1.9); this.s.hitStop(0.2);
      this.banner('K.O.!', RED, 10, 1.3, 0.34); this.flash(0.9, 0.3); this.s.sfx.play('koFinal');
    } else {
      if (f.stocks <= 0) this.banner(`P${this.f.indexOf(f) + 1} OUT`, RED, 3, 0.9, 0.3);
      this.slow(0.35, 0.55); this.s.hitStop(0.12);
    }
  }

  showResults() {
    const s = this.s; if (s.netSession) s.netSession.record = false;      // online: the win screen runs by itself on each side
    this.state = 'over'; this.koT = 0; s.setSlow(1); if (s.teams && !this.winLabel) this.winLabel = this.winner.team ? 'ORANGE TEAM WINS' : 'BLUE TEAM WINS';
    this.hud.forEach((h) => { h.name.setVisible(false); h.pct.setVisible(false); h.pips.forEach((p) => p.setVisible(false)); if (h.it) h.it.setVisible(false); });
    this.f.forEach((f) => f.comboLabel.setVisible(false));
    this.vic = new Victory(s, this, this.winner);
    s.touch.show(false); s.touch.onTap = (fx, fy) => { if (this.koT > 0.8) this.vic.tap(fx, fy); };
    s.events.once('shutdown', () => this.leave());
    this.flash(0.9, 0.25);
  }
}
