import { GAME_WIDTH, GAME_HEIGHT, BG_COLOR } from './config.js';
import { GameScene } from './scenes/GameScene.js';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: BG_COLOR,
  pixelArt: true,                 // crisp pixels, no smoothing
  scale: {
    mode: Phaser.Scale.FIT,       // fit any phone or PC window
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [GameScene],
});
