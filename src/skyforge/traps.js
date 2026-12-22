import { key } from './stage.js';
import { grounded } from './gear.js';

/**
 * SKYFORGE traps, hazards, turrets and launchers. Same shape as gear.js.
 * What a trap does to a fighter is a number of seconds on the fighter: holdT (cannot walk or jump), boxT (cannot do anything), glueT (slow, no jump), dizzyT (controls backwards),
 * flungT (thrown: nothing slows him sideways). Fighter.step reads them; statuses() below draws them.
 */
const INK = 0x0a060e, WHITE = 0xffffff;
const hit = (b, r, pad = 0) => b.right > r.x - pad && b.left < r.x + r.w + pad && b.bottom > r.y - pad && b.top < r.y + r.h + pad;
const stands = (f, r) => grounded(f) && Math.abs(f.body.bottom - r.y) < 4 && f.body.right > r.x && f.body.left < r.x + r.w;
const fighters = (W) => W.s.fighters.filter((f) => !f.dead);
const foes = (W, o) => fighters(W).filter((f) => f.slot !== o.r.owner);
const midY = (f) => (f.body.top + f.body.bottom) / 2;
const ready = (o, f, t) => { if ((o.seen[f.uid] || 0) > o.t) return false; o.seen[f.uid] = o.t + t; return true; };
const spark = (W, x, y, cols, n) => W.s.spark(Math.round(x), Math.round(y), cols, n);
const sound = (W, name, x, rate = 1, vol = 1) => W.s.sfx.play(name, { x, rate, vol });
const nearest = (l, x, y) => l.reduce((a, f) => { const d = Math.hypot(f.x - x, midY(f) - y); return !a || d < a.d ? { f, d } : a; }, null);
/** hold a creature where it is (glue, bear trap) */
const pin = (e, x) => { e.x = x; e.vx = 0; e.sync(); };
const creature = (W, f) => !W.s.fighters.includes(f);
/** the lowest a falling column at x gets before something that does not burn stops it */
const floorUnder = (W, x, y) => W.sf.land.concat(W.list.filter((q) => !q.broken && (q.p.id === 'stone' || q.p.id === 'floater')).map((q) => q.r)).reduce((m, r) => (x > r.x && x < r.x + r.w && r.y >= y && r.y < m ? r.y : m), W.s.arena.h + 40);
const between = (ax, ay, bx, by, b) => { for (let i = 0; i <= 24; i++) { const x = ax + (bx - ax) * i / 24, y = ay + (by - ay) * i / 24; if (x > b.left && x < b.right && y > b.top && y < b.bottom) return true; } const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 6); for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n; if (x > b.left - 2 && x < b.right + 2 && y > b.top && y < b.bottom) return true; } return false; };
/** the two launch speeds of the catapult, by rotation */
export const LAUNCH = [[380, -600], [600, -520], [-600, -520], [-380, -600]];
/** what the alarm bell can set off, and how long their warning still is */
export const TURRETS = { dart: 0, cannon: 0.45, laser: 0.75, bombs: 0.35, slimegun: 0, bubblegun: 0, freeze: 0, harpoon: 0, chickengun: 0, confetti: 0, echo: 0 };

