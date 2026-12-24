/** What stays after the match: your rival, your medals, your pet. All on this device. */
import { kit, anySeed, rivalName } from './seed.js';
import { PETS, COATS } from './petart.js';
import { prefs } from '../menu/prefs.js';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };

// ---------------------------------------------------------------- the rival: made up once, remembers how it went
const GRUDGE = { new: ['YOU ARE IN MY SPOT', 'I HEARD ABOUT YOU', 'NICE HAT. MINE NOW', 'MOM SAID IT IS MY TURN'], won: ['REMEMBER LAST TIME? I DO', 'BACK FOR MORE FLOOR?', 'I FRAMED OUR LAST FIGHT', 'YOU STILL OWE ME A TOOTH'], lost: ['I HAVE BEEN TRAINING. ONE PUSHUP', 'LAST TIME DID NOT COUNT', 'MY KNEE WAS SLEEPING', 'I READ A BOOK ABOUT YOU'] };
export function getRival() { let r = load('ruckus_rival', null); if (!r || !r.name) { const k = kit(anySeed()), n = rivalName(k); r = { ...n, seed: anySeed(), skin: k.i(1, 7), w: 0, l: 0, met: 0 }; save('ruckus_rival', r); } return r; }
/** does he turn up this time? Always the 3rd match, then about every 3rd */
export function rivalShows() { const n = load('ruckus_bots', 0) + 1; save('ruckus_bots', n); return n % 3 === 0; }
export const rivalLine = (r) => { const l = GRUDGE[!r.met ? 'new' : r.last === 'w' ? 'won' : 'lost']; return l[Math.floor(Math.random() * l.length)]; };
/** he won ('w') or lost ('l') against you. Beaten 3 times more than he won: he retires and somebody new gets angry */
export function rivalResult(r, how) { r.met++; r.last = how; r[how]++; const out = r.l - r.w >= 3; if (out) { save('ruckus_rival', null); save('ruckus_retired', load('ruckus_retired', 0) + 1); } else save('ruckus_rival', r); return out; }

// ---------------------------------------------------------------- medals
export const MEDALS = [
  ['ko1', 'GRAVITY ENTHUSIAST', 'KNOCK SOMEBODY OUT'], ['clash', 'MASHED POTATO', 'WIN A CLASH'], ['combo10', 'MEANWHILE...', 'A COMBO OF 10'], ['combo30', 'ISSUE 30', 'A COMBO OF 30'], ['banana', 'FROM BEYOND THE PEEL', 'BANANA SOMEBODY'], ['button', 'I PRESSED IT', 'PRESS THE BUTTON'], ['goal', 'TECHNICALLY A SPORT', 'SCORE A GOAL'], ['rival', 'NEMESIS ADMIRER', 'BEAT YOUR RIVAL'], ['retire', 'EARLY RETIREMENT', 'MAKE A RIVAL GIVE UP'],
  ['boss', 'ART CRITIC', 'BEAT THE DOODLER'], ['worlds5', 'TOURIST', 'FIGHT IN 5 MADE-UP WORLDS'], ['daily', 'SEE YOU TOMORROW', 'WIN THE DAILY WORLD'], ['flawless', 'DID NOT EVEN SIT DOWN', 'WIN WITHOUT LOSING A STOCK'], ['zero', 'UNTOUCHABLE-ISH', 'KNOCK OUT AT UNDER 15%'], ['loser', 'PARTICIPATION', 'LOSE. WE ARE PROUD'], ['petted', 'GOOD CREATURE', 'PET YOUR PET 10 TIMES'], ['secret', 'YOU KNOW THE CODE', '? ? ?'], ['wave10', 'OVERTIME', 'REACH WAVE 10'],
];
export const medals = () => load('ruckus_medals', {});
export function award(id) { const m = medals(); if (m[id]) return null; const d = MEDALS.find((q) => q[0] === id); if (!d) return null; m[id] = 1; save('ruckus_medals', m); return d; }
export function count(id, need) { const c = load('ruckus_counts', {}); c[id] = (c[id] || 0) + 1; save('ruckus_counts', c); return c[id] >= need; }

// ---------------------------------------------------------------- the pet: a creature out of a number. Medals let you hatch another one
export const petSeed = () => { let s = load('ruckus_pet', 0); if (!s) { s = anySeed(); save('ruckus_pet', s); } return s; };
export const eggs = () => 1 + Math.floor(Object.keys(medals()).length / 2) - load('ruckus_hatched', 0);
export function hatch() { if (eggs() <= 0) return false; save('ruckus_hatched', load('ruckus_hatched', 0) + 1); save('ruckus_pet', anySeed()); return true; }
const PN = ['BLO', 'MU', 'FIZ', 'NOO', 'PLU', 'WAF', 'SNU', 'BEE', 'GLO', 'TOT'], PM = ['BBLE', 'NKY', 'ZLE', 'DLE', 'MPKIN', 'FLES', 'GGO', 'PPET', 'TO', 'SY'];
export const petName = (seed) => { const k = kit(seed ^ 0x99); return k.pick(PN) + k.pick(PM); };
/** its picture (petart.js): 40 x 30, feet on row 28, facing right. frame 0 = standing, 1 / 2 = walking, 3 = blinking */
export function drawPet(seed, frame = 0) {
  const k = kit(seed), id = k.pick(Object.keys(PETS)), p = PETS[id], a = p.f[frame], cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true }), dye = k.ok(0.35) ? COATS[k.pick(Object.keys(COATS))] : null;      // one in three was born in another colour
  cv.width = 40; cv.height = 30; const W = a.rows[0].length, x0 = Math.round((40 - W) / 2), y0 = 29 - a.rows.length - (p.fly ? Math.min(5, 29 - a.rows.length) - (frame % 2) : 0);
  const col = (h) => { const t = dye && p.coat[h]; return t === undefined || t === null ? h : dye[Math.round(t * (dye.length - 1))]; };
  a.rows.forEach((r, y) => { for (let x = 0; x < W; x++) if (r[x] !== '.') { c.fillStyle = col(a.pal[r[x]]); c.fillRect(x0 + x, y0 + y, 1, 1); } }); return cv;
}

// ---------------------------------------------------------------- the announcer: the device's own voice, turned down low
let voice = null;
export function say(text, sfx) { try { if (prefs.voice === 'off' || !window.speechSynthesis || (sfx && (sfx.muted || !sfx.ctx))) return; const u = new SpeechSynthesisUtterance(String(text).toLowerCase()); if (!voice) voice = speechSynthesis.getVoices().find((v) => /en/i.test(v.lang)) || null; if (voice) u.voice = voice; u.lang = 'en-US'; u.pitch = 0.3; u.rate = 1.05; u.volume = sfx ? Math.min(1, sfx.volume) : 0.7; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* no voice here */ } }
