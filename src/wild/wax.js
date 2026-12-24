/**
 * CRAYON's power (no button, no item): he draws. Every jump leaves a wax line behind him, and when he lands the floor closes the shape.
 * Is somebody inside? Then the shape gets coloured in, they are stuck in it, and it comes alive. What it becomes depends on the jump:
 *   tall (straight up over them)  = a ROCKET: carries them up and pops
 *   round (a walking jump over)   = a BOMB: blows up on the spot
 *   wide (a leap at full run)     = a CAR: drives off the way he faces and runs people over
 * It costs WAX: he has two drawings in him. The tip of his head wears down, and with no wax there is no line. Wax grows back slowly, faster when he lands hits. A hit in the air snaps the line.
 * The line is made on both sides online (from where he is); the drawing itself is made by the host and sent as one event (NetSession 'doodle').
 */
import { canvas, texOnce } from './paint.js';

const FULL = 2, REGROW = 0.22, PER_HIT = 0.2, MODES = ['rocket', 'bomb', 'car'], WORD = { rocket: 'WHEEE!', bomb: 'TICK TICK', car: 'BEEP BEEP!' };
const hex = (c) => (c[0] << 16) | (c[1] << 8) | c[2], css = (c) => `rgb(${c.join(',')})`, mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
/** the two wax colours of a fighter. Black wax gets a grey edge, or nobody would see it at night */
const wax = (f) => { const n = f.colors.near, dark = n[0] + n[1] + n[2] < 90; return [n, dark ? [145, 128, 145] : mix(n, [255, 255, 255], 0.45)]; };