export const TRAPS = {
  banana: {
    make(o) { o.vx = 0; o.vy = 0; },
    strike(o, p, W) { o.vx = p.facing * 260; o.vy = -110; sound(W, 'whoosh', o.cx, 1.6, 0.6); },
    run(o, dt, W) {
      const floor = W.sf.nav.floor(o.cx, o.r.y + o.r.h - 3), air = o.r.y + o.r.h < floor - 0.5 || o.vy < 0;
      if (air || o.vx) {
        if (air) o.vy += 700 * dt; const dy = air ? Math.min(o.vy * dt, o.vy > 0 ? floor - o.r.y - o.r.h : 1e9) : 0; W.carry(o, o.vx * dt, dy);
        if (!air) { o.vy = 0; o.vx *= Math.max(0, 1 - 2.2 * dt); if (Math.abs(o.vx) < 8) o.vx = 0; }
        if (o.r.y > W.s.arena.h) { W.breakPart(o); return; }
      }
      for (const f of fighters(W)) {
        if (!hit(f.body, { x: o.r.x + 5, y: o.r.y + 5, w: o.r.w - 10, h: o.r.h - 5 }) || f.invuln > 0 || !(Math.abs(f.body.velocity.x) > 25 || f.body.velocity.y > 60) || !ready(o, f, 1.3)) continue;
        const d = Math.sign(f.body.velocity.x) || f.facing || 1; f.setVelocity(d * 240, -170); f.stun = 0.7; f.move = null; f.jumpAge = -1; W.touch(o, f); o.vx = -d * 70; sound(W, 'jump', f.x, 0.5, 1.2); W.s.popText(f.x, f.body.top - 6, 'SLIP!', [255, 214, 70]);
      }
    },
  },
  glove: {
    make(o) { o.out = 0; o.cool = 0; },
    run(o, dt, W) {
      const [dx, dy] = o.dir, L = 34, r = o.r, z = dx ? { x: dx > 0 ? r.x + r.w - 6 : r.x + 6 - L, y: r.y + 3, w: L, h: r.h - 6 } : { x: r.x + 3, y: dy > 0 ? r.y + r.h - 6 : r.y + 6 - L, w: r.w - 6, h: L };
      o.cool -= dt; o.out = Math.max(0, o.out - dt * 2.6);
      if (o.cool <= 0 && W.bodies().some((f) => hit(f.body, z))) {
        o.cool = 1.8; o.out = 1; sound(W, 'whoosh', o.cx, 0.7, 1.1);
        for (const f of W.bodies()) {
          if (!hit(f.body, z)) continue;
          if (dy < 0) { W.hurt(o, f, { dmg: 3, mul: 0.4, angle: 1.4, dir: Math.sign(f.x - o.cx) || 1, all: true }); if (f.setVelocityY) { f.setVelocityY(-620); f.jumpAge = -3; f.stun = 0; f.airJumps = Math.max(f.airJumps || 0, 1); } } else W.hurt(o, f, { dmg: 8, mul: 1.7, angle: dy > 0 ? -0.6 : 0.45, dir: dx || Math.sign(f.x - o.cx) || 1, all: true, min: 360 });
        }
      }
      const ext = Math.round(Math.sin(Math.min(1, o.out) * Math.PI / 2) * 30); o.img.setPosition(o.cx + dx * ext, o.cy + dy * ext);
      for (let i = 4; i < ext; i += 6) W.g.fillStyle(INK, 1).fillRect(Math.round(o.cx + dx * i) - 2, Math.round(o.cy + dy * i) - 2, dx ? 3 : 8, dy ? 3 : 8);
    },
  },
  bear: {
    make(o) { o.shut = 0; o.who = null; },
    strike(o, p, W) { if (o.who && p !== o.who) { o.who.holdT = 0; o.who = null; o.shut = 2; sound(W, 'block', o.cx, 1.3); } },
    run(o, dt, W) {
      if (o.shut > 0) {
        o.shut -= dt; if (o.who && creature(W, o.who)) pin(o.who, o.cx); if (o.who && o.shut < 2.5) o.who = null; if (o.shut <= 0) o.img.setTexture(key('traps/bear')); return;
      }
      const f = W.bodies().find((q) => hit(q.body, { x: o.r.x + 4, y: o.r.y + 4, w: o.r.w - 8, h: o.r.h - 4 }) && !(q.invuln > 0)); if (!f) return;
      o.shut = 4; o.who = f; o.img.setTexture(key('traps/bear_shut')); sound(W, 'block', o.cx, 0.6, 1.3); W.touch(o, f);
      W.hurt(o, f, { dmg: 4, mul: 0.05, angle: 1.5, dir: 1, all: true }); if (creature(W, f)) pin(f, o.cx); else { f.stun = 0; f.holdT = 1.5; f.body.reset(o.cx, f.y); f.setVelocity(0, 0); }
    },
  },
  glue: {
    run(o, dt, W) {
      o.held = o.held || new Map(); const z = { x: o.r.x, y: o.r.y + 3, w: o.r.w, h: o.r.h };
      for (const f of W.bodies()) {
        if (!hit(f.body, z) || f.body.bottom > o.r.y + o.r.h + 6) { o.held.delete(f); continue; }
        W.touch(o, f); if (!creature(W, f)) f.glueT = 0.2; else { if (!o.held.has(f)) o.held.set(f, f.x); pin(f, o.held.get(f)); }
      }
    },
  },
  axe: {
    make(o) { o.ph = 0; o.speed = 0; },
    strike(o, p, W) { o.speed = (o.speed + 1) % 3; sound(W, 'block', o.cx, 1.1 + o.speed * 0.3); spark(W, o.tipX || o.cx, o.tipY || o.cy, [[255, 255, 255], [255, 226, 96]], 6); },
    run(o, dt, W) {
      const w = [2.4, 4, 1.4][o.speed]; o.ph += w * dt; const a = 1.05 * Math.sin(o.ph), L = o.r.h - 12, px = o.cx, py = o.r.y, x = px + Math.sin(a) * L, y = py + Math.cos(a) * L; o.tipX = x; o.tipY = y;
      o.img.setOrigin(0.5, 0).setPosition(Math.round(px), py).setAngle(-a * 180 / Math.PI);
      for (const f of W.bodies()) {
        const b = f.body, dx = Math.max(b.left, Math.min(x, b.right)) - x, dy = Math.max(b.top, Math.min(y, b.bottom)) - y; if (Math.hypot(dx, dy) > 11 || !ready(o, f, 0.9)) continue;
        W.hurt(o, f, { dmg: 11, mul: 1.3, angle: 0.5, dir: Math.sign(Math.cos(o.ph)) || 1, all: true });
      }
    },
  },
  fakebox: {
    strike(o, p, W) { if (p.slot !== o.r.owner) this.go(o, W); },
    boom(o, W) { this.go(o, W); },
    go(o, W) { if (o.broken) return; W.breakPart(o); W.s.explode({ x: Math.round(o.cx), y: Math.round(o.cy), owner: W.agent(o.r.owner, false, o.r.painted), kind: 'blast', dmg: 15, radius: 36 }); W.s.cameras.main.shake(180, 0.008); },
    run(o, dt, W) {
      o.img.setPosition(o.cx, o.cy + Math.round(Math.sin(o.t * 4) * 2));
      const f = foes(W, o).find((q) => hit(q.body, o.r, -2)); if (f) { W.touch(o, f); this.go(o, W); }
    },
  },
  tesla: {
    run(o, dt, W) {
      const q = W.partner(o); o.img.setAlpha(q ? 1 : 0.45); if (!q || q.broken || o.p.pairOf) return;
      const k = o.t % 2.8, on = k > 1.6, warn = k > 1.1, ax = o.cx, ay = o.r.y + 7, bx = q.cx, by = q.r.y + 7;
      if (!warn) return; const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 12));
      for (const [col, wd] of on ? [[0x3c84e0, 4], [WHITE, 1]] : [[0x6ac8ff, 1]]) {
        if (!on && Math.floor(o.t * 14) % 2) break; W.g.lineStyle(wd, col, on ? 1 : 0.6); W.g.beginPath(); W.g.moveTo(ax, ay);
        for (let i = 1; i < n; i++) { const j = on ? ((Math.floor(o.t * 20) * 7 + i * 13) % 11) - 5 : 0; W.g.lineTo(ax + (bx - ax) * i / n, ay + (by - ay) * i / n + j); }
        W.g.lineTo(bx, by); W.g.strokePath();
      }
      if (!on) return;
      for (const f of W.bodies(o)) if (W.isFoe(o, f) && between(ax, ay, bx, by, f.body) && ready(o, f, 1.3)) { W.touch(o, f); W.hurt(o, f, { dmg: 9, mul: 1.1, angle: 0.9, dir: Math.sign(f.x - (ax + bx) / 2) || 1 }); sound(W, 'hitSmall', f.x, 1.8); }
    },
  },
  mushroom: {
    make(o) { o.cool = 0; o.puff = 0; },
    strike(o, p, W) { this.go(o, W); },
    go(o, W) {
      if (o.cool > 0) return; o.cool = 5; o.puff = 0.7; sound(W, 'jump', o.cx, 0.45);
      for (const f of fighters(W)) if (Math.hypot(f.x - o.cx, midY(f) - o.cy) < 34) { f.dizzyT = 3; W.touch(o, f); W.s.popText(f.x, f.body.top - 6, 'DIZZY!', [200, 120, 248]); }
    },
    run(o, dt, W) {
      o.cool -= dt; o.puff = Math.max(0, o.puff - dt); o.img.setAlpha(o.cool > 0 ? 0.6 : 1);
      if (fighters(W).some((f) => hit(f.body, o.r, -4))) this.go(o, W);
      for (let i = 0; o.puff > 0 && i < 26; i++) { const a = i * 2.4, d = (1 - o.puff / 0.7) * 34 * (0.5 + (i % 4) / 6); W.g.fillStyle(i % 2 ? 0xb878f8 : 0xb8f060, o.puff).fillRect(Math.round(o.cx + Math.cos(a) * d), Math.round(o.cy + Math.sin(a) * d), 3, 3); }
    },
  },
  piano: {
    make(o) { o.state = 'wait'; o.cool = 0; },
    run(o, dt, W) {
      const g = W.g; o.cool -= dt;
      if (o.state === 'wait') {
        const f = o.cool <= 0 && foes(W, o).find((q) => q.stillT >= 2); if (!f) return;
        o.state = 'warn'; o.k = 0.7; o.dx = f.x; o.from = f.body.bottom - 200; o.dy = o.from; o.vy = 0; sound(W, 'tell', f.x, 0.6);
      }
      o.img.setVisible(true);
      if (o.state === 'warn') { o.img.setPosition(Math.round(o.dx + Math.sin(o.t * 50) * 2), o.dy); if (Math.floor(o.t * 12) % 2) g.fillStyle(0xff5438, 1).fillRect(Math.round(o.dx) - 2, o.dy + 18, 4, 10).fillRect(Math.round(o.dx) - 2, o.dy + 31, 4, 4); if ((o.k -= dt) <= 0) o.state = 'fall'; return; }
      o.vy = Math.min(560, o.vy + 800 * dt); o.dy += o.vy * dt; o.img.setPosition(Math.round(o.dx), Math.round(o.dy));
      const box = { x: o.dx - 22, y: o.dy - 10, w: 44, h: 22 };
      for (const f of W.bodies()) if (hit(f.body, box) && ready(o, f, 1)) W.hurt(o, f, { dmg: 22, mul: 1.6, angle: 0.5, dir: Math.sign(f.x - o.dx) || 1, all: true });
      const ground = W.sf.nav.floor(o.dx, o.from + 60);
      if (o.dy + 12 >= ground || o.dy > W.s.arena.h) {
        const far = Math.min(1, (o.dy - o.from) / 320); for (let i = 0; i < 3; i++) W.s.time.delayedCall(i * 45, () => sound(W, 'ready', o.dx, 0.45 + i * 0.16 + far * 0.35, 1.3));
        spark(W, o.dx, Math.min(o.dy + 10, W.s.arena.h), [[255, 255, 255], [180, 106, 52], [20, 20, 30]], 22); W.s.cameras.main.shake(260, 0.009); o.state = 'wait'; o.cool = 7; o.img.setPosition(o.cx, o.cy);
      }
    },
  },
  mirror: { run() {} },      // (Works bounces the shots off it, the laser does too)
  whoopee: {
    make(o) { o.cool = 0; },
    run(o, dt, W) {
      o.cool -= dt; o.img.setAlpha(o.cool > 0 ? 0.4 : 1); if (o.cool > 0) return;
      const f = foes(W, o).find((q) => hit(q.body, { x: o.r.x + 3, y: o.r.y + 5, w: o.r.w - 6, h: o.r.h - 5 })); if (!f) return;
      o.cool = 6; f.setVelocityY(-260); f.jumpAge = -1; f.shownT = 5; W.touch(o, f); sound(W, 'boom', f.x, 2.4, 0.9); sound(W, 'jump', f.x, 0.35, 1.3); W.s.popText(f.x, f.body.top - 8, 'PFFFRT!', [255, 214, 70]); spark(W, f.x, f.body.bottom, [[184, 240, 96], [240, 208, 255]], 16);
    },
  },
  lava: {
    run(o, dt, W) {
      const k = o.t % 6, x = o.cx, top = o.r.y + o.r.h - 2; o.img.setAngle(k > 3.3 && k < 6 ? 25 : 0);
      if (k > 3.3 && k < 4) { W.g.fillStyle(0xffc040, 1).fillRect(Math.round(x) - 1, top + Math.round((o.t * 60) % 14), 2, 4); return; }
      if (k < 4) return;
      const end = floorUnder(W, x, top), len = Math.round(Math.min(end - top, (k - 4) * 520));
      W.g.fillStyle(0xb04018, 1).fillRect(Math.round(x) - 6, top, 12, len); W.g.fillStyle(0xf07820, 1).fillRect(Math.round(x) - 4, top, 8, len); W.g.fillStyle(0xfff8c0, 1); for (let y = (o.t * 130) % 16; y < len; y += 16) W.g.fillRect(Math.round(x) - 2 + (Math.floor(y) % 3), top + Math.round(y), 2, 5);
      const z = { x: x - 6, y: top, w: 12, h: len };
      for (const f of W.bodies()) if (hit(f.body, z) && ready(o, f, 0.6)) { W.touch(o, f); W.hurt(o, f, { dmg: 8, mul: 0.8, angle: 1.1, dir: Math.sign(f.x - x) || 1, all: true }); }
      for (const q of W.list) if (q !== o && !q.broken && q.p.wooden && hit({ left: z.x, right: z.x + z.w, top: z.y, bottom: z.y + z.h }, q.r)) { q.burn = (q.burn || 0) + dt; if (Math.random() < dt * 20) spark(W, x, q.r.y + 3, [[255, 190, 60], [255, 90, 40]], 3); if (q.burn > 0.6) W.breakPart(q); }
    },
  },
  alarm: {
    make(o) { o.cool = 0; o.rang = -9; },
    run(o, dt, W) {
      o.cool -= dt; const k = Math.max(0, 1 - (o.t - o.rang) / 1.2); o.img.setAngle(k ? Math.round(Math.sin(o.t * 40) * 10 * k) : 0); if (o.cool > 0) return;
      const mine = [W.sf.isles[o.r.owner], ...W.list.filter((q) => q.r.owner === o.r.owner && q.p.solid && !q.broken).map((q) => q.r)];
      const f = foes(W, o).find((q) => mine.some((r) => stands(q, r))); if (!f) return; o.cool = 6; o.rang = o.t;
      for (const q of W.list) if (q.r.owner === o.r.owner && !q.broken && q.p.kind in TURRETS) q.cd = Math.min(q.cd, TURRETS[q.p.kind]);
      for (let i = 0; i < 4; i++) W.s.time.delayedCall(i * 120, () => sound(W, 'ready', o.cx, 1.8, 1)); W.s.popText(o.cx, o.r.y - 6, 'ALARM!', [255, 84, 56]);
    },
  },

  // ---------------------------------------------------------------- turrets and launchers
  slimegun: {
    run(o, dt, W) {
      o.pets = (o.pets || []).filter((e) => !e.dead && !e.dying); if (!W.every(o, dt) || o.pets.length >= 2 || W.sf.crew.list.length >= 10) return;
      const [dx, dy] = o.dir, [x, y] = W.spot(o, 20, -2); W.kick(o, 4); const e = W.sf.crew.spawn('slime', x, y + 8, o.r.owner, dx || 1); e.vx = dx * 170; e.vy = dy < 0 ? -320 : dy > 0 ? 80 : -170; o.pets.push(e); sound(W, 'jump', x, 0.55); spark(W, x, y, [[184, 240, 96], [94, 200, 50]], 10);
    },
  },
  bubblegun: {
    run(o, dt, W) {
      if (!W.every(o, dt)) return; const [dx, dy] = o.dir, [x, y] = W.spot(o, 14, -2); W.kick(o, 2); sound(W, 'jump', x, 1.8, 0.6);
      W.shoot(o, { art: 'turrets/bubble_shot', x, y, vx: dx * 130, vy: dy * 130, life: 3.2, dmg: 1, mul: 0.05, on: (f) => { if (creature(W, f)) { f.stunT = 3; return; } if (f.invuln > 0 || f.boxT > 0) return; f.boxT = 3; f.bubbled = { t: 3, pc: f.percent }; f.move = null; f.stun = 0; f.body.setAllowGravity(false); f.setVelocity(dx * 20, -40); W.touch(o, f); } });
    },
  },
  freeze: {
    run(o, dt, W) {
      o.blink(o.cd < 0.5); if (!W.every(o, dt)) return; const [dx, dy] = o.dir, [x, y] = W.spot(o, 14, -3); W.kick(o, 3); sound(W, 'glassBreak', x, 2.2, 0.35);
      W.shoot(o, { art: 'turrets/ice_shot', x, y, vx: dx * 300, vy: dy * 300, dmg: 3, mul: 0.05, on: (f) => { if (creature(W, f)) { f.stunT = 2.5; return; } if (f.invuln > 0) return; f.boxT = 2.5; f.frozen = 2.5; f.move = null; f.stun = 0; f.iceT = 0.15; f.setVelocity((dx || Math.sign(f.x - x) || 1) * 180, 0); W.touch(o, f); spark(W, f.x, midY(f), [[216, 250, 255], [106, 200, 255]], 14); } });
    },
  },
  harpoon: {
    run(o, dt, W) {
      const x = o.cx, y = o.cy - 3;
      if (o.prey) {
        const f = o.prey, i = W.sf.isles[o.r.owner], tx = i.x + i.w / 2, ty = i.y - 46, d = Math.hypot(tx - f.x, ty - f.y); o.k += dt;
        if (f.dead || f.percent > o.pc || o.k > 3 || d < 22 || o.broken) { o.prey = null; if (!f.dead) { f.flungT = 0; f.setVelocity(0, -120); } return; }
        f.setVelocity((tx - f.x) / d * 420, (ty - f.y) / d * 420); f.flungT = 0.1; f.jumpAge = -3; f.move = null; W.g.lineStyle(3, INK, 1).lineBetween(x, y, f.x, midY(f)); W.g.lineStyle(1, 0xfff29a, 1).lineBetween(x, y, f.x, midY(f)); return;
      }
      o.blink(o.cd < 0.5); if (!W.every(o, dt)) return; const q = nearest(foes(W, o), x, y); if (!q || q.d > 280) { o.cd = 0.5; return; }
      const vx = (q.f.x - x) / q.d, vy = (midY(q.f) - y) / q.d; o.img.setFlipX(vx < 0); W.kick(o); sound(W, 'whoosh', x, 1.3);
      W.shoot(o, { art: 'turrets/hook', x: x + vx * 14, y: y + vy * 14, vx: vx * 420, vy: vy * 420, life: 0.8, dmg: 2, mul: 0.05, on: (f) => { if (creature(W, f) || f.invuln > 0) return; o.prey = f; o.k = 0; o.pc = f.percent; f.stun = 0; W.touch(o, f); } });
    },
  },
  chickengun: {
    run(o, dt, W) {
      o.blink(o.cd < 0.3); if (!W.every(o, dt) || W.chicks.filter((c) => c.o === o).length >= 4) return; const [dx, dy] = o.dir, [x, y] = W.spot(o, 14, -4); W.kick(o, 3); sound(W, 'jump', x, 2.2);
      W.chicks.push({ o, x, y, vx: dx * 150, vy: dy < 0 ? -340 : dy > 0 ? 60 : -200, air: true, d: dx || 1, t: 0, peck: 0, img: W.s.add.image(x, y, key('turrets/chicken')).setDepth(4) }); spark(W, x, y, [[255, 255, 255], [255, 214, 70]], 8);
    },
  },
  catapult: {
    make(o) { o.sit = 0; },
    run(o, dt, W) {
      const f = fighters(W).find((q) => hit(q.body, { x: o.r.x + 4, y: o.r.y, w: o.r.w - 8, h: o.r.h }) && q.stun <= 0 && !(q.flungT > 0));
      o.sit = f ? o.sit + dt : 0; if (!f) return; const [vx, vy] = LAUNCH[o.r.rot % 4];
      if (o.sit < 0.55) { W.g.fillStyle(0xffd246, 1).fillRect(o.r.x + 2, o.r.y - 5, Math.round((o.r.w - 4) * o.sit / 0.55), 3); return; }
      o.sit = 0; f.body.reset(f.x, f.y - 4); f.setVelocity(vx, vy); f.flungT = 2.2; f.jumpAge = -3; f.facing = Math.sign(vx); f.airJumps = Math.max(f.airJumps || 0, 1); f.move = null; W.touch(o, f); W.kick(o); sound(W, 'whoosh', f.x, 0.6, 1.3); sound(W, 'jump', f.x, 0.6); spark(W, f.x, f.body.bottom, [[255, 255, 255], [180, 106, 52]], 12);
    },
  },
  echo: {
    run(o, dt, W) {
      if (!o.heard) { W.g.fillStyle(0xf0d0ff, 0.5 + 0.4 * Math.sin(o.t * 5)).fillRect(Math.round(o.cx) - 1, o.r.y - 8, 3, 2).fillRect(Math.round(o.cx) + 1, o.r.y - 7, 2, 3).fillRect(Math.round(o.cx) - 1, o.r.y - 5, 2, 2).fillRect(Math.round(o.cx) - 1, o.r.y - 2, 2, 2); return; }
      o.blink(o.cd < 0.5); if (!W.every(o, dt)) return; const t = nearest(foes(W, o), o.cx, o.cy), d = t ? Math.sign(t.f.x - o.cx) || 1 : 1, x = o.cx + d * 18, y = o.r.y - 2, k = o.heard; W.kick(o); o.img.setFlipX(d < 0);
      if (k === 'throw' || k === 'drop' || k === 'blast') W.s.addBomb({ owner: W.agent(o.r.owner, false, o.r.painted), x, y, vx: d * 220, vy: -200, kind: 'throw', fuse: 1.9, facing: d, item: W.bombItem });
      else if (k[0] === 'm') W.s.addBottle({ owner: W.agent(o.r.owner, false, o.r.painted), x, y, vx: d * 230, vy: -180, facing: d, item: null });
      else W.shoot(o, { art: 'turrets/echo_rang', x, y: o.cy, vx: d * 300, vy: 0, spin: true, dmg: 9, mul: 1 });
      sound(W, 'whoosh', x, 0.8);
    },
  },
  confetti: {
    run(o, dt, W) {
      const c = o.cloud;
      if (c) {
        if ((c.t -= dt) <= 0) o.cloud = null; else for (let i = 0; i < 520; i++) { const k = (i * 0.6180339) % 1, q = (i * 0.7548776) % 1, x = c.x + (k - 0.5) * 210 + Math.sin(o.t * 2 + i) * 4, y = c.y - 95 + ((q * 160 + o.t * (14 + i % 9)) % 160); W.g.fillStyle([0xf05a40, 0xffd246, 0x6ac8ff, 0xb8f060, 0xb878f8, WHITE][i % 6], Math.min(1, c.t * 2)).fillRect(Math.round(x), Math.round(y), 2 + (i % 3), 2 + ((i + 1) % 3)); }
      }
      if (!W.every(o, dt)) return; const l = foes(W, o); if (!l.length) return; const scores = W.sf.state.scores, f = l.sort((a, b) => scores[b.slot] - scores[a.slot])[0];
      o.cloud = { x: f.x, y: midY(f), t: 4 }; W.kick(o, 3); sound(W, 'boom', o.cx, 1.9, 0.6); spark(W, o.cx, o.r.y, [[240, 90, 64], [255, 210, 70], [106, 200, 255]], 14);
    },
  },
  magnet: {
    run(o, dt, W) {
      const R = 120, x = o.cx, y = o.r.y + 8, near = (q) => { const dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy); return d < R ? { dx: dx / (d || 1), dy: dy / (d || 1), d } : null; };
      for (const q of W.shots) { const n = near(q); if (!n) continue; q.vx += n.dx * 1500 * dt; q.vy += n.dy * 1500 * dt; q.vx *= 1 - 2 * dt; q.vy *= 1 - 2 * dt; if (n.d < 12) { q.dead = true; W.damage(o, q.boom || q.dmg || 3); spark(W, x, y, [[255, 255, 255], [240, 90, 64]], 6); } }
      for (const b of W.s.bombs) { const n = near(b); if (!n || n.d < 6) continue; b.x += n.dx * 130 * dt; b.y += n.dy * 130 * dt; }
      for (let i = 0; i < 3; i++) { const k = 1 - ((o.t * 0.8 + i / 3) % 1); W.g.lineStyle(1, 0xf0d0ff, 0.5 * (1 - k)).strokeCircle(x, y, 8 + k * 34); }
    },
  },
  sun: {
    make(o) { o.px = o.cx; o.py = o.cy; },
    run(o, dt, W) {
      const x0 = o.cx, y0 = o.r.y + 10, on = o.t % 9 < 6; if (!on) { o.px = x0; o.py = y0; return; }
      const q = nearest(foes(W, o), o.px, o.py); if (!q) return; const dx = q.f.x - o.px, dy = midY(q.f) - o.py, d = Math.hypot(dx, dy) || 1, s = Math.min(d, 62 * dt); o.px += dx / d * s; o.py += dy / d * s;
      let ex = o.px, ey = o.py; const walls = W.solids(o).concat(W.list.filter((w) => w.p.id === 'cloud' && !w.broken && !(w.gone > 0)).map((w) => w.r)), n = Math.ceil(Math.hypot(o.px - x0, o.py - y0) / 4);
      for (let i = 1; i <= n; i++) { const x = x0 + (o.px - x0) * i / n, y = y0 + (o.py - y0) * i / n; if (walls.some((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h)) { ex = x; ey = y; break; } }
      W.g.lineStyle(5, 0xffc040, 0.35).lineBetween(x0, y0, ex, ey); W.g.lineStyle(1, 0xfff8c0, 1).lineBetween(x0, y0, ex, ey); W.g.fillStyle(0xfff8c0, 0.8).fillCircle(ex, ey, 6 + Math.sin(o.t * 20)); W.g.fillStyle(0xf07820, 0.4).fillCircle(ex, ey, 11);
      for (const f of W.bodies(o)) if (W.isFoe(o, f) && hit(f.body, { x: ex - 6, y: ey - 6, w: 12, h: 12 }) && ready(o, f, 0.5)) { W.touch(o, f); W.hurt(o, f, { dmg: 5, mul: 0.5, angle: 0.9, dir: Math.sign(f.x - ex) || 1 }); }
    },
  },
  gatling: {
    run(o, dt, W) {
      const who = W.s.fighters[o.r.owner], at = !who.dead && who.stun <= 0 && !(who.boxT > 0) && hit(who.body, o.r, 8); o.cd -= dt;
      if (!at) { W.g.fillStyle(0xffd246, 0.4 + 0.4 * Math.sin(o.t * 5)).fillRect(Math.round(o.cx) - 1, o.r.y - 8, 3, 3); return; }
      if (o.cd > 0) return; o.cd = o.p.every; o.n = (o.n || 0) + 1; const [dx, dy] = o.dir, [x, y] = W.spot(o, 18, -4 + (o.n % 3) * 2); W.kick(o, 1);
      W.shoot(o, { art: 'turrets/dart_shot', x, y, vx: dx * 390 + (dy ? (o.n % 5 - 2) * 18 : 0), vy: dy * 390 + (dx ? (o.n % 5 - 2) * 18 : 0), dmg: 3, mul: 0.35 }); if (o.n % 2) sound(W, 'whoosh', x, 2.6, 0.35);
    },
  },
};

