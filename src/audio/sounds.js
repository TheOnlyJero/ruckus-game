import { ZZFX } from '../../vendor/zzfx.js';

/**
 * Every sound of the game is DATA: a few layers of ZzFX synth tones that are mixed into one buffer when the game starts.
 * No audio files. This file has no browser code in it (no AudioContext), so `node tools/audio/check_sounds.mjs` can render it,
 * and `tools/sound-lab.html` lets you listen to every sound and tune it.
 *
 * A layer is `tone({...})`:
 *   at    seconds after the start of the sound
 *   f, to pitch in Hz at the start and at the end of the layer (a straight glide)
 *   att, sus, rel   envelope in seconds (the layer lasts att + sus + rel)
 *   shape 0 sine, 1 triangle, 2 saw, 3 tan, 4 noise, 5 square (curve = pulse width)
 *   filter  +Hz = low-pass (cut highs), -Hz = high-pass (cut lows)
 *   noise   0..1, wobble that roughens the tone      vol  loudness of this layer inside the mix
 * A sound is { gain, gap, layers }: gain = final loudness (the mix is first scaled to peak 1), gap = seconds before it can play again.
 */
export const SAMPLE_RATE = ZZFX.sampleRate;
export const note = (semi) => 440 * 2 ** (semi / 12);           // semitones above A4

const tone = ({ at = 0, vol = 1, shape = 0, f = 220, to = f, att = 0.002, sus = 0, rel = 0.1, curve = 1, noise = 0, filter = 0, crush = 0 }) =>
  ({ at, vol, shape, f, to, att, sus, rel, curve, noise, filter, crush });

