/** Seeds, made-up names and the date: everything procedural starts here. Same seed = same world, weapon, rival, pet. No game code in this file. */
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const kit = (seed) => { const r = rng(seed); return { r, f: (a, b) => a + (b - a) * r(), i: (a, b) => Math.floor(a + (b - a + 1) * r()), pick: (l) => l[Math.floor(r() * l.length)], ok: (p) => r() < p }; };
export const anySeed = () => (Math.random() * 2 ** 31) >>> 0;
/** today's seed: the same for everybody in the world */
export const dailySeed = (d = new Date()) => (d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()) * 7 + 3;
/** a seed as a short code people can read out loud, and back */
export const seedCode = (s) => (s >>> 0).toString(36).toUpperCase();
export const codeSeed = (c) => { const n = parseInt(String(c).toLowerCase(), 36); return Number.isFinite(n) ? n >>> 0 : 0; };

/** hsl (degrees, 0..1, 0..1) -> '#rrggbb' */
export function hsl(h, s, l) {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
  const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return '#' + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
export const hexInt = (h) => parseInt(h.slice(1), 16);
export const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const p = hexRgb(a), q = hexRgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

// ---- names. Only letters the pixel font has.
const ADJ = ['SOGGY', 'ANGRY', 'WOBBLY', 'FORGOTTEN', 'ELECTRIC', 'CURSED', 'SLEEPY', 'UPSIDE', 'FERAL', 'TINY', 'HAUNTED', 'CRUNCHY', 'GLORIOUS', 'ILLEGAL', 'SUSPICIOUS', 'BUTTERY', 'ROWDY', 'DRAMATIC', 'SECONDHAND', 'UNPAID'];
export const worldName = (k, nouns) => `${k.pick(ADJ)} ${k.pick(nouns)}`;
const R1 = ['GRI', 'BOR', 'ZUK', 'MOR', 'FLU', 'SNAR', 'DOO', 'KRA', 'PIP', 'WUB', 'GOR', 'TWI'], R2 = ['ZZLO', 'BAX', 'NOK', 'GLE', 'MPO', 'DRICK', 'STER', 'VIN', 'BERT', 'TRUDE', 'ZILLA', 'KINS'];
const EPI = ['THE DAMP', 'THE LOUD', 'OF BASEMENT 3', 'THE ALMOST GREAT', 'BREAKER OF CHAIRS', 'THE UNWASHED', 'WHO BITES', 'THE SECOND', 'EATER OF GLUE', 'THE PUNCTUAL', 'THE MISUNDERSTOOD', 'DOOM OF LUNCH'];
export const rivalName = (k) => ({ name: k.pick(R1) + k.pick(R2), epi: k.pick(EPI) });
const FILM_A = ['ONE PUNCH', 'THE LAST SLAP', 'GRAVITY', 'A FISTFUL', 'DEATH', 'THE WRONG ELBOW', 'GOODBYE', 'A VERY BAD TUESDAY', 'THE LONG FALL', 'NO REFUNDS'], FILM_B = ['TOO MANY', 'OF REGRET', 'WINS AGAIN', 'STRIKES BACK', 'IN 3 ACTS', 'THE MUSICAL', 'FOREVER', 'AT DAWN', 'RETURNS', 'PART 7'];
export const filmName = (k) => `${k.pick(FILM_A)} ${k.pick(FILM_B)}`;
const RATE = ['TWO THUMBS BROKEN', 'I CRIED - MY MOM', 'BASED ON A TRUE SLAP', 'RATED OUCH', 'NO STICKMEN WERE SAFE', 'FEEL BAD HIT OF THE YEAR', 'FROM THE MAKERS OF OW'];
export const filmQuote = (k) => k.pick(RATE);
