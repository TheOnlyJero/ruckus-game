import { Loading } from '../menu/Loading.js';
import { prefs, savePrefs } from '../menu/prefs.js';
import { pixelText } from '../ui/PixelText.js';
import { savedSkin, SKINS, savedCharacter, CHARACTERS } from '../character/characters.js';
import { savedHat } from '../cosmetics/hats.js';
import { savedItem } from '../items/items.js';
import { savedTraits, cleanTraits } from '../traits/traits.js';
import { TouchControls } from '../input/TouchControls.js';
import { Sfx } from '../audio/Sfx.js';
import { NetClient } from '../net/NetClient.js';
import { NetSession } from '../net/NetSession.js';
import { portrait } from '../ui/Portrait.js';
import { lobbyMenuMethods as LM, preloadLobbyIcons, GAME_MODES } from '../menu/lobbyModes.js';
import { MAPS, saveSettings } from '../menu/settings.js';
import { STAGES } from '../levels/arena.js';
import { CODE_TAG, loadQr, qrCanvas, startScan, ensureCamera } from '../net/localCode.js';

const WHITE = [244, 246, 250], GOLD = [255, 214, 70], GREY = [170, 176, 196], LAV = [205, 185, 255], DARK = [24, 14, 52], RED = [255, 110, 90];
const INK = 0x14121a, PANEL = 0x120a30, M = 10, HZ = 'HZ ';      // HZ: a Horde room says so in front of its name (the relay passes the name on as it is, so it needs no update)
const SEAT = [[0xd0508c, 0x8a2c5e], [0x7a58d0, 0x4a3490], [0x2a9a9a, 0x1a6060], [0xc08a28, 0x7a5416]], TEAM = [[0x3f78d8, 0x24458c], [0xd87a30, 0x8a4818]];      // the card colours of the seats
const LOCAL_STATES = ['lmenu', 'lwork', 'lwait', 'lhost', 'lshow', 'lscan'];

/**
 * MULTIPLAYER, for VERSUS and for the HORDE (this.kind, from the lobby setting 'online' / 'hordenet'). Same card screens as the lobby's (src/menu/lobbyModes.js):
 *   HOST / JOIN / NO INTERNET  ->  HOST: how many players (2-4), free for all or teams, map  ->  the ROOM.  Host and join work on the same Wi-Fi and on different ones.
 * ONLINE: host a room for 2, 3 or 4 players (free-for-all, or 2v2 teams with 4) or join an open one. Everyone waits in the ROOM, where each player shows up with a picture of
 * his colour, hat, item and fighter as he joins; when the room is full the host gets a START button.
 * (Older notes follow.) Host a game or join a nearby one (same Wi-Fi). Talks to the hosted relay (relay/, set in src/net/config.js), or to server/lan.js when the game was opened from it.
 * Host: makes a room and waits. Guest: sees the open rooms and taps one. When the guest has joined, both swap their colour and hat,
 * the host sends the map, and both start the match (see src/net/NetSession.js).
 * LOCAL PLAY (2 players, no internet): the introduction is a QR code instead of the relay (see src/net/localCode.js and NetClient.localHost).
 * Keys: H host, J join, 1-4 pick a room, Esc / Backspace back.
 */
export class OnlineScene extends Phaser.Scene {
  constructor() { super('OnlineScene'); }
  preload() { preloadLobbyIcons(this); }

  create() {
    const game = this.game;
    Loading.hide();      // (the lobby put it up; nothing else takes it down here, and it used to stay over these screens)
    this.sfx = game.sfx || (game.sfx = new Sfx());
    this.touch = game.touch || (game.touch = new TouchControls());
    this.touch.show(false); this.touch.onTap = (fx, fy) => this.tap(fx * this.W, fy * this.H);
    this.events.once('shutdown', () => { this.touch.onTap = null; this.touch.show(true); if (this.poll) this.poll.remove(); });
    // the first tap can switch to fullscreen, which changes the size while it is connecting: draw this screen again at the new size, and keep the connection and the room. (Never restart the scene: that left a second copy of the menu behind.)
    this.onResize = () => { if (this.leaving || (this.scale.width === this.W && this.scale.height === this.H)) return; this.layout(); if (this.state !== 'lscan' && this.state !== 'lwork') this.show(this.state, this.lastInfo); };
    this.scale.on('resize', this.onResize); this.events.once('shutdown', () => { this.leaving = true; this.scale.off('resize', this.onResize); }); this.leaving = false;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = this.input.keyboard.addKeys({ h: K.H, j: K.J, esc: K.ESC, back: K.BACKSPACE, n1: K.ONE, n2: K.TWO, n3: K.THREE, n4: K.FOUR, enter: K.ENTER, space: K.SPACE, left: K.LEFT, a: K.A, right: K.RIGHT, d: K.D, up: K.UP, w: K.W, down: K.DOWN, s: K.S });
    this.kind = game.settings.bot === 'hordenet' ? 'horde' : 'versus'; this.sel = 0; this.back = []; this.layout();
    this.group = []; this.hits = []; this.rooms = []; this.state = 'connecting'; this.max = prefs.room.max; this.mode = this.kind === 'horde' ? 'horde' : prefs.room.mode; this.roster = []; this.mySlot = 0; this.popped = new Set();
    this.local = false; this.lmode = null;
    this.events.once('shutdown', () => { this.stopCamera(); this.dropQr(); this.clearConn(); });
    this.client = null; this.newClient();
    if (navigator.onLine === false) { this.local = true; this.beforeLocal = { state: 'menu', info: '' }; this.show('lmenu', 'YOU ARE OFFLINE'); return; }      // no network at all: straight to local play
    this.connect();
  }

