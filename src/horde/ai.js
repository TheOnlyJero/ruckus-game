import { UNITS } from '../config.js';
import { itemById } from '../items/items.js';
import { animTimes } from './anim.js';

/**
 * What the second set of enemies DO (enemies.js has their numbers). Each entry is { run(e, dt, tgt), hurt?(e, dt) }:
 *   run runs every frame while the enemy is not stunned. e.s is its own little memory (e.s.mode is the step it is in); a stun clears it, so it starts over from its first step.
 *   Every attack has a TELEGRAPH: e.warnT (seconds left) plus e.warnMode ('blink' / 'solid' / 'tint') and e.warnC (the colour) make it flash; Enemy.tintFlash draws it.
 * All blows to players go through Horde.hurtPlayer, so hitstop, knock-back, blocking and the PARRY (slow-mo, stun, counter) work for every one of them.
 */
const G = 640 * UNITS, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const overlap = (a, b, pad = 2) => !(a.body.left - pad > b.body.right || a.body.right + pad < b.body.left || a.body.top - pad > b.body.bottom || a.body.bottom + pad < b.body.top);

/** play an attack animation stretched so its strike frame lands exactly when the telegraph ends */
function aim(e, name, strikeFrame, tele) {
  const t = animTimes(e.scene, e.d.sheet, name, strikeFrame); e.play(name, true); e.sprite.anims.timeScale = clamp(t.strike / tele, 0.25, 3);
}
const tell = (e, vol = 0.5, rate = 1) => e.scene.sfx.play('tell', { x: e.x, vol: e.boss ? 0.9 : vol, rate });
const warn = (e, t, mode, col) => { e.warnT = t; e.warnMode = mode; e.warnC = col; };
/** the WARNING FLASH over its head, once, on the frame the step's clock passes `at` seconds (the step's clock s.t starts at 0) */
const alertAt = (e, s, dt, at) => { if (s.t >= at && s.t - dt < at) e.alert(); };
/** float toward a point (the same easing the hornet uses) */
function steer(e, wx, wy, sp, dt) { const k = Math.min(1, dt * 2.6); e.vx += (clamp((wx - e.x) * 1.6, -sp, sp) - e.vx) * k; e.vy += (clamp((wy - e.y) * 2, -sp, sp) - e.vy) * k; }
/** it touches a player: that is the hit (each player once per `hit` set) */
function touchHit(e, hit, mul = 1) {
  const H = e.scene.horde; let res = null;
  for (const p of H.bodies || H.humans) {
    if (p.dead || hit[p.uid] || !overlap(e, p, 3)) continue; hit[p.uid] = true;
    res = H.hurtPlayer(e, p, { dmg: mul }, Math.sign(p.x - e.x) || e.facing);
  }
  return res;
}
/** where a ground enemy should walk to reach its target (the target itself, or a waypoint when the target is on another floor): see nav.js */
const goalOf = (e, tgt) => e.scene.nav.goal(e, tgt);
const nearestPlayerY = (e, tgt) => (tgt ? tgt.y : e.scene.arena.gy);

