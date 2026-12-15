import { GAME_WIDTH, GAME_HEIGHT, BG_COLOR } from './config.js';
import { GameScene } from './scenes/GameScene.js';

// The arena IS the screen. The zoom is a whole number of DEVICE pixels (so every game pixel is an exact block of
// screen pixels) and the game size is whatever that zoom needs to cover the whole screen, so there are no bars.
// The room (walls, ceiling, floor) is built to the game size in GameScene, so nothing outside the arena is ever seen.
const fit = () => {
  const dpr = window.devicePixelRatio || 1, dw = window.innerWidth * dpr, dh = window.innerHeight * dpr;
  const z = Math.max(1, Math.floor(Math.min(dw / GAME_WIDTH, dh / GAME_HEIGHT) + 1e-6));
  return { zoom: z / dpr, w: Math.ceil(dw / z), h: Math.ceil(dh / z) };
};
const f0 = fit();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: f0.w,
  height: f0.h,
  backgroundColor: BG_COLOR,
  pixelArt: true,                 // nearest-neighbour, no smoothing
  roundPixels: true,              // sprites always land on whole pixels
  scale: { mode: Phaser.Scale.NONE, zoom: f0.zoom },
  input: { activePointers: 4 },   // multi-touch: up to 4 fingers at once
  physics: { default: 'arcade', arcade: { gravity: { y: 0 } } },
  scene: [GameScene],
});

const resize = () => { const f = fit(); game.scale.resize(f.w, f.h); game.scale.setZoom(f.zoom); };
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
window.RUCKUS = game; // handy for debugging in the browser console
