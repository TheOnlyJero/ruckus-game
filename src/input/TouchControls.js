import { TOUCH, UI_CSS_PX } from '../config.js';

/**
 * On-screen controls on their OWN layer: a transparent canvas laid over the game.
 * The game world can zoom however it likes; the controls keep one fixed on-screen size,
 * drawn at a whole number of device pixels per art pixel so they stay pixel-perfect.
 *
 * Floating joystick (left half) + jump button (right half). Every finger is tracked by pointer id,
 * so both work at the same time. Reads as plain data: moveX (-1..1), jumpHeld, jumpPressed (one frame).
 * Art-pixel sizes: stick base 49 (centre 24), knob 23 (centre 11), button 33 (centre 16).
 */
const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });

export class TouchControls {
  constructor() {
    this.moveX = 0; this.jumpHeld = false; this._jumpPressed = false;
    this.stickId = null; this.buttonId = null;
    this.origin = { x: 0, y: 0 }; this.knobAt = { x: 0, y: 0 };
    this.ready = false;

    const c = this.canvas = document.createElement('canvas');
    c.id = 'ui';
    c.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;touch-action:none;image-rendering:pixelated;z-index:10;-webkit-user-select:none;user-select:none';
    document.body.appendChild(c);
    this.ctx = c.getContext('2d');

    Promise.all([load('assets/ui/stick_base.png'), load('assets/ui/stick_knob.png'), load('assets/ui/btn.png')]).then(([b, k, bt]) => {
      this.img = { base: b, knob: k, btn: bt }; this.ready = true; this.layout();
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
    if (this.stickId === null) { this.origin = { ...this.rest }; this.knobAt = { ...this.rest }; }
    this.draw();
  }

  get jumpPressed() { const v = this._jumpPressed; this._jumpPressed = false; return v; }

  pt(e) { return { x: Math.round(e.clientX * this.dpr), y: Math.round(e.clientY * this.dpr) }; }

  onDown(e) {
    const p = this.pt(e), s = this.s;
    if (p.x < this.W / 2) {
      if (this.stickId !== null) return;
      this.stickId = e.pointerId;
      const r = (TOUCH.stickRadius + 2) * s;                     // floating: appears under the thumb, kept on screen
      this.origin = { x: Math.min(Math.max(p.x, r), this.W / 2 - r), y: Math.min(Math.max(p.y, r), this.H - r) };
      this.updateStick(p);
    } else {
      if (this.buttonId !== null) return;
      const dx = p.x - this.btnPos.x, dy = p.y - this.btnPos.y, reach = (TOUCH.buttonRadius + TOUCH.buttonGrab) * s;
      if (dx * dx + dy * dy <= reach * reach) { this.buttonId = e.pointerId; this.jumpHeld = true; this._jumpPressed = true; this.draw(); }
    }
  }

  onMove(e) { if (e.pointerId === this.stickId) this.updateStick(this.pt(e)); }

  updateStick(p) {
    const s = this.s, max = TOUCH.stickTravel * s;
    let dx = p.x - this.origin.x, dy = p.y - this.origin.y;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    this.knobAt = { x: this.origin.x + dx, y: this.origin.y + dy };
    const n = dx / max;
    this.moveX = Math.abs(n) < TOUCH.deadzone ? 0 : Math.sign(n) * Math.min(1, (Math.abs(n) - TOUCH.deadzone) / (1 - TOUCH.deadzone) * 1.25);
    this.draw();
  }

  onUp(e) {
    if (e.pointerId === this.stickId) { this.stickId = null; this.moveX = 0; this.origin = { ...this.rest }; this.knobAt = { ...this.rest }; }
    if (e.pointerId === this.buttonId) { this.buttonId = null; this.jumpHeld = false; }
    this.draw();
  }

  releaseAll() { this.onUp({ pointerId: this.stickId }); this.onUp({ pointerId: this.buttonId }); }

  /** draw an art image so its centre pixel (cx, cy) lands on a whole device pixel at (x, y) */
  put(img, cx, cy, x, y, alpha, sx = 0, sw = img.width) {
    const s = this.s, c = this.ctx;
    c.globalAlpha = alpha;
    c.drawImage(img, sx, 0, sw, img.height, Math.round(x - cx * s), Math.round(y - cy * s), sw * s, img.height * s);
  }

  draw() {
    if (!this.ready) return;
    const c = this.ctx; c.imageSmoothingEnabled = false; c.clearRect(0, 0, this.W, this.H);
    const on = this.stickId !== null;
    this.put(this.img.base, 24, 24, this.origin.x, this.origin.y, on ? 0.9 : 0.55);
    this.put(this.img.knob, 11, 11, this.knobAt.x, this.knobAt.y, on ? 1 : 0.75);
    this.put(this.img.btn, 16, 16, this.btnPos.x, this.btnPos.y, this.jumpHeld ? 1 : 0.8, this.jumpHeld ? 33 : 0, 33);
  }
}
