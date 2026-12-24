// The lobby's GAME MODE flow, as DATA plus the screens that show it (LobbyScene gets these methods added at the bottom of its file):
//   lobby: a GAME MODE bar + READY  ->  tap the bar: the GAME MODES screen (tall cards)  ->  pick one, back to the lobby
//          READY: the PLAY screen for that mode (VERSUS: vs bot / 2 player / online, difficulty, map. HORDE: solo / co-op, best wave)  ->  START.
// A new game mode = a new entry in GAME_MODES (+ its icon files, see ICON_FILES). Modes with no `play` list start straight from READY (TRAINING).
// The ICONS are plain PNG files in assets/ui/lobby/ : draw over them (same file name, same size) and the lobby shows your art. See ICON_FILES.
import { pixelText } from '../ui/PixelText.js';
import { wrapText } from '../items/itemInfo.js';
import { MAPS, saveSettings, isNet, isTwo } from './settings.js';
import { GAMES, GAME_IDS } from '../wild/rules.js';

const WHITE = [244, 246, 250], GOLD = [0, 180, 255], LAV = [255, 255, 255], GREY = [170, 176, 196], DARK = [8, 6, 10], DIM = [170, 176, 196], DIM2 = [106, 104, 118];
const PANEL = 0x08060a, INK = 0x08060a, M = 10;

export const DIFFS = ['easy', 'normal', 'hard', 'insane'];

/** every picture the lobby menus use. key -> file in assets/ui/lobby/. Sizes: mode_*.png 64x64 (the big card picture), mode_*_s.png 24x24 (the same, small, for the lobby bar), play_*.png and net_*.png (the multiplayer screens) 64x64. Transparent background. */
export const ICON_FILES = {
  lb_mode_versus: 'mode_versus.png', lb_mode_versus_s: 'mode_versus_s.png',
  lb_mode_horde: 'mode_horde.png', lb_mode_horde_s: 'mode_horde_s.png',
  lb_mode_skyforge: 'mode_skyforge.png', lb_mode_skyforge_s: 'mode_skyforge_s.png',
  lb_mode_party: 'mode_party.png', lb_mode_party_s: 'mode_party_s.png', lb_mode_boss: 'mode_boss.png', lb_mode_boss_s: 'mode_boss_s.png', lb_mode_wild: 'mode_wild.png',
  lb_mode_training: 'mode_training.png', lb_mode_training_s: 'mode_training_s.png',
  lb_mode_locked: 'mode_locked.png', lb_mode_locked_s: 'mode_locked_s.png',
  lb_play_bot: 'play_bot.png', lb_play_two: 'play_two.png', lb_play_online: 'play_online.png', lb_play_solo: 'play_solo.png', lb_play_coop: 'play_coop.png',
  lb_net_host: 'net_host.png', lb_net_join: 'net_join.png', lb_net_local: 'net_local.png', lb_net_2p: 'net_2p.png', lb_net_3p: 'net_3p.png', lb_net_4p: 'net_4p.png',
};
export function preloadLobbyIcons(scene) { for (const [k, f] of Object.entries(ICON_FILES)) if (!scene.textures.exists(k)) scene.load.image(k, `assets/ui/lobby/${f}`); }

/** The game modes. col / dk = the card's colour (light, dark). `short` = the line in the lobby bar. `play` = the options on the PLAY screen (bot = the setting it picks; `diff` = it has a difficulty;
 *  `locked` = shown but not playable yet). `best` = shows the best wave. `maps` = the map can be changed (the Horde has its own map). */
