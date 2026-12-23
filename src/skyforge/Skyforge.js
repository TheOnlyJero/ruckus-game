/**
 * SKYFORGE inside a normal match (the way the Horde has its own controller). GameScene builds the fighters and runs the fight; this runs the round around it:
 *   show (the whole map) -> draft (DraftView) -> build (BuildView, bots in between) -> clash (the ordinary Match: READY, FIGHT, one life; Works + Crew + the rising void) -> outro (the whole map again) -> score (ScoreView) -> next round
 * Every round is a fresh start of GameScene; what lasts is in state.js. Local only for now. Design and roadmap: docs/SKYFORGE.md.
 */
import { partById } from './parts.js';
import { TIME, TARGET, grid, canPlace, nearest } from './rules.js';
import { makePool } from './draft.js';
import { Ledger, scoreRound, matchWinner } from './score.js';
import { SkyNav } from './SkyNav.js';
import { Crew } from './Crew.js';
import { Works } from './Works.js';
import { SkyBrain } from './SkyBrain.js';
import { asFoe } from './senses.js';
import { DraftView } from './DraftView.js';
import { BuildView } from './BuildView.js';
import { ScoreView } from './ScoreView.js';
import { nextBuild } from './botBuild.js';
import { pixelText } from '../ui/PixelText.js';
import { CARDS, botCard, openCrate, payInsurance, byWorth } from './cards.js';
import { Tricks } from './Tricks.js';
import { TestBar, ENDLESS } from './testroom.js';
import { PLAYER } from '../config.js';
import { isPC } from '../input/device.js';

const GOLD = [255, 214, 70], RED = [255, 84, 56], VIOLET = [190, 130, 255];
const VOID_SPEED = 9, BOT_PARTS = { easy: 8, normal: 10, hard: 13, insane: 16 }, FOOLED = { easy: 1, normal: 0.75, hard: 0.4, insane: 0.15 }, SMART = { easy: 0, normal: 0.4, hard: 0.8, insane: 1 };      // px per second; parts a bot places per round at most

const LEDGE = 10;      // how far under a floor's top your feet may be and still step up onto it (px)
export class Skyforge {
  /** map = { isles } (in player order) at their real height */
  constructor(scene, map) {
    const s = this.s = scene, a = s.arena; this.isles = map.isles; this.land = map.isles; this.state = s.game.sf; this.g = grid(a.w, a.gy);
    this.W = { isles: map.isles, placed: this.state.placed, test: !!this.state.test }; this.held = new Set();
    this.keys = this.mouse = !!isPC(); this.button = 0; this.down = false; this.ledger = new Ledger(this.state.n); this.kos = []; this.endT = null; this.started = false; this.voidY = null; this.view = null;
    this.nav = new SkyNav(s); this.crew = new Crew(this); this.works = new Works(this); this.tricks = new Tricks(this); this.lowT = 0; this.hitT = []; this.feed = []; this.voidG = s.add.graphics().setDepth(60);
    this.brains = s.fighters.map((f, i) => (this.human(i) ? null : new SkyBrain(this, this.state.diff)));
    for (const f of s.fighters) { f.locked = true; f.skyJumps = 1; const take = f.receive.bind(f); f.receive = (h) => { const was = f.percent, r = take(this.bend(f, h)); if (r !== 'none' && this.works) { this.hitT[f.slot] = this.works.now; if (h.src && h.src.slot != null) this.hitT[h.src.slot] = this.works.now; } if (r === 'hit' && h.src && h.src.slot != null) this.ledger.hit(f.slot, h.src.slot, f.percent - was, h.src.build, this.works.now); return r; }; }      // every blow in the game goes through receive: the one place to write down who did it
    this.hud(); this.listen(); const slow = () => this.slowDown(); s.events.on('postupdate', slow); s.events.once('shutdown', () => s.events.off('postupdate', slow));
    if (!this.state.pool) this.state.pool = makePool();
    const cam = s.camera; cam.minZoom = 0.35; cam.group = () => s.fighters.filter((f, i) => this.human(i)); cam.direct = { all: true };      // (two on one screen: only the humans count)
    this.names = s.fighters.map((f, i) => s.uiAdd.image(0, 0, pixelText(s, this.name(i), this.tint(i), 2, 1)).setOrigin(0.5, 1).setDepth(61).setVisible(false));
    this.phase = 'show'; this.t = TIME.show; this.hudShow(false); this.view = this.skip(); if (this.state.test) this.t = 0; else s.match.banner(`ROUND ${this.state.round}`, GOLD, 6, 1.5, 0.2);
    this.state.news.forEach(([i, text]) => this.say(i, text)); this.state.news = [];
  }
  /** a line everybody can read for a few seconds: who did what */
  say(i, text) {
    const s = this.s; this.feed.unshift({ t: 4.5, a: s.uiAdd.image(12, 0, pixelText(s, this.name(i), this.tint(i), 2, 1)).setOrigin(0, 0).setDepth(75), b: s.uiAdd.image(12, 0, pixelText(s, text, [244, 246, 250], 2, 1)).setOrigin(0, 0).setDepth(75) }); const q = this.feed[0]; q.b.x = 12 + q.a.width + 6;
  }
  feedTick(rdt) { const y = Math.round(this.s.view.h * 0.3); this.feed = this.feed.filter((q, i) => { q.t -= rdt; if (q.t <= 0 || i > 3) { q.a.destroy(); q.b.destroy(); return false; } for (const o of [q.a, q.b]) o.setY(y + i * 14).setAlpha(Math.min(1, q.t * 2)); return true; }); }

