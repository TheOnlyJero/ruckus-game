import { Loading } from '../menu/Loading.js';
import { preloadHordeIcons } from '../fx/AnimFx.js';
import { preloadRuins, generateRuins, paintRuinsPreview, RUINS } from '../levels/ruins.js';
import { FLOOR_H } from '../levels/arena.js';
import { buildDesert } from '../levels/desert.js';
import { buildScorched } from '../levels/scorched.js';
import { pixelText } from '../ui/PixelText.js';
import { StickmanAnimator } from '../character/StickmanAnimator.js';
import { StickmanRenderer, solvePose, DESIGN } from '../character/Rig.js';
import { pose, YAW, idlePose } from '../character/Poses.js';
import { MOVES, movesetFor } from '../combat/moves.js';
import { CHARACTER } from '../config.js';
import { SKINS, CHARACTER_LIST, CHARACTERS, savedCharacter, saveCharacter, savedSkin, saveSkin } from '../character/characters.js';
import { HATS, RARITY_COLOR, savedHat, saveHat, hatView, stampHat } from '../cosmetics/hats.js';
import { ITEMS, savedItem, saveItem } from '../items/items.js';
import { ITEM_INFO, NO_ITEM_INFO, UNKNOWN_ITEM_INFO, safeText, wrapText } from '../items/itemInfo.js';
import { vfx as playVfx, FX_COLORS, ARC_STYLES } from '../fx/Effects.js';
import { TRAIT_CATEGORIES, traitCategory, savedTraits, saveTrait } from '../traits/traits.js';
import { TouchControls } from '../input/TouchControls.js';
import { Sfx } from '../audio/Sfx.js';
import { MAPS, BOTS, saveSettings } from '../menu/settings.js';

const WHITE = [244, 246, 250], GOLD = [255, 214, 70], GREY = [170, 176, 196], DARK = [24, 14, 52];
const INK = 0x14121a, PANEL = 0x120a30, T = 24, M = 10;          // T: wall tile size, M: margin
const THUMB_W = 120, THUMB_H = 68;                              // map preview: a 480x270 stage at a quarter of the size

/**
 * The lobby, laid out like a battle-game lobby: your fighter in the middle on a glowing pad, the map card on the left, the colour locker
 * on the right, the bot and the big READY button bottom left. The room behind is the white test chamber.
 * Mouse / touch: tap things. Keyboard: left / right = map, up / down = colour, B = bot, Enter / J / X / Space = READY.
 * It only edits `game.settings` (map, bot) and your saved colour; GameScene reads them when the match starts.
 */
export class LobbyScene extends Phaser.Scene {
  constructor() { super('LobbyScene'); }

  preload() { preloadRuins(this); for (const k of ['wall_tile', 'ground_tile']) this.load.image(k, `assets/world/${k}.png`); preloadHordeIcons(this, ['horde_lobby_tile', 'lobby_players', 'best_wave_crown']); }

  create() {
    const game = this.game;
    if (game.direct) { game.direct = false; this.scene.start('GameScene'); return; }          // ?stage= / ?bot= in the address: straight into a match
    this.st = game.settings; this.two = this.st.bot === 'p2' || this.st.bot === 'horde2'; this.ed = 0; this.skins = [savedSkin(1), savedSkin(2)]; this.hats = [savedHat(1), savedHat(2)]; this.items = [savedItem(1), savedItem(2)]; this.chars = [savedCharacter(1), savedCharacter(2)]; this.traits = [savedTraits(1), savedTraits(2)]; this.going = false; this.t = 0; this.acc = 0; this.hits = [];
    this.sfx = game.sfx || (game.sfx = new Sfx());
    this.touch = game.touch || (game.touch = new TouchControls());
    this.touch.show(false); this.touch.onTap = (fx, fy) => this.tap(fx * this.W, fy * this.H);
    this.events.once('shutdown', () => { this.vfxLive = []; this.vfxMask = null; this.touch.onTap = null; this.touch.show(true); });
    const bw = this.scale.width, bh = this.scale.height;      // (only a real change of the game size rebuilds the lobby)
    this.onResize = () => { if (this.going) { if (this.resizeGo) return; this.resizeGo = true; this.scene.start(this.st.bot === 'online' ? 'OnlineScene' : 'GameScene'); return; } if (this.scale.width !== bw || this.scale.height !== bh) this.scene.restart(); };
    this.scale.on('resize', this.onResize); this.events.once('shutdown', () => this.scale.off('resize', this.onResize));      // (the first tap can switch to fullscreen, which resizes: do not lose a READY that is already on its way)
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = this.input.keyboard.addKeys({ left: K.LEFT, a: K.A, right: K.RIGHT, d: K.D, up: K.UP, w: K.W, down: K.DOWN, s: K.S, bot: K.B, hat: K.H, item: K.I, trait: K.T, char: K.C, tab: K.TAB, esc: K.ESC, enter: K.ENTER, j: K.J, x: K.X, space: K.SPACE });
    this.cameras.main.setScroll(0, 0);

    const W = this.W = this.scale.width, H = this.H = this.scale.height, gy = H - FLOOR_H;
    // --- the test room: white tiles, shaded floor, dark line where they meet ---
    const back = this.add.tileSprite(0, 0, W, gy, 'wall_tile').setOrigin(0, 0).setDepth(-20);
    back.tilePositionY = ((-gy % T) + T) % T;
    this.add.tileSprite(0, gy, W, FLOOR_H, 'ground_tile').setOrigin(0, 0).setDepth(-5);
    this.add.rectangle(0, gy - 2, W, 2, INK).setOrigin(0, 0).setDepth(-4);

    this.buildHeader(); this.buildMapCard(); this.buildLocker(); this.buildItemPanel(); this.buildTraitsPanel(); this.buildCustomPanel(); this.buildPlayPanel(); this.buildHero(); this.buildFighterPick();
    this.refresh();
    // the stage previews are drawn by code; do the chosen one first and the rest a moment later, so the lobby opens at once
    this.thumbFor(this.st.stage);
    MAPS.forEach((m, i) => this.time.delayedCall(120 * (i + 1), () => { this.thumbFor(m.id); this.refresh(); }));
  }

  // ------------------------------------------------------------------ pieces
  label(x, y, str, col = WHITE, scale = 2, shadow = 2, ox = 0, oy = 0) { return this.add.image(x, y, pixelText(this, str, col, scale, shadow)).setOrigin(ox, oy).setDepth(62); }
  panel(x, y, w, h) {
    this.add.rectangle(x, y, w, h, PANEL, 0.8).setOrigin(0, 0).setDepth(60);
    this.add.rectangle(x, y, 3, h, 0xffe45a).setOrigin(0, 0).setDepth(61);
  }
  /** a tappable rectangle. fn runs on tap. */
  hit(x, y, w, h, fn) { this.hits.push({ x, y, w, h, fn }); }
  arrow(x, y, ch, fn) {            // a small square button with < or >
    this.add.rectangle(x, y + 2, 16, 16, 0x6a58b0).setOrigin(0, 0).setDepth(61);
    this.add.rectangle(x, y, 16, 16, 0xcdb9ff).setOrigin(0, 0).setDepth(62);
    this.add.image(x + 8, y + 8, pixelText(this, ch, DARK, 2, 0)).setDepth(63);
    this.hit(x - 3, y - 3, 22, 22, fn);
  }

  buildHeader() {
    this.label(M, 7, 'RUCKUS', GOLD, 3);
    this.label(M + 78, 12, 'LOBBY', GREY, 2, 0);
    const bw = 72, bx = this.W - M - bw, by = 5;                // SETTINGS: the same settings screen as in the pause menu
    this.add.rectangle(bx, by + 2, bw, 16, 0x6a58b0).setOrigin(0, 0).setDepth(61); this.add.rectangle(bx, by, bw, 16, 0xcdb9ff).setOrigin(0, 0).setDepth(62);
    this.label(bx + bw / 2, by + 8, 'SETTINGS', DARK, 2, 0, 0.5, 0.5).setDepth(63);
    this.hit(bx - 3, by - 3, bw + 6, 22, () => { const pm = this.game.pauseMenu; if (pm) pm.openSettings(); });
  }

