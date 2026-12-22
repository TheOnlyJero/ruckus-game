/**
 * What the built parts DO in the clash. One entry per `kind` of parts.js: { start?(o, W), run(o, dt, W) }.
 *   o  one placed part: r (its rect, rot, owner), p (its numbers), img, cx / cy, dir ([x, y] it points at), t (its clock), seen (per fighter cooldowns), hp
 *   W  Works.js: fighters, targets(o), hurt(o, f, hit), shoot(o, shot), touch(o, f), g (a Graphics cleared every frame), s (the scene)
 */
const box = (b, x, y, w, h) => b.right > x && b.left < x + w && b.bottom > y && b.top < y + h;
const ready = (o, f, t) => { if ((o.seen[f.uid] || 0) > o.t) return false; o.seen[f.uid] = o.t + t; return true; };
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
        if (nx) { if (v.x * nx < 300) f.setVelocityX(v.x + nx * o.p.force * dt); } else if (v.y * ny < 250) f.setVelocityY(v.y + ny * o.p.lift * dt);
      }
      for (let i = 0; i < 6; i++) { const k = (o.t * 1.5 + i / 6) % 1, q = (i * 37 % 24) / 24, d = Math.round(k * (L - 14)); W.g.fillStyle(0xd8faff, 0.5 * (1 - k)); if (nx) W.g.fillRect(Math.round(nx > 0 ? z.x + d : z.x + z.w - d - 12), Math.round(z.y + 6 + q * (z.h - 12)), 12, 1); else W.g.fillRect(Math.round(z.x + 6 + q * (z.w - 12)), Math.round(ny > 0 ? z.y + d : z.y + z.h - d - 12), 1, 12); }
    },
  },
  dart: {
    run(o, dt, W) { if (!W.every(o, dt)) return; const d = o.dir[0]; W.kick(o, -2 * d); W.shoot(o, { art: 'turrets/dart_shot', x: o.cx + d * 16, y: o.r.y + 12, vx: d * o.p.speed, vy: 0, dmg: o.p.dmg, mul: o.p.knock }); W.s.sfx.play('whoosh', { x: o.cx, rate: 1.9, vol: 0.5 }); },
  },
  cannon: {
    run(o, dt, W) {
      o.blink(o.cd < 0.45); if (!W.every(o, dt)) return; const d = o.dir[0]; W.kick(o, -5 * d);
      W.shoot(o, { art: 'turrets/cannon_ball', x: o.cx + d * 26, y: o.r.y + 14, vx: d * 285, vy: -95, g: 250, boom: o.p.dmg, dmg: 0 }); W.s.sfx.play('boom', { x: o.cx, vol: 0.45, rate: 1.5 }); W.s.spark(Math.round(o.cx + d * 26), o.r.y + 14, [[255, 226, 96], [255, 255, 255], [120, 120, 140]], 9);
    },
  },
  laser: {
    run(o, dt, W) {
      const d = o.dir[0], y = o.r.y + 8, x0 = o.cx + d * 12; o.beamT = Math.max(0, (o.beamT || 0) - dt);
      if (o.cd < 0.75 || o.beamT > 0) {
        const x1 = W.ray(x0, y, d, o, 430), l = Math.min(x0, x1), w = Math.abs(x1 - x0);
        if (o.beamT > 0) {
          W.g.fillStyle(0x8444c8, 0.8).fillRect(l, y - 4, w, 9); W.g.fillStyle(0xf0d0ff, 1).fillRect(l, y - 2, w, 5); W.g.fillStyle(0xffffff, 1).fillRect(l, y - 1, w, 3);
          for (const f of W.bodies(o)) if (W.isFoe(o, f) && box(f.body, l, y - 4, w, 9) && !o.hit.has(f)) { o.hit.add(f); W.hurt(o, f, { dmg: o.p.dmg, mul: o.p.knock, angle: 0.45, dir: d }); }
        } else if (Math.floor(o.t * 16) % 2) W.g.fillStyle(0xff5a5a, 0.8).fillRect(l, y, w, 1);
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
        const v = f.body.velocity, a = o.p.force * (0.7 + 0.6 * (1 - d / R)) * dt * (f.body.blocked && f.body.blocked.down ? 1.55 : 1);      // (his feet hold him back on a floor)
         f.setVelocityX(v.x + dx / d * a); f.setVelocityY(v.y + dy / d * a * 1.7 - (d < 40 ? 500 * dt : 0));
        if (d < 22 && ready(o, f, 0.4)) W.hurt(o, f, { dmg: o.p.dmg, mul: 0.35, angle: 0.8, dir: Math.sign(f.x - o.cx) || 1 });
      }
    },
  },
  bombs: {
    run(o, dt, W) { o.blink(o.cd < 0.35); if (!W.every(o, dt)) return; W.kick(o); W.bomb(o, o.cx, o.r.y + o.r.h + 5); },
  },
};
