import { key } from './stage.js';

/**
 * SKYFORGE platforms, bridges and movement gear. Same shape as behaviors.js, plus:
 *   make(o, W)     when it is built (custom parts make their solid boxes here: W.box / W.shape)     begin(o, W)  the fight starts
 *   use(o, f, W)   fighter f pressed the item button: true = this part answered it                 boom(o, W)   an explosion reached it
 * What a fighter is carrying (skate, ride, swing, zip, brolly, totem, check) lives on the fighter; fighters are new every round.
 */
const INK = 0x0a060e;
export const grounded = (f) => (f.body.blocked ? f.body.blocked.down || f.body.touching.down : f.onGround);
/** remember how fast everybody was falling before he landed */
export const track = (l) => { for (const f of l) if (f.body && !grounded(f)) f.fell = Math.max(f.fell || 0, f.body.velocity.y); };
const hit = (b, r, pad = 0) => b.right > r.x - pad && b.left < r.x + r.w + pad && b.bottom > r.y - pad && b.top < r.y + r.h + pad;
const stands = (f, r) => grounded(f) && Math.abs(f.body.bottom - r.y) < 4 && f.body.right > r.x && f.body.left < r.x + r.w;
const move = (f, dx, dy) => { f.x += dx; f.y += dy; if (f.sync) f.sync(); };
const fighters = (W) => W.s.fighters.filter((f) => !f.dead);
const bot = (W, f) => !W.sf.human(f.slot);
const overVoid = (W, f) => W.sf.nav.floor(f.x, f.body.bottom) > 1e8;
/** those who have just stepped or landed on rect r */
const landed = (o, W, r, k = 'on') => { const now = new Set(W.bodies().filter((f) => stands(f, r))), was = o[k] || new Set(); o[k] = now; return [...now].filter((f) => !was.has(f)); };
const chime = (W, x, rate = 1.3) => W.s.sfx.play('pickup', { x, rate });
/** the part's picture is taken (skates, glider): it is gone until the next round */
const taken = (o) => { o.used = true; o.img.setAlpha(0.15); };