// ------------------------------------------------------------------------------------------------ 1. PAPER AIRPLANE: wobbles at the edge, then zips straight across
const plane = {
  run(e, dt, tgt) {
    const s = e.s, sc = e.scene, Z = sc.zone(tgt ? tgt.x : e.x), H = sc.horde;                    // Z: the stretch of the level it flies in (the whole arena, or on the big level the part around its target)
    if (!s.mode) { s.mode = 'tele'; s.t = 0; s.y0 = e.y; warn(e, 0.4, 'blink', 0xffffff); tell(e, 0.5, 1.7); sc.spark(Math.round(e.x), Math.round(e.y - 6), [[255, 255, 255], [255, 226, 96]], 6);
      const f = e.facing < 0 ? -1 : 1; if (sc.afx) sc.afx.play('dive_warning_streak', e.x + f * 34, e.y - 6, { rot: f > 0 ? Math.PI / 4 : -Math.PI / 4, flipX: f < 0, depth: 44 }); }      // the streak (drawn bottom-left to top-right) turned to point along its flight
    s.t += dt; e.facing = e.vx ? Math.sign(e.vx) : e.facing;
    if (s.mode === 'tele') {                                                                  // TELEGRAPH 0.4 s: it shivers at the edge with a bright flash
      e.vx = 0; e.vy = 0; e.y = s.y0 + Math.sin(s.t * 46) * 2.2; e.x += Math.sin(s.t * 31) * 0.4; e.play('idle');
      if (s.t >= (s.teleT || 0.4)) { s.mode = 'fly'; e.vx = e.facing * e.speed; e.y = s.y0; e.warnT = 0; e.play('move', true); sc.sfx.play('whoosh', { x: e.x, vol: 0.7, rate: 1.5 }); }
      return;
    }
    e.vy = 0; e.y = s.y0; if (s.hitCd > 0) s.hitCd -= dt;
    const g = H.fx, f = Math.sign(e.vx) || 1;                                                  // subtle speed lines trailing behind
    for (let i = 0; i < 3; i++) { const yy = e.y - 7 + (i - 1) * 4, ln = 12 + ((e.t * 90 + i * 17) % 16); g.lineStyle(1, e.friendly ? 0x9af2ff : 0xffffff, 0.22 + 0.1 * (i % 2)); g.lineBetween(e.x - f * 10, yy, e.x - f * (10 + ln), yy); }
    if (e.friendly) {                                                                          // PARRIED: it flies back and hurts the enemies it meets
      for (const o of H.enemies) {
        if (o === e || o.dying || o.dead || o.ai === 'plane' || !overlap(e, o, 1)) continue;
        o.receive({ id: ++sc.bombId + 8000, dmg: 16 * (e.owner && e.owner.hordePower || 1), dir: f, knock: { angle: 0.5, mul: 1.7 }, src: e.owner, melee: true });
        sc.fx('big', Math.round(o.x), Math.round(o.y - o.h / 2), f); sc.spark(Math.round(o.x), Math.round(o.y - o.h / 2), [[255, 255, 255], [120, 230, 255]], 8); sc.hitStop(0.05); sc.sfx.play('hitMed', { x: o.x });
        e.vanish(); return;
      }
    } else {
      for (const p of H.bodies || H.humans) {
        if (p.dead || (s.hitCd > 0) || !overlap(e, p, 2)) continue;
        const res = H.hurtPlayer(e, p, { dmg: 1 }, f);
        if (res === 'parried') e.s.mode = 'fly'; else { sc.spark(Math.round(e.x), Math.round(e.y - 6), [[255, 255, 255], [200, 200, 230]], 8); s.hitCd = 0.7; }      // it survives the hit and flies on
        return;
      }
    }
    if (e.friendly) { if (e.x < Z.x0 - 70 || e.x > Z.x1 + 70) e.vanish(); return; }                       // a parried one is gone once it leaves
    if ((f < 0 && e.x < Z.x0 - 12) || (f > 0 && e.x > Z.x1 + 12)) {                                       // hit the edge: it turns 180 degrees, shivers a moment, and zips back (until it is dealt with)
      if (!sc.big) e.x = f < 0 ? -12 : Z.x1 + 12; e.facing = -f; e.vx = 0; s.mode = 'tele'; s.t = 0; s.teleT = 0.3; e.warnT = 0; warn(e, 0.3, 'blink', 0xffffff); tell(e, 0.35, 1.5);
    }
  },
};

// ------------------------------------------------------------------------------------------------ 2. ANGRY EYEBALL: drifts, stares (flashing), fires a slow laser, recovers
const eye = {
  run(e, dt, tgt) {
    const s = e.s, sc = e.scene, a = sc.arena;
    if (!s.mode) { s.mode = 'drift'; s.t = 0; e.cd = rnd(0.8, 1.6); s.side = Math.random() < 0.5 ? -1 : 1; }
    s.t += dt;
    if (!tgt) { e.vx *= 0.95; e.vy *= 0.95; e.play('move'); return; }
    const dx = tgt.x - e.x;
    if (s.mode === 'drift') {                                                                  // keeps a moderate distance, bobbing
      e.facing = Math.sign(dx) || e.facing;
      if (Math.random() < dt * 0.12) s.side = -s.side;
      let wantX = tgt.x + s.side * (115 + Math.sin(e.phase * 0.9) * 25); if (wantX < 24 || wantX > a.w - 24) { s.side = -s.side; wantX = clamp(wantX, 24, a.w - 24); }
      steer(e, wantX, Math.min(a.gy - e.alt, tgt.y - 30 - e.alt * 0.25) + Math.sin(e.phase * 1.6) * 12, e.speed, dt); e.play('move');
      if (e.cd <= 0 && Math.abs(dx) < 270 && !tgt.dead) { s.mode = 'tele'; s.t = 0; warn(e, 0.5, 'solid', 0xff3030); aim(e, 'attack', 3, 0.5); tell(e, 0.45, 1.3); }
    } else if (s.mode === 'tele') {                                                            // TELEGRAPH 0.5 s: stops, the whole eye flashes red / white, tracking the target
      e.vx *= Math.max(0, 1 - 8 * dt); e.vy *= Math.max(0, 1 - 8 * dt); e.facing = Math.sign(dx) || e.facing;
      e.warnC = Math.floor(s.t * 18) % 2 ? 0xff3030 : 0xffffff;
      const pp = e.pupilPos(), ox = pp.x, oy = pp.y, ax = tgt.x - ox, ay = tgt.y - 14 - oy, L = Math.hypot(ax, ay) || 1;        // the laser comes out of the PUPIL
      sc.horde.fx.lineStyle(1, 0xff5a5a, 0.35 + 0.25 * Math.sin(s.t * 40)); sc.horde.fx.lineBetween(ox, oy, ox + ax / L * 26, oy + ay / L * 26);
      sc.horde.orb('s', ox, oy, s.t / 0.5);                                                    // the charge orb grows on the pupil (4 frames over the telegraph)
      if (s.t >= 0.5) {                                                                        // SHOOT: a slow pixel laser along the aimed line
        const sp = 125; sc.horde.shot({ kind: 'laser', x: ox, y: oy, vx: ax / L * sp, vy: ay / L * sp, owner: e, dmg: 1, life: 4 });
        e.vx -= ax / L * 45; e.vy -= ay / L * 45; e.warnT = 0; s.mode = 'recover'; s.t = 0; sc.sfx.play('dive', { x: e.x, vol: 0.5, rate: 1.7 });
      }
    } else {                                                                                   // RECOVER 0.6 s
      e.vx *= Math.max(0, 1 - 4 * dt); e.vy *= Math.max(0, 1 - 4 * dt);
      if (s.t >= 0.6) { s.mode = 'drift'; s.t = 0; e.cd = rnd(1.4, 2.3); e.play('move', true); }
    }
  },
};

