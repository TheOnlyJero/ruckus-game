import { UNITS, COMBAT } from '../config.js';
import { ENEMY_TYPES, ENEMY_SHEETS, PER_PLAYER } from './enemies.js';
import { animTimes } from './anim.js';
import { AIS } from './ai.js';
import { itemById } from '../items/items.js';
import { itemFrameTexture } from '../items/Bomb.js';

let UID = 5000;                                   // (fighters count up from 1: enemies never share a uid with one)
const GRAV = 640 * UNITS;
const rnd = (a, b) => a + Math.random() * (b - a);
/** the striking hand on the first frame of the attack animation (sheet pixels, measured from the art): the weapon glint sits there */
const WEAPON_TIP = { goblin: [2, 13], zombie: [50, 32] };

/** build the Phaser animations of one enemy sheet from its JSON (rows, frame counts, per frame delays) once */
export function registerEnemyAnims(scene) {
  for (const k of ENEMY_SHEETS) {
    const j = scene.cache.json.get('en_' + k + '_json'); if (!j) continue;
    for (const [name, a] of Object.entries(j.animations)) {
      const key = `${k}_${name}`; if (scene.anims.exists(key)) continue;
      const frames = []; for (let i = 0; i < a.frames; i++) frames.push({ key: 'en_' + k, frame: a.row * j.columns + i, duration: a.delaysMs[i] });
      scene.anims.create({ key, frames, repeat: a.loop ? -1 : 0 });
    }
  }
}
export { animTimes };

/**
 * One enemy. It is NOT a Fighter: a light sprite with its own tiny physics (the floor is the line `arena.gy`). It looks enough like one (x, y, facing, body box, receive, dead, uid)
 * that bombs, boomerangs, the yo-yo, doors and water (which go through scene.targets) hurt it with no extra code.
 */
