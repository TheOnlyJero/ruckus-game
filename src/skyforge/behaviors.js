import { touching } from './rules.js';
/**
 * What the built parts DO in the clash. One entry per `kind` of parts.js: { start?(o, W), run(o, dt, W) }.
 *   o  one placed part: r (its rect, rot, owner), p (its numbers), img, cx / cy, dir ([x, y] it points at), t (its clock), seen (per fighter cooldowns), hp
 *   W  Works.js: fighters, targets(o), hurt(o, f, hit), shoot(o, shot), touch(o, f), g (a Graphics cleared every frame), s (the scene)
 */
const box = (b, x, y, w, h) => b.right > x && b.left < x + w && b.bottom > y && b.top < y + h;
const ready = (o, f, t) => { if ((o.seen[f.uid] || 0) > o.t) return false; o.seen[f.uid] = o.t + t; return true; };
const overs = (o, f) => box(f.body, o.r.x, o.r.y - 3, o.r.w, 6);      // he stands on it
const midY = (f) => (f.body.top + f.body.bottom) / 2;

export const KINDS = {
  spring: {
    run(o, dt, W) {
      const r = o.r, [nx, ny] = o.dir;
      for (const f of W.bodies()) {
        if (!box(f.body, r.x + 1, r.y - 2, r.w - 2, r.h + 4) || (ny < 0 && f.body.velocity.y < -40) || !ready(o, f, 0.3)) continue;
        if (nx) f.setVelocityX(nx * o.p.power * 0.95); f.setVelocityY(ny ? ny * o.p.power : Math.min(f.body.velocity.y, -190));
        f.jumpAge = -0.7; f.blastUsed = false; W.touch(o, f); W.kick(o); W.s.sfx.play('jump', { x: f.x, rate: 0.8, vol: 1 }); W.s.spark(Math.round(o.cx), Math.round(o.cy), [[255, 255, 255], [240, 90, 64]], 6);
      }
    },
  },
  spikes: {
    run(o, dt, W) {
      const r = o.r, [nx, ny] = o.dir;
      for (const f of W.bodies(o)) if (box(f.body, r.x + 2, r.y, r.w - 4, r.h) && ready(o, f, 0.7)) W.hurt(o, f, { dmg: o.p.dmg, mul: o.p.knock, angle: ny < 0 ? 1.15 : ny > 0 ? -0.6 : 0.4, dir: nx || Math.sign(f.x - o.cx) || 1, all: true });
    },
  },
  bumper: {
    run(o, dt, W) {
      for (const f of W.bodies()) {
        const b = f.body, dx = Math.max(b.left, Math.min(o.cx, b.right)) - o.cx, dy = Math.max(b.top, Math.min(o.cy, b.bottom)) - o.cy; if (Math.hypot(dx, dy) > 12 || !ready(o, f, 0.35)) continue;
        const a = Math.atan2(-(midY(f) - o.cy), Math.abs(f.x - o.cx) + 4), dir = Math.sign(f.x - o.cx) || f.facing || 1; W.kick(o);
        W.hurt(o, f, { dmg: o.p.dmg, mul: o.p.knock, angle: Math.max(-1.2, Math.min(1.2, a)), dir, all: true, min: 330 });
      }
    },
  },
  fan: {
    run(o, dt, W) {
      const [nx, ny] = o.dir, L = o.p.reach * 12, r = o.r, z = nx ? { x: nx > 0 ? r.x + r.w : r.x - L, y: r.y - 8, w: L, h: r.h + 16 } : { x: r.x - 6, y: ny > 0 ? r.y + r.h : r.y - L, w: r.w + 12, h: L };
      for (const f of W.bodies()) {
        if (!box(f.body, z.x, z.y, z.w, z.h)) continue; const v = f.body.velocity; W.touch(o, f);
        const d = W.own(f, o, dt); if (nx) { if (v.x * nx < 300) f.setVelocityX(v.x + nx * o.p.force * d); } else if (v.y * ny < 250) f.setVelocityY(v.y + ny * o.p.lift * d);
      }
      for (let i = 0; i < 6; i++) { const k = (o.t * 1.5 + i / 6) % 1, q = (i * 37 % 24) / 24, d = Math.round(k * (L - 14)); W.g.fillStyle(0xd8faff, 0.5 * (1 - k)); if (nx) W.g.fillRect(Math.round(nx > 0 ? z.x + d : z.x + z.w - d - 12), Math.round(z.y + 6 + q * (z.h - 12)), 12, 1); else W.g.fillRect(Math.round(z.x + 6 + q * (z.w - 12)), Math.round(ny > 0 ? z.y + d : z.y + z.h - d - 12), 1, 12); }
    },
  },
  // the three turrets can point any way: W.spot(o, x, y) = a point of the picture (drawn facing right) after turning it
  dart: {
    run(o, dt, W) { if (!W.every(o, dt)) return; const [dx, dy] = o.dir, [x, y] = W.spot(o, 16, 0); W.kick(o, 2); W.shoot(o, { art: 'turrets/dart_shot', x, y, vx: dx * o.p.speed, vy: dy * o.p.speed, dmg: o.p.dmg, mul: o.p.knock }); W.s.sfx.play('whoosh', { x: o.cx, rate: 1.9, vol: 0.5 }); },
  },
  cannon: {
    run(o, dt, W) {
      o.blink(o.cd < 0.45); if (!W.every(o, dt)) return; const [dx, dy] = o.dir, [x, y] = W.spot(o, 28, -3); W.kick(o, 5);
      W.shoot(o, { art: 'turrets/cannon_ball', x, y, vx: dx * 285, vy: dx ? -95 : dy < 0 ? -430 : 200, g: 250, spin: true, boom: o.p.dmg, dmg: 0 }); W.s.sfx.play('boom', { x: o.cx, vol: 0.45, rate: 1.5 }); W.s.spark(Math.round(x), Math.round(y), [[255, 226, 96], [255, 255, 255], [120, 120, 140]], 9);
    },
  },
  laser: {
    run(o, dt, W) {
      const [dx, dy] = o.dir, [x0, y0] = W.spot(o, 12, -10).map(Math.round); o.beamT = Math.max(0, (o.beamT || 0) - dt);
      if (o.cd < 0.75 || o.beamT > 0) {
        const L = Math.round(W.ray(x0, y0, o.dir, o, 430)), x = Math.min(x0, x0 + dx * L), y = Math.min(y0, y0 + dy * L), bar = (c, a, t) => { W.g.fillStyle(c, a); if (dx) W.g.fillRect(x, y0 - (t >> 1), L, t); else W.g.fillRect(x0 - (t >> 1), y, t, L); };
        if (o.beamT > 0) {
          bar(0x8444c8, 0.8, 9); bar(0xf0d0ff, 1, 5); bar(0xffffff, 1, 3);
          const m = W.list.find((q) => q.p.kind === 'mirror' && !q.broken && q.r.owner !== o.r.owner && (dx ? y0 > q.r.y && y0 < q.r.y + q.r.h && Math.abs((dx > 0 ? q.r.x : q.r.x + q.r.w) - (x0 + dx * L)) < 2 : x0 > q.r.x && x0 < q.r.x + q.r.w && Math.abs((dy > 0 ? q.r.y : q.r.y + q.r.h) - (y0 + dy * L)) < 2)), who = W.s.fighters[o.r.owner];      // a rival's mirror throws it back at its owner
          if (m && !o.hit.has(m)) { o.hit.add(m); W.damage(o, o.p.dmg); }
          if (m && !who.dead && !o.hit.has(who) && (dx ? box(who.body, x, y0 - 4, L, 9) : box(who.body, x0 - 4, y, 9, L))) { o.hit.add(who); W.hurt(m, who, { dmg: o.p.dmg, mul: o.p.knock, angle: 0.45, dir: -dx || 1 }); }
          for (const q of W.list) if ((q.p.burns || (q.p.kind === 'decoy' && q.r.owner !== o.r.owner)) && !q.broken && !o.hit.has(q) && q.r.x < x + (dx ? L : 0) + 5 && q.r.x + q.r.w > x - 5 && q.r.y < y + (dx ? 0 : L) + 5 && q.r.y + q.r.h > y - 5) { o.hit.add(q); W.damage(q, o.p.dmg); }
          for (const f of W.bodies(o)) if (W.isFoe(o, f) && !o.hit.has(f) && (dx ? box(f.body, x, y0 - 4, L, 9) : box(f.body, x0 - 4, y, 9, L))) { o.hit.add(f); W.hurt(o, f, { dmg: o.p.dmg, mul: o.p.knock, angle: dx ? 0.45 : dy < 0 ? 1.2 : -0.6, dir: dx || Math.sign(f.x - x0) || 1 }); }
        } else if (Math.floor(o.t * 16) % 2) bar(0xff5a5a, 0.8, 1);
        o.blink(o.beamT <= 0);
      }
      if (W.every(o, dt)) { o.beamT = 0.32; o.hit = new Set(); o.blink(false); W.s.sfx.play('dive', { x: o.cx, rate: 1.6, vol: 0.9 }); W.s.cameras.main.shake(90, 0.003); }
    },
  },
  portal: {
    run(o, dt, W) {
      const q = W.partner(o); o.img.setAlpha(q ? 1 : 0.45); if (!q) return;
      for (const f of W.bodies()) {
        if (Math.abs(f.x - o.cx) > 9 || Math.abs(midY(f) - o.cy) > 26 || (f.warpT || 0) > W.now) continue;
        f.warpT = W.now + 0.9; const dy = f.y - o.cy; W.warp(f, q.cx, q.cy + dy);
        for (const e of [o, q]) W.s.spark(Math.round(e.cx), Math.round(e.cy), [[255, 255, 255], [106, 200, 255], [255, 192, 64]], 9); W.s.sfx.play('whooshLow', { x: q.cx, rate: 1.7, vol: 0.8 });
      }
    },
  },
  vortex: {
    run(o, dt, W) {
      const cyc = o.p.on + o.p.off, on = o.t % cyc < o.p.on, R = o.p.range; o.img.setAngle(Math.round(o.t * (on ? 300 : 40) / 15) * -15).setAlpha(on ? 1 : 0.45); if (!on) return;
      for (let i = 0; i < 10; i++) { const k = 1 - ((o.t * 0.9 + i / 10) % 1), a = i * 2.4 + k * 2.5; W.g.fillStyle(i % 2 ? 0xb878f8 : 0xf0d0ff, 0.8 * (1 - k * 0.6)).fillRect(Math.round(o.cx + Math.cos(a) * k * R), Math.round(o.cy + Math.sin(a) * k * R), 2, 2); }
      for (const f of W.bodies(o)) {
        if (!W.isFoe(o, f)) continue; const dx = o.cx - f.x, dy = o.cy - midY(f), d = Math.hypot(dx, dy); if (d > R || d < 1) continue; W.touch(o, f);
        const v = f.body.velocity, a = o.p.force * (0.7 + 0.6 * (1 - d / R)) * W.own(f, o, dt) * (f.body.blocked && f.body.blocked.down ? 1.55 : 1);      // (his feet hold him back on a floor)
         const w = o.r.painted && o.r.painted.includes(f.slot) ? 0.5 : 1; f.setVelocityX(v.x + dx / d * a * w); f.setVelocityY(v.y + dy / d * a * 1.7 * w - (d < 40 ? 500 * W.own(f, o, dt) : 0));
        if (d < 22 && ready(o, f, 0.4)) W.hurt(o, f, { dmg: o.p.dmg, mul: 0.35, angle: 0.8, dir: Math.sign(f.x - o.cx) || 1 });
      }
    },
  },
  bombs: {
    run(o, dt, W) { o.blink(o.cd < 0.35); if (!W.every(o, dt)) return; W.kick(o); W.bomb(o, o.cx, o.r.y + o.r.h + 5); },
  },
  // --- sabotage ---
  termites: {      // the plank nearest to the last one they ate; it shakes for a second first
    run(o, dt, W) {
      const from = o.last || o, safe = (q) => W.list.some((z) => z.p.id === 'stone' && !z.broken && touching(q.r, z.r));
      if (o.prey && (o.prey.broken || safe(o.prey))) o.prey = null;
      if (!o.prey && o.cd < 1.3) o.prey = W.list.filter((q) => (q.p.id === 'wood' || q.p.id === 'beam') && !q.broken && q.r.owner !== o.r.owner && !safe(q)).sort((a, b) => Math.hypot(a.cx - from.cx, a.cy - from.cy) - Math.hypot(b.cx - from.cx, b.cy - from.cy))[0] || null;
      const at = o.prey || o, r = at.r; for (let i = 0; i < 7; i++) { const k = (o.t * (o.prey ? 0.7 : 0.25) + i * 0.37) % 1, x = Math.round(r.x + k * (r.w - 3)), y = Math.round(r.y + ((i * 5) % Math.max(6, r.h - 2))); W.g.fillStyle(0x0a060e, 1).fillRect(x - 1, y - 1, 5, 4); W.g.fillStyle(0xe03048, 1).fillRect(x, y, 3, 2); }
      if (o.prey) o.prey.img.setPosition(o.prey.cx + (Math.floor(o.t * 24) % 2 ? 1 : -1), o.prey.cy);
      if (!W.every(o, dt)) return; if (!o.prey) { o.cd = 0.6; return; }
      for (const f of W.s.fighters) if (!f.dead && f.slot !== o.r.owner && overs(o.prey, f)) W.touch(o, f); o.last = o.prey; W.breakPart(o.prey); o.prey = null;
    },
  },
  bell: {
    run(o, dt, W) {
      if (!o.set) { o.set = true; o.cd = 0; } o.cd -= dt; const k = o.rang ? Math.max(0, 1 - (o.t - o.rang) / 1.4) : 0; o.img.setAngle(k ? Math.round(Math.sin(o.t * 26) * 9 * k) : 0);
      if (o.cd <= 0) { const a = 0.4 + 0.4 * Math.sin(o.t * 5); W.g.fillStyle(0xffe45a, a); for (const [x, y] of [[-15, -14], [13, -14], [-17, 2], [15, 2]]) W.g.fillRect(Math.round(o.cx + x), Math.round(o.cy + y), 2, 2); }
    },
    strike(o, p, W) {
      if (o.cd > 0) { W.s.sfx.play('block', { x: o.cx, vol: 0.5 }); return; } o.cd = o.p.every; o.rang = o.t; W.sf.lowT = o.p.time; const s = W.s;
      s.sfx.play('ready', { x: o.cx, rate: 0.8, vol: 1.2 }); s.match.banner('LOW GRAVITY!', [205, 185, 255], 4, 0.9, 0.3); s.vfx('ring', Math.round(o.cx), Math.round(o.cy), 1, 40, 1); s.cameras.main.shake(160, 0.004);
    },
  },
  bubble: {
    pace: 0.5,
    run(o, dt, W) {
      const R = o.p.range, g = W.g; g.fillStyle(0x6ac8ff, 0.13).fillCircle(o.cx, o.cy, R); g.fillStyle(0x9ae0ff, 0.09).fillCircle(o.cx, o.cy, R * 0.72);
      for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283 + o.t * 0.12; g.fillStyle(i % 4 ? 0x9ae0ff : 0xffffff, 0.85).fillRect(Math.round(o.cx + Math.cos(a) * R) - 1, Math.round(o.cy + Math.sin(a) * R) - 1, 2, 2); }
      for (const [L, v] of [[R * 0.55, 0.9], [R * 0.36, 0.09]]) for (let d = 14; d < L; d += 3) g.fillStyle(0xffffff, 0.32).fillRect(Math.round(o.cx + Math.sin(o.t * v) * d), Math.round(o.cy - Math.cos(o.t * v) * d), 2, 2);
    },
  },
  duck: {
    run(o, dt, W) { for (const f of W.bodies()) if (box(f.body, o.r.x, o.r.y, o.r.w, o.r.h) && ready(o, f, 0.8)) KINDS.duck.strike(o, f, W); },
    strike(o, f, W) { W.kick(o); W.s.sfx.play('jump', { x: o.cx, rate: 2.1, vol: 0.9 }); W.s.popText(o.cx, o.r.y - 6, 'QUACK!', [255, 214, 70]); },
  },
};
