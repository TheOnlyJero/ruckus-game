import { TOUCH, UI_CSS_PX } from '../config.js';

/**
 * On-screen controls on their OWN layer: a transparent canvas laid over the game.
 * The game world can zoom however it likes; the controls keep one fixed on-screen size,
 * drawn at a whole number of device pixels per art pixel so they stay pixel-perfect.
 *
 * Floating joystick (left half) + jump, punch and guard buttons (right half). Every finger is tracked by pointer id,
 * so both work at the same time. Reads as plain data: moveX (-1..1), jumpHeld, jumpPressed (one frame).
 * Art-pixel sizes: stick base 49 (centre 24), knob 23 (centre 11), button 33 (centre 16).
 */
const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });

export class TouchControls {
  constructor() {
    this.moveX = 0; this.moveY = 0; this.jumpHeld = false; this._jumpPressed = false; this._hitPressed = false; this.guardHeld = false;
    this.stickId = null; this.buttonId = null; this.hitId = null; this.guardId = null;
    this.origin = { x: 0, y: 0 }; this.knobAt = { x: 0, y: 0 };
    this.ready = false; this.onTap = null; this.shown = true;     // onTap(fx, fy): while set, a touch is just a tap on the screen (menus), fractions of the screen

    const c = this.canvas = document.createElement('canvas');
    c.id = 'ui';
    c.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;touch-action:none;image-rendering:pixelated;z-index:10;-webkit-user-select:none;user-select:none';
    document.body.appendChild(c);
    this.ctx = c.getContext('2d');

    Promise.all([load('assets/ui/stick_base.png'), load('assets/ui/stick_knob.png'), load('assets/ui/btn.png'), load('assets/ui/punch.png'), load('assets/ui/guard.png')]).then(([b, k, bt, pu, gu]) => {
      this.img = { base: b, knob: k, btn: bt, hit: pu, guard: gu }; this.ready = true; this.layout();
    });

    c.addEventListener('pointerdown', (e) => { e.preventDefault(); c.setPointerCapture(e.pointerId); this.onDown(e); });
    c.addEventListener('pointermove', (e) => { e.preventDefault(); this.onMove(e); });
    c.addEventListener('pointerup', (e) => this.onUp(e));
    c.addEventListener('pointercancel', (e) => this.onUp(e));
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('resize', () => this.layout());
    window.addEventListener('orientationchange', () => setTimeout(() => this.layout(), 200));
    window.addEventListener('blur', () => this.releaseAll());
  }

  /** whole device pixels per control art pixel */
  layout() {
    const dpr = window.devicePixelRatio || 1;
    this.dpr = dpr;
    this.s = Math.max(2, Math.round(UI_CSS_PX * dpr));           // device px per art px
    // CSS size = the real visible window (100vh is taller than the window on phones with a browser bar, which stretched the controls)
    this.canvas.style.width = window.innerWidth + 'px'; this.canvas.style.height = window.innerHeight + 'px';
    this.W = this.canvas.width = Math.round(window.innerWidth * dpr);
    this.H = this.canvas.height = Math.round(window.innerHeight * dpr);
    const s = this.s, mx = 18 * s, my = 14 * s;      // breathing room from the screen edges
    this.rest = { x: mx + (TOUCH.stickRadius + 6) * s, y: this.H - my - TOUCH.stickRadius * s };
    this.btnPos = { x: this.W - mx - (TOUCH.buttonRadius + 6) * s, y: this.H - my - TOUCH.buttonRadius * s - 4 * s };
    this.hitPos = { x: this.btnPos.x - 38 * s, y: this.btnPos.y + 5 * s };       // punch: left of jump
    this.guardPos = { x: this.btnPos.x - 8 * s, y: this.btnPos.y - 38 * s };     // guard: above jump (hold)
    if (this.stickId === null) { this.origin = { ...this.rest }; this.knobAt = { ...this.rest }; }
    this.draw();
  }

  get jumpPressed() { const v = this._jumpPressed; this._jumpPressed = false; return v; }
  get hitHeld() { return this.hitId !== null; }
  get hitPressed() { const v = this._hitPressed; this._hitPressed = false; return v; }

  pt(e) { return { x: Math.round(e.clientX * this.dpr), y: Math.round(e.clientY * this.dpr) }; }

  /** hide / show the on-screen controls (they stay able to catch taps) */
  show(v) { this.shown = v; this.draw(); }