export class Enemy {
  constructor(scene, type, x, y, { wave = 1, boss = null, tier = 0, ceil = false, vx = 0, vy = 0 } = {}) {
    const d = this.d = ENEMY_TYPES[type];
    this.scene = scene; this.type = type; this.boss = boss; this.uid = UID++; this.team = -1; this.fname = boss ? boss.name : type.toUpperCase();
    const hpMul = (1 + 0.07 * (wave - 1) * (d.hpScale ?? 1)) * (1 + 0.4 * tier), spMul = Math.min(1.4, 1 + 0.015 * wave), H = scene.horde, many = H && (d.hpScale ?? 1) > 0 ? H.scale(boss ? PER_PLAYER.bossHp : PER_PLAYER.hp) : 1;
    this.hpMax = this.hp = Math.max(1, Math.round((boss ? boss.hp : d.hp) * hpMul * many));
    this.speed = d.speed * spMul * (boss ? boss.speed : 1); this.dmgMul = Math.min(1.6, 1 + 0.02 * wave) * (boss ? boss.dmg : 1) * (H ? H.scale(PER_PLAYER.dmg) : 1);
    this.armor = this.armorBase = boss ? boss.armor : d.armor; this.weight = boss ? boss.weight : d.weight; this.pts = boss ? boss.pts : d.pts; this.sc = boss ? boss.scale : d.scale;
    this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.facing = x < scene.arena.w / 2 ? 1 : -1; this.dead = false; this.dying = false; this.dyingT = 0;
    this.stats = { hits: 0, dealt: 0, taken: 0 }; this._pc = 0; this.stun = 0; this.move = null; this.hitBuf = 0; this.flash = 0;       // (what thorns and the item code expect of a fighter)
    this.hitBy = {}; this.state = 'move'; this.t = 0; this.cd = rnd(0.4, 1.0); this.stunT = 0; this.atk = null; this.struck = false; this.flashT = 0; this.summonT = boss && boss.summon ? boss.summon.every * 0.6 : 99; this.phase = Math.random() * 6.3; this.alt = rnd(60, 105);
    this.ai = d.ai || null; this.s = {}; this.warnT = 0; this.warnMode = 'blink'; this.warnC = 0xffe27a; this.noGrav = false; this.ceil = false; this.hasBomb = false; this.fuse = 0; this.shakeX = 0;
    this.sprite = scene.add.sprite(x, y, 'en_' + d.sheet, 0).setOrigin(d.origin[0], d.origin[1]).setScale(this.sc).setDepth(-0.5);
    if (d.holds) this.held = scene.add.image(0, 0, itemFrameTexture(scene, itemById('bomb') || null, 0).key).setScale(2).setDepth(-0.4).setVisible(false);
    if (ceil) { this.ceil = true; this.noGrav = true; this.sprite.setFlipY(true); }
    this.vx = vx; this.vy = vy;
    this.w = d.w * this.sc; this.h = d.h * this.sc; this.body = { left: 0, right: 0, top: 0, bottom: 0, velocity: { x: 0, y: 0 } };
    this.sync(); this.play(d.walk, true);
    this.tint();
  }
  get percent() { return this._pc; }
  set percent(v) { const dv = v - this._pc; this._pc = v; if (dv > 0) this.hurtBy(dv, null, 0); }      // THORNS adds percent to whoever hit the shield
  setVelocityX(v) { this.vx = v; }
  setVelocityY(v) { this.vy = v; }
  get pctLost() { return 100 * (1 - Math.max(0, this.hp) / this.hpMax); }
  tint() { if (this.boss && this.boss.tint) this.sprite.setTint(this.boss.tint); else this.sprite.clearTint(); }
  play(name, force = false) {
    const key = `${this.d.sheet}_${name}`; if (this.cur === key && !force) return; this.cur = key; this.sprite.anims.timeScale = 1; this.sprite.play(key, !force);
  }
  sync() {
    const hw = this.w / 2; this.body.left = this.x - hw; this.body.right = this.x + hw;
    if (this.ceil) { this.body.top = this.y; this.body.bottom = this.y + this.h; } else { this.body.top = this.y - this.h; this.body.bottom = this.y; }
    this.body.velocity.x = this.vx; this.body.velocity.y = this.vy;
    this.sprite.setPosition(Math.round(this.x + this.shakeX), Math.round(this.y)).setFlipX(this.facing < 0);
    if (this.held) this.syncHeld();
  }
  /** the bomber's bomb: our real bomb item, drawn where the sheet's hands are (bomber.json "hold": frame -> point) */
  holdPos() {
    const j = this.scene.cache.json.get('en_' + this.d.sheet + '_json'), f = this.sprite.frame ? +this.sprite.frame.name : 0, h = j && j.hold && j.hold[f] || [27, 22], fl = this.facing < 0 ? -1 : 1;
    return { x: this.x + (h[0] - this.d.origin[0] * j.frameWidth) * fl * this.sc, y: this.y + (h[1] - this.d.origin[1] * j.frameHeight) * this.sc, ok: !!(j && j.hold && j.hold[f]) };
  }
  /** a point of the art (sheet pixels px, py of the current frame) in the world, following the facing */
  sheetPoint(px, py) {
    const j = this.scene.cache.json.get('en_' + this.d.sheet + '_json'), fl = this.facing < 0 ? -1 : 1;
    return { x: this.x + (px - this.d.origin[0] * j.frameWidth) * fl * this.sc, y: this.y + (py - this.d.origin[1] * j.frameHeight) * this.sc };
  }
  /** where the pupil is right now, in the world (the eyes' lasers come out of it): the sheet JSON's "pupil" maps frame -> point, measured from the art. Follows the facing like holdPos. */
  pupilPos() {
    const j = this.scene.cache.json.get('en_' + this.d.sheet + '_json'), f = this.sprite.frame ? +this.sprite.frame.name : 0, m = j && j.pupil;
    const p = m && (m[f] || m[0]); if (!p) return { x: this.x + (this.facing < 0 ? -1 : 1) * 8, y: this.y - this.h * 0.55 };      // (no map: the old guess)
    return this.sheetPoint(p[0], p[1]);
  }
  /** just above its head (daze stars, the warning "!") */
  headPos() { const b = this.sprite.getBounds(); return { x: this.x, y: this.ceil ? b.bottom + 6 : Math.max(34, b.top - 4) }; }      // (never above y 34, so a high flier's stars stay on screen)
  /** the WARNING FLASH above its head, following it: shown ~0.3-0.5 s before a big attack lands (bomber, bosses) */
  alert() { const sc = this.scene; if (!sc.afx) return; const hp = this.headPos(); sc.afx.play('warning_flash', hp.x, hp.y - 12, { depth: 56, follow: () => (this.dead || this.dying ? null : { x: this.headPos().x, y: this.headPos().y - 12 }) }); }
  syncHeld() {
    const h = this.held, hp = this.holdPos(); if (!this.hasBomb || !hp.ok || this.dying) { h.setVisible(false); return; }
    const it = itemById('bomb'), f = Math.floor(this.scene.time.now / 90) % it.frames.length, t = itemFrameTexture(this.scene, it, f);
    h.setVisible(true).setTexture(t.key).setOrigin(t.ox, t.oy).setPosition(Math.round(hp.x), Math.round(hp.y)).setDepth(this.sprite.depth + 0.01);
    if (this.fuse < 1.5 && Math.floor(this.scene.time.now / 70) % 2) h.setTintFill(0xff5a3c); else h.clearTint();
  }
  get onGround() { return !this.d.fly && !this.noGrav && this.y >= this.scene.nav.floor(this.x, this.y) - 0.5; }      // (the floor is the ground, or the top of a platform it stands on)