export const SOUNDS = {
  // ---- hits: a low thump for the body, a crack on top for the snap. Heavier hits are longer and lower.
  hitSmall: { gain: 0.9, gap: 0.04, layers: [
    tone({ f: 170, to: 70, att: 0.001, sus: 0.01, rel: 0.07 }),
    tone({ shape: 4, f: 1200, rel: 0.035, filter: -1500, vol: 0.55 }),
  ] },
  hitMed: { gain: 1, gap: 0.04, layers: [
    tone({ f: 130, to: 50, att: 0.001, sus: 0.02, rel: 0.12, vol: 1.1 }),
    tone({ shape: 4, f: 900, rel: 0.07, filter: -1200, vol: 0.7 }),
    tone({ shape: 2, f: 300, to: 120, rel: 0.05, filter: 2500, vol: 0.35 }),
  ] },
  hitBig: { gain: 1, gap: 0.05, layers: [
    tone({ f: 100, to: 38, att: 0.001, sus: 0.04, rel: 0.28, vol: 1.3 }),
    tone({ shape: 4, f: 700, sus: 0.01, rel: 0.14, filter: -900, vol: 0.9 }),
    tone({ shape: 2, f: 420, to: 90, rel: 0.12, filter: 3000, vol: 0.5 }),
  ] },
  block: { gain: 0.85, gap: 0.04, layers: [
    tone({ shape: 5, curve: 0.35, f: 620, to: 420, rel: 0.05, vol: 0.5 }),
    tone({ shape: 4, f: 2200, rel: 0.02, filter: -3000, vol: 0.4 }),
    tone({ f: 200, to: 120, rel: 0.05, vol: 0.5 }),
  ] },

  // ---- moves
  whoosh: { gain: 0.45, gap: 0.05, layers: [tone({ shape: 4, f: 260, att: 0.025, sus: 0.01, rel: 0.09, noise: 0.2, filter: -1800 })] },
  whooshLow: { gain: 0.55, gap: 0.05, layers: [tone({ shape: 4, f: 180, att: 0.035, sus: 0.01, rel: 0.12, noise: 0.2, filter: -900 })] },
  dive: { gain: 0.4, gap: 0.2, layers: [
    tone({ shape: 1, f: 1100, to: 300, att: 0.01, sus: 0.3, rel: 0.12, vol: 0.5 }),
    tone({ shape: 4, f: 260, att: 0.03, sus: 0.25, rel: 0.15, filter: -1500, vol: 0.4 }),
  ] },
  jump: { gain: 0.5, gap: 0.08, layers: [tone({ shape: 1, f: 240, to: 520, att: 0.005, sus: 0.04, rel: 0.07 })] },
  land: { gain: 0.6, gap: 0.08, layers: [
    tone({ f: 110, to: 55, rel: 0.07 }),
    tone({ shape: 4, f: 500, rel: 0.04, filter: 700, vol: 0.5 }),
  ] },

  // ---- match
  ready: { gain: 0.5, gap: 0.2, layers: [
    tone({ shape: 5, curve: 0.5, f: note(-5), sus: 0.06, rel: 0.08, vol: 0.8 }),
    tone({ at: 0.13, shape: 5, curve: 0.5, f: note(0), sus: 0.1, rel: 0.12, vol: 0.8 }),
  ] },
  fight: { gain: 1, gap: 0.3, layers: [
    tone({ shape: 2, f: 220, to: 440, att: 0.005, sus: 0.1, rel: 0.25, filter: 1500, vol: 0.5 }),
    tone({ shape: 4, f: 600, sus: 0.03, rel: 0.35, filter: -800, vol: 0.6 }),
    tone({ f: 90, to: 45, rel: 0.3, vol: 1 }),
  ] },
  ko: { gain: 1, gap: 0.2, layers: [
    tone({ f: 80, to: 30, att: 0.002, sus: 0.08, rel: 0.55, vol: 1.4 }),
    tone({ shape: 4, f: 300, sus: 0.05, rel: 0.5, filter: 2500, vol: 0.9 }),
    tone({ shape: 4, f: 900, rel: 0.08, filter: -1000, vol: 0.8 }),
    tone({ shape: 2, f: 1400, to: 200, rel: 0.35, vol: 0.3 }),
  ] },
  koFinal: { gain: 1, gap: 0.5, layers: [
    tone({ f: 60, to: 25, att: 0.002, sus: 0.15, rel: 1.0, vol: 1.5 }),
    tone({ shape: 4, f: 260, sus: 0.1, rel: 1.0, filter: 2000, vol: 0.9 }),
    tone({ at: 0.25, f: 90, to: 35, rel: 0.6, vol: 0.8 }),
    tone({ shape: 4, f: 900, rel: 0.1, filter: -1000, vol: 0.7 }),
  ] },
  respawn: { gain: 0.5, gap: 0.3, layers: [
    tone({ shape: 1, f: 300, to: 900, att: 0.01, sus: 0.12, rel: 0.15, vol: 0.8 }),
    tone({ at: 0.1, f: 1200, to: 1800, rel: 0.2, vol: 0.3 }),
  ] },

  // ---- win screen and menu
  victory: { gain: 1, gap: 0.5, layers: [
    tone({ f: 100, to: 40, att: 0.001, sus: 0.03, rel: 0.3, vol: 1.2 }),
    tone({ shape: 4, f: 700, rel: 0.12, filter: -900, vol: 0.7 }),
    ...[3, 7, 10].map((s, i) => tone({ at: 0.14 + i * 0.09, shape: 5, curve: 0.5, f: note(s), sus: 0.04, rel: 0.08, vol: 0.55 })),
    tone({ at: 0.41, shape: 5, curve: 0.5, f: note(15), sus: 0.2, rel: 0.35, vol: 0.6 }),
    tone({ at: 0.41, shape: 2, f: note(3), sus: 0.2, rel: 0.35, filter: 2500, vol: 0.4 }),
  ] },
  select: { gain: 0.6, gap: 0.1, layers: [
    tone({ shape: 5, curve: 0.5, f: 520, sus: 0.03, rel: 0.05, vol: 0.8 }),
    tone({ at: 0.05, shape: 5, curve: 0.5, f: 780, sus: 0.04, rel: 0.09, vol: 0.8 }),
  ] },
  color: { gain: 0.55, gap: 0.08, layers: [tone({ shape: 1, f: 400, to: 800, att: 0.003, sus: 0.03, rel: 0.06 })] },
  // ---- the bomb: the blast (a low boom with a crackle), setting a mine down, and the blast jump's whoomph
  boom: { gain: 1, gap: 0.05, layers: [
    tone({ f: 90, to: 28, att: 0.002, sus: 0.06, rel: 0.5, vol: 1.4 }),
    tone({ shape: 4, f: 500, att: 0.002, sus: 0.05, rel: 0.4, filter: 1800, noise: 0.3, vol: 1 }),
    tone({ shape: 4, f: 1500, at: 0.02, rel: 0.2, filter: -1800, vol: 0.5 }),
  ] },
  bombSet: { gain: 0.6, gap: 0.1, layers: [
    tone({ f: 240, to: 110, rel: 0.07, vol: 0.9 }),
    tone({ shape: 5, curve: 0.3, f: 900, to: 700, at: 0.07, rel: 0.04, vol: 0.4 }),
  ] },
  glassBreak: { gain: 0.9, gap: 0.05, layers: [
    tone({ shape: 4, f: 2600, att: 0.001, sus: 0.01, rel: 0.12, filter: -2200, noise: 0.5, vol: 1 }),
    tone({ shape: 5, curve: 0.2, f: 4200, to: 2800, att: 0.001, rel: 0.05, vol: 0.5 }),
    tone({ shape: 5, curve: 0.2, f: 3300, to: 2300, at: 0.04, rel: 0.05, vol: 0.4 }),
    tone({ shape: 5, curve: 0.2, f: 5000, to: 3600, at: 0.09, rel: 0.04, vol: 0.3 }),
    tone({ f: 150, to: 70, rel: 0.08, vol: 0.5 }),
  ] },
  fireStart: { gain: 0.7, gap: 0.08, layers: [
    tone({ shape: 4, f: 300, att: 0.03, sus: 0.12, rel: 0.4, filter: 1400, noise: 0.5, vol: 1 }),
    tone({ f: 110, to: 60, att: 0.02, sus: 0.05, rel: 0.3, vol: 0.7 }),
  ] },
  fireCrackle: { gain: 0.5, gap: 0.12, layers: [
    tone({ shape: 4, f: 1800, rel: 0.015, filter: -2500, vol: 0.8 }),
    tone({ shape: 4, f: 1400, at: 0.06, rel: 0.012, filter: -2500, vol: 0.6 }),
    tone({ shape: 4, f: 2200, at: 0.11, rel: 0.012, filter: -2500, vol: 0.5 }),
  ] },
  catch: { gain: 0.6, gap: 0.1, layers: [
    tone({ f: 260, to: 150, att: 0.002, rel: 0.06, vol: 1 }),
    tone({ shape: 4, f: 1500, rel: 0.02, filter: -1800, vol: 0.5 }),
  ] },
  blastJump: { gain: 0.8, gap: 0.1, layers: [
    tone({ f: 70, to: 220, att: 0.004, sus: 0.05, rel: 0.25, vol: 1 }),
    tone({ shape: 4, f: 600, att: 0.01, sus: 0.05, rel: 0.25, filter: 1500, noise: 0.2, vol: 0.8 }),
  ] },

  // ---- feedback (parry reward, telegraphs, crits, Horde)
  parryChime: { gain: 0.95, gap: 0.12, layers: [                 // a metallic ring: a bell and its fifth, a tiny click on top
    tone({ at: 0, f: 1568, to: 1560, att: 0.001, sus: 0.03, rel: 0.45, vol: 0.9 }),
    tone({ at: 0, f: 2349, to: 2340, att: 0.001, sus: 0.02, rel: 0.32, vol: 0.55 }),
    tone({ at: 0.015, shape: 5, curve: 0.3, f: 3136, to: 3100, rel: 0.2, filter: 6000, vol: 0.25 }),
    tone({ shape: 4, f: 3000, rel: 0.02, filter: -3500, vol: 0.5 }),
  ] },
  tell: { gain: 0.5, gap: 0.2, layers: [                         // the wind-up of a heavy strike: a short rising shimmer
    tone({ shape: 1, f: 420, to: 1250, att: 0.01, sus: 0.05, rel: 0.1, vol: 0.7 }),
    tone({ shape: 4, f: 1800, att: 0.02, sus: 0.03, rel: 0.08, filter: -2000, vol: 0.25 }),
  ] },
  critPop: { gain: 0.9, gap: 0.08, layers: [                     // a critical spark: a bright crack and a high ping
    tone({ shape: 4, f: 2500, rel: 0.05, filter: -2200, vol: 0.8 }),
    tone({ shape: 5, curve: 0.4, f: 1900, to: 700, rel: 0.1, vol: 0.5 }),
    tone({ f: 120, to: 50, rel: 0.12, vol: 0.6 }),
  ] },
  pickup: { gain: 0.6, gap: 0.05, layers: [
    tone({ shape: 5, curve: 0.5, f: note(7), att: 0.002, sus: 0.03, rel: 0.05, vol: 0.6 }),
    tone({ at: 0.06, shape: 5, curve: 0.5, f: note(14), att: 0.002, sus: 0.04, rel: 0.12, vol: 0.6 }),
  ] },
  waveStart: { gain: 0.7, gap: 0.3, layers: [
    tone({ shape: 5, curve: 0.4, f: note(0), sus: 0.08, rel: 0.1, vol: 0.6 }),
    tone({ at: 0.11, shape: 5, curve: 0.4, f: note(4), sus: 0.08, rel: 0.1, vol: 0.6 }),
    tone({ at: 0.22, shape: 5, curve: 0.4, f: note(7), sus: 0.1, rel: 0.2, vol: 0.7 }),
  ] },
  waveClear: { gain: 0.7, gap: 0.3, layers: [
    tone({ at: 0, shape: 1, f: note(0), sus: 0.06, rel: 0.12, vol: 0.6 }),
    tone({ at: 0.09, shape: 1, f: note(7), sus: 0.06, rel: 0.12, vol: 0.6 }),
    tone({ at: 0.18, shape: 1, f: note(12), sus: 0.12, rel: 0.3, vol: 0.8 }),
  ] },
  enemyDie: { gain: 0.7, gap: 0.03, layers: [
    tone({ f: 260, to: 60, att: 0.001, sus: 0.03, rel: 0.16, vol: 0.9 }),
    tone({ shape: 4, f: 800, rel: 0.08, filter: -900, vol: 0.5 }),
  ] },
  hiss: { gain: 0.55, gap: 0.6, layers: [tone({ shape: 4, f: 3000, to: 3300, att: 0.02, sus: 0.16, rel: 0.2, filter: -3200, vol: 0.9 }), tone({ shape: 2, f: 420, to: 420, att: 0.02, sus: 0.05, rel: 0.14, filter: 1800, noise: 0.3, vol: 0.3 })] },      // the sleepy cat wakes up
  splash: { gain: 0.6, gap: 0.08, layers: [tone({ shape: 4, f: 700, att: 0.004, sus: 0.03, rel: 0.13, filter: 1600, vol: 0.9 }), tone({ f: 420, to: 130, rel: 0.12, vol: 0.6 }), tone({ at: 0.06, f: 700, to: 1100, rel: 0.05, vol: 0.3 })] },
  // ---- SKYFORGE's cards: dealt, turned over, and the big ones
  cardDeal: { gain: 0.4, gap: 0.03, layers: [tone({ shape: 4, f: 1500, att: 0.004, sus: 0.01, rel: 0.05, filter: -1200, vol: 0.8 }), tone({ f: 240, to: 150, rel: 0.05, vol: 0.4 })] },
  cardFlip: { gain: 0.5, gap: 0.03, layers: [tone({ shape: 4, f: 2200, rel: 0.03, filter: -2000, vol: 0.7 }), tone({ at: 0.03, shape: 1, f: 520, to: 760, sus: 0.01, rel: 0.07, vol: 0.7 })] },
  epicFlip: { gain: 0.7, gap: 0.1, layers: [tone({ shape: 4, f: 1600, rel: 0.09, filter: -1500, vol: 0.5 }), ...[-2, 5, 10].map((s, i) => tone({ at: i * 0.05, shape: 1, f: note(s), sus: 0.08, rel: 0.3, vol: 0.6 }))] },
  legendCharge: { gain: 0.8, gap: 0.3, layers: [                 // it rises and rises, over a low rumble
    tone({ shape: 1, f: 180, to: 1050, att: 0.25, sus: 0.45, rel: 0.12, vol: 0.55 }), tone({ shape: 1, f: 270, to: 1575, att: 0.35, sus: 0.35, rel: 0.12, vol: 0.35 }),
    tone({ f: 52, to: 74, att: 0.1, sus: 0.6, rel: 0.12, vol: 0.9 }), tone({ shape: 4, f: 1400, att: 0.5, sus: 0.2, rel: 0.1, filter: -1800, vol: 0.3 }),
  ] },
  legendBurst: { gain: 1, gap: 0.3, layers: [                    // a deep hit, then a bright chord with bells climbing over it
    tone({ f: 95, to: 32, att: 0.001, sus: 0.06, rel: 0.6, vol: 1.3 }), tone({ shape: 4, f: 1800, sus: 0.02, rel: 0.45, filter: -1400, vol: 0.5 }),
    ...[-9, -5, -2, 3].map((s) => tone({ at: 0.03, shape: 2, f: note(s), att: 0.01, sus: 0.45, rel: 0.7, filter: 2600, vol: 0.28 })), ...[3, 7, 10, 15, 19, 22].map((s, i) => tone({ at: 0.1 + i * 0.075, f: note(s + 12), att: 0.001, sus: 0.03, rel: 0.5, vol: 0.4 })),
  ] },
  shine: { gain: 0.4, gap: 0.1, layers: [tone({ f: 2093, to: 2637, att: 0.02, sus: 0.05, rel: 0.35, vol: 0.7 }), tone({ at: 0.07, f: 3136, rel: 0.4, vol: 0.4 })] },
  // ---- the wild things (src/wild)
  honk: { gain: 0.7, gap: 0.06, layers: [tone({ shape: 5, curve: 0.3, f: 620, to: 430, att: 0.01, sus: 0.09, rel: 0.05, filter: 2600, vol: 0.8 }), tone({ shape: 2, f: 310, to: 215, att: 0.01, sus: 0.09, rel: 0.05, filter: 1800, vol: 0.5 })] },
  burp: { gain: 0.9, gap: 0.2, layers: [tone({ shape: 1, f: 105, to: 62, att: 0.02, sus: 0.3, rel: 0.14, crush: 0.02 }), tone({ shape: 5, curve: 0.4, f: 52, to: 31, att: 0.02, sus: 0.3, rel: 0.14, filter: 500, vol: 0.7 })] },
  cheer: { gain: 0.45, gap: 0.6, layers: [tone({ shape: 4, f: 900, att: 0.18, sus: 0.35, rel: 0.7, filter: -700, vol: 0.8 }), tone({ shape: 2, f: 620, to: 420, att: 0.12, sus: 0.3, rel: 0.5, noise: 0.7, filter: 1600, vol: 0.3 })] },
  boo: { gain: 0.5, gap: 0.6, layers: [tone({ shape: 1, f: 200, to: 128, att: 0.12, sus: 0.6, rel: 0.4 }), tone({ shape: 1, f: 252, to: 158, att: 0.16, sus: 0.5, rel: 0.4, vol: 0.7 }), tone({ f: 150, to: 96, att: 0.1, sus: 0.6, rel: 0.4, vol: 0.6 })] },
  bossIn: { gain: 0.9, gap: 0.5, layers: [
    tone({ shape: 2, f: 70, to: 45, att: 0.02, sus: 0.4, rel: 0.5, filter: 600, vol: 1 }),
    tone({ shape: 4, f: 200, att: 0.1, sus: 0.3, rel: 0.4, filter: -300, vol: 0.4 }),
  ] },
};

/** one rendering of a sound (a Float32Array at SAMPLE_RATE). Every call is slightly different (the pitch of each layer varies a little). */
export function renderSound(def, variation = 0.06) {
  const end = Math.max(...def.layers.map((l) => l.at + l.att + l.sus + l.rel));
  const out = new Float32Array(Math.ceil(end * SAMPLE_RATE) + 64);
  for (const l of def.layers) {
    const total = l.att + l.sus + l.rel, slide = (l.to - l.f) / total / 500;     // buildSamples measures slide in units of 500 Hz per second
    const s = ZZFX.buildSamples(l.vol, variation, l.f, l.att, l.sus, l.rel, l.shape, l.curve, slide, 0, 0, 0, 0, l.noise, 0, l.crush, 0, 1, 0, 0, l.filter);
    const o = Math.round(l.at * SAMPLE_RATE);
    for (let i = 0; i < s.length && o + i < out.length; i++) out[o + i] += s[i];
  }
  let peak = 0; for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
  if (peak > 0) for (let i = 0; i < out.length; i++) out[i] = (out[i] / peak) * 0.98;          // every sound peaks the same; `gain` sets how loud it is in the game
  return out;
}
