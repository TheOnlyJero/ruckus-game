import { FLOOR_H } from '../levels/arena.js';
import { pixelText } from '../ui/PixelText.js';
import { savedSkin, SKINS, savedCharacter, CHARACTERS } from '../character/characters.js';
import { savedHat } from '../cosmetics/hats.js';
import { savedItem } from '../items/items.js';
import { TouchControls } from '../input/TouchControls.js';
import { Sfx } from '../audio/Sfx.js';
import { NetClient } from '../net/NetClient.js';
import { NetSession } from '../net/NetSession.js';

const WHITE = [244, 246, 250], GOLD = [255, 214, 70], GREY = [170, 176, 196], DARK = [24, 14, 52], RED = [255, 110, 90];
const INK = 0x14121a, PANEL = 0x120a30, T = 24;

/**
 * ONLINE: host a game or join a nearby one (same Wi-Fi). Talks to the hosted relay (relay/, set in src/net/config.js), or to server/lan.js when the game was opened from it.
 * Host: makes a room and waits. Guest: sees the open rooms and taps one. When the guest has joined, both swap their colour and hat,
 * the host sends the map, and both start the match (see src/net/NetSession.js).
 * Keys: H host, J join, 1-4 pick a room, Esc / Backspace back.
 */
export class OnlineScene extends Phaser.Scene {
  constructor() { super('OnlineScene'); }
  preload() { for (const k of ['wall_tile', 'ground_tile']) this.load.image(k, `assets/world/${k}.png`); }

  create() {
    const game = this.game;
    this.sfx = game.sfx || (game.sfx = new Sfx());
    this.touch = game.touch || (game.touch = new TouchControls());
    this.touch.show(false); this.touch.onTap = (fx, fy) => this.tap(fx * this.W, fy * this.H);
    this.events.once('shutdown', () => { this.touch.onTap = null; this.touch.show(true); if (this.poll) this.poll.remove(); });
    this.onResize = () => this.scene.restart(); this.scale.once('resize', this.onResize); this.events.once('shutdown', () => this.scale.off('resize', this.onResize));
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = this.input.keyboard.addKeys({ h: K.H, j: K.J, esc: K.ESC, back: K.BACKSPACE, n1: K.ONE, n2: K.TWO, n3: K.THREE, n4: K.FOUR, enter: K.ENTER });
    const W = this.W = this.scale.width, H = this.H = this.scale.height, gy = H - FLOOR_H;
    const back = this.add.tileSprite(0, 0, W, gy, 'wall_tile').setOrigin(0, 0).setDepth(-20); back.tilePositionY = ((-gy % T) + T) % T;
    this.add.tileSprite(0, gy, W, FLOOR_H, 'ground_tile').setOrigin(0, 0).setDepth(-5);
    this.add.rectangle(0, gy - 2, W, 2, INK).setOrigin(0, 0).setDepth(-4);
    this.add.image(10, 7, pixelText(this, 'RUCKUS', GOLD, 3, 2)).setOrigin(0, 0).setDepth(62);
    this.add.image(88, 12, pixelText(this, 'ONLINE', GREY, 2, 0)).setOrigin(0, 0).setDepth(62);

    this.group = []; this.hits = []; this.rooms = []; this.state = 'connecting';
    this.client = new NetClient(); this.client.handler = (m) => this.onMsg(m);
    this.show('connecting');
    this.client.connect().then(() => this.show('menu')).catch((e) => this.show('error', e.message));
  }

