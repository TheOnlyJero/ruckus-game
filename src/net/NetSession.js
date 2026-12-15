import { RemotePad } from './RemotePad.js';
import { MOVES } from '../combat/moves.js';

const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;

/**
 * One online match, for both ends. The HOST runs the whole fight exactly like a local game (the guest is just another pad, a RemotePad)
 * and sends the guest what it needs to draw it: a snapshot of both fighters every frame, plus the one-off events (sounds, hit sparks,
 * banners, shakes) as they happen. The GUEST runs no fight at all: it sends its stick and buttons, and shows what it receives.
 *
 * Messages (the `d` of NetClient.send):
 *   guest -> host   { k: 'in', x, y, j, h, g, jp, hp }  (the pad)    { k: 'rematch' }
 *   host -> guest   { k: 's', ... }  snapshot   { k: 'ev', e: [...] }  an event to replay   { k: 'restart' }   { k: 'lobby' }
 * Lives on game.net so it survives the scene restarting between rematches.
 */
export class NetSession {
  constructor(game, client, role, { stage, loadout }) {
    this.game = game; this.client = client; this.role = role; this.stage = stage; this.loadout = loadout;      // loadout: { p1: { skin, hat }, p2: { skin, hat } }
    this.pad = new RemotePad(); this.latest = null; this.seq = 0; this.appliedSeq = -1; this.scene = null; this.depth = 0; this.record = true; this.left = false;
    this.sendT = 0; this.lastIn = ''; this.rttT = 0;
    client.handler = (m) => this.onMsg(m);
  }
  get host() { return this.role === 'host'; }

  onMsg(m) {
    if (m.t === 'peer-left' || m.t === 'closed') { this.left = true; if (this.scene && this.scene.onNetLeft) this.scene.onNetLeft(); return; }
    if (m.t !== 'msg') return;
    const d = m.d;
    if (this.host) {
      if (d.k === 'in') this.pad.apply(d);
      else if (d.k === 'rematch' && this.scene && this.scene.match) this.scene.match.rematch();
    } else if (d.k === 's') { this.latest = d; this.seq++; }
    else if (d.k === 'ev') { if (this.scene) this.scene.netEvent(d.e); }
    else if (d.k === 'restart') { if (this.scene) this.scene.netRestart(); }
    else if (d.k === 'lobby') { if (this.scene) this.scene.netToLobby(); }
  }

  // ------------------------------------------------------------------ host side
  /** record the scene's one-off effects so the guest can play them too. Only the outermost call of an effect is sent (an effect that calls other effects replays them itself). */
  attachHost(scene) {
    this.scene = scene; this.record = true;
    const wrap = (obj, method, enc) => {
      const orig = obj[method].bind(obj);
      obj[method] = (...a) => {
        if (this.depth === 0 && this.record) this.client.send({ k: 'ev', e: enc(...a) });
        this.depth++; try { return orig(...a); } finally { this.depth--; }
      };
    };
    wrap(scene.sfx, 'play', (n, o) => ['play', n, o || {}]);
    wrap(scene.sfx, 'hit', (m, o) => ['hit', m.name, o || {}]);
    wrap(scene.sfx, 'swing', (m, x) => ['swing', m.name, x]);
    wrap(scene, 'fx', (n, x, y, d) => ['fx', n, x, y, d]);
    wrap(scene, 'spark', (x, y, c, n) => ['spark', x, y, c, n]);
    wrap(scene.cameras.main, 'shake', (dur, i) => ['shake', dur, i]);
    wrap(scene.match, 'banner', (t, c, s, h, y) => ['banner', t, c, s, h, y]);
    wrap(scene.match, 'flash', (a, d, c) => ['flash', a, d, c]);
    wrap(scene.match, 'slow', (f, d) => ['slow', f, d]);
    wrap(scene.match, 'koBurst', (x, y) => ['koBurst', x, y]);
    wrap(scene, 'hitStop', (s) => ['hitStop', s]);
  }
  /** the snapshot: both fighters and the state of the match */
  hostTick(scene) {
    const fs = scene.fighters.map((f) => [
      r1(f.x), r1(f.y), Math.round(f.body.velocity.x), Math.round(f.body.velocity.y), f.facing, (f.body.blocked.down || f.body.touching.down) ? 1 : 0,
      f.move ? f.move.name : 0, r2(f.moveAt), f.guarding ? 1 : 0, f.stun > 0 ? f.hurtKey || 'back' : 0, r1(f.percent), f.stocks, f.dead ? 1 : 0,
      f.flash > 0 ? 1 : 0, r2(f.invuln), f.combo.count, f.locked ? 1 : 0, [f.stats.hits, Math.round(f.stats.dealt), f.stats.maxCombo],
    ]);
    const m = scene.match, win = m.winner ? scene.fighters.indexOf(m.winner) : -1;
    if (m.state === 'over') this.record = false;           // the win screen runs by itself on each side
    this.client.send({ k: 's', n: ++this.seq, m: m.state, w: win, f: fs });
  }

  // ------------------------------------------------------------------ guest side
  /** send the pad (when it changes, and now and then anyway) */
  sendInput(dt, pad) {
    this.sendT += dt;
    const s = JSON.stringify(pad);
    if (s !== this.lastIn || this.sendT > 0.1) { this.lastIn = s; this.sendT = 0; this.client.send({ k: 'in', ...pad }); }
  }
  /** apply the newest snapshot to the fighters (once per snapshot) */
  applyLatest(scene) {
    const s = this.latest; if (!s || s.n === this.appliedSeq) return; this.appliedSeq = s.n;
    s.f.forEach((a, i) => scene.fighters[i].applySnap(a));
    scene.match.syncState(s.m, s.w);
  }
  /** replay a host event on this screen */
  playEvent(scene, e) {
    const [k, ...a] = e;
    if (k === 'play') scene.sfx.play(a[0], a[1]);
    else if (k === 'hit') scene.sfx.hit(MOVES[a[0]], a[1]);
    else if (k === 'swing') scene.sfx.swing(MOVES[a[0]], a[1]);
    else if (k === 'fx') scene.fx(...a);
    else if (k === 'spark') scene.spark(...a);
    else if (k === 'shake') scene.cameras.main.shake(...a);
    else if (k === 'banner') scene.match.banner(...a);
    else if (k === 'flash') scene.match.flash(...a);
    else if (k === 'slow') scene.match.slow(...a);
    else if (k === 'koBurst') scene.match.koBurst(...a);
  }

  /** leave the match: close the connection, go back to the normal full-screen arena */
  end() {
    this.client.close(); this.game.net = null; this.game.fixedArena = false; if (this.game.refit) this.game.refit();
  }
}
