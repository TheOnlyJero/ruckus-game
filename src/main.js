import { PauseMenu } from './menu/PauseMenu.js';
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
  if (window.RUCKUS && window.RUCKUS.fixedArena) {      // online match: every player gets exactly the same arena (480x270), as big as fits: it fills the height, with bars only at the sides on a wide phone. (The zoom need not be a whole number here: rounding it down left a frame all round)
    const dw = (p ? window.innerHeight : window.innerWidth) * dpr, dh = (p ? window.innerWidth : window.innerHeight) * dpr;
    // the big level ('wide'): everybody has the same level but his own camera, so the picture may be as wide as the screen: no bars at all. The width is fixed when the match starts (a later change of size only zooms)
    if (window.RUCKUS.fixedArena === 'wide') {
      if (!game.wideW) { const z = Math.min(dw / GAME_WIDTH, dh / GAME_HEIGHT); game.wideW = Math.max(GAME_WIDTH, Math.min(720, Math.ceil(dw / z / 2) * 2)); }
      return { zoom: Math.max(1, Math.min(dw / game.wideW, dh / GAME_HEIGHT)) / dpr, w: game.wideW, h: GAME_HEIGHT };
    }
    const z = Math.max(1, Math.min(dw / GAME_WIDTH, dh / GAME_HEIGHT));
    return { zoom: z / dpr, w: GAME_WIDTH, h: GAME_HEIGHT };
  }
  const dw = (p ? window.innerHeight : window.innerWidth) * dpr, dh = (p ? window.innerWidth : window.innerHeight) * dpr;
  const z = Math.max(1, Math.floor(Math.min(dw / GAME_WIDTH, dh / GAME_HEIGHT) + 1e-6));
  return { zoom: z / dpr, w: Math.ceil(dw / z / 2) * 2, h: Math.ceil(dh / z / 2) * 2 };
};
/** A match keeps the size it started with (game.keepSize, set by GameScene), however the window changes: going in or out of fullscreen only makes the same picture bigger or smaller, with bars where the shape does not match. */
const fitSame = (w, h) => {
  const dpr = window.devicePixelRatio || 1, dw = window.innerWidth * dpr, dh = window.innerHeight * dpr, z = Math.min(dw / w, dh / h), r = Math.round(z);
  return { zoom: (r >= 1 && Math.abs(w * r - dw) <= 2 * r + 1 && h * r - dh <= 2 * r + 1 || r >= 1 && Math.abs(h * r - dh) <= 2 * r + 1 && w * r - dw <= 2 * r + 1 ? r : z) / dpr, w, h };      // (back at the size it started with: the exact whole-number zoom again)
};
const f0 = fit();
// Samsung Internet (a Galaxy S25 Ultra went black on the first tap with the graphics card renderer) draws with the plain 2D canvas renderer instead. ?canvas / ?webgl in the address force one or the other.
// (The 2D renderer cannot flash a fighter white when hit; everything else is the same.)
const q = new URLSearchParams(location.search), useCanvas = q.has('canvas') || (!q.has('webgl') && /SamsungBrowser/i.test(navigator.userAgent));