  /** measure the screen and draw the dark striped backdrop of the lobby's menus (it stays; the screens are drawn over it) */
  layout() {
    this.W = this.scale.width; this.H = this.scale.height; this.back.forEach((o) => o.destroy());
    const keep = this.group; this.group = []; this.lbBackdrop(); this.back = this.group; this.back.forEach((o, i) => o.setDepth(-20 + i)); this.group = keep || [];
  }
  newClient() { if (this.client) this.client.close(); const c = this.client = new NetClient(); c.handler = (m) => { if (c === this.client && !this.leaving) this.onMsg(m); }; return c; }
  /** connect to the server; a first failure (a phone that has just woken its Wi-Fi) is tried once more before saying so */
  connect(again = true) {
    const c = this.newClient(), mine = () => c === this.client && !this.leaving && this.state === 'connecting'; this.show('connecting');
    c.connect().then(() => { if (mine()) this.show('menu'); }).catch((e) => { if (!mine()) return; if (again) this.connect(false); else this.show('error', e.message); });
  }

  // ------------------------------------------------------------------ drawing
  clear() { this.group.forEach((o) => o.destroy()); this.group = []; this.hits = []; }
  add_(o) { this.group.push(o); return o; }
  text(x, y, str, col = WHITE, scale = 2, shadow = 2, ox = 0.5, oy = 0) { return this.add_(this.add.image(x, y, pixelText(this, str, col, scale, shadow)).setOrigin(ox, oy).setDepth(63)); }
  // the lobby's card drawing (lbCard, lbChip...) draws through these three
  ovAdd(o, depth) { o.setDepth(depth); return this.add_(o); }
  ovRect(x, y, w, h, col, a = 1, depth = 82) { return this.ovAdd(this.add.rectangle(x, y, w, h, col, a).setOrigin(0, 0), depth); }
  ovText(x, y, str, col = WHITE, scale = 1, shadow = 0, ox = 0, oy = 0) { return this.ovAdd(this.add.image(x, y, pixelText(this, str, col, scale, shadow)).setOrigin(ox, oy), 87); }
  /** the top row: the title, and BACK */
  top(title) {
    this.ovText(M, 7, title, GOLD, 3, 2); const x = this.W - M - 60;
    this.ovRect(x, 8, 60, 18, 0x6a58b0, 1, 83); this.ovRect(x, 6, 60, 18, 0xcdb9ff, 1, 84); this.ovText(x + 30, 16, 'BACK', DARK, 2, 0, 0.5, 0.5);
    this.hits.push({ x: x - 3, y: 3, w: 66, h: 26, fn: () => this.goBack() });
  }
  /** a row of cards across the middle. list: lbCard's options + fn (tap). Returns where they are */
  cards(list, h, sel, maxW = 116) {
    const n = list.length, gap = 10, cw = Math.min(maxW, Math.floor((this.W - 2 * M - (n - 1) * gap) / n)), x0 = Math.round((this.W - (n * cw + (n - 1) * gap)) / 2), y = 36;
    const imgs = list.map((c, i) => { const x = x0 + i * (cw + gap), im = this.lbCard(x, y, cw, h, { ...c, on: i === sel }); if (c.fn) this.hits.push({ x, y, w: cw, h, fn: c.fn }); return im; });
    return { x0, x1: x0 + n * cw + (n - 1) * gap, by: y + h + 12, imgs };
  }
  /** the big yellow button, its right edge at x1 */
  big(x1, y, str, fn, on = true) {
    const w = 158, h = 26, x = x1 - w;
    this.ovRect(x, y + 3, w, h, on ? 0xa88a00 : 0x2a2548, 1, 83); this.ovRect(x, y, w, h, on ? 0xffec28 : 0x3a3566, 1, 84); this.ovText(x + w / 2, y + h / 2 + 1, str, on ? DARK : GREY, 4, 0, 0.5, 0.5);
    if (on) this.hits.push({ x: x - 2, y: y - 2, w: w + 4, h: h + 8, fn });
  }
  chip(x, y, w, label, on, locked, fn) { this.lbChip(x, y, w, 14, label, on, locked); if (!locked) this.hits.push({ x: x - 2, y: y - 3, w: w + 4, h: 20, fn }); }
  title() { return this.kind === 'horde' ? 'HORDE' : 'VERSUS'; }
  button(cx, y, w, h, str, fn, hot = false) {
    const x = Math.round(cx - w / 2);
    this.add_(this.add.rectangle(x, y + 3, w, h, hot ? 0xa88a00 : 0x6a58b0).setOrigin(0, 0).setDepth(61));
    this.add_(this.add.rectangle(x, y, w, h, hot ? 0xffec28 : 0xcdb9ff).setOrigin(0, 0).setDepth(62));
    this.text(cx, y + h / 2, str, DARK, h > 24 ? 3 : 2, 0, 0.5, 0.5);
    this.hits.push({ x: x - 2, y: y - 2, w: w + 4, h: h + 8, fn });
  }
  panel(w, h) {
    const x = Math.round((this.W - w) / 2), y = Math.round(34 + (this.H - 34 - h) / 2 - 6);
    this.add_(this.add.rectangle(x, y, w, h, PANEL, 1).setOrigin(0, 0).setDepth(60)); this.add_(this.add.rectangle(x, y, 3, h, 0xffe45a).setOrigin(0, 0).setDepth(61));
    return { x, y, cx: Math.round(this.W / 2) };
  }