// ------------------------------------------------------------------------------------------------ 3. BIG ANGRY EYEBALL (boss): laser sweep / summon / anger dash, a dizzy pause after each
const eyeboss = {
  run(e, dt, tgt) {
    const s = e.s, sc = e.scene, a = sc.arena, H = sc.horde, fx = H.fx, Z = sc.zone(tgt ? tgt.x : e.x), ZW = Z.x1 - Z.x0, ZC = (Z.x0 + Z.x1) / 2;      // Z: the stretch of the level it fights in
    if (!s.mode) { s.mode = 'drift'; s.t = 0; s.i = 0; e.cd = 1.2; }
    s.t += dt;
    const hover = () => { const wx = tgt ? ZC + (tgt.x - ZC) * 0.45 + Math.sin(e.phase * 0.6) * 50 : ZC; steer(e, wx, 62 + Math.sin(e.phase * 1.3) * 6, e.speed, dt); };
    const cy = e.y - e.h * 0.5;
    switch (s.mode) {
      case 'drift':
        if (tgt) e.facing = Math.sign(tgt.x - e.x) || e.facing; hover(); e.play('move');
        if (e.cd <= 0 && tgt && !tgt.dead) { const k = ['laser', 'summon', 'dash'][s.i++ % 3]; s.mode = k + 'Tele'; s.t = 0; tell(e, 1, 0.7); }
        break;
      case 'laserTele': {                                                                      // lock-on flash 0.7 s, a thin aim line
        e.vx *= 0.9; e.vy *= 0.9; if (tgt) e.facing = Math.sign(tgt.x - e.x) || e.facing; if (s.t < 0.05) { warn(e, 0.7, 'blink', 0xffffff); aim(e, 'attack', 3, 0.7); s.side = Math.random() < 0.5 ? -1 : 1; }
        const px = tgt ? tgt.x : e.x, pp = e.pupilPos(); fx.lineStyle(1, 0xff4040, 0.4 + 0.3 * Math.sin(s.t * 40)); fx.lineBetween(pp.x, pp.y, clamp(px, Z.x0 + 8, Z.x1 - 8), a.gy);
        H.orb('l', pp.x, pp.y, s.t / 0.7);                                                     // the charge orb grows on the pupil
        alertAt(e, s, dt, 0.25);
        if (s.t >= 0.7) { s.x0 = clamp(px + s.side * 200, Z.x0 + 10, Z.x1 - 10); s.x1 = clamp(px - s.side * 200, Z.x0 + 10, Z.x1 - 10); s.mode = 'laserSweep'; s.t = 0; s.hit = {}; e.warnT = 0; sc.cameras.main.shake(900, 0.003); sc.sfx.play('whooshLow', { x: e.x, vol: 1 }); }
        break;
      }
      case 'laserSweep': {                                                                     // a thick beam from the eye to a floor point that sweeps across the stage
        e.vx *= 0.9; e.vy *= 0.9; const T = 1.5, q = Math.min(1, s.t / T), fxp = s.x0 + (s.x1 - s.x0) * q, pp = e.pupilPos(), x0 = pp.x, y0 = pp.y;        // the beam starts at the pupil
        const ang = Math.atan2(a.gy - y0, fxp - x0), x1 = x0 + Math.cos(ang) * 460, y1 = y0 + Math.sin(ang) * 460, ey = Math.min(y1, a.gy + 2), ex = x0 + (x1 - x0) * ((ey - y0) / (y1 - y0 || 1));
        H.beam(x0, y0, Math.atan2(ey - y0, ex - x0), Math.hypot(ex - x0, ey - y0), Math.floor(s.t * 16));      // muzzle + tiled mid + tip (assets/fx/eye)
        for (const p of H.bodies || H.humans) {
          if (p.dead || s.hit[p.uid]) continue; const b = p.body; let on = false;
          for (let i = 0; i <= 48 && !on; i++) { const x = x0 + (ex - x0) * i / 48, y = y0 + (ey - y0) * i / 48; if (x > b.left - 4 && x < b.right + 4 && y > b.top - 4 && y < b.bottom + 4) on = true; }
          if (on) { s.hit[p.uid] = true; H.hurtPlayer(e, p, { dmg: 1.1 }, Math.sign(p.x - e.x) || 1); }
        }
        if (s.t >= T) { s.mode = 'dizzy'; s.t = 0; e.cd = 0; }
        break;
      }
      case 'summonTele':                                                                       // flashes purple, then calls its minions
        e.vx *= 0.9; e.vy *= 0.9; if (s.t < 0.05) warn(e, 0.8, 'blink', 0xb060ff); alertAt(e, s, dt, 0.35);
        if (Math.floor(s.t * 20) % 3 === 0) sc.spark(Math.round(e.x + rnd(-20, 20)), Math.round(cy + rnd(-20, 20)), [[176, 96, 255], [255, 255, 255]], 1);
        if (s.t >= 0.8) { H.summonBoss(e); e.warnT = 0; s.mode = 'dizzy'; s.t = 0; }
        break;
      case 'dashTele': {                                                                       // turns red, drops to the player's height and shakes
        if (s.t < 0.05) { warn(e, 0.6, 'tint', 0xff4a4a); s.dir = tgt ? Math.sign(tgt.x - e.x) || 1 : 1; } alertAt(e, s, dt, 0.15);
        e.facing = s.dir; e.vx *= 0.8; e.vy += ((tgt ? tgt.y - 20 : a.gy - 30) - e.y) * 4 * dt - e.vy * 6 * dt; e.shakeX = Math.round((Math.random() - 0.5) * 5);
        if (s.t >= 0.6) { e.shakeX = 0; e.warnT = 0.5; s.mode = 'dash'; s.t = 0; s.hit = {}; e.vx = s.dir * 400; e.vy = 0; sc.sfx.play('dive', { x: e.x, vol: 1, rate: 0.8 }); sc.cameras.main.shake(260, 0.006); }
        break;
      }
      case 'dash': {                                                                           // straight across the screen
        e.warnMode = 'tint'; e.warnT = 0.2; e.vy *= 0.9; e.facing = s.dir; touchHit(e, s.hit, 1.9);
        if (Math.floor(s.t * 30) !== Math.floor((s.t - dt) * 30)) sc.spark(Math.round(e.x - s.dir * 24), Math.round(cy + rnd(-18, 18)), [[255, 255, 255], [255, 90, 70]], 2);
        if ((s.dir > 0 && e.x > Z.x1 + 90) || (s.dir < 0 && e.x < Z.x0 - 90) || s.t > 2.2) { s.mode = 'return'; s.t = 0; e.warnT = 0; e.vx = 0; }
        break;
      }
      case 'return':                                                                           // sails back in from the far side
        if (s.t < 0.05) { e.x = s.dir > 0 ? Z.x0 - 80 : Z.x1 + 80; e.y = 62; }
        hover(); e.vx = clamp(e.vx, -260, 260); if (Math.abs(e.x - ZC) < ZW * 0.4 || s.t > 1.8) { s.mode = 'dizzy'; s.t = 0; }
        break;
      case 'dizzy':                                                                            // DIZZY 1.0 s: the punish window
        if (s.t < 0.05) e.armor = 4;
        e.vx *= Math.max(0, 1 - 5 * dt); e.vy += (rnd(-1, 1) * 10 + 8 - e.vy) * dt; e.sprite.setAngle(Math.sin(s.t * 16) * 9); e.play('idle');
        if (Math.floor(s.t * 12) % 2 === 0) fx.fillStyle(0xfff0a0, 0.9).fillRect(Math.round(e.x + Math.cos(s.t * 9) * 22), Math.round(e.y - e.h - 2 + Math.sin(s.t * 9) * 4), 2, 2);
        if (s.t >= 1.0) { e.sprite.setAngle(0); e.armor = e.armorBase; s.mode = 'drift'; s.t = 0; e.cd = 0.6; }
        break;
    }
  },
};

