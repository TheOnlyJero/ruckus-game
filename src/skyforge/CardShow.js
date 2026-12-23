/**
 * SKYFORGE's cards come alive: they lie face down, turn over one after the other, and the rarer the card the more happens.
 *   CardFx    the light: glow, foil shine, rays, sparks. Redrawn every frame, behind and in front of the cards (DraftView keeps one for the whole draft, so a legendary card goes on glowing while you bid)
 *   CardShow  the turning over: `hero` = true (the start of a draft): a legendary card flies to the middle, big. false (who gets what): it happens in its place, shorter
 * The settings for flashes and shaking count here too. A tap skips it (DraftView).
 */
import { partById } from './parts.js';
import { pixelText } from '../ui/PixelText.js';
import { prefs, strength, buzz } from '../menu/prefs.js';

const CW = 64, CH = 80, ADD = 1;
const GLOW = { common: 0xbccadf, uncommon: 0x8ae048, rare: 0x6eaaff, epic: 0xc070ff, legendary: 0xffc83c }, SPARKS = { rare: [0xe4f4ff, 0x6eaaff], epic: [0xf0dcff, 0xc070ff, 0x9860e4], legendary: [0xffffff, 0xfff5b0, 0xffdf4d, 0xff9a1e] };
const RANK = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
/** seconds: tell = it shakes and light leaks out, hold = everything stands still, flip, after = before the next one starts. fly / show / back only for the big one in the middle */
export const BEATS = {
  common: { tell: 0, hold: 0, flip: 0.24, after: 0.14 }, uncommon: { tell: 0, hold: 0, flip: 0.24, after: 0.16 }, rare: { tell: 0.12, hold: 0, flip: 0.26, after: 0.3 }, epic: { tell: 0.45, hold: 0.12, flip: 0.24, after: 0.6 },
  legendary: { tell: 0.65, hold: 0.5, flip: 0.2, after: 0.9 }, hero: { fly: 0.38, tell: 0.85, hold: 0.55, flip: 0.2, show: 1.35, back: 0.34, after: 0.25 },
};
const out = (k) => 1 - (1 - k) ** 3, clamp = (v) => Math.max(0, Math.min(1, v)), mix = (a, b, k) => a + (b - a) * k;

