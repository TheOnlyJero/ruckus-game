/**
 * Two cameras in a match: `cameras.main` shows the WORLD (it scrolls, zooms and shakes), `scene.uiCam` shows the HUD and never moves.
 * Everything made with `scene.add` belongs to the world. Everything made with `scene.uiAdd` (the same calls: uiAdd.image, uiAdd.graphics...) belongs to the HUD, in screen pixels (scene.view).
 */
export function setupLayers(scene) {
  const main = scene.cameras.main, ui = scene.uiCam = scene.cameras.add(0, 0, scene.scale.width, scene.scale.height).setName('ui');
  const world = (o) => { o.cameraFilter |= ui.id; };
  scene.events.on('addedtoscene', world); scene.events.once('shutdown', () => scene.events.off('addedtoscene', world));
  scene.uiAdd = new Proxy({}, { get: (_, kind) => (...a) => { const o = scene.add[kind](...a); o.cameraFilter = main.id; return o; } });
}