  show(state, info = '') {
    this.state = state; this.lastInfo = info; this.clear(); this.dropQr();
    if (state !== 'lscan') this.stopCamera();
    if (state !== 'lwait' && state !== 'lshow') this.clearConn();
    if (state !== 'room') this.top(state === 'setup' ? `${this.title()} HOST` : state === 'joining' ? 'JOIN A ROOM' : LOCAL_STATES.includes(state) ? 'NO INTERNET' : `${this.title()} ONLINE`);
    if (state === 'connecting') { const p = this.panel(240, 60); this.text(p.cx, p.y + 22, 'CONNECTING...', WHITE, 2); }
    else if (state === 'error') {
      const p = this.panel(300, 104); this.text(p.cx, p.y + 10, info || 'NO CONNECTION', RED, 2);
      const lines = location.protocol === 'http:' ? ['IS SERVER/LAN.JS RUNNING?', 'OPEN THE ADDRESS IT PRINTS'] : ['THE ONLINE SERVER IS NOT', 'REACHABLE. TRY AGAIN LATER'];
      lines.forEach((l, i) => this.text(p.cx, p.y + 36 + i * 12, l, GREY, 1, 0));
      this.button(p.cx - 68, p.y + 72, 124, 20, 'TRY AGAIN', () => { this.sfx.play('select'); this.connect(); }, true); this.button(p.cx + 68, p.y + 72, 124, 20, 'NO INTERNET', () => this.enterLocal());
    } else if (state === 'menu') this.drawMenu(info);
    else if (state === 'setup') this.drawSetup();
    else if (state === 'room') this.drawRoom();
    else if (state === 'joining') this.drawJoin();
    else if (state === 'starting') { const p = this.panel(240, 60); this.text(p.cx, p.y + 22, info || 'STARTING...', GOLD, 2); }
    else if (LOCAL_STATES.includes(state)) this.drawLocal(state, info);
  }

  /** the first screen: HOST, JOIN or NO INTERNET */
  drawMenu(info) {
    const horde = this.kind === 'horde', cx = Math.round(this.W / 2);
    this.opts = [() => this.setup(), () => this.join(), () => this.enterLocal()];
    const c = this.cards([
      { name: 'HOST', sub: 'MAKE A ROOM', tag: '2-4 PLAYERS', icon: 'lb_net_host', col: 0xd0508c, dk: 0x8a2c5e, fn: this.opts[0] },
      { name: 'JOIN', sub: 'SEE THE OPEN ROOMS', tag: '2-4 PLAYERS', icon: 'lb_net_join', col: 0x7a58d0, dk: 0x4a3490, fn: this.opts[1] },
      { name: 'NO INTERNET', sub: 'TWO PHONES SIDE BY SIDE', tag: '2 PLAYERS', icon: 'lb_net_local', col: 0x2a9a9a, dk: 0x1a6060, fn: this.opts[2] }], 156, this.sel);
    if (info) this.ovText(cx, c.by + 2, info, RED, 2, 1, 0.5, 0);
    else { this.ovText(cx, c.by + 2, 'HOST AND JOIN WORK ON THE SAME WI-FI AND ON DIFFERENT WI-FI', LAV, 1, 0, 0.5, 0); this.ovText(cx, c.by + 13, horde ? 'EVERY EXTRA PLAYER BRINGS MORE AND TOUGHER ENEMIES' : 'ONE PLAYER HOSTS. THE OTHERS JOIN.', GREY, 1, 0, 0.5, 0); }
  }