  // ---------------------------------------------------------------- what bends the rules of the fight: paint, the bell, the time bubble
  /** a blow on its way to fighter f */
  bend(f, h) {
    const wet = h.src && h.src.painted && h.src.painted.includes(f.slot), ice = f.iceT > 0; if (!wet && !ice && !(this.lowT > 0)) return h;
    return { ...h, dmg: h.dmg * (wet ? 0.5 : 1), knock: h.knock && { ...h.knock, mul: h.knock.mul * (wet ? 0.6 : 1) * (this.lowT > 0 ? 1.4 : 1) * (ice ? 1.45 : 1) } };
  }
  /** he is only above the screen because everybody jumps twice as high right now: that is not a way out (a hard hit still is) */
  floats(f) { if (this.lowT > 0) this.lowEnd = this.works.now + 2.5; return this.works.now < (this.lowEnd || 0) && f.stun <= 0 && Number.isFinite(f.x) && f.y < 0 && f.y > -420 && f.x > 0 && f.x < this.s.arena.w; }
  /** how fast time runs at a point: 1, or half inside a time bubble */
  pace(x, y) { if (!this.started || this.phase !== 'clash') return 1; for (const o of this.works.list) if (o.p.kind === 'bubble' && this.works.now > 1.2 && Math.hypot(o.cx - x, o.cy - y) < o.p.range) return 0.5; return 1; }
  /** the physics engine moves the fighters with one clock, so inside a bubble a fighter gets half his speed and a quarter of the gravity just before it runs, and fullSpeed gives them back right after it: the rest of the game never notices */
  slowDown() {
    const low = this.lowT > 0 ? 0.5 : 1; for (const f of this.s.fighters) { if (!f.body || f.halved) continue; const k = f.dead ? 1 : this.pace(f.x, f.y); f.body.setGravityY(PLAYER.gravity * low * k * k); if (k < 1) { f.body.velocity.scale(k); f.halved = k; } }
  }
  fullSpeed() { for (const f of this.s.fighters) if (f.halved) { if (f.body) f.body.velocity.scale(1 / f.halved); f.halved = 0; } }

  human(i) { return this.state.looks[i].human; }
  name(i) { return this.state.n > 2 ? 'P' + (i + 1) : this.s.fighters[i].fname; }
  /** a player's colour, light enough to read on the dark panels: as [r, g, b], and as a number */
  tint(i) { const c = this.s.fighters[i].colors.near, l = (c[0] * 3 + c[1] * 6 + c[2]) / 10, k = l < 110 ? (110 - l) / 160 + 0.25 : 0; return c.map((v) => Math.round(v + (235 - v) * k)); }
  color(i) { const c = this.tint(i); return (c[0] << 16) | (c[1] << 8) | c[2]; }