// ------------------------------------------------------------------------------------------------ 4. SMALL SPIDER: sprints along the floor (or drops from the ceiling), hop-bites
const spiderS = {
  run(e, dt, tgt) {
    const s = e.s, sc = e.scene;
    if (!s.mode) { s.mode = e.ceil ? 'ceil' : 'run'; e.cd = rnd(0.2, 0.6); }
    if (!tgt) { e.vx *= 0.9; e.play('idle'); return; }
    const dx = tgt.x - e.x, dir = Math.sign(dx) || e.facing;
    if (s.mode === 'ceil') {                                                                   // crawls along the ceiling, drops when it is over the player
      e.facing = dir; e.vx = dir * e.speed * 0.7; e.vy = 0; e.play('move');
      if (Math.abs(dx) < 44 || e.t > 7) { e.ceil = false; e.noGrav = false; e.sprite.setFlipY(false); s.mode = 'run'; e.vx = dir * e.speed * 0.4; e.vy = 30; }
      return;
    }
    if (s.mode === 'run') {
      const T = goalOf(e, tgt), md = T.proxy ? Math.sign(T.x - e.x) || e.facing : dir;
      e.facing = md; e.vx = md * e.speed; e.play('move'); if (T.jump) sc.nav.jump(e, T.jump);
      s.nip = (s.nip || 0) - dt; if (s.nip <= 0 && e.onGround) { if (touchHit(e, {}, 0.7)) s.nip = 0.6; }        // a scuttling nip when it runs into you
      if (e.onGround && !T.proxy && e.cd <= 0 && Math.abs(dx) < 62 && Math.abs(tgt.y - e.y) < 40) { s.mode = 'crouch'; s.t = 0; e.vx = 0; warn(e, 0.2, 'blink', 0xffe27a); aim(e, 'attack', 3, 0.2); }
    } else if (s.mode === 'crouch') {                                                          // tiny telegraph: a crouch and a flash
      s.t += dt; e.vx *= Math.max(0, 1 - 12 * dt);
      if (s.t >= 0.2) { s.mode = 'hop'; s.t = 0; s.hit = {}; e.facing = dir; e.vy = -170; e.vx = dir * 175; sc.sfx.play('whoosh', { x: e.x, vol: 0.3, rate: 1.9 }); }
    } else {
      s.t += dt; touchHit(e, s.hit, 1.5);
      if (s.t > 0.12 && e.onGround) { s.mode = 'run'; e.cd = rnd(0.5, 1.0); e.vx = 0; e.play('move', true); }
    }
  },
};

