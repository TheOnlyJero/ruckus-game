// The world camera of a match. Pick a mode, call update() once a frame; nothing else may scroll or zoom cameras.main.
//   'fixed'   the level is exactly the screen (every small arena)
// Whatever the zoom, the floor line stays at the same height on the screen (this.floor, px from the bottom).
//   'follow'  one player per screen (solo, versus a bot, online): scrolls smoothly after him and stops at the ends of the level. Out of lives: it follows a teammate.
//   'group'   two players on ONE screen: zooms out as they move apart, down to CAM.minZoom. Further apart than that it stays with one of them and the other gets an O> arrow.
import { isPC } from '../input/device.js';

export const CAM = {
  follow: 7,          // how fast it catches up (higher = stiffer)
  ahead: 34,          // looks this far ahead of where he is running, px
  minZoom: 0.75,      // 'group': never smaller than this (1 = normal size, 0.5 = half)
  groupPad: 90,       // 'group': room kept beside the outermost players, px
  zoomSpeed: 4,
  touchFloor: 0.31,   // touch screens: the floor line sits at least this far up the screen, above the buttons (only this player's camera moves, the level is the same for everybody)
  punchZoom: 1.45, punchTime: 1.3,      // the close-up on the last K.O.
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** how far up the screen (px from the bottom) the floor line sits for this player */
export const floorOnScreen = (view, world) => { const own = world.h - world.gy; return isPC() ? own : Math.max(own, Math.round(view.h * CAM.touchFloor)); };

export class LevelCamera {
  constructor(scene, mode) {
    this.s = scene; this.mode = mode; this.cam = scene.cameras.main; this.view = scene.view; this.world = scene.arena;
    this.floor = floorOnScreen(this.view, this.world);
    this.z = 1; this.cx = this.world.w / 2; this.cy = this.world.h - this.view.h / 2; this.lead = 0; this.anchor = null; this.punch = null; this.first = true;
    this.minZoom = CAM.minZoom; this.group = null;      // (a mode may let 'group' zoom out further, and say who it looks at: a function that returns fighters)
    this.direct = null;      // a mode takes the camera: { all: true } = the whole level, { x } = this place
  }
  /** what is on screen now, in world pixels */
  get rect() { const w = this.view.w / this.z, h = this.view.h / this.z; return { x: this.cx - w / 2, y: this.cy - h / 2, w, h }; }
  sees(x, y = null, pad = 0) { const r = this.rect; return x >= r.x - pad && x <= r.x + r.w + pad && (y === null || (y >= r.y - pad && y <= r.y + r.h + pad)); }
  /** a short close-up */
  closeUp(x, y) { this.punch = { x, y, t: CAM.punchTime }; }

  /** who a 'follow' camera follows: me, or once I am out for good the nearest one still in */
  subject() {
    const all = this.s.fighters, me = all[this.s.meIx || 0] || all[0];
    if (!me || me.stocks > 0) return me;
    return all.filter((f) => f.stocks > 0 && !f.dead).sort((a, b) => Math.abs(a.x - this.cx) - Math.abs(b.x - this.cx))[0] || me;
  }
  want(dt) {
    const V = this.view, W = this.world.w, D = this.direct;
    if (D) return D.all ? { x: W / 2, z: Math.min(1, V.w / W) } : { x: D.x, z: 1 };
    if (this.mode === 'follow') {
      const f = this.subject(); if (!f || f.dead) return { x: this.cx, z: 1 };                    // (knocked out: it waits there until he is back)
      const vx = f.puppet ? f.vx : f.body.velocity.x;
      this.lead += (clamp(vx / 170, -1, 1) * CAM.ahead - this.lead) * Math.min(1, dt * 2.5);
      return { x: f.x + this.lead, z: 1 };
    }
    if (this.mode === 'group') {
      const l = (this.group ? this.group() : this.s.fighters).filter((f) => !f.dead); if (!l.length) return { x: this.cx, z: this.z };
      const a = Math.min(...l.map((f) => f.x)), b = Math.max(...l.map((f) => f.x)), need = b - a + 2 * CAM.groupPad, max = V.w / this.minZoom;
      if (need <= max) { this.anchor = null; return { x: (a + b) / 2, z: Math.min(1, V.w / need) }; }
      if (!this.anchor || this.anchor.dead) this.anchor = l.slice().sort((p, q) => Math.abs(p.body.velocity.x) - Math.abs(q.body.velocity.x))[0];      // too far apart: stay with the one who is not running off
      const dir = this.anchor.x > (a + b) / 2 ? -1 : 1;                                           // (he stands near the far edge, so the view reaches toward the other one)
      return { x: this.anchor.x + dir * (max / 2 - CAM.groupPad), z: this.minZoom };
    }
    return { x: W / 2, z: 1 };
  }
  update(dt) {
    const V = this.view, W = this.world.w, H = this.world.h, t = this.want(dt); let y = null, k = CAM.follow, kz = CAM.zoomSpeed;
    if (this.punch) { const p = this.punch; p.t -= dt; if (p.t <= 0) this.punch = null; else { t.x = p.x; y = p.y; t.z = CAM.punchZoom; k = 11; kz = 11; } }
    if (this.direct && this.direct.all) { k = kz = 8; }
    if (this.first) { this.first = false; k = kz = 1e9; }
    this.z += (t.z - this.z) * Math.min(1, dt * kz); if (Math.abs(this.z - t.z) < 0.002) this.z = t.z;
    const hw = V.w / this.z / 2, hh = V.h / this.z / 2;
    const tx = 2 * hw >= W ? W / 2 : clamp(t.x, hw, W - hw), bottom = this.world.gy + this.floor / this.z - hh, ty = y === null ? bottom : clamp(y, hh, bottom);      // the ends of the level, and the floor line always at the same height on the screen
    this.cx += (tx - this.cx) * Math.min(1, dt * k); this.cy += (ty - this.cy) * Math.min(1, dt * (y === null && this.mode !== 'fixed' ? 30 : k));
    if (2 * hw < W) this.cx = clamp(this.cx, hw, W - hw); else this.cx = W / 2;
    if (y === null && this.mode !== 'fixed' && this.z <= 1) this.cy = bottom;
    if (Math.abs(this.cx - tx) < 0.2) this.cx = tx; if (Math.abs(this.cy - ty) < 0.2) this.cy = ty;
    const r = (v) => (this.z === 1 ? Math.round(v) : v);
    if (this.flip && this.flip !== 1) this.cam.setZoom(this.z, this.z * this.flip); else this.cam.setZoom(this.z);      /* (flip: the CHAMBER turning upside down) */ this.cam.setScroll(r(this.cx - V.w / 2), r(this.cy - V.h / 2));
  }
}
