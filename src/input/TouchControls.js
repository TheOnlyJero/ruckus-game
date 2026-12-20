import { TOUCH, UI_CSS_PX } from '../config.js';
import { prefs, savePrefs } from '../menu/prefs.js';
import { isPC } from './device.js';

/**
 * On-screen controls on their OWN layer: a transparent canvas laid over the game.
 * The game world can zoom however it likes; the controls keep one fixed on-screen size,
 * drawn at a whole number of device pixels per art pixel so they stay pixel-perfect.
 *
 * Floating joystick (left half) + jump, punch, guard and special (the item) buttons (right half). Every finger is tracked by pointer id,
 * so both work at the same time. Reads as plain data: moveX (-1..1), jumpHeld, jumpPressed (one frame).
 * Art-pixel sizes: stick base 49 (centre 24), knob 23 (centre 11), button 33 (centre 16).
 */
const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });

/** one player's controls: the stick, the three buttons and the fingers that hold them. Reads as the same plain data a keyboard or a bot gives. */
class Pad {
  constructor() {
    this.moveX = 0; this.moveY = 0; this.jumpHeld = false; this._jumpPressed = false; this._hitPressed = false; this._specialPressed = false; this.guardHeld = false;
    this.stickId = null; this.buttonId = null; this.hitId = null; this.guardId = null; this.specialId = null;
    this.origin = { x: 0, y: 0 }; this.knobAt = { x: 0, y: 0 }; this.rest = { x: 0, y: 0 };
    this.btnPos = { x: 0, y: 0 }; this.hitPos = { x: 0, y: 0 }; this.guardPos = { x: 0, y: 0 }; this.specialPos = { x: 0, y: 0 };
  }
  get jumpPressed() { const v = this._jumpPressed; this._jumpPressed = false; return v; }
  get hitHeld() { return this.hitId !== null; }
  get hitPressed() { const v = this._hitPressed; this._hitPressed = false; return v; }
  get specialPressed() { const v = this._specialPressed; this._specialPressed = false; return v; }
  get specialHeld() { return this.specialId !== null; }
  get ids() { return [this.stickId, this.buttonId, this.hitId, this.guardId, this.specialId]; }
}

