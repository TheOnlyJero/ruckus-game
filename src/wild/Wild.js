/**
 * THE WILD DIRECTOR: everything in src/wild hangs off this one object (scene.wild). GameScene, Match and Fighter only call it at a few named moments:
 *   update(rdt, dt)  every frame        bend / struck  a blow on its way / landed        ko, film  a knock-out, the replay        aim, steer  for the bots
 * `full` = the wild things that change the fight (stage events, clashes, ghosts...). Off online (every screen must show the same fight) and with Settings > CHAOS: CALM. What is only for the eye stays on.
 */
import { PLAYER } from '../config.js';
import { pixelText } from '../ui/PixelText.js';
import { prefs } from '../menu/prefs.js';
import { kit, anySeed, seedCode } from './seed.js';
import { tex, texOnce } from './paint.js';
import { Fight, Replay } from './fight.js';
import { Alive } from './alive.js';
import { STAGE_EVENTS, startEvent } from './events.js';
import { MUTATORS, GAMES } from './rules.js';
import { QUIRKS, makeJunk } from './junk.js';
import { power, powerHit } from './powers.js';
import { Wax } from './wax.js';
import { Music } from './music.js';
import { Doodler } from './boss.js';
import { award, count, drawPet, petSeed, rivalLine, rivalResult, say } from './meta.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const MUTANT = { GIANT: { c: 0xffffff, f: (e) => { e.sc *= 1.5; e.w *= 1.5; e.h *= 1.5; e.sprite.setScale(e.sc); e.hp = e.hpMax = Math.round(e.hpMax * 2.2); e.pts *= 3; } }, SPEEDY: { c: 0x8affc8, f: (e) => { e.speed *= 1.7; e.pts *= 2; } }, ANGRY: { c: 0xff8a7a, f: (e) => { e.dmgMul *= 1.6; e.pts *= 2; } }, EXPLOSIVE: { c: 0xffc04a, f: (e) => { e.boomy = true; e.pts *= 2; } }, TINY: { c: 0xb0d0ff, f: (e) => { e.sc *= 0.6; e.w *= 0.6; e.h *= 0.6; e.sprite.setScale(e.sc); e.speed *= 1.9; e.hp = e.hpMax = Math.ceil(e.hpMax * 0.6); } }, RICH: { c: 0xffe45a, f: (e) => { e.pts *= 6; } } };
const PERKS = [['FISTS', 0xff6a5a, 'HIT HARDER', (f) => { f.baseP = (f.baseP || 1) * 1.25; f.hordePower = f.baseP; }], ['LEGS', 0x5ad8ff, 'RUN FASTER', (f) => { f.baseS = (f.baseS || 1) * 1.14; f.hordeSpeed = f.baseS; }], ['SOUP', 0x7ae05a, 'HEAL 70%', (f) => { f.percent = Math.max(0, f.percent - 70); }], ['SPRINGS', 0xb48aff, 'EXTRA JUMP', (f) => { f.skyJumps = (f.skyJumps || 0) + 1; }], ['JUNK', 0xffb03a, 'NEW WEAPON', (f, s) => { f.item = makeJunk(); s.match.refreshItem(f); }], ['HANDS', 0xff8ad8, 'SWING FASTER', (f) => { f.styleSpeed *= 0.85; }]];

