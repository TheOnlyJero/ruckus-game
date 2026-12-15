/**
 * Keyboard for PC: arrows or A/D to move, Space / W / Up to jump, J or X to hit (hold = keep hitting), K or C to guard (hold), S / Down + hit = sweep or dive kick, I + hit = up kick. Same data shape as TouchControls.
 * Holding a direction starts as a walk and eases into a run, like pushing a stick further and further.
 */
export class KeyboardControls {
  constructor(scene) {
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = scene.input.keyboard.addKeys({ left: K.LEFT, right: K.RIGHT, a: K.A, d: K.D, up: K.UP, w: K.W, space: K.SPACE, hit: K.J, hit2: K.X, guard: K.K, guard2: K.C, down: K.DOWN, s: K.S, upAtk: K.I });
    this.dir = 0; this.ramp = 0; this.moveX = 0;
  }
  update(dt) {
    const k = this.keys;
    const dir = ((k.right.isDown || k.d.isDown) ? 1 : 0) - ((k.left.isDown || k.a.isDown) ? 1 : 0);
    if (dir === 0) { this.ramp = 0; }
    else {
      if (dir !== this.dir) this.ramp = 0.4;
      this.ramp = Math.min(1, this.ramp + dt * 1.1);
    }
    this.dir = dir;
    this.moveX = dir * this.ramp;
  }
  get jumpHeld() { const k = this.keys; return k.up.isDown || k.w.isDown || k.space.isDown; }
  get jumpPressed() { const k = this.keys; return [k.up, k.w, k.space].some((x) => Phaser.Input.Keyboard.JustDown(x)); }
  /** vertical aim for attacks: S / Down = down (sweep, dive kick), I = up (up kick). W / Up stay jump. */
  get moveY() { const k = this.keys; return ((k.down.isDown || k.s.isDown) ? 1 : 0) - (k.upAtk.isDown ? 1 : 0); }
  get hitHeld() { const k = this.keys; return k.hit.isDown || k.hit2.isDown; }
  get hitPressed() { const k = this.keys; return Phaser.Input.Keyboard.JustDown(k.hit) || Phaser.Input.Keyboard.JustDown(k.hit2); }
  get guardPressed() { const k = this.keys; return Phaser.Input.Keyboard.JustDown(k.guard) || Phaser.Input.Keyboard.JustDown(k.guard2); }
  get guardHeld() { const k = this.keys; return k.guard.isDown || k.guard2.isDown; }
}