export class TouchControls {
  constructor() {
    this.pads = [new Pad()];          // pads[0] = player 1 (this object also reads as player 1); in local 2-player pads[1] = player 2, at the top of the screen
    this.two = false;
    this.pc = isPC();      // on a computer there are no touch buttons at all: keyboard and mouse (src/input/KeyboardControls.js)
    this.ready = false; this.onTap = null; this.shown = true;     // onTap(fx, fy): while set, a touch is just a tap on the screen (menus), fractions of the screen

    const c = this.canvas = document.createElement('canvas');
    c.id = 'ui';
    c.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;touch-action:none;image-rendering:pixelated;z-index:10;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none';
    document.body.appendChild(c);
    this.ctx = c.getContext('2d');

    Promise.all([load('assets/ui/stick_base.png'), load('assets/ui/stick_knob.png'), load('assets/ui/btn.png'), load('assets/ui/punch.png'), load('assets/ui/guard.png'), load('assets/ui/special.png')]).then(([b, k, bt, pu, gu, sp]) => {
      this.img = { base: b, knob: k, btn: bt, hit: pu, guard: gu, special: sp }; this.ready = true; this.layout();
    });

    c.addEventListener('pointerdown', (e) => { e.preventDefault(); c.setPointerCapture(e.pointerId); this.onDown(e); });
    c.addEventListener('pointermove', (e) => { e.preventDefault(); this.onMove(e); });
    c.addEventListener('pointerup', (e) => this.onUp(e));
    c.addEventListener('pointercancel', (e) => this.onUp(e));
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });      // iPhone: a fast tap on the controls must not select anything or zoom
    window.addEventListener('resize', () => this.layout());
    window.addEventListener('orientationchange', () => setTimeout(() => this.layout(), 200));
    window.addEventListener('blur', () => this.releaseAll());
  }

  /** whole device pixels per control art pixel */
  layout() {
    const dpr = window.devicePixelRatio || 1;
    this.dpr = dpr;
    const base = Math.max(2, window.innerHeight * dpr * 0.0042);      // sized from the screen height (not from devicePixelRatio, which some phones report differently from run to run and which made the buttons shrink)
    this.s = this.two ? Math.max(2, base * 0.7) : base * (prefs.size || 1);           // device px per art px (30% smaller in 2-player: there are two sets on the screen; a fraction is fine, the art is drawn without smoothing)
    // CSS size = the real visible window (100vh is taller than the window on phones with a browser bar, which stretched the controls)
    this.canvas.style.width = window.innerWidth + 'px'; this.canvas.style.height = window.innerHeight + 'px';
    this.W = this.canvas.width = Math.round(window.innerWidth * dpr);
    this.H = this.canvas.height = Math.round(window.innerHeight * dpr);
    const s = this.s, mx = 18 * s, my = 14 * s;      // breathing room from the screen edges
    const p = this.pads[0];
    p.rest = { x: mx + (TOUCH.stickRadius + 6) * s, y: this.H - my - TOUCH.stickRadius * s };
    p.btnPos = { x: this.W - mx - (TOUCH.buttonRadius + 6) * s, y: this.H - my - TOUCH.buttonRadius * s - 4 * s };
    p.hitPos = { x: p.btnPos.x - 38 * s, y: p.btnPos.y + 5 * s };       // punch: left of jump
    p.guardPos = { x: p.btnPos.x - 8 * s, y: p.btnPos.y - 38 * s };     // guard: above jump (hold)
    p.specialPos = { x: p.btnPos.x - 46 * s, y: p.btnPos.y - 33 * s }; // special (the item): above punch, left of guard
    p.zone = { x0: 0, x1: this.W / 2 };
    // 2-player: the screen is split down the middle. Player 1 (left): stick at the left edge, buttons just left of the middle. Player 2 (right): stick just right
    // of the middle, buttons at the right edge. The sticks float under the thumb inside their own strip (zone) of the screen.
    const q = this.pads[1];
    if (q) {
      p.btnPos = { x: Math.round(this.W * 0.37), y: p.btnPos.y };
      p.hitPos = { x: p.btnPos.x - 38 * s, y: p.btnPos.y + 5 * s }; p.guardPos = { x: p.btnPos.x - 8 * s, y: p.btnPos.y - 38 * s }; p.specialPos = { x: p.btnPos.x - 46 * s, y: p.btnPos.y - 33 * s };
      p.zone = { x0: 0, x1: Math.round(this.W * 0.26) };
      q.rest = { x: Math.round(this.W * 0.64), y: p.rest.y };
      q.btnPos = { x: this.W - mx - (TOUCH.buttonRadius + 6) * s, y: p.btnPos.y };
      q.hitPos = { x: q.btnPos.x - 38 * s, y: q.btnPos.y + 5 * s }; q.guardPos = { x: q.btnPos.x - 8 * s, y: q.btnPos.y - 38 * s }; q.specialPos = { x: q.btnPos.x - 46 * s, y: q.btnPos.y - 33 * s };
      q.zone = { x0: Math.round(this.W * 0.5), x1: Math.round(this.W * 0.74) };
    }
    if (!this.two) {                                           // your own layout: left-handed mirrors everything; moved buttons are remembered as fractions of the screen
      const W = this.W, H = this.H, o = prefs.offs || {};
      this.def = {};
      const mirror = (v) => ({ x: W - v.x, y: v.y });
      if (prefs.left) { p.rest = mirror(p.rest); p.btnPos = mirror(p.btnPos); p.hitPos = mirror(p.hitPos); p.guardPos = mirror(p.guardPos); p.specialPos = mirror(p.specialPos); p.zone = { x0: Math.round(W / 2), x1: W }; }
      const mv = (k, v) => { this.def[k] = { ...v }; const f = o[k]; return f ? { x: v.x + f.x * W, y: v.y + f.y * H } : v; };
      p.rest = mv('stick', p.rest); p.btnPos = mv('jump', p.btnPos); p.hitPos = mv('hit', p.hitPos); p.guardPos = mv('guard', p.guardPos); p.specialPos = mv('special', p.specialPos);
    }
    for (const pd of this.pads) if (pd.stickId === null) { pd.origin = { ...pd.rest }; pd.knobAt = { ...pd.rest }; }
    this.draw();
  }

  /** 1 = your controls only, 2 = a second set at the top of the screen for the second player (local 2-player) */
  setPlayers(n) {
    this.releaseAll(); this.two = n === 2;
    this.pads = this.two ? [this.pads[0], this.pads[1] || new Pad()] : [this.pads[0]];
    this.layout();
  }
  get p1() { return this.pads[0]; }
  get p2() { return this.pads[1] || null; }
  // player 1's controls read straight off this object (the game and the menus use it that way)
  get moveX() { return this.pads[0].moveX; }
  get moveY() { return this.pads[0].moveY; }
  get jumpHeld() { return this.pads[0].jumpHeld; }
  get guardHeld() { return this.pads[0].guardHeld; }
  get jumpPressed() { return this.pads[0].jumpPressed; }
  get hitHeld() { return this.pads[0].hitHeld; }
  get hitPressed() { return this.pads[0].hitPressed; }
  get specialPressed() { return this.pads[0].specialPressed; }
  get specialHeld() { return this.pads[0].specialHeld; }

  pt(e) { return { x: Math.round(e.clientX * this.dpr), y: Math.round(e.clientY * this.dpr) }; }

  /** hide / show the on-screen controls (they stay able to catch taps) */
  show(v) { this.shown = v && !this.pc; this.draw(); }

  /** the button editor (pause menu > EDIT BUTTONS): drag the stick and the four buttons where your thumbs like them. Saved when you let go. */
  setEdit(v) { this.edit = v; this.dragKey = null; this.releaseAll(); this.draw(); }
  editDown(e) {
    const p = this.pt(e), pad = this.pads[0], s = this.s;
    const items = [['stick', pad.rest], ['jump', pad.btnPos], ['hit', pad.hitPos], ['guard', pad.guardPos], ['special', pad.specialPos]];
    let best = null, bd = (TOUCH.buttonRadius + 14) ** 2 * s * s;
    for (const [k, v] of items) { const d = (p.x - v.x) ** 2 + (p.y - v.y) ** 2; if (d < bd) { bd = d; best = k; } }
    this.dragKey = best; if (best) { this.dragFrom = p; this.dragStart = { ...(prefs.offs[best] || { x: 0, y: 0 }) }; }
  }
  editMove(e) {
    if (!this.dragKey) return;
    const p = this.pt(e), o = prefs.offs[this.dragKey] = { x: this.dragStart.x + (p.x - this.dragFrom.x) / this.W, y: this.dragStart.y + (p.y - this.dragFrom.y) / this.H };
    o.x = Math.max(-0.9, Math.min(0.9, o.x)); o.y = Math.max(-0.9, Math.min(0.9, o.y)); this.layout();
  }
  resetLayout() { prefs.offs = {}; savePrefs(); this.layout(); }

  onDown(e) {
    if (this.edit) { this.editDown(e); return; }
    if (this.pc && !this.onTap) return;      // (a mouse click in the match is a hit, read by the keyboard controls)
    if (this.onTap) {                                        // a tap on the screen (menus): as a fraction of the GAME's canvas, which is smaller than the window when the arena has bars
      const g = document.querySelector('#game canvas'), r = g ? g.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
      this.onTap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); return;
    }
    const p = this.pt(e), s = this.s;
    const startStick = (pad) => {                          // a floating stick: appears under the thumb, kept inside its strip of the screen
      if (pad.stickId !== null) return;
      pad.stickId = e.pointerId;
      const r = (TOUCH.stickRadius + 2) * s;
      pad.origin = { x: Math.min(Math.max(p.x, pad.zone.x0 + r), pad.zone.x1 - r), y: Math.min(Math.max(p.y, r), this.H - r) };
      this.updateStick(pad, p);
    };
    const pressNearest = () => {                           // the nearest free button under the finger
      const reach = (TOUCH.buttonRadius + (this.two ? TOUCH.buttonGrab + 8 : TOUCH.buttonGrab)) * s, d2 = (b) => (p.x - b.x) ** 2 + (p.y - b.y) ** 2, list = [];
      for (const pad of this.pads) for (const [k, pos, id] of [['jump', pad.btnPos, pad.buttonId], ['hit', pad.hitPos, pad.hitId], ['guard', pad.guardPos, pad.guardId], ['special', pad.specialPos, pad.specialId]]) if (id === null && d2(pos) <= reach * reach) list.push([k, pos, pad]);
      list.sort((a, b) => d2(a[1]) - d2(b[1]));
      if (!list.length) return false;
      const [k, , pad] = list[0];
      if (k === 'jump') { pad.buttonId = e.pointerId; pad.jumpHeld = true; pad._jumpPressed = true; }
      else if (k === 'hit') { pad.hitId = e.pointerId; pad._hitPressed = true; }
      else if (k === 'special') { pad.specialId = e.pointerId; pad._specialPressed = true; }
      else { pad.guardId = e.pointerId; pad.guardHeld = true; }
      this.draw();
      return true;
    };
    if (this.two) { if (!pressNearest()) { const pad = this.pads.find((pd) => p.x >= pd.zone.x0 && p.x < pd.zone.x1); if (pad) startStick(pad); } return; }
    const pad0 = this.pads[0];
    if (p.x >= pad0.zone.x0 && p.x < pad0.zone.x1) startStick(pad0); else pressNearest();
  }

  onMove(e) { if (this.edit) { this.editMove(e); return; } for (const pad of this.pads) if (e.pointerId === pad.stickId) this.updateStick(pad, this.pt(e)); }

  updateStick(pad, p) {
    const s = this.s, max = TOUCH.stickTravel * s;
    let dx = p.x - pad.origin.x, dy = p.y - pad.origin.y;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    pad.knobAt = { x: pad.origin.x + dx, y: pad.origin.y + dy };
    const n = dx / max, ny = dy / max;
    pad.moveY = Math.abs(ny) < 0.5 ? 0 : Math.sign(ny);       // stick up / down aims the attacks (up kick, sweep, dive kick)
    pad.moveX = Math.abs(n) < TOUCH.deadzone ? 0 : Math.sign(n) * Math.min(1, (Math.abs(n) - TOUCH.deadzone) / (1 - TOUCH.deadzone) * 1.25);
    this.draw();
  }

  onUp(e) {
    if (this.edit) { if (this.dragKey) { this.dragKey = null; savePrefs(); } return; }
    for (const pad of this.pads) {
      if (e.pointerId === pad.stickId) { pad.stickId = null; pad.moveX = 0; pad.moveY = 0; pad.origin = { ...pad.rest }; pad.knobAt = { ...pad.rest }; }
      if (e.pointerId === pad.buttonId) { pad.buttonId = null; pad.jumpHeld = false; }
      if (e.pointerId === pad.hitId) pad.hitId = null;
      if (e.pointerId === pad.guardId) { pad.guardId = null; pad.guardHeld = false; }
      if (e.pointerId === pad.specialId) pad.specialId = null;
    }
    this.draw();
  }

  releaseAll() { for (const pad of this.pads) for (const id of pad.ids) if (id !== null) this.onUp({ pointerId: id }); }

  /** draw an art image so its centre pixel (cx, cy) lands on a whole device pixel at (x, y) */
  put(img, cx, cy, x, y, alpha, sx = 0, sw = img.width) {
    const s = this.s, c = this.ctx;
    c.globalAlpha = alpha;
    c.drawImage(img, sx, 0, sw, img.height, Math.round(x - cx * s), Math.round(y - cy * s), sw * s, img.height * s);
  }

  draw() {
    if (!this.ready) return;
    const c = this.ctx; c.imageSmoothingEnabled = false; c.clearRect(0, 0, this.W, this.H);
    if (this.pc || (!this.shown && !this.edit)) return;
    for (const p of this.pads) {
      const on = p.stickId !== null;
      this.put(this.img.base, 24, 24, p.origin.x, p.origin.y, on ? 0.9 : 0.55);
      this.put(this.img.knob, 11, 11, p.knobAt.x, p.knobAt.y, on ? 1 : 0.75);
      this.put(this.img.btn, 16, 16, p.btnPos.x, p.btnPos.y, p.jumpHeld ? 1 : 0.8, p.jumpHeld ? 33 : 0, 33);
      this.put(this.img.hit, 16, 16, p.hitPos.x, p.hitPos.y, p.hitId !== null ? 1 : 0.8, p.hitId !== null ? 33 : 0, 33);
      this.put(this.img.guard, 16, 16, p.guardPos.x, p.guardPos.y, p.guardHeld ? 1 : 0.8, p.guardHeld ? 33 : 0, 33);
      this.put(this.img.special, 16, 16, p.specialPos.x, p.specialPos.y, p.specialId !== null ? 1 : 0.8, p.specialId !== null ? 33 : 0, 33);
    }
    if (this.edit) {                                                     // editing: a ring round everything that can be moved, the one in your fingers is bright
      const pad = this.pads[0], r = (TOUCH.buttonRadius + 4) * this.s;
      c.globalAlpha = 1; c.lineWidth = Math.max(2, this.s);
      for (const [k, v] of [['stick', pad.rest], ['jump', pad.btnPos], ['hit', pad.hitPos], ['guard', pad.guardPos], ['special', pad.specialPos]]) { c.strokeStyle = this.dragKey === k ? '#ffe45a' : '#ffffff'; c.beginPath(); c.arc(v.x, v.y, k === 'stick' ? r * 1.5 : r, 0, Math.PI * 2); c.stroke(); }
    }
  }
}
