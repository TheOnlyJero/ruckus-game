// Renders every sound in src/audio/sounds.js and checks it: no NaN, not silent, not clipping, a sane length, and the pitch moves the
// way the layer says (up or down). Writes a WAV of each sound to the folder given (default /tmp/ruckus-sfx) so you can open them.
// Run: node tools/audio/check_sounds.mjs [outDir]
import { SOUNDS, renderSound, SAMPLE_RATE } from '../../src/audio/sounds.js';
import { mkdirSync, writeFileSync } from 'node:fs';

const out = process.argv[2] || '/tmp/ruckus-sfx';
mkdirSync(out, { recursive: true });
const wav = (f) => {
  const b = Buffer.alloc(44 + f.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + f.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SAMPLE_RATE, 24); b.writeUInt32LE(SAMPLE_RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(f.length * 2, 40);
  f.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  return b;
};
// pitch estimate from zero crossings in a window
const hz = (f, a, b) => { let z = 0; for (let i = a + 1; i < b; i++) if (f[i - 1] < 0 !== f[i] < 0) z++; return (z / 2) / ((b - a) / SAMPLE_RATE); };

let bad = 0;
for (const [name, def] of Object.entries(SOUNDS)) {
  const f = renderSound(def, 0), sec = f.length / SAMPLE_RATE;
  let peak = 0, nan = false, rms = 0; for (const v of f) { if (!Number.isFinite(v)) nan = true; peak = Math.max(peak, Math.abs(v)); rms += v * v; }
  rms = Math.sqrt(rms / f.length);
  const issues = [];
  if (nan) issues.push('NaN');
  if (peak < 0.5) issues.push('too quiet');
  if (peak > 1) issues.push('clips');
  if (sec > 1.5) issues.push('very long');
  // pitch direction of the first (non-noise) layer, checked on its own
  const l = def.layers.find((x) => x.shape !== 4 && Math.abs(x.to - x.f) > 30);
  let pitch = '';
  if (l) {
    const g = renderSound({ layers: [{ ...l, at: 0, vol: 1 }] }, 0), n = g.length, w = Math.floor(n * 0.2);
    const a = hz(g, Math.floor(n * 0.05), Math.floor(n * 0.05) + w), b = hz(g, Math.floor(n * 0.6), Math.floor(n * 0.6) + w);
    pitch = ` pitch ${Math.round(a)}->${Math.round(b)} Hz`;
    if ((l.to > l.f) !== (b > a) && l.shape < 4) issues.push('pitch goes the wrong way');
  }
  console.log(`${name.padEnd(10)} ${(sec * 1000).toFixed(0).padStart(5)} ms  peak ${peak.toFixed(2)}  rms ${rms.toFixed(2)}${pitch}${issues.length ? '  !! ' + issues.join(', ') : ''}`);
  if (issues.length) bad++;
  writeFileSync(`${out}/${name}.wav`, wav(f));
}
console.log(bad ? `${bad} sound(s) need a look` : `all ${Object.keys(SOUNDS).length} sounds OK, WAVs in ${out}`);
process.exit(bad ? 1 : 0);