  // ---------------------------------------------------------------- HUD and input
  hud() {
    this.pts = this.s.match.hud.map((h, i) => { h.pips.forEach((p) => p.setVisible(false)); const y = h.small ? 35 : 43, t = pixelText(this.s, this.ptsText(i), GOLD, h.small ? 1 : 2, 1); if (h.it) h.it.y = y + (h.small ? 10 : 14); return this.s.uiAdd.image(h.x, y, t).setOrigin(h.left ? 0 : 1, 0).setDepth(60); });
  }
  ptsText(i) { return `PTS ${this.state.scores[i]}${this.state.doubled[i] ? '  DOUBLE' : ''}`; }
  hudShow(v) { this.s.match.hud.forEach((h, i) => { h.name.setVisible(v); h.pct.setVisible(v); if (h.it) h.it.setVisible(v); this.pts[i].setVisible(v && !this.state.test); }); }
  listen() {
    const s = this.s, t = s.touch, V = s.view, spot = (e) => { const c = document.querySelector('#game canvas'), r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * V.w, (e.clientY - r.top) / r.height * V.h]; };
    t.show(false); t.onTap = (fx, fy) => { if (this.view) this.view.tap(fx * V.w, fy * V.h); };
    const l = [['pointerdown', (e) => { this.mouse = e.pointerType === 'mouse'; this.button = e.button; this.down = true; if (this.view && this.view.isTest && !s.sys.isPaused()) this.view.tap(...spot(e)); }, true], ['pointerup', (e) => { this.down = false; if (e.pointerType !== 'mouse' && this.view && this.view.lift) this.view.lift(...spot(e)); }, true], ['pointercancel', () => { this.down = false; }, true],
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
    const st = this.state; won.forEach((l, i) => l.forEach((id) => { st.kits[i][id] = (st.kits[i][id] || 0) + partById(id).count; })); st.drafted = true; st.tax = []; this.setView(null); this.build();
  }
  build() {
    this.phase = 'build'; this.hudShow(!this.state.test); this.turnOf = 0; this.setView(new BuildView(this, 0, this.state.two ? TIME.buildTwo : TIME.build)); this.s.match.banner('BUILD!', GOLD, 6, 0.6, 0.4);
    this.bots = this.state.looks.map((l, slot) => ({ slot, human: l.human, left: BOT_PARTS[this.state.diff], t: 1.2 + Math.random() * 1.5, dir: Math.random() < 0.5 ? -1 : 1, bold: Math.random() < 0.35 + 0.3 * SMART[this.state.diff] })).filter((b) => !b.human && !this.state.test);
    if (this.state.again) { this.state.again = false; this.built(); }      // (the test room's AGAIN)
  }
  /** a human is done: the next one builds (one device), or the bots finish and the fight starts */
  built() {
    if (this.state.two && this.turnOf === 0) { this.turnOf = 1; this.setView(new BuildView(this, 1, TIME.buildTwo)); this.s.match.banner('P2 BUILDS', this.tint(1), 4, 0.7, 0.4); return; }
    this.setView(null); for (const b of this.bots) while (this.botTurn(b)) { /* the rest at once */ }
    this.phase = 'clash'; this.s.camera.direct = { all: true }; const t = this.s.touch; t.onTap = null; t.show(true); if (this.state.test) { this.hudShow(true); this.setView(new TestBar(this)); }      // (the finished map during READY; FIGHT gives the camera back)
  }
  /** a bot plays a card or builds something. false = it is done */
  botTurn(b) { const c = botCard(this.state, b.slot, SMART[this.state.diff], { bold: b.bold, sees: (q) => !this.tricks.hidden(q, b.slot) }); return c && this.play(b.slot, c.id, c.target) ? true : this.botPlace(b); }
  /** the built parts a player may play this card on, the best first (not what the fog hides from him) */
  aims(slot, id) { return CARDS[id].aims ? byWorth(CARDS[id].aims(this.state, slot).filter((q) => !this.tricks.hidden(q, slot))) : null; }
  /** why he cannot play it now, or null */
  whyCard(slot, id) { const l = this.aims(slot, id); return CARDS[id].why(this.state, slot) || (l && !l.length ? 'NOTHING IN SIGHT' : null); }
  /** play a card (every card goes through here) */
  play(slot, id, target) {
    const st = this.state, kit = st.kits[slot], s = this.s; if (!(kit[id] > 0) || this.whyCard(slot, id) || (CARDS[id].aims && !this.aims(slot, id).includes(target))) return false;
    kit[id]--; const r = CARDS[id].play(st, slot, target); if (id !== 'double') this.say(slot, r.say); s.sfx.play('catch', { vol: 1 }); if (r.gone) this.works.remove(r.gone); if (r.on) { s.spark(Math.round(r.on.x + r.on.w / 2), Math.round(r.on.y + r.on.h / 2), [[140, 255, 90], [255, 255, 255]], 14); s.sfx.play('bombSet', { x: r.on.x, rate: 0.7 }); }
    if (id === 'double') { s.match.banner(`${this.name(slot)} PLAYS DOUBLE OR NOTHING!`, this.tint(slot), 3, 1.4, 0.22); s.sfx.play('fight', { vol: 0.7 }); const h = s.match.hud[slot]; this.pts[slot].setTexture(pixelText(s, this.ptsText(slot), GOLD, h.small ? 1 : 2, 1)); }
    if (this.view && this.view.who !== undefined && this.view.draw) { this.view.draw(); this.view.paint(); } return true;
  }
  /** a Mystery Crate is opened where it was put: the part stands there (or as near as it fits), or it goes into the tray */
  open(slot, r) {
    const kit = this.state.kits[slot], p = partById(openCrate()), s = this.s, x = r.x + r.w / 2, y = r.y + r.h / 2; kit[p.id] = (kit[p.id] || 0) + p.count; s.spark(x, y, [[255, 214, 70], [255, 255, 255], [180, 106, 52]], 22); s.sfx.play('pickup', { x });
    const q = p.kind === 'card' ? null : nearest(this.g, p, x, y, 0, this.W, slot, 140), ok = q && this.place(slot, p.id, q, 0); this.say(slot, `GOT ${p.id === 'duck' ? 'A RUBBER DUCK!' : p.name}`); if (!ok && this.view && this.view.draw) this.view.draw(); return true;
  }
  botPlace(b) {
    if (b.left <= 0) return false; const st = this.state, n = nextBuild({ kit: st.kits[b.slot], slot: b.slot, W: this.W, grid: this.g, dir: b.dir });
    if (!n || !this.place(b.slot, n.id, n.r, n.rot)) { b.left = 0; return false; } b.left--; return true;
  }
  /** build one part (every placement goes through here) */
  place(slot, id, r, rot) {
    const st = this.state, kit = st.kits[slot], p = partById(id), s = this.s; if (!p || !(kit[id] > 0) || !canPlace(this.g, p, r, this.W, slot)) return false; if (p.kind === 'crate') { kit[id]--; return this.open(slot, r); }
    const rec = { id, x: r.x, y: r.y, w: r.w, h: r.h, rot, owner: slot, pair: null }; kit[id]--;
    if (p.pair) { rec.pair = ++st.pairs; kit[p.pair] = (kit[p.pair] || 0) + 1; }
    if (p.pairOf) { const a = st.placed.find((q) => q.id === p.pairOf && q.owner === slot && !st.placed.some((z) => z.id === id && z.pair === q.pair)); rec.pair = a ? a.pair : null; }
    if (st.test && !p.pairOf) kit[id] = ENDLESS;
    st.placed.push(rec); this.works.add(rec); s.spark(r.x + r.w / 2, r.y + r.h / 2, [[255, 255, 255], [255, 210, 70], [180, 106, 52]], 9); s.sfx.play('land', { x: r.x, vol: 0.9 }); return true;
  }

