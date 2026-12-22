// THE BIG LEVEL (the Moonlit Ruins): the numbers for a level much wider than the screen, and the PILLAR GATES at its two ends.
//   the generator that fills it is ruins.js, the camera that scrolls over it is src/camera/LevelCamera.js, the O> arrows are src/ui/Offscreen.js
import { PLAYER } from '../config.js';

export const LEVEL = {
  scale: 5,            // how many screens wide the level is (a stage asks for it with `big: true` in arena.js)
  onlineScreen: 600,   // online the level must be the same for everybody, so its "screen" is this wide (level = scale x this)
  onlineH: 270,        // ... and this high
  boomPct: 300,        // this much damage and you blow up on the spot (the sides are far away, so a ring-out alone would be rare)
  boomWarn: 240,       // from here on the percent blinks
  respawnDist: 110,    // you come back this far from the nearest fighter who is still in
};

export const GATE = {
  width: 64,           // the two pillars of a gate fill this much at each end; players stop at the inside
  top: 121,            // how high the pillars are above the ground
  launch: 380,         // knocked back at least this fast (px/s, sideways), you fly over the gate and out
  enemyPad: 8,
};

/** how wide and high the world is for a view of this size */
export const worldSize = (view, online) => (online ? { w: LEVEL.scale * LEVEL.onlineScreen, h: LEVEL.onlineH } : { w: LEVEL.scale * view.w, h: view.h });

/** where the pillars are drawn (ruins.js): two at each end, one in front of the other */
export const gatePillars = (W, gy) => [
  { x: 30, bottom: gy + 22, depth: -4.6, flip: true }, { x: 0, bottom: gy + 2, depth: -4.5, flip: false },
  { x: W - 64, bottom: gy + 22, depth: -4.6, flip: false }, { x: W - 34, bottom: gy + 2, depth: -4.5, flip: true },
];

/**
 * The gates only stop somebody on his way OUT, at any height: walking, jumping, rolling and weak hits end at the pillars. A hard hit (GATE.launch) carries him over the top, and then the usual rule
 * counts (too far outside = a lost stock). Whoever lands behind the pillars can come back in.
 */
export class Gates {
  constructor(scene) { this.s = scene; this.x0 = GATE.width; this.x1 = scene.arena.w - GATE.width; this.top = scene.arena.gy - GATE.top; }
  fighter(f) {
    if (f.dead) { f.gateX = null; return; }
    const b = f.body, x = b.center.x, lo = this.x0 + 6, hi = this.x1 - 6, was = f.gateX ?? x, out = x < lo ? -1 : x > hi ? 1 : 0; f.gateX = x;      // (the body is a step ahead of the picture here: it is the body that is stopped)
    if (!out || (out < 0 ? was < lo - 1 : was > hi + 1)) return;                  // inside, or already outside
    if (f.stun > 0 && b.velocity.x * out >= GATE.launch) {                        // launched: lifted over the top if he comes in too low
      const rise = b.bottom - this.top + 8;
      if (rise > 0) f.setVelocityY(Math.min(b.velocity.y, -Math.sqrt(2 * PLAYER.gravity * rise)));
      this.s.spark(Math.round(x), Math.round(f.y), [[255, 255, 255], [180, 140, 200]], 8); this.s.sfx.play('land', { x, vol: 1.2 });
      return;
    }
    b.position.x += (out < 0 ? lo : hi) - x; b.updateCenter(); f.gateX = b.center.x; if (b.velocity.x * out > 0) f.setVelocityX(0);
  }
  /** enemies walk only between the gates (a stunned one can be knocked out over them, a plane goes where it wants) */
  enemy(e) {
    if (e.dying || e.state === 'hurt' || e.d.noSep) return;
    const lo = this.x0 + GATE.enemyPad, hi = this.x1 - GATE.enemyPad;
    if (e.s && (e.s.mode === 'dash' || e.s.mode === 'return')) return;            // (the Big Eye's rush)
    if (e.x < lo) e.x = lo; else if (e.x > hi) e.x = hi;
  }
}