  /** damage from a fighter's blow or an item (the same call a Fighter gets: scene.targets). Returns 'hit' or 'none'. */
  receive(hit) {
    if (this.dead || this.dying) return 'none';
    const src = hit.src, dmg = hit.dmg * (src && src.hordePower ? src.hordePower : 1), big = dmg >= this.armor || (this.d.flinchLow && this.pctLost > 65 && dmg >= this.armor * 0.6);
    const dir = hit.dir || 1;
    if (this.ai === 'golem' && this.scene.afx) this.scene.afx.play('metal_glint', this.x - dir * this.w * 0.3 + (Math.random() - 0.5) * 10, this.y - this.h * (0.45 + Math.random() * 0.25), { depth: 46 });      // armour rings: a glint where the blow landed
    this.hurtBy(dmg, src, dir);
    if (this.dying) { this.launch(dir, hit.knock, 1.7); return 'hit'; }
    // knock-back grows as its health goes down, like percent does for a fighter
    const speed = Math.min(COMBAT.knockBase * 14, (COMBAT.knockBase + COMBAT.knockGrowth * this.pctLost * 0.9) * (hit.knock ? hit.knock.mul : 1) / this.weight) * (big ? 1 : 0.3);
    const ang = hit.knock ? hit.knock.angle : 0.5;
    this.vx = dir * Math.cos(ang) * speed; this.vy = this.d.fly ? -Math.sin(ang) * speed * 0.6 : (big ? Math.min(-Math.sin(ang) * speed, -60 * UNITS) : this.vy);
    if (big) { this.state = 'hurt'; this.stunT = 0.25 + speed * 0.0011; this.atk = null; this.struck = false; this.noGrav = false; this.ceil = false; this.sprite.setFlipY(false); this.shakeX = 0; this.sprite.setAngle(0); this.play(this.d.hurt, true); }
    this.facing = -dir;
    return 'hit';
  }
  hurtBy(dmg, src, dir) {
    if (this.dead || this.dying) return;
    this.hp -= dmg; this.flashT = 0.09; this.stats.taken += dmg; this.lastSrc = src || this.lastSrc;
    if (src && src.stats) { /* the caller counts hits and damage dealt on its own */ }
    if (this.hp <= 0) { this.dying = true; this.dyingT = 0; this.state = 'dying'; this.noGrav = false; this.ceil = false; this.sprite.setFlipY(false); this.sprite.setAngle(0); this.shakeX = 0; this.sprite.clearTint(); this.sprite.setAlpha(1); if (this.ai === 'bomber') AIS.bomber.died(this); this.scene.horde.onKill(this, this.lastSrc); }
  }
  /** thrown out of the fight: spinning away */
  launch(dir, knock, mult = 1.6) {
    const ang = knock ? Math.max(0.35, knock.angle) : 0.7, sp = (COMBAT.knockBase * 3.2 + 40) * mult * (knock ? Math.min(1.5, knock.mul) : 1) / Math.sqrt(this.weight);
    this.vx = dir * Math.cos(ang) * sp; this.vy = -Math.sin(ang) * sp; this.spin = dir * (500 + Math.random() * 300); this.sprite.play(`${this.d.sheet}_${this.d.hurt}`);
  }

