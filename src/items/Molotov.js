import { PLAYER } from '../config.js';
import { itemById } from './items.js';

/**
 * The molotov in the world: the BOTTLE that is thrown (it tumbles through the air and breaks on the first thing it touches) and the FIRE PATCH it leaves on the floor.
 * The host simulates both; the online guest only shows them where the host says. What happens when it breaks is in GameScene.shatter.
 */
export const BOTTLE_R = 5;
const STEPS = 16;                                           // the tumble is drawn in 16 turns of 22.5 degrees: whole-pixel pictures made once, never a smeared rotation
const G = PLAYER.gravity;
export const PATCH_LIFE = 4.2, PATCH_HALF = 21, PATCH_TICK = 0.5;

/** the molotov's held picture (frame f) turned by `step` of 16 turns (dir -1 = thrown to the left: mirrored and turning the other way). Nearest-pixel, made once per picture */
export function spinTexture(scene, item, f, step, dir) {
  const v = item.frames[f % item.frames.length], key = `spin_${item.id}_${f % item.frames.length}_${step}_${dir}`;
  const S = Math.ceil(Math.hypot(v.w, v.h)) + 2, half = S / 2;
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, S, S), c = tex.getContext(), a = step * (Math.PI * 2 / STEPS) * (dir > 0 ? 1 : -1);
    const ca = Math.cos(a), sa = Math.sin(a), ax = dir > 0 ? v.ax : v.w - v.ax;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - half, dy = y + 0.5 - half;                                     // from the centre of the picture (= the middle of the bottle) ...
      const sx = dx * ca + dy * sa, sy = -dx * sa + dy * ca;                              // ... turned back into the unturned picture
      let ix = Math.floor(sx + ax), iy = Math.floor(sy + v.ay);
      if (ix < 0 || iy < 0 || ix >= v.w || iy >= v.h) continue;
      if (dir < 0) ix = v.w - 1 - ix;
      const j = (iy * v.w + ix) * 4; if (v.px[j + 3] < 128) continue;
      c.fillStyle = `rgb(${v.px[j]},${v.px[j + 1]},${v.px[j + 2]})`; c.fillRect(x, y, 1, 1);
    }
    tex.refresh();
  }
  return key;
}

export class Bottle {
  constructor(scene, { id, owner = null, x, y, vx = 0, vy = 0, sim = true, facing = 1, item = null }) {
    this.scene = scene; this.id = id; this.owner = owner; this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.kind = 'bottle'; this.sim = sim; this.facing = facing;
    this.t = 0; this.dead = false; this.tx = x; this.ty = y; this.item = item || itemById('molotov');
    this.sprite = scene.add.image(x, y, spinTexture(scene, this.item, 0, 0, facing)).setDepth(6);
    this.look();
  }
  look() {
    const step = Math.floor(this.t * 18) % STEPS, f = Math.floor(this.scene.time.now / 90) % this.item.frames.length;
    this.sprite.setTexture(spinTexture(this.scene, this.item, f, step, this.facing)).setPosition(Math.round(this.x), Math.round(this.y));
  }
  update(dt) {
    const s = this.scene, a = s.arena, R = BOTTLE_R;
    const y0 = this.y + R; this.t += dt; this.vy += G * dt; this.x += this.vx * dt; this.y += this.vy * dt;
    const gy = s.groundAt(this.x, y0); let hit = null, broke = false;
    for (const f of s.targets) {
      if (f.dead || f === this.owner || this.t < 0.05) continue;
      const b = f.body;
      if (this.x > b.left - R && this.x < b.right + R && this.y > b.top - R && this.y < b.bottom + R) { hit = f; break; }
    }
    if (this.y + R >= gy) { this.y = gy - R; broke = true; }
    if (!s.open && (this.x < R || this.x > a.w - R || this.y < R)) { this.x = Math.max(R, Math.min(a.w - R, this.x)); this.y = Math.max(R, this.y); broke = true; }
    if (this.x < -120 || this.x > a.w + 120 || this.y > a.h + 160) { this.dead = true; return; }      // flew off the stage
    this.look();
    if (hit || broke) { this.dead = true; s.shatter({ x: Math.round(this.x), y: Math.round(this.y), owner: this.owner, target: hit }); }
  }
  view(dt) {
    const k = Math.min(1, dt * 30 + 0.1);
    if (Math.abs(this.tx - this.x) + Math.abs(this.ty - this.y) > 60) { this.x = this.tx; this.y = this.ty; } else { this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; }
    this.t += dt; this.look();
  }
  destroy() { this.dead = true; this.sprite.destroy(); }
}

/** the flames on the floor: they burn for a few seconds and hurt (a little, over and over) whoever stands in them, except whoever threw it */
export class FirePatch {
  constructor(scene, { id, owner = null, x, y = scene.arena.gy, sim = true }) {
    this.y = y; this.scene = scene; this.id = id; this.owner = owner; this.x = Math.round(x); this.sim = sim; this.age = 0; this.dead = false; this.tick = PATCH_TICK * 0.5;
    this.sprite = scene.add.sprite(this.x, y, 'fx_patch', 0).setOrigin(25 / 51, 31 / 32).setDepth(5);
    this.sprite.play('fx_patch_loop');
    if (sim) scene.sfx.play('fireStart', { x: this.x, vol: 0.7 });      // (the guest hears it from the host's event)
  }
  update(dt) {
    this.age += dt; this.tick -= dt;
    if (this.age > PATCH_LIFE - 0.7) this.sprite.setAlpha(Math.floor(this.age * 14) % 2 ? 0.55 : 1);      // flickers out
    if (this.age >= PATCH_LIFE) { this.dead = true; return; }
    if (!this.sim || this.tick > 0) return;
    this.tick = PATCH_TICK;
    const gy = this.y;
    for (const f of this.scene.targets) {
      if (f === this.owner || f.dead) continue;
      const b = f.body;
      if (b.right > this.x - PATCH_HALF && b.left < this.x + PATCH_HALF && b.bottom > gy - 24 && b.top < gy) this.scene.burn(f, this);
    }
  }
  destroy() { this.dead = true; this.sprite.destroy(); }
}