export const GAME_MODES = [
  { id: 'versus', name: 'VERSUS', short: 'BOTS OR FRIENDS', sub: 'FIGHT BOTS OR FRIENDS', tag: '1-4 PLAYERS', col: 0xd0508c, dk: 0x8a2c5e, icon: 'lb_mode_versus', maps: true, diffs: true, def: 'normal',
    play: [
      { id: 'bot', name: 'VS BOT', sub: 'FIGHT A COMPUTER FIGHTER', icon: 'lb_play_bot', col: 0xd0508c, dk: 0x8a2c5e },
      { id: 'two', name: '2 PLAYER', sub: 'SAME SCREEN TWO FIGHTERS', icon: 'lb_play_two', col: 0x00b4ff, dk: 0x222028, bot: 'p2' },
      { id: 'online', name: 'ONLINE', sub: 'HOST OR JOIN 2-4 PLAYERS', icon: 'lb_play_online', col: 0x2a9a9a, dk: 0x1a6060, bot: 'online' }] },
  { id: 'horde', name: 'HORDE', short: 'SURVIVE THE WAVES', sub: 'SURVIVE THE WAVES', tag: '1-4 PLAYERS', col: 0x00b4ff, dk: 0x222028, icon: 'lb_mode_horde', best: true, def: 'horde',
    play: [
      { id: 'solo', name: 'SOLO', sub: 'HOLD OUT ALONE', icon: 'lb_play_solo', col: 0x00b4ff, dk: 0x222028, bot: 'horde' },
      { id: 'coop', name: 'CO-OP', sub: 'TWO FIGHTERS ONE SCREEN', icon: 'lb_play_coop', col: 0xd0508c, dk: 0x8a2c5e, bot: 'horde2' },
      { id: 'online', name: 'ONLINE', sub: 'HOST OR JOIN 2-4 PLAYERS', icon: 'lb_play_online', col: 0x2a9a9a, dk: 0x1a6060, bot: 'hordenet' }] },
  { id: 'skyforge', name: 'SKYFORGE', short: 'BUILD THEN FIGHT', sub: 'BUILD TRAPS THEN FIGHT', tag: '1-4 FIGHTERS', col: 0x00b4ff, dk: 0x7a4420, icon: 'lb_mode_skyforge', sky: true, def: 'sky',
    play: [
      { id: 'solo', name: 'VS BOTS', sub: 'BUILD AGAINST THE COMPUTER', icon: 'lb_play_bot', col: 0x00b4ff, dk: 0x7a4420, bot: 'sky' },
      { id: 'two', name: '2 PLAYER', sub: 'SAME SCREEN SECRET BIDS', icon: 'lb_play_two', col: 0x00b4ff, dk: 0x222028, bot: 'sky2' },
      { id: 'test', name: 'TEST ROOM', sub: 'EVERY PART FREE TRY IT OUT', icon: 'lb_play_solo', col: 0x2a9a9a, dk: 0x1a6060, bot: 'skytest' },
      { id: 'online', name: 'ONLINE', sub: 'COMING LATER', icon: 'lb_play_online', locked: true }] },
  { id: 'party', name: 'PARTY', short: 'SILLY GAMES', sub: 'BALLS LAVA AND BAD IDEAS', tag: '1-2 PLAYERS', col: 0xff9a2e, dk: 0x9a4418, icon: 'lb_mode_party', party: true, def: 'party',
    play: [
      { id: 'bot', name: 'VS BOT', sub: 'PICK A GAME BELOW', icon: 'lb_play_bot', col: 0xff9a2e, dk: 0x9a4418, bot: 'party' },
      { id: 'two', name: '2 PLAYER', sub: 'SAME SCREEN TWO FIGHTERS', icon: 'lb_play_two', col: 0x00b4ff, dk: 0x222028, bot: 'party2' },
      { id: 'daily', name: 'DAILY WORLD', sub: 'THE SAME FOR EVERYONE TODAY', icon: 'lb_mode_wild', col: 0x8a5cff, dk: 0x3a2470, bot: 'daily' }] },
  { id: 'boss', name: 'BOSS', short: 'THE DOODLER', sub: 'FIGHT WHOEVER DREW YOU', tag: '1-2 PLAYERS', col: 0x4a78d8, dk: 0x1a2450, icon: 'lb_mode_boss', def: 'boss',
    play: [
      { id: 'solo', name: 'SOLO', sub: 'YOU AGAINST THE HANDS', icon: 'lb_play_solo', col: 0x4a78d8, dk: 0x1a2450, bot: 'boss' },
      { id: 'coop', name: 'CO-OP', sub: 'TWO FIGHTERS ONE SCREEN', icon: 'lb_play_coop', col: 0xd0508c, dk: 0x8a2c5e, bot: 'boss2' }] },
  { id: 'training', name: 'TRAINING', short: 'DUMMY PRACTICE', sub: 'PRACTISE ON A DUMMY', tag: 'SOLO', col: 0x2a9a9a, dk: 0x1a6060, icon: 'lb_mode_training', def: 'dummy', bot: 'dummy' },
];
/** which mode a saved `bot` setting belongs to */
export const modeOfBot = (bot) => (/^party|^daily/.test(bot) ? 'party' : /^boss/.test(bot) ? 'boss' : /^sky/.test(bot) ? 'skyforge' : bot === 'horde' || bot === 'horde2' || bot === 'hordenet' ? 'horde' : bot === 'dummy' ? 'training' : 'versus');
export const modeById = (id) => GAME_MODES.find((m) => m.id === id) || GAME_MODES[0];
/** the PLAY screen option that a `bot` setting means */
const optionOf = (md, bot) => { if (!md.play) return 0; const i = md.play.findIndex((o) => (o.bot ? o.bot === bot : DIFFS.includes(bot))); return Math.max(0, i); };
const hexArr = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const bestWave = (bot) => { try { return (JSON.parse(localStorage.getItem(`ruckus_horde_${bot === 'horde2' ? 'coop' : bot === 'hordenet' ? 'online' : 'solo'}`)) || {}).wave || 0; } catch (e) { return 0; } };

