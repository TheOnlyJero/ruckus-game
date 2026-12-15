/** Keyboard for PC: arrows or A/D to move, Space / W / Up to jump. Same data shape as TouchControls. */
export class KeyboardControls {
  constructor(scene) {
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = scene.input.keyboard.addKeys({ left: K.LEFT, right: K.RIGHT, a: K.A, d: K.D, up: K.UP, w: K.W, space: K.SPACE });
  }
  get moveX() { const k = this.keys; return ((k.right.isDown || k.d.isDown) ? 1 : 0) - ((k.left.isDown || k.a.isDown) ? 1 : 0); }
  get jumpHeld() { const k = this.keys; return k.up.isDown || k.w.isDown || k.space.isDown; }
  get jumpPressed() { const k = this.keys; return [k.up, k.w, k.space].some((x) => Phaser.Input.Keyboard.JustDown(x)); }
}