const game = new Phaser.Game({
  type: useCanvas ? Phaser.CANVAS : Phaser.AUTO,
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
window.__ruckus = game;      // (for tests and the console: the running Phaser game)

// Re-measure the screen. Entering fullscreen makes browsers report a few in-between sizes (sometimes 0, sometimes the old size, with the final one arriving late and without
// another resize event), so: ignore silly sizes, only resize when the size really changed, wait for it to settle, and check again a little later.
let settle = 0;
// does the picture fill the window the way fit() says it should? (a turn of the phone can leave the size right but the zoom wrong, or the other way round, with no event to say so)
const fits = () => {
  const c = game.canvas; if (!c) return true; const r = c.getBoundingClientRect(), tol = 3 + 2 * game.scale.zoom;      // (the size is rounded up to an even number of game pixels, so a few screen pixels of difference are normal)
  if (window.RUCKUS && (window.RUCKUS.fixedArena || window.RUCKUS.keepSize)) return r.width <= window.innerWidth + 3 && r.height <= window.innerHeight + 3 && (r.width > window.innerWidth - tol - 3 || r.height > window.innerHeight - tol);      // (online: fills the height or the width, never bigger than the window)
  return Math.abs(r.width - window.innerWidth) < tol && Math.abs(r.height - window.innerHeight) < tol;
};
const apply = () => {
  if (isPortrait() || window.innerWidth < 200 || window.innerHeight < 120) return;      // upright phone or a half-finished fullscreen switch: keep the game as it is
  const sc = game.scale, f = game.keepSize && !game.fixedArena ? fitSame(sc.width, sc.height) : fit();
  if (f.w === sc.width && f.h === sc.height && Math.abs(f.zoom - sc.zoom) < 1e-6 && fits()) return;
  sc.resize(f.w, f.h); sc.setZoom(f.zoom);
  setTimeout(() => { const c = game.canvas; if (c && (c.clientWidth < 50 || c.clientHeight < 50) && !isPortrait()) location.reload(); }, 600);      // (a canvas that ended up with no size = a black screen: start again)
};
const resize = () => { clearTimeout(settle); settle = setTimeout(apply, 120); };
const resizeSoon = () => { resize(); setTimeout(apply, 450); setTimeout(apply, 1100); };
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resizeSoon);
setInterval(() => { if (document.visibilityState === 'visible' && !isPortrait() && !fits()) apply(); }, 700);      // (it heals itself: after a turn of the phone the picture can be left too big or too small)
document.addEventListener('fullscreenchange', resizeSoon); document.addEventListener('webkitfullscreenchange', resizeSoon);
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
game.pauseMenu = new PauseMenu(game);
window.RUCKUS = game; // handy for debugging in the browser console
game.refit = apply;   // re-measure the arena (used when an online match starts or ends)

// Fullscreen: browsers only allow it from a tap/click/key, so it kicks in on the first one (then locks to landscape where supported).
// iPhone Safari has no fullscreen for web pages: there, "Add to Home Screen" opens the game fullscreen (see the meta tags in index.html).
// If the page already fills the whole screen (a browser's own fullscreen / gaming mode, e.g. Samsung Internet), do nothing: asking again only makes the browser rebuild the page.
const alreadyFull = () => {
  const w = Math.max(screen.width, screen.height), h = Math.min(screen.width, screen.height), iw = Math.max(innerWidth, innerHeight), ih = Math.min(innerWidth, innerHeight);
  return (window.matchMedia && matchMedia('(display-mode: fullscreen)').matches) || (iw >= w - 24 && ih >= h - 24) || /SamsungBrowser/i.test(navigator.userAgent);      // (Samsung Internet has its own fullscreen / gaming mode: asking it again turned the screen black on a Galaxy S25 Ultra)
};
const goFullscreen = () => {
  const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req || document.fullscreenElement || document.webkitFullscreenElement || alreadyFull()) return;
  Promise.resolve(req.call(el, { navigationUI: 'hide' }))
    .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}))
    .catch(() => {});
};
['pointerup', 'touchend', 'click', 'keydown'].forEach((ev) => window.addEventListener(ev, goFullscreen, { capture: true }));      // (a touch only counts as a user gesture when the finger lifts)

// --- never stay black: if drawing stops (the graphics context was lost when the browser switched to fullscreen, or something threw) the page reloads itself (at most 3 times in 20 s) ---
let lastFrame = performance.now();
game.events.on('postrender', () => { lastFrame = performance.now(); });
const recover = (why) => {
  try {
    const now = Date.now(), t = JSON.parse(sessionStorage.getItem('ruckus_reloads') || '[]').filter((x) => now - x < 20000);
    if (t.length >= 3) return; t.push(now); sessionStorage.setItem('ruckus_reloads', JSON.stringify(t));
  } catch (e) { /* no storage: reload once anyway */ }
  console.warn('RUCKUS: reloading (' + why + ')'); location.reload();
};
const grace = () => { lastFrame = performance.now(); };      // turning the phone upright and back stops the drawing for a while: that is not a crash, and a reload would throw the match away
['resize', 'orientationchange', 'pageshow', 'visibilitychange', 'focus'].forEach((ev) => window.addEventListener(ev, grace));
setInterval(() => { if (isPortrait()) { grace(); return; } if (document.visibilityState === 'visible' && performance.now() - lastFrame > 2500) recover('no frames'); }, 1000);
const cv = game.canvas;
if (cv) { cv.addEventListener('webglcontextlost', () => setTimeout(() => { if (performance.now() - lastFrame > 1200) recover('context lost'); }, 1500)); cv.addEventListener('webglcontextrestored', () => setTimeout(() => recover('context restored'), 300)); }

// a small red message at the top when something throws, so a black screen on a phone can be photographed and reported (tap it to hide it)
const showError = (m) => {
  let d = document.getElementById('ruckus-err');
  if (!d) { d = document.createElement('div'); d.id = 'ruckus-err'; d.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:200;background:rgba(120,0,0,.88);color:#fff;font:11px monospace;padding:4px 8px;white-space:pre-wrap;max-height:30%;overflow:hidden'; d.onclick = () => d.remove(); document.body.appendChild(d); }
  d.textContent = String(m).slice(0, 400);
};
window.addEventListener('error', (e) => showError((e.message || 'error') + (e.filename ? '\n' + e.filename.split('/').pop() + ':' + e.lineno : '')));
window.addEventListener('unhandledrejection', (e) => showError('promise: ' + (e.reason && e.reason.message || e.reason)));
