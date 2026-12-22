// SKYFORGE: loading, the sky (the Moonlit Ruins' picture and moon) and the floating islands
import { PARTS, RARITY, iconOf } from './parts.js';

export const key = (a) => 'sf_' + a;
const UI = ['slot', 'slot_selected', 'confirm', 'invalid', 'rotate', 'more', 'preview_ok', 'preview_bad', 'bet_plus', 'bet_minus', 'bet_chip', ...Object.keys(RARITY).flatMap((r) => ['rarity_' + r, 'card_' + r])];

export function preloadSkyforge(scene) {
  const load = (a) => { if (!scene.textures.exists(key(a))) scene.load.image(key(a), `assets/skyforge/${a}.png`); };
  for (const p of PARTS) { if (p.art) load(p.art); load(iconOf(p)); }
  ['platforms/island', 'platforms/island_small', 'turrets/dart_shot', 'turrets/cannon_ball'].forEach(load); UI.forEach((n) => load('ui/' + n));
}

const SKY_H = 189, HAZE = [0x84507a, 0x70436d, 0x5b355f, 0x462850, 0x321c40, 0x201230];      // under the clouds the haze gets darker and darker: the void
export function buildSky(scene, W, H, gy, isles) {
  const E = 900, top = Math.min(20, gy - 170), add = (o, d) => o.setOrigin(0, 0).setDepth(d);
  add(scene.add.rectangle(-E, top - 900, W + 2 * E, 900, 0x1c1131), -30); add(scene.add.tileSprite(-E, top, W + 2 * E, SKY_H, 'rn_sky'), -29); scene.add.image(Math.round(W * 0.5), top + 46, 'rn_moon').setDepth(-28);
  const y0 = top + SKY_H, step = Math.max(8, Math.ceil((H + 20 - y0) / HAZE.length));
  HAZE.forEach((c, i) => add(scene.add.rectangle(-E, y0 + i * step, W + 2 * E, i === HAZE.length - 1 ? 900 : step, c), -27));
  for (const i of isles) { scene.add.image(i.x, i.y, key(i.w > 72 ? 'platforms/island' : 'platforms/island_small')).setOrigin(0, 0).setDepth(-5); scene.addSolid(i.x, i.y, i.w, 22); }
}
