import { Loading } from '../menu/Loading.js';
import { prefs, savePrefs } from '../menu/prefs.js';
import { FLOOR_H } from '../levels/arena.js';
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
import { CODE_TAG, loadQr, qrCanvas, startScan, ensureCamera } from '../net/localCode.js';

const WHITE = [244, 246, 250], GOLD = [255, 214, 70], GREY = [170, 176, 196], DARK = [24, 14, 52], RED = [255, 110, 90];
const INK = 0x14121a, PANEL = 0x120a30, T = 24;
const LOCAL_STATES = ['lmenu', 'lwork', 'lwait', 'lhost', 'lshow', 'lscan'];

/**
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
  preload() { for (const k of ['wall_tile', 'ground_tile']) this.load.image(k, `assets/world/${k}.png`); }

  create() {
    const game = this.game;
    this.sfx = game.sfx || (game.sfx = new Sfx());
    this.touch = game.touch || (game.touch = new TouchControls());
    this.touch.show(false); this.touch.onTap = (fx, fy) => this.tap(fx * this.W, fy * this.H);
    this.events.once('shutdown', () => { this.touch.onTap = null; this.touch.show(true); if (this.poll) this.poll.remove(); });
    this.onResize = () => { if (this.local && this.state !== 'lmenu') { this.scale.once('resize', this.onResize); return; } this.scene.restart(); }; this.scale.once('resize', this.onResize);      // (local pairing or room: never restart, that would drop the link) this.events.once('shutdown', () => this.scale.off('resize', this.onResize));
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = this.input.keyboard.addKeys({ h: K.H, j: K.J, esc: K.ESC, back: K.BACKSPACE, n1: K.ONE, n2: K.TWO, n3: K.THREE, n4: K.FOUR, enter: K.ENTER });
    const W = this.W = this.scale.width, H = this.H = this.scale.height, gy = H - FLOOR_H;
    const back = this.add.tileSprite(0, 0, W, gy, 'wall_tile').setOrigin(0, 0).setDepth(-20); back.tilePositionY = ((-gy % T) + T) % T;
    this.add.tileSprite(0, gy, W, FLOOR_H, 'ground_tile').setOrigin(0, 0).setDepth(-5);
    this.add.rectangle(0, gy - 2, W, 2, INK).setOrigin(0, 0).setDepth(-4);
    this.add.image(10, 7, pixelText(this, 'RUCKUS', GOLD, 3, 2)).setOrigin(0, 0).setDepth(62);
    this.add.image(88, 12, pixelText(this, 'ONLINE', GREY, 2, 0)).setOrigin(0, 0).setDepth(62);

    this.group = []; this.hits = []; this.rooms = []; this.state = 'connecting'; this.max = prefs.room.max; this.mode = prefs.room.mode; this.roster = []; this.mySlot = 0; this.popped = new Set();
    this.local = false; this.lmode = null;
    this.events.once('shutdown', () => { this.stopCamera(); this.dropQr(); this.clearConn(); });
    this.client = new NetClient(); this.client.handler = (m) => this.onMsg(m);
    if (navigator.onLine === false) { this.local = true; this.beforeLocal = { state: 'menu', info: '' }; this.show('lmenu', 'YOU ARE OFFLINE'); return; }      // no network at all: straight to local play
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
    this.state = state; this.lastInfo = info; this.clear(); this.dropQr();
    if (state !== 'lscan') this.stopCamera();
    if (state !== 'lwait' && state !== 'lshow') this.clearConn();
    const back = () => this.leave();
    if (state === 'connecting') { const p = this.panel(240, 60); this.text(p.cx, p.y + 22, 'CONNECTING...', WHITE, 2); }
    else if (state === 'error') {
      const p = this.panel(300, 104); this.text(p.cx, p.y + 10, info || 'NO CONNECTION', RED, 2);
      const lines = location.protocol === 'http:' ? ['IS node server/lan.js RUNNING?', 'OPEN THE ADDRESS IT PRINTS'] : ['THE ONLINE SERVER IS NOT', 'REACHABLE. TRY AGAIN LATER'];
      lines.forEach((l, i) => this.text(p.cx, p.y + 36 + i * 12, l, GREY, 1, 0));
      this.button(p.cx - 56, p.y + 72, 100, 20, 'BACK', back); this.button(p.cx + 56, p.y + 72, 100, 20, 'LOCAL PLAY', () => this.enterLocal(), true);
    } else if (state === 'menu') {
      const p = this.panel(240, 134); this.text(p.cx, p.y + 8, info || 'PLAY WITH FRIENDS', info ? RED : WHITE, 1, 0);
      this.button(p.cx, p.y + 24, 200, 26, 'HOST A GAME', () => this.setup(), true);
      this.button(p.cx, p.y + 58, 200, 26, 'JOIN A GAME', () => this.join());
      this.button(p.cx, p.y + 92, 200, 26, 'LOCAL PLAY', () => this.enterLocal());
      this.button(88, this.H - FLOOR_H + 14, 70, 18, 'BACK', back);
    } else if (state === 'setup') {
      const p = this.panel(280, 140); this.text(p.cx, p.y + 8, 'HOW MANY PLAYERS?', WHITE, 2);
      [2, 3, 4].forEach((n, i) => this.button(p.cx - 78 + i * 78, p.y + 28, 68, 26, `${n}`, () => { this.max = n; if (n < 4) this.mode = 'ffa'; this.sfx.play('select'); this.show('setup'); }, this.max === n));
      this.button(p.cx, p.y + 66, 220, 20, this.max < 4 ? 'FREE FOR ALL' : this.mode === 'teams' ? '2 VS 2 TEAMS' : 'FREE FOR ALL', () => { if (this.max === 4) { this.mode = this.mode === 'teams' ? 'ffa' : 'teams'; this.sfx.play('select'); this.show('setup'); } });
      this.text(p.cx, p.y + 90, this.max === 4 ? 'TAP TO SWITCH FFA / TEAMS' : 'TEAMS NEED 4 PLAYERS', GREY, 1, 0);
      this.button(p.cx - 52, p.y + 104, 96, 22, 'CREATE', () => this.host(), true);
      this.button(p.cx + 52, p.y + 104, 96, 22, 'BACK', () => this.show('menu'));
    } else if (state === 'room') this.drawRoom();
    else if (state === 'joining') {
      const rows = Math.min(4, this.rooms.length), p = this.panel(290, 60 + Math.max(1, rows) * 28);
      this.text(p.cx, p.y + 8, 'OPEN GAMES', WHITE, 2);
      if (!rows) this.text(p.cx, p.y + 34, 'NONE YET... ASK THEM TO HOST', GREY, 1, 0);
      this.rooms.slice(0, 4).forEach((r, i) => this.button(p.cx, p.y + 26 + i * 28, 250, 22, `${i + 1} ${r.name} ${r.count ?? 1}/${r.max ?? 2} ${r.code}${r.near ? ' NEAR' : ''}`, () => this.client.ctl({ t: 'join', code: r.code }), i === 0));
      this.button(p.cx, p.y + 34 + Math.max(1, rows) * 28 - 4 + 0, 100, 18, 'BACK', () => { this.stopPoll(); this.show('menu'); });
    } else if (state === 'starting') { const p = this.panel(240, 60); this.text(p.cx, p.y + 22, info || 'STARTING...', GOLD, 2); }
    else if (LOCAL_STATES.includes(state)) this.drawLocal(state, info);
  }

  /** the waiting room: a card for every seat. A new player pops in with his picture. The host starts the match once every seat is taken. */
  drawRoom() {
    const N = this.max, host = this.mySlot === 0, full = this.roster.filter(Boolean).length === N, CW = 62, GAP = 8;
    const w = Math.max(250, N * CW + (N - 1) * GAP + 36), p = this.panel(w, 168);
    this.text(p.cx, p.y + 7, `ROOM ${this.code || ''}`, GOLD, 2);
    this.text(p.cx, p.y + 25, `${this.roster.filter(Boolean).length}/${N} PLAYERS  ${this.mode === 'teams' ? '2 VS 2 TEAMS' : N > 2 ? 'FREE FOR ALL' : 'ONE VS ONE'}`, GREY, 1, 0);
    const x0 = p.cx - Math.round((N * CW + (N - 1) * GAP) / 2);
    for (let i = 0; i < N; i++) {
      const cx = x0 + i * (CW + GAP), y = p.y + 38, pl = this.roster[i], team = this.mode === 'teams' ? (i < 2 ? 0x5aa0ff : 0xff963c) : 0xcdb9ff;
      this.add_(this.add.rectangle(cx, y, CW, 84, 0x1c1248, 1).setOrigin(0, 0).setDepth(61)); this.add_(this.add.rectangle(cx, y, CW, 3, team, 1).setOrigin(0, 0).setDepth(62));
      if (pl) {
        const key = `room_p${i}_${pl.skin}_${pl.hat}_${pl.item}_${pl.character}`, img = this.add_(this.add.image(cx + CW / 2, y + 44, portrait(this, key, pl)).setDepth(63));
        if (!this.popped.has(key)) { this.popped.add(key); img.setScale(0.2).setAlpha(0.2); this.tweens.add({ targets: img, scale: 1, alpha: 1, duration: 260, ease: 'Back.easeOut' }); this.sfx.play('select'); }
        this.text(cx + CW / 2, y + 70, i === 0 ? 'P1 HOST' : `P${i + 1}`, i === this.mySlot ? GOLD : WHITE, 1, 0);
      } else {
        this.text(cx + CW / 2, y + 36, '?', GREY, 3, 0); this.text(cx + CW / 2, y + 70, 'WAITING', GREY, 1, 0);
      }
    }
    const by = p.y + 130;
    if (host) {
      this.button(p.cx - 52, by, 96, 24, full ? 'START' : `${this.roster.filter(Boolean).length}/${N}`, () => this.startMatch(), full);
      this.button(p.cx + 52, by, 96, 24, 'CANCEL', () => this.leaveRoom());
    } else {
      this.text(p.cx, by + 2, full ? 'WAITING FOR THE HOST TO START' : 'WAITING FOR PLAYERS...', GREY, 1, 0);
      this.button(p.cx, by + 14, 96, 18, 'LEAVE', () => this.leaveRoom());
    }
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
    this.sfx.play('select'); this.lmode = 'host'; this.mySlot = 0; this.max = 2; this.mode = 'ffa'; this.roster = [this.mine(), null]; this.popped = new Set(); this.code = 'LOCAL';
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
      const p = this.panel(280, 150); this.text(p.cx, p.y + 8, info || 'LOCAL PLAY', info ? RED : GOLD, 2);
      this.text(p.cx, p.y + 30, '2 PLAYERS. NO INTERNET NEEDED.', GREY, 1, 0); this.text(p.cx, p.y + 42, 'SAME WI-FI OR A PHONE HOTSPOT', GREY, 1, 0);
      this.button(p.cx - 56, p.y + 60, 100, 28, 'HOST', () => this.hostLocal(), true); this.button(p.cx + 56, p.y + 60, 100, 28, 'JOIN', () => this.joinLocal());
      this.button(p.cx, p.y + 108, 100, 20, 'BACK', () => this.exitLocal());
    } else if (state === 'lwork') { const p = this.panel(260, 60); this.text(p.cx, p.y + 22, info || 'WORKING...', WHITE, 2); }
    else if (state === 'lwait') {
      const p = this.panel(260, 92); this.text(p.cx, p.y + 18, 'CONNECTING...', GOLD, 2); this.text(p.cx, p.y + 40, 'KEEP BOTH PHONES NEAR', GREY, 1, 0);
      this.button(p.cx, p.y + 58, 100, 20, 'CANCEL', () => { this.client.localReset(); this.show('lmenu'); });
    } else if (state === 'lhost' || state === 'lshow') {
      const host = state === 'lhost', p = this.panel(372, 200), cv = qrCanvas(this.myCode, 170), key = 'lqr' + Date.now(), qx = p.x + 14, qy = p.y + 28, rx = qx + cv.width + 14, rc = Math.round(rx + (p.x + 372 - 12 - rx) / 2);
      this.text(p.cx, p.y + 8, host ? 'STEP 1: FRIEND SCANS THIS' : 'STEP 2: HOST SCANS THIS', GOLD, 2);
      this.qrKey = key; this.textures.addCanvas(key, cv);
      this.add_(this.add.rectangle(qx - 2, qy - 2, cv.width + 4, cv.height + 4, INK).setOrigin(0, 0).setDepth(61)); this.add_(this.add.image(qx, qy, key).setOrigin(0, 0).setDepth(63));
      (host ? ['YOUR FRIEND OPENS', 'LOCAL PLAY AND TAPS', 'JOIN TO SCAN THIS.', 'KEEP THE SCREEN BRIGHT.'] : ['THE HOST SCANS THIS', 'WITH THE CAMERA.', 'THEN THE GAME OPENS.', 'KEEP BOTH PHONES NEAR.']).forEach((l, i) => this.text(rc, p.y + 30 + i * 11, l, GREY, 1, 0));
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
  setup() { this.sfx.play('select'); this.max = this.max || 2; this.show('setup'); }
  /** what I look like to the others */
  mine() { return { skin: savedSkin(1), hat: this.hatId(), item: this.itemId(), character: savedCharacter(1), traits: savedTraits(1) }; }
  host() { prefs.room = { max: this.max, mode: this.mode }; savePrefs();
    this.sfx.play('select');
    this.mySlot = 0; this.roster = Array(this.max).fill(null); this.roster[0] = this.mine(); this.popped = new Set();
    this.client.ctl({ t: 'host', name: SKINS[savedSkin(1)].name, max: this.max });
    this.show('starting', 'MAKING THE ROOM...');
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
    const msg = { k: 'start', stage: this.game.settings.stage, mode: this.mode, players: this.roster };
    this.client.send(msg);
    this.begin('host', msg.stage, { players: this.roster, mode: this.mode }, 0);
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
      this.clearConn(); this.stopPoll(); this.mySlot = m.slot ?? 1; this.max = m.max ?? 2; this.code = m.code; this.mode = 'ffa'; this.roster = Array(this.max).fill(null); this.popped = new Set();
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
      } else if (d.k === 'start') this.begin('guest', d.stage, { players: d.players, mode: d.mode }, this.mySlot);
    }
  }
  /** every player: switch to the fixed arena and start the match */
  begin(role, stage, loadout, me) {
    this.stopPoll(); this.sfx.play('select');
    this.game.net = new NetSession(this.game, this.client, role, { stage, loadout, me });
    this.game.fixedArena = true; this.scale.off('resize', this.onResize); this.game.refit();
    Loading.show(); setTimeout(() => this.scene.start('GameScene'), 80);
  }

  update() {
    const k = this.keys, J = Phaser.Input.Keyboard.JustDown;
    if (J(k.esc) || J(k.back)) {
      if (this.state === 'menu' || this.state === 'error' || this.state === 'connecting') this.leave();
      else if (this.state === 'room' || this.state === 'starting') this.leaveRoom();
      else if (this.state === 'lmenu') this.exitLocal();
      else if (this.state === 'lwork') { this.workToken++; this.show('lmenu'); }
      else if (LOCAL_STATES.includes(this.state)) { this.client.localReset(); this.show('lmenu'); }
      else if (this.state === 'setup') this.show('menu');
      else if (this.state === 'joining') { this.stopPoll(); this.show('menu'); }
    }
    if (this.state === 'menu') { if (J(k.h) || J(k.enter)) this.setup(); else if (J(k.j)) this.join(); }
    else if (this.state === 'setup') { if (J(k.enter)) this.host(); [k.n2, k.n3, k.n4].forEach((key, i) => { if (J(key)) { this.max = i + 2; if (this.max < 4) this.mode = 'ffa'; this.show('setup'); } }); }
    else if (this.state === 'room' && this.mySlot === 0 && J(k.enter)) this.startMatch();
    if (this.state === 'joining') [k.n1, k.n2, k.n3, k.n4].forEach((key, i) => { if (J(key) && this.rooms[i]) this.client.ctl({ t: 'join', code: this.rooms[i].code }); });
  }
}
