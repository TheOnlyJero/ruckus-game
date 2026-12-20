// Stages are drawn at exactly the screen's size, but the camera pans and zooms past the edges (a KO off the side, a launch off the top),
// so everything that is drawn is continued well past the blast zones. Nothing here ever shows the default background colour.

export const EXT_TILES = 24;                                 // chamber: how many 24px tiles the room continues in every direction (576px)
const EXT_V = 700;                                           // painted stages: how far the top / bottom strip continues

/**
 * Continue a painted stage canvas (already added to the scene as `key`) past its edges: the picture is mirrored to the left and right
 * (so mountains and pillars simply carry on), the top row is stretched upward (sky) and the bottom row downward (ground).
 * Returns the images it made so the caller can hide or move them.
 */
export function extendPainted(scene, key, W, H, depth) {
  const src = scene.textures.get(key).getSourceImage();
  const wk = key + '_wide';
  if (scene.textures.exists(wk)) scene.textures.remove(wk);
  const wide = scene.textures.createCanvas(wk, W * 3, H), ctx = wide.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, W, 0);
  for (const x of [0, 2 * W]) { ctx.save(); ctx.translate(x + W, 0); ctx.scale(-1, 1); ctx.drawImage(src, 0, 0); ctx.restore(); }   // the mirrors
  wide.refresh();
  wide.add('top', 0, 0, 0, W * 3, 1);
  // below the picture: the average colour of its bottom rows (a stretched row would turn every rock and pillar foot into a long stripe)
  let r = 0, g = 0, bl = 0, n = 0; const px = ctx.getImageData(W, H - 10, W, 10).data;
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) { r += px[i]; g += px[i + 1]; bl += px[i + 2]; n++; }
  const out = [
    scene.add.image(-W, 0, wk, '__BASE').setOrigin(0, 0).setDepth(depth),
    scene.add.image(-W, -EXT_V, wk, 'top').setOrigin(0, 0).setDepth(depth).setDisplaySize(W * 3, EXT_V),
  ];
  if (n) out.push(scene.add.rectangle(-W, H - 1, W * 3, EXT_V, (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(bl / n)).setOrigin(0, 0).setDepth(depth));
  return out;
}

/** Chamber: the white wall tiles and the floor tiles keep going in all four directions, on the same 24px grid so the seams line up. */
export function extendChamber(scene, W, gy, FLOOR_H, T, INK) {
  const E = EXT_TILES * T;
  const back = scene.add.tileSprite(-E, -E, W + 2 * E, gy + E, 'wall_tile').setOrigin(0, 0).setDepth(-20);
  back.tilePositionY = ((-gy % T) + T) % T;                                   // E is a whole number of tiles, so the seams still land on y = gy + 24k
  scene.add.tileSprite(-E, gy, W + 2 * E, FLOOR_H + E, 'ground_tile').setOrigin(0, 0).setDepth(-5);
  scene.add.rectangle(-E, gy - 2, W + 2 * E, 2, INK).setOrigin(0, 0).setDepth(-4);
}
