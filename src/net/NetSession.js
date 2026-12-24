import { RemotePad } from './RemotePad.js';
import { ITEMS } from '../items/items.js';
import { MOVES } from '../combat/moves.js';
import { hordeHost, hordeSnap } from '../horde/HordeNet.js';

const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;

/**
 * One online match, for every player (2 to 4: the host plus up to 3 guests). The HOST runs the whole fight exactly like a local game (the guest is just another pad, a RemotePad)
 * and sends the guest what it needs to draw it: a snapshot of every fighter every frame, plus the one-off events (sounds, hit sparks,
 * banners, shakes) as they happen. The GUEST runs no fight at all: it sends its stick and buttons, and shows what it receives.
 *
 * Messages (the `d` of NetClient.send):
 *   guest -> host   { k: 'in', x, y, j, h, g, sh (special held), jp, hp, sp }  (the pad)    { k: 'rematch' }
 *   host -> guest   { k: 's', ... }  snapshot   { k: 'ev', e: [...] }  an event to replay   { k: 'restart' }   { k: 'lobby' }
 * Lives on game.net so it survives the scene restarting between rematches.
 */
export class NetSession {
  constructor(game, client, role, { stage, loadout, me = 0 }) {
    this.game = game; this.client = client; this.role = role; this.stage = stage; this.loadout = loadout; this.me = me;      // loadout: { players: [{ skin, hat, item, character }, ...], mode: 'ffa' | 'teams' | 'horde', seed (of the Ruins map) }; me = my slot (0 = the host)
    this.pads = {}; for (let i = 1; i < loadout.players.length; i++) this.pads[i] = new RemotePad();      // host: one pad per guest
    this.round = loadout.round || 0;      // counts the rematches: a late snapshot of the match before must not put anybody back on its results screen
    this.latest = null; this.seq = 0; this.appliedSeq = -1; this.scene = null; this.depth = 0; this.record = true; this.left = false;
    this.sendT = 0; this.lastIn = ''; this.evq = []; this.snapT = 0; this.lastSnap = ''; this.idleT = 0;
    this.viaRelay = location.protocol !== 'http:' || new URLSearchParams(location.search).has('relay');      // the hosted relay has a daily message allowance, so send less when going through it
    client.handler = (m) => this.onMsg(m);
  }
  /** a player comes back into a match where a bot took his place: he gets his fighter back */
  rejoin(slot) {
    const sc = this.scene; if (!sc || !sc.slotBrains || sc.match.state === 'over') return;
    if (sc.horde) { if (!sc.hordeBack(slot)) return; } else if (!sc.slotBrains[slot]) return;
    delete sc.slotBrains[slot]; this.pads[slot] = new RemotePad();
    this.client.send({ k: 'start', stage: this.stage, mode: this.loadout.mode, seed: this.loadout.seed, round: this.round, players: this.loadout.players }, slot);
    sc.match.banner('P' + (slot + 1) + ' BACK', [120, 255, 140], 3, 1.2, 0.4);
  }
  get host() { return this.role === 'host'; }
  /** true while messages go through the hosted relay (a direct link or the LAN server can take the full rate) */
  get slow() { return this.viaRelay && !this.client.direct; }

  onMsg(m) {
    if (m.t === 'peer-left' && this.host) { if (this.scene && this.scene.onSlotLeft) this.scene.onSlotLeft(m.slot); return; }      // a guest left: a bot takes over (the match goes on)
    if (m.t === 'peer-left' || m.t === 'closed') { this.left = true; if (this.scene && this.scene.onNetLeft) this.scene.onNetLeft(); return; }
    if (m.t === 'guest' && this.host) { this.client.startDirect(m.slot, true); return; }      // someone (re)joined mid-match: link to him too
    if (m.t !== 'msg') return;
    const d = m.d;
    if (this.host) {
      if (d.k === 'ping') this.client.send({ k: 'pong', t: d.t }, m.from);
      else if (d.k === 'hello') this.rejoin(m.from);
      else if (d.k === 'in') { if (this.pads[m.from]) this.pads[m.from].apply(d); }
      else if (d.k === 'rematch' && this.scene && this.scene.match) this.scene.match.guestReady(m.from);
    } else if (d.k === 's') { if (d.r !== undefined && d.r !== this.round) return; if (!this.latest || d.n > this.latest.n) this.latest = d; if (d.e && this.scene) d.e.forEach((e) => this.scene.netEvent(e)); }
    else if (d.k === 'ev') { if (this.scene) this.scene.netEvent(d.e); }
    else if (d.k === 'pong') { if (this.scene) this.scene.ping = Math.max(0, Math.round(performance.now() - d.t)); }
    else if (d.k === 'rm') { if (this.scene && this.scene.match) this.scene.match.setReady(d.n, d.of, d.h); }
    else if (d.k === 'restart') { this.round = d.r ?? this.round; this.latest = null; if (this.scene) this.scene.netRestart(); }
    else if (d.k === 'lobby') { if (this.scene) this.scene.netToLobby(); }
  }