// ---- the three drawings: one letter a pixel. o = line, w = wax, l = lighter wax
const ART = {
  bomb: ['.............ll..', '............o..l.', '...........o.....', '......ooooo......', '....oowwwwwoo....', '...owwllwwwwwo...', '..owwllwwwwwwwo..', '..owllwwwwwwwwo..', '.owwlwwwwwwwwwwo.', '.owwwwwwwwwwwwwo.', '.owwwwwwwwwwwwwo.', '.owwwwwwwwwwwwwo.', '..owwwwwwwwwwwo..', '..owwwwwwwwwwwo..', '...owwwwwwwwwo...', '....oowwwwwoo....', '......ooooo......'],
  rocket: ['.......o.......', '......owo......', '.....owwwo.....', '.....olwwo.....', '....olwwwwo....', '....olwwwwo....', '....olooowo....', '....oolllooo...', '....oolllowo...', '....olooowo....', '....olwwwwo....', '....olwwwwo....', '...oolwwwwoo...', '..owolwwwwowo..', '.owwolwwwwowwo.', '.owoolwwwwoowo.', '.oo.ooooooo.oo.', '.....olllo.....', '......olo......', '.......o.......'],
  car: ['.......oooooooo.........', '......ollolllllo........', '.....olllollllllo.......', '....ollllolllllllo......', '.oooooooooooooooooooooo.', 'owllwwwwwwwwwwwwwwwwwwwo', 'owwwwwwwwwwwwwwwwwwwwllo', 'owwwwwwwwwwwwwwwwwwwwwwo', 'owwwoooowwwwwwwoooowwwwo', '.ooolwwloooooooolwwlooo.', '...owllwo.....owllwo....', '...owllwo.....owllwo....', '...olwwlo.....olwwlo....', '....oooo.......oooo.....'],
};
function picture(s, mode, f) {
  const [n, l] = wax(f); return texOnce(s, `wax_${mode}_${hex(n)}`, () => { const a = ART[mode], cv = canvas(a[0].length, a.length), c = cv.getContext('2d'), col = { o: '#000000', w: css(n), l: css(l) }; a.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') { c.fillStyle = col[r[x]]; c.fillRect(x, y, 1, 1); } }); return cv; });
}
const inside = (p, x, y) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; };
const mid = (v) => (v.body && !v.puppet ? (v.body.top + v.body.bottom) / 2 : v.y);

export class Wax {
  constructor(s, f) { this.s = s; this.f = f; this.left = FULL; this.line = []; this.air = false; this.g = s.add.graphics().setDepth(3); this.live = []; this.fills = []; }
  /** where his feet are, on either side of the net */
  feet() { const f = this.f, s = this.s; return f.puppet ? f.y + (s.arena.gy - s.standY) : f.body.bottom; }
  ground() { const f = this.f; return f.puppet ? f.ground : f.body.blocked.down || f.body.touching.down; }
  step(dt, sim) {
    const f = this.f, s = this.s, up = !this.ground(), y = this.feet() - 5;
    this.left = Math.min(FULL, this.left + REGROW * dt); f.animator.renderer.wax = Math.min(1, this.left / FULL);
    if (f.dead || f.stun > 0 || f.hurtKeyNow) { if (this.air && this.line.length > 4) s.spark(Math.round(f.x), Math.round(f.y), wax(f), 5); this.air = false; this.line = []; }
    else if (up) { if (!this.air) { this.air = true; this.line = this.left >= 1 ? [[f.x, y]] : []; } const q = this.line[this.line.length - 1]; if (q && Math.hypot(f.x - q[0], y - q[1]) > 80) this.line = [[f.x, y]]; else if (q && Math.hypot(f.x - q[0], y - q[1]) > 3) this.line.push([f.x, y]); if (this.line.length > 160) this.line.shift(); }
    else if (this.air) { this.air = false; if (this.line.length > 6) { this.line.push([f.x, y]); if (sim) this.close(); } this.fade = this.line; this.fadeT = 0.3; this.line = []; }
    this.fadeT = Math.max(0, (this.fadeT || 0) - dt);
    for (const d of this.live) this.run(d, dt, sim); this.live = this.live.filter((d) => { if (!d.dead) return true; d.im.destroy(); return false; });
    this.fills = this.fills.filter((q) => (q.t -= dt) > 0); this.look();
  }
  foes() { const f = this.f; return this.s.targets.filter((v) => v !== f && !v.dead && v.team !== f.team && v.receive); }
  caught(p) { return this.foes().filter((v) => { const y = mid(v); return inside(p, v.x, y) || inside(p, v.x, y + 9); }); }
  close() {
    const f = this.f, s = this.s, p = this.line, got = this.caught(p); if (!got.length || !s.match.fighting && !s.training) return;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const k = (x1 - x0) / Math.max(1, y1 - y0), m = k < 0.95 ? 0 : k > 1.32 ? 2 : 1, stuck = [];
    for (const v of got) { const r = v.receive({ src: f, id: ++s.bombId + 9900, dmg: 4, dir: Math.sign(v.x - f.x) || f.facing, knock: { angle: 1.4, mul: 0.05 }, reaction: 'fold' }); if (r === 'hit') { f.stats.hits++; f.stats.dealt += 4; if (!v.boss) { stuck.push(v); if (v.holdT !== undefined) v.holdT = Math.max(v.holdT, 0.6); } } }
    if (!stuck.length && !got.some((v) => v.boss)) return;      // (blocked: a shield keeps you out of the picture)
    this.k = k; this.left -= 1; const v = stuck[0] || got[0], q = p.filter((_, i) => i % 3 === 0 || i === p.length - 1).map((a) => [Math.round(a[0]), Math.round(a[1])]);
    s.doodle(s.bodies.indexOf(f), m, Math.round(v.x), Math.round(m === 2 ? this.feet() : mid(v)), f.facing, q); const d = this.live[this.live.length - 1]; d.stuck = stuck; d.hit = new Set();
    s.popText(v.x, v.y - 38, WORD[MODES[m]], [255, 255, 255]); s.sfx.play(m === 2 ? 'honk' : 'critPop', { x: v.x, rate: m === 0 ? 1.5 : 1 }); s.hitStop(0.05);
  }
  /** the picture of it, on both sides (GameScene.doodle) */
  add(m, x, y, dir, p) {
    const s = this.s, mode = MODES[m], im = s.add.image(x, y, picture(s, mode, this.f)).setOrigin(0.5, m === 2 ? 1 : 0.5).setDepth(6).setScale(0.4).setFlipX(m === 2 && dir < 0); this.fills.push({ p, t: 0.45 }); if (s.guest) this.left -= 1;
    this.live.push({ mode, im, x, y, y0: y, dir, t: 0, stuck: [], hit: new Set() });
  }
  hurt(v, dmg, dir, angle, mul) { const s = this.s, f = this.f, r = v.receive({ src: f, id: ++s.bombId + 9900, dmg, dir, knock: { angle, mul }, reaction: 'snap' }); if (r === 'hit') { f.stats.hits++; f.stats.dealt += dmg; s.fx('big', Math.round(v.x), Math.round(v.y - 4), dir); s.sfx.play('hitMed', { x: v.x }); } return r; }
  run(d, dt, sim) {
    const s = this.s, f = this.f, go = d.mode === 'bomb' ? 0.7 : 0.4; d.t += dt; const pop = Math.min(1, d.t / 0.14), hold = d.t < go;
    if (sim) for (const v of d.stuck) if (!v.dead && hold) { v.setVelocity(0, v.body.velocity.y > 0 ? v.body.velocity.y : 0); if (v.holdT !== undefined) v.holdT = Math.max(v.holdT, 0.1); }
    if (d.mode === 'bomb') { if (!hold) { d.dead = true; if (sim) s.explode({ x: Math.round(d.x), y: Math.round(d.y), owner: f, kind: 'blastS', dmg: 8, radius: 40 }); } else d.im.setAngle(8 * Math.sin(d.t * 40)); }
    else if (d.mode === 'rocket') {
      if (!hold) { d.y = d.y0 - 280 * Math.pow(d.t - go, 1.5); if (Math.random() < dt * 40) s.spark(Math.round(d.x), Math.round(d.y + 12), [[251, 167, 15], [254, 233, 85]], 1); if (sim) for (const v of d.stuck) if (!v.dead) { v.setPosition(d.x, d.y - 24 + (v.y - mid(v))); v.setVelocity(0, -200); if (v.holdT !== undefined) v.holdT = 0.1; } }
      if (d.t > go + 0.55) { d.dead = true; if (sim) { s.explode({ x: Math.round(d.x), y: Math.round(d.y), owner: f, kind: 'blastS', dmg: 6, radius: 44 }); } }
    } else {
      if (!hold) { d.x += d.dir * 330 * dt; const fl = s.floorAt(d.x, d.y - 8); d.vy = (d.vy || 0) + 900 * dt; d.y += d.vy * dt; if (fl != null && d.y >= fl) { d.y = fl; d.vy = 0; } if (Math.random() < dt * 24) s.spark(Math.round(d.x - d.dir * 12), Math.round(d.y - 2), wax(f), 1); }
      if (sim && !hold) for (const v of this.foes()) if (!d.hit.has(v) && Math.abs(v.x - d.x) < 28 && Math.abs(mid(v) - (d.y - 12)) < 30) { d.hit.add(v); this.hurt(v, 8, d.dir, 0.75, 1.25); }
      if (d.t > go + 1.1 || d.x < -30 || d.x > s.arena.w + 30 || d.y > s.arena.h + 60) { d.dead = true; s.spark(Math.round(d.x), Math.round(d.y - 8), wax(f), 10); }
    }
    d.im.setPosition(Math.round(d.x), Math.round(d.y) - (d.mode === 'car' && !hold ? Math.floor(d.t * 14) % 2 : 0)).setScale(pop < 1 ? 0.6 + 1.4 * pop : 2);
  }
  stroke(p, c, a, dash) { const g = this.g; g.fillStyle(c, a); for (let i = 1; i < p.length; i++) { const [x, y] = p[i - 1], dx = p[i][0] - x, dy = p[i][1] - y, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 2)); for (let k = 0; k < n; k++) if (!dash || (k >> 1) % 2) g.fillRect(Math.round(x + dx * k / n) - 1, Math.round(y + dy * k / n) - 1, dash ? 2 : 3, dash ? 2 : 3); } }
  look() {
    const g = this.g, f = this.f, [n, l] = wax(f).map(hex); g.clear(); const draw = (p, a) => { this.stroke(p, n, a); g.fillStyle(l, a); for (let i = 0; i < p.length; i++) g.fillRect(Math.round(p[i][0]) - 1, Math.round(p[i][1]) - 1, 2, 1); };
    if (this.fadeT > 0 && this.fade) draw(this.fade, this.fadeT / 0.3);
    if (this.line.length > 1) { draw(this.line, 1); if (this.line.length > 6 && !this.s.guest && this.caught(this.line.concat([[f.x, this.line[0][1]]])).length) this.stroke([[f.x, this.feet() - 5], [f.x, this.line[0][1]], this.line[0]], l, 1, true); }      // the dotted line: land now and they are in it
    for (const q of this.fills) {      // coloured in, the way a child does it: slanted strokes that stop at the edge
      let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (const [x, y] of q.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const a = Math.min(1, q.t / 0.2), done = 1 - Math.max(0, q.t - 0.27) / 0.18;
      g.fillStyle(n, 0.75 * a); for (let y = y0; y < y1; y += 2) for (let x = x0; x < x0 + (x1 - x0) * done; x += 2) if ((x + y - x0 - y0) % 10 < 5 && inside(q.p, x, y)) g.fillRect(x, y, 2, 2); this.stroke(q.p.concat([q.p[0]]), n, a);
    }
  }
  destroy() { this.g.destroy(); this.live.forEach((d) => d.im.destroy()); this.live = []; }
}
/** he hit somebody: a little wax back */
export const waxHit = (f) => { if (f.wax) f.wax.left = Math.min(FULL, f.wax.left + PER_HIT); };
