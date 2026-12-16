import { prefs, savePrefs } from './prefs.js';

const CSS = `
#pausebtn{position:fixed;right:8px;top:50%;transform:translateY(-50%);width:34px;height:34px;z-index:20;border:0;border-radius:6px;background:rgba(20,18,36,.55);color:#fff;font:bold 16px monospace;letter-spacing:1px;cursor:pointer;opacity:.55;display:none}
#pausebtn:active{opacity:1}
#pausemenu{position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;background:rgba(12,8,30,.72);font-family:monospace}
#pausemenu .box{width:min(92vw,340px);max-height:94vh;overflow:auto;padding:12px;border-left:4px solid #ffe45a;background:#120a30;box-shadow:0 0 0 2px #1c1248}
#pausemenu h2{margin:0 0 8px;color:#ffd646;font-size:18px;letter-spacing:2px;text-align:center}
#pausemenu p{margin:6px 0;color:#aab0c4;font-size:11px;text-align:center}
#pausemenu button,#editbar button{display:block;width:100%;margin:5px 0;padding:9px 6px;border:0;border-bottom:3px solid #6a58b0;background:#cdb9ff;color:#18103a;font:bold 13px monospace;letter-spacing:1px;cursor:pointer;-webkit-tap-highlight-color:transparent}
#pausemenu button:active,#editbar button:active{transform:translateY(2px);border-bottom-width:1px}
#pausemenu button.hot{background:#ffec28;border-bottom-color:#a88a00}
#pausemenu button.bad{background:#ff9a8a;border-bottom-color:#a04436}
@media (max-height:430px){#pausemenu .box{width:min(96vw,560px);padding:8px 10px;display:grid;grid-template-columns:1fr 1fr;column-gap:10px;row-gap:0}#pausemenu h2,#pausemenu p{grid-column:1/-1;margin:0 0 4px}#pausemenu h2{font-size:15px}#pausemenu button{margin:3px 0;padding:7px 4px;font-size:12px}}
#editbar{position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:30;display:none;gap:6px;font-family:monospace;color:#fff;align-items:center;background:rgba(18,10,48,.88);padding:6px 8px;border-radius:6px}
#editbar span{font-size:11px;white-space:nowrap}
#editbar button{width:auto;margin:0;padding:6px 10px;font-size:12px}
`;
const SIZES = [0.8, 0.9, 1, 1.15, 1.3];
const cycle = (list, v, d = 1) => list[(list.indexOf(v) + d + list.length) % list.length];
const LEVEL = { full: 'FULL', low: 'LOW', off: 'OFF' };

/**
 * The pause menu and the settings, as a page overlay (so it works the same on a phone and on a PC): a small II button at the right edge, or Esc / P.
 * Offline it pauses the game; online the match carries on behind it (the others are still fighting). Every choice is saved (src/menu/prefs.js).
 * Made once for the page; each match calls attach(scene) / detach().
 */
