/**
 * SKYFORGE inside a normal match (the way the Horde has its own controller). GameScene builds the fighters and runs the fight; this runs the round around it:
 *   show (the whole map) -> draft (DraftView) -> build (BuildView, bots in between) -> clash (the ordinary Match: READY, FIGHT, one life; Works + Crew + the rising void) -> outro (the whole map again) -> score (ScoreView) -> next round
 * Every round is a fresh start of GameScene; what lasts is in state.js. Local only for now. Design and roadmap: docs/SKYFORGE.md.
 */
import { ROUND_KIT, partById } from './parts.js';
import { TIME, TARGET, grid, canPlace } from './rules.js';
import { makePool } from './draft.js';
import { Ledger, scoreRound, matchWinner } from './score.js';
import { SkyNav } from './SkyNav.js';
import { Crew } from './Crew.js';
import { Works } from './Works.js';
import { SkyBrain } from './SkyBrain.js';
import { DraftView } from './DraftView.js';
import { BuildView } from './BuildView.js';
import { ScoreView } from './ScoreView.js';
import { nextBuild } from './botBuild.js';
import { pixelText } from '../ui/PixelText.js';
import { isPC } from '../input/device.js';

const GOLD = [255, 214, 70], RED = [255, 84, 56], VIOLET = [190, 130, 255];
const VOID_SPEED = 9, BOT_PARTS = { easy: 8, normal: 10, hard: 13, insane: 16 };      // px per second; parts a bot places per round at most

export class Skyforge {
  /** map = { isles } (in player order) at their real height */
  constructor(scene, map) {
    const s = this.s = scene, a = s.arena; this.isles = map.isles; this.land = map.isles; this.state = s.game.sf; this.g = grid(a.w, a.gy);
    this.W = { isles: map.isles, placed: this.state.placed }; this.held = new Set();
    this.keys = this.mouse = !!isPC(); this.button = 0; this.down = false; this.ledger = new Ledger(this.state.n); this.kos = []; this.endT = null; this.started = false; this.voidY = null; this.view = null;
    this.nav = new SkyNav(s); this.crew = new Crew(this); this.works = new Works(this); this.voidG = s.add.graphics().setDepth(60);
    this.brains = s.fighters.map((f, i) => (this.human(i) ? null : new SkyBrain(this, this.state.diff)));
    for (const f of s.fighters) { f.locked = true; f.skyJumps = 1; const take = f.receive.bind(f); f.receive = (h) => { const was = f.percent, r = take(h); if (r === 'hit' && h.src && h.src.slot != null) this.ledger.hit(f.slot, h.src.slot, f.percent - was, h.src.build, this.works.now); return r; }; }      // every blow in the game goes through receive: the one place to write down who did it
    this.hud(); this.listen();
    if (!this.state.pool) this.state.pool = makePool();
    const cam = s.camera; cam.minZoom = 0.35; cam.group = () => s.fighters.filter((f, i) => this.human(i)); cam.direct = { all: true };      // (two on one screen: only the humans count)
    this.names = s.fighters.map((f, i) => s.uiAdd.image(0, 0, pixelText(s, this.name(i), this.tint(i), 2, 1)).setOrigin(0.5, 1).setDepth(61).setVisible(false));
    this.phase = 'show'; this.t = TIME.show; this.hudShow(false); this.view = this.skip(); s.match.banner(`ROUND ${this.state.round}`, GOLD, 6, 1.5, 0.2);
  }
  human(i) { return this.state.looks[i].human; }
  name(i) { return this.state.n > 2 ? 'P' + (i + 1) : this.s.fighters[i].fname; }
  /** a player's colour, light enough to read on the dark panels: as [r, g, b], and as a number */
  tint(i) { const c = this.s.fighters[i].colors.near, l = (c[0] * 3 + c[1] * 6 + c[2]) / 10, k = l < 110 ? (110 - l) / 160 + 0.25 : 0; return c.map((v) => Math.round(v + (235 - v) * k)); }
  color(i) { const c = this.tint(i); return (c[0] << 16) | (c[1] << 8) | c[2]; }

