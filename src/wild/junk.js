/** JUNK-O-MATIC: weapons that nobody designed. A thing, a way to use it and a quirk are rolled together; the picture and the name follow from the roll. Same seed = same weapon. */
import { kit, anySeed } from './seed.js';
import { box } from './paint.js';
import { pic, THINGS } from './cc0art.js';
import { UNITS } from '../config.js';

// ---- the things: real CC0 pixel art (cc0art.js)
// ---- how it is used: an existing behaviour, a word for the name, and how hard it is allowed to be
const USES = [{ b: 'sword', n: ['CLUB', 'SMASHER', 'SLAPPER'] }, { b: 'boomerang', n: ['BOOMERANG', 'FRISBEE'] }, { b: 'yoyo', n: ['YO-YO', 'ON A STRING'] }, { b: 'bomb', n: ['GRENADE', 'BOMB'] }];
// ---- the quirks: hit(w = the Wild director, o = who hit, v = who was hit, dir)
export const QUIRKS = {
  BURNING: { col: [255, 130, 40], hit: (w, o, v) => { if (!w.s.netSession) w.s.addPatch(o, v.x, v.body.bottom); } },
  SNEEZY: { col: [150, 230, 120], hit: (w, o, v, d) => { v.setVelocity(v.body.velocity.x + d * 190 * UNITS, v.body.velocity.y - 30); w.s.vfx('streak', Math.round(v.x), Math.round(v.y), d, 0, 6); w.s.popText(v.x, v.y - 36, 'ACHOO!', [150, 230, 120]); w.s.sfx.play('whoosh', { x: v.x, rate: 0.5, vol: 1.4 }); } },
  FROZEN: { col: [150, 220, 255], hit: (w, o, v) => { v.iceT = 3; v.holdT = Math.max(v.holdT || 0, 0.45); w.s.spark(Math.round(v.x), Math.round(v.y), [[150, 220, 255], [255, 255, 255]], 12); w.s.popText(v.x, v.y - 36, 'BRRR!', [150, 220, 255]); } },
  HONKING: { col: [255, 224, 60], hit: (w, o, v) => { v.dizzyT = Math.max(v.dizzyT || 0, 1.3); w.s.popText(v.x, v.y - 36, 'HONK!', [255, 224, 60]); w.s.sfx.play('honk', { x: v.x }); } },
  THIRSTY: { col: [230, 60, 90], hit: (w, o, v) => { o.percent = Math.max(0, o.percent - 6); w.s.popText(o.x, o.y - 36, 'SLURP!', [230, 60, 90]); w.s.spark(Math.round(o.x), Math.round(o.y), [[230, 60, 90], [255, 180, 190]], 8); } },
  STICKY: { col: [255, 140, 210], hit: (w, o, v) => { v.glueT = Math.max(v.glueT || 0, 1.8); w.s.popText(v.x, v.y - 36, 'STUCK!', [255, 140, 210]); } },
  ELECTRIC: { col: [255, 240, 90], hit: (w, o, v) => { v.stun = Math.max(v.stun, 0.55); v.flash = 0.2; w.bolt(v.x, v.body.bottom); } },
  CLINGY: { col: [180, 130, 255], hit: (w, o, v) => { v.setVelocity(Math.sign(o.x - v.x) * 260, -140); w.s.popText(v.x, v.y - 36, 'COME BACK!', [180, 130, 255]); } },
  EXPLOSIVE: { col: [255, 90, 60], hit: (w, o, v) => { if (w.quirkCd > 0) return; w.quirkCd = 1.2; w.s.explode({ x: Math.round(v.x), y: Math.round(v.y), owner: o, kind: 'blastS', dmg: 5, radius: 26 }); } },
  BOUNCY: { col: [120, 230, 130], hit: (w, o, v) => { v.setVelocityY(-300 * UNITS); w.s.popText(v.x, v.y - 36, 'BOING!', [120, 230, 130]); w.s.sfx.play('jump', { x: v.x, rate: 0.6, vol: 1.3 }); } },
};

const pixels = (cv, ax, ay) => ({ w: cv.width, h: cv.height, ax, ay, px: cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data });
/** a whole new item (the same shape as the entries of ITEMS) */
const GRIPS = [['#e49a48', '#b0682e'], ['#94a1b6', '#5e6e8f'], ['#cd283e', '#7a1434'], ['#6e96eb', '#344e96'], ['#918091', '#6c5676']];      // light, dark
export function makeJunk(seed = anySeed(), use = null) {
  const k = kit(seed), head = k.pick(THINGS), u = use ? USES.find((q) => q.b === use) : k.pick(USES), quirk = k.pick(Object.keys(QUIRKS)), melee = u.b === 'sword', col = QUIRKS[quirk].col, hex = '#' + col.map((v) => v.toString(16).padStart(2, '0')).join(''), grip = k.pick(GRIPS);
  const p = pic(head), top = Math.max(0, Math.round((p.height - 6) / 2)), cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }); cv.width = melee ? 22 + p.width : p.width; cv.height = melee ? Math.max(8, p.height) : p.height;
  if (melee) { const [hi, lo] = grip; box(g, 0, top + 1, 27, 4, '#1a0a24'); box(g, 1, top, 25, 6, '#1a0a24'); box(g, 1, top + 1, 25, 2, hi); box(g, 1, top + 3, 25, 2, lo); }      // a plain handle: light above, dark below
  g.drawImage(p, melee ? 22 : 0, 0); const hx = melee ? 22 : 0, ax = melee ? 6 : p.width >> 1, ay = melee ? top + 3 : p.height >> 1;
  for (let i = 0, done = 0; i < 12 && !done; i++) {      /* one sparkle in the colour of the quirk */ const x = hx + k.i(1, p.width - 2), y = k.i(1, p.height - 2), on = (dx, dy) => g.getImageData(x + dx, y + dy, 1, 1).data[3] > 0; if (!on(0, 0) || !on(-1, 0) || !on(1, 0) || !on(0, -1) || !on(0, 1)) continue; done = 1; box(g, x - 1, y, 3, 1, hex); box(g, x, y - 1, 1, 3, hex); }
  const name = `${quirk} ${head} ${k.pick(u.n)}`;
  return { id: `junk_${seed}`, name, kind: 'JUNK', behave: u.b, moves: null, backFlip: false, back: [2, 0], grip: 0, muzzle: null, rot: melee, tip: 0, backLayer: false, still: false, baseRot: 0, handScale: 1, backScale: melee ? 0.8 : 0.9, hudScale: melee ? 0.55 : 0.7, frames: [pixels(cv, ax, ay)], hold: [0, 0], quirk, seed };
}