  update(dt, players) {
    const sc = this.scene, a = sc.arena;
    this.flashT = Math.max(0, this.flashT - dt);
    let dfl = 0;
    if (this.dying) {
      this.dyingT += dt; this.vy += GRAV * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.sprite.angle += (this.spin || 300) * dt;
      if (this.vy > 0 && this.y >= (dfl = sc.nav.floor(this.x, this.y - this.vy * dt))) { this.y = dfl; this.vy *= -0.35; this.vx *= 0.6; if (Math.abs(this.vy) < 40) this.vy = 0; }
      this.sprite.setAlpha(Math.max(0, 1 - Math.max(0, this.dyingT - 0.45) / 0.35));
      this.sync(); this.tintFlash(); if (this.dyingT > 0.8 || this.x < -140 || this.x > a.w + 140 || this.y > a.h + 100) this.dead = true; return;
    }
    this.t += dt; this.cd -= dt; this.phase += dt; if (this.warnT > 0) this.warnT -= dt;
    // who it goes after: the nearest human still in the fight
    let tgt = null, bd = 1e9; for (const p of players) { if (p.dead) continue; const d = Math.abs(p.x - this.x) + Math.abs(p.y - this.y) * 0.5; if (d < bd) { bd = d; tgt = p; } }
    if (this.state === 'hurt') {
      this.stunT -= dt;
      if (this.d.fly) { this.vx *= Math.max(0, 1 - 3 * dt); this.vy *= Math.max(0, 1 - 3 * dt); } else { this.vy += GRAV * dt; if (this.onGround) this.vx *= Math.max(0, 1 - 7 * dt); }
      if (this.ai && AIS[this.ai].hurt) AIS[this.ai].hurt(this, dt);
      if (this.stunT <= 0) { this.dazed = false; this.state = 'move'; this.s = {}; this.warnT = 0; this.atk = null; this.armor = this.armorBase; this.shakeX = 0; this.sprite.setAngle(0).setAlpha(1); this.play(this.d.walk, true); }
    } else if (this.ai) AIS[this.ai].run(this, dt, tgt);
    else if (this.state === 'atk') this.attack(dt, tgt);
    else this.chase(dt, tgt);
    // summoners call help now and then
    const sm = this.boss && this.boss.summon;
    if (sm && this.state !== 'hurt' && (this.summonT -= dt) <= 0) { this.summonT = sm.every; sc.horde.summon(sm.type, sm.n, this); }
    if (this.navT > 0) { this.navT -= dt; if (this.state !== 'hurt' && !this.dying && !(this.onGround && this.vy === 0)) this.vx = this.navVx; else this.navT = 0; }      // a planned leap keeps its sideways speed all the way down (the AIs would otherwise slow it to walking pace and it would miss the platform)
    const py = this.y; this.x += this.vx * dt; this.y += this.vy * dt;
    if (!this.d.fly) { if (this.noGrav) { /* on the ceiling */ } else { const fl = sc.nav.floor(this.x, py); if (this.y >= fl && this.vy >= 0) { this.y = fl; this.vy = 0; } else if (this.state !== 'hurt') this.vy += GRAV * dt; } }      // lands on the ground or a platform top (one-way: it rises through them), walks off an edge and falls
    else { if (this.y > a.gy - 12) { this.y = a.gy - 12; if (this.vy > 0) this.vy = 0; } if (this.y < 18 && this.state !== 'hurt') { this.y = 18; if (this.vy < 0) this.vy = 0; } }      // fliers stay between the ceiling and the floor
    // a stunned one thrown past the edge of the arena is out for good (same rule as a fighter)
    if (this.state === 'hurt' && (this.x < -70 || this.x > a.w + 70 || this.y < -150)) { this.hp = 0; this.dying = true; this.dyingT = 0; this.state = 'dying'; this.spin = 600; this.ringOut = true; sc.horde.onKill(this, this.lastSrc); }
    if (sc.gates) sc.gates.enemy(this);
    this.sync(); this.tintFlash();
  }
  tintFlash() {
    const s = this.sprite;
    if (this.flashT > 0) s.setTintFill(0xffffff);
    else if (this.warnT > 0 && this.warnMode === 'solid') s.setTintFill(this.warnC);                                                                                               // (the new enemies' telegraphs: a steady colour,
    else if (this.warnT > 0 && this.warnMode === 'tint') s.setTint(this.warnC);                                                                                                   //  a tint that keeps its shading,
    else if (this.warnT > 0 && this.warnMode === 'blink' && Math.floor(this.scene.time.now / 60) % 2) s.setTintFill(this.warnC);                                                  //  or a blink)
    else if (this.hasBomb && this.fuse < 1.5 && this.fuse > 0 && Math.floor(this.scene.time.now / 80) % 2) s.setTint(0xff7a6a);                                                  // the bomber about to go off glows
    else if (this.state === 'atk' && this.atk && this.t < this.atk.strike && this.t > this.atk.strike * 0.35 && Math.floor(this.t * 16) % 2) s.setTintFill(this.warnCol());      // TELEGRAPH: it blinks (pale gold, red for a boss) in the second half of its wind-up
    else if (this.boss && this.hp < this.hpMax * 0.4 && Math.floor(this.scene.time.now / 160) % 2) s.setTint(0xff6a6a);                                    // a hurt boss glows angry
    else this.tint();
  }
  warnCol() { return this.boss ? 0xff5a3c : 0xffe27a; }