export class PauseMenu {
  constructor(game) {
    this.game = game; this.scene = null; this.isOpen = false; this.confirm = false;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.btn = this.el('button', { id: 'pausebtn', type: 'button', tabIndex: -1, textContent: 'II', ariaLabel: 'Pause' }); this.btn.addEventListener('click', () => this.toggle());
    this.menu = this.el('div', { id: 'pausemenu' }); this.menu.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.bar = this.el('div', { id: 'editbar' });
    window.addEventListener('keydown', (e) => { if (this.scene && !e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); this.toggle(); } });
  }
  el(tag, props) { const e = document.createElement(tag); Object.assign(e, props); document.body.appendChild(e); return e; }

  attach(scene) { this.scene = scene; this.btn.style.display = 'block'; this.close(true); }
  detach() { if (this.isOpen) this.close(true); this.scene = null; this.btn.style.display = 'none'; this.menu.style.display = 'none'; this.bar.style.display = 'none'; const t = this.game.touch; if (t && t.edit) t.setEdit(false); }
  toggle() { this.isOpen ? this.close() : this.open(); }
  open() {
    if (!this.scene || this.isOpen || (this.scene.match && this.scene.match.state === 'over')) return;
    this.isOpen = true; this.confirm = false; this.scene.pauseGame(true); this.render(); this.menu.style.display = 'flex'; this.btn.style.display = 'none';
    const t = this.game.touch; if (t) t.releaseAll();
  }
  close(quiet = false) {
    this.isOpen = false; this.menu.style.display = 'none'; if (this.scene) { this.btn.style.display = 'block'; if (!quiet) this.scene.pauseGame(false); else this.scene.pauseGame(false); }
  }

  render() {
    const m = this.menu, sfx = this.game.sfx, online = !!this.scene.netSession, t = this.game.touch;
    m.innerHTML = '';
    const box = document.createElement('div'); box.className = 'box'; m.appendChild(box);
    const h = document.createElement('h2'); h.textContent = 'PAUSED'; box.appendChild(h);
    if (online) { const p = document.createElement('p'); p.textContent = 'ONLINE: THE MATCH KEEPS RUNNING'; box.appendChild(p); }
    const row = (label, value, fn, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.textContent = value === undefined ? label : `${label}: ${value}`; if (cls) b.className = cls; b.addEventListener('click', () => { fn(); b.blur(); }); box.appendChild(b); return b; };
    row('RESUME', undefined, () => this.close(), 'hot');
    row('SOUND', sfx && sfx.muted ? 'OFF' : 'ON', () => { if (sfx) sfx.setMuted(!sfx.muted); this.render(); });
    row('VIBRATION', prefs.haptics ? 'ON' : 'OFF', () => { prefs.haptics = !prefs.haptics; savePrefs(); if (prefs.haptics && navigator.vibrate) navigator.vibrate(30); this.render(); });
    row('SCREEN SHAKE', LEVEL[prefs.shake], () => { prefs.shake = cycle(['full', 'low', 'off'], prefs.shake); savePrefs(); this.render(); });
    row('FLASHES', LEVEL[prefs.flash], () => { prefs.flash = cycle(['full', 'low', 'off'], prefs.flash); savePrefs(); this.render(); });
    row('LEFT-HANDED', prefs.left ? 'ON' : 'OFF', () => { prefs.left = !prefs.left; prefs.offs = {}; savePrefs(); if (t) t.layout(); this.render(); });
    row('BUTTON SIZE', `${Math.round((prefs.size || 1) * 100)}%`, () => { prefs.size = cycle(SIZES, SIZES.includes(prefs.size) ? prefs.size : 1); savePrefs(); if (t) t.layout(); this.render(); });
    row('MOVE BUTTONS', undefined, () => this.edit());
    if (!online || this.scene.netSession.host) row('ITEM EACH LIFE', prefs.itemMode === 'random' ? 'RANDOM' : 'KEEP', () => { prefs.itemMode = prefs.itemMode === 'random' ? 'keep' : 'random'; savePrefs(); this.scene.itemRandom = prefs.itemMode === 'random'; this.render(); });
    row(this.confirm ? 'TAP AGAIN TO QUIT' : 'QUIT TO LOBBY', undefined, () => { if (!this.confirm) { this.confirm = true; this.render(); return; } this.close(true); this.scene.quitMatch(); }, 'bad');
  }

  /** the button editor: the menu steps aside, the controls get rings and can be dragged */
  edit() {
    const t = this.game.touch; if (!t) return;
    this.menu.style.display = 'none'; t.show(true); t.setEdit(true);
    const bar = this.bar; bar.innerHTML = ''; bar.style.display = 'flex';
    const s = document.createElement('span'); s.textContent = 'DRAG THE BUTTONS'; bar.appendChild(s);
    for (const [label, fn] of [['RESET', () => t.resetLayout()], ['DONE', () => { t.setEdit(false); bar.style.display = 'none'; this.render(); this.menu.style.display = 'flex'; }]]) { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.textContent = label; b.addEventListener('click', fn); bar.appendChild(b); }
  }
}