/** every frame of the fight: what the traps have done to the fighters, drawn and ended */
export function statuses(W, dt) {
  const g = W.g, t = W.now;
  for (const f of fighters(W)) {
    const x = Math.round(f.x), top = Math.round(f.body.top), bot = Math.round(f.body.bottom);
    f.stillT = grounded(f) && Math.abs(f.body.velocity.x) < 12 ? (f.stillT || 0) + dt : 0;
    const b = f.bubbled;
    if (b) {
      b.t -= dt; if (b.t <= 0 || f.percent > b.pc) { f.bubbled = null; f.boxT = 0; f.body.setAllowGravity(true); spark(W, x, midY(f), [[216, 250, 255], [106, 200, 255]], 16); sound(W, 'glassBreak', x, 2.5, 0.3); }
      else { f.boxT = Math.max(f.boxT, 0.1); f.setVelocity(f.body.velocity.x * (1 - 0.8 * dt), -30 + (f.body.velocity.y + 30) * 0.9); f.jumpAge = -1; const y = (top + bot) / 2; g.fillStyle(0x6ac8ff, 0.3).fillCircle(x, y, 26); g.lineStyle(1, 0xd8faff, 1).strokeCircle(x, y, 26); g.fillStyle(WHITE, 1).fillRect(x - 17, y - 15, 5, 3); }
    }
    if (f.frozen > 0) { f.frozen -= dt; f.iceT = 0.15; g.fillStyle(0x6ac8ff, 0.5).fillRect(x - 12, top - 4, 24, bot - top + 5); g.lineStyle(1, 0xd8faff, 1).strokeRect(x - 12, top - 4, 24, bot - top + 5); g.fillStyle(WHITE, 0.9).fillRect(x - 9, top, 3, 9).fillRect(x - 9, top, 8, 3); if (f.frozen <= 0) spark(W, x, midY(f), [[216, 250, 255], [106, 200, 255]], 12); }
    if (f.dizzyT > 0) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; g.fillStyle(i % 2 ? 0xf0d0ff : 0xb8f060, 1).fillRect(Math.round(x + Math.cos(a) * 10) - 1, Math.round(top - 8 + Math.sin(a) * 4) - 1, 3, 3); }
    if (f.glueT > 0) for (let i = -1; i <= 1; i++) g.fillStyle(0xfff29a, 0.9).fillRect(x + i * 7 - 1, bot - 4, 3, 4);
    if (f.holdT > 0) g.fillStyle(0xff5438, 1).fillRect(x - 10, top - 8, Math.round(20 * f.holdT / 1.5), 3);
    if (f.shownT > 0) {      // the whoopee mine: everybody sees where he is, even off the screen
      f.shownT -= dt; const v = W.s.camera.rect, mx = Math.max(v.x + 14, Math.min(v.x + v.w - 14, f.x)), my = Math.max(v.y + 30, Math.min(v.y + v.h - 8, f.body.top - 12)), y = Math.round(my + Math.sin(t * 9) * 2), c = W.sf.color(f.slot), px = Math.round(mx);
      g.fillStyle(INK, 1).fillTriangle(px - 9, y - 14, px + 9, y - 14, px, y + 1); g.fillStyle(c, 1).fillTriangle(px - 6, y - 12, px + 6, y - 12, px, y - 3);
    }
  }
}