  buildMapCard() {
    const x = M, y = 30, w = THUMB_W + 8;
    this.panel(x, y, w, 114);
    this.label(x + 9, y + 5, 'MAP', GOLD);
    this.add.rectangle(x + 3, y + 17, THUMB_W + 2, THUMB_H + 2, INK).setOrigin(0, 0).setDepth(61);
    this.thumb = this.add.image(x + 4, y + 18, '__DEFAULT').setOrigin(0, 0).setDepth(62).setVisible(false);
    this.thumbBlank = this.add.rectangle(x + 4, y + 18, THUMB_W, THUMB_H, 0x2a2540).setOrigin(0, 0).setDepth(62);
    this.arrow(x + 5, y + 92, '<', () => this.setMap(-1));
    this.arrow(x + w - 21, y + 92, '>', () => this.setMap(1));
    this.mapName = this.label(x + w / 2, y + 100, 'CHAMBER', WHITE, 2, 0, 0.5, 0.5);
    // HORDE picked: the mode's own card stands in for the map preview (the map arrows and name stay), with the best wave in its corner
    this.hordeBg = this.add.rectangle(x + 4, y + 18, THUMB_W, THUMB_H, 0x1a1530).setOrigin(0, 0).setDepth(63).setVisible(false);
    this.hordeTile = this.add.image(x + 4 + THUMB_W / 2, y + 18 + THUMB_H / 2, 'hz_horde_lobby_tile').setDepth(64).setVisible(false);
    this.hordeCrown = this.add.image(x + 4 + THUMB_W - 30, y + 18 + THUMB_H - 13, 'hz_best_wave_crown').setDepth(65).setVisible(false);
    this.hordeBest = this.add.image(x + 4 + THUMB_W - 15, y + 18 + THUMB_H - 4, '__DEFAULT').setOrigin(0, 1).setDepth(66).setVisible(false);
    this.hit(x, y + 16, w, THUMB_H + 4, () => this.setMap(1));        // tapping the picture goes to the next map
  }

  buildLocker() {
    const w = 104, x = this.W - M - w, y = 30;
    this.panel(x, y, w, 76);
    this.colorLbl = this.label(x + 9, y + 5, 'COLOR', GOLD);
    this.swatches = SKINS.map((sk, i) => {
      const sx = x + 9 + (i % 4) * 22, sy = y + 19 + Math.floor(i / 4) * 20;
      this.add.rectangle(sx - 1, sy - 1, 20, 20, INK).setOrigin(0, 0).setDepth(61);
      this.add.rectangle(sx, sy, 18, 18, (sk.near[0] << 16) | (sk.near[1] << 8) | sk.near[2]).setOrigin(0, 0).setDepth(62);
      this.hit(sx - 2, sy - 2, 22, 22, () => this.setSkin(i));
      return { sx, sy };
    });
    this.ring = this.add.rectangle(0, 0, 22, 22).setOrigin(0, 0).setDepth(63).setStrokeStyle(2, 0xffffff);
    this.skinName = this.label(x + w / 2 + 2, y + 66, 'SHADOW', WHITE, 2, 0, 0.5, 0.5);
  }

  /** the item (secondary attack) card under the colour locker: a square tile with the item's picture, < name >, and its type. NONE = nothing in hand */
  buildItemPanel() {
    const w = 104, x = this.W - M - w, y = 30 + 76 + 5, h = Math.min(98, this.H - M - y - 80), TILE = Math.max(24, Math.min(48, h - 47));
    this.itemBottom = y + h; this.panel(x, y, w, h);
    this.itemLbl = this.label(x + 9, y + 5, 'ITEM', GOLD);
    const tx = x + Math.round((w - TILE) / 2) + 1, ty = y + 19;
    this.add.rectangle(tx - 2, ty - 2, TILE + 4, TILE + 4, INK).setOrigin(0, 0).setDepth(61);
    this.add.rectangle(tx, ty, TILE, TILE, 0x3a3566).setOrigin(0, 0).setDepth(62);
    this.add.rectangle(tx, ty + TILE - 12, TILE, 12, 0x2a2548).setOrigin(0, 0).setDepth(62);                 // a darker floor to the tile
    this.add.rectangle(tx, ty, TILE, 2, 0x5a52a0).setOrigin(0, 0).setDepth(62);                              // and a light top edge
    this.itemIcon = this.add.image(tx + TILE / 2, ty + TILE / 2 + 1, '__DEFAULT').setDepth(63).setVisible(false);
    this.itemNone = this.label(tx + TILE / 2, ty + TILE / 2, '-', GREY, 3, 0, 0.5, 0.5);
    this.arrow(x + 7, ty + TILE / 2 - 8, '<', () => this.setItem(-1));
    this.arrow(x + w - 23, ty + TILE / 2 - 8, '>', () => this.setItem(1));
    this.hit(tx, ty, TILE, TILE, () => this.openItems());                                                      // tapping the tile opens the item list (the < > arrows still go one by one)
    this.itemName = this.label(x + w / 2, ty + TILE + 9, 'NONE', WHITE, 2, 0, 0.5, 0.5);
    this.itemKind = this.label(x + w / 2, ty + TILE + 21, '', GREY, 1, 0, 0.5, 0.5);
  }

