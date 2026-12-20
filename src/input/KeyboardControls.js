/**
 * Keyboard + mouse for PC. Same data shape as TouchControls. Holding a direction starts as a walk and eases into a run, like pushing a stick further and further.
 * Every control is a "code": a keyboard key as the browser names it (KeyA, Space, ArrowUp ...) or a mouse button (Mouse0 = left click, Mouse1 = middle, Mouse2 = right click).
 * Schemes (who is using the keyboard):
 *   solo (default, REBINDABLE in Settings > Controls): A / D move (arrows too), SPACE jump, W look up (up kick when you hit, blast jump with the item; the up arrow too), S down (sweep / dive kick, drop the item),
 *                   LEFT CLICK hit (hold = keep hitting), RIGHT CLICK guard (hold), R special (the item: the bomb)
 *   p1 (local 2-player, left hand)   A / D move, W jump, S down, F hit, G guard, R up kick, T special
 *   p2 (local 2-player, right hand)  arrows move / jump / down, K hit, L guard, O up kick, P special
 */
export const ACTIONS = [['left', 'MOVE LEFT'], ['right', 'MOVE RIGHT'], ['jump', 'JUMP'], ['up', 'LOOK UP'], ['down', 'DOWN'], ['hit', 'HIT'], ['guard', 'SHIELD'], ['special', 'SPECIAL']];
export const DEFAULT_BINDS = { left: 'KeyA', right: 'KeyD', jump: 'Space', up: 'KeyW', down: 'KeyS', hit: 'Mouse0', guard: 'Mouse2', special: 'KeyR' };
const EXTRA = { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'] };      // always on, next to the ones you choose
const SCHEMES = {
  p1: { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], down: ['KeyS'], up: ['KeyR'], hit: ['KeyF'], guard: ['KeyG'], special: ['KeyT'] },
  p2: { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], down: ['ArrowDown'], up: ['KeyO'], hit: ['KeyK'], guard: ['KeyL'], special: ['KeyP'] },
};
export const KEY_HELP = { p1: '', p2: '' };

const STORE = 'ruckus_binds';
export const binds = { ...DEFAULT_BINDS };
try { const v = JSON.parse(localStorage.getItem(STORE)); if (v && typeof v === 'object') for (const [a] of ACTIONS) if (typeof v[a] === 'string') binds[a] = v[a]; } catch (e) { /* defaults */ }
export function setBind(action, code) {      // a code can only do one thing: if another action had it, the two swap
  const old = binds[action]; for (const [a] of ACTIONS) if (a !== action && binds[a] === code) binds[a] = old;
  binds[action] = code; try { localStorage.setItem(STORE, JSON.stringify(binds)); } catch (e) { /* ignore */ }
}
export function resetBinds() { Object.assign(binds, DEFAULT_BINDS); try { localStorage.removeItem(STORE); } catch (e) { /* ignore */ } }
const NAMES = { Space: 'SPACE', ArrowUp: 'UP ARROW', ArrowDown: 'DOWN ARROW', ArrowLeft: 'LEFT ARROW', ArrowRight: 'RIGHT ARROW', ShiftLeft: 'L SHIFT', ShiftRight: 'R SHIFT', ControlLeft: 'L CTRL', ControlRight: 'R CTRL', AltLeft: 'L ALT', AltRight: 'R ALT', Tab: 'TAB', Enter: 'ENTER', Backspace: 'BACKSPACE', Mouse0: 'LEFT CLICK', Mouse1: 'MIDDLE CLICK', Mouse2: 'RIGHT CLICK', Mouse3: 'MOUSE BACK', Mouse4: 'MOUSE FORWARD' };
export const bindName = (c) => NAMES[c] || c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'NUM ').toUpperCase();

// --- what is held right now, and when each control was last pressed (a counter, so a click shorter than a frame is never lost) ---
const held = new Set(), at = new Map(); let seq = 0;
const press = (c) => { if (!held.has(c)) { held.add(c); at.set(c, ++seq); } };
const release = (c) => held.delete(c);
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => { if (e.repeat) return; const tag = e.target && e.target.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA') return; press(e.code); });
  window.addEventListener('keyup', (e) => release(e.code));
  // pointer events, not mouse events: the touch layer calls preventDefault on pointerdown, which would swallow the plain mouse events
  // the browser only reports the FIRST button down and the LAST button up, so every pointer event re-reads the whole button mask (e.buttons)
  const sync = (e) => {
    if (e.pointerType !== 'mouse') return;
    const onCanvas = e.target && e.target.tagName === 'CANVAS';      // (clicks on the menus are not hits)
    for (const [bit, code] of [[1, 'Mouse0'], [4, 'Mouse1'], [2, 'Mouse2']]) {
      if (e.buttons & bit) { if (onCanvas || held.has(code)) press(code); } else release(code);
    }
  };
  for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) window.addEventListener(ev, sync, true);
  document.addEventListener('mouseleave', () => { for (const c of ['Mouse0', 'Mouse1', 'Mouse2']) release(c); });
  document.addEventListener('visibilitychange', () => held.clear());
  window.addEventListener('mouseup', (e) => release(`Mouse${e.button}`), true);
  window.addEventListener('contextmenu', (e) => { if (e.target && e.target.tagName === 'CANVAS') e.preventDefault(); });      // right click is the shield, not a menu
}

export class KeyboardControls {
  constructor(scene, scheme = 'solo') {
    this.solo = scheme === 'solo'; this.def = SCHEMES[scheme] || null;
    this.dir = 0; this.ramp = 0; this.moveX = 0; this.from = seq; this.upTo = seq;
  }
  codes(a) { return this.solo ? [binds[a], ...(EXTRA[a] || [])] : this.def[a]; }
  down(a) { return this.codes(a).some((c) => held.has(c)); }
  just(a) { return this.codes(a).some((c) => { const t = at.get(c) || 0; return t > this.from && t <= this.upTo; }); }
  update(dt) {
    this.from = this.upTo; this.upTo = seq;
    if (!this.solo) { /* two players: same */ }
    const dir = (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0);
    if (dir === 0) { this.ramp = 0; }
    else {
      if (dir !== this.dir) this.ramp = 0.4;
      this.ramp = Math.min(1, this.ramp + dt * 1.1);
    }
    this.dir = dir;
    this.moveX = dir * this.ramp;
  }
  get jumpHeld() { return this.down('jump'); }
  get jumpPressed() { return this.just('jump'); }
  /** vertical aim for attacks: down = down (sweep, dive kick), the up key = up kick. The jump key stays jump. */
  get moveY() { return (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0); }
  get hitHeld() { return this.down('hit'); }
  get hitPressed() { return this.just('hit'); }
  get specialPressed() { return this.just('special'); }
  get specialHeld() { return this.down('special'); }
  get guardPressed() { return this.just('guard'); }
  get guardHeld() { return this.down('guard'); }
}
