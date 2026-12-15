import { GAME_WIDTH, GAME_HEIGHT, BG_COLOR } from './config.js';
import { GameScene } from './scenes/GameScene.js';

// Whole-number zoom in DEVICE pixels, so every game pixel is an exact block of screen pixels.
// (Phones have 2-3 screen pixels per CSS pixel, so zoom 4 on a 3x phone = 1.33 CSS px per game pixel, still perfectly even.)
const bestZoom = () => {
  const dpr = window.devicePixelRatio || 1;
  const whole = Math.max(1, Math.floor(Math.min((window.innerWidth * dpr) / GAME_WIDTH, (window.innerHeight * dpr) / GAME_HEIGHT) + 1e-6));
  return whole / dpr;
};

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: BG_COLOR,
  pixelArt: true,                 // nearest-neighbour, no smoothing
  roundPixels: true,              // sprites always land on whole pixels
  scale: { mode: Phaser.Scale.NONE, zoom: bestZoom() },
  input: { activePointers: 4 },   // multi-touch: up to 4 fingers at once
  physics: { default: 'arcade', arcade: { gravity: { y: 0 } } },
  scene: [GameScene],
});

const resize = () => game.scale.setZoom(bestZoom());
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
window.RUCKUS = game; // handy for debugging in the browser console