export const lobbyMenuMethods = {
  // ---------------------------------------------------------------------------------------------------- small drawing helpers
  /** a card's coloured picture area: flat colour bands, a darker floor, soft diagonal stripes (drawn once per size and colour) */
  lbArt(col, dk, w, h) {
    const key = `lbart_${col}_${dk}_${w}_${h}`; if (this.textures.exists(key)) return key;
    const tex = this.textures.createCanvas(key, w, h), c = tex.getContext(), b = hexArr(col), d = hexArr(dk), bands = 5;
    c.fillStyle = `rgb(${d})`; c.fillRect(0, 0, w, h);
    for (let i = 0; i < bands; i++) { const f = (1 - i / bands) * 0.9; c.fillStyle = `rgb(${[0, 1, 2].map((j) => Math.round(d[j] + (b[j] - d[j]) * f))})`; c.fillRect(0, Math.floor(i * h / bands), w, Math.ceil(h / bands) + 1); }
    c.fillStyle = `rgb(${b.map((v) => Math.min(255, Math.round(v * 1.18)))})`;
    for (let i = -h; i < w; i += 18) for (let k = 0; k < h; k++) { if (Math.floor(k / 9) % 2 === 0) c.fillRect(i + k, k, 2, 1); }
    c.fillStyle = `rgba(0,0,0,0.3)`; c.fillRect(0, h - 3, w, 3); tex.refresh(); return key;
  },
  /** the dark backdrop of a menu screen with faint diagonal stripes */
  lbBackdrop() {
    const W = this.W, H = this.H;
    this.ovRect(0, 0, W, H, 0x08060a, 1, 80);
    if (!this.textures.exists('lb_stripes')) { const t = this.textures.createCanvas('lb_stripes', 14, 14), c = t.getContext(); c.fillStyle = '#0f0824'; for (let y = 0; y < 14; y++) c.fillRect((y % 14), y, 3, 1), c.fillRect((y % 14) - 14, y, 3, 1); t.refresh(); }
    this.ovAdd(this.add.tileSprite(0, 0, W, H, 'lb_stripes').setOrigin(0, 0), 81);
  },
  lbText(x, y, str, col, sc = 1, sh = 0, ox = 0, oy = 0, dyn = true) { return this.ovText(x, y, str, col, sc, sh, ox, oy, dyn); },
  lbChip(x, y, w, h, label, on, locked = false, dyn = true) {
    if (on) { this.ovRect(x, y + 2, w, h, 0x00b4ff, 1, 83, dyn); this.ovRect(x, y, w, h, 0x00b4ff, 1, 84, dyn); this.lbText(x + w / 2, y + h / 2, label, DARK, 1, 0, 0.5, 0.5); }
    else { this.ovRect(x, y + 2, w, h, 0x08060a, 1, 83, dyn); this.ovRect(x, y, w, h, locked ? 0x08060a : 0x222028, 1, 84, dyn); this.lbText(x + w / 2, y + h / 2 + 1, label, locked ? DIM2 : WHITE, 1, locked ? 0 : 1, 0.5, 0.5); }
  },
  /** one tall card: a coloured picture with the icon, a name plate under it. `on` = the gold selection frame */
  lbCard(x, y, w, h, c) {
    const art = h - 46, dyn = true;
    if (c.on) { this.ovRect(x - 3, y - 3, w + 6, h + 6, 0x00b4ff, 1, 82, dyn); this.ovRect(x - 1, y - 1, w + 2, h + 2, INK, 1, 83, dyn); }
    else this.ovRect(x - 1, y - 1, w + 2, h + 2, 0x222028, 1, 82, dyn);
    if (c.locked) { this.ovRect(x, y, w, art, 0x222028, 1, 84, dyn); for (let yy = 0; yy < art; yy += 6) this.ovRect(x, y + yy, w, 1, 0x222028, 1, 85, dyn); }
    else this.ovAdd(this.add.image(x, y, this.lbArt(c.col, c.dk, w, art)).setOrigin(0, 0), 84, dyn);
    let im = null; if (c.icon && this.textures.exists(c.icon)) { im = this.ovAdd(this.add.image(x + Math.round(w / 2), y + Math.round(art / 2), c.icon), 85, dyn); if (c.dim) im.setTint(0x00b4ff); }
    this.ovRect(x, y + art, w, h - art, c.on ? 0x222028 : c.locked ? 0x08060a : 0x222028, 1, 84, dyn); this.ovRect(x, y + art, w, 2, c.on ? 0x00b4ff : 0x222028, 1, 85, dyn);
    this.lbText(x + w / 2, y + art + 7, c.name, c.locked ? DIM : WHITE, 2, c.locked ? 0 : 1, 0.5, 0);
    wrapText(c.sub, Math.floor((w - 8) / 4)).slice(0, 2).forEach((l, i) => this.lbText(x + w / 2, y + art + 21 + i * 8, l, c.locked ? DIM2 : LAV, 1, 0, 0.5, 0));
    if (c.tag && !c.locked) { this.ovRect(x + 3, y + 3, c.tag.length * 4 + 5, 9, PANEL, 1, 85, dyn); this.lbText(x + 5, y + 5, c.tag, GOLD, 1, 0, 0, 0); }
    return im;
  },
  /** a menu screen's top row: the title on the left, BACK on the right (the same as the items and traits screens) */
  lbTop(title) {
    this.ovText(M, 7, title, GOLD, 3, 2); this.ovButton(this.W - M - 60, 6, 60, 18, 'BACK', () => this.lbBack());
  },
  lbBack() {
    const two = isTwo(this.st.bot), was = this.two; this.closeItems();
    if (two !== was) this.scene.restart(); else this.refresh();      // one fighter or two: lay the lobby out again
  },

  // ---------------------------------------------------------------------------------------------------- the lobby part: the GAME MODE bar and READY
  buildModePanel() {
    const x = M, w = 140, h = 90, y = this.H - M - h;
    this.panel(x, y, w, h); this.label(x + 9, y + 5, 'GAME MODE', GOLD);
    const bx = x + 8, by = y + 21, bw = w - 14, bh = 30;
    this.add.rectangle(bx, by + 2, bw, bh, 0x08060a).setOrigin(0, 0).setDepth(61); this.add.rectangle(bx, by, bw, bh, 0x222028).setOrigin(0, 0).setDepth(62); this.add.rectangle(bx, by, bw, 1, 0x222028).setOrigin(0, 0).setDepth(63);
    this.modeArt = this.add.image(bx + 2, by + 2, '__DEFAULT').setOrigin(0, 0).setDepth(63);
    this.modeIcon = this.add.image(bx + 2 + 13, by + 2 + 13, '__DEFAULT').setDepth(64);
    this.add.rectangle(bx + 2, by + 2, 26, 26).setOrigin(0, 0).setStrokeStyle(1, INK).setDepth(65);
    this.modeName = this.label(bx + 32, by + 5, 'HORDE', WHITE, 2, 1); this.modeSub = this.label(bx + 32, by + 19, 'X', LAV, 1, 0);
    this.add.image(bx + bw - 7, by + 15, pixelText(this, '>', GOLD, 2, 1)).setDepth(63);
    this.hit(bx - 2, by - 2, bw + 4, bh + 6, () => this.openModes());
    const rx = x + 6, ry = y + 58, rw = w - 12, rh = 24;
    this.add.rectangle(rx, ry + 3, rw, rh, 0x00b4ff).setOrigin(0, 0).setDepth(61);
    this.ready = this.add.rectangle(rx, ry, rw, rh, 0x00b4ff).setOrigin(0, 0).setDepth(62);
    this.readyLbl = this.label(rx + rw / 2, ry + rh / 2, 'READY', DARK, 4, 0, 0.5, 0.5).setDepth(63);
    this.hit(rx - 2, ry - 2, rw + 4, rh + 6, () => this.readyTap());
  },
  /** keeps the lobby bar in step with the settings */
  refreshMode() {
    const md = modeById(modeOfBot(this.st.bot)), art = this.lbArt(md.col, md.dk, 26, 26);
    this.modeArt.setTexture(art);
    const sk = md.icon + '_s'; this.modeIcon.setTexture(this.textures.exists(sk) ? sk : md.icon).setVisible(this.textures.exists(sk) || this.textures.exists(md.icon));
    if (!this.textures.exists(sk)) this.modeIcon.setScale(0.375); else this.modeIcon.setScale(1);
    this.modeName.setTexture(pixelText(this, md.name, WHITE, 2, 1)); this.modeSub.setTexture(pixelText(this, md.short, LAV, 1, 0));
  },
  /** READY: the modes with options open the PLAY screen first; the others start */
  readyTap() { if (this.going || this.ov) return; const md = modeById(modeOfBot(this.st.bot)); if (md.play) this.openPlay(); else this.go(); },
  /** switch the game mode (keeps what you last had in each: the bot level, solo or co-op) */
  setMode(id) {
    const md = modeById(id); if (md.locked) return;
    const cur = modeOfBot(this.st.bot), was = this.two;
    if (cur === 'versus') this.st.lastVs = this.st.bot; else if (cur === 'horde') this.st.lastHz = this.st.bot; else if (cur === 'skyforge') this.st.lastSky = this.st.bot; else if (cur === 'party') this.st.lastParty = this.st.bot; else if (cur === 'boss') this.st.lastBoss = this.st.bot;
    this.st.bot = md.id === 'versus' ? (this.st.lastVs || md.def) : md.id === 'horde' ? (this.st.lastHz || md.def) : md.sky ? (this.st.lastSky || md.def) : md.party ? (this.st.lastParty || md.def) : md.id === 'boss' ? (this.st.lastBoss || md.def) : md.def;
    saveSettings(this.st); this.sfx.play('color');
    if (isTwo(this.st.bot) !== was) this.scene.restart(); else this.refresh();
  },
  stepMode(d) { const list = GAME_MODES.filter((m) => !m.locked), i = list.findIndex((m) => m.id === modeOfBot(this.st.bot)); this.setMode(list[(i + d + list.length) % list.length].id); },

  // ---------------------------------------------------------------------------------------------------- GAME MODES screen
  openModes() {
    if (this.ov || this.going) return;
    this.ov = { kind: 'modes', objs: [], dyn: [], hits: [], sel: GAME_MODES.findIndex((m) => m.id === modeOfBot(this.st.bot)) };
    const W = this.W, H = this.H, o = this.ov, n = GAME_MODES.length, gap = W < 560 ? 5 : 8, cw = Math.max(66, Math.min(104, Math.floor((W - 2 * M - (n - 1) * gap) / n))), ch = Math.min(200, H - 36 - 26);
    this.lbBackdrop(); this.lbTop('GAME MODES');
    o.cw = cw; o.ch = ch; o.x0 = Math.round((W - (n * cw + (n - 1) * gap)) / 2); o.gap = gap; o.y = 36;
    GAME_MODES.forEach((m, i) => o.hits.push({ x: o.x0 + i * (cw + gap), y: o.y, w: cw, h: ch, fn: () => { if (m.locked) { o.sel = i; this.lbModes(); this.sfx.play('hit'); } else this.modePick(i); } }));
    this.ovText(W - M, H - 14, 'TAP A CARD TO PICK IT', GREY, 1, 1, 1, 0);
    o.hits.push({ x: 0, y: 0, w: W, h: H, fn: () => {} });
    this.lbModes(); this.sfx.play('color');
  },
  lbModes() {
    const o = this.ov; for (const d of o.dyn) d.destroy(); o.dyn = [];
    GAME_MODES.forEach((m, i) => this.lbCard(o.x0 + i * (o.cw + o.gap), o.y, o.cw, o.ch, { name: m.name, sub: m.sub, tag: m.tag, col: m.col, dk: m.dk, icon: m.icon, locked: m.locked, on: i === o.sel }));
  },
  modePick(i) { const m = GAME_MODES[i]; if (m.locked) return; this.closeItems(); this.setMode(m.id); },
  modesKeys(J, k) {
    const L = J(k.left) | J(k.a), R = J(k.right) | J(k.d), C = J(k.enter) | J(k.j) | J(k.x) | J(k.space), E = J(k.esc) | J(k.trait) | J(k.item);
    J(k.up); J(k.w); J(k.down); J(k.s); J(k.tab); J(k.bot); J(k.hat); J(k.char);
    if (E) { this.lbBack(); return; }
    const o = this.ov, n = GAME_MODES.length;
    if (L || R) { o.sel = (o.sel + (R ? 1 : -1) + n) % n; this.lbModes(); this.sfx.play('color'); }
    if (C) { if (GAME_MODES[o.sel].locked) this.sfx.play('hit'); else this.modePick(o.sel); }
  },

  // ---------------------------------------------------------------------------------------------------- PLAY screen (after READY): how to play the chosen mode
  openPlay() {
    if (this.ov || this.going) return;
    const md = modeById(modeOfBot(this.st.bot));
    this.ov = { kind: 'play', objs: [], dyn: [], hits: [], md, sel: optionOf(md, this.st.bot) };
    const W = this.W, H = this.H, o = this.ov, n = md.play.length, gap = 10, cw = Math.min(116, Math.floor((W - 2 * M - (n - 1) * gap) / n)), ch = md.diffs ? 148 : 150;
    this.lbBackdrop(); this.lbTop(md.name);
    o.cw = cw; o.ch = Math.min(ch, H - 36 - 92); o.x0 = Math.round((W - (n * cw + (n - 1) * gap)) / 2); o.gap = gap; o.y = 36; o.by = o.y + o.ch + 12;
    md.play.forEach((p, i) => o.hits.push({ x: o.x0 + i * (cw + gap), y: o.y, w: cw, h: o.ch, fn: () => { this.playPick(i); if (isNet(this.st.bot)) this.playStart(); } }));      // (ONLINE goes straight on to the HOST / JOIN screen)
    const bx = o.x0 + n * cw + (n - 1) * gap - 158, by = Math.min(H - M - 30, o.by + 20);
    if (md.diffs) DIFFS.forEach((d, i) => o.hits.push({ x: o.x0 + 56 + i * 62, y: o.by - 2, w: 58, h: 18, fn: () => { if (!isNet(this.st.bot)) this.playDiff(d); } }));
    if (md.sky) { DIFFS.forEach((d, i) => o.hits.push({ x: o.x0 + 56 + i * 62, y: o.by - 2, w: 58, h: 18, fn: () => this.skySet('skyDiff', d) })); [2, 3, 4].forEach((n, i) => o.hits.push({ x: o.x0 + 54 + i * 32, y: o.by + 19, w: 32, h: 24, fn: () => this.skySet('skyN', n) })); }
    if (md.party) { DIFFS.forEach((d, i) => o.hits.push({ x: o.x0 + 56 + i * 62, y: o.by - 2, w: 58, h: 18, fn: () => this.skySet('partyDiff', d) })); o.hits.push({ x: o.x0 + 25, y: o.by + 21, w: 22, h: 22, fn: () => this.stepParty(-1) }, { x: o.x0 + 155, y: o.by + 21, w: 22, h: 22, fn: () => this.stepParty(1) }); }
    if (md.maps) { o.hits.push({ x: o.x0 + 25, y: o.by + 21, w: 22, h: 22, fn: () => { if (isNet(this.st.bot)) return; this.setMap(-1); this.lbPlay(); } }); o.hits.push({ x: o.x0 + 123, y: o.by + 21, w: 22, h: 22, fn: () => { if (isNet(this.st.bot)) return; this.setMap(1); this.lbPlay(); } }); }
    this.ovButtonBig(bx, by, 158, 26, '', () => this.playStart()); o.go = { x: bx + 79, y: by + 14 };
    o.hits.push({ x: 0, y: 0, w: W, h: H, fn: () => {} });
    this.lbPlay(); this.sfx.play('color');
  },
  ovButtonBig(x, y, w, h, str, fn) {
    this.ovRect(x, y + 3, w, h, 0x00b4ff, 1, 83); this.ovRect(x, y, w, h, 0x00b4ff, 1, 84); if (str) this.ovText(x + w / 2, y + h / 2 + 1, str, DARK, 4, 0, 0.5, 0.5);
    this.ov.hits.push({ x: x - 2, y: y - 2, w: w + 4, h: h + 8, fn });
  },
  lbPlay() {
    const o = this.ov, md = o.md, bot = this.st.bot; for (const d of o.dyn) d.destroy(); o.dyn = [];
    md.play.forEach((p, i) => this.lbCard(o.x0 + i * (o.cw + o.gap), o.y, o.cw, o.ch, { name: p.name, sub: p.sub, col: p.col, dk: p.dk, icon: p.icon, locked: p.locked, dim: p.locked, on: i === o.sel }));
    const x0 = o.x0, by = o.by, vsBot = md.diffs && o.sel === 0, net = isNet(bot);
    this.lbText(o.go.x, o.go.y, net ? 'NEXT' : 'START', DARK, 4, 0, 0.5, 0.5);
    if (net) { this.lbText(x0, by + 24, 'SAME WI-FI OR DIFFERENT WI-FI', LAV, 1, 0); this.lbText(x0, by + 34, 'NEXT: HOST A ROOM OR JOIN ONE', GREY, 1, 0); }
    if (md.diffs && !net) {
      this.lbText(x0, by + 4, 'DIFFICULTY', GOLD, 1, 0);
      DIFFS.forEach((d, i) => this.lbChip(x0 + 56 + i * 62, by, 58, 14, d.toUpperCase(), vsBot && bot === d, !vsBot));
    }
    if (md.party) {
      const daily = bot === 'daily', two = isTwo(bot), g = GAMES[this.st.party] || GAMES.wild, D = this.st.partyDiff || 'normal'; this.lbText(x0, by + 4, 'BOT LEVEL', two ? GREY : GOLD, 1, 0); DIFFS.forEach((d, i) => this.lbChip(x0 + 56 + i * 62, by, 58, 14, d.toUpperCase(), !two && d === D, two));
      if (daily) this.lbText(x0, by + 28, 'ONE WORLD A DAY. TWO STRANGE RULES', LAV, 1, 0); else {
        this.lbText(x0, by + 28, 'GAME', GOLD, 1, 0); for (const [ax, ch] of [[x0 + 28, '<'], [x0 + 158, '>']]) { this.ovRect(ax, by + 24, 16, 16, 0x222028, 1, 83, true); this.ovRect(ax, by + 22, 16, 16, 0xffffff, 1, 84, true); this.lbText(ax + 8, by + 31, ch, DARK, 2, 0, 0.5, 0.5); }
        this.ovRect(x0 + 48, by + 22, 106, 16, 0x222028, 1, 84, true); this.lbText(x0 + 101, by + 31, g.name, WHITE, 1, 1, 0.5, 0.5); this.lbText(x0, by + 46, g.text, LAV, 1, 0); }
    } else if (md.id === 'boss') { this.lbText(x0, by + 6, 'HIT THE HANDS. THREE PHASES. THREE LIVES', LAV, 1, 0); }
    else if (md.sky && bot === 'skytest') {
      this.lbText(x0, by + 4, 'BOT LEVEL', GOLD, 1, 0); DIFFS.forEach((d, i) => this.lbChip(x0 + 56 + i * 62, by, 58, 14, d.toUpperCase(), (this.st.skyDiff || 'normal') === d));
      this.lbText(x0, by + 28, 'NO DRAFT AND NO POINTS', LAV, 1, 0);
    } else if (md.sky) {
      const N = this.st.skyN || 2, D = this.st.skyDiff || 'normal', bots = N > (isTwo(bot) ? 2 : 1); this.lbText(x0, by + 4, 'BOT LEVEL', bots ? GOLD : GREY, 1, 0); DIFFS.forEach((d, i) => this.lbChip(x0 + 56 + i * 62, by, 58, 14, d.toUpperCase(), bots && d === D, !bots));
      this.lbText(x0, by + 28, 'FIGHTERS', GOLD, 1, 0); [2, 3, 4].forEach((n, i) => this.lbChip(x0 + 56 + i * 32, by + 23, 28, 16, String(n), n === N));
    } else if (net) { /* the host picks the map on the next screen */ } else if (md.party || md.id === 'boss') { /* shown above */ } else if (md.maps) {
      const m = MAPS.find((q) => q.id === this.st.stage) || MAPS[0];
      this.lbText(x0, by + 28, 'MAP', GOLD, 1, 0);
      for (const [ax, ch] of [[x0 + 28, '<'], [x0 + 126, '>']]) { this.ovRect(ax, by + 24, 16, 16, 0x222028, 1, 83, true); this.ovRect(ax, by + 22, 16, 16, 0xffffff, 1, 84, true); this.lbText(ax + 8, by + 31, ch, DARK, 2, 0, 0.5, 0.5); }
      this.ovRect(x0 + 48, by + 22, 74, 16, 0x222028, 1, 84, true); this.lbText(x0 + 85, by + 31, m.name, WHITE, 1, 1, 0.5, 0.5);
    } else {
      this.lbText(x0, by + 28, 'MAP', GOLD, 1, 0); this.ovRect(x0 + 28, by + 22, 94, 16, 0x08060a, 1, 84, true); this.lbText(x0 + 75, by + 31, 'RUINS ONLY', LAV, 1, 0, 0.5, 0.5);
    }
    if (md.best) {
      const b = bestWave(bot);
      if (b > 0) { const cr = this.ovAdd(this.add.image(x0, by + 3, 'hz_best_wave_crown').setOrigin(0, 0.5).setScale(0.5), 85, true); cr.y = by + 6; this.lbText(x0 + Math.ceil(cr.width / 2) + 5, by + 4, `BEST WAVE ${b}`, GOLD, 1, 0); }
      else this.lbText(x0, by + 4, 'NO BEST WAVE YET', LAV, 1, 0);
    }
  },
  /** choose an option card (VS BOT / 2 PLAYER / ONLINE, SOLO / CO-OP): it sets the bot setting */
  playPick(i) {
    const o = this.ov, p = o.md.play[i]; if (p.locked) { this.sfx.play('hit'); return; }
    o.sel = i; this.st.bot = p.bot || (DIFFS.includes(this.st.lastVs) ? this.st.lastVs : 'normal');
    if (o.md.id === 'versus') this.st.lastVs = this.st.bot; else if (o.md.id === 'horde') this.st.lastHz = this.st.bot; else if (o.md.sky) this.st.lastSky = this.st.bot; else if (o.md.party) this.st.lastParty = this.st.bot; else if (o.md.id === 'boss') this.st.lastBoss = this.st.bot;
    saveSettings(this.st); this.sfx.play('color'); this.lbPlay();
  },
  stepParty(d) { if (this.st.bot === 'daily') return; const i = Math.max(0, GAME_IDS.indexOf(this.st.party)); this.skySet('party', GAME_IDS[(i + d + GAME_IDS.length) % GAME_IDS.length]); },
  skySet(k, v) { this.st[k] = v; saveSettings(this.st); this.sfx.play('color'); this.lbPlay(); },
  playDiff(d) { const o = this.ov; o.sel = 0; this.st.bot = d; this.st.lastVs = d; saveSettings(this.st); this.sfx.play('color'); this.lbPlay(); },
  playStart() { this.closeItems(); this.go(); },
  playKeys(J, k) {
    const L = J(k.left) | J(k.a), R = J(k.right) | J(k.d), U = J(k.up) | J(k.w), D = J(k.down) | J(k.s), T = J(k.tab), C = J(k.enter) | J(k.j) | J(k.x) | J(k.space), E = J(k.esc) | J(k.trait) | J(k.item);
    J(k.bot); J(k.hat); J(k.char);
    const o = this.ov, md = o.md;
    if (E) { this.lbBack(); return; }
    if (C) { this.playStart(); return; }
    if (L || R) { const n = md.play.length; let i = o.sel; for (let s = 0; s < n; s++) { i = (i + (R ? 1 : -1) + n) % n; if (!md.play[i].locked) break; } this.playPick(i); }
    if ((U || D) && md.diffs && o.sel === 0) { const i = DIFFS.indexOf(this.st.bot); this.playDiff(DIFFS[Math.max(0, Math.min(DIFFS.length - 1, (i < 0 ? 1 : i) + (D ? 1 : -1)))]); }
    if ((U || D) && md.sky) { const i = DIFFS.indexOf(this.st.skyDiff || 'normal'); this.skySet('skyDiff', DIFFS[Math.max(0, Math.min(DIFFS.length - 1, i + (D ? 1 : -1)))]); }
    if (T && md.party) this.stepParty(1);
    if ((U || D) && md.party) { const i = DIFFS.indexOf(this.st.partyDiff || 'normal'); this.skySet('partyDiff', DIFFS[Math.max(0, Math.min(DIFFS.length - 1, i + (D ? 1 : -1)))]); }
    if (T && md.sky) this.skySet('skyN', 2 + (((this.st.skyN || 2) - 1) % 3));
    if (T && md.maps && !isNet(this.st.bot)) { this.setMap(1); this.lbPlay(); }
  },
};
