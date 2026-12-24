import { seedCode } from '../wild/seed.js';
import { prefs, savePrefs } from './prefs.js';
import { isPC } from '../input/device.js';
import { ACTIONS, binds, setBind, resetBinds, bindName } from '../input/KeyboardControls.js';

const CSS = `
#pausebtn{position:fixed;right:8px;top:50%;transform:translateY(-50%);width:34px;height:34px;z-index:20;border:0;border-radius:6px;background:rgba(20,18,36,.55);color:#fff;font:bold 16px monospace;letter-spacing:1px;cursor:pointer;opacity:.55;display:none}
#pausebtn:active{opacity:1}
#pausemenu{position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;background:rgba(10,6,24,.8);font-family:monospace;-webkit-tap-highlight-color:transparent}
#pausemenu .box{width:min(92vw,440px);max-height:94vh;overflow:auto;padding:12px 14px 14px;border-left:4px solid #00b4ff;background:#08060a;box-shadow:0 0 0 2px #08060a}
#pausemenu h2{margin:0;color:#00b4ff;font-size:18px;letter-spacing:2px;text-align:center}
#pausemenu p{margin:6px 0 0;color:#aab0c4;font-size:11px;text-align:center}
#pausemenu button,#editbar button{display:block;width:100%;margin:5px 0;padding:9px 6px;border:0;border-bottom:3px solid #222028;background:#ffffff;color:#08060a;font:bold 13px monospace;letter-spacing:1px;cursor:pointer;-webkit-tap-highlight-color:transparent}
#pausemenu button:active,#editbar button:active{transform:translateY(2px);border-bottom-width:1px}
#pausemenu button.hot{background:#00b4ff;border-bottom-color:#00b4ff}
#pausemenu button.bad{background:#ff9a8a;border-bottom-color:#a04436}
#pausemenu .main{display:grid;grid-template-columns:1fr;gap:0;margin-top:8px}
#pausemenu .head{display:flex;align-items:center;gap:8px;margin-bottom:8px}
#pausemenu .head h2{flex:1}
#pausemenu .head button{width:auto;flex:none;margin:0;padding:6px 10px;font-size:12px}
#pausemenu .head i{flex:none;width:58px}
#pausemenu .tabs{display:flex;gap:6px;margin-bottom:8px}
#pausemenu .tabs button{flex:1;margin:0;padding:8px 2px;font-size:12px;background:#222028;border-bottom-color:#08060a;color:#d9ccff}
#pausemenu .tabs button.on{background:#00b4ff;border-bottom-color:#00b4ff;color:#08060a}
#pausemenu .rows{display:grid;grid-template-columns:1fr;gap:6px}
#pausemenu button.row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0;padding:8px 8px 8px 10px;text-align:left}
#pausemenu .row .l{display:block;font-size:13px;line-height:1.15}
#pausemenu .row small{display:block;margin-top:3px;font-size:10px;font-weight:normal;letter-spacing:0;color:#222028}
#pausemenu .row .v{flex:none;min-width:58px;padding:5px 8px;background:#08060a;color:#00b4ff;font-size:12px;text-align:center}
#pausemenu .row .v.on{background:#00b4ff;color:#08060a}
#pausemenu button.row.dis{background:#222028;border-bottom-color:#222028;color:#cfc6ee;cursor:default}
#pausemenu .row.dis small{color:#ffffff}
#pausemenu .row.dis .v{background:#222028;color:#cfc6ee}
@media (max-height:430px){
#pausemenu .box{width:min(94vw,500px);padding:8px 10px 10px}
#pausemenu h2{font-size:15px}
#pausemenu .main{grid-template-columns:1fr 1fr;column-gap:10px;margin-top:6px}
#pausemenu .main button{margin:3px 0;padding:8px 4px;font-size:12px}
#pausemenu .head{margin-bottom:6px}
#pausemenu .tabs{margin-bottom:6px}
#pausemenu .tabs button{padding:6px 2px;font-size:11px}
#pausemenu .rows{gap:4px}
#pausemenu button.row{padding:6px 8px}
#pausemenu .row small{display:none}
#pausemenu .row .v{padding:4px 7px;font-size:11px}
}
#editbar{position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:30;display:none;gap:6px;font-family:monospace;color:#fff;align-items:center;background:rgba(18,10,48,.88);padding:6px 8px;border-radius:6px}
#editbar span{font-size:11px;white-space:nowrap}
#editbar button{width:auto;margin:0;padding:6px 10px;font-size:12px}
`;
const SIZES = [0.8, 0.9, 1, 1.15, 1.3];
const cycle = (list, v, d = 1) => list[(list.indexOf(v) + d + list.length) % list.length];
const LEVEL = { full: 'FULL', low: 'LOW', off: 'OFF' };
const VOLUMES = [0.25, 0.5, 0.75, 1];
const TABS = ['CONTROLS', 'SOUND & FX', 'MATCH'];