  /** the test room: back to building, or the same fight again (a fresh scene, with everything still standing) */
  retest(again) { const s = this.s, m = s.match; if (m.restarting) return; this.state.again = again; m.restarting = true; this.setView(null); s.sfx.play('select'); m.leave(); s.setSlow(1); s.scene.restart(); }
  /** the test room: nobody stays out */
  revive(f) {
    const i = this.isles[f.slot]; f.body.reset(i.x + i.w / 2, i.y - 40); f.setVelocity(0, 0); f.percent = 0; f.invuln = Math.max(f.invuln, 1); f.stun = 0; this.free(f); this.s.sfx.play('ready', { x: f.x, rate: 1.4 }); return true;
  }
  /** nothing holds him any more */
  free(f) { f.body.setAllowGravity(true); f.skate = f.ride = f.swing = f.zip = f.bubbled = null; f.boxT = f.holdT = f.glueT = f.dizzyT = f.flungT = f.frozen = 0; }

  /** fighter f used his item: an echo cannon near him copies it */
  used(f, kind) { if (this.phase !== 'clash' || kind === 'smelee') return; for (const o of this.works.list) if (o.p.kind === 'echo' && !o.broken && Math.hypot(o.cx - f.x, o.cy - f.y) < 130) { if (o.heard !== kind) this.s.popText(o.cx, o.r.y - 8, 'HEARD IT!', [205, 185, 255]); o.heard = kind; } }

