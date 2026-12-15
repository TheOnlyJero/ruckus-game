import { HAT_DATA } from './hatData.js';

/**
 * Cosmetics: hats. A hat is a small pixel sprite (data in hatData.js, made by tools/cosmetics/make_hats.js from the reference art) that is
 * stamped onto the head by the stickman renderer on every frame, so it follows the head through every pose (lean, hit-stun, victory dance)
 * and is flipped, flashed and tinted with the fighter for free. A hat never changes how you play.
 * Pixel size: 1 hat pixel = 1 game pixel at the in-match size (the head is 10 px wide); the big lobby / win-screen renders scale it with the character.
 */
export const RARITY_COLOR = { COMMON: [244, 246, 250], RARE: [120, 200, 255], EPIC: [210, 130, 255], LEGENDARY: [255, 176, 48] };

/** the data turned into RGBA pixels once */
const compile = (d) => {
  const px = new Uint8ClampedArray(d.w * d.h * 4);
  d.rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const c = d.pal[ch], i = (y * d.w + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
  }));
  // the farthest corner from the anchor (how far from the head centre this hat reaches)
  const reach = Math.ceil(Math.max(...[[0, 0], [d.w, 0], [0, d.h], [d.w, d.h]].map(([x, y]) => Math.hypot(x - d.ax, y - d.ay))));
  return { ...d, px, reach };
};
export const HATS = HAT_DATA.map(compile);
export const hatById = (id) => HATS.find((h) => h.id === id) || null;

const KEY = 'ruckus_hat';
export function savedHat() { try { return hatById(localStorage.getItem(KEY)); } catch (e) { return null; } }
export function saveHat(hat) { try { hat ? localStorage.setItem(KEY, hat.id) : localStorage.removeItem(KEY); } catch (e) { /* private mode: fine */ } }

/**
 * Draw `hat` onto `img` (an ImageData) with the head centre at (cx, cy) in image pixels. `scale` = image pixels per hat pixel,
 * `ang` = how far the head is tilted (radians, + = forward / clockwise). Each image pixel looks up its hat pixel (nearest), so edges stay hard.
 */
export function stampHat(img, hat, cx, cy, scale, ang) {
  if (Math.abs(ang) < 0.07) ang = 0;                                   // tiny tilts would only make jagged edges
  const c = Math.cos(ang), s = Math.sin(ang), R = Math.ceil(hat.reach * scale) + 1, W = img.width, H = img.height, d = img.data;
  for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(H, Math.ceil(cy + R)); y++) {
    for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(W, Math.ceil(cx + R)); x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const ix = Math.floor((dx * c + dy * s) / scale + hat.ax), iy = Math.floor((-dx * s + dy * c) / scale + hat.ay);
      if (ix < 0 || iy < 0 || ix >= hat.w || iy >= hat.h) continue;
      const i = (iy * hat.w + ix) * 4;
      if (hat.px[i + 3] < 128) continue;
      const o = (y * W + x) * 4; d[o] = hat.px[i]; d[o + 1] = hat.px[i + 1]; d[o + 2] = hat.px[i + 2]; d[o + 3] = 255;
    }
  }
}