  // ---------------------------------------------------------------- HUD and input
  hud() {
    this.pts = this.s.match.hud.map((h, i) => { h.pips.forEach((p) => p.setVisible(false)); const y = h.small ? 35 : 43, t = pixelText(this.s, `PTS ${this.state.scores[i]}`, GOLD, h.small ? 1 : 2, 1); if (h.it) h.it.y = y + (h.small ? 10 : 14); return this.s.uiAdd.image(h.x, y, t).setOrigin(h.left ? 0 : 1, 0).setDepth(60); });
  }
  hudShow(v) { this.s.match.hud.forEach((h, i) => { h.name.setVisible(v); h.pct.setVisible(v); if (h.it) h.it.setVisible(v); this.pts[i].setVisible(v); }); }
  listen() {
    const s = this.s, t = s.touch, V = s.view, spot = (e) => { const c = document.querySelector('#game canvas'), r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * V.w, (e.clientY - r.top) / r.height * V.h]; };
    t.show(false); t.onTap = (fx, fy) => { if (this.view) this.view.tap(fx * V.w, fy * V.h); };
    const l = [['pointerdown', (e) => { this.mouse = e.pointerType === 'mouse'; this.button = e.button; this.down = true; }, true], ['pointerup', (e) => { this.down = false; if (e.pointerType !== 'mouse' && this.view && this.view.lift) this.view.lift(...spot(e)); }, true], ['pointercancel', () => { this.down = false; }, true],
      ['pointermove', (e) => { if (!this.view || s.sys.isPaused()) return; if (e.pointerType !== 'mouse') { if (this.down && this.view.drag) this.view.drag(...spot(e)); return; } this.mouse = true; this.view.move(...spot(e)); }, false],
      ['keyup', (e) => { this.held.delete(e.code); }, false], ['blur', () => this.held.clear(), false],
      ['wheel', (e) => { if (this.view && this.view.turn && !s.sys.isPaused() && Math.abs(e.deltaY) > 3 && performance.now() - (this.wheelT || 0) > 140) { this.wheelT = performance.now(); this.view.turn(e.deltaY > 0 ? 1 : -1); } }, false],
      ['keydown', (e) => { this.held.add(e.code); if (!e.repeat && this.view && !s.sys.isPaused()) this.view.key(e.code); }, false]];
    l.forEach(([n, f, c]) => window.addEventListener(n, f, c)); s.events.once('shutdown', () => { l.forEach(([n, f, c]) => window.removeEventListener(n, f, c)); this.view = null; });
  }
  setView(v) { if (this.view) this.view.destroy(); this.view = v; }

  /** while the whole map is shown: a tap goes on */
  skip() { return { tap: () => { this.t = Math.min(this.t, 0); }, key: (c) => { if (c === 'Enter' || c === 'Space') this.t = 0; }, move() {}, update() {}, destroy() {} }; }
  /** everybody's name over his head while the whole map is on the screen */
  nameTick(on) { const c = this.s.camera, r = c.rect; this.s.fighters.forEach((f, i) => { const n = this.names[i]; n.setVisible(on && !f.dead && c.z < 0.8); if (n.visible) n.setPosition(Math.round((f.x - r.x) * c.z), Math.round((f.body.top - r.y) * c.z) - 5); }); }

  // ---------------------------------------------------------------- phases
  drafted(won) {
    const st = this.state; won.forEach((l, i) => l.forEach((id) => { st.kits[i][id] = (st.kits[i][id] || 0) + partById(id).count; })); st.drafted = true; this.setView(null); this.build();
  }
  build() {
    this.phase = 'build'; this.hudShow(true); this.turnOf = 0; this.setView(new BuildView(this, 0, this.state.two ? TIME.buildTwo : TIME.build)); this.s.match.banner('BUILD!', GOLD, 6, 0.6, 0.4);
    this.bots = this.state.looks.map((l, slot) => ({ slot, human: l.human, left: BOT_PARTS[this.state.diff], t: 1.2 + Math.random() * 1.5, dir: Math.random() < 0.5 ? -1 : 1 })).filter((b) => !b.human);
  }
  /** a human is done: the next one builds (one device), or the bots finish and the fight starts */
  built() {
    if (this.state.two && this.turnOf === 0) { this.turnOf = 1; this.setView(new BuildView(this, 1, TIME.buildTwo)); this.s.match.banner('P2 BUILDS', this.tint(1), 4, 0.7, 0.4); return; }
    this.setView(null); for (const b of this.bots) while (this.botPlace(b)) { /* the rest at once */ }
    this.phase = 'clash'; this.s.camera.direct = { all: true }; const t = this.s.touch; t.onTap = null; t.show(true);      // (the finished map during READY; FIGHT gives the camera back)
  }
  botPlace(b) {
    if (b.left <= 0) return false; const st = this.state, n = nextBuild({ kit: st.kits[b.slot], slot: b.slot, W: this.W, grid: this.g, dir: b.dir });
    if (!n || !this.place(b.slot, n.id, n.r, n.rot)) { b.left = 0; return false; } b.left--; return true;
  }
  /** build one part (every placement goes through here) */
  place(slot, id, r, rot) {
    const st = this.state, kit = st.kits[slot], p = partById(id), s = this.s; if (!p || !(kit[id] > 0) || !canPlace(this.g, p, r, this.W, slot)) return false;
    const rec = { id, x: r.x, y: r.y, w: r.w, h: r.h, rot, owner: slot, pair: null }; kit[id]--;
    if (id === 'portal') { rec.pair = ++st.pairs; kit.portal_out = (kit.portal_out || 0) + 1; }
    if (id === 'portal_out') { const a = st.placed.find((q) => q.id === 'portal' && q.owner === slot && !st.placed.some((z) => z.id === 'portal_out' && z.pair === q.pair)); rec.pair = a ? a.pair : null; }
    st.placed.push(rec); this.works.add(rec); s.spark(r.x + r.w / 2, r.y + r.h / 2, [[255, 255, 255], [255, 210, 70], [180, 106, 52]], 9); s.sfx.play('land', { x: r.x, vol: 0.9 }); return true;
  }

  /** once a frame. true = the fight is on hold, the scene does nothing else */
  update(rdt, dt) {
    const s = this.s, m = s.match;
    if (this.phase === 'done') return false;
    if (this.phase !== 'clash') {
      for (const f of s.fighters) f.step([], dt);
      m.updateHud(rdt); m.tickFx(rdt); s.qolTick(rdt);
      if (this.phase === 'build') for (const b of this.bots) if ((b.t -= rdt) <= 0) { b.t = 0.8 + Math.random() * 1.2; this.botPlace(b); if (this.view && this.view.paint) this.view.paint(); }
      if (this.view) this.view.update(rdt);
      if (this.phase === 'show' && (this.t -= rdt) <= 0) { if (this.state.drafted) this.build(); else { this.phase = 'draft'; this.view = new DraftView(this); } }
      if (this.phase === 'outro' && (this.t -= rdt) <= 0) { this.phase = 'score'; this.setView(new ScoreView(this, this.gain, this.champ)); }
      this.nameTick(this.phase === 'show' || this.phase === 'outro' || (this.phase === 'build' && !!s.camera.direct.all)); return true;
    }
    if (s.camera.direct && m.t > 1.1) s.camera.direct = null; this.nameTick(!!s.camera.direct);
    if (m.state !== 'fight') return false;
    if (!this.started) { this.started = true; this.works.start(); }
    this.works.update(dt); this.crew.update(dt, this.works.walls(), this.voidY ?? s.arena.h + 40); this.voidTick(dt);
    if (this.endT === null) { if (s.fighters.filter((f) => !f.dead).length <= 1) this.endT = 1.2; } else if ((this.endT -= rdt) <= 0 && !s.fighters.some((f) => !f.dead && f.body.top > s.arena.gy && this.nav.floor(f.x, f.body.bottom) > 1e8)) this.finish();      // a moment more: the last one may fall too
    return false;
  }
  drive(dt) {
    const s = this.s; s.fighters.forEach((f, i) => { const b = this.brains[i]; if (b) { b.think(f, this.foeOf(f), dt); f.step([b], dt); } else f.step(i === 0 ? [s.touch, s.keyboard] : [s.keyboard2, s.touch.p2], dt); });
  }
  /** who a bot goes after: the nearest one, height counts double */
  foeOf(me) { let best = null, bd = 1e9; for (const f of this.s.fighters) { if (f === me || f.dead) continue; const d = Math.abs(f.x - me.x) + Math.abs(f.y - me.y) * 2; if (d < bd) { bd = d; best = f; } } return best || this.s.fighters.find((f) => f !== me); }

  /** no hiding: after a while the void rises */
  voidTick(dt) {
    const s = this.s, a = s.arena, t = this.works.now; if (t < TIME.clash || this.endT !== null) return;
    if (this.voidY === null) { this.voidY = a.h + 10; s.match.banner('THE VOID RISES!', VIOLET, 4, 1.2, 0.3); s.sfx.play('whooshLow', { x: a.w / 2, vol: 1.4 }); }
    this.voidY = Math.max(-120, this.voidY - VOID_SPEED * dt); const g = this.voidG, y = Math.round(this.voidY); g.clear();
    [[0, 0x8444c8, 0.55], [5, 0x562890, 0.75], [12, 0x1c0f34, 0.94]].forEach(([o, c, al], k) => { g.fillStyle(c, al); const v = s.camera.rect; for (let x = Math.floor(v.x / 8) * 8 - 40; x < v.x + v.w + 40; x += 8) { const w = Math.round(Math.sin(x * 0.05 + t * (2 + k)) * 2.5 + Math.sin(x * 0.13 - t * 3)); g.fillRect(x, y + o + w, 8, k === 2 ? 2600 : [5, 7][k] + 4); } });
    for (const f of s.fighters) if (!f.dead && f.body.bottom > this.voidY + 16) { s.match.knockOut(f); break; }
  }
  /** Match.knockOut tells us */
  onKo(f) {
    const by = this.ledger.credit(f.slot, this.works.now); this.kos.push({ victim: f.slot, by }); const s = this.s; s.match.slow(0.35, 0.55); s.hitStop(0.12);
    if (by) { this.state.kos[by.slot]++; s.match.banner(by.build ? `${this.name(by.slot)} TRAPPED ${this.name(f.slot)}` : `${this.name(by.slot)} GOT ${this.name(f.slot)}`, this.tint(by.slot), 3, 0.9, 0.3); } else s.match.banner(`${this.name(f.slot)} FELL`, RED, 3, 0.9, 0.3);
  }
  finish() {
    const s = this.s, st = this.state, alive = s.fighters.filter((f) => !f.dead).map((f) => f.slot), gain = this.gain = scoreRound(st.n, { alive, kos: this.kos }); gain.forEach((g, i) => { st.scores[i] += g.points; });
    this.champ = matchWinner(st.scores, TARGET); this.phase = 'outro'; this.t = TIME.outro; s.camera.direct = { all: true }; s.match.banner('ROUND OVER', GOLD, 5, 1.4, 0.2); s.fighters.forEach((f) => { f.locked = true; f.setVelocity(0, 0); f.body.enable = false; }); s.setSlow(1); this.voidG.clear(); this.hudShow(false);
    const t = s.touch; t.show(false); t.onTap = (fx, fy) => { if (this.view) this.view.tap(fx * s.view.w, fy * s.view.h); }; this.setView(this.skip());
  }
  next() {
    const s = this.s, m = s.match, st = this.state;
    if (this.champ >= 0) {
      this.setView(null); s.touch.onTap = null; this.phase = 'done'; st.over = true; m.winner = s.fighters[this.champ]; m.loser = null; m.statLines = [`POINTS ${st.scores[this.champ]}`, `KOS ${st.kos[this.champ]}`, `ROUNDS ${st.round}`]; m.state = 'finish'; m.koT = 1.6; s.kc = true; return;
    }
    st.placed = st.placed.filter((r) => partById(r.id).kind !== 'summon');      // creatures are used up after one fight
    st.round++; st.pool = null; st.drafted = false; st.kits.forEach((k) => { for (const [id, n] of Object.entries(ROUND_KIT)) k[id] = (k[id] || 0) + n; });
    if (m.restarting) return; m.restarting = true; m.leave(); s.setSlow(1); s.scene.restart();
  }
}
