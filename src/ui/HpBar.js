/**
 * The HP bar of the bosses and the enemies (Horde mode). One HpBar object per bar; it only remembers its own state, the caller hands it the shared Graphics every frame:
 *   bar.draw(g, x, y, w, h, hp, hpMax)   (x, y = top-left of the fill track, in game pixels)
 * What it does:
 *  1. FRAME: ink outline + a light inner rim (the paper-and-ink look of the game) around a dark hatched track, so what is left is easy to read; the boss also gets corner studs and quarter ticks.
 *  2. FLOW: the fill is a diagonal stripe pattern that scrolls in SCREEN space and is only clipped by the fill width: it never stretches or squashes while the bar drains.
 *  3. TRAIL: a pale strip between the new HP and the HP you had before the hit.
 *  4. SHRINK: the trail holds a blink, then closes to the new HP over 0.5 s (smoothstep, so it eases in and out). A second hit mid-way starts from where the trail is now.
 *  5. SPARKS: embers fly off the trail's shrinking edge, only while it is closing.
 *  6. SHAKE: the whole bar jolts on impact, harder for a bigger bite, and settles in 0.2 s.
 */
const INK = 0x16101a, RIM = 0xe6dfcc, TRACK = 0x2a1620, HATCH = 0x3b2030, TRAIL = 0xfff0c0, GOLD = 0xffd34a;
const THEMES = {
  boss: { base: 0xc9283a, light: 0xff6a5a, dark: 0x8c1c2c, low: [0xe8641e, 0xffa04a, 0xb04010], sparks: [0xfff0b0, 0xffb040, 0xff5a3c] },
  enemy: { base: 0x3fbf4d, light: 0x9af27a, dark: 0x27873a, low: [0xe8641e, 0xffa04a, 0xb04010], sparks: [0xeaffc0, 0x9af27a, 0xffe070] },
};
const HOLD = 90, SHRINK = 500, SHAKE = 200;      // ms: how long the trail waits, how long it takes to close, how long the bar shakes
const smooth = (p) => p * p * (3 - 2 * p);