  chase(dt, tgt) {
    const d = this.d, sc = this.scene;
    if (!tgt) { this.vx *= 0.9; if (!d.fly) this.play(d.idle); return; }
    const dx = tgt.x - this.x, dir = Math.sign(dx) || this.facing;
    this.facing = dir;
    if (d.fly) {
      const hover = Math.min(sc.arena.gy - this.alt, tgt.y - 30 - this.alt * 0.25) + Math.sin(this.phase * 2.2) * 8, side = dx > 0 ? -1 : 1;      // (it rises to the height of a player standing on a platform)
      const wantX = tgt.x + side * 46 * (this.boss ? 1.5 : 1), wantY = hover;
      const k = Math.min(1, dt * 2.6); this.vx += (Math.max(-this.speed, Math.min(this.speed, (wantX - this.x) * 1.6)) - this.vx) * k; this.vy += (Math.max(-this.speed, Math.min(this.speed, (wantY - this.y) * 2)) - this.vy) * k;
      this.play(d.walk);
      if (this.cd <= 0 && Math.abs(dx) < 140 * (this.boss ? 1.3 : 1) && !tgt.dead) this.startAttack(d.atks[0], tgt);
      return;
    }
    const reach = this.d.atks[0].reach * (this.boss ? this.boss.reach : 1), T = sc.nav.goal(this, tgt), md = T.proxy ? Math.sign(T.x - this.x) || dir : dir;      // T: the player, or a waypoint when they stand on another floor
    this.facing = md;
    const near = !T.proxy && Math.abs(dx) < reach * 0.75 && Math.abs(tgt.y - this.y) < 38 * this.sc;
    this.vx = near ? this.vx * Math.max(0, 1 - 12 * dt) : md * this.speed;
    if (T.jump) sc.nav.jump(this, T.jump);
    this.play(near || Math.abs(this.vx) < 4 ? d.idle : d.walk);
    if (this.cd <= 0 && !T.proxy && Math.abs(dx) < reach * 1.05 && Math.abs(tgt.y - this.y) < 44 * this.sc && !tgt.dead) this.startAttack(d.atks[Math.floor(Math.random() * d.atks.length)], tgt);
  }
  startAttack(def, tgt) {
    const tm = animTimes(this.scene, this.d.sheet, def.anim, def.strike);
    this.atk = { def, anim: def.anim, strike: this.d.fly ? tm.strike : tm.strike, total: tm.total, dir: this.facing, tx: tgt.x, ty: tgt.y - 14 };
    this.state = 'atk'; this.t = 0; this.struck = false; this.play(def.anim, true);
    const tip = WEAPON_TIP[this.d.sheet], sc0 = this.scene;
    if (tip && sc0.afx) { const p = this.sheetPoint(tip[0], tip[1]); sc0.afx.play('weapon_glint', p.x, p.y, { depth: 46, flipX: this.facing < 0 }); }      // a glint on the striking hand on the swing's first frame
    if (this.boss) this.alert();
    if (!this.boss || Math.random() < 0.5) this.scene.sfx.play('tell', { x: this.x, vol: this.boss ? 0.9 : 0.35, rate: this.d.fly ? 1.4 : 0.9 });
    if (this.d.fly) { this.vx *= 0.2; this.vy *= 0.2; }
  }
  attack(dt, tgt) {
    const A = this.atk, d = this.d, sc = this.scene;
    if (!A) { this.state = 'move'; return; }
    if (d.fly) {                                                                         // the sting: wind up in place, dart at where the target WAS, then back off
      if (this.t < A.strike) { this.vx *= Math.max(0, 1 - 6 * dt); this.vy *= Math.max(0, 1 - 6 * dt); if (tgt) { A.tx = tgt.x; A.ty = tgt.y - 14; } }
      else {
        if (!this.struck) { this.struck = true; const dx = A.tx - this.x, dy = A.ty - this.y, L = Math.hypot(dx, dy) || 1, sp = 330 * (this.boss ? 0.85 : 1); this.vx = dx / L * sp; this.vy = dy / L * sp; this.facing = Math.sign(dx) || this.facing; this.dartT = 0.2; sc.sfx.play('dive', { x: this.x, vol: 0.5 }); }
        this.dartT -= dt;
        if (this.dartT > 0) { const hitP = sc.horde.enemyTouch(this, A.def.dmg); if (hitP) this.dartT = 0; } else { this.vx *= Math.max(0, 1 - 5 * dt); this.vy -= 40 * dt; }
      }
    } else {
      this.vx *= Math.max(0, 1 - 10 * dt);
      if (!this.struck && this.t >= A.strike) {
        this.struck = true; this.vx = A.dir * (A.def.lunge || 0) * (this.boss ? 1.4 : 1);
        sc.horde.enemyStrike(this, A.def);
      }
    }
    if (this.t >= A.total) { this.state = 'move'; this.atk = null; this.cd = this.d.cd * (this.boss ? 0.6 : 1) * rnd(0.8, 1.25); this.play(d.walk, true); }
  }
  /** it is gone without a kill (a plane that flew out of the arena, a bomber that went off) */
  vanish() { this.dead = true; this.despawn = true; }
  /** a parried plane turns round and flies back, on the player's side now */
  reflect(p) { this.friendly = true; this.owner = p; this.vx = -this.vx; this.facing = -this.facing; this.s.life = 0; }
  destroy() { this.sprite.destroy(); if (this.held) this.held.destroy(); }
}