  /** the item button of fighter f, asked first by what has been built (a trapdoor, a swap totem). true = used up */
  use(f) { return this.phase === 'clash' && this.started && this.works.use(f); }
  /** he is falling out: a checkpoint flag may bring him back */
  save(f) {
    const o = f.check; if (!o || o.spent || o.broken) return this.state.test ? this.revive(f) : false; o.spent = true; f.check = null; f.body.reset(o.cx, o.r.y + o.r.h - 30); f.setVelocity(0, 0); f.invuln = Math.max(f.invuln, 1.5); f.stun = 0; this.free(f);
    this.s.spark(Math.round(f.x), Math.round(f.y), [[255, 214, 70], [255, 255, 255]], 18); this.s.sfx.play('ready', { x: f.x, rate: 1.4 }); this.say(f.slot, 'BACK AT THE FLAG'); return true;
  }

  /** once a frame. true = the fight is on hold, the scene does nothing else */
  update(rdt, dt) {
    const s = this.s, m = s.match; this.fullSpeed(); this.feedTick(rdt); this.tricks.tick();
    if (this.phase === 'done') return false;
    if (this.phase !== 'clash') {
      for (const f of s.fighters) f.step([], dt);
      m.updateHud(rdt); m.tickFx(rdt); s.qolTick(rdt);
      if (this.phase === 'build') for (const b of this.bots) if ((b.t -= rdt) <= 0) { b.t = 0.8 + Math.random() * 1.2; this.botTurn(b); if (this.view && this.view.paint) this.view.paint(); }
      if (this.view) this.view.update(rdt);
      if (this.phase === 'show' && (this.t -= rdt) <= 0) { if (this.state.drafted) this.build(); else { this.phase = 'draft'; this.view = new DraftView(this); } }
      if (this.phase === 'outro' && (this.t -= rdt) <= 0) { this.phase = 'score'; this.setView(new ScoreView(this, this.gain, this.champ)); }
      this.nameTick(this.phase === 'show' || this.phase === 'outro' || (this.phase === 'build' && !!s.camera.direct.all)); return true;
    }
    if (s.camera.direct && m.t > 1.1) s.camera.direct = null; this.nameTick(!!s.camera.direct);
    if (m.state !== 'fight') return false;
    if (!this.started) { this.started = true; this.tricks.lift(); this.works.start(); }
    if (this.lowT > 0) { this.lowT -= dt; for (const f of s.fighters) if (!f.dead && Math.random() < dt * 14) s.spark(Math.round(f.x + (Math.random() - 0.5) * 18), Math.round(f.body.bottom), [[205, 185, 255], [255, 255, 255]], 1); }
    this.ledges(); this.works.update(dt); this.crew.update(dt, this.works.walls(), this.voidY ?? s.arena.h + 40); this.voidTick(dt);
    if (this.endT === null) { if (s.fighters.filter((f) => !f.dead).length <= 1) this.endT = 1.2; } else if ((this.endT -= rdt) <= 0 && !s.fighters.some((f) => !f.dead && f.body.top > s.arena.gy && this.nav.floor(f.x, f.body.bottom) > 1e8)) this.finish();      // a moment more: the last one may fall too
    return false;
  }
  /** walking or falling into the END of a plank (or ledge) that is level with your feet: you step up onto it instead of slipping through or past */
  ledges() {
    const floors = this.s.platforms.getChildren();
    for (const f of this.s.fighters) {
      const b = f.body; if (f.dead || !b.enable || b.blocked.down || b.touching.down || b.velocity.y < -5) continue;
      for (const r of floors) {
        const q = r.body; if (!q || !q.enable || !q.checkCollision.up) continue; const under = b.bottom - q.top; if (under <= 0.5 || under > LEDGE || b.right < q.left - 1 || b.left > q.right + 1) continue;
        if (b.top - under < q.top - b.height - 1 || floors.some((o) => o.body && o.body !== q && o.body.checkCollision.down && b.right > o.body.left && b.left < o.body.right && b.top - under < o.body.bottom && q.top > o.body.top)) continue;      // (no room to stand there)
        const x = b.right <= q.left + 1 ? q.left + 2 - b.right : b.left >= q.right - 1 ? q.right - 2 - b.left : 0;
        b.position.x += x; b.prev.x += x; b.position.y -= under; b.prev.y -= under; b.velocity.y = 0; b.blocked.down = true; break;
      }
    }
  }
  drive(real) {
    const s = this.s; s.fighters.forEach((f, i) => { const b = this.brains[i], dt = real * this.pace(f.x, f.y); if (b && this.state.test && !this.state.fight) f.step([], dt); else if (b) { b.think(f, this.foeOf(f), dt); f.step([b], dt); } else f.step(i === 0 ? [s.touch, s.keyboard] : [s.keyboard2, s.touch.p2], dt); });
  }
  /** who a bot goes after: the nearest one, height counts double */
  foeOf(me) {
    let best = null, bd = 1e9; for (const f of this.s.fighters) { if (f === me || f.dead) continue; const d = Math.abs(f.x - me.x) + Math.abs(f.y - me.y) * 2; if (d < bd) { bd = d; best = f; } }
    for (const d of this.tricks.decoys(me.slot, me.x, me.y, Math.min(bd, 420))) { const o = d.thing, k = o.fools || (o.fools = {}); if (k[me.slot] === undefined) k[me.slot] = Math.random() < FOOLED[this.state.diff]; if (k[me.slot]) return d; }      // (it falls for a decoy, or it does not)
    return this.lure(me, best, bd) || best || this.s.fighters.find((f) => f !== me);
  }
  /** what else draws a bot: a fake item box it believes in, or its own crank gatling when a rival is in the line of fire */
  lure(me, foe, bd) {
    for (const o of this.works.list) {
      if (o.broken) continue; const d = Math.abs(o.cx - me.x); if (Math.abs(o.cy - me.y) > 40) continue;
      if (o.p.kind === 'fakebox' && o.r.owner !== me.slot && d < Math.min(bd, 170)) { const k = o.fools || (o.fools = {}); if (k[me.slot] === undefined) k[me.slot] = Math.random() < FOOLED[this.state.diff]; if (k[me.slot]) return asFoe({ x: o.cx, y: me.y, body: { velocity: { x: 0, y: 0 }, blocked: { down: true }, touching: {}, bottom: me.body.bottom }, thing: o }); }
      if (o.p.kind === 'gatling' && o.r.owner === me.slot && foe && o.dir[0] && (foe.x - o.cx) * o.dir[0] > 30 && Math.abs(foe.x - o.cx) < 330 && Math.abs(foe.y - o.cy) < 30 && d < 160 && bd > 40) return asFoe({ x: o.cx, y: me.y, body: { velocity: { x: 0, y: 0 }, blocked: { down: true }, touching: {}, bottom: me.body.bottom }, thing: o });
    }
    return null;
  }

