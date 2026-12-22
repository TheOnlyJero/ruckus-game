import { PLAYER, UNITS } from '../config.js';
import { ITEMS } from './items.js';

/**
 * The bomb in the world: thrown (flies, bounces, goes off when it hits a fighter or its fuse runs out) or dropped as a mine (sits there, arms itself, goes off when
 * an opponent comes close). The HOST simulates it (update); the online guest only shows it where the host says (view).
 * What the explosion does is in GameScene.explode. A bomb that goes off on the ground makes the fire pillar, one that goes off in the air makes the round blast.
 */
export const BOMB_R = 5;             // how big it is (px): from its centre to the bottom of the sprite, so it rests exactly ON the ground, not in it
const G = PLAYER.gravity;

/** a scene texture of one held frame of an item (made once). Returns { key, ox, oy }: the key and the origin that puts the sprite's anchor on its position */
export function itemFrameTexture(scene, item, i) {
  const v = item.frames[i % item.frames.length], key = `item_${item.id}_${i % item.frames.length}`;
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, v.w, v.h), c = tex.getContext();
    for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) { const j = (y * v.w + x) * 4; if (v.px[j + 3] < 128) continue; c.fillStyle = `rgb(${v.px[j]},${v.px[j + 1]},${v.px[j + 2]})`; c.fillRect(x, y, 1, 1); }
    tex.refresh();
  }
  return { key, ox: Math.round(v.ax) / v.w, oy: Math.round(v.ay) / v.h };      // whole-pixel anchor: placed on whole pixels, the picture is never blurred
}

export class Bomb {
  /** sim = true on the host (it moves and goes off by itself), false on the guest (it is placed from snapshots) */
  constructor(scene, { id, owner = null, x, y, vx = 0, vy = 0, kind = 'throw', fuse = 1.9, sim = true, facing = 1, item = null, scale = 1 }) {
    this.scene = scene; this.id = id; this.owner = owner; this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.kind = kind; this.fuse = kind === 'mine' ? Math.max(fuse, 4) : fuse;
    this.t = 0; this.sim = sim; this.facing = facing; this.grounded = false; this.dead = false; this.tx = x; this.ty = y; this.frame = -1;
    this.scale = scale; this.R = BOMB_R * scale;      // (a bigger bomb, thrown by a big enemy: the same item, drawn bigger)
    this.item = item || ITEMS[0];      // (the thrower's own item: a new item with the bomb's behaviour flies as its own picture)
    this.sprite = scene.add.image(x, y, itemFrameTexture(scene, this.item, 0).key).setDepth(6).setScale(scale);
    this.look();
  }
  /** the picture: the fuse's flame flickers; a mine blinks once it is armed */
  look() {
    const f = Math.floor(this.scene.time.now / 90) % this.item.frames.length;
    if (f !== this.frame) { this.frame = f; const t = itemFrameTexture(this.scene, this.item, f); this.sprite.setTexture(t.key).setOrigin(t.ox, t.oy); }
    this.sprite.setFlipX(false).setPosition(Math.round(this.x), Math.round(this.y));      // (it is round: no flipping, which would move the fuse to the other side of a whole-pixel anchor)
    this.sprite.setAlpha(this.kind === 'mine' && this.t > 0.5 && Math.floor(this.t * 6) % 2 ? 0.7 : 1);
  }

  /** host: one step. Returns nothing; sets `dead` and asks the scene to explode when it goes off */
  update(dt) {
    const s = this.scene, a = s.arena, R = this.R;
    this.t += dt; this.fuse -= dt;
    const y0 = this.y + R; this.vy += G * dt; this.x += this.vx * dt; this.y += this.vy * dt;
    this.grounded = false; const gy = s.groundAt(this.x, y0);
    if (this.y + R >= gy) {                                                         // the floor: a small bounce, then it rolls to a stop
      this.y = gy - R; this.grounded = true;
      if (this.vy > 90 * UNITS) this.vy = -this.vy * 0.38; else this.vy = 0;
      this.vx *= Math.max(0, 1 - 7 * dt);
      if (this.kind === 'mine') this.vx = 0;
    }
    if (!s.open) {                                                                    // a closed room: the walls and the ceiling bounce it
      if (this.x < R) { this.x = R; this.vx = Math.abs(this.vx) * 0.6; }
      if (this.x > a.w - R) { this.x = a.w - R; this.vx = -Math.abs(this.vx) * 0.6; }
      if (this.y < R) { this.y = R; this.vy = Math.abs(this.vy) * 0.5; }
    } else if (this.x < -120 || this.x > a.w + 120 || this.y > a.h + 160) { this.dead = true; return; }      // flew off the stage
    if (this.facing !== Math.sign(this.vx) && Math.abs(this.vx) > 20) this.facing = Math.sign(this.vx);
    // goes off: on contact with an opponent (a thrown bomb), when one gets close (an armed mine), or when the fuse runs out
    let boom = this.fuse <= 0;
    for (const f of s.targets) {
      if (boom || f.dead || f === this.owner) continue;
      if (this.owner && this.owner.team === -1 && f.team === -1) continue;      // (a bomb an enemy threw flies past the other enemies; the blast still hurts them)
      const b = f.body;
      if (this.kind === 'throw' && this.t > 0.05 && this.x > b.left - R && this.x < b.right + R && this.y > b.top - R && this.y < b.bottom + R) boom = true;
      else if (this.kind === 'mine' && this.t > 0.5 && Math.abs(f.x - this.x) < 22 && this.y > b.top - 10 && this.y < b.bottom + 8) boom = true;
    }
    this.look();
    if (boom) { this.dead = true; if (this.grounded || this.y + R >= gy - 2) s.explode({ x: Math.round(this.x), y: gy, owner: this.owner, kind: 'pillar' });      // on the ground: the pillar burns up from the floor line itself
      else s.explode({ x: Math.round(this.x), y: Math.round(this.y), owner: this.owner, kind: 'blast' }); }
  }

  /** guest: glide to where the host says it is */
  view(dt) {
    const k = Math.min(1, dt * 30 + 0.1);
    if (Math.abs(this.tx - this.x) + Math.abs(this.ty - this.y) > 60) { this.x = this.tx; this.y = this.ty; } else { this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; }
    this.t += dt; this.look();
  }

  destroy() { this.dead = true; this.sprite.destroy(); }
}
