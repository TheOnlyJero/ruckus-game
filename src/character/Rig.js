import { paintSkin } from './SkinFx.js';
import { stampHat } from '../cosmetics/hats.js';
import { WING_PALETTE, WING_SETS } from './wingData.js';
import { stampItem, stampItemRot } from '../items/items.js';
import { tentaclePoints, restingTentacles } from './Tentacles.js';

// RUCKUS stickman rig. Everything is measured in DESIGN UNITS (the 64x64 design from character.py)
// and drawn at a smaller pixel scale. Angles are measured from "straight down"; + = toward the way he faces.
export const DESIGN = {
  thigh: 10, shin: 10, upperArm: 7.3, foreArm: 7.3, torso: 15, headUp: 7, headR: 5,
  torsoW: 5.4, neckW: 3.2, legW: [4.0, 3.6], armW: [3.4, 3.0],   // [near, far]
  hipSpread: [-1.4, 1.2], shoulderSpread: [-2.4, 2.4],           // side-view offsets of the near/far limb roots
  footCentreY: 58,                                               // a foot's centre rests here (its round tip ends at 60)
  centreX: 32,
};
export const COLORS = { near: [12, 12, 12], far: [78, 78, 78] };

const sin = Math.sin, cos = Math.cos;

/** Pose -> joint positions. The lowest foot is locked to the ground line, so feet never float or sink. */
export function solvePose(p) {
  const D = DESIGN;
  const legs = [0, 1].map((i) => {
    const th = p.leg[i][0], k = p.leg[i][1];
    return { th, k, dy: D.thigh * cos(th) + D.shin * cos(th - k) };
  });
  const hipY = D.footCentreY - Math.max(legs[0].dy, legs[1].dy) - p.lift;
  const hip = [D.centreX + p.dx, hipY];
  const u = [sin(p.lean), -cos(p.lean)];          // along the torso, hip -> shoulder
  const n = [cos(p.lean), sin(p.lean)];           // across the torso (toward the front)
  const sh = [hip[0] + D.torso * u[0], hip[1] + D.torso * u[1] - p.rise];
  const head = [sh[0] + D.headUp * sin(p.headLean), sh[1] - D.headUp * cos(p.headLean) - p.rise * 0.2];
  const J = { hip, shoulder: sh, head, headLean: p.headLean, headPitch: p.headPitch || 0, headYaw: p.headYaw || 0, legs: [], arms: [] };      // headLean: a hat tilts with the head
  for (let i = 0; i < 2; i++) {
    const root = [hip[0] + n[0] * D.hipSpread[i], hip[1] + n[1] * D.hipSpread[i]];
    const th = p.leg[i][0], k = p.leg[i][1];
    const knee = [root[0] + D.thigh * sin(th), root[1] + D.thigh * cos(th)];
    const foot = [knee[0] + D.shin * sin(th - k), knee[1] + D.shin * cos(th - k)];
    J.legs.push({ root, knee, foot });
    const a = p.arm[i][0], e = p.arm[i][1];
    const ar = [sh[0] + n[0] * D.shoulderSpread[i], sh[1] + n[1] * D.shoulderSpread[i]];
    const el = [ar[0] + D.upperArm * sin(a), ar[1] + D.upperArm * cos(a)];
    const hand = [el[0] + D.foreArm * sin(a + e), el[1] + D.foreArm * cos(a + e)];
    J.arms.push({ root: ar, elbow: el, hand });
  }
  return J;
}

/**
 * Draws joints as round-capped limbs at K x supersampling, then averages each KxK block and keeps the pixel
 * if at least half of it is covered. That is the same method that made the approved sprites, so it looks the same:
 * crisp pixels, no anti-aliasing. Works with no Phaser, so the pose lab can use it too.
 */