export class CardFx {
  constructor(s) {
    const g = (d, add) => { const q = s.uiAdd.graphics().setDepth(d); if (add) q.setBlendMode(ADD); return q; };
    this.s = s; this.under = g(64.5); this.over = g(69, true); this.veil = g(80); this.back = g(82, true); this.front = g(96, true); this.all = [this.under, this.over, this.veil, this.back, this.front]; this.bits = []; this.t = 0;
  }
  clear() { this.all.forEach((g) => g.clear()); }
  destroy() { this.all.forEach((g) => g.destroy()); this.bits = []; }
  /** light round a card: rings that get weaker outwards, with the corners cut off */
  glow(g, x, y, w, h, col, a, n = 5) { for (let i = 1; i <= n; i++) { const c = Math.min(i, 3), al = a * (1 - (i - 1) / n) ** 1.6; g.fillStyle(col, al); g.fillRect(x - i + c, y - i, w + 2 * (i - c), 1).fillRect(x - i + c, y + h + i - 1, w + 2 * (i - c), 1).fillRect(x - i, y - i + c, 1, h + 2 * (i - c)).fillRect(x + w + i - 1, y - i + c, 1, h + 2 * (i - c)); } }
  /** the foil: a slanted band of light runs over the card, k = 0..1. It splits into pink, white and blue */
  shine(g, x, y, w, h, k, a = 1) {
    const from = -0.5 * h - 20, to = w + 14, m = from + (to - from) * k + h * 0.5; for (const [o, b, col, al] of [[-7, 4, 0xff8ad8, 0.22], [0, 9, 0xffffff, 0.42], [12, 4, 0x7ad8ff, 0.24], [20, 2, 0xffffff, 0.2]]) { g.fillStyle(col, al * a); for (let r = 0; r < h; r += 2) { const l = Math.round(m + o - r * 0.5), p = Math.max(1, l), q = Math.min(w - 1, l + b); if (q > p) g.fillRect(x + p, y + r, q - p, 2); } }
  }
  rays(g, cx, cy, R, rot, col, a, n = 12) { for (let i = 0; i < n; i++) { const t = rot + (i / n) * Math.PI * 2, w = (i % 2 ? 0.06 : 0.12), r = R * (i % 2 ? 0.78 : 1); for (const [k, al] of [[1, 0.16], [0.84, 0.18], [0.68, 0.2], [0.52, 0.22], [0.36, 0.26]]) { g.fillStyle(col, a * al); g.fillTriangle(cx, cy, cx + Math.cos(t - w) * r * k, cy + Math.sin(t - w) * r * k, cx + Math.cos(t + w) * r * k, cy + Math.sin(t + w) * r * k); } } }
  burst(x, y, n, cols, v, big = false) { for (let i = 0; i < n && this.bits.length < 260; i++) { const t = Math.random() * 6.283, q = v * (0.35 + Math.random() * 0.75); this.bits.push({ x, y, vx: Math.cos(t) * q, vy: Math.sin(t) * q - v * 0.25, l: 0.5 + Math.random() * 0.7, t: 0, col: cols[Math.floor(Math.random() * cols.length)], s: Math.random() < 0.3 ? 3 : 2, g: 190, big }); } }
  /** light that is sucked into the card */
  gather(x, y, cols, big) { const t = Math.random() * 6.283, d = 70 + Math.random() * 70, l = 0.35 + Math.random() * 0.2; this.bits.push({ x: x + Math.cos(t) * d, y: y + Math.sin(t) * d, vx: -Math.cos(t) * d / l, vy: -Math.sin(t) * d / l, l, t: 0, col: cols[Math.floor(Math.random() * cols.length)], s: 2, g: 0, big, in: true }); }
  tick(dt) {
    this.t += dt; this.bits = this.bits.filter((b) => (b.t += dt) < b.l);
    for (const b of this.bits) { b.vy += b.g * dt; if (!b.in) { b.vx *= 1 - 1.6 * dt; b.vy *= 1 - 0.8 * dt; } b.x += b.vx * dt; b.y += b.vy * dt; const k = b.t / b.l, s = k > 0.7 ? 1 : b.s; (b.big ? this.front : this.over).fillStyle(b.col, b.in ? k : 1 - k * k).fillRect(Math.round(b.x), Math.round(b.y), s, s); }
  }
  /** a card that lies open: legendary glows and shines all the time, epic now and then. n = which card (so they do not all do it at once) */
  idle(x, y, rarity, n) {
    if (rarity === 'legendary') {
      const p = 0.5 + 0.5 * Math.sin(this.t * 3.2); this.glow(this.under, x, y, CW, CH, GLOW.legendary, 0.45 + 0.35 * p, 6); const k = ((this.t + n * 0.4) % 2.4) / 0.7; if (k < 1) this.shine(this.over, x, y, CW, CH, k);
      if (Math.random() < 0.12) this.bits.push({ x: x + Math.random() * CW, y: y + CH * (0.3 + Math.random() * 0.7), vx: 0, vy: -16 - Math.random() * 14, l: 0.9, t: 0, col: SPARKS.legendary[1 + Math.floor(Math.random() * 3)], s: 2, g: 0 });
    } else if (rarity === 'epic') { this.glow(this.under, x, y, CW, CH, GLOW.epic, 0.3 + 0.12 * Math.sin(this.t * 2), 3); const k = ((this.t + n * 0.7) % 4.6) / 0.8; if (k < 1) this.shine(this.over, x, y, CW, CH, k, 0.6); }
  }
}