  /** no hiding: after a while the void rises */
  voidTick(dt) {
    const s = this.s, a = s.arena, t = this.works.now; if (this.state.test || t < TIME.clash || (this.endT !== null && this.voidY === null)) return;
    if (this.voidY === null) { this.voidY = a.h + 10; s.match.banner('THE VOID RISES!', VIOLET, 4, 1.2, 0.3); s.sfx.play('whooshLow', { x: a.w / 2, vol: 1.4 }); }
    this.voidY = Math.max(-120, this.voidY - VOID_SPEED * dt); const g = this.voidG, y = Math.round(this.voidY); g.clear();
    [[0, 0x8444c8, 0.55], [5, 0x562890, 0.75], [12, 0x1c0f34, 0.94]].forEach(([o, c, al], k) => { g.fillStyle(c, al); const v = s.camera.rect; for (let x = Math.floor(v.x / 8) * 8 - 40; x < v.x + v.w + 40; x += 8) { const w = Math.round(Math.sin(x * 0.05 + t * (2 + k)) * 2.5 + Math.sin(x * 0.13 - t * 3)); g.fillRect(x, y + o + w, 8, k === 2 ? 2600 : [5, 7][k] + 4); } });
    for (const f of s.fighters) if (!f.dead && f.body.bottom > this.voidY + 16) { s.match.knockOut(f); }      // (everybody it reaches at the same moment goes together: a round in which nobody could reach anybody is a draw)
  }
  /** Match.knockOut tells us */
  onKo(f) {
    const by = this.ledger.credit(f.slot, this.works.now); this.kos.push({ victim: f.slot, by }); const s = this.s; s.match.slow(0.35, 0.55); s.hitStop(0.12);
    if (by) { this.state.kos[by.slot]++; s.match.banner(by.build ? `${this.name(by.slot)} TRAPPED ${this.name(f.slot)}` : `${this.name(by.slot)} GOT ${this.name(f.slot)}`, this.tint(by.slot), 3, 0.9, 0.3); } else s.match.banner(`${this.name(f.slot)} ${this.brains[f.slot] && this.brains[f.slot].givenUp ? 'GAVE UP' : 'FELL'}`, RED, 3, 0.9, 0.3);
  }
  finish() {
    const s = this.s, st = this.state, alive = s.fighters.filter((f) => !f.dead).map((f) => f.slot), gain = this.gain = scoreRound(st.n, { alive, kos: this.kos, doubled: st.doubled, fought: this.ledger.fought }); this.quiet = !this.ledger.fought; gain.forEach((g, i) => { const was = st.scores[i]; st.scores[i] = Math.max(0, was + g.points); g.lost = g.why.includes('NOTHING'); g.points = st.scores[i] - was; });
    st.news = payInsurance(st, this.kos.length ? this.kos[0].victim : -1).map((q) => [q.slot, 'INSURANCE PAID  ' + q.ids.map((id) => partById(id).name).join(' AND ')]);
    this.champ = matchWinner(st.scores, TARGET); this.phase = 'outro'; this.t = TIME.outro; s.camera.direct = { all: true }; s.match.banner('ROUND OVER', GOLD, 5, 1.4, 0.2); s.fighters.forEach((f) => { f.locked = true; f.setVelocity(0, 0); f.body.enable = false; }); s.setSlow(1); this.voidG.clear(); this.hudShow(false);
    const t = s.touch; t.show(false); t.onTap = (fx, fy) => { if (this.view) this.view.tap(fx * s.view.w, fy * s.view.h); }; this.setView(this.skip());
  }
  next() {
    const s = this.s, m = s.match, st = this.state;
    if (this.champ >= 0) {
      this.setView(null); s.touch.onTap = null; this.phase = 'done'; st.over = true; m.winner = s.fighters[this.champ]; m.loser = null; m.statLines = [`POINTS ${st.scores[this.champ]}`, `KOS ${st.kos[this.champ]}`, `ROUNDS ${st.round}`]; m.state = 'finish'; m.koT = 1.6; s.kc = true; return;
    }
    st.placed = st.placed.filter((r) => partById(r.id).kind !== 'summon');      // creatures are used up after one fight
    for (const r of st.placed) if (r.id === 'seed' && (r.age = (r.age || 0) + 1) === 2) { r.x -= 36; r.y += 24; r.w = 96; r.h = 36; }      // an island seed is a whole island after two rounds
    st.round++; st.pool = null; st.drafted = false; st.doubled.fill(false);
    if (m.restarting) return; m.restarting = true; m.leave(); s.setSlow(1); s.scene.restart();
  }
}
