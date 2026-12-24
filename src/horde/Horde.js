import { HpBar } from '../ui/HpBar.js';
import { UNITS } from '../config.js';
import { pixelText } from '../ui/PixelText.js';
import { Enemy, registerEnemyAnims } from './Enemy.js';
import { waveList, ENEMY_TYPES, PER_PLAYER } from './enemies.js';

const WHITE = [244, 246, 250], GOLD = [255, 214, 70], RED = [255, 84, 56], GREY = [190, 196, 210], GREEN = [120, 255, 140];
const SPAWN_VIEW = 310;                     // online, big level: half the width of the widest phone picture, so nobody sees an enemy pop up
const BREATHER = 4.2;                       // seconds of calm between two waves
const KEY = (mode) => `ruckus_horde_${mode}`;      // solo / coop / online: each keeps its own best wave

// pickups: the art in assets/ui/horde (loaded as 'hz_<name>' by GameScene). glint = a metal glint now and then (shiny things)
export const DROPS = {
  heart: { icon: 'hz_heart_pickup', text: 'HEAL!', col: [255, 110, 120] },
  star: { icon: 'hz_orb_power', text: 'POWER!', col: GOLD },
  shield: { icon: 'hz_orb_shield', text: 'SHIELD!', col: [120, 215, 255], glint: true },
  speed: { icon: 'hz_orb_speed', text: 'SPEED!', col: [110, 240, 150] },
  coin: { icon: 'hz_score_coin', text: '', col: GOLD, glint: true, life: 10 },
};
const BUFFS = [['powerT', 'hz_orb_power'], ['speedT', 'hz_orb_speed'], ['invuln', 'hz_orb_shield']];      // active buffs shown as icons under each player's HUD corner

/** a row of single-glyph images (so a score that changes every second never makes a new texture each time) */
class Glyphs {
  constructor(scene, x, y, scale, col, align = 'center', depth = 60) { this.s = scene; this.x = x; this.y = y; this.scale = scale; this.col = col; this.align = align; this.depth = depth; this.pool = []; this.str = null; }
  set(str) {
    if (str === this.str) return; this.str = str;
    const sc = this.scale, adv = 4 * sc, total = str.length * adv - sc, x0 = this.align === 'center' ? Math.round(this.x - total / 2) : this.align === 'right' ? Math.round(this.x - total) : this.x;
    while (this.pool.length < str.length) this.pool.push(this.s.uiAdd.image(0, 0, pixelText(this.s, '0', this.col, sc, 1)).setOrigin(0, 0).setDepth(this.depth));
    this.pool.forEach((im, i) => { if (i < str.length) im.setVisible(true).setTexture(pixelText(this.s, str[i], this.col, sc, 1)).setPosition(x0 + i * adv, this.y); else im.setVisible(false); });
  }
  hide() { this.pool.forEach((im) => im.setVisible(false)); this.str = null; }
}

/**
 * HORDE MODE (solo, or two players on the same screen). Waves of enemies walk and fly in from the sides; you hit them with the normal moves, items and finishers.
 * Everything about the rules is here: the wave list (enemies.js), spawning, the breather between waves, pickups, score, the HUD and the best wave (localStorage).
 * The fight itself (health = percent, stocks, K.O.s, the results screen) is the normal Match; Match.knockOut ends the run when every human is out of stocks.
 */
export class Horde {
  constructor(scene) {
    this.s = scene; this.enemies = []; this.drops = []; this.queue = []; this.wave = 0; this.kos = 0; this.score = 0; this.streak = 0; this.streakT = 0; this.state = 'wait'; this.t = 0; this.spawnT = 0; this.cap = 7; this.over = false; this.bossRef = null;
    this.modeKey = scene.netSession ? 'online' : scene.two ? 'coop' : 'solo'; this.best = this.load(); this.dropId = 0;
    registerEnemyAnims(scene);
    this.bars = scene.add.graphics().setDepth(40); this.gfx = scene.add.graphics().setDepth(41);
    this.shotG = scene.add.graphics().setDepth(43); this.fx = scene.add.graphics().setDepth(44); this.shots = [];      // enemy projectiles (lasers, webs) and the beams / aim lines the enemies draw each frame
    this.stampPool = []; this.stampN = 0; this.bursts = []; this.cyanFx();                                         // the eyes' laser art (assets/fx/eye): pooled images redrawn every frame
    this.buildHud();
  }
  load() { try { return JSON.parse(localStorage.getItem(KEY(this.modeKey))) || { wave: 0, score: 0 }; } catch (e) { return { wave: 0, score: 0 }; } }
  save() { try { const b = this.best; localStorage.setItem(KEY(this.modeKey), JSON.stringify(b)); } catch (e) { /* private mode: no memory */ } }
  get humans() { return this.s.fighters; }
  /** every body a blow can land on or come from: the players and the second twins */
  get bodies() { return this.s.bodies; }
  /** how many people are playing right now (somebody who left an online game does not count) */
  get players() { return Math.max(1, this.humans.filter((p) => !p.gone).length); }
  /** 1 + rate for every player beyond the first (see PER_PLAYER) */
  scale(rate) { return 1 + rate * (this.players - 1); }