export const GEAR = {
  conveyor: {
    run(o, dt, W) {
      const r = o.r, k = o.r.rot % 4, up = k % 2, d = k < 2 ? 1 : -1;
      for (const f of W.bodies()) {
        if (!up && stands(f, r)) { move(f, d * 80 * dt, 0); W.touch(o, f); } else if (up && hit(f.body, r, 3)) { if (f.setVelocityY) f.setVelocityY(d * 95); W.touch(o, f); }
      }
      const L = up ? r.h : r.w; for (let i = 0; i < 4; i++) { const q = ((o.t * d * 1.6 + i / 4) % 1 + 1) % 1, p = Math.round(q * (L - 4)); W.g.fillStyle(0xfff29a, 0.9).fillRect(up ? r.x + 4 : r.x + p, up ? r.y + p : r.y + 3, up ? 4 : 3, up ? 3 : 4); }
    },
  },
  ice: {
    run(o, dt, W) { for (const f of fighters(W)) if (stands(f, o.r)) { f.iceT = 0.15; W.touch(o, f); } },
  },
  cloud: {
    make(o, W) { o.b = W.box(o, o.r); o.load = 0; o.gone = 0; },
    run(o, dt, W) {
      if (o.gone > 0) { if ((o.gone -= dt) <= 0) { W.shape(o.b, o.r); o.load = 0; } o.img.setAlpha(o.gone > 0 ? 0.2 : 1); return; }
      const on = W.bodies().filter((f) => stands(f, o.r)); o.load = on.length ? o.load + dt : 0; on.forEach((f) => W.touch(o, f)); o.img.setAlpha(o.load > 0.6 && Math.floor(o.t * 16) % 2 ? 0.5 : 1);
      if (o.load > 1) { o.gone = 3; W.shape(o.b, null); W.s.spark(Math.round(o.cx), Math.round(o.cy), [[255, 255, 255], [200, 210, 240]], 12); }
    },
  },
  vine: {
    run(o, dt, W) {
      if (W.s.patches.some((p) => Math.abs(p.x - o.cx) < 24 && p.y > o.r.y - 8 && p.y < o.r.y + o.r.h + 24)) { W.s.spark(Math.round(o.cx), Math.round(o.cy), [[255, 190, 60], [255, 90, 40]], 20); W.breakPart(o); return; }
      for (const f of fighters(W)) {
        if (f.stun > 0 || !hit(f.body, o.r)) continue; const p = f.pad || {};
        if (p.moveY > 0.4) f.setVelocityY(110); else if (p.moveY < -0.4 || p.held) { f.setVelocityY(-95); f.jumpAge = -1; } else if (!grounded(f)) f.setVelocityY(Math.min(f.body.velocity.y, 15)); else continue;
        f.airJumps = Math.max(f.airJumps || 0, 1);
      }
    },
  },
  trapdoor: {
    make(o, W) { o.b = W.box(o, o.r); o.open = 0; o.cool = 0; },
    run(o, dt, W) {
      o.cool -= dt; if (o.open > 0 && (o.open -= dt) <= 0) { W.shape(o.b, o.r); o.img.setAngle(0).setPosition(o.cx, o.cy); }
      const who = W.s.fighters[o.r.owner];      // a bot opens it under a rival by itself
      if (bot(W, who) && !who.dead && !stands(who, o.r) && Math.abs(who.x - o.cx) < 90 && fighters(W).some((f) => f !== who && stands(f, o.r))) this.use(o, who, W);
    },
    use(o, f, W) {
      if (f.slot !== o.r.owner || o.cool > 0 || Math.abs(f.x - o.cx) > 90 || Math.abs(f.body.bottom - o.r.y) > 70) return false;
      o.cool = 4; o.open = 2; for (const q of fighters(W)) if (stands(q, o.r)) { W.touch(o, q); q.setVelocityY(60); }
      W.shape(o.b, null); o.img.setAngle(90).setPosition(o.r.x + 6, o.r.y + o.r.w / 2); W.s.sfx.play('land', { x: o.cx, rate: 0.6 }); return true;
    },
  },
  seesaw: {
    make(o, W) { const h = o.r.w / 2; o.a = W.box(o, { x: o.r.x, y: o.r.y, w: h, h: 12 }); o.b = W.box(o, { x: o.r.x + h, y: o.r.y, w: h, h: 12 }); o.tip = 0; o.hold = 0; },
    run(o, dt, W) {
      const fresh = [o.a, o.b].map((b, i) => landed(o, W, b.r, 'on' + i)), weight = (f) => (f.character && f.character.size > 1.05 ? 2 : 1);
      fresh.forEach((l, i) => l.forEach((f) => {
        if ((f.fell || 0) < 90) return; const big = weight(f) > 1;
        for (const q of W.bodies()) if (q !== f && stands(q, [o.a, o.b][1 - i].r)) { if (q.setVelocityY) q.setVelocityY(big ? -600 : -380); q.jumpAge = -1; W.touch(o, q); W.s.spark(Math.round(q.x), Math.round(q.body.bottom), [[255, 255, 255], [255, 214, 70]], 8); W.s.sfx.play('jump', { x: q.x, rate: 0.6, vol: 1.2 }); }
      }));
      const load = [o.a, o.b].map((b) => W.bodies().reduce((n, f) => n + (stands(f, b.r) ? weight(f) : 0), 0)), want = Math.sign(load[1] - load[0]);
      if ((o.hold -= dt) <= 0 && want !== o.tip && (want || (!load[0] && !load[1]))) {
        o.tip = want; o.hold = 0.35; const h = o.r.w / 2; W.shape(o.a, { x: o.r.x, y: o.r.y - want * 5, w: h, h: 12 }); W.shape(o.b, { x: o.r.x + h, y: o.r.y + want * 5, w: h, h: 12 }); o.img.setAngle(want * 8);
        for (const f of W.bodies()) for (const b of [o.a, o.b]) if (f.body.right > b.r.x && f.body.left < b.r.x + b.r.w && Math.abs(f.body.bottom - b.r.y) < 12 && f.body.velocity.y >= -5) move(f, 0, b.r.y - f.body.bottom);      // (riders stay on it)
      }
    },
  },
  glass: {
    run(o, dt, W) {
      o.n = o.n || 0;
      for (const f of landed(o, W, o.r)) { if ((f.fell || 0) < 60) continue; o.n++; W.touch(o, f); W.s.sfx.play('glassBreak', { x: f.x, vol: 0.35, rate: 1.6 }); }
      for (let i = 0; i < o.n; i++) { const x = o.r.x + 18 + ((i * 53) % (o.r.w - 36)); W.g.fillStyle(INK, 0.9).fillRect(x, o.r.y + 1, 1, 4).fillRect(x + 1, o.r.y + 5, 1, 3).fillRect(x - 2, o.r.y + 8, 3, 1).fillRect(x + 2, o.r.y + 7, 3, 1); }
      if (o.n >= 4) W.breakPart(o);
    },
  },
  domino: {
    make(o, W) { o.wall = W.box(o, o.r, true); o.fallT = -1; },
    boom(o, W) { if (o.fallT < 0) { o.fallT = 0; o.img.setVisible(false); W.shape(o.wall, null); W.s.sfx.play('land', { x: o.cx, rate: 0.7, vol: 1.3 }); } },
    strike(o, p, W) {
      if (o.fallT >= 0) return; const d = o.r.rot ? -1 : 1;
      if (d > 0 ? p.x < o.r.x + 18 : p.x > o.r.x + o.r.w - 18) this.boom(o, W); else W.s.sfx.play('block', { x: o.cx, vol: 0.5 });      // only from the back end
    },
    run(o, dt, W) {
      if (o.fallT < 0) return; const r = o.r, d = r.rot ? -1 : 1, was = o.fallT; o.fallT += dt; const base = r.y + r.h, start = d > 0 ? r.x : r.x + r.w;
      for (let i = 0; i < 6; i++) {
        const q = Math.max(0, Math.min(1, (o.fallT - i * 0.07) / 0.25)), a = q * q * Math.PI / 2, x = start + d * (i * 12 + 3), L = 36;
        W.g.lineStyle(8, INK, 1).lineBetween(x, base - 3, x + d * Math.sin(a) * L, base - 3 - Math.cos(a) * L); W.g.lineStyle(6, i % 2 ? 0x705c80 : 0x9a86a2, 1).lineBetween(x, base - 3, x + d * Math.sin(a) * (L - 1), base - 3 - Math.cos(a) * (L - 1));
      }
      if (was < 0.3 && o.fallT >= 0.3) {
        const x0 = d > 0 ? r.x : r.x - 36, zone = { x: x0, y: r.y, w: r.w + 36, h: r.h };
        for (const f of W.bodies()) if (hit(f.body, zone)) W.hurt(o, f, { dmg: 14, mul: 1.3, angle: 0.5, dir: d, all: true });
        W.s.cameras.main.shake(220, 0.008);
      }
      if (was < 0.7 && o.fallT >= 0.7) W.shape(o.wall, { x: d > 0 ? r.x : r.x - 36, y: base - 7, w: r.w + 36, h: 7 });      // lying flat: a floor, a little longer than the row
    },
  },
  drawbridge: {
    make(o, W) { o.b = W.box(o, o.r); o.up = false; o.cool = 0; const home = W.sf.isles[o.r.owner]; o.left = o.cx > home.x + home.w / 2; },      // the hinge is the end nearer its owner
    run(o, dt, W) {
      o.cool -= dt; const near = (f) => hit(f.body, { x: o.r.x - 34, y: o.r.y - 46, w: o.r.w + 68, h: 58 });
      const mine = W.bodies().some((f) => f.slot === o.r.owner && near(f)), foe = W.bodies().some((f) => f.slot !== o.r.owner && near(f));
      const want = foe && !mine ? true : mine ? false : o.up; if (want === o.up || o.cool > 0) return; o.cool = 0.8; o.up = want;
      const hx = o.left ? o.r.x : o.r.x + o.r.w - 12;
      if (want) for (const f of W.bodies()) if (stands(f, o.r)) { if (f.setVelocityY) f.setVelocityY(-380); if (f.setVelocityX) f.setVelocityX(o.left ? 150 : -150); W.touch(o, f); }
      W.shape(o.b, want ? { x: hx, y: o.r.y + 12 - o.r.w, w: 12, h: o.r.w } : o.r, want); o.img.setAngle(want ? (o.left ? -90 : 90) : 0).setPosition(want ? hx + 6 : o.cx, want ? o.r.y + 12 - o.r.w / 2 : o.cy); W.s.sfx.play('land', { x: o.cx, rate: 0.8 });
    },
  },
  elevator: {
    make(o, W) { o.b = W.box(o, o.r); o.at = 0; o.clock = 0; o.navAt = 0; },
    begin(o, W) { o.load = W.list.filter((q) => q !== o && !q.p.custom && q.p.kind !== 'summon' && Math.abs(q.r.y + q.r.h - o.r.y) < 2 && q.r.x < o.r.x + o.r.w && q.r.x + q.r.w > o.r.x); },
    run(o, dt, W) {
      o.clock += dt; const at = Math.round(-Math.max(-1, Math.min(1, Math.sin(o.clock * 0.9) * 1.35)) * 42 + 0), dy = at - o.at; if (!dy) return; o.at = at;
      const riders = W.bodies().filter((f) => stands(f, o.r));
      W.carry(o, 0, dy); for (const q of o.load || []) if (!q.broken) W.carry(q, 0, dy);
      for (const f of riders) { move(f, 0, dy); W.touch(o, f); }
      if (Math.abs(o.at - o.navAt) >= 6) { o.navAt = o.at; W.changed(); }
    },
  },
  bubbles: {
    make(o, W) { o.cells = [0, 1, 2, 3].map((i) => { const r = { x: o.r.x + 3 + i * 24, y: o.r.y, w: 18, h: 8 }; return { r, b: W.box(o, r), back: 0 }; }); },
    begin(o) { o.img.setVisible(false); },
    run(o, dt, W) {
      for (const c of o.cells) {
        if (c.back > 0) { if ((c.back -= dt) <= 0) W.shape(c.b, c.r); continue; }
        const f = W.bodies().find((q) => stands(q, c.r) && q.setVelocityY);
        if (f) { f.bubbleN = Math.min(4, (f.bubbleN || 0) + 1); f.bubbleAt = W.now; f.setVelocityY(-(260 + 55 * f.bubbleN)); f.jumpAge = -1; W.touch(o, f); c.back = 4; W.shape(c.b, null); W.s.spark(c.r.x + 9, c.r.y + 4, [[216, 250, 255], [106, 200, 255]], 8); W.s.sfx.play('jump', { x: f.x, rate: 1 + 0.15 * f.bubbleN }); }
      }
      for (const f of fighters(W)) if (f.bubbleN && grounded(f) && W.now - f.bubbleAt > 0.25) f.bubbleN = 0;
      this.draw(o, W);
    },
    draw(o, W) { for (const c of o.cells) if (!(c.back > 0)) { const x = c.r.x + 9, y = c.r.y + 7 + Math.round(Math.sin(o.t * 3 + c.r.x) * 1); W.g.fillStyle(0x6ac8ff, 0.45).fillCircle(x, y, 9); W.g.lineStyle(1, 0xd8faff, 1).strokeCircle(x, y, 9); W.g.fillStyle(0xffffff, 1).fillRect(x - 5, y - 5, 3, 2); } },
  },
  seed: {
    make(o, W) {
      const age = o.rec.age || 0, r = o.r;
      if (age >= 2) { o.hp = 0; W.box(o, r); o.img.setTexture(key('platforms/island')).setDisplaySize(r.w, r.h); o.pip.setPosition(r.x + 3, r.y + 6); }
      else if (age === 1) { W.box(o, { x: r.x - 12, y: r.y + r.h, w: 48, h: 12 }); o.img.setScale(1.5).setPosition(o.cx, o.cy - 6); }
    },
    run() {},
  },

  // ---------------------------------------------------------------- movement
  umbrella: {
    run(o, dt, W) {
      for (const f of fighters(W)) {
        if (!f.brolly && !(o.had || (o.had = new Set())).has(f.uid) && hit(f.body, o.r)) { f.brolly = { open: false }; o.had.add(f.uid); chime(W, f.x); W.touch(o, f); }
        const u = f.brolly; if (!u || u.owner && u.owner !== o) continue; u.owner = o; const falling = !grounded(f) && f.body.velocity.y > 40 && f.stun <= 0;
        if (falling && (u.open || (f.pad && f.pad.held) || (bot(W, f) && overVoid(W, f)))) { u.open = true; f.setVelocityY(Math.min(f.body.velocity.y, 45)); }
        if (u.open && grounded(f)) { f.brolly = null; continue; }
        const x = Math.round(f.x), y = Math.round(f.body.top) - (u.open ? 8 : 4), w = u.open ? 14 : 4;
        W.g.fillStyle(INK, 1).fillRect(x - w - 1, y - 4, w * 2 + 3, 6).fillRect(x, y, 2, 8); W.g.fillStyle(0xf05a40, 1).fillRect(x - w, y - 3, w * 2 + 1, 4); W.g.fillStyle(0xffd246, 1).fillRect(x - (w >> 1), y - 3, w, 4);
      }
    },
  },
  grapple: {
    run(o, dt, W) {
      const cx = o.cx, cy = o.r.y + 5;
      for (const f of fighters(W)) {
        let q = f.swing;
        if (!q && !grounded(f) && f.stun <= 0 && !(f.swungT > W.now) && Math.hypot(f.x - cx, f.y - cy) < 52 && ((f.pad && f.pad.pressed) || (bot(W, f) && f.body.velocity.y > 40 && overVoid(W, f)))) {
          const d = Math.sign(f.body.velocity.x) || f.facing; q = f.swing = { o, d, t: 0, R: Math.max(24, Math.min(40, Math.hypot(f.x - cx, f.y - cy))) }; W.touch(o, f); W.s.sfx.play('whoosh', { x: f.x, rate: 1.2 });
        }
        if (!q || q.o !== o) continue; q.t += dt / 0.4; const a = Math.min(1, q.t) * Math.PI;
        if (f.stun > 0) { f.swing = null; continue; }
        f.body.reset(cx - q.d * q.R * Math.cos(a), cy + q.R * Math.sin(a)); W.g.lineStyle(1, 0xfff29a, 1).lineBetween(cx, cy, f.x, f.y - 8);
        if (q.t >= 1) { f.swing = null; f.swungT = W.now + 0.8; f.setVelocity(q.d * 230, -330); f.jumpAge = -1; f.airJumps = Math.max(f.airJumps || 0, 1); f.blastUsed = false; }
      }
    },
  },
  skates: {
    run(o, dt, W) {
      if (!o.used) { const f = fighters(W).find((q) => !q.skate && hit(q.body, o.r)); if (f) { f.skate = { o, t: 5, d: f.facing || 1 }; taken(o); chime(W, f.x, 0.9); W.touch(o, f); } }
      for (const f of W.s.fighters) {
        const q = f.skate; if (!q || q.o !== o) continue; q.t -= dt; const b = f.body;
        const foe = fighters(W).find((e) => e !== f && hit(b, { x: e.body.left, y: e.body.top, w: e.body.right - e.body.left, h: e.body.bottom - e.body.top }));
        if (foe) W.hurt({ r: { owner: f.slot } }, foe, { dmg: 10, mul: 1.4, angle: 0.6, dir: q.d });
        if (f.dead || f.stun > 0 || q.t <= 0 || foe || b.blocked.left || b.blocked.right) { f.skate = null; continue; }
        if (bot(W, f) && grounded(f) && W.sf.nav.floor(f.x + q.d * 26, b.bottom) > 1e8) q.d = -q.d;      // (a bot turns round at an edge)
        f.setVelocityX(q.d * 210); f.facing = q.d; if (Math.random() < dt * 30) W.s.spark(Math.round(f.x - q.d * 7), Math.round(b.bottom - 1), [[255, 190, 60], [255, 255, 255]], 1);
      }
    },
  },
  zip: {
    run(o, dt, W) {
      const q = W.partner(o); o.img.setAlpha(q ? 1 : 0.45); if (!q || o.p.pairOf) return;
      const [hi, lo] = o.cy <= q.cy ? [o, q] : [q, o], a = { x: hi.cx, y: hi.r.y + 4 }, b = { x: lo.cx, y: lo.r.y + 4 }, len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      W.g.lineStyle(3, INK, 1).lineBetween(a.x, a.y, b.x, b.y); W.g.lineStyle(1, 0xfff29a, 1).lineBetween(a.x, a.y, b.x, b.y);
      for (const f of fighters(W)) {
        let z = f.zip;
        if (!z && f.stun <= 0 && !(f.zipT > W.now) && hit(f.body, { x: a.x - 6, y: a.y - 8, w: 12, h: 30 })) { z = f.zip = { o, t: 0, hit: new Set() }; W.touch(o, f); W.s.sfx.play('whooshLow', { x: f.x, rate: 1.5 }); }
        if (!z || z.o !== o) continue; z.t += dt * 230 / len; const k = Math.min(1, z.t), jump = z.t * len > 20 && f.pad && f.pad.pressed;
        if (f.stun > 0 || jump) { f.zip = null; f.zipT = W.now + 1; if (jump) f.setVelocityY(-300); continue; }
        f.body.reset(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + 18);
        for (const e of W.bodies()) if (e !== f && !z.hit.has(e) && Math.abs(e.x - f.x) < 16 && Math.abs(e.body.bottom - f.body.bottom) < 24) { z.hit.add(e); W.hurt({ r: { owner: f.slot } }, e, { dmg: 9, mul: 1.3, angle: 0.5, dir: Math.sign(b.x - a.x) || 1 }); }
        if (z.t >= 1) { f.zip = null; f.zipT = W.now + 1; f.setVelocity((Math.sign(b.x - a.x) || 1) * 120, -220); f.airJumps = Math.max(f.airJumps || 0, 1); }
      }
    },
  },
  net: {
    run(o, dt, W) {
      const r = o.r; o.sag = Math.max(0, (o.sag || 0) - dt * 4);
      for (const f of W.bodies()) {
        const b = f.body; if (b.velocity.y < 60 || b.right < r.x || b.left > r.x + r.w || b.bottom < r.y || b.bottom > r.y + r.h + 8 || !f.setVelocityY) continue;
        f.setVelocityY(-440); f.jumpAge = -1; f.airJumps = Math.max(f.airJumps || 0, 1); f.blastUsed = false; o.sag = 1; W.touch(o, f); W.s.sfx.play('jump', { x: f.x, rate: 0.7, vol: 1.1 });
      }
      o.img.setPosition(o.cx, o.cy + Math.round(o.sag * 4));
    },
  },
  glider: {
    run(o, dt, W) {
      if (!o.used) { const f = fighters(W).find((q) => !q.ride && q.stun <= 0 && hit(q.body, o.r)); if (f) { f.ride = { o, t: 0, d: o.r.rot ? -1 : 1, img: W.s.add.image(f.x, f.y, key('gadgets/glider')).setFlipX(!!o.r.rot).setDepth(5) }; taken(o); o.img.setVisible(false); W.touch(o, f); W.s.sfx.play('whoosh', { x: f.x, rate: 0.8 }); f.setVelocityY(-160); } }
      for (const f of W.s.fighters) {
        const q = f.ride; if (!q || q.o !== o) continue; q.t += dt;
        const off = f.dead || f.stun > 0 || q.t > 9 || (q.t > 0.4 && f.pad && f.pad.pressed) || (q.d > 0 ? f.x > W.s.arena.w - 90 : f.x < 90) || (bot(W, f) && q.t > 1 && !overVoid(W, f) && fighters(W).some((e) => e !== f && Math.abs(e.x - f.x) < 60));
        if (off) { q.img.destroy(); f.ride = null; continue; }
        const up = q.t < 0.25 ? -90 : ((f.pad && f.pad.moveY) || 0) * 80 + 6; f.setVelocityX(q.d * 150); f.setVelocityY(up); f.facing = q.d; f.airJumps = Math.max(f.airJumps || 0, 1); q.img.setPosition(Math.round(f.x), Math.round(f.body.bottom + 6));
      }
    },
  },
  swap: {
    run(o, dt, W) {
      for (const f of fighters(W)) {
        if (!f.totem && !(o.had || (o.had = new Set())).has(f.uid) && hit(f.body, o.r)) { f.totem = o; o.had.add(f.uid); chime(W, f.x, 0.8); W.touch(o, f); }
        if (f.totem !== o) continue; const x = Math.round(f.x), y = Math.round(f.body.top) - 12 + Math.round(Math.sin(o.t * 5));
        W.g.fillStyle(INK, 1).fillRect(x - 6, y - 4, 12, 9); W.g.fillStyle(0xb878f8, 1).fillRect(x - 5, y - 3, 10, 7); W.g.fillStyle(0xffffff, 1).fillRect(x - 3, y - 1, 2, 2).fillRect(x + 1, y - 1, 2, 2);
        if (bot(W, f) && f.body.velocity.y > 120 && overVoid(W, f)) this.use(o, f, W);
      }
    },
    use(o, f, W) {
      if (f.totem !== o) return false; const l = fighters(W).filter((e) => e !== f); if (!l.length) return false; const e = l[Math.floor(Math.random() * l.length)];
      const a = [f.x, f.y, f.body.velocity.x, f.body.velocity.y], b = [e.x, e.y, e.body.velocity.x, e.body.velocity.y]; f.totem = null;
      for (const [who, to] of [[f, b], [e, a]]) { who.swing = who.zip = null; who.body.reset(to[0], to[1]); who.setVelocity(to[2], to[3]); W.s.spark(Math.round(to[0]), Math.round(to[1]), [[240, 208, 255], [184, 120, 248]], 16); }
      W.sf.ledger.touch(e.slot, f.slot, W.now); W.s.sfx.play('whooshLow', { x: f.x, rate: 2 }); W.sf.say(f.slot, 'SWAPPED PLACES'); return true;
    },
  },
  flag: {
    run(o, dt, W) {
      if (o.spent) { o.img.setAlpha(0.3); return; }
      for (const f of fighters(W)) if (f.check !== o && hit(f.body, o.r)) { for (const q of W.s.fighters) if (q.check === o) q.check = null; f.check = o; o.pip.setFillStyle(W.sf.color(f.slot)).setSize(8, 8); chime(W, f.x, 1.6); W.s.popText(o.cx, o.r.y - 6, 'CHECKPOINT!', [255, 214, 70]); }
    },
  },
};