  // ------------------------------------------------------------------ drawing
  clear() { this.group.forEach((o) => o.destroy()); this.group = []; this.hits = []; }
  add_(o) { this.group.push(o); return o; }
  text(x, y, str, col = WHITE, scale = 2, shadow = 2, ox = 0.5, oy = 0) { return this.add_(this.add.image(x, y, pixelText(this, str, col, scale, shadow)).setOrigin(ox, oy).setDepth(63)); }
  button(cx, y, w, h, str, fn, hot = false) {
    const x = Math.round(cx - w / 2);
    this.add_(this.add.rectangle(x, y + 3, w, h, hot ? 0xa88a00 : 0x6a58b0).setOrigin(0, 0).setDepth(61));
    this.add_(this.add.rectangle(x, y, w, h, hot ? 0xffec28 : 0xcdb9ff).setOrigin(0, 0).setDepth(62));
    this.text(cx, y + h / 2, str, DARK, h > 24 ? 3 : 2, 0, 0.5, 0.5);
    this.hits.push({ x: x - 2, y: y - 2, w: w + 4, h: h + 8, fn });
  }
  panel(w, h) {
    const x = Math.round((this.W - w) / 2), y = Math.round(34 + (this.H - 34 - FLOOR_H - h) / 2 + 20);
    this.add_(this.add.rectangle(x, y, w, h, PANEL, 0.85).setOrigin(0, 0).setDepth(60)); this.add_(this.add.rectangle(x, y, 3, h, 0xffe45a).setOrigin(0, 0).setDepth(61));
    return { x, y, cx: Math.round(this.W / 2) };
  }

  show(state, info = '') {
    this.state = state; this.clear();
    const back = () => this.leave();
    if (state === 'connecting') { const p = this.panel(240, 60); this.text(p.cx, p.y + 22, 'CONNECTING...', WHITE, 2); }
    else if (state === 'error') {
      const p = this.panel(300, 104); this.text(p.cx, p.y + 10, info || 'NO CONNECTION', RED, 2);
      const lines = location.protocol === 'http:' ? ['IS node server/lan.js RUNNING?', 'OPEN THE ADDRESS IT PRINTS'] : ['THE ONLINE SERVER IS NOT', 'REACHABLE. TRY AGAIN LATER'];
      lines.forEach((l, i) => this.text(p.cx, p.y + 36 + i * 12, l, GREY, 1, 0));
      this.button(p.cx, p.y + 72, 100, 20, 'BACK', back);
    } else if (state === 'menu') {
      const p = this.panel(240, 100); this.text(p.cx, p.y + 8, info || 'PLAY WITH A FRIEND', info ? RED : WHITE, 1, 0);
      this.button(p.cx, p.y + 24, 200, 26, 'HOST A GAME', () => this.host(), true);
      this.button(p.cx, p.y + 58, 200, 26, 'JOIN A GAME', () => this.join());
      this.button(88, this.H - FLOOR_H + 14, 70, 18, 'BACK', back);
    } else if (state === 'hosting') {
      const p = this.panel(260, 110); this.text(p.cx, p.y + 10, 'WAITING FOR A PLAYER', WHITE, 2);
      this.text(p.cx, p.y + 32, 'ROOM', GREY, 1, 0); this.text(p.cx, p.y + 44, this.code || '....', GOLD, 4);
      this.text(p.cx, p.y + 72, 'THEY TAP  JOIN A GAME', GREY, 1, 0);
      this.button(p.cx, p.y + 86, 100, 18, 'CANCEL', () => { this.client.ctl({ t: 'leave' }); this.show('menu'); });
    } else if (state === 'joining') {
      const rows = Math.min(4, this.rooms.length), p = this.panel(280, 60 + Math.max(1, rows) * 28);
      this.text(p.cx, p.y + 8, 'OPEN GAMES', WHITE, 2);
      if (!rows) this.text(p.cx, p.y + 34, 'NONE YET... ASK THEM TO HOST', GREY, 1, 0);
      this.rooms.slice(0, 4).forEach((r, i) => this.button(p.cx, p.y + 26 + i * 28, 240, 22, `${i + 1} ${r.name} ${r.code}${r.near ? ' NEAR' : ''}`, () => this.client.ctl({ t: 'join', code: r.code }), i === 0));
      this.button(p.cx, p.y + 34 + Math.max(1, rows) * 28 - 4 + 0, 100, 18, 'BACK', () => { this.stopPoll(); this.show('menu'); });
    } else if (state === 'starting') { const p = this.panel(240, 60); this.text(p.cx, p.y + 22, info || 'STARTING...', GOLD, 2); }
  }

