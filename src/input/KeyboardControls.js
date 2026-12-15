/**
 * Keyboard for PC. Same data shape as TouchControls. Holding a direction starts as a walk and eases into a run, like pushing a stick further and further.
 * Schemes (who is using the keyboard):
 *   solo (default)  arrows or A/D move, Space / W / Up jump, J or X hit (hold = keep hitting), K or C guard (hold), S / Down + hit = sweep or dive kick, I + hit = up kick
 *                   L or V = special (the item: the bomb). Up (I, or the jump keys in the air) + special = blast jump, Down + special = drop it
 *   p1 (local 2-player, left hand)   A / D move, W jump, S down, F hit, G guard, R up kick, T special
 *   p2 (local 2-player, right hand)  arrows move / jump / down, K hit, L guard, O up kick, P special
 */
const SCHEMES = {
  solo: { left: ['LEFT', 'A'], right: ['RIGHT', 'D'], jump: ['UP', 'W', 'SPACE'], down: ['DOWN', 'S'], up: ['I'], hit: ['J', 'X'], guard: ['K', 'C'], special: ['L', 'V'] },
  p1: { left: ['A'], right: ['D'], jump: ['W'], down: ['S'], up: ['R'], hit: ['F'], guard: ['G'], special: ['T'] },
  p2: { left: ['LEFT'], right: ['RIGHT'], jump: ['UP'], down: ['DOWN'], up: ['O'], hit: ['K'], guard: ['L'], special: ['P'] },
};
export const KEY_HELP = { p1: 'WASD  F HIT  G GUARD  R UP  T BOMB', p2: 'ARROWS  K HIT  L GUARD  O UP  P BOMB' };

export class KeyboardControls {
  constructor(scene, scheme = 'solo') {
    const KC = Phaser.Input.Keyboard.KeyCodes, def = SCHEMES[scheme];
    this.k = {}; for (const [action, names] of Object.entries(def)) this.k[action] = names.map((n) => scene.input.keyboard.addKey(KC[n]));
    this.dir = 0; this.ramp = 0; this.moveX = 0;
  }
  down(a) { return this.k[a].some((x) => x.isDown); }
  just(a) { return this.k[a].some((x) => Phaser.Input.Keyboard.JustDown(x)); }
  update(dt) {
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
  /** vertical aim for attacks: down = down (sweep, dive kick), the up key = up kick. The jump keys stay jump. */
  get moveY() { return (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0); }
  get hitHeld() { return this.down('hit'); }
  get hitPressed() { return this.just('hit'); }
  get specialPressed() { return this.just('special'); }
  get specialHeld() { return this.down('special'); }
  get guardPressed() { return this.just('guard'); }
  get guardHeld() { return this.down('guard'); }
}