  /** HOST: how many players, the rules, the map */
  drawSetup() {
    const horde = this.kind === 'horde', pick = (n) => { this.sfx.play('color'); this.setMax(n); };
    const c = this.cards([2, 3, 4].map((n, i) => ({ name: `${n} PLAYERS`, sub: (horde ? ['A BIT HARDER', 'HARDER', 'THE HARDEST'] : ['ONE VS ONE', 'FREE FOR ALL', 'FREE FOR ALL OR 2 VS 2'])[i], icon: `lb_net_${n}p`, col: SEAT[i][0], dk: SEAT[i][1], fn: () => pick(n) })), 148, this.max - 2);
    const x = c.x0, y = c.by;
    if (horde) this.ovText(x, y + 4, 'MORE PLAYERS: MORE AND TOUGHER ENEMIES', LAV, 1, 0);
    else {
      this.ovText(x, y + 4, 'RULES', GOLD, 1, 0);
      this.chip(x + 28, y, 74, 'FREE FOR ALL', this.mode !== 'teams', false, () => { this.mode = 'ffa'; this.sfx.play('color'); this.show('setup'); });
      this.chip(x + 106, y, 58, '2 VS 2', this.mode === 'teams', this.max < 4, () => { this.mode = 'teams'; this.sfx.play('color'); this.show('setup'); });
    }
    this.ovText(x, y + 28, 'MAP', GOLD, 1, 0);
    if (horde) { this.ovRect(x + 28, y + 22, 94, 16, 0x2a2548, 1, 84); this.ovText(x + 75, y + 31, 'RUINS ONLY', LAV, 1, 0, 0.5, 0.5); }
    else {
      const m = MAPS.find((q) => q.id === this.game.settings.stage) || MAPS[0];
      [[x + 28, '<', -1], [x + 126, '>', 1]].forEach(([ax, ch, d]) => { this.ovRect(ax, y + 24, 16, 16, 0x6a58b0, 1, 83); this.ovRect(ax, y + 22, 16, 16, 0xcdb9ff, 1, 84); this.ovText(ax + 8, y + 31, ch, DARK, 2, 0, 0.5, 0.5); this.hits.push({ x: ax - 3, y: y + 19, w: 22, h: 24, fn: () => this.stepMap(d) }); });
      this.ovRect(x + 48, y + 22, 74, 16, 0x3a3566, 1, 84); this.ovText(x + 85, y + 31, m.name, WHITE, 1, 1, 0.5, 0.5);
    }
    this.big(c.x1, y + 16, 'CREATE', () => this.host());
  }
  setMax(n) { this.max = Math.max(2, Math.min(4, n)); if (this.max < 4 && this.mode === 'teams') this.mode = 'ffa'; this.show('setup'); }
  stepMap(d) { const st = this.game.settings, i = MAPS.findIndex((o) => o.id === st.stage); st.stage = MAPS[(Math.max(0, i) + d + MAPS.length) % MAPS.length].id; saveSettings(st); this.sfx.play('color'); this.show('setup'); }

  /** JOIN: every open room, the ones of the game mode you came from first */
  drawJoin() {
    const list = this.listed(), w = Math.min(420, this.W - 2 * M), x = Math.round((this.W - w) / 2);
    if (!list.length) {
      const p = this.panel(290, 84); this.text(p.cx, p.y + 14, 'LOOKING FOR ROOMS...', WHITE, 2);
      this.text(p.cx, p.y + 40, 'NONE OPEN YET. ASK YOUR FRIEND TO TAP HOST.', GREY, 1, 0); this.text(p.cx, p.y + 54, 'THIS LIST REFRESHES BY ITSELF', GREY, 1, 0); return;
    }
    this.sel = Math.min(this.sel, list.length - 1);
    list.forEach((r, i) => {
      const y = 38 + i * 48, on = i === this.sel, md = GAME_MODES.find((m) => m.id === (r.horde ? 'horde' : 'versus'));
      if (on) { this.ovRect(x - 3, y - 3, w + 6, 46, 0xffe45a, 1, 81); this.ovRect(x - 1, y - 1, w + 2, 42, INK, 1, 82); }
      this.ovRect(x, y, w, 40, on ? 0x57508f : 0x3a3566, 1, 83); this.ovRect(x, y + 38, w, 2, 0x2a2548, 1, 84);
      this.ovAdd(this.add.image(x + 6, y + 6, this.lbArt(md.col, md.dk, 28, 28)).setOrigin(0, 0), 84); this.ovAdd(this.add.image(x + 20, y + 20, md.icon + '_s'), 85);
      this.ovText(x + 44, y + 8, `${r.label} ROOM`, WHITE, 2, 1); this.ovText(x + 44, y + 25, `${md.name}   ${r.code}`, LAV, 1, 0);
      this.ovText(x + w - 12, y + 8, `${r.count ?? 1}/${r.max ?? 2}`, GOLD, 2, 1, 1, 0); this.ovText(x + w - 12, y + 25, r.near ? 'SAME WI-FI' : 'TAP TO JOIN', r.near ? [120, 255, 140] : GREY, 1, 0, 1, 0);
      this.hits.push({ x, y, w, h: 42, fn: () => this.joinRoom(r) });
    });
  }
  /** the open rooms as shown: at most 4 */
  listed() {
    const mine = (r) => (r.horde === (this.kind === 'horde') ? 1 : 0);
    const l = this.rooms.map((r) => { const horde = String(r.name).startsWith(HZ); return { ...r, horde, label: String(r.name).slice(horde ? HZ.length : 0).toUpperCase().replace(/[^A-Z0-9 ]/g, '') || 'OPEN' }; });
    return l.sort((a, b) => mine(b) - mine(a) || (b.near ? 1 : 0) - (a.near ? 1 : 0)).slice(0, 4);
  }
  joinRoom(r) { this.sfx.play('select'); this.client.ctl({ t: 'join', code: r.code }); }