  // ---------------------------------------------------------------- HUD
  buildHud() {
    const s = this.s, W = s.view.w;
    this.waveBan = s.uiAdd.image(W / 2, 14, 'hz_wave_banner_small').setScale(2).setDepth(59);                  // the wave label: the small banner at 2x, the flag beside it
    this.waveFlag = s.uiAdd.image(W / 2 - 70, 14, 'hz_wave_flag').setDepth(59);
    this.waveG = new Glyphs(s, W / 2, 9, 2, WHITE, 'center', 60); this.waveG.set('WAVE 1');
    this.kosG = new Glyphs(s, W / 2, 31, 2, WHITE, 'left', 60); this.scoreG = new Glyphs(s, W / 2, 31, 2, GOLD, 'left', 60);
    this.skullI = s.uiAdd.image(0, 36, 'hz_skull').setScale(0.5).setDepth(59); this.coinI = s.uiAdd.image(0, 36, 'hz_score_coin').setScale(0.5).setDepth(59);      // small UI icons (half size)
    this.bestG = new Glyphs(s, W / 2, 46, 1, GREY, 'center', 60);
    this.bossName = s.uiAdd.image(W / 2, 56, pixelText(s, 'BOSS', RED, 2, 1)).setOrigin(0.5, 0).setDepth(61).setVisible(false);
    this.bossBar = s.uiAdd.graphics().setDepth(61);
    this.buffIcons = [];
    this.refreshHud();
  }
  refreshHud() {
    const W = this.s.view.w, kos = `KOS ${this.kos}`, sc = `${this.score}`, wide = (t) => t.length * 8 - 2;
    this.waveG.set(`WAVE ${Math.max(1, this.wave)}`);
    // one row, centred as a whole: [skull] KOS n   score [gem]
    const ic = 12, g1 = 3, g2 = 8, wk = wide(kos), ws = wide(sc), total = ic + g1 + wk + g2 + ws + g1 + ic, x0 = Math.round(W / 2 - total / 2);
    this.skullI.setX(x0 + ic / 2); this.kosG.x = x0 + ic + g1; this.kosG.str = null; this.kosG.set(kos);
    this.scoreG.x = x0 + ic + g1 + wk + g2; this.scoreG.str = null; this.scoreG.set(sc); this.coinI.setX(x0 + total - ic / 2);
    this.bestG.set(this.best.wave ? `BEST WAVE ${this.best.wave}` : 'NO BEST YET');
  }
  /** the "WAVE N" announcement: the medium banner (2x) slides in from the left, holds, slides out to the right */
  waveBanner(n) {
    const s = this.s, W = s.view.w, cy = Math.round(s.view.h * 0.34), str = `WAVE ${n}`, sc = str.length <= 7 ? 4 : 3;
    const ban = s.uiAdd.image(-110, cy, 'hz_wave_banner_medium').setScale(2).setDepth(90), txt = s.uiAdd.image(-110, cy - 2, pixelText(s, str, WHITE, sc, 2)).setDepth(91);
    const o = { x: -110 }, put = () => { ban.setX(Math.round(o.x)); txt.setX(Math.round(o.x) - 1); };
    s.tweens.add({ targets: o, x: W / 2, duration: 320, ease: 'Back.easeOut', onUpdate: put, onComplete: () => {
      put(); s.tweens.add({ targets: o, x: W + 110, delay: 950, duration: 260, ease: 'Quad.easeIn', onUpdate: put, onComplete: () => { ban.destroy(); txt.destroy(); } });
    } });
  }
  /** two stars pop in beside WAVE CLEAR */
  clearStars() {
    const s = this.s, W = s.view.w, cy = Math.round(s.view.h * 0.3);
    for (const dx of [-104, 104]) {
      const st = s.uiAdd.image(Math.round(W / 2 + dx), cy, 'hz_star').setDepth(91).setScale(0);
      s.tweens.add({ targets: st, scale: 2, duration: 260, delay: 120, ease: 'Back.easeOut', onComplete: () => s.tweens.add({ targets: st, alpha: 0, delay: 900, duration: 250, onComplete: () => st.destroy() }) });
    }
  }
  /** the active buffs (POWER, SPEED, SHIELD) as small icons under each player's HUD corner; they blink in their last 2 seconds */
  buffHud() {
    let n = 0; const t = this.s.time.now / 1000;
    this.humans.forEach((p, row) => {
      let col = 0;
      for (const [k, icon] of BUFFS) {
        const left = p[k] || 0; if (p.dead || left <= 0 || (k === 'invuln' && !p.shieldBuff)) continue;
        const im = this.buffIcons[n] || (this.buffIcons[n] = this.s.uiAdd.image(0, 0, icon).setDepth(60).setOrigin(0, 0).setScale(0.5)); n++;
        const h = this.s.match.hud && this.s.match.hud[row]; if (!h) continue; const r = !h.left, small = h.small, py = small ? 5 : 43, pips = h.pips.length;
        const run = (small ? 12 : pips * 11 + 4) + col * 13;                                                       // small 12px icons in the stock-pip row, right after the pips: clear of the % and of the item icon below
        im.setTexture(icon).setScale(0.5).setOrigin(r ? 1 : 0, 0).setPosition(r ? h.x - run : h.x + run, py - 1).setVisible(left > 2 || Math.floor(t * 6) % 2 === 0); col++;
      }
      if (p.shieldBuff && !(p.invuln > 0)) p.shieldBuff = false;
    });
    for (let i = n; i < this.buffIcons.length; i++) this.buffIcons[i].setVisible(false);
  }
  hudTick() {
    const b = this.bossRef, g = this.bossBar; g.clear();
    if (b && !b.dead) {
      if (this.bossHpFor !== b) { this.bossHpFor = b; this.bossHp = new HpBar(this.s, 'boss'); }      // (a fresh bar, and a fresh trail, for every boss)
      const W = this.s.view.w, w = 150, x = Math.round(W / 2 - w / 2), y = 70;
      this.bossName.setVisible(true).setTexture(pixelText(this.s, b.boss.name, RED, 2, 1)).setPosition(W / 2, 56);
      this.bossHp.draw(g, x, y, w, 6, b.hp, b.hpMax);
    } else this.bossName.setVisible(false);
  }