  // ------------------------------------------------------------------ host side
  /** record the scene's one-off effects so the guest can play them too. Only the outermost call of an effect is sent (an effect that calls other effects replays them itself). */
  attachHost(scene) {
    this.scene = scene; this.record = true;
    const wrap = (obj, method, enc) => {
      const orig = obj[method].bind(obj);
      obj[method] = (...a) => {
        if (this.depth === 0 && this.record) this.evq.push(enc(...a));      // sent together with the next snapshot
        this.depth++; try { return orig(...a); } finally { this.depth--; }
      };
    };
    wrap(scene.sfx, 'play', (n, o) => ['play', n, o || {}]);
    wrap(scene.sfx, 'hit', (m, o) => ['hit', m.name, o || {}]);
    wrap(scene.sfx, 'swing', (m, x) => ['swing', m.name, x]);
    wrap(scene, 'fx', (n, x, y, d) => ['fx', n, x, y, d]);
    wrap(scene, 'vfx', (k, x, y, d, a, b, c) => ['vfx', k, x, y, d, a, b, c]);
    wrap(scene, 'spark', (x, y, c, n) => ['spark', x, y, c, n]);
    wrap(scene.cameras.main, 'shake', (dur, i) => ['shake', dur, i]);
    wrap(scene, 'parryPop', (x, y) => ['parryPop', x, y]);
    wrap(scene, 'popText', (x, y, t, c) => ['popText', x, y, t, c]);
    wrap(scene, 'impactFrame', (x, y, d, b, w) => ['impact', x, y, d, b, w]);
    wrap(scene.match, 'banner', (t, c, s, h, y) => ['banner', t, c, s, h, y]);
    wrap(scene.match, 'flash', (a, d, c) => ['flash', a, d, c]);
    wrap(scene.match, 'slow', (f, d) => ['slow', f, d]);
    wrap(scene.match, 'koBurst', (x, y) => ['koBurst', x, y]);
    wrap(scene, 'hitStop', (s) => ['hitStop', s]);
    wrap(scene, 'boom', (x, y, k) => ['boom', x, y, k]);
    if (scene.horde) {
      hordeHost(scene.horde);
      wrap(scene.horde, 'waveBanner', (n) => ['wave', n]); wrap(scene.horde, 'clearStars', () => ['stars']);
      wrap(scene.afx, 'play', (n, x, y, o = {}) => ['afx', n, r1(x), r1(y), { rot: o.rot, flipX: o.flipX, flipY: o.flipY, depth: o.depth }]);
    }
    wrap(scene, 'shatterFx', (x, y) => ['shatterFx', x, y]);
    wrap(scene, 'doodle', (i, m, x, y, d, p) => ['doodle', i, m, x, y, d, p]);
  }
  /** the snapshot: both fighters and the state of the match */
  hostTick(scene) {
    const pack = (f) => [
      r1(f.x), r1(f.y), Math.round(f.body.velocity.x), Math.round(f.body.velocity.y), f.facing, (f.body.blocked.down || f.body.touching.down) ? 1 : 0,
      f.move ? f.move.name : 0, r2(f.moveAt), f.guarding ? 1 : 0, f.stun > 0 ? f.hurtKey || 'back' : 0, r1(f.percent), f.stocks, f.dead ? 1 : 0,
      f.flash > 0 ? 1 : 0, r2(f.invuln), f.combo.count, f.locked ? 1 : 0, [f.stats.hits, Math.round(f.stats.dealt), f.stats.maxCombo], f.itemReady ? 1 : 0, f.chainT > 0 ? f.chain || 0 : 0, ITEMS.indexOf(f.item), r1(f.absorb),
    ], fs = scene.fighters.map(pack), tw = scene.fighters.some((f) => f.twins) ? scene.fighters.map((f) => (f.twins ? pack(f.twins.b) : 0)) : undefined;      // (tw: the second bodies of the TWINS)
    const bs = scene.bombs.map((b) => [b.id, r1(b.x), r1(b.y), b.kind === 'mine' ? 1 : b.kind === 'bottle' ? 2 : b.kind === 'boomerang' ? 3 : b.kind === 'yoyo' ? 4 : b.kind === 'stream' ? 5 : b.kind === 'door' ? 6 : b.kind === 'hook' ? 7 : b.kind === 'paint' ? 8 : b.kind === 'toy' ? 9 : 0, b.facing, Math.max(0, ITEMS.indexOf(b.item)), b.owner ? scene.fighters.indexOf(b.owner) : -1, b.aux || (b.kind === 'throw' && b.scale > 1 ? b.scale : 0)]), ps = scene.patches.map((p) => [p.id, p.x]);
    const m = scene.match, win = m.winner ? scene.fighters.indexOf(m.winner) : -1;
    if (m.state === 'over') this.record = false;           // the win screen runs by itself on each side
    // Messages cost: on the hosted relay snapshots go out at 30 per second (the guest smooths between them), and none at all
    // while nothing has changed. Events (sounds, hits) always go out, in the next snapshot.
    const dt = Math.min(0.1, scene.game.loop.delta / 1000);
    this.snapT += dt; this.idleT += dt;
    if (this.slow && this.snapT < 0.03 && !this.evq.length) return;
    const hz = scene.horde ? hordeSnap(scene.horde) : undefined, key = JSON.stringify([m.state, win, fs, bs, ps, hz, tw]);
    if (key === this.lastSnap && !this.evq.length && this.idleT < 0.5) return;
    this.lastSnap = key; this.snapT = 0; this.idleT = 0;
    const out = { k: 's', n: ++this.seq, m: m.state, w: win, f: fs, tw, b: bs, p: ps, h: hz, r: this.round };
    if (this.evq.length) { out.e = this.evq; this.evq = []; }
    this.client.send(out);
  }