  /** the waiting room: a card for every seat. A new player pops in with his picture. The host starts the match once every seat is taken. */
  drawRoom() {
    const N = this.max, host = this.mySlot === 0, count = this.roster.filter(Boolean).length, full = count === N, teams = this.mode === 'teams', horde = this.mode === 'horde';
    this.top(this.local ? `${horde ? 'HORDE' : 'VERSUS'} ROOM` : `ROOM ${this.code || ''}`);
    const list = Array.from({ length: N }, (_, i) => {
      const pl = this.roster[i], [col, dk] = teams ? TEAM[i < 2 ? 0 : 1] : SEAT[i];
      if (!pl) return { name: '?', sub: 'WAITING...', col, dk, locked: true };
      const key = `room_p${i}_${pl.skin}_${pl.hat}_${pl.item}_${pl.character}`;
      return { name: `P${i + 1}`, sub: `${i === this.mySlot ? 'YOU' : 'FRIEND'}  ${(CHARACTERS[pl.character] || CHARACTERS.stick).name}`, tag: i === 0 ? 'HOST' : teams ? (i < 2 ? 'BLUE' : 'ORANGE') : null, col, dk, icon: portrait(this, key, pl), key };
    });
    const c = this.cards(list, 154, this.mySlot, 106);
    c.imgs.forEach((im, i) => { const key = list[i].key; if (!im || this.popped.has(key)) return; this.popped.add(key); im.setScale(0.2).setAlpha(0.2); this.tweens.add({ targets: im, scale: 1, alpha: 1, duration: 260, ease: 'Back.easeOut' }); this.sfx.play('select'); });
    const L = Math.min(c.x0, Math.round(this.W / 2 - 170)), R = Math.max(c.x1, Math.round(this.W / 2 + 170)), y = c.by;
    this.ovText(L, y + 6, `${count}/${N} PLAYERS`, GOLD, 2, 1);
    this.ovText(L, y + 23, horde ? 'HORDE: SURVIVE TOGETHER' : teams ? 'VERSUS: 2 VS 2 TEAMS' : N > 2 ? 'VERSUS: FREE FOR ALL' : 'VERSUS: ONE VS ONE', LAV, 1, 0);
    if (host) this.big(R, y + 4, full ? 'START' : 'WAITING', () => this.startMatch(), full);
    else this.ovText(R, y + 12, full ? 'WAITING FOR THE HOST TO START' : 'WAITING FOR MORE PLAYERS', GREY, 1, 0, 1, 0);
  }

  // ------------------------------------------------------------------ LOCAL PLAY: 2 players, no server, no internet (the introduction is a QR code, see src/net/localCode.js)
  home() { return this.local ? 'lmenu' : 'menu'; }
  enterLocal() { this.sfx.play('select'); this.local = true; this.beforeLocal = { state: this.state, info: this.lastInfo }; this.client.localReset(); this.show('lmenu'); }
  exitLocal() { this.sfx.play('select'); this.local = false; this.workToken = (this.workToken || 0) + 1; this.client.localReset(); const b = this.beforeLocal || { state: 'menu', info: '' }; this.show(b.state, b.info); }
  /** back out of a room (online: tell the server; local: close the link) */
  leaveRoom() { this.client.ctl({ t: 'leave' }); if (this.local) this.client.localReset(); this.show(this.home()); }
  dropQr() { if (this.qrKey && this.textures.exists(this.qrKey)) this.textures.remove(this.qrKey); this.qrKey = null; }
  clearConn() { if (this.connTimer) { clearTimeout(this.connTimer); this.connTimer = null; } }
  /** the link should open within a few seconds of the host scanning the friend's code; if not, say so. (Real time, not the game clock. The friend waits much longer: the host may take a while to scan.) */
  armConn(ms) { this.clearConn(); this.connTimer = setTimeout(() => { this.connTimer = null; this.client.localReset(); this.show('lmenu', 'NO LINK. SAME WI-FI OR HOTSPOT?'); }, ms); }
  stopCamera() {
    this.scanToken = (this.scanToken || 0) + 1;
    if (this.scan) { this.scan.stop(); this.scan = null; }
    if (this.camTimer) { this.camTimer.remove(); this.camTimer = null; }
    if (this.textures.exists('lcam')) this.textures.remove('lcam'); this.camTex = null;
  }
  setNote(str, col = GREY) { if (this.noteImg && this.noteImg.active) this.noteImg.setTexture(pixelText(this, str || ' ', col, 1, 0)); }