export class HpBar {
  constructor(scene, kind = 'enemy') {
    this.scene = scene; this.kind = kind; this.th = THEMES[kind] || THEMES.enemy;
    this.last = null; this.trail = 1; this.from = 1; this.t0 = 0; this.shakeT = -1e9; this.shakeMag = 0; this.parts = []; this.pt = 0;
  }
  /** the trail's width as a fraction, right now */
  trailAt(now, f) {
    if (now < this.t0) return Math.max(f, this.from);
    const p = Math.min(1, (now - this.t0) / SHRINK); return Math.max(f, this.from + (f - this.from) * smooth(p));
  }
  draw(g, x, y, w, h, hp, hpMax) {
    const sc = this.scene, now = sc.time.now, big = this.kind === 'boss', th = this.th, f = Math.max(0, Math.min(1, hp / hpMax));
    // --- impact: remember the bite, start the trail from wherever it is now, shake
    if (this.last === null) { this.last = f; this.trail = this.from = f; }
    if (f < this.last - 1e-4) {
      this.from = this.trailAt(now, this.last); this.t0 = now + HOLD; this.shakeT = now; this.shakeMag = Math.min(big ? 3 : 1.6, (big ? 1 : 0.6) + (this.last - f) * (big ? 16 : 8));
    } else if (f > this.last + 1e-4) { this.from = f; this.t0 = now; }      // healed: nothing to trail
    this.last = f;
    this.trail = this.trailAt(now, f);
    const draining = now >= this.t0 && this.trail > f + 0.003;
    // --- shake
    const sp = (now - this.shakeT) / SHAKE; let dx = 0, dy = 0;
    if (sp >= 0 && sp < 1) { const m = this.shakeMag * (1 - sp); dx = Math.round((Math.random() * 2 - 1) * m); dy = Math.round((Math.random() * 2 - 1) * m * 0.6); }
    x += dx; y += dy;
    // --- frame
    const pad = big ? 3 : 1;
    g.fillStyle(INK, 1).fillRect(x - pad, y - pad, w + pad * 2, h + pad * 2);
    if (big) { g.fillStyle(RIM, 1).fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle(INK, 1).fillRect(x - 1, y - 1, w + 2, h + 2); }
    g.fillStyle(TRACK, 1).fillRect(x, y, w, h);
    for (let i = 0; i < w; i += 4) for (let r = 0; r < h; r++) if (((i >> 2) + r) % 2 === 0) g.fillStyle(HATCH, 1).fillRect(x + i, y + r, 2, 1);      // (a faint hatch: the empty part is clearly "empty")
    // --- trail (behind the fill)
    const fw = Math.round(w * f), tw = Math.round(w * this.trail);
    if (tw > fw) { g.fillStyle(TRAIL, 1).fillRect(x + fw, y, tw - fw, h); g.fillStyle(0xffffff, 0.5).fillRect(x + fw, y, tw - fw, 1); }
    // --- the fill: a stripe pattern scrolling through the bar. u is measured from the bar's own left edge and the clock, never from the fill width
    if (fw > 0) {
      const low = f < 0.4, base = low ? th.low[2] : th.base, light = low ? th.low[1] : th.light, mid = low ? th.low[0] : th.base, dark = th.dark, P = 14, off = Math.floor(now * (low ? 0.05 : 0.03));
      for (let r = 0; r < h; r++) {
        let px = 0;
        while (px < fw) {
          const u = (((px - off + r * 2) % P) + P) % P, n = u < 5 ? 5 - u : P - u, run = Math.min(fw - px, Math.max(1, n));      // (the run goes on until the next stripe edge)
          const c = r === 0 ? light : r === h - 1 ? dark : u < 5 ? light : mid;
          g.fillStyle(low && u >= 5 && r > 0 && r < h - 1 ? base : c, 1).fillRect(x + px, y + r, run, 1); px += run;
        }
      }
      g.fillStyle(0xffffff, 0.28).fillRect(x, y, fw, 1);      // gloss
      if (draining || now - this.shakeT < 120) g.fillStyle(0xffffff, 0.35).fillRect(x + Math.max(0, fw - 1), y, Math.min(1, fw), h);      // the bright cut edge, for a moment
    }
    if (big) for (let q = 1; q < 4; q++) g.fillStyle(INK, 0.55).fillRect(x + Math.round(w * q / 4), y, 1, h);      // quarter ticks
    // --- sparks off the trail's closing edge, only while it closes
    const dt = Math.min(0.05, (now - (this.pt || now)) / 1000); this.pt = now;
    if (draining && this.parts.length < (big ? 34 : 14)) { const n = big ? 2 : 1; for (let i = 0; i < n; i++) this.parts.push({ x: x + tw - Math.random() * 2, y: y + Math.random() * h, vx: 12 + Math.random() * 34, vy: -(14 + Math.random() * 40), life: 0.3 + Math.random() * 0.25, age: 0, c: th.sparks[(Math.random() * 3) | 0] }); }
    for (const p of this.parts) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 90 * dt; }
    this.parts = this.parts.filter((p) => p.age < p.life);
    for (const p of this.parts) { const a = 1 - p.age / p.life, s = big && a > 0.5 ? 2 : 1; g.fillStyle(p.c, Math.min(1, a * 1.6)).fillRect(Math.round(p.x), Math.round(p.y), s, s); }
    // --- boss studs: 5x5, poking out of the frame corners by 1 pixel, the same on the left and the right (the frame is w+6 by h+6, from x-3 to x+w+2)
    if (big) { for (const [cx, cy] of [[x - 4, y - 4], [x + w - 1, y - 4], [x - 4, y + h - 1], [x + w - 1, y + h - 1]]) { g.fillStyle(INK, 1).fillRect(cx, cy, 5, 5); g.fillStyle(GOLD, 1).fillRect(cx + 1, cy + 1, 3, 3); g.fillStyle(0xffffff, 0.7).fillRect(cx + 1, cy + 1, 1, 1); } }
  }
}