/**
 * The pause menu and the settings, as a page overlay (so it works the same on a phone and on a PC): a small II button at the right edge, or Esc / P.
 * Two screens: PAUSED (resume, settings, move buttons, quit) and SETTINGS with tabs (CONTROLS, SOUND & FX, MATCH). The lobby opens the same settings screen (openSettings).
 * Offline it pauses the game; online the match carries on behind it (the others are still fighting). Every choice is saved (src/menu/prefs.js).
 * Made once for the page; each match calls attach(scene) / detach().
 */
export class PauseMenu {
  constructor(game) {
    this.game = game; this.scene = null; this.isOpen = false; this.confirm = false; this.view = 'main'; this.tab = 0; this.editing = false;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.btn = this.el('button', { id: 'pausebtn', type: 'button', tabIndex: -1, textContent: 'II', ariaLabel: 'Pause' }); this.btn.addEventListener('click', () => this.toggle());
    this.menu = this.el('div', { id: 'pausemenu' }); this.menu.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.bar = this.el('div', { id: 'editbar' });
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const esc = e.code === 'Escape', p = e.code === 'KeyP' && this.scene;
      if (!esc && !p) return;
      if (this.editing) { if (esc) { e.preventDefault(); this.doneEditing(); } return; }
      if (this.isOpen) { e.preventDefault(); if (esc && this.view === 'settings' && this.scene) this.go('main'); else this.close(); }      // Esc in the settings goes back to PAUSED first
      else if (this.scene) { e.preventDefault(); this.open(); }
    });
  }
  el(tag, props) { const e = document.createElement(tag); Object.assign(e, props); document.body.appendChild(e); return e; }

  attach(scene) { this.scene = scene; this.btn.style.display = 'block'; this.close(true); }
  detach() { if (this.isOpen) this.close(true); this.scene = null; this.btn.style.display = 'none'; this.menu.style.display = 'none'; this.bar.style.display = 'none'; this.editing = false; const t = this.game.touch; if (t && t.edit) t.setEdit(false); }
  toggle() { this.isOpen ? this.close() : this.open(); }
  open() {
    if (!this.scene || this.isOpen || (this.scene.match && (this.scene.match.state === 'over' || this.scene.match.state === 'finish'))) return;
    this.isOpen = true; this.confirm = false; this.view = 'main'; this.scene.pauseGame(true); this.render(); this.menu.style.display = 'flex'; this.btn.style.display = 'none';
    const t = this.game.touch; if (t) t.releaseAll();
  }
  /** the settings on their own (from the lobby), or straight onto the settings screen in a match */
  openSettings() {
    if (this.isOpen) return;
    if (this.scene) { this.open(); if (this.isOpen) this.go('settings'); return; }
    this.isOpen = true; this.confirm = false; this.view = 'settings'; this.render(); this.menu.style.display = 'flex';
  }
  close(quiet = false) {
    this.isOpen = false; this.menu.style.display = 'none'; this.view = 'main';
    if (this.scene) { this.btn.style.display = 'block'; this.scene.pauseGame(false); }
  }
  go(view) { this.view = view; this.confirm = false; this.render(); }

  render() {
    const m = this.menu, online = !!(this.scene && this.scene.netSession);
    m.innerHTML = '';
    const box = document.createElement('div'); box.className = 'box'; m.appendChild(box);
    const add = (parent, tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; parent.appendChild(e); return e; };
    const btn = (parent, label, fn, cls = '') => { const b = add(parent, 'button', cls, label); b.type = 'button'; b.tabIndex = -1; b.addEventListener('click', () => { fn(); b.blur(); }); return b; };
    if (this.view === 'main') {
      add(box, 'h2', '', 'PAUSED');
      if (online) add(box, 'p', '', 'ONLINE: THE MATCH KEEPS RUNNING');
      const g = add(box, 'div', 'main');
      btn(g, 'RESUME', () => this.close(), 'hot');
      btn(g, 'SETTINGS', () => this.go('settings'));
      if (!isPC()) btn(g, 'MOVE BUTTONS', () => this.edit());
      btn(g, this.confirm ? 'TAP AGAIN TO QUIT' : 'QUIT TO LOBBY', () => { if (!this.confirm) { this.confirm = true; this.render(); return; } this.close(true); this.scene.quitMatch(); }, 'bad');
      return;
    }
    // ---- settings: < BACK | SETTINGS, the tabs, then the rows of the open tab ----
    const head = add(box, 'div', 'head');
    btn(head, this.scene ? 'BACK' : 'CLOSE', () => (this.scene ? this.go('main') : this.close()));
    add(head, 'h2', '', 'SETTINGS'); add(head, 'i');
    const tabs = add(box, 'div', 'tabs');
    TABS.forEach((name, i) => btn(tabs, name, () => { this.tab = i; this.render(); }, i === this.tab ? 'on' : ''));
    const rows = add(box, 'div', 'rows'), t = this.game.touch, sfx = this.game.sfx;
    // a row: the name and a short line about it on the left, its value on the right. `fn` changes it. dis = shown but locked (why is in `value`)
    const row = (label, hint, value, fn, { on = false, dis = false } = {}) => {
      const b = add(rows, 'button', dis ? 'row dis' : 'row'); b.type = 'button'; b.tabIndex = -1;
      const l = add(b, 'span', 'l', label); add(l, 'small', '', hint); add(b, 'b', on ? 'v on' : 'v', value);
      if (!dis) b.addEventListener('click', () => { fn(); b.blur(); });
    };
    if (this.tab === 0 && isPC()) {      // on a computer: the keys and mouse buttons, each one rebindable (click a row, then press the key or mouse button you want)
      for (const [a, name] of ACTIONS) {
        const waiting = this.capturing === a;
        row(name, a === 'left' || a === 'right' || a === 'up' || a === 'down' ? 'THE ARROW KEYS WORK TOO' : 'CLICK, THEN PRESS A KEY OR MOUSE BUTTON', waiting ? 'PRESS...' : bindName(binds[a]), () => this.capture(a), { on: waiting });
      }
      row('RESET CONTROLS', 'BACK TO THE STANDARD KEYS', 'RESET', () => { resetBinds(); this.render(); });
    } else if (this.tab === 0) {
      row('LEFT-HANDED', 'MIRROR THE CONTROLS', prefs.left ? 'ON' : 'OFF', () => { prefs.left = !prefs.left; prefs.offs = {}; savePrefs(); if (t) t.layout(); this.render(); }, { on: prefs.left });
      row('BUTTON SIZE', 'HOW BIG THE TOUCH BUTTONS ARE', `${Math.round((prefs.size || 1) * 100)}%`, () => { prefs.size = cycle(SIZES, SIZES.includes(prefs.size) ? prefs.size : 1); savePrefs(); if (t) t.layout(); this.render(); });
      if (this.scene) row('MOVE BUTTONS', 'DRAG THEM WHERE YOUR THUMBS LIKE', 'EDIT', () => this.edit());
      else row('MOVE BUTTONS', 'DRAG THEM WHERE YOUR THUMBS LIKE', 'IN A MATCH', () => {}, { dis: true });
    } else if (this.tab === 1) {
      row('SOUND', 'ALL THE GAME SOUNDS (M KEY ON PC)', sfx && sfx.muted ? 'OFF' : 'ON', () => { if (sfx) sfx.setMuted(!sfx.muted); this.render(); }, { on: !(sfx && sfx.muted) });
      const vol = sfx && typeof sfx.volume === 'number' ? sfx.volume : 0.7;
      row('VOLUME', 'HOW LOUD THE SOUNDS ARE', `${Math.round(vol * 100)}%`, () => { if (sfx) sfx.setVolume(VOLUMES.find((x) => x > vol + 0.01) || VOLUMES[0]); this.render(); });
      row('MUSIC', 'MADE UP LIVE FOR EVERY FIGHT', { off: 'OFF', on: 'ON', loud: 'LOUD' }[prefs.music] || 'ON', () => { prefs.music = cycle(['on', 'loud', 'off'], prefs.music); savePrefs(); this.render(); }, { on: prefs.music !== 'off' });
      row('ANNOUNCER', 'A VOICE THAT SHOUTS ABOUT IT', prefs.voice === 'off' ? 'OFF' : 'ON', () => { prefs.voice = prefs.voice === 'off' ? 'on' : 'off'; savePrefs(); this.render(); }, { on: prefs.voice !== 'off' });
      row('VIBRATION', 'BUZZ WHEN YOU GET HIT', prefs.haptics ? 'ON' : 'OFF', () => { prefs.haptics = !prefs.haptics; savePrefs(); if (prefs.haptics && navigator.vibrate) navigator.vibrate(30); this.render(); }, { on: prefs.haptics });
      row('SCREEN SHAKE', 'HOW MUCH THE SCREEN SHAKES', LEVEL[prefs.shake], () => { prefs.shake = cycle(['full', 'low', 'off'], prefs.shake); savePrefs(); this.render(); });
      row('FLASHES', 'BRIGHT FLASHES ON BIG HITS', LEVEL[prefs.flash], () => { prefs.flash = cycle(['full', 'low', 'off'], prefs.flash); savePrefs(); this.render(); });
    } else {
      const guest = online && !this.scene.netSession.host, wd = this.scene && this.scene.wildWorld && !online ? seedCode(this.scene.wildWorld.g.seed) : '';
      row('CHAOS', 'MONSTERS, GHOSTS, CLASHES, STRANGE RULES', prefs.chaos === 'calm' ? 'CALM' : 'FULL', () => { prefs.chaos = prefs.chaos === 'calm' ? 'full' : 'calm'; savePrefs(); this.render(); }, { on: prefs.chaos !== 'calm' });
      row('PET', 'YOUR CREATURE FOLLOWS YOU', prefs.pet === 'off' ? 'OFF' : 'ON', () => { prefs.pet = prefs.pet === 'off' ? 'on' : 'off'; savePrefs(); this.render(); }, { on: prefs.pet !== 'off' });
      if (wd) row('SHARE THIS WORLD', 'COPIES A LINK TO WORLD ' + wd, this.copied === wd ? 'COPIED' : 'COPY', () => { const u = `${location.origin}${location.pathname}?world=${wd}`; if (navigator.share && !isPC()) navigator.share({ title: 'RUCKUS WORLD ' + wd, url: u }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(u).catch(() => {}); this.copied = wd; this.render(); });
      if (guest) row('ITEM EACH LIFE', 'THE HOST CHOOSES THIS', 'HOST ONLY', () => {}, { dis: true });
      else row('ITEM EACH LIFE', 'KEEP YOURS, OR GET A RANDOM ONE', prefs.itemMode === 'random' ? 'RANDOM' : 'KEEP', () => { prefs.itemMode = prefs.itemMode === 'random' ? 'keep' : 'random'; savePrefs(); if (this.scene) this.scene.itemRandom = prefs.itemMode === 'random'; this.render(); });
    }
  }

  /** wait for the next key or mouse button and make it the control for `action` (Esc = never mind) */
  capture(a) {
    if (this.capturing) return;
    this.capturing = a; this.render();
    const done = (code) => {
      window.removeEventListener('keydown', onKey, true); window.removeEventListener('pointerdown', onMouse, true);
      this.capturing = null; if (code) setBind(a, code); this.render();
    };
    const onKey = (e) => { e.preventDefault(); e.stopImmediatePropagation(); done(e.code === 'Escape' ? null : e.code); };
    const onMouse = (e) => { e.preventDefault(); e.stopImmediatePropagation(); done(`Mouse${e.button}`); };
    setTimeout(() => { if (this.capturing === a) { window.addEventListener('keydown', onKey, true); window.addEventListener('mousedown', onMouse, true); } }, 0);
  }

  /** the button editor: the menu steps aside, the controls get rings and can be dragged */
  edit() {
    const t = this.game.touch; if (!t) return;
    this.menu.style.display = 'none'; t.show(true); t.setEdit(true); this.editing = true;
    const bar = this.bar; bar.innerHTML = ''; bar.style.display = 'flex';
    const s = document.createElement('span'); s.textContent = 'DRAG THE BUTTONS'; bar.appendChild(s);
    for (const [label, fn] of [['RESET', () => t.resetLayout()], ['DONE', () => this.doneEditing()]]) { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.textContent = label; b.addEventListener('click', fn); bar.appendChild(b); }
  }
  doneEditing() { const t = this.game.touch; if (t) t.setEdit(false); this.editing = false; this.bar.style.display = 'none'; this.render(); this.menu.style.display = 'flex'; }
}
