import { GAME_WIDTH, GAME_HEIGHT, BG_COLOR } from './config.js';
import { GameScene } from './scenes/GameScene.js';
import { LobbyScene } from './scenes/LobbyScene.js';
import { OnlineScene } from './scenes/OnlineScene.js';
import { loadSettings } from './menu/settings.js';

// The arena IS the screen. The zoom is a whole number of DEVICE pixels (so every game pixel is an exact block of
// screen pixels) and the game size is whatever that zoom needs to cover the whole screen, so there are no bars.
// The room (walls, ceiling, floor) is built to the game size in GameScene, so nothing outside the arena is ever seen.
// Landscape only: held upright, the phone shows a "rotate your phone" screen (see style.css) and the game is sized as if it were sideways.
const isPortrait = () => window.innerHeight > window.innerWidth;
const fit = () => {
  const dpr = window.devicePixelRatio || 1, p = isPortrait();
  if (window.RUCKUS && window.RUCKUS.fixedArena) {      // online match: both players get exactly the same arena (480x270), centred on their screen with bars if it does not fill it
    const dw = (p ? window.innerHeight : window.innerWidth) * dpr, dh = (p ? window.innerWidth : window.innerHeight) * dpr;
    const z = Math.max(1, Math.floor(Math.min(dw / GAME_WIDTH, dh / GAME_HEIGHT) + 1e-6));
    return { zoom: z / dpr, w: GAME_WIDTH, h: GAME_HEIGHT };
  }
  const dw = (p ? window.innerHeight : window.innerWidth) * dpr, dh = (p ? window.innerWidth : window.innerHeight) * dpr;
  const z = Math.max(1, Math.floor(Math.min(dw / GAME_WIDTH, dh / GAME_HEIGHT) + 1e-6));
  return { zoom: z / dpr, w: Math.ceil(dw / z / 2) * 2, h: Math.ceil(dh / z / 2) * 2 };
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
  scene: [LobbyScene, GameScene, OnlineScene],      // the lobby comes first; READY starts the match, BACK TO LOBBY on the win screen comes back
  callbacks: { preBoot: (g) => { const { settings, direct } = loadSettings(); g.settings = settings; g.direct = direct; } },      // map + bot chosen in the lobby (or in the address)
});

const resize = () => { if (isPortrait()) return;   // keep the landscape game as it is while the phone is upright
  const f = fit(); game.scale.resize(f.w, f.h); game.scale.setZoom(f.zoom); };
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
window.RUCKUS = game; // handy for debugging in the browser console
game.refit = resize;   // re-measure the arena (used when an online match starts or ends)

// Fullscreen: browsers only allow it from a tap/click/key, so it kicks in on the first one (then locks to landscape where supported).
// iPhone Safari has no fullscreen for web pages: there, "Add to Home Screen" opens the game fullscreen (see the meta tags in index.html).
const goFullscreen = () => {
  const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req || document.fullscreenElement || document.webkitFullscreenElement) return;
  Promise.resolve(req.call(el, { navigationUI: 'hide' }))
    .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}))
    .catch(() => {});
};
['pointerup', 'touchend', 'click', 'keydown'].forEach((ev) => window.addEventListener(ev, goFullscreen, { capture: true }));      // (a touch only counts as a user gesture when the finger lifts)