// ------------------------------------------------------------------------------------------------ 5. BIG SPIDER: stalks, pounces (0.45 s crouch), spits webs from afar
const spiderL = {
  run(e, dt, tgt) {
    const s = e.s, sc = e.scene, H = sc.horde;
    if (!s.mode) { s.mode = 'stalk'; s.far = 0; e.cd = rnd(0.8, 1.6); }
    if (!tgt) { e.vx *= 0.9; e.play('idle'); return; }
    const dx = tgt.x - e.x, dir = Math.sign(dx) || e.facing, ax = Math.abs(dx);
    s.t = (s.t || 0) + dt;
    switch (s.mode) {
      case 'stalk': {
        const T = goalOf(e, tgt), pr = T.proxy, md = pr ? Math.sign(T.x - e.x) || e.facing : dir, walk = pr || ax > 38;
        e.facing = md; e.vx = walk ? md * e.speed : 0; e.play(walk ? 'move' : 'idle'); s.far = ax > 175 ? s.far + dt : 0; if (T.jump) sc.nav.jump(e, T.jump);
        if (e.cd <= 0 && e.onGround && !pr && ax < 150 && ax > 24) { s.mode = 'crouch'; s.t = 0; e.vx = 0; warn(e, 0.45, 'blink', 0xffe27a); aim(e, 'attack', 3, 0.45); tell(e, 0.6, 0.8); }
        else if (e.cd <= 0 && s.far > 1.1) { s.mode = 'spit'; s.t = 0; e.vx = 0; warn(e, 0.5, 'blink', 0x9af27a); aim(e, 'attack', 3, 0.5); tell(e, 0.5, 1.1); }
        break;
      }
      case 'crouch': {                                                                         // a quick twitch, then it leaps at where you stand
        e.vx *= Math.max(0, 1 - 10 * dt); e.facing = dir;
        if (s.t >= 0.45) { const T = 0.55; e.vx = clamp(dx / T, -270, 270); e.vy = -0.5 * G * T; s.mode = 'leap'; s.t = 0; s.hit = {}; e.warnT = 0; sc.sfx.play('dive', { x: e.x, vol: 0.7, rate: 0.9 }); }
        break;
      }
      case 'leap':
        touchHit(e, s.hit, 1.25);
        if (s.t > 0.15 && e.onGround) { s.mode = 'recover'; s.t = 0; e.vx = 0; e.play('idle', true); sc.cameras.main.shake(120, 0.004); sc.sfx.play('land', { x: e.x, vol: 0.6 }); }
        break;
      case 'recover':                                                                          // 0.5 s: wide open
        e.armor = 0; e.vx *= Math.max(0, 1 - 10 * dt);
        if (s.t >= 0.5) { e.armor = e.armorBase; s.mode = 'stalk'; s.t = 0; e.cd = rnd(1.0, 2.0); e.play('move', true); }
        break;
      case 'spit':                                                                             // a slow web glob, lobbed
        e.vx *= Math.max(0, 1 - 10 * dt); e.facing = dir;
        if (s.t >= 0.5) {
          const T = 0.95, ox = e.x + dir * 20, oy = e.y - 22, g = 260; H.shot({ kind: 'web', x: ox, y: oy, vx: (tgt.x - ox) / T, vy: (tgt.y - 14 - oy) / T - 0.5 * g * T, g, owner: e, dmg: 0.4, life: 2.5 });
          sc.sfx.play('whoosh', { x: e.x, vol: 0.6, rate: 0.7 }); s.mode = 'recover'; s.t = 0; e.warnT = 0;
        }
        break;
    }
  },
};

