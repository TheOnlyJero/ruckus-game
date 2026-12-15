// Drifting low-poly clouds for stages with a sky. Sprites come from tools/world/make_clouds.js.
// They float to the right at their own slow speed (small = far = slower), appear at random heights and gaps, and
// are drawn between the sky and the mountains. Positions snap to whole pixels so the art stays crisp.
export const CLOUD_KEYS = ['big_a', 'big_b', 'big_c', 'mid_a', 'mid_b', 'small_a', 'small_b', 'long', 'tiny'];

export class Clouds {
  // tint: optional colour (0xRRGGBB) the cloud sprites are multiplied by, e.g. 0xffa070 for a sunset. White/none keeps them as drawn.
  constructor(scene, W, skyH, depth, tint = null) {
    this.scene = scene; this.W = W; this.skyH = skyH; this.depth = depth; this.tint = tint;
    this.list = [];
    this.target = Math.max(4, Math.round(W / 110));          // how many are around at once
    this.wait = 0;
    for (let i = 0; i < this.target; i++) this.spawn(Math.random() * W);      // start with a sky that is already populated
  }
  spawn(x) {
    const key = CLOUD_KEYS[Math.floor(Math.random() * CLOUD_KEYS.length)];
    const img = this.scene.add.image(0, 0, 'cloud_' + key).setOrigin(0, 0).setDepth(this.depth);
    if (this.tint != null) img.setTint(this.tint);
    const far = Math.min(1, img.width / 140);                 // 0 = small/far, 1 = big/near
    const top = 4, bottom = Math.max(top + 1, this.skyH - 30 - img.height);
    const y = Math.round(top + (bottom - top) * (0.15 + 0.85 * Math.random() * (1 - 0.4 * far)));
    const c = { img, x: x == null ? -img.width - 2 : x, y, v: 2.5 + 5 * far + Math.random() * 2 };      // px per second
    img.setPosition(Math.round(c.x), y);
    this.list.push(c);
  }
  /** change the tint of every cloud now and for the ones that appear later (null = no tint) */
  setTint(tint) { this.tint = tint; for (const c of this.list) { if (tint == null) c.img.clearTint(); else c.img.setTint(tint); } }
  update(dt) {
    for (const c of this.list) { c.x += c.v * dt; c.img.x = Math.round(c.x); }
    this.list = this.list.filter((c) => (c.x > this.W + 2 ? (c.img.destroy(), false) : true));
    this.wait -= dt;
    if (this.list.length < this.target && this.wait <= 0) { this.spawn(null); this.wait = 2 + Math.random() * 8; }      // random gaps between arrivals
  }
}