  /** the TRAITS slot under the item: the shield and the fighting style you carry, side by side. Tap it to open the traits screen */
  buildTraitsPanel() {
    const w = 104, x = this.W - M - w, y = this.itemBottom + 5, h = 36;
    this.panel(x, y, w, h);
    this.traitLbl = this.label(x + 9, y + 5, 'TRAITS', GOLD);
    this.traitGlyph = this.add.graphics().setDepth(63); this.styleGlyph = this.add.graphics().setDepth(63);
    this.traitName = this.label(x + 24, y + 26, 'NORMAL', WHITE, 1, 0, 0, 0.5);
    this.styleName = this.label(x + 77, y + 26, 'NORMAL', WHITE, 1, 0, 0, 0.5);
    this.gx = x + 9; this.gy = y + 19; this.sgx = x + 62;
    this.hit(x, y, w, h, () => this.openTraits());
  }
  /** the CUSTOM slot under the traits: the colour and shape of your slashes (cosmetic only). Tap it to open the custom screen */
  buildCustomPanel() {
    const w = 104, x = this.W - M - w, y = this.itemBottom + 5 + 36 + 3, h = 36;
    this.panel(x, y, w, h);
    this.customLbl = this.label(x + 9, y + 5, 'CUSTOM', GOLD);
    this.customGlyph = this.add.graphics().setDepth(63);
    this.customName = this.label(x + 24, y + 26, 'AUTO', WHITE, 1, 0, 0, 0.5); this.hatShort = this.label(x + 62, y + 26, 'NONE', WHITE, 1, 0, 0, 0.5);
    this.cgx = x + 9; this.cgy = y + 19; this.cHatX = x + 62;
    this.hit(x, y, w, h, () => this.openTraits('custom'));
  }
  /** a little shield at (x, y) */
  drawShield(g, x, y, col) {
    g.clear(); g.fillStyle(INK, 1); g.fillRect(x - 1, y - 1, 13, 10); g.fillTriangle(x - 1, y + 8, x + 12, y + 8, x + 5, y + 15);
    g.fillStyle(col, 1); g.fillRect(x, y, 11, 8); g.fillTriangle(x, y + 8, x + 11, y + 8, x + 5, y + 13);
    g.fillStyle(0xffffff, 0.55); g.fillRect(x + 2, y + 2, 3, 4);
  }
  /** a little fist at (x, y) */
  drawFist(g, x, y, col) {
    g.clear(); g.fillStyle(INK, 1); g.fillRect(x - 1, y - 1, 14, 12);
    g.fillStyle(col, 1); g.fillRect(x, y, 12, 10); g.fillStyle(INK, 0.55); for (const dx of [3, 6, 9]) g.fillRect(x + dx, y, 1, 4);
    g.fillStyle(0xffffff, 0.5); g.fillRect(x + 1, y + 6, 4, 2);
  }
  /** the picture on an item's tile: the item itself, as it is in the game (its first held frame) at 2x, made once */
  itemIconFor(item) {
    const key = `lobby_item_${item.id}`;
    if (this.textures.exists(key)) return key;
    const v = item.frames[0], Z = v.h * 2 > 40 ? 1 : 2, tex = this.textures.createCanvas(key, v.w * Z, v.h * Z), c = tex.getContext();
    for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) { const i = (y * v.w + x) * 4; if (v.px[i + 3] < 128) continue; c.fillStyle = `rgb(${v.px[i]},${v.px[i + 1]},${v.px[i + 2]})`; c.fillRect(x * Z, y * Z, Z, Z); }
    tex.refresh(); return key;
  }

  /** FIGHTER < name > : which character the one being edited plays (the stick, the brute) */
  buildFighterPick() {
    let x = M, w = THUMB_W + 8, y = 30 + 114 + 4, h = 22;
    if (y + h > this.H - M - 90 - 2) { x = Math.round((this.W - w) / 2); y = 'ontouchstart' in window ? 6 : 20; }
    this.panel(x, y, w, h);
    this.arrow(x + 5, y + 3, '<', () => this.setChar(-1));
    this.arrow(x + w - 21, y + 3, '>', () => this.setChar(1));
    this.charName = this.label(x + w / 2, y + 11, 'STICK', WHITE, 2, 0, 0.5, 0.5);
  }
  buildPlayPanel() {
    const x = M, w = THUMB_W + 8, h = 90, y = this.H - M - h;
    this.panel(x, y, w, h);
    this.modeLbl = this.label(x + 9, y + 5, 'VERSUS', GOLD);
    this.arrow(x + 5, y + 19, '<', () => this.setBot(-1));
    this.arrow(x + w - 21, y + 19, '>', () => this.setBot(1));
    this.botName = this.label(x + w / 2, y + 27, 'NORMAL', WHITE, 2, 0, 0.5, 0.5);
    this.playersIcon = this.add.image(x + w - 34, y + 10, 'hz_lobby_players').setDepth(63).setVisible(false);          // HORDE: how many players
    this.playersN = this.add.image(x + w - 15, y + 10, '__DEFAULT').setOrigin(0, 0.5).setDepth(63).setVisible(false);
    // the big READY button
    const bx = x + 6, by = y + 44, bw = w - 12, bh = 38;
    this.add.rectangle(bx, by + 3, bw, bh, 0xa88a00).setOrigin(0, 0).setDepth(61);
    this.ready = this.add.rectangle(bx, by, bw, bh, 0xffec28).setOrigin(0, 0).setDepth(62);
    this.readyLbl = this.label(bx + bw / 2, by + bh / 2, 'READY', DARK, 4, 0, 0.5, 0.5).setDepth(63);
    this.hit(bx - 2, by - 2, bw + 4, bh + 6, () => this.go());
  }

  /** the fighters on their glowing pads: one in the middle, or two side by side in 2-player (the locker edits the one with the arrow over it) */
  buildHero() {
    const W = this.W, H = this.H, py = H - 40, S0 = Math.min(4.4, Math.max(2.4, (H - 100) / 50)), key = this.padTexture();
    const S = this.S = this.two ? Math.max(2.2, S0 * 0.8) : S0, FRAME = Math.round(S * 80), FEET = Math.round(S * 73.75), feetY = py - 1;
    this.heroes = (this.two ? [Math.round(W / 2) - 66, Math.round(W / 2) + 66] : [Math.round(W / 2)]).map((cx, i) => {
      const pad = this.add.image(cx, py, key).setDepth(10).setScale(this.two ? 0.8 : 1);
      this.tweens.add({ targets: pad, alpha: { from: 1, to: 0.82 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      // the fighter: the same rig and animator as in the match, drawn big
      const ch = CHARACTERS[this.chars[i]], anim = new StickmanAnimator({ size: FRAME, scale: S * ch.size * (ch.wings ? 0.66 : 1), shape: ch.shape, feetRow: FEET, K: 3, thick: 1, headMul: 1, cover: 0.5, colors: SKINS[this.skins[i]] }); if (ch.wings) anim.renderer.wing = { open: 0.8 }; anim.floatIdle = !!ch.float;
      const tk = `lobby_actor${i}`; if (this.textures.exists(tk)) this.textures.remove(tk);
      const tex = this.textures.createCanvas(tk, FRAME, FRAME), actor = this.add.image(cx, feetY - (FEET - FRAME / 2), tk).setDepth(20);
      // name tag above the head
      const tagBase = Math.round(feetY - 47 * S - 26);
      const tagBg = this.add.rectangle(0, 0, 50, 14, PANEL, 0.85).setStrokeStyle(1, 0xffe45a);
      const tagDot = this.add.rectangle(-17, 0, 7, 7, 0xffffff).setStrokeStyle(1, 0x140a30);
      const tagTxt = this.label(5, 0, `P${i + 1}`, WHITE, 2, 0, 0.5, 0.5), tagArrow = this.add.triangle(0, 12, 0, 0, 10, 0, 5, 5, 0xffe45a);
      const tag = this.add.container(cx, tagBase, [tagBg, tagDot, tagTxt, tagArrow]).setDepth(31);
      if (this.two) this.hit(cx - 56, py - Math.round(S * 52), 112, Math.round(S * 56), () => this.pick(i));      // tap a fighter to edit that one
      return { i, cx, anim, tex, actor, tag, tagDot, tagArrow, tagBase, pad, FRAME };
    });
    this.drawActor(0);
  }

  padTexture() {
    const key = 'lobby_pad';
    if (this.textures.exists(key)) return key;
    const rx = 60, ry = 11, w = rx * 2 + 8, h = ry * 2 + 12, tex = this.textures.createCanvas(key, w, h), c = tex.getContext(), cx = w / 2, cy = ry + 4, TH = 5;
    const d = (x, y, oy) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy - oy) / ry) ** 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const top = d(x, y, 0), under = d(x, y, -TH);
      let col = null;
      if (top <= 0.8) col = y < cy - 3 ? 'rgb(240,246,255)' : 'rgb(222,232,246)';
      else if (top <= 1) col = 'rgb(96,222,255)';
      else if (under <= 1 && y > cy) col = under > 0.85 ? 'rgb(40,56,96)' : 'rgb(66,88,132)';
      else if (top <= 1.22) col = 'rgba(120,230,255,0.4)';
      if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
    }
    tex.refresh(); return key;
  }

  /** the picture of a stage, made once (the painted stages are drawn by code at 480x270 and shrunk to a quarter) */
  thumbFor(id) {
    const key = `lobby_map_${id}`;
    if (this.textures.exists(key)) return key;
    const SW = 480, SH = 270, full = document.createElement('canvas'); full.width = SW; full.height = SH;
    const c = full.getContext('2d'), gy = SH - Math.round(SH * 0.12);
    if (id === 'chamber') {
      const g = SH - FLOOR_H, wall = this.textures.get('wall_tile').getSourceImage(), floor = this.textures.get('ground_tile').getSourceImage();
      c.fillStyle = c.createPattern(wall, 'repeat'); c.save(); c.translate(0, ((-g % T) + T) % T); c.fillRect(0, -T, SW, g + T); c.restore();
      c.save(); c.beginPath(); c.rect(0, g, SW, FLOOR_H); c.clip(); c.translate(0, g); c.fillStyle = c.createPattern(floor, 'repeat'); c.fillRect(0, 0, SW, FLOOR_H); c.restore();
      c.fillStyle = '#14121a'; c.fillRect(0, g - 2, SW, 2);
    } else if (id === 'ruins') {
      paintRuinsPreview(c, this, generateRuins(SW, SH, SH - RUINS.floorH, { seed: 11 }));
    } else {
      P.blit((id === 'scorched' ? buildScorched : buildDesert)(SW, SH, gy), c, 0, 0);
    }
    const tex = this.textures.createCanvas(key, THUMB_W, THUMB_H), t = tex.getContext();
    t.imageSmoothingEnabled = true; t.imageSmoothingQuality = 'high'; t.drawImage(full, 0, 0, THUMB_W, THUMB_H); tex.refresh();
    return key;
  }

  // ------------------------------------------------------------------ state
  refresh() {
    const m = MAPS.find((o) => o.id === this.st.stage) || MAPS[0], key = `lobby_map_${m.id}`;
    if (this.textures.exists(key)) { this.thumb.setTexture(key).setVisible(true); this.thumbBlank.setVisible(false); } else { this.thumb.setVisible(false); this.thumbBlank.setVisible(true); }
    this.mapName.setTexture(pixelText(this, m.name, WHITE, 2, 0));
    this.readyLbl.setTexture(this.st.bot === 'online' ? pixelText(this, 'ONLINE', DARK, 3, 0) : pixelText(this, 'READY', DARK, 4, 0));
    const hz = this.st.bot === 'horde' || this.st.bot === 'horde2';
    this.modeLbl.setTexture(pixelText(this, hz ? 'HORDE' : 'VERSUS', GOLD, 2, 2));
    let best = 0; try { best = (JSON.parse(localStorage.getItem(`ruckus_horde_${this.st.bot === 'horde2' ? 'coop' : 'solo'}`)) || {}).wave || 0; } catch (e) { /* no memory */ }
    for (const o of [this.hordeBg, this.hordeTile, this.playersIcon, this.playersN]) o.setVisible(hz);
    this.hordeCrown.setVisible(hz && best > 0); this.hordeBest.setVisible(hz && best > 0);
    if (hz) { this.playersN.setTexture(pixelText(this, this.st.bot === 'horde2' ? '2' : '1', WHITE, 2, 1)); if (best > 0) this.hordeBest.setTexture(pixelText(this, String(best), [255, 226, 96], 2, 1)); }
    const botTxt = this.st.bot === 'p2' ? '2 PLAYER' : this.st.bot === 'horde' ? 'SOLO' : this.st.bot === 'horde2' ? 'CO-OP' : this.st.bot.toUpperCase(), botCol = this.st.bot === 'p2' || this.st.bot === 'online' || hz ? GOLD : WHITE;
    let botKey = pixelText(this, botTxt, botCol, 2, 0);
    if (this.textures.get(botKey).getSourceImage().width > THUMB_W + 8 - 46) botKey = pixelText(this, botTxt, botCol, 1, 0);      // too wide for the space between the arrows: smaller letters
    this.botName.setTexture(botKey);
    this.colorLbl.setTexture(pixelText(this, this.two ? `P${this.ed + 1} COLOR` : 'COLOR', GOLD, 2, 2));
    for (const h of this.heroes) {
      const sk = SKINS[this.skins[h.i]], hat = this.hats[h.i], on = h.i === this.ed;
      const ch = CHARACTERS[this.chars[h.i]]; h.anim.renderer.item = this.items[h.i]; h.anim.renderer.shape = ch.shape; h.anim.renderer.S = this.S * ch.size * (ch.wings ? 0.66 : 1); h.anim.renderer.wing = ch.wings ? { open: 0.8 } : null; h.anim.floatIdle = !!ch.float;
      h.tagDot.setFillStyle((sk.near[0] << 16) | (sk.near[1] << 8) | sk.near[2]);
      h.anim.renderer.colors = sk; h.anim.renderer.hat = hat;
      h.tag.y = h.tagBase - Math.round(47 * this.S * (ch.size * (ch.wings ? 0.66 : 1) - 1)) - (ch.wings ? Math.round(this.S * 8) : 0) - (hat ? Math.max(0, Math.round((hat.views.side.ay - 5) * this.S)) : 0);
      h.tagArrow.setVisible(on || !this.two); h.tag.setAlpha(on || !this.two ? 1 : 0.55); h.actor.setAlpha(on || !this.two ? 1 : 0.7);
    }
    if (this.charName) this.charName.setTexture(pixelText(this, CHARACTERS[this.chars[this.ed]].name, WHITE, 2, 0));
    const sx = this.swatches[this.skins[this.ed]], sk = SKINS[this.skins[this.ed]], hat = this.hats[this.ed];
    this.ring.setPosition(sx.sx - 2, sx.sy - 2);
    this.skinName.setTexture(pixelText(this, sk.name, WHITE, 2, 0));
    const item = this.items[this.ed];
    this.itemLbl.setTexture(pixelText(this, this.two ? `P${this.ed + 1} ITEM` : 'ITEM', GOLD, 2, 2));
    if (item) this.itemIcon.setTexture(this.itemIconFor(item)).setScale(Math.min(1, 40 / (item.frames[0].h * (item.frames[0].h * 2 > 40 ? 1 : 2)))).setVisible(true); else this.itemIcon.setVisible(false);
    this.itemNone.setVisible(!item);
    this.itemName.setTexture(pixelText(this, item ? item.name : 'NONE', WHITE, 2, 0));
    this.itemKind.setTexture(pixelText(this, item ? item.kind : '-', item ? GOLD : GREY, 1, 0));
    const tr = this.traits[this.ed], hex = (c) => (c[0] << 16) | (c[1] << 8) | c[2];
    this.traitLbl.setTexture(pixelText(this, this.two ? `P${this.ed + 1} TRAITS` : 'TRAITS', GOLD, 2, 2));
    { const ac = traitCategory('arcColor'), opt = ac.options.find((o) => o.id === tr.arcColor) || ac.options[0], g = this.customGlyph, hat = this.hats[this.ed];
      g.clear(); g.fillStyle(INK, 1); g.fillRect(this.cgx - 1, this.cgy - 1, 13, 10); g.fillStyle(hex(opt.col), 1); g.fillRect(this.cgx, this.cgy, 11, 8); g.fillStyle(0xffffff, 0.5); g.fillRect(this.cgx + 2, this.cgy + 2, 3, 2);
      g.fillStyle(INK, 1); g.fillRect(this.cHatX - 1, this.cgy - 1, 13, 10); g.fillStyle(hat ? hex(RARITY_COLOR[hat.rarity]) : 0x3a3566, 1); g.fillRect(this.cHatX, this.cgy, 11, 8); g.fillStyle(INK, 1); g.fillRect(this.cHatX + 2, this.cgy + 4, 7, 2); g.fillRect(this.cHatX + 3, this.cgy + 1, 5, 3);
      this.customName.setTexture(pixelText(this, opt.name, tr.arcColor && tr.arcColor !== 'auto' ? opt.col : WHITE, 1, 0));
      this.hatShort.setTexture(pixelText(this, hat ? hat.name.split(' ')[0].slice(0, 6) : 'NONE', hat ? RARITY_COLOR[hat.rarity] : WHITE, 1, 0)); this.hatShort.x = this.cHatX + 15; }
    for (const [cat, nameImg, glyph, gx, draw] of [['shield', this.traitName, this.traitGlyph, this.gx, this.drawShield], ['style', this.styleName, this.styleGlyph, this.sgx, this.drawFist]]) {
      const opt = traitCategory(cat).options.find((o) => o.id === tr[cat]) || traitCategory(cat).options[0], col = opt.col;
      nameImg.setTexture(pixelText(this, opt.name, tr[cat] === 'normal' ? WHITE : col, 1, 0)); draw.call(this, glyph, gx, this.gy, hex(col));
    }
  }
  setMap(d) {
    const i = (MAPS.findIndex((o) => o.id === this.st.stage) + d + MAPS.length) % MAPS.length;
    this.st.stage = MAPS[i].id; saveSettings(this.st); this.thumbFor(this.st.stage); this.refresh(); this.sfx.play('color');
  }
  setBot(d) {
    const was = this.two, i = (BOTS.indexOf(this.st.bot) + d + BOTS.length) % BOTS.length;
    this.st.bot = BOTS[i]; saveSettings(this.st); this.sfx.play('color');
    if ((this.st.bot === 'p2' || this.st.bot === 'horde2') !== was) this.scene.restart(); else this.refresh();      // one fighter or two: lay the lobby out again
  }
  pick(i) { if (!this.two || i === this.ed) return; this.ed = i; this.refresh(); this.sfx.play('color'); }
  setSkin(i) {
    const e = this.ed; this.skins[e] = (i + SKINS.length) % SKINS.length; saveSkin(this.skins[e], e + 1); this.refresh(); this.sfx.play('color');
    this.drawActor(0);
  }
  setHat(d) {
    const e = this.ed, i = HATS.indexOf(this.hats[e]), n = HATS.length + 1, j = (i + 1 + d + n) % n;       // 0 = no hat, 1.. = the hats
    this.hats[e] = j === 0 ? null : HATS[j - 1]; saveHat(this.hats[e], e + 1); this.refresh(); this.drawActor(0); this.sfx.play('color');
  }
  setChar(d) {
    const e = this.ed, i = CHARACTER_LIST.findIndex((c) => c.id === this.chars[e]), n = CHARACTER_LIST.length;
    this.chars[e] = CHARACTER_LIST[(i + d + n) % n].id; saveCharacter(this.chars[e], e + 1); this.refresh(); this.drawActor(0); this.sfx.play('color');
  }
  setItem(d) {
    const e = this.ed, i = ITEMS.indexOf(this.items[e]), n = ITEMS.length + 1, j = (i + 1 + d + n) % n;       // 0 = no item, 1.. = the items
    this.items[e] = j === 0 ? null : ITEMS[j - 1]; saveItem(this.items[e], e + 1); this.refresh(); this.drawActor(0); this.sfx.play('color');
  }
  // ------------------------------------------------------------------ the item list (tap the item picture in the lobby)
  /** equip `item` (null = nothing in hand) for the fighter being edited */
  equip(item) { const e = this.ed; this.items[e] = item; saveItem(item, e + 1); this.refresh(); this.drawActor(0); this.sfx.play('color'); }
  /** the item's picture at `Z` times its size, made once */
  bigIcon(item, Z) {
    const key = `lobby_item_${item.id}_z${Z}`;
    if (this.textures.exists(key)) return key;
    const v = item.frames[0], tex = this.textures.createCanvas(key, v.w * Z, v.h * Z), c = tex.getContext();
    for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) { const i = (y * v.w + x) * 4; if (v.px[i + 3] < 128) continue; c.fillStyle = `rgb(${v.px[i]},${v.px[i + 1]},${v.px[i + 2]})`; c.fillRect(x * Z, y * Z, Z, Z); }
    tex.refresh(); return key;
  }
  openItems() {
    if (this.ov || this.going) return;
    this.ov = { objs: [], dyn: [], hits: [], sel: ITEMS.indexOf(this.items[this.ed]) + 1 };      // sel: 0 = NONE, 1.. = the items (the one in hand is always the selected one)
    this.buildItemList(); this.sfx.play('color');
  }
  closeItems() { if (!this.ov) return; if (this.ov.pv) { this.vfxMask = null; for (const q of (this.vfxLive || [])) { try { q.tw.stop(); q.g.destroy(); } catch (e) { /* gone already */ } } this.vfxLive = []; this.ov.pv.mask.destroy(); this.ov.pv.mg.destroy(); this.ov.pv.tex.destroy(); if (this.textures.exists('cust_pv')) this.textures.remove('cust_pv'); } for (const o of [...this.ov.objs, ...this.ov.dyn]) o.destroy(); this.ov = null; this.sfx.play('color'); }
  ovAdd(o, depth, dyn = false) { o.setDepth(depth); (dyn ? this.ov.dyn : this.ov.objs).push(o); return o; }
  ovRect(x, y, w, h, col, a = 1, depth = 82, dyn = false) { return this.ovAdd(this.add.rectangle(x, y, w, h, col, a).setOrigin(0, 0), depth, dyn); }
  ovText(x, y, str, col = WHITE, scale = 1, shadow = 0, ox = 0, oy = 0, dyn = false) { return this.ovAdd(this.add.image(x, y, pixelText(this, safeText(str), col, scale, shadow)).setOrigin(ox, oy), 85, dyn); }
  ovPanel(x, y, w, h) { this.ovRect(x, y, w, h, PANEL, 0.96, 82); this.ovRect(x, y, 3, h, 0xffe45a, 1, 83); }
  ovButton(x, y, w, h, str, fn) {
    this.ovRect(x, y + 2, w, h, 0x6a58b0, 1, 82); this.ovRect(x, y, w, h, 0xcdb9ff, 1, 83); this.ovText(x + w / 2, y + h / 2 + 1, str, DARK, 2, 0, 0.5, 0.5);
    this.ov.hits.push({ x: x - 3, y: y - 3, w: w + 6, h: h + 8, fn });
  }

  /** the whole list: a big picture and the quick description of the item you are on (left), every item as a tile (right) */
  buildItemList() {
    const W = this.W, H = this.H, o = this.ov, py = 30, ph = H - py - M;
    this.ovRect(0, 0, W, H, 0x0a0618, 1, 80);
    this.ovText(M, 7, this.two ? `P${this.ed + 1} ITEMS` : 'ITEMS', GOLD, 3, 2);
    this.ovButton(W - M - 60, 6, 60, 18, 'BACK', () => this.closeItems());
    // left: the detail card
    o.DW = Math.min(230, Math.max(190, Math.round(W * 0.4))); o.py = py; o.ph = ph;
    this.ovPanel(M, py, o.DW, ph);
    // right: the tiles. 4 across when they fit at a good size, else 3
    const rx = M + o.DW + 8, rw = W - M - rx, gap = 6, n = ITEMS.length + 1;
    this.ovPanel(rx, py, rw, ph);
    this.ovText(rx + 9, py + 5, 'PICK ONE', GOLD, 2, 2);
    const cols = rw - 18 >= 4 * 52 + 3 * gap ? 4 : 3, tile = Math.min(64, Math.floor((rw - 18 - gap * (cols - 1)) / cols)), gx = rx + Math.round((rw - (cols * tile + (cols - 1) * gap)) / 2);
    o.cols = cols; o.tiles = [];
    for (let i = 0; i < n; i++) {
      const tx = gx + (i % cols) * (tile + gap), ty = py + 24 + Math.floor(i / cols) * (tile + gap + 14), item = i === 0 ? null : ITEMS[i - 1];
      this.ovRect(tx - 2, ty - 2, tile + 4, tile + 4, INK, 1, 82); this.ovRect(tx, ty, tile, tile, 0x3a3566, 1, 83);
      this.ovRect(tx, ty + tile - 12, tile, 12, 0x2a2548, 1, 83); this.ovRect(tx, ty, tile, 2, 0x5a52a0, 1, 83);
      if (item) { const v = item.frames[0], Z = v.h * 2 > tile - 8 ? 1 : 2, im = this.ovAdd(this.add.image(tx + tile / 2, ty + tile / 2 + 1, this.itemIconFor(item)), 84); im.setScale(Math.min(1, (tile - 8) / (v.h * Z), (tile - 8) / (v.w * Z))); }
      else this.ovText(tx + tile / 2, ty + tile / 2, '-', GREY, 3, 0, 0.5, 0.5);
      let nm = item ? item.name : 'NONE'; if (nm.length * 4 - 1 > tile + gap) nm = nm.split(' ')[0];       // too wide for its tile: the first word
      this.ovText(tx + tile / 2, ty + tile + 9, nm, WHITE, 1, 0, 0.5, 0);      // (below the white selection box, which reaches 5 px under the tile)
      o.tiles.push({ tx, ty, tile });
      o.hits.push({ x: tx - 3, y: ty - 3, w: tile + 6, h: tile + 18, fn: () => this.ovPick(i) });
    }
    o.ring = this.ovAdd(this.add.rectangle(0, 0, tile + 8, tile + 8).setOrigin(0, 0).setStrokeStyle(2, 0xffffff), 86);
    o.hits.push({ x: 0, y: 0, w: W, h: H, fn: () => {} });      // last, so the buttons above win: a tap on the dark does nothing
    this.ovDetail();
  }
  /** the picture, name and quick description of the selected item (made again each time the selection moves) */
  ovDetail() {
    const o = this.ov, item = o.sel === 0 ? null : ITEMS[o.sel - 1], info = item ? ITEM_INFO[item.id] || UNKNOWN_ITEM_INFO : NO_ITEM_INFO;
    for (const d of o.dyn) d.destroy(); o.dyn = [];
    const t = o.tiles[o.sel]; o.ring.setPosition(t.tx - 4, t.ty - 4);
    const x = M, DW = o.DW, nameStr = item ? item.name : 'NONE', sc = nameStr.length * 12 - 3 <= DW - 20 ? 3 : 2;
    this.ovText(x + 9, o.py + 6, nameStr, WHITE, sc, 2, 0, 0, true);
    // the words first (their height decides how big the picture can be)
    const maxC = Math.floor((DW - 18 + 1) / 4), intro = wrapText(info.text, maxC), moves = [['SIDE', info.side], ['UP', info.up], ['DOWN', info.down]].filter((m) => m[1]).map((m) => [m[0], wrapText(m[1], maxC - 7)]);
    const textH = intro.length * 8 + (moves.length ? 5 : 0) + moves.reduce((a, m) => a + m[1].length * 8 + 2, 0);
    const top = o.py + 6 + 5 * sc + 8, SH = Math.max(40, Math.min(112, o.py + o.ph - 8 - textH - 6 - top));
    // the picture on a little stage, like the item tile in the lobby
    const sx = x + 8, sw = DW - 16;
    this.ovRect(sx - 2, top - 2, sw + 4, SH + 4, INK, 1, 83, true); this.ovRect(sx, top, sw, SH, 0x3a3566, 1, 84, true);
    this.ovRect(sx, top + SH - 14, sw, 14, 0x2a2548, 1, 84, true); this.ovRect(sx, top, sw, 2, 0x5a52a0, 1, 84, true);
    if (item) {
      const v = item.frames[0], Z = Math.max(1, Math.min(5, Math.floor((SH - 14) / v.h), Math.floor((sw - 16) / v.w)));
      this.ovAdd(this.add.image(sx + sw / 2, top + SH / 2 - 2, this.bigIcon(item, Z)), 85, true);
    } else this.ovText(sx + sw / 2, top + SH / 2, '-', GREY, 5, 0, 0.5, 0.5, true);
    // the quick description under it
    let y = top + SH + 8;
    for (const l of intro) { this.ovText(x + 9, y, l, WHITE, 1, 0, 0, 0, true); y += 8; }
    if (moves.length) y += 5;
    for (const [lab, lines] of moves) {
      this.ovText(x + 9, y, lab, GOLD, 1, 0, 0, 0, true);
      for (const l of lines) { this.ovText(x + 9 + 28, y, l, GREY, 1, 0, 0, 0, true); y += 8; }
      y += 2;
    }
  }
  ovPick(i) {
    const o = this.ov; if (!o) return;
    if (i === o.sel) { this.closeItems(); return; }       // tapping the one you already hold closes the list
    o.sel = i; this.equip(i === 0 ? null : ITEMS[i - 1]); this.ovDetail();
  }
  itemsKeys(J, k) {
    const L = J(k.left) | J(k.a), R = J(k.right) | J(k.d), U = J(k.up) | J(k.w), D = J(k.down) | J(k.s), C = J(k.item) | J(k.esc) | J(k.enter) | J(k.j) | J(k.x) | J(k.space);
    J(k.tab); J(k.bot); J(k.hat); J(k.char); J(k.trait);                      // (read and dropped, so they do not fire when the list closes)
    if (C) { this.closeItems(); return; }
    const n = ITEMS.length + 1, cols = this.ov.cols, s = this.ov.sel;
    const to = R ? s + 1 : L ? s - 1 : D ? s + cols : U ? s - cols : s;
    if (to !== s && to >= 0 && to < n) this.ovPick(to);
  }


  // ------------------------------------------------------------------ the traits screen (tap TRAITS): categories on the left, the options of the chosen one on the right
  openTraits(group = 'traits') {
    if (this.ov || this.going) return;
    this.ov = { kind: 'traits', group, cats: group === 'custom' ? [...TRAIT_CATEGORIES.filter((c) => c.cosmetic), this.hatCategory()] : TRAIT_CATEGORIES.filter((c) => !c.cosmetic), objs: [], dyn: [], hits: [], cardHits: [], cat: 0 };      // (the traits screen and the custom screen are the same screen over two lists of slots)
    this.buildTraitScreen(); this.sfx.play('color');
  }
  buildTraitScreen() {
    const W = this.W, H = this.H, o = this.ov, py = 30, ph = H - py - M;
    this.ovRect(0, 0, W, H, 0x0a0618, 1, 80);
    this.ovText(M, 7, (this.two ? `P${this.ed + 1} ` : '') + (o.group === 'custom' ? 'CUSTOM' : 'TRAITS'), GOLD, 3, 2);
    this.ovButton(W - M - 60, 6, 60, 18, 'BACK', () => this.closeItems());
    o.py = py; o.ph = ph; o.LW = 100;
    this.ovPanel(M, py, o.LW, ph);      // left: one button per category
    this.ovText(M + 9, py + 5, 'SLOTS', GOLD, 2, 2);
    o.cats.forEach((c, i) => o.hits.push({ x: M, y: py + 22 + i * 30, w: o.LW, h: 28, fn: () => { o.cat = i; this.traitDetail(); this.sfx.play('color'); } }));
    o.rx = M + o.LW + 8; o.rw = W - M - o.rx; this.ovPanel(o.rx, py, o.rw, ph);      // right: the options
    if (o.group === 'custom') {      // the PREVIEW box (top right of the options): your slash or your hat, on your fighter close up; tap it to see just the slash / hat
      const PW = o.PW = Math.min(Math.round(o.rw * 0.38), 124), PH = o.PH = Math.min(Math.round(PW * 0.95), o.ph - 34);
      o.pv = { x: o.rx + o.rw - PW - 9, y: o.py + 22, w: PW, h: PH, mode: 0, t: 0, acc: 0, key: '' };
      this.ovRect(o.pv.x - 2, o.pv.y - 2, PW + 4, PH + 4, 0xffffff, 1, 83); this.ovRect(o.pv.x, o.pv.y, PW, PH, 0x57508f, 1, 84); this.ovRect(o.pv.x, o.pv.y + Math.round(PH * 0.88), PW, PH - Math.round(PH * 0.88), 0x403a73, 1, 85);      // (a lighter backdrop with a floor strip, so the dark fighter reads)
      if (this.textures.exists('cust_pv')) this.textures.remove('cust_pv');
      o.pv.tex = this.textures.createCanvas('cust_pv', PW, PH); o.pv.img = this.ovAdd(this.add.image(o.pv.x, o.pv.y, 'cust_pv').setOrigin(0, 0), 86);
      const mg = this.make.graphics({ add: false }); mg.fillStyle(0xffffff).fillRect(o.pv.x, o.pv.y, PW, PH); o.pv.mask = mg.createGeometryMask(); o.pv.mg = mg;
      o.pv.lbl = this.ovText(o.pv.x + PW / 2, o.pv.y + PH + 5, 'TAP: JUST THE SLASH', GREY, 1, 0, 0.5, 0);
      o.hits.push({ x: o.pv.x, y: o.pv.y, w: PW, h: PH, fn: () => { o.pv.mode = 1 - o.pv.mode; o.pv.key = ''; o.pv.lblTxt = ''; this.sfx.play('color'); } });
    }
    o.hits.push({ x: 0, y: 0, w: W, h: H, fn: () => {} });      // last, so the buttons above win
    this.traitDetail();
  }
  traitDetail() {
    const o = this.ov; for (const d of o.dyn) d.destroy(); o.dyn = []; o.cardHits = [];
    const cats = o.cats, cur = cats[o.cat];
    cats.forEach((c, i) => {      // the category buttons: the chosen one is lit, each shows what you have in it
      const y = o.py + 22 + i * 30, on = i === o.cat, opt = c.options.find((q) => q.id === this.slotVal(c.id));
      this.ovRect(M + 6, y, o.LW - 12, 26, on ? 0x5a52a0 : 0x2a2548, 1, 83, true); if (on) this.ovRect(M + 6, y, 3, 26, 0xffe45a, 1, 84, true);
      this.ovText(M + 14, y + 4, c.name, WHITE, 2, 0, 0, 0, true); this.ovText(M + 14, y + 17, opt ? opt.name : '', on ? (opt ? opt.col : WHITE) : GREY, 1, 0, 0, 0, true);
    });
    const x = o.rx + 9, innerW = o.rw - 18 - (o.PW ? o.PW + 6 : 0), n = cur.options.length, cols = n > 3 ? (n > 6 ? 3 : 2) : 1, gap = 5, cw = Math.floor((innerW - gap * (cols - 1)) / cols), maxC = Math.floor((cw - 14) / 4);
    this.ovText(x, o.py + 5, cur.name, GOLD, 2, 2, 0, 0, true); this.ovText(x + cur.name.length * 12 + 8, o.py + 9, cur.blurb, GREY, 1, 0, 0, 0, true);
    const top = o.py + 24, room = o.py + o.ph - 6 - top, rows = Math.ceil(n / cols), ch = Math.floor((room - gap * (rows - 1)) / rows);
    cur.options.forEach((op, i) => {      // the options as cards (two columns when there are many)
      const on = this.slotVal(cur.id) === op.id, lines = wrapText(op.text, maxC), tips = op.tips || [], cx = x + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (ch + gap), col = op.col || WHITE;
      this.ovRect(cx - 2, y - 2, cw + 4, ch + 4, on ? 0xffffff : INK, 1, 83, true); this.ovRect(cx, y, cw, ch, on ? 0x4a4488 : 0x3a3566, 1, 84, true); this.ovRect(cx, y, 3, ch, (col[0] << 16) | (col[1] << 8) | col[2], 1, 85, true);
      this.ovText(cx + 8, y + 4, op.name, on ? col : WHITE, op.name.length * 12 > cw - 14 ? 1 : 2, 0, 0, 0, true);
      if (on) this.ovText(cx + cw - 6, y + 6, 'EQUIPPED', GOLD, 1, 0, 1, 0, true);
      let ty = y + 18; for (const l of lines) { this.ovText(cx + 8, ty, l, WHITE, 1, 0, 0, 0, true); ty += 8; }
      ty += 3; for (const t of tips) { if (ty + 8 > y + ch - 1) break; this.ovText(cx + 8, ty, '- ' + t, GREY, 1, 0, 0, 0, true); ty += 8; }
      o.cardHits.push({ x: cx - 3, y: y - 3, w: cw + 6, h: ch + 6, fn: () => this.equipTrait(cur.id, op.id) });
    });
  }
  /** the HAT slot of the custom screen: the same hats as the colour panel's < > (NONE first), shown as cards */
  hatCategory() { return { id: 'hat', name: 'HAT', blurb: 'WHAT YOU WEAR ON YOUR HEAD.', options: [{ id: 'none', name: 'NONE', col: [205, 185, 255], text: '' }, ...HATS.map((h) => ({ id: h.id, name: h.name, col: RARITY_COLOR[h.rarity], text: '' }))] }; }
  /** what a slot of the traits / custom screens holds now (the hat lives apart from the traits) */
  slotVal(id) { if (id === 'hat') { const h = this.hats[this.ed]; return h ? h.id : 'none'; } return this.traits[this.ed][id]; }
  equipTrait(cat, id) {
    const e = this.ed;
    if (cat === 'hat') { if (this.slotVal('hat') === id) return; this.hats[e] = id === 'none' ? null : HATS.find((h) => h.id === id); saveHat(this.hats[e], e + 1); this.refresh(); this.drawActor(0); if (this.ov && this.ov.kind === 'traits') this.traitDetail(); this.sfx.play('color'); return; } if (this.traits[e][cat] === id) return;
    this.traits[e][cat] = id; saveTrait(cat, id, e + 1); this.refresh(); if (this.ov && this.ov.kind === 'traits') { this.traitDetail(); } this.sfx.play('color');
  }
  /** the custom screen's PREVIEW box. For the arc slots: your fighter doing his first attack with your slash (or, tapped, just the slash swinging). For the hat slot: a close-up of your fighter's head
   *  in the hat (or, tapped, the hat alone, turning). Called every frame while the screen is open. */
  previewTick(dt) {
    const o = this.ov, pv = o && o.pv; if (!pv) return;
    const cur = o.cats[o.cat], hatMode = cur.id === 'hat', e = this.ed, tr = this.traits[e], ch = CHARACTERS[this.chars[e]], hat = this.hats[e];
    const key = `${hatMode}|${pv.mode}|${this.chars[e]}|${this.skins[e]}|${hat ? hat.id : ''}|${tr.style}`;
    const PW = pv.w, PH = pv.h, ctx = pv.tex.getContext();
    if (key !== pv.key) {      // something changed: build the pieces again
      pv.key = key; pv.t = 0; pv.last = 0; pv.fired = false; pv.cyc = 0; pv.anim = null; pv.rend = null;
      if (!hatMode && !pv.mode) {
        const S1 = PH * (ch.wings ? 0.49 : 0.58) / 50, FEET = Math.round(PH * 0.88); pv.S1 = S1; pv.FEET = FEET;
        pv.anim = new StickmanAnimator({ size: PH, scale: S1 * ch.size, shape: ch.shape, feetRow: FEET, K: 3, thick: 1, headMul: 1, cover: 0.5, colors: SKINS[this.skins[e]] });
        pv.anim.renderer.hat = hat; if (ch.wings) pv.anim.renderer.wing = { open: 0.8 }; pv.anim.floatIdle = false;
        pv.pool = (movesetFor(ch, tr.style).chain[0] || []).map((n) => MOVES[n]).filter(Boolean); if (!pv.pool.length) pv.pool = [MOVES.cross];
      } else if (hatMode && !pv.mode) {      // the head, close up: big scale, shifted so the head sits in the middle
        const S2 = PH * 0.04 * 3.4 / 3.4 * 1.0, J0 = solvePose(idlePose(0.5));
        pv.S2 = PH / 24; pv.rend = new StickmanRenderer({ size: PH, scale: pv.S2, shape: ch.shape, feetRow: Math.round(PH * 0.56 - (J0.head[1] - 60) * pv.S2), K: 3, thick: 1, headMul: 1, cover: 0.5, colors: SKINS[this.skins[e]] }); pv.rend.hat = hat; void S2;
      }
    }
    pv.t += dt; pv.acc += dt; if (pv.acc < 1 / 30 && pv.drew) return; const step = pv.acc; pv.acc = 0; pv.drew = true;
    ctx.clearRect(0, 0, PW, PH);
    const ci = FX_COLORS.indexOf(tr.arcColor), col = ci >= 0 ? ci : (ch.wings ? 1 : 0), fcol = ci >= 0 || ch.wings ? col : 99, st = Math.max(0, ARC_STYLES.indexOf(tr.arcStyle));
    const fire = st >= 4, swing = (x, y, r, slow) => { this.vfxDepth = 200; this.vfxMask = pv.mask; this.vfxDur = slow; this.vfxLive = this.vfxLive || []; playVfx(this, 'arc', fire ? x - 24 : x, fire ? y + 10 : y, 1, fire ? 18 : r, fire ? fcol : col, st + (fire && (pv.cyc & 1) ? 1 : 0)); this.vfxDepth = 0; this.vfxMask = null; this.vfxDur = 1; };
    const want = hatMode ? (pv.mode ? 'TAP: ON YOUR FIGHTER' : 'TAP: JUST THE HAT') : (pv.mode ? 'TAP: ON YOUR FIGHTER' : 'TAP: JUST THE SLASH'); if (pv.lblTxt !== want) { pv.lblTxt = want; pv.lbl.setTexture(pixelText(this, want, GREY, 1, 0)); }
    if (!hatMode && !pv.mode) {      // your fighter swings: wind-up, strike (the arc appears), recover, a short rest
      const Q = 0.4, m = pv.pool[pv.cyc % pv.pool.length], total = m.t[0] + m.t[1] + m.t[2] + 0.5, at = (pv.t * Q) % total, k = pv.S1 / CHARACTER.scale, hb = m.hitbox, reach = hb.x1 - Math.min(0, hb.x0);
      if (at < pv.last) { pv.cyc++; pv.fired = false; } pv.last = at;
      if (!pv.fired && at >= m.t[0]) { pv.fired = true; swing(Math.round(pv.x + PW / 2 + PH * 0.12), Math.round(pv.y + pv.FEET - PH * 0.36), Math.round(Math.max(PH * 0.28, reach * 0.62 * k)), 2.5); }
      const img = pv.anim.update(step * Q, { speed: 0, vy: 0, onGround: true, move: at < m.t[0] + m.t[1] + m.t[2] ? m : null, at });
      ctx.putImageData(img, Math.floor((PW - PH) / 2), 0);
    } else if (!hatMode) {      // just the slash, big, again and again
      pv.last = pv.last === undefined ? 0 : pv.last; const at = pv.t % (fire ? 1.9 : 1.3);
      if (at < pv.last) pv.fired = false; pv.last = at;
      if (!pv.fired) { pv.fired = true; swing(Math.round(pv.x + PW * (fire ? 0.32 : 0.3)), Math.round(pv.y + PH * (fire ? 0.62 : 0.5)), Math.round(PH * 0.48), 1.6); }
    } else if (!pv.mode) {      // the head, close up, turning a little from side to side
      const sw = Math.sin(pv.t * 1.4);
      pv.rend.hat = hat;
      ctx.putImageData(pv.rend.render(solvePose(pose({ headYaw: YAW.front + 0.55 * sw, headLean: 0.1 * Math.sin(pv.t * 1.1), headPitch: 0.08 * Math.sin(pv.t * 1.9), lean: 0.03 * sw }))), Math.floor((PW - PH) / 2), 0);
    } else if (hat) {      // the hat alone, big, turning
      const img = new ImageData(PW, PH), yaw = YAW.front + 0.9 * Math.sin(pv.t * 1.2), reach = hatView(hat, yaw).v.reach || 8;
      stampHat(img, hat, PW / 2, PH / 2 + 2, (PH * 0.62) / reach, 0.08 * Math.sin(pv.t * 1.7), 0, yaw); ctx.putImageData(img, 0, 0);
    }
    pv.tex.refresh();
  }
  traitKeys(J, k) {
    const U = J(k.up) | J(k.w), D = J(k.down) | J(k.s), L = J(k.left) | J(k.a), R = J(k.right) | J(k.d), C = J(k.trait) | J(k.esc) | J(k.enter) | J(k.j) | J(k.x) | J(k.space);
    const T = J(k.tab); J(k.bot); J(k.hat); J(k.char); J(k.item);
    if (C) { this.closeItems(); return; }
    if (T) { this.ov.cat = (this.ov.cat + 1) % this.ov.cats.length; this.traitDetail(); this.sfx.play('color'); return; }      // (TAB: the next slot)
    const cur = this.ov.cats[this.ov.cat], i = cur.options.findIndex((q) => q.id === this.slotVal(cur.id)), n = cur.options.length, cols = n > 3 ? (n > 6 ? 3 : 2) : 1, to = R ? i + 1 : L ? i - 1 : D ? i + cols : U ? i - cols : i;
    if (to !== i && to >= 0 && to < n) this.equipTrait(cur.id, cur.options[to].id);
  }

  go() {
    if (this.going) return; this.going = true; this.sfx.play('select');
    const f = this.add.rectangle(0, 0, this.W, this.H, 0xffffff, 0).setOrigin(0, 0).setDepth(100);
    this.tweens.add({ targets: f, alpha: 1, duration: 220, onComplete: () => { Loading.show(); setTimeout(() => this.scene.start(this.st.bot === 'online' ? 'OnlineScene' : 'GameScene'), 80); } });      // (the loading screen paints first: building a match takes a moment, and used to show a half-drawn screen)
  }
  tap(x, y) {
    if (this.going) return;
    if (this.ov) { const o = (this.ov.cardHits || []).concat(this.ov.hits).find((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (o) o.fn(); return; }      // the item list is open: only it listens
    const h = this.hits.find((o) => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h);
    if (h) h.fn();
  }

  drawActor(dt) {
    const flame = Math.floor(this.time.now / 90) % 4;                                  // the bomb's fuse flickers
    for (const h of this.heroes) { h.anim.renderer.itemFrame = flame; h.tex.context.putImageData(h.anim.update(dt, { speed: 0, vy: 0, onGround: true }), 0, 0); h.tex.refresh(); }
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.05); this.acc += dt;
    if (this.acc >= 1 / 30) { this.drawActor(this.acc); this.acc = 0; }
    if (this.going) return;
    const k = this.keys, J = Phaser.Input.Keyboard.JustDown;
    const pm = this.game.pauseMenu;
    if (pm && pm.isOpen) { for (const key of Object.values(k)) J(key); return; }      // the settings are open on top: the lobby keys wait (read and dropped, so they do not fire afterwards)
    if (this.ov && this.ov.group === 'custom') this.previewTick(dt);
    if (this.ov) { if (this.ov.kind === 'traits') this.traitKeys(J, k); else this.itemsKeys(J, k); return; }
    if (J(k.left) || J(k.a)) this.setMap(-1);
    if (J(k.right) || J(k.d)) this.setMap(1);
    if (J(k.up) || J(k.w)) this.setSkin(this.skins[this.ed] - 1);
    if (J(k.down) || J(k.s)) this.setSkin(this.skins[this.ed] + 1);
    if (J(k.tab)) this.pick(1 - this.ed);
    if (J(k.bot)) this.setBot(1);
    if (J(k.item)) this.openItems();
    if (J(k.trait)) this.openTraits();
    J(k.esc);                                                       // (the settings button opens the settings; Esc is only read here so it does not wait around for the item list)
    if (J(k.char)) this.setChar(1);
    if (J(k.enter) || J(k.j) || J(k.x) || J(k.space)) this.go();
  }
}
