import { GAME_WIDTH, GAME_HEIGHT, TOUCH } from '../config.js';

/**
 * On-screen controls: a floating joystick (left half) and a jump button (right half).
 * Every finger is tracked by its pointer id, so both can be used at the same time.
 * Reads as plain data:  moveX (-1..1), jumpHeld, jumpPressed (true for one frame).
 */
export class TouchControls {
  constructor(scene) {
    this.scene = scene;
    this.moveX = 0;
    this.jumpHeld = false;
    this._jumpPressed = false;
    this.stickId = null;
    this.buttonId = null;
    this.origin = { x: 0, y: 0 };
    this.rest = { x: 8 + TOUCH.stickRadius + 4, y: GAME_HEIGHT - TOUCH.stickRadius - 6 };
    this.btnPos = { x: GAME_WIDTH - TOUCH.buttonRadius - 10, y: GAME_HEIGHT - TOUCH.buttonRadius - 12 };
    this.build();

    const input = scene.input;
    input.on('pointerdown', this.onDown, this);
    input.on('pointermove', this.onMove, this);
    input.on('pointerup', this.onUp, this);
    input.on('pointerupoutside', this.onUp, this);
    scene.game.events.on('blur', this.releaseAll, this);
    input.on('gameout', this.releaseAll, this);
  }

  build() {
    const d = 1000;
    // Art has odd sizes, so anchor on the true centre pixel (not a half pixel).
    this.base = this.scene.add.image(this.rest.x, this.rest.y, 'stick_base').setOrigin(24 / 49, 24 / 49).setDepth(d).setAlpha(0.55).setScrollFactor(0);
    this.knob = this.scene.add.image(this.rest.x, this.rest.y, 'stick_knob').setOrigin(11 / 23, 11 / 23).setDepth(d + 1).setAlpha(0.75).setScrollFactor(0);
    this.button = this.scene.add.sprite(this.btnPos.x, this.btnPos.y, 'btn', 0).setOrigin(16 / 33, 16 / 33).setDepth(d).setAlpha(0.8).setScrollFactor(0);
  }

  get jumpPressed() { const v = this._jumpPressed; this._jumpPressed = false; return v; }

  onDown(p) {
    if (p.x < GAME_WIDTH / 2) {
      if (this.stickId !== null) return;
      this.stickId = p.id;
      // floating stick: appears where the thumb lands, kept fully on screen
      const r = TOUCH.stickRadius;
      this.origin.x = Math.round(Math.min(Math.max(p.x, r + 2), GAME_WIDTH / 2 - r));
      this.origin.y = Math.round(Math.min(Math.max(p.y, r + 2), GAME_HEIGHT - r - 2));
      this.base.setPosition(this.origin.x, this.origin.y).setAlpha(0.9);
      this.knob.setPosition(this.origin.x, this.origin.y).setAlpha(1);
      this.updateStick(p);
    } else {
      if (this.buttonId !== null) return;
      const dx = p.x - this.btnPos.x, dy = p.y - this.btnPos.y;
      const reach = TOUCH.buttonRadius + TOUCH.buttonGrab;
      if (dx * dx + dy * dy <= reach * reach) {
        this.buttonId = p.id;
        this.jumpHeld = true;
        this._jumpPressed = true;
        this.button.setFrame(1).setAlpha(1);
      }
    }
  }

  onMove(p) { if (p.id === this.stickId) this.updateStick(p); }

  updateStick(p) {
    let dx = p.x - this.origin.x, dy = p.y - this.origin.y;
    const len = Math.hypot(dx, dy), max = TOUCH.stickTravel;
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    this.knob.setPosition(Math.round(this.origin.x + dx), Math.round(this.origin.y + dy));
    const n = dx / max;
    this.moveX = Math.abs(n) < TOUCH.deadzone ? 0 : Math.sign(n) * Math.min(1, (Math.abs(n) - TOUCH.deadzone) / (1 - TOUCH.deadzone) * 1.25);
  }

  onUp(p) {
    if (p.id === this.stickId) {
      this.stickId = null; this.moveX = 0;
      this.base.setPosition(this.rest.x, this.rest.y).setAlpha(0.55);
      this.knob.setPosition(this.rest.x, this.rest.y).setAlpha(0.75);
    }
    if (p.id === this.buttonId) {
      this.buttonId = null; this.jumpHeld = false;
      this.button.setFrame(0).setAlpha(0.8);
    }
  }

  releaseAll() {
    this.onUp({ id: this.stickId });
    this.onUp({ id: this.buttonId });
  }

  /** Is this screen point on one of our controls? (used so taps on controls don't do anything else) */
  destroy() {
    const input = this.scene.input;
    input.off('pointerdown', this.onDown, this); input.off('pointermove', this.onMove, this);
    input.off('pointerup', this.onUp, this); input.off('pointerupoutside', this.onUp, this);
    input.off('gameout', this.releaseAll, this);
    this.scene.game.events.off('blur', this.releaseAll, this);
    this.base.destroy(); this.knob.destroy(); this.button.destroy();
  }
}