  // ------------------------------------------------------------------ guest side
  /** send the pad (when it changes, and now and then anyway) */
  sendInput(dt, pad) {
    this.sendT += dt;
    const s = JSON.stringify(pad);
    if (s !== this.lastIn || this.sendT > (this.slow ? 0.3 : 0.1)) { this.lastIn = s; this.sendT = 0; this.client.send({ k: 'in', ...pad }); }
  }
  /** apply the newest snapshot to the fighters (once per snapshot) */
  applyLatest(scene) {
    const s = this.latest; if (!s || s.n === this.appliedSeq) return; this.appliedSeq = s.n;
    s.f.forEach((a, i) => scene.fighters[i].applySnap(a)); if (s.tw) s.tw.forEach((a, i) => { const f = scene.fighters[i]; if (a && f.twins) f.twins.b.applySnap(a); });
    scene.syncBombs(s.b || []); scene.syncPatches(s.p || []);
    if (s.h && scene.horde) { scene.horde.apply(s.h); if (s.m === 'finish' || s.m === 'over') scene.horde.onOver(); }
    scene.match.syncState(s.m, s.w);
  }
  /** replay a host event on this screen */
  playEvent(scene, e) {
    const [k, ...a] = e;
    if (k === 'play') scene.sfx.play(a[0], a[1]);
    else if (k === 'hit') scene.sfx.hit(MOVES[a[0]], a[1]);
    else if (k === 'swing') scene.sfx.swing(MOVES[a[0]], a[1]);
    else if (k === 'fx') scene.fx(...a);
    else if (k === 'vfx') scene.vfx(...a);
    else if (k === 'spark') scene.spark(...a);
    else if (k === 'shake') scene.cameras.main.shake(...a);
    else if (k === 'banner') scene.match.banner(...a);
    else if (k === 'flash') scene.match.flash(...a);
    else if (k === 'slow') scene.match.slow(...a);
    else if (k === 'impact') scene.impactFrame(...a);
    else if (k === 'parryPop') scene.parryPop(...a);
    else if (k === 'popText') scene.popText(...a);
    else if (k === 'koBurst') scene.match.koBurst(...a);
    else if (k === 'boom') scene.boom(...a);
    else if (k === 'wave') { if (scene.horde) scene.horde.waveBanner(...a); }
    else if (k === 'stars') { if (scene.horde) scene.horde.clearStars(); }
    else if (k === 'afx') scene.afx.play(...a);
    else if (k === 'shatterFx') scene.shatterFx(...a);
    else if (k === 'doodle') scene.doodle(...a);
  }

  /** leave the match: close the connection, go back to the normal full-screen arena */
  end() {
    this.record = false; this.evq = []; this.client.close(); this.game.net = null; this.game.fixedArena = false; if (this.game.refit) this.game.refit();
  }
}
