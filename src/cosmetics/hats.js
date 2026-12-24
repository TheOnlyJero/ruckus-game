import { HAT_DATA } from './hatData.js';
import { EXTRA_HATS } from '../content/index.js';
import { normalizeHat } from '../content/normalize.js';

/**
 * Cosmetics: hats. A hat is a small pixel sprite (data in hatData.js, made by tools/cosmetics/make_hats.js from the reference art) that is
 * stamped onto the head by the stickman renderer on every frame, so it follows the head through every pose (lean, hit-stun, victory dance)
 * and is flipped, flashed and tinted with the fighter for free. A hat never changes how you play.
 * Pixel size: 1 hat pixel = 1 game pixel at the in-match size (the head is 10 px wide); the big lobby / win-screen renders scale it with the character.
 */
export const RARITY_COLOR = { COMMON: [244, 246, 250], RARE: [120, 200, 255], EPIC: [210, 130, 255], LEGENDARY: [255, 176, 48] };

/** one view of a hat turned into RGBA pixels once */
const compileView = (d) => {
  const px = new Uint8ClampedArray(d.w * d.h * 4);
  d.rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const c = d.pal[ch], i = (y * d.w + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
  }));
  // the farthest corner from the anchor (how far from the head centre this view reaches)
  const reach = Math.ceil(Math.max(...[[0, 0], [d.w, 0], [0, d.h], [d.w, d.h]].map(([x, y]) => Math.hypot(x - d.ax, y - d.ay))));
  return { ...d, px, reach };
};
const compile = (d) => {
  const views = Object.fromEntries(Object.entries(d.views).map(([n, v]) => [n, compileView(v)]));
  const states = d.states ? Object.fromEntries(Object.entries(d.states).map(([s, vs]) => [s, { views: Object.fromEntries(Object.entries(vs).map(([n, v]) => [n, compileView(v)])) }])) : null;      // (states: another look while something goes on, e.g. the knight's visor. Fighter.hatMood picks it)
  return { id: d.id, name: d.name, rarity: d.rarity, views, states, ...views.side, reach: Math.max(...Object.values(views).map((v) => v.reach)) };   // (the side view's fields stay on the hat itself: w, h, ax, ay, px)
};
export const HATS = [...HAT_DATA, ...EXTRA_HATS.map(normalizeHat)].map(compile);      // (the generated hats, then the ones in src/content/hats)
export const hatById = (id) => HATS.find((h) => h.id === id) || null;

const HAT_KEY = (slot) => (slot === 2 ? 'ruckus_hat2' : 'ruckus_hat');      // slot 2 = the second player in local 2-player
export function savedHat(slot = 1) { try { return hatById(localStorage.getItem(HAT_KEY(slot))); } catch (e) { return null; } }
export function saveHat(hat, slot = 1) { try { hat ? localStorage.setItem(HAT_KEY(slot), hat.id) : localStorage.removeItem(HAT_KEY(slot)); } catch (e) { /* private mode: fine */ } }

/**
 * Which view of the hat to draw for a head turn `yaw` (radians: 0 = side, PI/2 = front, PI = back; negative = turned the other way, so the view is mirrored).
 * Views: side (0), qf (45 deg, front 3/4), front (90), qb (135, back 3/4), back (180).
 */
export function hatView(hat, yaw) {
  const n = ((yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, a = Math.abs(n);   // -PI..PI, and 0..PI
  return { v: hat.views[['side', 'qf', 'front', 'qb', 'back'][Math.round(a / (Math.PI / 4))]], flip: n < 0 };
}

/**
 * Draw `hat` onto `img` (an ImageData) with the head centre at (cx, cy) in image pixels. `scale` = image pixels per hat pixel.
 * ang = head tilt (radians, + = forward / clockwise). pitch = head looks down (+) or up (-). yaw = head turn (see hatView).
 * Each image pixel looks up its hat pixel (nearest), so edges stay hard.
 * Looking up / down: seen from the side the hat tips with the head (pitch adds to the tilt); seen from the front or back it slides on the head instead.
 */
export function stampHat(img, hat, cx, cy, scale, ang, pitch = 0, yaw = 0) {
  const { v, flip } = hatView(hat, yaw), side = Math.abs(Math.cos(yaw)), front = Math.abs(Math.sin(yaw));
  ang = (ang + pitch * 1.2 * side) * 1.15;                              // the hat leans a little more than the head: it reads better at this size
  cy += Math.sin(pitch) * 6 * front * scale;                            // looking down: the hat slides forward = lower on screen
  if (Math.abs(ang) < 0.012) ang = 0;                                   // tiny tilts would only make jagged edges
  const c = Math.cos(ang), s = Math.sin(ang), R = Math.ceil(v.reach * scale) + 1, W = img.width, H = img.height, d = img.data;
  for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(H, Math.ceil(cy + R)); y++) {
    for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(W, Math.ceil(cx + R)); x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = (dx * c + dy * s) / scale;
      const ix = Math.floor(flip ? v.ax - u : u + v.ax), iy = Math.floor((-dx * s + dy * c) / scale + v.ay);
      if (ix < 0 || iy < 0 || ix >= v.w || iy >= v.h) continue;
      const i = (iy * v.w + ix) * 4;
      if (v.px[i + 3] < 128) continue;
      const o = (y * W + x) * 4; d[o] = v.px[i]; d[o + 1] = v.px[i + 1]; d[o + 2] = v.px[i + 2]; d[o + 3] = 255;
    }
  }
}