// ------------------------------------------------------------------------------------------------ 6. SLIME: hops toward you; the big one splits in two when it dies (Horde.onKill)
const slime = {
  run(e, dt, tgt) {
    const s = e.s, tiny = e.d.tiny;
    if (!s.mode) { s.mode = e.onGround ? 'wait' : 'air'; s.t = 0; s.w = rnd(0.2, 0.5); s.hit = {}; }
    if (!tgt) { e.vx *= 0.9; e.play('idle'); return; }
    const dir = Math.sign(tgt.x - e.x) || e.facing; s.t += dt;
    if (s.mode === 'wait') {
      e.vx *= Math.max(0, 1 - 12 * dt); e.play('idle');
      if (s.t >= s.w && e.onGround) {
        const T = goalOf(e, tgt), md = T.proxy ? Math.sign(T.x - e.x) || dir : dir;
        e.facing = md; e.vy = -(tiny ? 150 : 185); e.vx = md * e.speed * (tiny ? 1.3 : 1.4); s.mode = 'air'; s.t = 0; s.hit = {}; e.play('move', true);
        if (T.jump) e.scene.nav.jump(e, T.jump);                                              // a planned leap up to the next floor: a big hop instead of the little one
      }
    } else {
      e.facing = Math.sign(e.vx) || e.facing; touchHit(e, s.hit, tiny ? 0.8 : 1);
      if (s.t > 0.12 && e.onGround) { s.mode = 'wait'; s.t = 0; s.w = rnd(0.35, 0.7) * (tiny ? 0.7 : 1); e.vx = 0; }
    }
  },
};