export class CardShow {
  /** cards = [{ x, y, id, face: [pictures], back }] where they belong. opt: hero, deal (they are dealt first), open(i) = card i shows its face, done() */
  constructor(view, cards, opt) {
    this.v = view; this.s = view.s; this.fx = view.fx; this.o = opt; this.t = 0; this.cards = cards; const rank = (c) => RANK.indexOf(partById(c.id).rarity); let heroes = 0;
    cards.forEach((c, i) => { c.i = i; c.r = partById(c.id).rarity; c.homes = c.face.concat(c.back).map((q) => ({ q, x: q.x, y: q.y, d: q.depth, sx: q.scaleX, sy: q.scaleY })); c.face.forEach((q) => q.setVisible(false)); });
    const order = cards.filter((c) => rank(c) < 4).concat(cards.filter((c) => rank(c) === 4)); let t = opt.deal ? 0.07 * cards.length + 0.45 : 0.4;
    for (const c of order) { const hero = opt.hero && c.r === 'legendary', b = BEATS[hero ? 'hero' : c.r], k = hero && heroes++ ? 0.7 : 1; c.b = Object.fromEntries(Object.entries(b).map(([n, v]) => [n, v * k])); c.hero = hero; c.at = t; const q = c.b; t += hero ? q.fly + q.tell + q.hold + q.flip + q.show + q.back + q.after : q.tell + q.hold + q.after; if (!hero && q.after < q.flip) c.over = true; }
    this.end = t + 0.25; this.word = null; this.tick(0);
  }
  /** put a card somewhere: its middle, how wide (0 = on its edge), how big, how high up */
  pose(c, cx, cy, wide, big, lift) { const mx = c.x + CW / 2, my = c.y + CH / 2; for (const h of c.homes) h.q.setPosition(cx + (h.x - mx) * wide * big, cy + (h.y - my) * big).setScale(h.sx * wide * big, h.sy * big).setDepth(h.d + lift); c.now = { x: cx - CW * big * wide / 2, y: cy - CH * big / 2, w: CW * big * wide, h: CH * big, cx, cy, big }; }
  snd(c, n, name, o) { const k = n + name; if (!c.did) c.did = {}; if (c.did[k]) return; c.did[k] = true; this.s.sfx.play(name, o); }
  show(c) {
    if (c.shown) return; c.shown = true; c.face.forEach((q) => q.setVisible(true)); c.back.setVisible(false); const fx = this.fx, n = c.now, r = c.r; if (this.o.open) this.o.open(c.i);
    if (r === 'legendary') { fx.burst(n.cx, n.cy, c.hero ? 110 : 60, SPARKS.legendary, c.hero ? 260 : 170, c.hero); this.flash = strength(prefs.flash) * (c.hero ? 0.75 : 0.35); this.s.sfx.play('legendBurst', { vol: c.hero ? 1 : 0.8 }); buzz(c.hero ? 60 : 25); if (c.hero) { this.word = this.s.uiAdd.image(Math.round(this.v.W / 2), 0, pixelText(this.s, 'LEGENDARY!', [255, 214, 70], 5, 2)).setDepth(97); this.wordT = 0; } }
    else if (r === 'epic') { fx.burst(n.cx, n.cy, 26, SPARKS.epic, 130); this.s.sfx.play('epicFlip'); } else if (r === 'rare') { fx.burst(n.cx, n.cy, 9, SPARKS.rare, 90); this.s.sfx.play('cardFlip', { rate: 1.25 }); } else this.s.sfx.play('cardFlip');
  }
  /** once a frame, after fx.clear(). true = it is over */
  tick(dt) {
    const fx = this.fx, W = this.v.W, H = this.v.H, S = strength(prefs.shake); this.t += dt; let veil = 0;
    for (const c of this.cards) {
      const hx = c.x + CW / 2, hy = c.y + CH / 2, L = c.r === 'legendary', col = GLOW[c.r], b = c.b; let q = this.t - c.at;
      if (this.o.deal && this.t < 0.07 * c.i + 0.3) { const k = out(clamp((this.t - 0.07 * c.i) / 0.3)); if (this.t >= 0.07 * c.i && dt) this.snd(c, 0, 'cardDeal', { rate: 0.95 + c.i * 0.04 }); this.pose(c, mix(W / 2, hx, k), mix(-60, hy, k), 1, 1, 0); continue; }
      if (q < 0) { this.pose(c, hx, hy, 1, 1, 0); continue; }
      let cx = hx, cy = hy, big = 1, lift = 0, wide = 1; const mx = W / 2, my = Math.round(H * 0.47), Z = Math.min(2, (H - 60) / CH);
      if (c.hero) {      // to the middle, and back again when it is over
        lift = 20; const total = b.fly + b.tell + b.hold + b.flip + b.show, k = q < b.fly ? out(q / b.fly) : q > total ? 1 - out(clamp((q - total) / b.back)) : 1; cx = mix(hx, mx, k); cy = mix(hy, my, k); big = mix(1, Z, k); veil = Math.max(veil, k); if (k <= 0) lift = 0; if (q < b.fly) this.snd(c, 1, 'cardDeal', { rate: 0.7 }); q -= b.fly;
      }
      const G = c.hero ? fx.back : fx.under, F = c.hero ? fx.front : fx.over, cols = SPARKS[c.r];
      if (q >= 0 && q < b.tell) {      // it wants out: shaking harder and harder, light through the edges
        const k = q / b.tell; if (L) this.snd(c, 2, 'legendCharge', { rate: 0.85 / Math.max(0.6, b.tell) }); else if (c.r === 'epic') this.snd(c, 2, 'tell', { rate: 0.8 }); const j = (L ? 1 + 3 * k : 1 + k) * S; cx += Math.round((Math.random() * 2 - 1) * j); cy += Math.round((Math.random() * 2 - 1) * j * 0.6); this.pose(c, cx, cy, 1, big, lift);
        const n = c.now; fx.glow(G, n.x, n.y, n.w, n.h, col, 0.25 + 0.7 * k, Math.round((L ? 4 + 9 * k : 2 + 4 * k) * big)); if (L) { fx.rays(G, cx, cy, (50 + 110 * k) * big, fx.t * 0.7, col, 0.3 * k, 10); this.leak(F, n, k); if (dt && Math.random() < 0.7) fx.gather(cx, cy, cols, c.hero); } continue;
      }
      if (q >= b.tell && q < b.tell + b.hold) {      // everything stands still: the light goes back in
        const k = (q - b.tell) / b.hold; if (c.hero) veil = 1 + 0.3 * Math.min(1, k * 4); this.pose(c, cx, cy, 1, big * (1 - 0.06 * Math.min(1, k * 3)), lift); const n = c.now; fx.glow(G, n.x, n.y, n.w, n.h, L ? 0xfff5b0 : col, 0.9, Math.round(2 * big)); if (L) this.leak(F, n, 1 - 0.85 * Math.min(1, k * 3)); continue;
      }
      const f = (q - b.tell - b.hold) / b.flip;
      if (q >= 0) {
        if (f >= 0.5) this.show(c); if (f < 1) { wide = Math.max(0.04, Math.abs(1 - 2 * clamp(f))); big *= 1 + 0.12 * Math.sin(Math.PI * clamp(f)); } else if (L || c.r === 'epic') big *= 1 + 0.14 * Math.max(0, 1 - (f - 1) * b.flip / 0.22);
      }
      this.pose(c, cx, cy, wide, big, lift); const n = c.now;
      if (c.shown) {
        const a = q - b.tell - b.hold - b.flip * 0.5; if (c.hero && lift) { const k = clamp(1 - (a - b.show) / b.back); fx.rays(G, cx, cy, Math.min(1, a / 0.18) * 230 * k, fx.t * 0.5, 0xffb41e, 0.42 * k, 14); fx.rays(G, cx, cy, Math.min(1, a / 0.18) * 150 * k, -fx.t * 0.35, 0xfff5b0, 0.3 * k, 9); fx.glow(G, n.x, n.y, n.w, n.h, col, 0.9 * k, 10); if (dt && a < b.show && Math.random() < 0.35) fx.burst(cx + (Math.random() - 0.5) * n.w, cy + (Math.random() - 0.5) * n.h, 1, cols, 60, true); for (const at of [0.22, 0.85]) if (a > at && a < at + 0.45) { fx.shine(F, n.x, n.y, n.w, n.h, (a - at) / 0.45); this.snd(c, at, 'shine', { rate: at > 0.5 ? 1.15 : 1 }); } this.ring(G, cx, cy, a, 0xfff5b0, 300); }
        else { if (L || c.r === 'epic') { fx.idle(Math.round(c.x), Math.round(c.y), c.r, c.i); if (!c.hero) this.ring(fx.under, cx, cy, a, col, L ? 150 : 80); if (L && a > 0.15 && a < 0.6) fx.shine(F, n.x, n.y, n.w, n.h, (a - 0.15) / 0.45); } else if (c.r === 'rare' && a < 0.4) fx.glow(fx.under, n.x, n.y, n.w, n.h, col, 0.7 * (1 - a / 0.4), 5); }
      }
    }
    if (veil > 0) fx.veil.fillStyle(0x05020e, Math.min(0.92, 0.72 * veil)).fillRect(0, 0, W, H);
    if (this.flash > 0.02) { fx.front.fillStyle(0xfff5d8, this.flash).fillRect(0, 0, W, H); this.flash *= Math.max(0, 1 - 7 * dt); }
    if (this.word) { this.wordT += dt; const k = this.wordT, h = this.cards.find((c) => c.hero && c.shown && this.t < c.at + c.b.fly + c.b.tell + c.b.hold + c.b.flip + c.b.show); if (!h) { this.word.destroy(); this.word = null; } else this.word.setY(Math.round(H * 0.47 - h.now.h / 2 - 27 + 3 * Math.sin(k * 5))).setScale(k < 0.12 ? 2.2 - 10 * k : 1); }
    return this.t >= this.end;
  }
  /** cracks of light along the edges of the back */
  leak(g, n, k) { g.fillStyle(0xfff5b0, 0.9 * k); const w = Math.round(1 + 2 * k * n.big); for (let i = 0; i < 9; i++) { const v = (Math.sin(i * 12.9 + Math.floor(this.fx.t * 14) * 1.7) + 1) / 2, l = (6 + 16 * v) * k * n.big / 2; if (i % 2) { const y = n.y + v * (n.h - l); g.fillRect(i % 4 === 1 ? n.x : n.x + n.w - w, y, w, l); } else { const x = n.x + v * (n.w - l); g.fillRect(x, i % 4 ? n.y : n.y + n.h - w, l, w); } } }
  /** a ring that runs outwards from the card */
  ring(g, x, y, a, col, R) { if (a < 0 || a > 0.45) return; const k = a / 0.45; for (const o of [0, 5]) { g.lineStyle(k < 0.5 ? 3 : 2, col, 0.8 * (1 - k)); g.strokeCircle(x, y, Math.max(1, R * out(k) - o * 3)); } }
  /** a tap: everything lies open at once */
  skip() { for (const c of this.cards) { c.hero = false; this.pose(c, c.x + CW / 2, c.y + CH / 2, 1, 1, 0); if (!c.shown) { c.shown = true; c.face.forEach((q) => q.setVisible(true)); c.back.setVisible(false); if (this.o.open) this.o.open(c.i); } } this.flash = 0; if (this.word) this.word.destroy(); this.word = null; this.t = this.end; this.s.sfx.play('cardFlip'); }
  destroy() { if (this.word) this.word.destroy(); this.word = null; }
}
