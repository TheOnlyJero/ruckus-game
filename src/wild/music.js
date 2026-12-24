/** The band: it makes the song up as it goes (a seed gives the key, the chords, the groove and the tune) and listens to the fight. level 0..3 adds drums, bass, lead; hurry speeds it up. */
import { kit } from './seed.js';
import { prefs } from '../menu/prefs.js';
const SCALES = [[0, 3, 5, 7, 10], [0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 9, 10], [0, 2, 4, 7, 9], [0, 1, 4, 5, 7, 8, 10]], CHORDS = [[0, 5, 3, 4], [0, 3, 4, 3], [0, 0, 5, 4], [0, 4, 5, 3], [0, 6, 5, 4]];
export class Music {
  constructor(sfx) { this.sfx = sfx; this.on = false; this.timer = 0; this.level = 0; this.hurry = 0; this.duck = 1; }
  start(seed, mood = 'fight') {
    this.stop(); const k = kit(seed); this.k = k; this.mood = mood; this.root = k.i(-6, 5); this.scale = k.pick(mood === 'lobby' ? [SCALES[0], SCALES[3]] : SCALES); this.ch = k.pick(CHORDS); this.bpm = mood === 'lobby' ? k.i(92, 104) : mood === 'boss' ? 150 : k.i(118, 138); this.tune = Array.from({ length: 32 }, (_, i) => (k.ok(i % 4 === 0 ? 0.8 : i % 2 ? 0.28 : 0.5) ? k.i(0, 7) : -1)); for (let i = 16; i < 26; i++) this.tune[i] = this.tune[i - 16];
    this.bass = Array.from({ length: 16 }, (_, i) => (i === 0 || k.ok(i % 4 === 0 ? 0.7 : i % 2 ? 0.2 : 0.5) ? k.pick([0, 0, 4, 7]) : -1)); this.kick = Array.from({ length: 16 }, (_, i) => i % 8 === 0 || (i % 2 === 0 && k.ok(0.25))); this.lead = k.pick(['square', 'triangle', 'sawtooth']); this.arp = k.ok(0.6); this.step = 0; this.next = 0; this.on = true; this.timer = setInterval(() => this.pump(), 50);
  }
  stop() { this.on = false; clearInterval(this.timer); if (this.out) { try { this.out.gain.linearRampToValueAtTime(0, this.sfx.ctx.currentTime + 0.15); } catch (e) { /* gone */ } this.out = null; } }
  note(f, t, d, type, v) { const c = this.sfx.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + d + 0.02); }
  noise(t, d, v, hp) { const c = this.sfx.ctx; if (!this.nb) { this.nb = c.createBuffer(1, 11025, 44100); const q = this.nb.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = this.nb; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(f); f.connect(g); g.connect(this.out); s.start(t); s.stop(t + d); }
  deg(n) { const L = this.scale.length, o = Math.floor(n / L); return 220 * 2 ** ((this.root + this.scale[((n % L) + L) % L] + 12 * o) / 12); }
  pump() {
    const c = this.sfx.ctx; if (!this.on || !c || c.state !== 'running' || !this.sfx.master || document.hidden) { this.next = 0; return; } const vol = (prefs.music === 'off' || this.paused ? 0 : prefs.music === 'loud' ? 0.42 : 0.24) * this.duck;
    if (!this.out) { this.out = c.createGain(); this.out.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; this.out.connect(lp); lp.connect(this.sfx.master); this.lp = lp; } this.out.gain.setTargetAtTime(vol, c.currentTime, 0.12); if (!vol) { this.next = 0; return; } this.lp.frequency.setTargetAtTime(this.sfx.slow < 0.9 ? 500 : 5200, c.currentTime, 0.08);
    if (!this.next || this.next < c.currentTime - 0.2) this.next = c.currentTime + 0.06; const sp = 60 / (this.bpm * (1 + this.hurry * 0.28)) / 4;
    while (this.next < c.currentTime + 0.18) {
      const i = this.step, t = this.next, b = i % 16, bar = Math.floor(i / 16), ch = this.ch[bar % 4], L = this.mood === 'lobby' ? 1 : this.level, fill = bar % 8 === 7 && b > 11;
      if (L >= 1 && this.kick[b]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.11); g.gain.setValueAtTime(0.75, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.16); }
      if (L >= 1 && (b === 4 || b === 12 || fill)) this.noise(t, 0.12, 0.34, 1400); if (L >= 2 && b % 2 === 0 || L >= 3) this.noise(t, b % 4 === 2 ? 0.07 : 0.03, 0.12, 7000);
      if (this.bass[b] >= 0) this.note(this.deg(ch + this.bass[b]) / 4, t, sp * 2.2, 'triangle', 0.6); if (b === 0 || b === 10) for (const q of [0, 2, 4]) this.note(this.deg(ch + q) / 2, t, sp * 5, 'triangle', 0.13);
      if (this.arp && L >= 1) this.note(this.deg(ch + [0, 2, 4, 7][b % 4]), t, sp * 0.9, 'square', 0.045); const m = this.tune[i % 32]; if (m >= 0 && (L >= 2 || bar % 8 >= 4)) this.note(this.deg(m + (b % 8 === 0 ? ch : 0)) * (L >= 3 && bar % 4 === 3 ? 2 : 1), t, sp * 1.8, this.lead, this.lead === 'triangle' ? 0.22 : 0.085);
      this.step++; this.next += sp;
    }
  }
}
