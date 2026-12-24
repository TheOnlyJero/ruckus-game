/** The world minds its own business: weather, small animals that run from fights and explosions, and a crowd that picks a favourite and boos whoever hides. Only for the eye (tomatoes hurt a little). */
import { thing, texOnce, box, ell, disc, line, poly, canvas } from './paint.js';
import { pic } from './cc0art.js';
const rnd = (a, b) => a + Math.random() * (b - a);

// hand placed pixels, facing right, feet on row 12. f = the second frame
const bits = (c, rows, pal) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) box(c, 1 + i, 1 + j, 1, 1, pal[r[i]]); });
/** the animals: real CC0 sprites (cc0art.js), two frames each. These two fly */
const FLY = new Set(['bat', 'bee']);
/** what falls, floats or blows: [colours, how many, vx, vy, size, sway] */
const SKY = {
  rain: [[0x9ad0ff, 0xd8f0ff], 60, -70, 430, 0, 0], snow: [[0xffffff, 0xd8ecff], 46, -12, 32, 2, 16], sand: [[0xf0c890, 0xffe0b0], 40, -260, 12, 0, 4], spores: [[0xd8ffb0, 0xffd0f0], 24, 6, -14, 2, 12], sprinkles: [[0xff6a9a, 0x5ad8ff, 0xffe066, 0x8ae07a], 24, 0, 46, 3, 10], glitter: [[0xffffff, 0xa0f0ff, 0xffb0f0], 26, 0, 9, 1, 6], bubbles: [[0xd8f8ff, 0xffffff], 20, 4, -36, 4, 12], leaves: [[0xffa040, 0x8ad85a, 0xffd84a], 18, -30, 38, 3, 26], confetti: [[0xff5a7a, 0x5ab8ff, 0xffe04a, 0xffffff], 26, 0, 40, 3, 16], smoke: [[0xb0a8b8, 0xd8d0dc], 12, 14, -20, 5, 10], paper: [[0xffffff, 0xe8e0c8], 9, -40, 26, 5, 30], embers: [[0xffb040, 0xff6a2a, 0xffe08a], 30, 8, -44, 2, 14], fireflies: [[0xfff0a0, 0xd8ff9a], 14, 2, -3, 2, 22], clear: null,
};
const HOME = { chamber: ['clear', 'ladybug'], desert: ['sand', 'scorpion'], scorched: ['embers', 'bat'], ruins: ['fireflies', 'mouse'], skyforge: ['clear', null] };