  onDown(e) {
    if (this.onTap) { this.onTap(e.clientX / window.innerWidth, e.clientY / window.innerHeight); return; }
    const p = this.pt(e), s = this.s;
    if (p.x < this.W / 2) {
      if (this.stickId !== null) return;
      this.stickId = e.pointerId;
      const r = (TOUCH.stickRadius + 2) * s;                     // floating: appears under the thumb, kept on screen
      this.origin = { x: Math.min(Math.max(p.x, r), this.W / 2 - r), y: Math.min(Math.max(p.y, r), this.H - r) };
      this.updateStick(p);
    } else {
      const reach = (TOUCH.buttonRadius + TOUCH.buttonGrab) * s, d2 = (b) => (p.x - b.x) ** 2 + (p.y - b.y) ** 2;
      const list = [['jump', this.btnPos, this.buttonId], ['hit', this.hitPos, this.hitId], ['guard', this.guardPos, this.guardId]]
        .filter(([, pos, id]) => id === null && d2(pos) <= reach * reach).sort((a, b) => d2(a[1]) - d2(b[1]));      // the nearest free button under the finger
      if (!list.length) return;
      const k = list[0][0];
      if (k === 'jump') { this.buttonId = e.pointerId; this.jumpHeld = true; this._jumpPressed = true; }
      else if (k === 'hit') { this.hitId = e.pointerId; this._hitPressed = true; }
      else { this.guardId = e.pointerId; this.guardHeld = true; }
      this.draw();
    }
  }

  onMove(e) { if (e.pointerId === this.stickId) this.updateStick(this.pt(e)); }

  updateStick(p) {
    const s = this.s, max = TOUCH.stickTravel * s;
    let dx = p.x - this.origin.x, dy = p.y - this.origin.y;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    this.knobAt = { x: this.origin.x + dx, y: this.origin.y + dy };
    const n = dx / max, ny = dy / max;
    this.moveY = Math.abs(ny) < 0.5 ? 0 : Math.sign(ny);       // stick up / down aims the attacks (up kick, sweep, dive kick)
    this.moveX = Math.abs(n) < TOUCH.deadzone ? 0 : Math.sign(n) * Math.min(1, (Math.abs(n) - TOUCH.deadzone) / (1 - TOUCH.deadzone) * 1.25);
    this.draw();
  }

  onUp(e) {
    if (e.pointerId === this.stickId) { this.stickId = null; this.moveX = 0; this.moveY = 0; this.origin = { ...this.rest }; this.knobAt = { ...this.rest }; }
    if (e.pointerId === this.buttonId) { this.buttonId = null; this.jumpHeld = false; }
    if (e.pointerId === this.hitId) this.hitId = null;
    if (e.pointerId === this.guardId) { this.guardId = null; this.guardHeld = false; }
    this.draw();
  }

  releaseAll() { for (const id of [this.stickId, this.buttonId, this.hitId, this.guardId]) this.onUp({ pointerId: id }); }

  /** draw an art image so its centre pixel (cx, cy) lands on a whole device pixel at (x, y) */
  put(img, cx, cy, x, y, alpha, sx = 0, sw = img.width) {
    const s = this.s, c = this.ctx;
    c.globalAlpha = alpha;
    c.drawImage(img, sx, 0, sw, img.height, Math.round(x - cx * s), Math.round(y - cy * s), sw * s, img.height * s);
  }

  draw() {
    if (!this.ready) return;
    const c = this.ctx; c.imageSmoothingEnabled = false; c.clearRect(0, 0, this.W, this.H);
    if (!this.shown) return;
    const on = this.stickId !== null;
    this.put(this.img.base, 24, 24, this.origin.x, this.origin.y, on ? 0.9 : 0.55);
    this.put(this.img.knob, 11, 11, this.knobAt.x, this.knobAt.y, on ? 1 : 0.75);
    this.put(this.img.btn, 16, 16, this.btnPos.x, this.btnPos.y, this.jumpHeld ? 1 : 0.8, this.jumpHeld ? 33 : 0, 33);
    this.put(this.img.hit, 16, 16, this.hitPos.x, this.hitPos.y, this.hitId !== null ? 1 : 0.8, this.hitId !== null ? 33 : 0, 33);
    this.put(this.img.guard, 16, 16, this.guardPos.x, this.guardPos.y, this.guardHeld ? 1 : 0.8, this.guardHeld ? 33 : 0, 33);
  }
}