  // ---------------------------------------------------------------- waves
  update(dt, rdt) {
    const s = this.s, m = s.match;
    this.hudTick(); this.fx.clear(); this.stampBegin();
    if (this.state === 'wait') { if (m.fighting) { this.state = 'breather'; this.t = 1.0; this.wave = 0; } else return; }
    // enemies and pickups always move (a K.O. slow-mo is already in dt)
    const players = this.humans;
    for (const e of this.enemies) e.update(dt, players);
    this.separate(dt); this.shotsTick(dt); this.burstsTick(dt); this.dazeTick();
    this.enemies =this.enemies.filter((e) => { if (e.dead) { e.destroy(); return false; } return true; });
    if (!m.fighting) { this.drawBars(); return; }
    this.meleeTick();
    this.dropsTick(dt, rdt);
    this.boostTick(dt); this.buffHud();
    this.streakT -= dt; if (this.streakT <= 0) this.streak = 0;
    if (this.state === 'breather') {
      this.t -= dt;
      if (this.t <= 0) this.startWave();
    } else if (this.state === 'fight') {
      this.spawnT -= dt;
      if (this.queue.length && this.spawnT <= 0 && this.alive() < this.cap) { this.spawnNext(); this.spawnT = this.packNext ? 0.16 : Math.max(0.35, 1.0 - 0.025 * this.wave) * (0.8 + Math.random() * 0.5) / this.scale(PER_PLAYER.spawn); }
      if (!this.queue.length && this.alive() === 0) this.clearWave();
    }
    this.drawBars();
  }
  alive() { return this.enemies.filter((e) => !e.dying).length; }
  startWave() {
    const s = this.s; this.wave++; this.queue = waveList(this.wave, this.scale(PER_PLAYER.count)); this.state = 'fight'; this.spawnT = 0.2;
    this.cap = 6 + Math.min(6, Math.floor(this.wave / 2)) + PER_PLAYER.cap * (this.players - 1);
    const boss = this.queue.find((q) => typeof q === 'object');
    if (boss) { s.match.banner(`BOSS WAVE ${this.wave}`, RED, 5, 1.1, 0.34); s.sfx.play('bossIn'); s.cameras.main.shake(300, 0.006); }
    else { this.waveBanner(this.wave); s.sfx.play('waveStart'); }
    this.refreshHud();
  }
  clearWave() {
    const s = this.s; this.state = 'breather'; this.t = BREATHER;
    const bonus = 100 * this.wave; this.score += bonus; this.bossRef = null; this.shots = [];
    s.match.banner('WAVE CLEAR', GREEN, 4, 1.0, 0.3); s.sfx.play('waveClear'); this.clearStars();
    for (const p of this.humans) if (!p.dead) p.percent = Math.max(0, p.percent - 12);          // a breather heals a little
    const needs = this.humans.some((p) => !p.dead && p.percent > 90);
    const near = () => { const p = this.pickTarget(); return s.big && p ? p.x : s.arena.w / 2; };      // (big level: beside one of the players)
    this.dropAt(near() + (Math.random() - 0.5) * 120, needs ? 'heart' : this.pickKind());
    if (this.wave % 3 === 0) this.dropAt(near() + (Math.random() - 0.5) * 160, this.pickKind());
    for (const p of this.humans) if (p.dead && p.stocks > 0) { /* respawns on its own */ }
    this.refreshHud();
  }
  pickKind() { const r = Math.random(); return r < 0.35 ? 'heart' : r < 0.6 ? 'star' : r < 0.8 ? 'shield' : 'speed'; }