// ------------------------------------------------------------------------------------------------ 7. BOMBER: carries our bomb overhead on a fuse. Runs at you, lobs the bomb, goes off up close, or goes off when the fuse ends / when it dies with a short fuse
function boom(e) {
  const sc = e.scene; if (e.dead) return;
  sc.explode({ x: Math.round(e.x), y: Math.round(e.y - 14), owner: e, kind: 'blast', dmg: 17, radius: 46 });      // the blast hurts players AND other enemies (everything but the bomber itself)
  sc.cameras.main.shake(260, 0.009); sc.match.flash(0.25, 0.1);
  e.hasBomb = false; if (e.held) e.held.setVisible(false); e.vanish();
}
function fuseTick(e, dt) { if (!e.hasBomb) return false; e.fuse -= dt; if (e.fuse <= 0) { boom(e); return true; } return false; }
const bomber = {
  run(e, dt, tgt) {
    const s = e.s, sc = e.scene, H = sc.horde;
    if (!s.mode) { s.mode = 'run'; e.hasBomb = true; if (!e.fuse) e.fuse = 4.6; e.tcd = rnd(0.5, 1.2); }
    if (fuseTick(e, dt)) return;
    e.tcd -= dt;
    if (!tgt) { e.vx *= 0.9; e.play('idle'); return; }
    const dx = tgt.x - e.x, dir = Math.sign(dx) || e.facing, ax = Math.abs(dx), dy = Math.abs(tgt.y - e.y); s.t = (s.t || 0) + dt;
    if (s.mode === 'run') {                                                                     // SPRINT (faster as the fuse burns down)
      const T = goalOf(e, tgt), md = T.proxy ? Math.sign(T.x - e.x) || e.facing : dir;
      e.facing = md; e.vx = md * e.speed * (e.fuse < 2 ? 1.25 : 1); e.play('move'); if (T.jump) sc.nav.jump(e, T.jump);
      if (T.proxy) { /* on its way to another floor: no throwing at a waypoint */ }
      else if (ax < 26 && dy < 46) { s.mode = 'tele'; s.t = 0; e.vx = 0; warn(e, 0.3, 'blink', 0xff5a3c); tell(e, 0.7, 1.4); }
      else if (e.hasBomb && ax >= 85 && ax <= 175 && e.tcd <= 0 && e.fuse > 1.4 && e.onGround) { s.mode = 'throw'; s.t = 0; e.vx = 0; warn(e, 0.32, 'blink', 0xffe27a); aim(e, 'attack', 4, 0.32); tell(e, 0.5, 1.2); }
    } else if (s.mode === 'tele') {                                                             // DETONATE up close: a short flash first
      e.vx *= Math.max(0, 1 - 12 * dt); alertAt(e, s, dt, 0.001); if (s.t >= 0.3) boom(e);
    } else if (s.mode === 'throw') {                                                            // THROW the bomb: the same item the players throw
      e.vx *= Math.max(0, 1 - 10 * dt); e.facing = dir; alertAt(e, s, dt, 0.001);
      if (s.t >= 0.32) {
        const hp = e.holdPos(), T = 0.7, ty = tgt.y - 16, vx = clamp((tgt.x - hp.x) / T, -330, 330), vy = clamp((ty - hp.y) / T - 0.5 * G * T, -420, 40);
        sc.addBomb({ owner: e, x: hp.x, y: hp.y, vx, vy, kind: 'throw', fuse: 1.5, facing: dir, item: itemById('bomb'), scale: 2 });
        sc.sfx.play('whoosh', { x: e.x, vol: 0.7, rate: 1.1 }); e.hasBomb = false; e.warnT = 0; s.mode = 'bare'; s.t = 0;
      }
    } else {                                                                                    // no bomb for a moment: backs off, then lights a new one
      e.facing = dir; e.vx = -dir * e.speed * 0.8; e.play('move');
      if (s.t >= 1.7) { s.mode = 'run'; s.t = 0; e.hasBomb = true; e.fuse = 4.2; e.tcd = rnd(1.2, 2.2); sc.spark(Math.round(e.x), Math.round(e.y - 40), [[255, 226, 96], [255, 140, 50]], 8); sc.sfx.play('tell', { x: e.x, vol: 0.4, rate: 1.6 }); }
    }
  },
  /** knocked away: the fuse keeps burning; bowled into a crowd (or a player) at speed, it goes off */
  hurt(e, dt) {
    if (fuseTick(e, dt)) return;
    if (!e.hasBomb || Math.hypot(e.vx, e.vy) < 150) return;
    const H = e.scene.horde;
    for (const o of H.enemies) if (o !== e && !o.dying && !o.dead && o.ai !== 'plane' && overlap(e, o, 0)) { boom(e); return; }
    for (const p of H.bodies || H.humans) if (!p.dead && overlap(e, p, 0)) { boom(e); return; }
  },
  /** called when it is K.O.'d: a short fuse goes off right there, a long one leaves the live bomb on the floor */
  died(e) {
    if (!e.hasBomb) return;
    const sc = e.scene; e.hasBomb = false; if (e.held) e.held.setVisible(false);
    if (e.fuse < 1.0) sc.explode({ x: Math.round(e.x), y: Math.round(e.y - 14), owner: e, kind: 'blast', dmg: 17, radius: 46 });
    else sc.addBomb({ owner: null, x: e.x, y: e.y - 14, vx: e.vx * 0.3, vy: -120, kind: 'throw', fuse: Math.max(0.6, e.fuse), facing: e.facing, item: itemById('bomb'), scale: 2 });
  },
};

