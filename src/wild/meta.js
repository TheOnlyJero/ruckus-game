/** What stays after the match: your rival, your medals, your pet. All on this device. */
import { kit, anySeed, rivalName } from './seed.js';
import { thing, box, ell, disc, poly, line } from './paint.js';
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
/** its picture. frame 0 / 1 = legs, 2 = eyes shut. A chubby body with a big face, feet on row 24, facing a little to the right */
export function drawPet(seed, frame = 0) {
  const k = kit(seed);
  // coat, light, shade, belly, extra
  const [a, hi, lo, b, acc] = k.pick([['#ff8a5a', '#ffae7c', '#d45a54', '#ffe0b8', '#ffd23c'], ['#5ac8a0', '#8ce4b0', '#388c94', '#e0ffe0', '#ff8ab0'], ['#8a7aff', '#aca0ff', '#6450c8', '#e4dcff', '#ffd23c'], ['#ff7ab8', '#ffa4cc', '#cc5098', '#ffe4ee', '#8ae0ff'], ['#5ab0ff', '#8cd0ff', '#3c78cc', '#e0f2ff', '#ffb03a'], ['#ffc83a', '#ffe270', '#d8883a', '#fff4c4', '#ff7a5a'], ['#8ad04a', '#b4e870', '#52984c', '#f0ffcc', '#ff8ab0'], ['#b88a6a', '#d4ac84', '#84586c', '#f8e4c8', '#8ad85a'], ['#ece8f6', '#ffffff', '#b4a8d0', '#ffdce4', '#ff7a8a'], ['#6c6494', '#8c84b4', '#48406c', '#c8c0e8', '#ffd23c']]);
  const W = k.pick([16, 18, 18, 20]), H = k.i(12, 14), top = k.i(0, 7), tail = k.i(0, 3), eyes = k.pick([1, 2, 2, 2, 2, 2, 3]), legs = k.pick([2, 2, 2, 4, 0]), pat = k.i(0, 3), mouth = k.i(0, 2), shape = k.i(0, 2), shut = frame === 2;
  const squash = !legs && frame === 1 ? 1 : 0, base = legs ? 22 : 25, y0 = base - H + squash, h = H - squash, cx = 16, K = '#2e1c30';
  const [pT, pB] = [[2.3, 3.4], [1.8, 4], [3, 3]][shape];      // how round the head and the bottom are
  const half = (j) => { const t = (j + 0.5) / h * 2 - 1, p = t < 0 ? pT : pB; return Math.round((W / 2 + squash) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), p)), 1 / p)); };
  const inside = (x, y) => { const j = y - y0; if (j < 0 || j >= h) return false; const w = half(j); return x >= cx - w && x < cx + w; };
  return thing(32, 30, (c) => {
    const px = (x, y, col, w = 1, hh = 1) => box(c, x, y, w, hh, col), L = cx - W / 2, R = cx + W / 2;
    // behind the body: tail, ears and whatever grows on top
    if (tail === 1) { poly(c, [[L + 3, y0 + h - 6], [L - 3, y0 + h - 9], [L - 4, y0 + h - 12], [L - 1, y0 + h - 12], [L + 1, y0 + h - 8], [L + 4, y0 + h - 8]], a); px(L - 4, y0 + h - 13, acc, 3, 2); }
    else if (tail === 2) { disc(c, L, y0 + h - 4, 3, b); } else if (tail === 3) { line(c, L + 1, y0 + h - 3, L - 2, y0 + h - 6, 2, lo); poly(c, [[L - 4, y0 + h - 10], [L, y0 + h - 7], [L - 4, y0 + h - 4]], acc); }
    const ear = (s) => {      // s = -1 left, 1 right
      const e = cx + s * (W / 2 - 4), m = (pts, col) => poly(c, pts.map(([x, y]) => [e + s * x, y0 + y]), col);
      if (top === 0) { m([[-3, 4], [2, -5], [4, -5], [4, 6]], a); m([[0, 2], [2, -2], [3, -2], [3, 3]], b); }                       // cat
      else if (top === 1) { if (s < 0 || k.ok(0.65)) { m([[-3, 3], [-2, -5], [-1, -7], [1, -7], [2, -5], [2, 3]], a); m([[-1, 1], [-1, -4], [1, -4], [1, 1]], b); } else { m([[-3, 3], [-2, -3], [2, -5], [6, -3], [6, 1], [3, -1], [2, 3]], a); m([[0, -2], [2, -3], [5, -2], [5, 0], [2, -1]], b); } }        // bunny, sometimes one flops
      else if (top === 2) { disc(c, e + s, y0 + 1, 3, a); disc(c, e + s, y0 + 1, 1.5, b); }                                           // bear
      else if (top === 3) { m([[-1, 1], [4, 0], [8, 4], [8, 11], [5, 12], [3, 9], [2, 4]], lo); line(c, e + (s > 0 ? 0 : -1), y0 + 2, e + s * 3 - (s > 0 ? 0 : 1), y0 + 10, 1, K); }                                        // floppy
    };
    if (top === 0 || top === 1 || top === 2) { ear(-1); ear(1); }
    else if (top === 4) { line(c, cx, y0 + 1, cx + 2, y0 - 4, 1, lo); px(cx + 1, y0 - 7, acc, 3, 3); px(cx + 1, y0 - 7, '#fff8e8'); }                // antenna
    else if (top === 5) { for (const s of [-1, 1]) poly(c, [[cx + s * 6, y0 + 2], [cx + s * 6, y0 - 2], [cx + s * 8, y0 - 5], [cx + s * 3, y0 - 2], [cx + s * 2, y0 + 2]], '#fff0c8'); }  // horns
    else if (top === 6) { px(cx, y0 - 3, '#4c9c50', 1, 4); poly(c, [[cx, y0 - 2], [cx + 2, y0 - 6], [cx + 7, y0 - 6], [cx + 4, y0 - 2]], '#7ad860'); poly(c, [[cx, y0 - 2], [cx - 2, y0 - 4], [cx - 5, y0 - 4], [cx - 2, y0 - 2]], '#54b058'); }   // sprout
    else if (top === 7) { poly(c, [[cx - 4, y0 + 2], [cx - 2, y0 - 2], [cx + 1, y0 - 4], [cx + 5, y0 - 5], [cx + 3, y0 - 2], [cx + 6, y0 - 1], [cx + 3, y0 + 2]], a); }  // a curl of hair
    // feet
    if (legs) { const xs = legs === 2 ? [cx - 6, cx + 2] : [cx - 8, cx - 4, cx + 1, cx + 5]; xs.forEach((x, i) => { const up = frame === 1 ? (i % 2 === 0 ? 1 : 0) : 0; px(x, y0 + h - 2, lo, legs === 2 ? 4 : 3, 4 - up); px(x, y0 + h + 1 - up, legs === 2 ? acc : lo, legs === 2 ? 5 : 3, 1); }); }
    // the body: a darker crescent low on the right, a lighter one high on the left
    for (let y = y0; y < y0 + h; y++) for (let x = cx - 12; x < cx + 12; x++) if (inside(x, y)) px(x, y, !inside(x + 2, y + 2) ? lo : !inside(x - 2, y - 2) && x < cx + 2 && y < y0 + h / 2 ? hi : a);
    if (top === 3) { ear(-1); ear(1); }
    const bw = Math.round(W * 0.5), by = y0 + h - 4; px(cx - bw / 2 + 2, by, b, bw - 2, 1); px(cx - bw / 2 + 1, by + 1, b, bw, 2); px(cx - bw / 2 + 2, by + 3, b, bw - 2, 1);
    if (pat === 1) for (const x of [-3, 0, 3]) px(cx + x, y0, lo, 2, x ? 2 : 3);                                             // stripes
    else if (pat === 2) { px(cx - W / 2 + 2, y0 + h - 6, hi, 2, 2); px(cx + W / 2 - 4, y0 + 3, hi, 2, 2); px(cx - W / 2 + 4, y0 + 2, hi, 1, 1); px(cx - W / 2 + 3, y0 + 2, hi, 2, 1); }          // spots
    else if (pat === 3) for (const [x, y, w] of [[-2, 0, 4], [-1, 1, 2]]) px(cx + x + 1, y0 + y + 1, b, w, 1);                 // a blaze on the forehead
    // the face
    const ey = y0 + Math.round(h * 0.3), mx = cx + 1;
    const eye = (x, y, w, hh) => { if (shut) { px(x, y + hh - 2, K, w, 1); px(x - 1, y + hh - 1, K); px(x + w, y + hh - 1, K); return; } px(x + 1, y, K, w - 2, 1); px(x, y + 1, K, w, hh - 2); px(x + 1, y + hh - 1, K, w - 2, 1); px(x + 1, y + 1, '#ffffff', 2, 2); if (hh > 4) px(x + w - 2, y + hh - 2, '#ffffff'); };
    if (eyes === 1) { if (shut) eye(mx - 3, ey, 6, 5); else { px(mx - 2, ey - 2, '#ffffff', 4, 1); px(mx - 3, ey - 1, '#ffffff', 6, 1); px(mx - 4, ey, '#ffffff', 8, 4); px(mx - 3, ey + 4, '#ffffff', 6, 1); eye(mx - 2, ey - 1, 5, 5); } }
    else { eye(mx - 6, ey, 4, 5); eye(mx + 2, ey, 4, 5); if (eyes === 3) { if (shut) px(mx - 1, ey - 2, K, 2, 1); else { px(mx - 1, ey - 3, K, 2, 3); px(mx - 1, ey - 3, '#ffffff'); } } }
    const my = ey + (eyes === 1 ? 6 : 5);
    for (const x of eyes === 1 ? [mx - 6, mx + 4] : [mx - 7, mx + 5]) px(x, my - 1, a === '#ff7ab8' ? '#e8509c' : '#ff8a94', 2, 1);                               // blush
    if (mouth === 0) { px(mx - 2, my - 1, K); px(mx - 1, my, K, 2, 1); px(mx + 1, my - 1, K); }                                                     // smile
    else if (mouth === 1) { px(mx - 2, my - 1, K, 4, 1); px(mx - 1, my, '#e8506c', 2, 1); px(mx - 2, my, K); px(mx + 1, my, K); px(mx - 1, my + 1, K, 2, 1); }             // open
    else { px(mx - 2, my - 1, K, 4, 1); px(mx - 2, my, '#ffffff'); }                                                                                 // one little fang
  }, `rgb(${[1, 3, 5].map((i, n) => Math.round(parseInt(lo.slice(i, i + 2), 16) * 0.3 + [52, 24, 34][n] * 0.7)).join(',')})`);
}

// ---------------------------------------------------------------- the announcer: the device's own voice, turned down low
let voice = null;
export function say(text, sfx) { try { if (prefs.voice === 'off' || !window.speechSynthesis || (sfx && (sfx.muted || !sfx.ctx))) return; const u = new SpeechSynthesisUtterance(String(text).toLowerCase()); if (!voice) voice = speechSynthesis.getVoices().find((v) => /en/i.test(v.lang)) || null; if (voice) u.voice = voice; u.lang = 'en-US'; u.pitch = 0.3; u.rate = 1.05; u.volume = sfx ? Math.min(1, sfx.volume) : 0.7; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* no voice here */ } }