/** the chickens: they walk about, peck and stand in the way until somebody hits them */
export function chickens(W, dt) {
  for (const c of W.chicks) {
    c.t += dt; c.peck -= dt; const floor = W.sf.nav.floor(c.x, c.y + 4);
    if (c.air) { c.vy += 700 * dt; const ny = c.y + c.vy * dt; c.x += c.vx * dt; if (c.vy > 0 && ny + 6 >= floor) { c.y = floor - 6; c.air = false; c.vy = 0; } else c.y = ny; }
    else if (floor > c.y + 8) { c.air = true; c.vx = 0; }
    else {
      const f = foes(W, c.o).find((q) => Math.abs(q.x - c.x) < 16 && Math.abs(q.body.bottom - (c.y + 6)) < 20);
      if (f) {
        const side = Math.sign(f.x - c.x) || 1; if (Math.abs(f.x - c.x) < 11 && Math.sign(f.body.velocity.x) === -side) f.setVelocityX(0); c.d = side;
        if (c.peck <= 0) { c.peck = 1; W.touch(c.o, f); W.hurt(c.o, f, { dmg: 3, mul: 0.25, angle: 0.8, dir: side }); }
      } else if (Math.floor(c.t / 1.3) % 2) { const nx = c.x + c.d * 24 * dt; if (W.sf.nav.floor(nx + c.d * 6, c.y + 4) < c.y + 9) c.x = nx; else c.d = -c.d; }
    }
    if (c.y > W.s.arena.h + 40 || (W.sf.voidY !== null && c.y > W.sf.voidY)) c.dead = true;
    c.img.setPosition(Math.round(c.x), Math.round(c.y - (c.peck > 0.8 ? -2 : 0))).setFlipX(c.d < 0);
  }
  for (const c of W.chicks) if (c.dead) { spark(W, c.x, c.y, [[255, 255, 255], [240, 90, 64]], 10); sound(W, 'enemyDie', c.x, 1.8, 0.7); c.img.destroy(); }
  W.chicks = W.chicks.filter((c) => !c.dead);
}
