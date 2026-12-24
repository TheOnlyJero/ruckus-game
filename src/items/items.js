import { ITEM_DATA } from './itemData.js';
import { EXTRA_ITEMS } from '../content/index.js';
import { normalizeItem } from '../content/normalize.js';

/**
 * Items: the secondary attack a fighter carries (like a special move). Data is in itemData.js (made by tools/items/make_items.js).
 * An item has `frames` (what the stickman holds; more than one = it flickers) and `hold` (where the sprite, when held,
 * sits relative to the hand). For now items only show in the lobby: the special button and the moves come later.
 * Pixel size: 1 sprite pixel = 1 game pixel at the in-match size; the big lobby / win-screen renders scale it with the character.
 */
const compileView = (d) => {
  const px = new Uint8ClampedArray(d.w * d.h * 4);
  d.rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const c = d.pal[ch], i = (y * d.w + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
  }));
  return { ...d, px };
};
// behave = which existing behaviour it uses (bomb / molotov / boomerang: how it is thrown, how it hurts); a new item that is only new art uses one of them. moves = its own move names (see bombMoves.js ITEM_MOVES)
export const ITEMS = [...ITEM_DATA, ...EXTRA_ITEMS.map(normalizeItem)].map((d) => ({ id: d.id, name: d.name, kind: d.kind, behave: d.behave || d.id, moves: d.moves || null, backFlip: !!d.backFlip, back: d.back || null, grip: d.grip || 0, muzzle: d.muzzle || null, rot: !!d.rot, tip: d.tip || 0, backLayer: !!d.backLayer, still: !!d.still, baseRot: d.baseRot || 0, handScale: d.handScale || 1, backScale: d.backScale || 1, hudScale: d.hudScale || 1, frames: d.hand.map(compileView), hold: d.hold }));
export const itemById = (id) => ITEMS.find((i) => i.id === id) || null;

const ITEM_KEY = (slot) => (slot === 2 ? 'ruckus_item2' : 'ruckus_item');      // slot 2 = the second player in local 2-player
/** what is saved for this player: the first item until they pick NONE ('none' is remembered too) */
export function savedItem(slot = 1) {
  try { const v = localStorage.getItem(ITEM_KEY(slot)); return v === 'none' ? null : itemById(v) || ITEMS[0]; } catch (e) { return ITEMS[0]; }
}
export function saveItem(item, slot = 1) { try { localStorage.setItem(ITEM_KEY(slot), item ? item.id : 'none'); } catch (e) { /* private mode: fine */ } }

/**
 * Draw one frame of `item` onto `img` (an ImageData) with the centre of its body at (cx, cy) in image pixels. `scale` = image pixels per sprite pixel.
 * behind = only fill pixels that are still empty, so the item shows from behind the fighter (carried on the back).
 * flip = mirror it sideways (an item that is carried the other way round on the back, like a bottle with its neck over the shoulder).
 * Each image pixel looks up its sprite pixel (nearest), so edges stay hard.
 */
/** a picture turned by `angle` radians about its anchor (a sword that follows the arm). Same pixel rules as stampItem: nearest pixel, no blur */
export function stampItemRot(img, item, cx, cy, scale, frame, angle, behind = false) {
  const v = item.frames[frame % item.frames.length], W = img.width, H = img.height, d = img.data, c = Math.cos(angle), s = Math.sin(angle);
  const R = Math.ceil(Math.hypot(Math.max(v.ax, v.w - v.ax), Math.max(v.ay, v.h - v.ay)) * scale) + 1;
  for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(H, Math.ceil(cy + R)); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(W, Math.ceil(cx + R)); x++) {
    const rx = x + 0.5 - cx, ry = y + 0.5 - cy, ix = Math.floor((rx * c + ry * s) / scale + v.ax), iy = Math.floor((-rx * s + ry * c) / scale + v.ay);
    if (ix < 0 || ix >= v.w || iy < 0 || iy >= v.h) continue;
    const i = (iy * v.w + ix) * 4; if (v.px[i + 3] < 128) continue;
    const o = (y * W + x) * 4; if (behind && d[o + 3] > 0) continue;
    d[o] = v.px[i]; d[o + 1] = v.px[i + 1]; d[o + 2] = v.px[i + 2]; d[o + 3] = 255;
  }
}
export function stampItem(img, item, cx, cy, scale, frame = 0, behind = false, flip = false) {
  const v = item.frames[frame % item.frames.length], W = img.width, H = img.height, d = img.data;
  for (let y = Math.max(0, Math.floor(cy - v.ay * scale)); y < Math.min(H, Math.ceil(cy + (v.h - v.ay) * scale)); y++) {
    const iy = Math.floor((y + 0.5 - cy) / scale + v.ay);
    if (iy < 0 || iy >= v.h) continue;
    for (let x = Math.max(0, Math.floor(cx - (flip ? v.w - v.ax : v.ax) * scale)); x < Math.min(W, Math.ceil(cx + (flip ? v.ax : v.w - v.ax) * scale)); x++) {
      const ix = flip ? Math.floor(v.ax - (x + 0.5 - cx) / scale) : Math.floor((x + 0.5 - cx) / scale + v.ax);
      if (ix < 0 || ix >= v.w) continue;
      const i = (iy * v.w + ix) * 4;
      if (v.px[i + 3] < 128) continue;
      const o = (y * W + x) * 4; if (behind && d[o + 3] > 0) continue;
      d[o] = v.px[i]; d[o + 1] = v.px[i + 1]; d[o + 2] = v.px[i + 2]; d[o + 3] = 255;
    }
  }
}