export const WING_PAD = 48;      // the wings' own picture is this much bigger than the fighter on every side
export class StickmanRenderer {
  constructor({ size = 48, scale = 0.7, feetRow = 45, K = 6, thick = 1, headMul = 1, cover = 0.5, colors = COLORS, hat = null, item = null, shape = null } = {}) {
    this.shape = shape;      // null = the stickman. Else a build: { d: DESIGN overrides, v: [shoulder width, waist width] (a V-shaped torso), delt, fist (disc radii), back: how far the back item sits out }
    this.colors = colors; this.cover = cover; this.thick = thick; this.headMul = headMul;
    this.hat = hat;      // an entry of HATS (src/cosmetics/hats.js) or null
    this.item = item; this.itemFrame = 0; this.itemHeld = false;      // an entry of ITEMS (src/items/items.js) or null. Carried on the back; itemHeld = in the near hand (throwing). itemFrame picks the flicker frame
    this.wing = null;      // the ANGEL's wings: null, or { open: 0..1, front: false = on the back / true = wrapped round the front (the shield, the wing attacks), far: 0..1 (the far wing's own openness; default open - 0.1) }
    this.F = size; this.S = scale; this.Fy = feetRow; this.K = K;
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size * K; return c; };
    this.cvFar = mk(); this.cvNear = mk(); this.cvHead = mk();
    this.cxFar = this.cvFar.getContext('2d', { willReadFrequently: true });
    this.cxNear = this.cvNear.getContext('2d', { willReadFrequently: true });
    this.cxHead = this.cvHead.getContext('2d', { willReadFrequently: true });
    this.out = new ImageData(size, size);
  }

  map(pt) { // design units -> supersampled pixels
    const { F, S, Fy, K } = this;
    if (this.puddle > 0.01) { const q = this.puddle; pt = [DESIGN.centreX + (pt[0] - DESIGN.centreX) * (1 + 0.5 * q), 60 - (60 - pt[1]) * (1 - 0.94 * q)]; }      // INK melts: everything sinks into the floor
    return [(F / 2 + (pt[0] - DESIGN.centreX) * S) * K, (Fy + (pt[1] - 60) * S) * K];
  }

  /** one wing picture onto the output. mirror = tips point backwards (on the back); over = overwrite the body (in front), else only fill empty pixels (behind him). dim darkens the far wing */
  stampWing(set, frame, cx, cy, mirror, over, dim, buf = this.out) {
    const fr = WING_SETS[set], f = fr[Math.max(0, Math.min(fr.length - 1, Math.round(frame * (fr.length - 1))))], o = buf.data, F = buf.width, H = buf.height, sc = this.S;
    for (let y = 0; y < f.rows.length; y++) {
      const row = f.rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row.charCodeAt(x); if (ch === 46) continue;      // '.'
        const dx = f.x + x, dy = f.y + y, c = WING_PALETTE[ch - 48], mx = mirror ? -dx - 1 : dx;
        const x0 = Math.round(cx + mx * sc), x1 = Math.max(x0 + 1, Math.round(cx + (mx + 1) * sc)), y0 = Math.round(cy + dy * sc), y1 = Math.max(y0 + 1, Math.round(cy + (dy + 1) * sc));      // (the picture is scaled up with the fighter in the lobby and on the win screen)
        for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) {
          if (tx < 0 || ty < 0 || tx >= F || ty >= H) continue;
          const i = (ty * F + tx) * 4; if (!over && o[i + 3]) continue;
          o[i] = c[0] * dim; o[i + 1] = c[1] * dim; o[i + 2] = c[2] * dim; o[i + 3] = 255;
        }
      }
    }
  }
  stampWings(J, front, buf = this.out, pad = 0) {
    // the roots sit on the upper back: from the shoulder a third of the way down the torso, a little behind it. It follows the torso, so when he leans or runs the wings stay on his back.
    const w = this.wing, S = this.S, K = this.K, hp = J.hip, sp = J.shoulder;
    const ux = sp[0] - hp[0], uy = sp[1] - hp[1], ul = Math.hypot(ux, uy) || 1, nx = uy / ul, ny = -ux / ul;      // (n = across the torso, to his front)
    const root = (down, behind) => { const m = this.map([sp[0] - ux * down - nx * behind, sp[1] - uy * down - ny * behind]); return [m[0] / K + pad, m[1] / K + pad]; };
    const open = w.open, far = w.far !== undefined ? w.far : open;
    if (front) {      // wrapped round the front: the far wing first, then the near one on top
      const a = root(0.2, -1), b = root(0.3, -1.5);
      this.stampWing('front', far, a[0], a[1], false, true, 0.84, buf); this.stampWing('front', open, b[0], b[1], false, true, 1, buf);
    } else {          // both wings spread from the shoulder blades, one to each side of him (the near one backwards, the far one forwards), behind the body
      const a = root(0.38, 1.5), b = root(0.34, -1);
      if (buf !== this.out) { this.stampWing('far', far, b[0], b[1], false, true, 0.92, buf); this.stampWing('near', open, a[0], a[1], true, true, 1, buf); }      // (on their own picture: the far wing first, the near one over it, and both over whatever is carried on his back)
      else { this.stampWing('near', open, a[0], a[1], true, false, 1, buf); this.stampWing('far', far, b[0], b[1], false, false, 0.92, buf); }
    }
  }

  stroke(ctx, pts, w) {
    ctx.lineWidth = w * this.thick * this.S * this.K; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); pts.forEach((q, i) => { const m = this.map(q); i ? ctx.lineTo(m[0], m[1]) : ctx.moveTo(m[0], m[1]); }); ctx.stroke();
  }

  /**
   * the item: carried ON THE BACK (the middle of the back, behind the torso), or in the near hand while thrown (itemHeld).
   * On the back it sits behind him on whichever side he faces away from: the head turn tells us how: side view = out behind his back, facing us = straight behind the torso,
   * facing away = in front of the torso (that is his back to us).
   */
  stampItem(J) {
    const K = this.K, sc = this.S * this.headMul, it = this.item;
    if (it.rot) {                                                    // the sword: the blade follows the forearm when held, and rests diagonally across the back otherwise
      const sc2 = this.S * this.headMul;
      if (this.itemHeld) { const e = J.arms[0].elbow, h = J.arms[0].hand, hd = this.map(h); stampItemRot(this.out, it, hd[0] / K, hd[1] / K, sc2 * (it.handScale || 1), this.itemFrame, Math.atan2(h[1] - e[1], h[0] - e[0]) - (it.baseRot || 0)); }
      else {
        let ux = J.shoulder[0] - J.hip[0], uy = J.shoulder[1] - J.hip[1]; const len = Math.hypot(ux, uy) || 1; ux /= len; uy /= len;
        const turn = Math.cos(J.headYaw || 0), nx = -uy, ny = ux, b = this.map([J.hip[0] + ux * len * 0.82 - nx * 3.2 * turn, J.hip[1] + uy * len * 0.82 - ny * 3.2 * turn]);
        stampItemRot(this.out, it, b[0] / K, b[1] / K, sc2 * (it.backScale || 1), this.itemFrame, Math.PI * 0.72 - (it.baseRot || 0), true);
      }
      return;
    }
    if (this.itemHeld) {
      const hd = this.map(J.arms[0].hand); stampItem(this.out, it, hd[0] / K + it.hold[0] * sc, hd[1] / K + it.hold[1] * sc, sc * (it.handScale || 1), this.itemFrame);
      if (it.grip) {                                                  // a gripped item (the gun): his hand is drawn again on top, closed round the handle
        const F = this.out.width, o = this.out.data, c = this.colors.near, R = it.grip * sc, hx = hd[0] / K, hy = hd[1] / K;
        for (let y = Math.max(0, Math.floor(hy - R)); y < Math.min(F, Math.ceil(hy + R)); y++) for (let x = Math.max(0, Math.floor(hx - R)); x < Math.min(F, Math.ceil(hx + R)); x++) {
          if (!this.nearMask[y * F + x] || Math.hypot(x + 0.5 - hx, y + 0.5 - hy) > R) continue;
          const i = (y * F + x) * 4; o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = 255;
        }
      }
      return;
    }
    if (it.backLayer && this.backSeparate) return;      // (drawn as its own picture behind all the fighters: Fighter.itemLook)
    let ux = J.shoulder[0] - J.hip[0], uy = J.shoulder[1] - J.hip[1]; const len = Math.hypot(ux, uy) || 1; ux /= len; uy /= len;      // along the torso, hip -> shoulder
    const turn = Math.cos(J.headYaw || 0), nx = -uy, ny = ux, up = len * 0.6, out = ((this.shape && this.shape.back) || DESIGN.torsoW / 2 + 1.4) * turn;               // n = across the torso, toward the front: the back is -n
    const b = this.map([J.hip[0] + ux * up - nx * out, J.hip[1] + uy * up - ny * out]);
    const bk = it.back || [0, 0];      // an item that is long or tilted sits a little further back / higher so that it can be seen: [back, up] in sprite pixels
    stampItem(this.out, it, Math.round(b[0] / K - bk[0] * sc * (0.4 + 0.6 * turn)), Math.round(b[1] / K - bk[1] * sc), sc * (it.backScale || 1), this.itemFrame, turn >= 0, it.backFlip);
  }

  /** OCTO's tentacles: tapering curves (see Tentacles.js) */
  tentacles(ctx, list) {
    for (const tn of list) {
      const pts = tentaclePoints(tn);
      for (let i = 0; i < pts.length - 1; i++) this.stroke(ctx, [pts[i], pts[i + 1]], (pts[i][2] + pts[i + 1][2]) / 2);
    }
  }
  disc(ctx, pt, r) { const m = this.map(pt); ctx.beginPath(); ctx.arc(m[0], m[1], r * this.thick * this.S * this.K, 0, Math.PI * 2); ctx.fill(); }
  /** the V: a trapezoid across the torso, wide at the shoulders, narrow at the waist. Seen from the side it is thin, seen from the front it is wide */
  vTorso(ctx, J) {
    const [ws, wh] = this.shape.v, f = 0.4 + 0.6 * Math.abs(Math.sin(J.headYaw || 0));
    let ux = J.shoulder[0] - J.hip[0], uy = J.shoulder[1] - J.hip[1]; const len = Math.hypot(ux, uy) || 1; ux /= len; uy /= len;
    const nx = -uy, ny = ux, q = (b, w, s) => this.map([b[0] + nx * w * f * s / 2, b[1] + ny * w * f * s / 2]);
    const pts = [q(J.shoulder, ws, 1), q(J.shoulder, ws, -1), q(J.hip, wh, -1), q(J.hip, wh, 1)];
    ctx.beginPath(); pts.forEach((m, i) => (i ? ctx.lineTo(m[0], m[1]) : ctx.moveTo(m[0], m[1]))); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2.2 * this.thick * this.S * this.K; ctx.lineJoin = 'round'; ctx.stroke();      // (rounds the corners)
  }

  /** INK: runny feet in a small puddle, drips off the arms, a curl on the head. t = his own clock */
  inkBody(n, J, t) {
    const q = this.puddle || 0, fr = (v) => v - Math.floor(v), low = Math.max(J.legs[0].foot[1], J.legs[1].foot[1]), hx = J.hip[0];
    for (const l of J.legs) this.disc(n, l.foot, 2.9);
    if (low > 56 && (this.inkGround ?? true) || q > 0.2) { const w = 7.5 + 1.2 * Math.sin(t * 3) + 5 * q, x = (J.legs[0].foot[0] + J.legs[1].foot[0]) / 2; this.stroke(n, [[x - w, 59.2], [x + w + 1, 59.2]], 2.2 + 3.4 * q); this.disc(n, [x + w + 4.4 + Math.sin(t * 2), 59.6], 0.9); }
    if (q > 0.5) { for (let i = 0; i < 3; i++) this.disc(n, [hx - 8 + i * 8, 60 - 30 * (0.5 + 0.5 * Math.sin(t * 11 + i * 2))], 2.2); return; }
    const drip = (p, k, len) => { const u = fr(t * 0.55 + k), l = Math.min(1, u * 1.6) * len; this.stroke(n, [p, [p[0], p[1] + l]], 1.7); if (u > 0.62) this.disc(n, [p[0], p[1] + len + (u - 0.62) * 34], 1.2); };
    drip(J.arms[0].elbow, 0.1, 4.5); drip(J.arms[1].hand, 0.55, 5); drip([J.hip[0] - 3, J.hip[1] - 2], 0.8, 5);
    const h = J.head, s = Math.sin(t * 2.4); this.stroke(n, [[h[0] - 1, h[1] - 3.6], [h[0] - 3.4, h[1] - 7.6], [h[0] - 6.6 - s * 0.6, h[1] - 7.4 + s * 0.5]], 2.4); this.disc(n, [h[0] - 7.4 - s * 0.6, h[1] - 6.2 + s * 0.5], 1.5);
  }
  /** the wet shine: a few light pixels on the side the light comes from */
  inkShine(J) {
    const c = this.colors.near.map((v) => Math.round(v + (255 - v) * 0.62)), d = this.colors.near.map((v, i) => Math.round(v + ([150, 130, 230][i] - v) * 0.45)), F = this.F, o = this.out.data, nm = this.nearMask, u = Math.max(1, Math.round(this.S));
    const put = (p, dx, dy, w, h, col) => { const m = this.map(p), x0 = Math.round(m[0] / this.K + dx * this.S), y0 = Math.round(m[1] / this.K + dy * this.S); for (let y = y0; y < y0 + h * u; y++) for (let x = x0; x < x0 + w * u; x++) { if (x < 0 || y < 0 || x >= F || y >= F || !o[(y * F + x) * 4 + 3]) continue; const i = (y * F + x) * 4; o[i] = col[0]; o[i + 1] = col[1]; o[i + 2] = col[2]; } };
    void nm; if (this.puddle > 0.5) { put([DESIGN.centreX, 58], -8, -1, 7, 1, c); put([DESIGN.centreX, 58], 2, -1, 3, 1, d); return; }
    put(J.head, -3, -3, 2, 1, c); put(J.head, -4, -2, 1, 2, c); put(J.head, 1, 3, 2, 1, d); const q = [(J.shoulder[0] + J.hip[0]) / 2, (J.shoulder[1] + J.hip[1]) / 2]; put(q, -2, -4, 1, 4, c); put(q, -2, 1, 1, 1, c); put(q, 1, 0, 1, 4, d);
  }

  /** seen from the front a wide body has its arms out at the sides of the V and its legs apart; from the side they stay in line. Moves every joint of a limb sideways (across the torso) */
  spread(J, sp) {
    const fr = Math.abs(Math.sin(J.headYaw || 0));
    if (fr < 0.01) return J;
    let ux = J.shoulder[0] - J.hip[0], uy = J.shoulder[1] - J.hip[1]; const len = Math.hypot(ux, uy) || 1; ux /= len; uy /= len;
    const nx = -uy, ny = ux, mv = (pt, o) => [pt[0] + nx * o, pt[1] + ny * o];
    const ao = [-1, 1].map((sg) => sg * fr * sp.v[0] * 0.3), lo = [-1, 1].map((sg) => sg * fr * (sp.leg || 2.4));
    const arms = J.arms.map((a, i) => ({ root: mv(a.root, ao[i]), elbow: mv(a.elbow, ao[i]), hand: mv(a.hand, ao[i]) }));
    const legs = J.legs.map((l, i) => ({ root: mv(l.root, lo[i]), knee: mv(l.knee, lo[i]), foot: mv(l.foot, lo[i]) }));
    return { ...J, arms, legs, plain: J };
  }

  render(J0) {
    this.lastJ = J0;      // (the fighter reads the hand from it: the yo-yo's string, the gun's nozzle)
    let J = J0;
    const sp = this.shape, D = sp && sp.d ? { ...DESIGN, ...sp.d } : DESIGN, { F, K } = this;
    if (sp && sp.v) J = this.spread(J, sp);      // (the hat and the item below use the plain joints; drawing uses the spread ones)
    for (const cx of [this.cxFar, this.cxNear, this.cxHead]) { cx.clearRect(0, 0, F * K, F * K); cx.strokeStyle = cx.fillStyle = '#fff'; }
    // far layer (grey): far leg, far arm
    const octo = !!(sp && sp.octo), tents = octo ? (J0.tent || restingTentacles(J0)) : null;
    if (octo) this.tentacles(this.cxFar, tents.filter((t) => t.row === 'far')); else this.stroke(this.cxFar, [J.legs[1].root, J.legs[1].knee, J.legs[1].foot], D.legW[1]);
    this.stroke(this.cxFar, [J.arms[1].root, J.arms[1].elbow, J.arms[1].hand], D.armW[1]);
    if (sp && sp.delt) this.disc(this.cxFar, J.arms[1].root, sp.delt * 0.9);
    if (sp && sp.fist) this.disc(this.cxFar, J.arms[1].hand, sp.fist * 0.9);
    // near layer (black): near leg, torso, near arm, neck, head
    const n = this.cxNear;
    if (octo) this.tentacles(n, tents.filter((t) => t.row === 'near')); else this.stroke(n, [J.legs[0].root, J.legs[0].knee, J.legs[0].foot], D.legW[0]);
    this.stroke(n, [J.hip, J.shoulder], D.torsoW);
    if (sp && sp.v) this.vTorso(n, J);
    this.stroke(n, [J.arms[0].root, J.arms[0].elbow, J.arms[0].hand], D.armW[0]);
    if (sp && sp.delt) this.disc(n, J.arms[0].root, sp.delt);
    if (sp && sp.fist) this.disc(n, J.arms[0].hand, sp.fist);
    this.stroke(n, [J.head, J.shoulder], D.neckW);
    const ink = !!(sp && sp.ink); if (ink) { this.inkT = (this.inkT || 0) + 1 / 60; this.inkBody(n, J, this.inkT); }
    const h = this.map(J.head), hc = this.cxHead; hc.beginPath(); hc.arc(h[0], h[1], D.headR * (1 - 0.5 * (this.puddle || 0)) * this.headMul * this.S * K, 0, Math.PI * 2); hc.fill();

    const far = this.cxFar.getImageData(0, 0, F * K, F * K).data, near = this.cxNear.getImageData(0, 0, F * K, F * K).data, hd = this.cxHead.getImageData(0, 0, F * K, F * K).data;
    const nm = this.nearMask || (this.nearMask = new Uint8Array(F * F)); nm.fill(0);
    const o = this.out.data, W = F * K, need = K * K * 255 * this.cover, needHead = K * K * 255 * 0.5;
    for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
      let sf = 0, sn = 0, sh = 0;
      for (let j = 0; j < K; j++) { let i = ((y * K + j) * W + x * K) * 4 + 3; for (let m = 0; m < K; m++, i += 4) { sf += far[i]; sn += near[i]; sh += hd[i]; } }
      const p = (y * F + x) * 4;
      if (sn >= need) nm[y * F + x] = 1;
      if (sn >= need || sh >= needHead) { o[p] = this.colors.near[0]; o[p + 1] = this.colors.near[1]; o[p + 2] = this.colors.near[2]; o[p + 3] = 255; }
      else if (sf >= need) { o[p] = this.colors.far[0]; o[p + 1] = this.colors.far[1]; o[p + 2] = this.colors.far[2]; o[p + 3] = 255; }
      else o[p + 3] = 0;
    }
    if (ink) this.inkShine(J);
    if (sp && sp.fx) paintSkin(this, J);      // (a fighter that is more than a stickman: SkinFx.js)
    if (this.wing && this.wingSeparate) {      // the fighter keeps the wings on a bigger picture of their own (not cut off at the edge, and behind every other fighter when they are on his back)
      const WP = this.wingPad || WING_PAD, W = F + 2 * WP, wb = this.wbuf || (this.wbuf = new ImageData(W, W)); wb.data.fill(0);
      if (this.item && !this.itemHeld && !this.wing.front) {      // what he carries on his back goes BEHIND the wings: it is drawn on the wings' picture first
        const sc = this.scratch || (this.scratch = new ImageData(F, F)), keep = this.out; sc.data.fill(0); this.out = sc; this.stampItem(J0); this.out = keep;
        for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) { const i = (y * F + x) * 4; if (!sc.data[i + 3]) continue; const q = ((y + WP) * W + x + WP) * 4; wb.data[q] = sc.data[i]; wb.data[q + 1] = sc.data[i + 1]; wb.data[q + 2] = sc.data[i + 2]; wb.data[q + 3] = 255; }
        this.itemOnWings = true;
      } else this.itemOnWings = false;
      this.stampWings(J0, !!this.wing.front, wb, WP);
    }
    else if (this.wing && !this.wing.front) this.stampWings(J0, false);      // wings on the back: only into empty pixels, so they sit behind him
    if (this.item && !(this.wingSeparate && this.itemOnWings)) this.stampItem(J0);      // the item goes on the back (or in the hand), under the hat
    if (this.wing && this.wing.front && !this.wingSeparate) this.stampWings(J0, true);      // wings wrapped round the front go over the body
    const hh = this.fxHead && sp && sp.fx ? this.map(this.fxHead) : h; if (this.hat) stampHat(this.out, (this.hatMood && this.hat.states && this.hat.states[this.hatMood]) || this.hat, hh[0] / K, hh[1] / K, this.S * this.headMul, (J.headLean || 0) + (this.sway || 0), J.headPitch || 0, J.headYaw || 0);      // the hat goes on last, on top of everything
    return this.out;
  }
}
