import { GAME_WIDTH, GAME_HEIGHT, BG_COLOR } from './config.js';
import { GameScene } from './scenes/GameScene.js';

// Whole-number zoom only, so pixels never get uneven. The picture is centred with bars around it.
const bestZoom = () => Math.max(1, Math.floor(Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT)));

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