  // ------------------------------------------------------------------ actions
  host() {
    this.sfx.play('select');
    this.client.ctl({ t: 'host', name: SKINS[savedSkin(1)].name });
    this.show('hosting');
  }
  join() {
    this.sfx.play('select'); this.rooms = []; this.show('joining');
    this.client.ctl({ t: 'list' });
    this.stopPoll(); this.poll = this.time.addEvent({ delay: 1200, loop: true, callback: () => this.client.ctl({ t: 'list' }) });
  }
  stopPoll() { if (this.poll) { this.poll.remove(); this.poll = null; } }
  leave() { this.sfx.play('select'); this.client.close(); this.scene.start('LobbyScene'); }
  tap(x, y) { const h = this.hits.find((o) => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h); if (h) h.fn(); }

  itemId() { const i = savedItem(1); return i ? i.id : null; }
  hatId() { const h = savedHat(1); return h ? h.id : null; }
  onMsg(m) {
    if (m.t === 'hosted') { this.code = m.code; if (this.state === 'hosting') this.show('hosting'); }
    else if (m.t === 'rooms') { this.rooms = m.rooms; if (this.state === 'joining') this.show('joining'); }
    else if (m.t === 'error') { this.stopPoll(); this.show('menu', m.why); }
    else if (m.t === 'guest') { this.show('starting', 'PLAYER JOINED'); this.client.startDirect(true); }
    else if (m.t === 'joined') { this.stopPoll(); this.show('starting', 'JOINED ' + m.code); this.client.startDirect(false); this.client.send({ k: 'hello', skin: savedSkin(1), hat: this.hatId(), item: this.itemId(), character: savedCharacter(1) }); }
    else if (m.t === 'peer-left') this.show('menu', 'THE OTHER PLAYER LEFT');
    else if (m.t === 'closed') this.show('error', 'CONNECTION LOST');
    else if (m.t === 'msg') {
      const d = m.d;
      if (d.k === 'hello') {                                                       // host: the guest told us their look; pick the map and go
        const loadout = { p1: { skin: savedSkin(1), hat: this.hatId(), item: this.itemId(), character: savedCharacter(1) }, p2: { skin: d.skin, hat: d.hat, item: d.item ?? null, character: CHARACTERS[d.character] ? d.character : 'stick' } };
        this.client.send({ k: 'start', stage: this.game.settings.stage, loadout });
        this.begin('host', this.game.settings.stage, loadout);
      } else if (d.k === 'start') this.begin('guest', d.stage, d.loadout);
    }
  }
  /** both ends: switch to the fixed arena and start the match */
  begin(role, stage, loadout) {
    this.stopPoll(); this.sfx.play('select');
    this.game.net = new NetSession(this.game, this.client, role, { stage, loadout });
    this.game.fixedArena = true; this.scale.off('resize', this.onResize); this.game.refit();
    this.scene.start('GameScene');
  }

  update() {
    const k = this.keys, J = Phaser.Input.Keyboard.JustDown;
    if (J(k.esc) || J(k.back)) { if (this.state === 'menu' || this.state === 'error' || this.state === 'connecting') this.leave(); else if (this.state === 'hosting') { this.client.ctl({ t: 'leave' }); this.show('menu'); } else if (this.state === 'joining') { this.stopPoll(); this.show('menu'); } }
    if (this.state === 'menu') { if (J(k.h) || J(k.enter)) this.host(); else if (J(k.j)) this.join(); }
    if (this.state === 'joining') [k.n1, k.n2, k.n3, k.n4].forEach((key, i) => { if (J(key) && this.rooms[i]) this.client.ctl({ t: 'join', code: this.rooms[i].code }); });
  }
}
