// SKYFORGE: loading, the sky (the Moonlit Ruins' picture and moon) and the floating islands
import { PARTS, RARITY, iconOf } from './parts.js';

export const key = (a) => 'sf_' + a;
const UI = ['slot', 'slot_selected', 'confirm', 'invalid', 'rotate', 'more', 'map', 'preview_ok', 'preview_bad', 'bet_plus', 'bet_minus', 'bet_chip', 'card_back', ...Object.keys(RARITY).flatMap((r) => ['rarity_' + r, 'card_' + r])];

export function preloadSkyforge(scene) {
  const load = (a) => { if (!scene.textures.exists(key(a))) scene.load.image(key(a), `assets/skyforge/${a}.png`); };
  for (const p of PARTS) { if (p.art) load(p.art); load(iconOf(p)); }
  ['platforms/island', 'turrets/dart_shot', 'turrets/cannon_ball', 'turrets/bubble_shot', 'turrets/ice_shot', 'turrets/hook', 'turrets/echo_rang', 'turrets/chicken', 'traps/bear_shut', 'sabotage/fogbank'].forEach(load); UI.forEach((n) => load('ui/' + n));
}

const SKY_H = 189, E = 1600, DEEP = 0x935884;      // DEEP: the colour the sky picture ends on. It simply goes on, all the way down
/** faint wisps in tones the clouds already have, so the haze under the clouds is not one flat sheet. Thinner and thinner further down */
function wisps(scene) {
  const k = 'sf_wisps', W = 672, H = 240; if (scene.textures.exists(k)) return k;
  const t = scene.textures.createCanvas(k, W, H), c = t.getContext(); let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#935884'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) {
    const y = Math.floor(6 + (H - 30) * r() ** 1.5), x = Math.floor(r() * W), w = 30 + Math.floor(r() * 80), rows = 2 + Math.floor(r() * 4); c.fillStyle = r() < 0.55 ? '#9b608b' : '#8b517d';
    for (let q = 0; q < rows; q++) { const a = Math.floor(w * (0.1 + 0.16 * Math.abs(q - rows / 2) + 0.12 * r())), l = w - 2 * a; for (const o of [0, -W]) c.fillRect(x + a + o, y + q, l, 1); }
  }
  t.refresh(); return k;
}
/** only the clouds of the sky picture (they are redder than the night behind them), to lie in front of the moon */
export function cloudsOf(scene) {
  const k = 'rn_clouds'; if (scene.textures.exists(k)) return k; const src = scene.textures.get('rn_sky').getSourceImage(), w = src.width, h = src.height, t = scene.textures.createCanvas(k, w, h), c = t.getContext();
  c.drawImage(src, 0, 0); const im = c.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) if (i / 4 / w < 66 || d[i] < d[i + 2]) d[i + 3] = 0;
  c.putImageData(im, 0, 0); t.refresh(); return k;
}
/** the sky, the islands. The sky moves less than the ground when the camera scrolls (like the Ruins) */
export function buildSky(scene, W, H, gy, map) {
  const top = Math.min(20, gy - 170), far = (o, d, f) => o.setOrigin(0, 0).setDepth(d).setScrollFactor(f, 1);
  far(scene.add.rectangle(-E, top - 2400, W + 2 * E, 2400, 0x1c1131), -30, 1); far(scene.add.rectangle(-E, top + SKY_H - 1, W + 2 * E, 3000, DEEP), -30, 1);
  far(scene.add.tileSprite(-E, top, W + 2 * E, SKY_H, 'rn_sky'), -29, 0.12); far(scene.add.tileSprite(-E, top + SKY_H, W + 2 * E, 240, wisps(scene)), -29, 0.3); scene.add.image(Math.round(scene.view.w / 2), top + 72, 'rn_moon').setDepth(-28).setScrollFactor(0.03, 1);
  far(scene.add.tileSprite(-E, top, W + 2 * E, SKY_H, cloudsOf(scene)), -27, 0.12);      // the moon stands behind the clouds
  for (const i of map.isles) { scene.add.image(i.x, i.y, key('platforms/island')).setOrigin(0, 0).setDepth(-5); scene.addSolid(i.x, i.y, i.w, 22); }
}
