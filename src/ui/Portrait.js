import { StickmanRenderer, solvePose } from '../character/Rig.js';
import { pose, YAW } from '../character/Poses.js';
import { CHARACTER } from '../config.js';
import { SKINS, CHARACTERS } from '../character/characters.js';
import { hatById } from '../cosmetics/hats.js';
import { itemById } from '../items/items.js';

/**
 * A small picture of a player: his colour, hat, item and fighter, standing in a relaxed pose. Used by the room lobby (src/scenes/OnlineScene.js).
 * Makes (or remakes) the canvas texture `key` and returns it. pl = { skin, hat, item, character } (what a player sends when he joins).
 */
export function portrait(scene, key, pl) {
  const F = CHARACTER.frame, ch = CHARACTERS[pl.character] || CHARACTERS.stick;
  const rend = new StickmanRenderer({ size: F, scale: CHARACTER.scale * (ch.size || 1), shape: ch.shape, feetRow: CHARACTER.feetRow, K: 3, thick: CHARACTER.thick, headMul: CHARACTER.headMul, cover: CHARACTER.cover, colors: SKINS[pl.skin] || SKINS[0], hat: hatById(pl.hat), item: itemById(pl.item) || null });
  if (ch.wings) rend.wing = { open: 0.3 };
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, F, F);
  tex.context.putImageData(rend.render(solvePose(pose({ headYaw: YAW.qf, lean: 0.03, leg: [[0.12, 0.1], [-0.1, 0.1]], arm: [[0.25, 0.35], [-0.15, 0.3]] }))), 0, 0); tex.refresh();
  return key;
}