export class Wild {
  constructor(scene, { stage, party = null, boss = false, daily = false, rival = null }) {
    const s = this.s = scene; this.stage = stage; this.rival = rival; this.daily = daily; this.full = prefs.chaos !== 'calm' && !s.netSession; this.extras = []; this.wind = 0; this.lowG = 0; this.baseG = 1; this.quirkCd = 0; this.t = 0; this.muts = []; this.evt = null; this.nextEvt = 19; this.toasts = []; this.grav = 1;
    const W = s.wildWorld, k = kit(W ? W.g.seed ^ 0xa11 : anySeed()); this.gameId = party; const G = party && GAMES[party]; this.game = G && G.make ? null : undefined; this.rule = G || null;
    this.fight = new Fight(this); this.alive = new Alive(this); this.replay = !s.netSession && !s.horde && !s.skyforge && !boss && !s.training && s.fighters.length === 2 && this.full ? new Replay(this) : null;
    if (G && G.make) this.game = G.make(this); if (boss) { this.boss = new Doodler(this); s.targetsExtra = this.boss.hands; }
    const n = !W || !this.full || boss ? 0 : party === 'wild' ? 2 : party ? 0 : k.ok(0.6) ? 1 : 0, ids = Object.keys(MUTATORS); while (this.muts.length < n) { const m = k.pick(ids); if (!this.muts.includes(m)) this.muts.push(m); }
    for (const m of this.muts) { const q = MUTATORS[m]; if (q.start) q.start(this); } if (this.garbage) for (const f of s.fighters) { f.item = makeJunk(); s.match.refreshItem(f); } for (const f of s.fighters) this.junk(f); if (prefs.big) this.bigHeads(1.6);
    this.title(W); this.pet = this.makePet(); this.music = s.game.music || (s.game.music = new Music(s.sfx)); this.music.start(W ? W.g.seed : [...String(stage)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) + Math.floor(Math.random() * 5), boss ? 'boss' : 'fight');
    const p = () => { this.music.paused = true; }, r = () => { this.music.paused = false; }; r(); s.events.on('pause', p); s.events.on('resume', r); s.events.once('shutdown', () => { s.events.off('pause', p); s.events.off('resume', r); this.music.stop(); this.extras.length = 0; s.camera.flip = 1; s.wildWorld = null; s.targetsExtra = null; });
    if (W && !boss) { if (count('w_' + W.g.b.id, 1)) { try { const c = JSON.parse(localStorage.getItem('ruckus_counts')) || {}; if (Object.keys(c).filter((q) => q.startsWith('w_')).length >= 5) this.medal('worlds5', s.fighters[0]); } catch (e) { /* fine */ } } }
  }
  /** what is this place called, and what is wrong with it */
  title(W) {
    const s = this.s, V = s.view, o = [], add = (y, t, c, z, sh) => o.push(s.uiAdd.image(V.w / 2, y, pixelText(s, t, c, z, sh)).setOrigin(0.5, 0).setDepth(62)); let y = V.h * 0.44;
    if (this.boss) add(y, 'HIT THE HANDS', [255, 255, 255], 3, 2); else if (this.rule && this.rule.make) { add(y, this.rule.name, [255, 255, 255], 3, 2); add(y + 21, this.rule.text, [0, 180, 255], 1, 1); } else if (W) { add(y, (this.daily ? 'TODAY: ' : '') + W.g.name, [255, 255, 255], 3, 2); add(y + 21, this.muts.length ? this.muts.map((m) => MUTATORS[m].name).join('  -  ') : 'NO STRANGE RULES. FOR ONCE', [0, 180, 255], 2, 1); add(y + 37, `WORLD ${seedCode(W.g.seed)}`, [190, 196, 210], 1, 1); }
    if (this.rival) { add(V.h * 0.6, `${this.rival.name} ${this.rival.epi}`, [255, 84, 56], 2, 2); add(V.h * 0.6 + 16, rivalLine(this.rival), [255, 255, 255], 1, 1); this.say('YOUR RIVAL IS HERE'); } this.intro = o; this.introT = 3;
  }
  bigHeads(k) { for (const f of this.s.fighters) f.animator.renderer.headMul = k; }
  say(t) { say(t, this.s.sfx); }
  warn(t) { const s = this.s; s.match.banner(t, [255, 90, 90], t.length > 20 ? 2 : 3, 1.1, 0.24); s.sfx.play('tell', { vol: 1.3 }); this.say(t); }
  human(f) { return !!f && (f === this.s.fighters[this.s.meIx || 0] || (this.s.two && this.s.fighters.includes(f))); }
  medal(id, f) { if (!this.human(f) || this.s.guest) return; const d = award(id); if (d) this.toast(d[1], d[2]); }
  toast(a, b) { const s = this.s, w = Math.max(a.length * 8, b.length * 4) + 34, x = s.view.w - w - 8, y = s.view.h * 0.3 + this.toasts.length * 32, g = s.uiAdd.graphics().setDepth(94); g.fillStyle(0x08060a).fillRect(x, y, w, 27).fillStyle(0x00b4ff).fillRect(x, y, 3, 27).fillStyle(0xffd23c).fillCircle(x + 16, y + 13, 7).fillStyle(0xffffff).fillRect(x + 13, y + 9, 3, 5); this.toasts.push({ t: 3.2, o: [g, s.uiAdd.image(x + 28, y + 5, pixelText(s, a, [255, 255, 255], 2, 0)).setOrigin(0, 0).setDepth(95), s.uiAdd.image(x + 28, y + 18, pixelText(s, b, [170, 176, 196], 1, 0)).setOrigin(0, 0).setDepth(95)] }); s.sfx.play('shine'); }
  bolt(x, y) { const s = this.s, g = s.add.graphics().setDepth(66), top = s.camera.rect.y - 10; for (const [w, c] of [[6, 0x5ad8ff], [3, 0xffffff]]) { g.lineStyle(w, c, w > 4 ? 0.5 : 1).beginPath().moveTo(x, y); let px = x, py = y; while (py > top) { py -= rnd(12, 26); px += rnd(-14, 14); g.lineTo(px, py); } g.strokePath(); } s.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() }); }
  /** the JUNK-O-MATIC builds something */
  junk(f) { if (this.s.netSession || !f.item || f.item.id !== 'junk' && !(f.item.quirk && f.junky)) return; f.junky = true; f.item = makeJunk(); this.s.match.refreshItem(f); this.s.time.delayedCall(this.t < 1 ? 1900 : 100, () => { if (!f.dead && f.item && f.item.quirk) this.s.popText(f.x, f.y - 44, f.item.name, QUIRKS[f.item.quirk].col); }); }

  // ---------------------------------------------------------------- blows
  bend(f, h) { for (const m of this.muts) if (MUTATORS[m].bend) h = MUTATORS[m].bend(this, f, h); if (this.lowG && h.knock) h = { ...h, knock: { ...h.knock, mul: h.knock.mul * 0.85 } }; return h; }
  /** any blow that did damage (punches and items) */
  struck(v, h) {
    const o = h.src; for (const m of this.muts) if (MUTATORS[m].struck) MUTATORS[m].struck(this, v, o, h); if (!v.puppet) powerHit(this, v, o, h); if (this.game && this.game.hit && o) this.game.hit(o, v); if (!o || this.s.netSession) return;
    const q = o.item && (o.item.quirk ? QUIRKS[o.item.quirk] : o.item.id === 'chicken' ? QUIRKS.HONKING : null); if (q && (!h.melee || (o.move && o.move.special)) && !this.inQuirk) { this.inQuirk = true; q.hit(this, o, v, h.dir || 1); this.inQuirk = false; }
  }
  /** a punch or kick landed (GameScene.resolve) */
  hit(att, vic, px, py, dir, dmg) { this.fight.hit(att, vic, px, py, dir, dmg); const n = att.combo ? att.combo.count : 0; this.alive.cheer(att, vic, n); if (n >= 10) this.medal('combo10', att); if (n >= 30) this.medal('combo30', att); }
  ko(f, ex, ey, fin, by) { this.fight.ko(f, ex, ey, fin); this.alive.roar(); this.alive.scare(ex, ey, 400); if (by && this.human(by) && by !== f) { this.medal('ko1', by); if (f.lastPc !== undefined && f.lastPc < 15) this.medal('zero', by); } if (fin) { this.say('KNOCK OUT'); this.over(f, by); } }
  /** the match is decided */
  over(loser) { const s = this.s, win = s.fighters.find((o) => o !== loser && o.stocks > 0); if (s.two || s.training || s.netSession) return; if (win && this.human(win)) { if (win.stocks >= 3 && !this.game) this.medal('flawless', win); if (this.daily) this.medal('daily', win); if (this.rival) { this.medal('rival', win); if (rivalResult(this.rival, 'l')) { this.medal('retire', win); this.toast(`${this.rival.name} RETIRED`, 'SOMEBODY ELSE IS ALREADY ANGRY'); } } } else { this.medal('loser', loser); if (this.rival) rivalResult(this.rival, 'w'); } }
  film(rdt) { return !!this.replay && this.replay.play(rdt); }

  // ---------------------------------------------------------------- the bots
  aim(me, foe) { return this.game && this.game.aim ? this.game.aim(me, foe) || foe : foe; }
  /** keeps a bot off the holes of a made-up world, and takes it up to a platform when it wants to climb */
  steer(b, me, foe) {
    if (me.wax && !me.dead && me.stun <= 0 && foe && !foe.climb) {      // CRAYON: jump over them to draw round them
      const on = me.body.blocked.down || me.body.touching.down, dx = foe.x - me.x, dy = Math.abs(foe.y - me.y); if (on) me.leap = 0; if (on && me.wax.left >= 1 && !me.move && dy < 24 && Math.abs(dx) > 26 && Math.abs(dx) < 70 && Math.random() < 0.03) { me.leap = Math.sign(dx); b._jump = true; b.jumpUntil = b.t + 0.4; }
      if (me.leap) { b.moveX = me.leap; b._hit = false; b.guardHeld = false; b.jumpHeld = b.t < b.jumpUntil; }
    }
    const s = this.s, W = s.wildWorld; if (!W || me.dead || me.stun > 0) return; const g = me.body.blocked.down || me.body.touching.down, bot = me.body.bottom, d = Math.sign(b.moveX) || me.facing, A = s.arena;
    if (foe && foe.climb && g) { if (Math.abs(foe.x - me.x) < 34 && !(b.t < b.jumpUntil)) { b._jump = true; b.jumpUntil = b.t + 0.35; } b._hit = false; b.moveX = Math.sign(foe.x - me.x) * (Math.abs(foe.x - me.x) > 8 ? 1 : 0.1); }
    if (W.g.shape === 'flat') return; const fl = s.floorAt(me.x + d * 22, bot - 4);
    if (g) { if (fl == null || fl > bot + 90) { const far = s.floorAt(me.x + d * 74, bot - 40); if (far != null && Math.abs(b.moveX) > 0.3) { b._jump = true; b.jumpUntil = b.t + 0.3; b.moveX = d; } else b.moveX = -d * 0.4; } }
    else if (s.floorAt(me.x, bot - 4) == null) { const l = W.g.segs.map((q) => Math.max(q.x0 + 20, Math.min(q.x1 - 20, me.x))).sort((p, q) => Math.abs(p - me.x) - Math.abs(q - me.x))[0]; b.moveX = Math.sign(l - me.x); b.moveY = 0; b._hit = false; b.jumpHeld = true; if (me.body.velocity.y > 60 && bot > A.gy - 20 && me.itemReady && me.item && !me.blastUsed) { b.moveY = -1; b._special = true; } }
  }

  // ---------------------------------------------------------------- the horde
  horde(dt) {
    const s = this.s, H = s.horde; if (!H || s.netSession || !H.enemies) return; if (H.wave >= 10) this.medal('wave10', s.fighters[0]);
    for (const e of H.enemies) {
      if (!e.mut) { e.mut = 'no'; if (this.full && !e.boss && H.wave > 1 && !e.d.split && Math.random() < Math.min(0.32, 0.07 + H.wave * 0.016)) { const k = Object.keys(MUTANT), a = k[Math.floor(Math.random() * k.length)], b = H.wave > 5 && Math.random() < 0.35 ? k[Math.floor(Math.random() * k.length)] : a, l = [...new Set([a, b])]; e.mut = l.join(' '); for (const q of l) MUTANT[q].f(e); e.tint = () => e.sprite.setTint(MUTANT[a].c); e.tint(); e.tag = s.add.image(0, 0, pixelText(s, e.mut, [255, 255, 255], 1, 1)).setDepth(54); } }
      if (e.tag) { if (e.dead || e.dying) { e.tag.destroy(); e.tag = null; if (e.boomy) { const x = Math.round(e.x), y = Math.round(e.y - e.h / 2); s.time.delayedCall(260, () => s.match.state === 'fight' && s.explode({ x, y, owner: null, kind: 'blast', dmg: 9, radius: 38 })); } } else { const p = e.headPos(); e.tag.setPosition(Math.round(p.x), Math.round(p.y - 6)); } }
    }
    for (const f of s.fighters) { if (f.baseP && !(f.powerT > 0)) f.hordePower = f.baseP; if (f.baseS && !(f.speedT > 0)) f.hordeSpeed = f.baseS; }
    if (this.full && H.state === 'breather' && H.wave > 0 && H.wave % 2 === 0 && this.perkW !== H.wave) { this.perkW = H.wave; this.offer(); }
    if (this.perks) { this.perks.t += dt; const g = this.perks.g.clear(); for (const p of this.perks.l) { const y = p.y + 4 * Math.sin(this.perks.t * 3 + p.x); g.fillStyle(p.c, 0.25).fillCircle(p.x, y, 17 + 2 * Math.sin(this.perks.t * 5)).fillStyle(0x08060a).fillCircle(p.x, y, 13).fillStyle(p.c).fillCircle(p.x, y, 11).fillStyle(0xffffff, 0.8).fillCircle(p.x - 4, y - 4, 3); const f = s.fighters.find((q) => !q.dead && Math.abs(q.x - p.x) < 17 && Math.abs(q.y - y) < 40); if (f && this.perks.t > 0.7) { p.fn(f, s); s.popText(f.x, f.y - 46, `${p.n}!`, [255, 255, 255]); s.sfx.play('legendBurst', { x: f.x, vol: 0.6 }); s.vfx('ring', Math.round(p.x), Math.round(y), 1, 70, 1); this.perks.t = 99; break; } } if (this.perks.t > 22) { this.perks.o.forEach((q) => q.destroy()); g.destroy(); this.perks = null; } }
  }
  offer() { const s = this.s, f = s.fighters.find((q) => !q.dead); if (!f || this.perks) return; const l = PERKS.slice().sort(() => Math.random() - 0.5).slice(0, 3), x0 = Math.max(110, Math.min(s.arena.w - 110, f.x)), o = [], y = s.arena.gy - 38; this.perks = { t: 0, g: s.add.graphics().setDepth(5), o, l: l.map(([n, c, txt, fn], i) => { const x = Math.round(x0 + (i - 1) * 74); o.push(s.add.image(x, y - 30, pixelText(s, n, [255, 255, 255], 2, 1)).setDepth(5)); o.push(s.add.image(x, y - 21, pixelText(s, txt, [200, 210, 230], 1, 1)).setDepth(5)); return { x, y, n, c, fn }; }) }; s.match.banner('PICK ONE', [255, 255, 255], 3, 1, 0.3); }

  // ---------------------------------------------------------------- your pet comes along
  makePet() { const s = this.s; if (s.guest || prefs.pet === 'off') return null; const sd = petSeed(); [0, 1, 2, 3].forEach((i) => tex(s, `pet_${i}`, drawPet(sd, i))); return { x: s.fighters[0].x - 30, y: s.arena.gy, vy: 0, t: 0, im: s.add.image(0, 0, 'pet_0').setOrigin(0.5, 28 / 30).setDepth(-0.8) }; }
  petTick(dt) {
    const p = this.pet, s = this.s, f = s.fighters[s.meIx || 0]; if (!p || !f) return; p.t += dt; const off = s.match.state === 'over'; if (off) { p.im.setVisible(false); return; } const tx = f.dead ? p.x : f.x - f.facing * 30, d = tx - p.x, run = Math.abs(d) > 16; if (Math.abs(d) > s.view.w * 0.8) p.x = tx; if (run) p.x += Math.sign(d) * Math.min(Math.abs(d), Math.min(210, 60 + Math.abs(d) * 1.5) * dt); const fl = s.floorAt(p.x, p.y - 6) ?? s.arena.h + 200, want = f.dead ? fl : Math.min(fl, 9999);
    if (p.y < want - 1 || p.vy < 0) { p.vy += 700 * dt; p.y = Math.min(want, p.y + p.vy * dt); if (p.y >= want) p.vy = 0; } else { p.y = want; if (run && Math.random() < dt * 3 || (!f.dead && f.body.bottom < p.y - 36 && Math.random() < dt * 4)) p.vy = -230; if (s.match.state === 'finish' && s.match.winner === f) p.vy = -190; } if (p.y > s.arena.h + 60 && !f.dead) { p.x = f.x; p.y = f.y - 60; p.vy = 0; }
    p.im.setVisible(true).setTexture(run ? `pet_${1 + Math.floor(p.t * 9) % 2}` : Math.sin(p.t * 1.7) > 0.97 ? 'pet_3' : 'pet_0').setPosition(Math.round(p.x), Math.round(p.y)).setFlipX(run ? d < 0 : f.x < p.x); if (f.dead && Math.floor(p.t * 2) % 2) p.im.setTexture('pet_3');
  }

  // ---------------------------------------------------------------- every frame
  update(rdt, dt) {
    const s = this.s, m = s.match, go = m.fighting; this.t += rdt; this.quirkCd = Math.max(0, this.quirkCd - dt); if (this.intro && (this.introT -= rdt) < 0.5) { this.intro.forEach((o) => o.setAlpha(Math.max(0, this.introT * 2))); if (this.introT <= 0) { this.intro.forEach((o) => o.destroy()); this.intro = null; } }
    this.toasts = this.toasts.filter((q) => { q.t -= rdt; if (q.t < 0.4) q.o.forEach((o) => o.setAlpha(q.t * 2.5)); if (q.t > 0) return true; q.o.forEach((o) => o.destroy()); return false; });
    const live = s.fighters.filter((f) => !f.dead), mid = live.length ? live.reduce((n, f) => n + f.x, 0) / live.length : s.arena.w / 2; if (s.wildWorld) s.wildWorld.update(go ? dt : 0, mid - s.arena.w / 2);
    this.fight.update(rdt, dt); this.alive.update(rdt, dt); this.petTick(dt); if (this.replay) this.replay.record(rdt); if (this.boss) this.boss.update(dt);
    for (const f of s.bodies) { if (f.dead || f.puppet) continue; f.lastPc = f.percent; const r = f.animator && f.animator.renderer; if (r) { const v = f.body.velocity.x * f.facing; r.sway = (r.sway || 0) * (1 - Math.min(1, rdt * 9)) + (-Math.max(-300, Math.min(300, v)) * 0.0011 + Math.max(-1, Math.min(1, f.body.velocity.y / 700)) * 0.16) * Math.min(1, rdt * 9); } }
    if (dt > 0) for (const f of s.bodies) if (f.character && f.character.id === 'crayon' && f.animator) { if (!f.wax || f.wax.s !== s) f.wax = new Wax(s, f); f.wax.step(dt, !s.guest); }      // (CRAYON draws: on both sides of the net)
    if (!s.guest && dt > 0) {
      const G = this.lowG || this.baseG; if (G !== this.grav) this.grav = G; if (!s.skyforge && (G !== 1 || this.wasG)) { this.wasG = G !== 1; for (const f of s.bodies) if (!f.puppet && f.body) f.body.setGravityY(PLAYER.gravity * G); }
      for (const f of s.bodies) if (!f.dead) { power(this, f, dt); if (go) for (const q of this.muts) if (MUTATORS[q].step) MUTATORS[q].step(this, f, dt); } if (go) for (const q of this.muts) if (MUTATORS[q].tick) MUTATORS[q].tick(this, dt); if (this.game && go) this.game.update(dt); if (s.horde) this.horde(dt);
      if (this.evt) { if (!this.evt(dt) || m.state === 'over') { this.evt = null; this.nextEvt = this.t + rnd(20, 32); } }
      else if (go && this.full && !s.horde && !s.skyforge && !this.game && !this.boss && !s.training && !this.fight.cl && this.t > this.nextEvt) { const l = STAGE_EVENTS[this.stage]; if (l) this.evt = startEvent(this, l[Math.floor(Math.random() * l.length)]); else this.nextEvt = 1e9; }
      else if (this.full && s.skyforge && s.skyforge.phase === 'clash' && !this.met) { const sc = s.game.sf && s.game.sf.scores; this.clashT = (this.clashT || 0) + dt; if (sc && Math.max(...sc) >= 4 && this.clashT > 9) { this.met = true; this.warn('FINAL ROUND METEORS'); this.evt = startEvent({ s, warn() {}, fight: this.fight, alive: this.alive }, 'volcano'); } }
      if (s.skyforge && s.skyforge.phase !== 'clash') { this.met = false; this.clashT = 0; }
    }
    if (this.game && this.game.puck === undefined && !go && this.game.im && m.state === 'over') this.game.im.setVisible(false);
    const top = live.length ? Math.max(...live.map((f) => f.percent)) : 0, last = !s.horde && s.fighters.length > 1 && s.fighters.some((f) => f.stocks <= 1), M = this.music; M.level = !go ? (m.state === 'intro' ? 1 : 0) : last || top > 140 || this.boss ? 3 : top > 60 || (s.horde && s.horde.wave > 3) ? 2 : 1; M.hurry = last ? 1 : 0; M.duck = m.state === 'finish' ? 0.35 : 1;
  }
  /** a fighter is back in: a new piece of junk */
  back(f) { this.junk(f); if (this.garbage) { f.item = makeJunk(); this.s.match.refreshItem(f); } if (this.muts.includes('heads')) f.animator.renderer.headMul = 1.9; }
}
void texOnce;