  /** host: make the code to show the friend */
  async hostLocal() {
    this.sfx.play('select'); this.lmode = 'host'; this.mySlot = 0; this.max = 2; this.mode = this.kind === 'horde' ? 'horde' : 'ffa'; this.roster = [this.mine(), null]; this.popped = new Set(); this.code = 'LOCAL';
    this.show('lwork', 'MAKING YOUR CODE...');
    const token = this.workToken = (this.workToken || 0) + 1;
    try { await loadQr(); await ensureCamera(); this.client.localReset(); this.myCode = await this.client.localHost(); }
    catch (e) { if (token === this.workToken) this.show('lmenu', 'COULD NOT MAKE A CODE'); return; }
    if (token === this.workToken && this.state === 'lwork') this.show('lhost');
  }
  /** friend: scan the host's code first */
  joinLocal() { this.sfx.play('select'); this.lmode = 'join'; this.client.localReset(); this.show('lscan'); }
  async startScanning() {
    const token = this.scanToken = (this.scanToken || 0) + 1;
    try {
      await loadQr();
      const sc = await startScan((t) => this.onCode(t), this.camCv);
      if (token !== this.scanToken || this.state !== 'lscan') { sc.stop(); return; }
      this.scan = sc; this.camTimer = this.time.addEvent({ delay: 100, loop: true, callback: () => { if (this.camTex) this.camTex.refresh(); } });
      this.setNote('POINT AT THE OTHER PHONE', GREY);
    } catch (e) { if (token === this.scanToken) this.setNote('NO CAMERA. USE PASTE CODE', RED); }
  }
  /** a code came in (scanned or pasted) */
  async onCode(text) {
    if (this.busy || this.state !== 'lscan') return;
    const t = String(text).trim(), want = this.lmode === 'host' ? 'a' : 'o';
    if (!t.startsWith(CODE_TAG + want)) { this.setNote(t.startsWith(CODE_TAG) ? 'WRONG CODE. SCAN THE OTHER ONE' : 'NOT A RUCKUS CODE', RED); return; }
    this.busy = true;
    try {
      if (this.lmode === 'host') { await this.client.localAccept(t); this.sfx.play('select'); this.show('lwait'); this.armConn(20000); }
      else { this.myCode = await this.client.localJoin(t); this.sfx.play('select'); this.show('lshow'); this.armConn(120000); }
    } catch (e) { this.show('lmenu', 'BAD CODE. TRY AGAIN'); }
    this.busy = false;
  }
  copyCode() {
    const t = this.myCode; this.sfx.play('select');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => this.setNote('COPIED', GOLD)).catch(() => window.prompt('COPY THE CODE', t));
    else window.prompt('COPY THE CODE', t);
  }
  pasteCode() { const t = window.prompt('PASTE THE CODE HERE', ''); if (t) this.onCode(t); }

  drawLocal(state, info) {
    if (state === 'lmenu') {
      const p = this.panel(300, 104); this.text(p.cx, p.y + 8, info || 'TWO PHONES SIDE BY SIDE', info ? RED : GOLD, 2);
      this.text(p.cx, p.y + 30, '2 PLAYERS. NO INTERNET NEEDED.', GREY, 1, 0); this.text(p.cx, p.y + 42, 'SAME WI-FI OR A PHONE HOTSPOT', GREY, 1, 0);
      this.button(p.cx - 56, p.y + 60, 100, 28, 'HOST', () => this.hostLocal(), true); this.button(p.cx + 56, p.y + 60, 100, 28, 'JOIN', () => this.joinLocal());
    } else if (state === 'lwork') { const p = this.panel(260, 60); this.text(p.cx, p.y + 22, info || 'WORKING...', WHITE, 2); }
    else if (state === 'lwait') {
      const p = this.panel(260, 92); this.text(p.cx, p.y + 18, 'CONNECTING...', GOLD, 2); this.text(p.cx, p.y + 40, 'KEEP BOTH PHONES NEAR', GREY, 1, 0);
      this.button(p.cx, p.y + 58, 100, 20, 'CANCEL', () => { this.client.localReset(); this.show('lmenu'); });
    } else if (state === 'lhost' || state === 'lshow') {
      const host = state === 'lhost', p = this.panel(372, 200), cv = qrCanvas(this.myCode, 170), key = 'lqr' + Date.now(), qx = p.x + 14, qy = p.y + 28, rx = qx + cv.width + 14, rc = Math.round(rx + (p.x + 372 - 12 - rx) / 2);
      this.text(p.cx, p.y + 8, host ? 'STEP 1: FRIEND SCANS THIS' : 'STEP 2: HOST SCANS THIS', GOLD, 2);
      this.qrKey = key; this.textures.addCanvas(key, cv);
      this.add_(this.add.rectangle(qx - 2, qy - 2, cv.width + 4, cv.height + 4, INK).setOrigin(0, 0).setDepth(61)); this.add_(this.add.image(qx, qy, key).setOrigin(0, 0).setDepth(63));
      (host ? ['YOUR FRIEND OPENS', 'NO INTERNET AND TAPS', 'JOIN TO SCAN THIS.', 'KEEP THE SCREEN BRIGHT.'] : ['THE HOST SCANS THIS', 'WITH THE CAMERA.', 'THEN THE GAME OPENS.', 'KEEP BOTH PHONES NEAR.']).forEach((l, i) => this.text(rc, p.y + 30 + i * 11, l, GREY, 1, 0));
      if (host) this.button(rc, p.y + 84, 146, 22, 'NEXT: SCAN THEIRS', () => { this.sfx.play('select'); this.show('lscan'); }, true);
      this.button(rc, p.y + (host ? 114 : 84), 146, 20, 'COPY CODE', () => this.copyCode());
      this.button(rc, p.y + (host ? 142 : 112), 146, 20, 'CANCEL', () => { this.client.localReset(); this.show('lmenu'); });
      this.noteImg = this.text(rc, p.y + 180, ' ', GREY, 1, 0);
    } else if (state === 'lscan') {
      const host = this.lmode === 'host', p = this.panel(372, 200), qx = p.x + 14, qy = p.y + 28, rx = qx + 168 + 14, rc = Math.round(rx + (p.x + 372 - 12 - rx) / 2);
      this.text(p.cx, p.y + 8, host ? 'STEP 2: SCAN THEIR CODE' : 'STEP 1: SCAN THE HOST CODE', GOLD, 2);
      this.camCv = document.createElement('canvas'); this.camCv.width = 168; this.camCv.height = 126; const cx = this.camCv.getContext('2d'); cx.fillStyle = '#0a0618'; cx.fillRect(0, 0, 168, 126);
      this.camTex = this.textures.addCanvas('lcam', this.camCv);
      this.add_(this.add.rectangle(qx - 2, qy - 2, 172, 130, INK).setOrigin(0, 0).setDepth(61)); this.add_(this.add.image(qx, qy, 'lcam').setOrigin(0, 0).setDepth(63));
      (host ? ['SCAN THE CODE ON', 'YOUR FRIENDS PHONE.'] : ['THE HOST SHOWS A CODE.', 'POINT THE CAMERA AT IT.']).forEach((l, i) => this.text(rc, p.y + 30 + i * 11, l, GREY, 1, 0));
      this.text(rc, p.y + 58, 'TURN THE BRIGHTNESS UP', GREY, 1, 0);
      this.button(rc, p.y + 84, 146, 22, 'PASTE CODE', () => this.pasteCode(), true);
      this.button(rc, p.y + 114, 146, 20, 'BACK', () => { this.client.localReset(); this.show(host ? 'lhost' : 'lmenu'); });
      this.noteImg = this.text(p.cx, p.y + 170, 'STARTING CAMERA...', GREY, 1, 0);
      this.startScanning();
    }
  }

  // ------------------------------------------------------------------ actions
  setup() { this.sfx.play('select'); this.mode = this.kind === 'horde' ? 'horde' : prefs.room.mode === 'teams' && this.max === 4 ? 'teams' : 'ffa'; this.show('setup'); }
  /** what I look like to the others */
  mine() { return { skin: savedSkin(1), hat: this.hatId(), item: this.itemId(), character: savedCharacter(1), traits: savedTraits(1) }; }
  host() { prefs.room = { max: this.max, mode: this.mode === 'horde' ? prefs.room.mode : this.mode }; savePrefs();
    this.sfx.play('select');
    this.mySlot = 0; this.roster = Array(this.max).fill(null); this.roster[0] = this.mine(); this.popped = new Set();
    this.client.ctl({ t: 'host', name: (this.mode === 'horde' ? HZ : '') + SKINS[savedSkin(1)].name, max: this.max });
    this.show('starting', 'MAKING THE ROOM...');
  }
  join() {
    this.sfx.play('select'); this.rooms = []; this.sel = 0; this.show('joining');
    this.client.ctl({ t: 'list' });
    this.stopPoll(); this.poll = this.time.addEvent({ delay: 1200, loop: true, callback: () => this.client.ctl({ t: 'list' }) });
  }
  stopPoll() { if (this.poll) { this.poll.remove(); this.poll = null; } }
  leave() { this.sfx.play('select'); this.client.close(); this.scene.start('LobbyScene'); }
  tap(x, y) { const h = this.hits.find((o) => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h); if (h) h.fn(); }

  itemId() { const i = savedItem(1); return i ? i.id : null; }
  hatId() { const h = savedHat(1); return h ? h.id : null; }
  /** a join message from a guest: take his look, never the same colour as somebody already in the room */
  take(slot, d) {
    let skin = Number.isInteger(d.skin) && d.skin >= 0 && d.skin < SKINS.length ? d.skin : 0;
    const used = new Set(this.roster.filter(Boolean).map((r) => r.skin));
    for (let k = 0; used.has(skin) && k < SKINS.length; k++) skin = (skin + 1) % SKINS.length;
    this.roster[slot] = { skin, hat: typeof d.hat === 'string' ? d.hat : null, item: typeof d.item === 'string' ? d.item : null, character: CHARACTERS[d.character] ? d.character : 'stick', traits: cleanTraits(d.traits) };
  }
  /** host: tell everybody who is in the room */
  tellRoster() { this.client.send({ k: 'roster', max: this.max, mode: this.mode, players: this.roster }); }
  startMatch() {
    if (this.roster.filter(Boolean).length < this.max) return;
    const msg = { k: 'start', stage: this.mode === 'horde' ? 'ruins' : this.game.settings.stage, seed: 1 + Math.floor(Math.random() * 1e9), mode: this.mode, players: this.roster };
    this.client.send(msg);
    this.begin('host', msg.stage, { players: this.roster, mode: this.mode, seed: msg.seed }, 0);
  }
  onMsg(m) {
    if (m.t === 'hosted') {
      if (this.max > 2 && m.max === undefined) { this.client.ctl({ t: 'leave' }); this.show('menu', 'RELAY IS OLD: 2 PLAYERS ONLY'); return; }      // an old relay would make a room for two and wait for ever
      this.code = m.code; this.show('room');
    }
    else if (m.t === 'rooms') { this.rooms = m.rooms; if (this.state === 'joining') this.show('joining'); }
    else if (m.t === 'error') { this.stopPoll(); this.show('menu', m.why); }
    else if (m.t === 'guest') { this.clearConn(); this.client.startDirect(m.slot, true); if (this.local) this.show('room'); }      // (his look follows in his hello)
    else if (m.t === 'joined') {
      this.clearConn(); this.stopPoll(); this.mySlot = m.slot ?? 1; this.max = m.max ?? 2; this.code = m.code; this.mode = this.kind === 'horde' ? 'horde' : 'ffa'; this.roster = Array(this.max).fill(null); this.popped = new Set();
      this.client.startDirect(0, false); this.client.send({ k: 'hello', ...this.mine() }); this.show('starting', 'JOINING ' + m.code);
    }
    else if (m.t === 'peer-left') {
      if (this.mySlot === 0) { this.roster[m.slot] = null; this.tellRoster(); if (this.state === 'room') this.show('room'); }      // host: a seat is free again
      else this.show(this.home(), 'THE HOST LEFT');
    }
    else if (m.t === 'closed') this.show('error', 'CONNECTION LOST');
    else if (m.t === 'msg') {
      const d = m.d;
      if (d.k === 'hello' && this.mySlot === 0) { this.take(m.from, d); this.tellRoster(); this.show('room'); }
      else if (d.k === 'roster') {
        this.max = d.max; this.mode = d.mode; this.roster = d.players;
        this.show('room');
      } else if (d.k === 'start') this.begin('guest', d.stage, { players: d.players, mode: d.mode, seed: d.seed, round: d.round }, this.mySlot);
    }
  }
  /** every player: switch to the fixed arena and start the match */
  begin(role, stage, loadout, me) {
    this.stopPoll(); this.sfx.play('select');
    this.game.net = new NetSession(this.game, this.client, role, { stage, loadout, me });
    this.game.wideW = 0; this.game.fixedArena = STAGES[stage] && STAGES[stage].big ? 'wide' : true; this.scale.off('resize', this.onResize); this.game.refit();
    Loading.show(); setTimeout(() => this.scene.start('GameScene'), 80);
  }

  /** BACK (the button, Esc or Backspace) */
  goBack() {
    const st = this.state;
    if (st === 'menu' || st === 'error' || st === 'connecting') this.leave();
    else if (st === 'room' || st === 'starting') this.leaveRoom();
    else if (st === 'lmenu') this.exitLocal();
    else if (st === 'lwork') { this.workToken++; this.show('lmenu'); }
    else if (LOCAL_STATES.includes(st)) { this.client.localReset(); this.show('lmenu'); }
    else if (st === 'joining') { this.stopPoll(); this.sel = 1; this.show('menu'); }
    else if (st === 'setup') this.show('menu');
  }
  update() {
    const k = this.keys, J = (...l) => l.map((q) => Phaser.Input.Keyboard.JustDown(q)).some(Boolean), st = this.state;
    const L = J(k.left, k.a), R = J(k.right, k.d), U = J(k.up, k.w), D = J(k.down, k.s), ok = J(k.enter, k.space), H = J(k.h), jo = J(k.j), num = [k.n1, k.n2, k.n3, k.n4].map((q) => J(q));
    if (J(k.esc, k.back)) { this.goBack(); return; }
    if (st === 'menu') {
      if (H) this.setup(); else if (jo) this.join(); else if (ok) this.opts[this.sel]();
      else if (L || R) { this.sel = (this.sel + (R ? 1 : 2)) % 3; this.sfx.play('color'); this.show('menu'); }
    } else if (st === 'setup') {
      if (ok) this.host(); else if (L || R) this.setMax(this.max + (R ? 1 : -1)); else if ((U || D) && this.kind !== 'horde') this.stepMap(D ? 1 : -1);
      else for (const n of [2, 3, 4]) if (num[n - 1]) this.setMax(n);
    } else if (st === 'room') { if (ok && this.mySlot === 0) this.startMatch(); }
    else if (st === 'joining') {
      const list = this.listed(), i = num.indexOf(true);
      if (i >= 0 && list[i]) this.joinRoom(list[i]); else if (ok && list[this.sel]) this.joinRoom(list[this.sel]);
      else if ((U || D) && list.length) { this.sel = (this.sel + (D ? 1 : list.length - 1)) % list.length; this.show('joining'); }
    }
  }
}
for (const m of ['lbArt', 'lbBackdrop', 'lbText', 'lbChip', 'lbCard']) OnlineScene.prototype[m] = LM[m];      // (the lobby's own card drawing)