  pickTarget() { const l = this.humans.filter((p) => !p.dead); return l.length ? l[Math.floor(Math.random() * l.length)] : null; }
  /**
   * Where the next enemy comes in: just outside the picture. Small arena: past its left or right edge. Big level: beside a random player, out of his view and, if there is a choice, out of everybody's,
   * never behind the pillar gates. `pad` = how far out of view.
   */
  spawnX(pad) {
    const s = this.s, W = s.arena.w, side = Math.random() < 0.5 ? -1 : 1; if (!s.big) return side < 0 ? -pad : W + pad;
    const r = s.camera.rect, tg = this.pickTarget(), shared = s.camera.mode === 'group', half = shared ? r.w / 2 : s.netSession ? SPAWN_VIEW : s.view.w / 2, mid = shared ? r.x + r.w / 2 : tg ? tg.x : W / 2;
    const ok = [mid + side * (half + pad), mid - side * (half + pad)].filter((x) => x > s.gates.x0 + 10 && x < s.gates.x1 - 10), unseen = ok.filter((x) => shared || this.humans.every((p) => p.dead || Math.abs(p.x - x) > half));
    return unseen[0] ?? ok[0] ?? (mid < W / 2 ? s.gates.x1 - 20 : s.gates.x0 + 20);
  }
  spawnNext() {
    const q = this.queue.shift(), s = this.s, W = s.arena.w, gy = s.arena.gy;
    const x = this.spawnX(22);
    if (typeof q === 'object') {
      const bd = ENEMY_TYPES[q.boss.type], e = new Enemy(s, q.boss.type, this.spawnX(50), bd.fly ? 60 : gy, { wave: this.wave, boss: q.boss, tier: q.tier });
      this.enemies.push(e); this.bossRef = e; s.match.banner(q.boss.name, RED, 3, 1.0, 0.5); return;
    }
    if (q === 'plane') { this.spawnPlane(); this.packNext = this.queue[0] === 'plane'; return; }
    const d = ENEMY_TYPES[q], opt = { wave: this.wave };
    let ex = x, ey = d.fly ? 24 + Math.random() * 50 : gy;
    if (q === 'spider_s' && !s.open && Math.random() < 0.5) { ex = 40 + Math.random() * (W - 80); ey = 6; opt.ceil = true; }      // on a closed stage some of them crawl in along the ceiling
    this.enemies.push(new Enemy(s, q, ex, ey, opt));
    this.packNext = q === 'spider_s' && this.queue[0] === 'spider_s';
  }
  /** a paper plane: out of the screen edge at a player's height, flashes, then zips across */
  spawnPlane(y) {
    const s = this.s, tg = this.pickTarget(), side = Math.random() < 0.5 ? -1 : 1, z = s.zone(tg ? tg.x : s.arena.w / 2);
    const yy = y ?? (tg ? tg.y : s.arena.gy) - 12 + (Math.random() - 0.5) * 16;
    const e = new Enemy(s, 'plane', side < 0 ? z.x0 + 16 : z.x1 - 16, yy, { wave: this.wave }); e.facing = side < 0 ? 1 : -1; this.enemies.push(e); return e;
  }
  summon(type, n, from) {
    const d = ENEMY_TYPES[type];
    if (type === 'plane') { for (let i = 0; i < n; i++) this.spawnPlane(); return; }
    for (let i = 0; i < n; i++) { const e = new Enemy(this.s, type, from.x + (i ? 26 : -26), d.fly ? Math.max(30, from.y - 40) : this.s.arena.gy, { wave: this.wave }); this.enemies.push(e); }
    this.s.spark(Math.round(from.x), Math.round(from.y - 20), [[255, 255, 255], [255, 120, 80]], 10); this.s.sfx.play('tell', { x: from.x, vol: 0.9, rate: 0.7 });
  }
  /** the Big Eye's summon: two small spiders, or one paper plane */
  summonBoss(from) {
    const s = this.s;
    if (Math.random() < 0.6) {
      for (let i = 0; i < 2; i++) { const e = new Enemy(s, 'spider_s', Math.max(20, Math.min(s.arena.w - 20, from.x + (i ? 34 : -34))), 6, { wave: this.wave, ceil: !s.open ? true : false }); if (s.open) { e.y = Math.max(40, from.y); e.vy = 0; } this.enemies.push(e); }
      s.spark(Math.round(from.x), Math.round(from.y - 20), [[176, 96, 255], [255, 255, 255]], 14);
    } else { this.spawnPlane(); s.spark(Math.round(from.x), Math.round(from.y - 20), [[176, 96, 255], [255, 255, 255]], 14); }
    s.sfx.play('tell', { x: from.x, vol: 1, rate: 0.6 });
  }
  /** keep the crowd from stacking on one pixel */
  separate(dt) {
    const L = this.enemies;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (a.dying || b.dying || a.d.fly !== b.d.fly || a.d.noSep || b.d.noSep || a.ceil || b.ceil) continue;
      const min = (a.w + b.w) * 0.45, dx = b.x - a.x; if (Math.abs(dx) >= min || Math.abs(a.y - b.y) > 24) continue;
      const push = (min - Math.abs(dx)) * Math.min(1, dt * 6) * 0.5, d = Math.sign(dx) || (i % 2 ? 1 : -1);
      a.x -= d * push; b.x += d * push;
    }
  }

  // ---------------------------------------------------------------- the player hits enemies
  meleeTick() {
    const s = this.s;
    for (const p of (this.bodies || this.humans)) {
      if (p.dead) continue; const hb = p.hitbox(); if (!hb) continue;
      for (const e of this.enemies) {
        if (e.dying) continue; const b = e.body;
        if (hb.x > b.right || hb.x + hb.w < b.left || hb.y > b.bottom || hb.y + hb.h < b.top) continue;
        if (e.hitBy[p.uid] === p.moveId) continue; e.hitBy[p.uid] = p.moveId;
        this.playerHit(p, e, hb);
      }
    }
  }
  playerHit(p, e, hb) {
    const s = this.s, m = p.move, dir = p.facing, mul = p.combo.damageMul, counter = p.counterT > 0 && !m.grab && !m.special, dmg = m.dmg * mul * p.stat.power * (counter ? 1.5 : 1);
    const wasPct = e.pctLost;
    const res = e.receive({ id: p.moveId, dmg, dir, knock: m.knock, reaction: m.reaction, src: p, melee: true });
    if (res === 'none') return;
    if (counter) { p.counterT = 0; s.popText(p.x, p.y - 34, 'COUNTER!', [255, 110, 90]); }
    p.combo.landed(); p.stats.hits++; p.stats.dealt += dmg; p.stats.maxCombo = Math.max(p.stats.maxCombo, p.combo.count);
    const px = Math.round(dir > 0 ? e.body.left : e.body.right), py = Math.round(hb.y + hb.h / 2), big = m.fx === 'big' || p.combo.count >= 4;
    s.fx(big ? 'big' : m.fx, px, py, dir);
    if (m.dive) { p.setVelocityY(-230 * UNITS); p.endActive(); }
    s.spark(px, py, [[255, 226, 96], [255, 150, 50]], 3 + Math.min(4, p.combo.count));
    const heavy = Math.min(1, p.combo.count / 6 + wasPct / 220 + (m.fx === 'big' ? 0.35 : 0) + (m.shake ? 0.3 : 0));
    s.hitStop(0.03 + 0.06 * heavy); s.cameras.main.shake(70 + 80 * heavy, 0.0015 + 0.005 * heavy); s.sfx.hit(m, { x: px, heavy, combo: p.combo.count });
    const fin = p.isFinisherMove(m);
    if (fin || (p.isHeavyMove(m) && heavy > 0.4)) s.critBurst(px, py, dir, fin);
    if (m.crit) s.spark(px, py, [[255, 226, 96], [255, 255, 255], [63, 209, 198]], 12);
  }

  // ---------------------------------------------------------------- enemies hit the players
  enemyStrike(en, def) {
    const reach = def.reach * (en.boss ? en.boss.reach : 1), dir = en.facing, y0 = en.y - en.h, y1 = en.y, slam = (en.boss && en.boss.slam) || def.slam;
    let x0 = dir > 0 ? en.x - 6 : en.x - reach, x1 = dir > 0 ? en.x + reach : en.x + 6;
    if (slam) { x0 = en.x - reach * 1.5; x1 = en.x + reach * 1.5; this.s.vfx('wave', Math.round(en.x), Math.round(en.y), 1, 2, 0); this.s.cameras.main.shake(en.d.ai === 'golem' ? 340 : 240, en.d.ai === 'golem' ? 0.013 : 0.009); this.s.sfx.play('land', { x: en.x, vol: 1.4 }); }
    else if (en.boss) this.s.sfx.play('whooshLow', { x: en.x, vol: 1 });
    else this.s.sfx.play('whoosh', { x: en.x, rate: 0.8, vol: 0.7 });
    for (const p of (this.bodies || this.humans)) {
      if (p.dead) continue; const b = p.body;
      if (x0 > b.right || x1 < b.left || y0 > b.bottom || y1 < b.top) continue;
      if (slam && Math.abs(b.bottom - this.s.arena.gy) > 14) continue;                    // the brute's shockwave runs along the floor: jump it
      this.hurtPlayer(en, p, def, Math.sign(p.x - en.x) || dir);
    }
  }
  /** a diving hornet: touching a fighter is the hit */
  enemyTouch(en, dmgMul) {
    for (const p of (this.bodies || this.humans)) {
      if (p.dead) continue; const b = p.body, e = en.body;
      if (e.left - 3 > b.right || e.right + 3 < b.left || e.top - 3 > b.bottom || e.bottom + 3 < b.top) continue;
      this.hurtPlayer(en, p, { dmg: dmgMul }, Math.sign(p.x - en.x) || en.facing); return true;
    }
    return false;
  }
  hurtPlayer(en, p, def, dir) {
    const s = this.s, dmg = en.d.dmg * en.dmgMul * (def.dmg || 1);
    const res = p.receive({ id: ++s.bombId + 9000, dmg, dir, knock: { angle: 0.55, mul: en.d.knock * (en.boss ? 1.2 : 1) }, reaction: 'back', src: en, melee: true });
    const px = Math.round(p.x - dir * 6), py = Math.round(p.y - 12);
    if (res === 'hit') {
      en.stats.hits++; en.stats.dealt += dmg; s.spark(px, py, [[255, 90, 70], [255, 226, 96]], 6); s.fx(en.boss ? 'big' : 'small', px, py, dir); s.hitStop(0.05); s.cameras.main.shake(100, 0.004 + (en.boss ? 0.004 : 0)); s.sfx.play(en.boss ? 'hitBig' : 'hitMed', { x: px });
      this.streak = 0;
    } else if (res === 'blocked') { s.fx('block', px, py, dir); s.sfx.play('block', { x: px }); en.vx = -dir * 70; en.cd += 0.35; }
    else if (res === 'parried') { if (en.d.ai === 'plane') { en.reflect(p); this.parryFx(p, dir, px, py); } else this.parryEnemy(en, p, dir, px, py); }
    return res;
  }
  /** a perfect parry on an enemy's blow: it is thrown back and left stunned, you counter with an uppercut (same reward as against a fighter) */
  parryEnemy(en, p, dir, px, py) {
    en.hitBy[p.uid] = -1;
    en.receive({ id: -1, dmg: 14 * (p.hordePower || 1), dir: -dir, knock: { angle: 0.62, mul: 2.2 }, src: p, melee: true });
    if (!en.dying) { en.state = 'hurt'; en.stunT = Math.max(en.stunT, en.boss ? 0.9 : 1.3); en.atk = null; en.s = {}; en.warnT = 0; en.play(en.d.hurt, true); en.dazed = true; }
    p.stats.hits++; p.stats.dealt += 14;
    const mv = p.set.upkick; if (mv) en.hitBy[p.uid] = p.moveId + 1;
    this.parryFx(p, dir, px, py);
  }
  /** the parry's reward: the counter uppercut, a moment of invulnerability, slow-mo, flash and chime */
  parryFx(p, dir, px, py) {
    const s = this.s, mv = p.set.upkick;
    if (mv) { p.move = mv; p.moveT = 0; p.moveSpeed = 1.5; p.moveId++; p.hitBuf = 0; p.lunged = true; p.guarding = false; }
    p.parryOpen = 0; p.invuln = Math.max(p.invuln, 0.5); p.flash = 0.18;
    s.fx('big', px, py, dir); s.spark(px, py, [[255, 255, 255], [90, 240, 255], [255, 226, 96]], 14);
    s.hitStop(0.18); s.cameras.main.shake(220, 0.011); s.sfx.play('block', { x: px, vol: 1.3 }); s.sfx.play('parryChime', { x: px, vol: 1.2 });
    s.match.flash(0.5, 0.16, 0xcff6ff); s.vfx('ring', px, py, dir, 44, 2); s.vfx('ring', px, py, dir, 26, 0); s.match.slow(0.3, 0.34); s.parryPop(p.x, p.y - 30);
    if (s.afx) s.afx.play('parry_ring', px, py, { depth: 48 });
  }

  // ---------------------------------------------------------------- the enemies' projectiles (lasers, webs): a plain list drawn into one Graphics
  shot(o) { this.shots.push({ kind: o.kind, x: o.x, y: o.y, vx: o.vx, vy: o.vy, g: o.g || 0, life: o.life || 3, owner: o.owner, dmg: o.dmg || 1, friendly: false, by: null, age: 0 }); }
  shotsTick(dt) {
    const g = this.shotG, s = this.s, a = s.arena; g.clear();
    for (const sh of this.shots) {
      sh.age += dt; sh.life -= dt; sh.vy += sh.g * dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt;
      if (sh.y > a.gy || sh.x < -30 || sh.x > a.w + 30 || sh.y < -30) { sh.life = 0; if (sh.kind === 'web' && sh.y > a.gy) s.spark(Math.round(sh.x), a.gy - 2, [[235, 255, 235], [150, 230, 140]], 5); if (sh.kind === 'laser' && sh.y > a.gy) this.burst(sh.x, a.gy - 3, sh.friendly); }
      if (sh.life <= 0) continue;
      const L = Math.hypot(sh.vx, sh.vy) || 1, ux = sh.vx / L, uy = sh.vy / L;
      if (sh.kind === 'laser') {                                                                // the eye's laser: the art points right, the bright head sits on (x, y); a parried one turns cyan
        this.stamp(sh.friendly ? 'laser_s_f' : 'laser_s', sh.x, sh.y, { ax: 30, ay: 4.5, rot: Math.atan2(sh.vy, sh.vx), depth: 43.5 });
      } else {
        g.fillStyle(0x2c4a2c, 1).fillCircle(Math.round(sh.x), Math.round(sh.y), 4); g.fillStyle(0xdfffe0, 1).fillCircle(Math.round(sh.x), Math.round(sh.y), 3); g.fillStyle(0x8fe08a, 1).fillRect(Math.round(sh.x) - 1, Math.round(sh.y) - 1, 2, 2);
      }
      if (sh.friendly) {                                                                        // a parried shot hurts the enemies
        for (const e of this.enemies) {
          if (e.dying || e.dead || e === sh.owner && sh.age < 0.2) continue; const b = e.body;
          if (sh.x > b.left - 2 && sh.x < b.right + 2 && sh.y > b.top - 2 && sh.y < b.bottom + 2) { e.receive({ id: ++s.bombId + 8500, dmg: 12 * (sh.by && sh.by.hordePower || 1), dir: Math.sign(sh.vx) || 1, knock: { angle: 0.5, mul: 1.3 }, src: sh.by, melee: true }); s.spark(Math.round(sh.x), Math.round(sh.y), [[255, 255, 255], [120, 230, 255]], 6); if (sh.kind === 'laser') this.burst(sh.x, sh.y, true); sh.life = 0; break; }
        }
        continue;
      }
      for (const p of (this.bodies || this.humans)) {
        if (p.dead) continue; const b = p.body;
        if (sh.x < b.left - 2 || sh.x > b.right + 2 || sh.y < b.top - 2 || sh.y > b.bottom + 2) continue;
        sh.life = 0; const dir = Math.sign(sh.vx) || 1, res = this.hurtPlayer(sh.owner, p, { dmg: sh.dmg }, dir);
        if (sh.kind === 'laser') this.burst(sh.x, sh.y, res === 'parried');
        if (res === 'parried' && s.afx) s.afx.play('parry_ring', sh.x, sh.y, { depth: 48 });
        if (res === 'parried') { sh.life = 3; sh.friendly = true; sh.by = p; sh.vx = -sh.vx; sh.vy = -sh.vy; sh.age = 0; }
        else if (sh.kind === 'web' && res === 'hit') { p.webT = 2.6; s.popText(p.x, p.y - 34, 'WEBBED!', [190, 255, 190]); }
        break;
      }
    }
    this.shots = this.shots.filter((sh) => sh.life > 0);
  }

  // ---------------------------------------------------------------- the eyes' laser art (assets/fx/eye, names in EYE_FX): "stamps" = pooled images that are redrawn every frame, so nothing is left behind when an enemy is stunned or killed
  /** a copy of the laser and the burst in cyan (a parried shot is ours): red and blue/green swapped, so white stays white */
  cyanFx() {
    const tm = this.s.textures;
    for (const n of ['laser_s', 'burst_0', 'burst_1', 'burst_2']) {
      const key = 'eyefx_' + n + '_f'; if (tm.exists(key) || !tm.exists('eyefx_' + n)) continue;
      const img = tm.get('eyefx_' + n).getSourceImage(), t = tm.createCanvas(key, img.width, img.height), c = t.getContext();
      c.drawImage(img, 0, 0); const d = c.getImageData(0, 0, img.width, img.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) { const r = p[i], gr = p[i + 1]; p[i] = gr; p[i + 1] = r; p[i + 2] = r; }
      c.putImageData(d, 0, 0); t.refresh();
    }
  }
  stampBegin() { for (const im of this.stampPool) im.setVisible(false); this.stampN = 0; if (this.stampRec) this.stampRec = []; }
  /** draw one picture this frame. o: ax, ay = the point of the picture that sits on (x, y), in picture pixels (default: its centre pixel)  rot  flipY  crop = only the first `crop` columns  depth */
  stamp(name, x, y, o = {}) {
    const key = 'eyefx_' + name; if (!this.s.textures.exists(key)) return null;
    if (this.stampRec) { const q = {}; for (const [k, v] of Object.entries(o)) q[k] = typeof v === 'number' ? Math.round(v * 1000) / 1000 : v; this.stampRec.push([name, Math.round(x * 10) / 10, Math.round(y * 10) / 10, q]); }      // (online host: the guests draw it too)
    let im = this.stampPool[this.stampN++]; if (!im) { im = this.s.add.image(0, 0, key); this.stampPool.push(im); }
    im.setTexture(key); const w = im.width, h = im.height, rot = o.rot || 0;
    im.setOrigin((o.ax ?? Math.floor(w / 2)) / w, (o.ay ?? Math.floor(h / 2)) / h).setRotation(rot).setFlipY(!!o.flipY).setDepth(o.depth || 45).setVisible(true);
    im.setPosition(rot ? x : Math.round(x), rot ? y : Math.round(y));
    if (o.crop) im.setCrop(0, 0, o.crop, h); else im.setCrop();
    return im;
  }
  /** DAZE STARS over a stunned enemy: one knocked silly by a parry (until it recovers), and the Big Eye in its dizzy pause */
  dazeTick() {
    const af = this.s.afx; if (!af) return;
    for (const e of this.enemies) {
      if (e.dying || e.dead) continue;
      if ((e.dazed && e.state === 'hurt') || (e.ai === 'eyeboss' && e.s.mode === 'dizzy')) { const h = e.headPos(); af.hold(e, 'daze_stars', h.x, h.y - 8, { depth: 55 }); }
    }
  }
  /** the hit / parry flash: 3 frames of 70 ms (cyan when it is ours) */
  burst(x, y, friendly = false) { this.bursts.push({ x: Math.round(x), y: Math.round(y), t: 0, f: friendly }); }
  burstsTick(dt) {
    for (const b of this.bursts) { b.t += dt; const i = Math.floor(b.t / 0.07); if (i < 3) this.stamp('burst_' + i + (b.f ? '_f' : ''), b.x, b.y, { depth: 46 }); }
    this.bursts = this.bursts.filter((b) => b.t < 0.21);
  }
  /** the charge orb that grows on the pupil before a shot: size 's' (small eye) or 'l' (big eye), q = 0..1 of the telegraph */
  orb(size, x, y, q) { this.stamp(`orb_${size}_${Math.min(3, Math.floor(q * 4))}`, x, y, { depth: 45 }); }
  /** the big eye's beam: the muzzle flare sits on (x0, y0), the mid tiles repeat along the line (they are 45 px wide, 44 apart so the seams overlap), the tip is at the far end.
   *  `flick` (a counter) swaps the side the little arcs are on from tile to tile, so it crackles. */
  beam(x0, y0, ang, len, flick = 0) {
    const MUA = 6, TIPA = 26, start = 32 - MUA - 1, end = Math.max(start, len - TIPA + 1), c = Math.cos(ang), n = Math.sin(ang);
    this.stamp('beam_muzzle', x0, y0, { ax: MUA, ay: 12.5, rot: ang, depth: 44.2 });
    let k = 0;
    for (let d = start; d < end; d += 44, k++) this.stamp('beam_mid', x0 + c * d, y0 + n * d, { ax: 0, ay: 10.5, rot: ang, flipY: (k + flick) & 1, crop: Math.min(45, Math.ceil(end - d + 1)), depth: 44.1 });
    const td = Math.max(0, len - TIPA); this.stamp('beam_tip', x0 + c * td, y0 + n * td, { ax: 0, ay: 12.5, rot: ang, depth: 44.3 });
  }

  // ---------------------------------------------------------------- kills, score, pickups
  onKill(en, src) {
    const s = this.s; if (en.d.split) this.splitSlime(en);
    this.kos++; this.streak++; this.streakT = 4;
    const mult = 1 + 0.25 * Math.min(8, Math.floor(this.streak / 3)), pts = Math.round(en.pts * mult * (en.ringOut ? 1.5 : 1)); this.score += pts;
    const x = Math.round(en.x), y = Math.round(en.y - en.h / 2);
    s.sfx.play('enemyDie', { x }); s.spark(x, y, en.boss ? [[255, 255, 255], [255, 210, 60], [255, 90, 60]] : [[255, 255, 255], [255, 226, 96], [200, 80, 60]], en.boss ? 30 : 10);
    s.popText(x, y - 14, String(pts), GOLD);
    if (src && src.stats) src.stats.dealt = src.stats.dealt || 0;
    if (en.boss) {
      s.match.banner('BOSS DOWN!', GOLD, 5, 1.0, 0.34); s.match.flash(0.7, 0.25); s.match.slow(0.25, 0.9); s.cameras.main.shake(400, 0.012); s.hitStop(0.15);
      this.dropAt(x - 14, 'heart'); this.dropAt(x + 14, Math.random() < 0.5 ? 'star' : 'shield'); this.score += 100;
      for (const dx of [-30, 0, 30]) this.dropAt(x + dx, 'coin');
    } else if (Math.random() < (en.type === 'zombie' ? 0.16 : 0.07)) this.dropAt(x, this.pickKind());
    else if (Math.random() < 0.15) this.dropAt(x, 'coin');                                   // the SCORE drop
    this.refreshHud();
  }
  /** a big slime bursts into two tiny ones that fly apart */
  splitSlime(en) {
    for (const dir of [-1, 1]) { const e = new Enemy(this.s, en.d.split, en.x + dir * 6, Math.min(en.y, this.s.arena.gy), { wave: this.wave, vx: dir * 80, vy: -175 }); e.facing = dir; this.enemies.push(e); }
    this.s.spark(Math.round(en.x), Math.round(en.y - 14), [[160, 255, 120], [255, 255, 255]], 10);
  }
  dropAt(x, kind) {
    const s = this.s, d = DROPS[kind], img = s.add.image(Math.round(x), Math.round(s.arena.gy - 60), d.icon).setDepth(30);
    this.drops.push({ id: ++this.dropId, img, kind, x: Math.max(14, Math.min(s.arena.w - 14, x)), y: s.arena.gy - 60, vy: -80, t: 0, life: d.life || 14 });
  }
  dropsTick(dt, rdt) {
    const gy = this.s.arena.gy;
    for (const d of this.drops) {
      d.t += rdt; d.life -= rdt; d.vy += 420 * dt; d.y += d.vy * dt; if (d.y > gy - 22) { d.y = gy - 22; d.vy = d.vy > 60 ? -d.vy * 0.35 : 0; }
      const bob = d.vy === 0 ? -(Math.sin(d.t * 4) * 0.5 + 0.5) * 3 : 0, fade = d.life < 3 ? (Math.floor(d.life * 8) % 2 ? 0.35 : 1) : 1; d.img.setPosition(Math.round(d.x), Math.round(d.y + bob)).setAlpha(fade);
      const af = this.s.afx, dd = DROPS[d.kind];
      if (af) {
        const sp = af.hold(d, 'pickup_sparkles', d.x, d.y + bob, { depth: 29 }); if (sp) sp.setAlpha(fade);                         // sparkles around it while it lies there
        if (dd.glint) af.hold(d, 'metal_glint', d.x + 5, d.y + bob - 6, { depth: 31, blink: true });                               // shiny ones glint now and then
      }
      for (const p of this.humans) {
        if (p.dead || d.taken) continue; const b = p.body;
        if (d.x > b.left - 8 && d.x < b.right + 8 && d.y > b.top - 8 && d.y < b.bottom + 8) { d.taken = true; this.collect(p, d.kind); }
      }
    }
    this.drops = this.drops.filter((d) => { if (d.taken || d.life <= 0) { d.img.destroy(); return false; } return true; });
  }
  collect(p, kind) {
    const s = this.s, d = DROPS[kind];
    let text = d.text;
    if (kind === 'heart') p.percent = Math.max(0, p.percent - 35);
    else if (kind === 'star') { p.hordePower = 1.6; p.powerT = 14; }
    else if (kind === 'shield') { p.invuln = Math.max(p.invuln, 6); p.shieldBuff = true; }
    else if (kind === 'speed') { p.hordeSpeed = 1.35; p.speedT = 12; }
    else if (kind === 'coin') { const pts = 25 + 5 * this.wave; this.score += pts; text = '+' + pts; this.refreshHud(); }
    if (s.afx) s.afx.play('pickup_sparkles', p.x, p.y - 10, { depth: 47 });                                                          // a little burst on collect
    s.sfx.play('pickup', { x: p.x }); s.popText(p.x, p.y - 34, text, d.col); s.spark(Math.round(p.x), Math.round(p.y - 10), [[255, 255, 255], d.col], 10);
  }
  /** the POWER boost: a gold ring while it lasts */
  boostTick(dt) {
    const g = this.gfx; g.clear(); const t = this.s.time.now / 1000;
    for (const p of this.humans) {
      if (p.webT > 0) { p.webT -= dt; if (!p.dead && Math.floor(t * 8) % 2) { g.fillStyle(0xdfffe0, 0.8).fillRect(Math.round(p.x - 8), Math.round(p.y - 2), 16, 1); g.fillStyle(0xdfffe0, 0.6).fillRect(Math.round(p.x - 6), Math.round(p.y - 5), 12, 1); } }
      if (p.speedT > 0) {                                                                         // SPEED: faster running, a few green streaks behind
        p.speedT -= dt; if (p.speedT <= 0) p.hordeSpeed = 1;
        const vx = p.body ? p.body.velocity.x : 0;
        if (!p.dead && Math.abs(vx) > 40) for (let i = 0; i < 3; i++) { const yy = Math.round(p.y - 14 + i * 9), f = Math.sign(vx), ln = 6 + ((t * 70 + i * 13) % 8); g.lineStyle(1, 0x6ef096, 0.7); g.lineBetween(p.x - f * 8, yy, p.x - f * (8 + ln), yy); }
      }
      if (p.powerT > 0) {
        p.powerT -= dt; if (p.powerT <= 0) p.hordePower = 1;
        if (!p.dead && (p.powerT > 3 || Math.floor(p.powerT * 6) % 2)) { g.lineStyle(1, 0xffd23c, 0.55 + 0.25 * Math.sin(t * 10)); g.strokeEllipse(p.x, p.y + 2, 30, 46); g.fillStyle(0xffd23c, 0.9).fillRect(Math.round(p.x + Math.cos(t * 6) * 15), Math.round(p.y - 8 + Math.sin(t * 6) * 22), 2, 2); }
      }
    }
  }
  drawBars() {
    const g = this.bars; g.clear();
    for (const e of this.enemies) {
      if (e.dying || e.boss || e.hp >= e.hpMax && !(e.hpBar && e.hpBar.trail > e.hp / e.hpMax + 0.003)) continue;
      const w = Math.max(18, Math.min(44, Math.round(e.w * 0.5))), x = Math.round(e.x - w / 2), y = Math.round(e.y - e.h - 6) + (e.ceil ? e.h + 12 : 0);
      (e.hpBar || (e.hpBar = new HpBar(this.s, 'enemy'))).draw(g, x, y, w, 3, e.hp, e.hpMax);
    }
  }

  // ---------------------------------------------------------------- the end
  /** every human is out of stocks (called by Match.knockOut): fill in the results screen and remember the best run */
  onOver() {
    if (this.over) return; this.over = true;
    const m = this.s.match, wave = Math.max(1, this.wave), newBest = wave > this.best.wave || (wave === this.best.wave && this.score > this.best.score);
    if (newBest) { this.best = { wave, score: this.score }; this.save(); }
    m.titleText = 'HORDE'; m.rankText = String(wave); m.winLabel = newBest ? `NEW BEST WAVE ${wave}` : `BEST WAVE ${this.best.wave}`;
    m.statLines = [`WAVE ${wave}`, `KOS ${this.kos}`, `SCORE ${this.score}`, `BEST WAVE ${this.best.wave}`];
    m.statIcons = ['hz_wave_flag', 'hz_skull', 'hz_score_coin', 'hz_best_wave_crown'];                         // (Victory draws them beside the lines)
    this.queue = []; this.bossRef = null;
  }
}