export class Alive {
  constructor(w) {
    this.w = w; const s = this.s = w.s, W = s.wildWorld, id = W ? null : w.stage, [sky, beast] = W ? [W.g.weather, W.g.b.critter] : HOME[id] || ['clear', null]; this.sky = SKY[sky]; this.t = 0; this.gust = 0;
    this.g = s.add.graphics().setDepth(56); const V = s.view, n = this.sky ? this.sky[1] : 0; this.drops = Array.from({ length: n }, () => ({ x: rnd(0, V.w), y: rnd(0, V.h), p: rnd(0, 6.3), k: rnd(0.6, 1.3), c: Math.floor(rnd(0, 9)) }));
    this.beasts = []; const A = s.arena; if (beast && !s.skyforge) { for (const f of [0, 1]) texOnce(s, `beast_${beast}${f}`, () => pic(`${beast}${f}`)); const spots = W ? W.g.segs.map((q) => [Math.max(10, q.x0 + 10), Math.min(A.w - 10, q.x1 - 10)]) : [[14, A.w - 14]]; for (let i = 0; i < Math.min(12, Math.round(A.w / 170) + 1); i++) { const q = spots[i % spots.length]; this.beasts.push({ k: beast, x: rnd(q[0], q[1]), y: A.gy, x0: q[0], x1: q[1], vx: 0, vy: 0, t: rnd(0, 3), fear: 0, im: s.add.image(0, 0, `beast_${beast}0`).setOrigin(0.5, 1).setDepth(-3) }); } }
    this.crowd = []; this.mood = 0; this.fav = null; this.heat = new Map(); this.lazy = new Map(); if (w.full && !s.skyforge && !s.horde && !w.game && (!W || W.g.shape === 'flat') && !(W && W.g.b.paper)) this.gather();
  }
  gather() {
    const s = this.s, A = s.arena, cols = ['#5a4a7a', '#4a6a8a', '#7a4a6a', '#4a7a6a', '#7a6a4a'];
    cols.forEach((col, i) => { [0, 1, 2].forEach((p) => texOnce(s, `fan_${i}${p}`, () => { const t = canvas(13, 20), c = t.getContext('2d'); disc(c, 6.5, 6, 2.8, col); box(c, 6, 8, 2, 7, col); if (p === 1) { line(c, 6, 10, 2, 5, 1, col); line(c, 7, 10, 11, 5, 1, col); } else if (p === 2) { line(c, 6, 10, 9, 8, 1, col); line(c, 7, 10, 10, 7, 1, col); } else { line(c, 6, 10, 3, 13, 1, col); line(c, 7, 10, 10, 13, 1, col); } line(c, 6, 15, 4, 19, 1, col); line(c, 7, 15, 9, 19, 1, col); return t; })); });
    const n = Math.min(64, Math.round(A.w / 13)); for (let i = 0; i < n; i++) { const c = Math.floor(rnd(0, 5)); this.crowd.push({ x: (i + rnd(0.1, 0.9)) * A.w / n, c, p: rnd(0, 6.3), h: rnd(0.8, 1.15), im: s.add.image(0, 0, `fan_${c}0`).setOrigin(0.5, 1).setDepth(-5.5).setAlpha(0.8) }); }
  }
  /** everybody near here runs */
  scare(x, y, r = 120) { for (const b of this.beasts) if (Math.abs(b.x - x) < r) { b.fear = 2.2; b.vx = (Math.sign(b.x - x) || 1) * rnd(120, 190); b.vy = FLY.has(b.k) ? -170 : -110; } }
  /** a blow landed: the crowd likes it */
  cheer(att, vic, n) { this.mood = Math.min(1, this.mood + 0.06 + n * 0.015); this.heat.set(att, (this.heat.get(att) || 0) + 1); this.lazy.set(att, 0); let best = null, m = 3; for (const [f, h] of this.heat) if (h > m) { m = h; best = f; } if (best && best !== this.fav) { this.fav = best; } }
  roar() { this.mood = 1; if (this.crowd.length) this.s.sfx.play('cheer', { vol: 0.8 }); }
  update(rdt, dt) {
    this.t += dt; const s = this.s, A = s.arena, Q = s.camera.rect, g = this.g.clear();
    if (this.sky) { const [cols, , vx, vy, sz, sway] = this.sky, wx = vx + this.w.wind * 2; for (const d of this.drops) { d.x += (wx * d.k + Math.sin(this.t * 1.7 + d.p) * sway) * dt; d.y += vy * d.k * dt; if (d.x < -12) d.x += Q.w + 24; if (d.x > Q.w + 12) d.x -= Q.w + 24; if (d.y < -12) d.y += Q.h + 24; if (d.y > Q.h + 12) d.y -= Q.h + 24; const x = Math.round(Q.x + d.x), y = Math.round(Q.y + d.y), c = cols[d.c % cols.length], a = vy < 20 && vy > -20 && sz < 3 && vx > -100 ? 0.5 + 0.5 * Math.sin(this.t * 4 + d.p) : 0.8; g.fillStyle(c, a); if (sz === 0) { if (vx < -200) g.fillRect(x, y, 9, 1); else g.fillRect(x, y, 1, 7); } else if (sz === 4) { g.lineStyle(1, c, 0.8).strokeCircle(x, y, 1.5 + 2 * d.k); } else if (sz === 5) g.fillRect(x, y, 5 * d.k, 4 * d.k); else g.fillRect(x, y, sz, Math.max(1, sz > 2 ? 2 : sz)); } }
    for (const b of this.beasts) {
      b.t -= dt; b.fear = Math.max(0, b.fear - dt); if (!b.fear) for (const f of s.fighters) if (!f.dead && Math.abs(f.x - b.x) < 26 && Math.abs(f.body.bottom - b.y) < 30) { b.fear = 1.4; b.vx = (Math.sign(b.x - f.x) || 1) * rnd(90, 150); b.vy = FLY.has(b.k) ? -150 : -80; }
      if (!b.fear && b.t <= 0) { b.t = rnd(0.8, 3); b.vx = Math.random() < 0.45 ? 0 : rnd(-26, 26) * (b.k === 'snail' ? 0.3 : 1); if (FLY.has(b.k) && Math.random() < 0.5) b.vy = -50; } if (FLY.has(b.k) && b.fear > 0.6) b.vy = -90 - 30 * Math.sin(this.t * 20); else b.vy += 420 * dt; b.x += b.vx * dt; b.y = Math.min(A.gy, b.y + b.vy * dt); if (b.y >= A.gy) b.vy = 0; if (b.x < b.x0 || b.x > b.x1) { b.x = Math.max(b.x0, Math.min(b.x1, b.x)); b.vx *= -1; }
      const mv = Math.abs(b.vx) > 3 || b.y < A.gy - 1; b.im.setPosition(Math.round(b.x), Math.round(b.y)).setFlipX(b.vx < 0 || (b.vx === 0 && b.im.flipX)).setTexture(`beast_${b.k}${mv ? Math.floor(this.t * (b.fear ? 16 : 6)) % 2 : 0}`);
    }
    if (!this.crowd.length) return; this.mood = Math.max(0, this.mood - dt * 0.16); const boo = this.boo > 0; this.boo = Math.max(0, (this.boo || 0) - dt);
    for (const c of this.crowd) { const up = this.mood * Math.abs(Math.sin(this.t * (6 + 3 * c.h) + c.p)), p = boo ? 2 : this.mood > 0.35 && up > 0.3 ? 1 : 0; c.im.setPosition(Math.round(c.x), Math.round(A.gy + (this.w.stage === 'desert' || this.w.stage === 'scorched' ? -13 : 5) - up * 9)).setTexture(`fan_${c.c}${p}`).setFlipX(!!this.fav && this.fav.x < c.x); if (this.fav && !this.fav.dead && (c.c + Math.round(c.p)) % 4 === 0 && this.mood > 0.2) { const n = this.fav.colors.near; g.fillStyle((n[0] << 16) | (n[1] << 8) | n[2], 0.95).fillRect(c.im.x - 4, c.im.y - 27, 8, 6); g.fillStyle(0xffffff, 0.9).fillRect(c.im.x - 2, c.im.y - 25, 4, 1).fillRect(c.im.x - 1, c.im.y - 23, 2, 1); } }
    if (s.match.state === 'fight' && !s.netSession) for (const f of s.fighters) {      // boo!
      const near = s.fighters.some((o) => o !== f && !o.dead && Math.abs(o.x - f.x) < 95); let l = (this.lazy.get(f) || 0); l = f.dead || f.move || near || (s.training) ? 0 : l + dt; this.lazy.set(f, l);
      if (l > 9) { this.lazy.set(f, 5.5); this.boo = 2.4; s.sfx.play('boo', { x: f.x }); s.popText(f.x, f.y - 44, 'BOO!', [255, 90, 90]); for (let i = 0; i < 4; i++) { const x0 = f.x + rnd(-120, 120), r = s.add.circle(x0, A.gy - 4, 4, 0xe0343c).setDepth(62); s.tweens.add({ targets: r, x: f.x, duration: 520 + i * 90, ease: 'Linear' }); s.tweens.add({ targets: r, y: Math.min(A.gy - 110, f.y - 60), duration: 270 + i * 45, ease: 'Quad.easeOut', yoyo: true, onComplete: () => { if (!f.dead && s.match.state === 'fight') { f.percent += 1; f.flash = 0.06; s.spark(Math.round(f.x), Math.round(f.y - 10), [[224, 52, 60], [122, 200, 80]], 8); s.sfx.play('splash', { x: f.x, vol: 0.6 }); } r.destroy(); } }); } }
    }
  }
}