// ------------------------------------------------------------------------------------------------ 8. GOLEM: slow march, a long (0.7 s) wind-up smash, then 0.8 s of being wide open
const golem = {
  run(e, dt, tgt) {
    const s = e.s, sc = e.scene, H = sc.horde;
    if (!s.mode) { s.mode = 'march'; e.cd = rnd(0.8, 1.6); }
    if (!tgt) { e.vx *= 0.9; e.play('idle'); return; }
    const dx = tgt.x - e.x, dir = Math.sign(dx) || e.facing, ax = Math.abs(dx), reach = e.d.atks[0].reach; s.t = (s.t || 0) + dt;
    if (s.mode === 'march') {
      const T = goalOf(e, tgt), md = T.proxy ? Math.sign(T.x - e.x) || e.facing : dir;
      e.facing = md; e.vx = T.proxy || ax > reach * 0.7 ? md * e.speed : e.vx * Math.max(0, 1 - 8 * dt); e.play(Math.abs(e.vx) > 4 ? 'move' : 'idle'); if (T.jump) sc.nav.jump(e, T.jump);
      if (Math.abs(e.vx) > 4 && Math.floor(e.t * 2.2) !== Math.floor((e.t - dt) * 2.2)) { sc.cameras.main.shake(70, 0.0016); sc.sfx.play('land', { x: e.x, vol: 0.3, rate: 0.7 }); }          // heavy footsteps
      if (e.cd <= 0 && !T.proxy && ax < reach && Math.abs(tgt.y - e.y) < 60 && !tgt.dead) { s.mode = 'wind'; s.t = 0; e.vx = 0; warn(e, 0.7, 'blink', 0xff5a3c); aim(e, 'attack', 4, 0.7); tell(e, 1, 0.6); }
    } else if (s.mode === 'wind') {                                                             // TELEGRAPH 0.7 s: both fists up, a strong flash
      e.vx = 0; e.warnC = Math.floor(s.t * 14) % 2 ? 0xff5a3c : 0xffffff;
      if (s.t >= 0.7) { e.warnT = 0; H.enemyStrike(e, e.d.atks[0]); s.mode = 'recover'; s.t = 0; e.armor = 2; }
    } else {                                                                                    // RECOVER 0.8 s: the punish window
      e.vx = 0; if (s.t >= 0.8) { s.mode = 'march'; s.t = 0; e.armor = e.armorBase; e.cd = rnd(1.1, 2.0); e.play('idle', true); }
    }
  },
};

// ------------------------------------------------------------------------------------------------ 9. GHOST: drifts translucent (hits don't flinch it), solidifies to swipe (and can be hurt for real), fades and leaves
const ghost = {
  run(e, dt, tgt) {
    const s = e.s, sc = e.scene, a = sc.arena;
    if (!s.mode) { s.mode = 'drift'; s.t = 0; e.cd = rnd(1.0, 2.0); }
    s.t += dt;
    if (!tgt) { e.vx *= 0.95; e.vy *= 0.95; e.sprite.setAlpha(0.45); e.play('move'); return; }
    const dx = tgt.x - e.x, dy = (tgt.y - 24) - e.y, dir = Math.sign(dx) || e.facing;
    if (s.mode === 'drift') {
      e.facing = dir; e.armor = 99; e.sprite.setAlpha(0.45 + 0.05 * Math.sin(e.phase * 3));
      steer(e, tgt.x + Math.sin(e.phase * 0.8) * 70, tgt.y - 24 + Math.sin(e.phase * 1.7) * 18, e.speed, dt); e.play('move');
      if (e.cd <= 0 && Math.abs(dx) < 90 && Math.abs(dy) < 60 && !tgt.dead) { s.mode = 'solid'; s.t = 0; warn(e, 0.4, 'blink', 0xdff4ff); aim(e, 'attack', 3, 0.4); tell(e, 0.5, 1.5); }
    } else if (s.mode === 'solid') {                                                            // TELEGRAPH 0.4 s: it fades in to full strength, flashing
      e.vx *= Math.max(0, 1 - 8 * dt); e.vy *= Math.max(0, 1 - 8 * dt); e.facing = dir; e.armor = e.armorBase; e.sprite.setAlpha(0.45 + 0.55 * Math.min(1, s.t / 0.4));
      if (s.t >= 0.4) { e.warnT = 0; s.mode = 'swipe'; s.t = 0; e.vx = dir * 190; e.vy = clamp(dy * 3, -90, 90); e.scene.horde.enemyStrike(e, e.d.atks[0]); }
    } else if (s.mode === 'swipe') {
      e.vx *= Math.max(0, 1 - 6 * dt); e.vy *= Math.max(0, 1 - 6 * dt); e.sprite.setAlpha(1); if (s.t >= 0.3) { s.mode = 'fade'; s.t = 0; }
    } else {                                                                                    // fades back out and drifts away
      e.sprite.setAlpha(1 - 0.55 * Math.min(1, s.t / 0.5)); e.armor = s.t > 0.4 ? 99 : e.armorBase;
      e.vx += (-dir * 75 - e.vx) * Math.min(1, dt * 3); e.vy += (-35 - e.vy) * Math.min(1, dt * 3);
      if (s.t >= 1.3) { s.mode = 'drift'; s.t = 0; e.cd = rnd(2.2, 3.4); }
    }
  },
};

export const AIS = { plane, eye, eyeboss, spiderS, spiderL, slime, bomber, golem, ghost };
