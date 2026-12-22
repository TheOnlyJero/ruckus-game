import { SOUNDS, renderSound, SAMPLE_RATE } from './sounds.js';

const PREFS = 'ruckus.audio';
const VARIANTS = 3;          // every sound is rendered 3 times with slightly different pitch, so repeated hits do not sound identical
const MAX_VOICES = 14;       // never more sounds at once than this (a phone would crackle)
const KICKS = new Set(['front', 'roundhouse', 'upkick', 'sweep', 'airkick']);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const ICON_ON = '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#fff" d="M2 6h3l4-3v10l-4-3H2z"/><rect fill="#fff" x="11" y="5" width="1" height="6"/><rect fill="#fff" x="13" y="3" width="1" height="10"/></svg>';
const ICON_OFF = '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#fff" d="M2 6h3l4-3v10l-4-3H2z"/><path stroke="#fff" stroke-width="1.4" d="M11 6l4 4M15 6l-4 4"/></svg>';

/**
 * Sound for the whole game: one audio context, one master volume, every sound pre-rendered from src/audio/sounds.js.
 * - Browsers (and iPhones above all) keep the audio context silent until the first tap or key, so the first one unlocks it.
 * - A small speaker button (bottom centre) or the M key mutes. The choice is remembered.
 * - Slow motion (KO) lowers the pitch of everything that plays during it.
 * Made once per game and kept across scene restarts (see GameScene.create), like the touch controls.
 */
export class Sfx {
  constructor() {
    this.ctx = null; this.master = null; this.buffers = {}; this.voices = 0; this.last = {};
    this.slow = 1;                  // 1 = normal speed; set by GameScene.setSlow
    this.ear = null;                // a scrolling level: { x, w } = what this screen shows now. Sounds are placed by it, and fade out with the distance outside it
    this.width = 480;               // arena width, to place sounds left / right
    let p = {}; try { p = JSON.parse(localStorage.getItem(PREFS)) || {}; } catch (e) { /* private mode: no memory, still works */ }
    this.muted = !!p.muted; this.volume = typeof p.volume === 'number' ? clamp(p.volume, 0, 1) : 0.7;
    this.buildButton();
    // the first tap / key / click unlocks the audio (a touch only counts as a gesture when the finger lifts)
    ['pointerup', 'touchend', 'click', 'keydown'].forEach((ev) => window.addEventListener(ev, () => this.unlock(), { capture: true }));
    window.addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) this.setMuted(!this.muted); });
    document.addEventListener('visibilitychange', () => {       // the phone call / app switch / tab change interrupts the audio: pick it up again
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend().catch(() => {}); else this.unlock();
    });
  }

  /** create (once) and resume the audio context. Safe to call as often as you like. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* newer iPhones: play even with the ring switch on silent */ }
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : this.volume; this.master.connect(this.ctx.destination);
      const names = Object.keys(SOUNDS), jobs = names.flatMap((n) => Array.from({ length: VARIANTS }, (_, i) => [n, i]));
      const next = () => { const j = jobs.shift(); if (j) { this.buffer(j[0], j[1]); setTimeout(next, 0); } };       // render them one per tick, no hitch
      next();
    }
    if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {});
  }

  buffer(name, i) {
    const key = `${name}_${i}`;
    if (!this.buffers[key]) {
      const data = renderSound(SOUNDS[name]), b = this.ctx.createBuffer(1, data.length, SAMPLE_RATE);
      b.getChannelData(0).set(data); this.buffers[key] = b;
    }
    return this.buffers[key];
  }

  /**
   * play a sound. vol: 0..1.5 loudness, rate: pitch (1 = as made, 0.8 = lower and longer), x: where it happens in the arena (pans it a little).
   * Does nothing while muted, before the first tap, or if too many sounds are already playing.
   */
  play(name, { vol = 1, rate = 1, x = null } = {}) {
    const c = this.ctx, def = SOUNDS[name];
    if (!c || !def || this.muted || c.state !== 'running') return;
    const now = c.currentTime;
    if (now - (this.last[name] ?? -1) < def.gap || this.voices >= MAX_VOICES) return;
    let far = 1; if (x !== null && this.ear) { x = (x - this.ear.x) / this.ear.w; far = clamp(1 - Math.max(0, Math.abs(x - 0.5) - 0.5) / 0.7, 0, 1); x *= this.width; if (far <= 0) return; }
    this.last[name] = now;
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = this.buffer(name, Math.floor(Math.random() * VARIANTS));
    src.playbackRate.value = rate * (0.55 + 0.45 * this.slow);                  // slow motion drops the pitch
    g.gain.value = def.gain * vol * far;
    src.connect(g);
    if (x !== null && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp((x / this.width - 0.5) * 1.4, -0.7, 0.7); g.connect(p); p.connect(this.master); }
    else g.connect(this.master);
    this.voices++;
    src.onended = () => { this.voices--; src.disconnect(); g.disconnect(); };
    src.start();
  }

  /** a punch or kick connects. heavy 0..1 (how hard: finisher, long combo, damaged victim), combo = hits in a row so far. */
  hit(move, { x, heavy = 0, combo = 0 }) {
    const tier = move.fx === 'big' ? 'hitBig' : move.dmg >= 9 || heavy > 0.5 ? 'hitMed' : 'hitSmall';
    this.play(tier, { x, vol: 0.8 + 0.35 * heavy, rate: (1 + 0.03 * Math.min(combo, 8)) * (1.06 - 0.12 * heavy) });      // a long combo climbs in pitch, a heavy hit is lower
  }
  /** a strike starts (the swish) */
  swing(move, x) {
    if (move.dive) this.play('dive', { x });
    else this.play(KICKS.has(move.name) ? 'whooshLow' : 'whoosh', { x, rate: 0.95 + Math.random() * 0.1 });
  }

  setMuted(m) {
    this.muted = m; this.save();
    if (this.master) this.master.gain.value = m ? 0 : this.volume;
    this.paintButton();
    if (!m) { this.unlock(); this.play('color'); }
  }
  /** the master volume, 0 to 1 (the settings screen steps it); plays a short sound so you hear the new level */
  setVolume(v) {
    this.volume = clamp(v, 0, 1); this.save();
    if (this.master && !this.muted) this.master.gain.value = this.volume;
    if (!this.muted) { this.unlock(); this.play('color'); }
  }
  save() { try { localStorage.setItem(PREFS, JSON.stringify({ muted: this.muted, volume: this.volume })); } catch (e) { /* ignore */ } }

  buildButton() {
    const b = this.button = document.createElement('button');
    b.id = 'mute'; b.type = 'button'; b.tabIndex = -1;                            // tabIndex -1: Space and Enter must never press it while you fight
    b.addEventListener('click', () => { this.setMuted(!this.muted); b.blur(); });
    document.body.appendChild(b); this.paintButton();
  }
  paintButton() {
    this.button.innerHTML = this.muted ? ICON_OFF : ICON_ON;
    this.button.setAttribute('aria-label', this.muted ? 'Sound off' : 'Sound on');
  }
}
