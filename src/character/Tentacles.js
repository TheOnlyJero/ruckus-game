/**
 * OCTO's tentacles: six of them hang from the torso and act as his legs. Each tip is planted on the ground in the WORLD, so when he runs the tips slide back and
 * then step forward again, over whatever floor is there (a platform edge, a step: the tip finds the floor under it, or droops off the edge). In the air they curl up
 * under him and flutter, when he is hurt they flail, and in an attack the two front ones become the "legs" of the pose (a lash).
 * Works with no Phaser (the renderer and the pose lab can use it).
 *
 * Everything is in DESIGN units, drawn facing right (the sprite is mirrored when he faces left).
 */
const SLOTS = [   // [row, forward offset of the tip's home from the body, where on the torso it grows (0 = hip, 1 = a bit up)]
  ['far', -17, 0.0], ['far', -6, 0.4], ['far', 9, 0.8],
  ['near', -12, 0.2], ['near', 3, 0.6], ['near', 16, 1.0],
];
const ease = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) ** 3, cl = (k) => Math.max(0, Math.min(1, k));
const deg = (a) => (a * Math.PI) / 180, polar = (r, a) => [r * Math.cos(deg(a)), r * Math.sin(deg(a))];
/**
 * OCTO's attacks are choreographed with the tentacles themselves, not with leg poses. A plan says, for a move at a moment (ph: 'w' windup, 's' strike, 'r' recover; k: 0..1 through that part),
 * which tentacles go where (design units from the hip: x forward, y down) and how slack they are. [tentacle, x, y, slack, whip]
 * The tentacles blend in over the windup and fade back to walking over the recovery.
 */
const PLANS = {
  o_lash: (ph, k) => { const s = ph === 's' ? out(k) : ph === 'r' ? 1 : 0, c = ph === 'w' ? ease(k) : 1;
    return [[5, -12 + (60 + 12) * s, 14 - 16 * s, 14 - 12 * s, s], [4, -8 + (46 + 8) * out(cl(s * 1.3 - 0.3)), 18 - 12 * s, 12, s]]; },
  o_whip: (ph, k) => { const s = ph === 's' ? out(k) : ph === 'r' ? 1 : 0, a = -145 + 160 * s, r = 30 + 28 * s, p = polar(r, a), a2 = -150 + 150 * out(cl(s * 1.25 - 0.25)), p2 = polar(24 + 22 * s, a2);
    return [[5, p[0], p[1], 8 - 6 * s, s], [4, p2[0], p2[1], 10, s]]; },
  o_up: (ph, k) => { const s = ph === 's' ? out(k) : ph === 'r' ? 1 : 0;
    return [[3, -6, 8 - 66 * s, 10 - 8 * s, s], [4, 4, 6 - 70 * s, 10 - 8 * s, s], [5, 12 + 6 * s, 4 - 60 * s, 10 - 8 * s, s], [2, -14, 10 - 56 * s, 10 - 6 * s, s]]; },
  o_low: (ph, k) => { const s = ph === 's' ? out(k) : ph === 'r' ? 1 : 0;
    return [[5, -26 + 84 * s, 21, 6, s], [2, -20 + 64 * s, 21, 8, s], [4, -14 + 50 * out(cl(s * 1.2 - 0.2)), 21, 8, s]]; },
  o_air: (ph, k) => { const t = ph === 'w' ? 0 : ph === 's' ? k : 1, r = 30 + 8 * Math.sin(t * Math.PI), out2 = [5, 4, 3, 2].map((i, n) => { const p = polar(r - n * 3, 40 + n * 90 + 450 * t); return [i, p[0], p[1] + 4, 4, 1]; });
    return out2; },
  o_dive: (ph, k) => { const s = ph === 's' ? out(k) : ph === 'r' ? 1 : 0;
    return [[3, -8, 6 + 30 * s, 8, s], [4, 2, 6 + 36 * s, 8, s], [5, 12, 6 + 34 * s, 8, s], [2, 6, 6 + 32 * s, 8, s]]; },
  reel: (ph, k) => { const s = ph === 's' ? out(k) : ph === 'r' ? 1 : 0;
    return [[5, -14 + 96 * s, 12 - 16 * s, 12 - 11 * s, s], [4, -6 + 36 * s, 14 - 8 * s, 10, s]]; },
  o_jab: () => [[5, 30, 21, 6, 0], [3, -28, 21, 6, 0]],      // a punch: the tentacles brace wide
  o_cross: () => [[5, 34, 21, 6, 0], [3, -32, 21, 6, 0], [2, 10, 22, 6, 0]],
};
const REACH = 17, STEP_T = 0.1;

export class TentacleSet {
  constructor() {
    this.tips = SLOTS.map(([row, off]) => ({ row, off, wx: null, lift: -1, x0: 0, tg: 0, y: 58, ph: Math.random() * 6 }));
    this.t = 0; this.air = 0; this.flail = 0; this.planW = 0; this.lastWx = null;
  }
  /**
   * c = { wx, facing, vx, vy, onGround, hurt, moving: a move is on, floorAt(x) -> world y of the floor under x (or null = nothing there), feetY, hip: [x, y] (design), torso: [ux, uy], lashFoot: [[x,y],[x,y]] (design) }
   * returns [{ row, root: [x, y], tip: [x, y], sag, amp, ph, planted }] in design units.
   */
  update(dt, c) {
    this.t += dt;
    const f = c.facing || 1, vxs = c.vx * f, air = c.onGround ? 0 : 1;
    this.air += (air - this.air) * (1 - Math.exp(-(air ? 18 : 22) * dt));
    this.flail += ((c.hurt ? 1 : 0) - this.flail) * (1 - Math.exp(-16 * dt));
    // the move in progress: which part of it (windup / strike / recovery) and how far through, and how strongly the plan holds the tentacles
    const mv = c.move, plan = mv && PLANS[mv.plan || mv.name] ? PLANS[mv.plan || mv.name] : null; let ph = 'w', pk = 0, pw = 0;      // (a fighting style's move names the plan it borrows: mv.plan)
    if (plan) { const [w, a, r] = mv.t, at = c.at; if (at < w) { ph = 'w'; pk = cl(at / w); pw = ease(pk); } else if (at < w + a) { ph = 's'; pk = cl((at - w) / a); pw = 1; } else { ph = 'r'; pk = cl((at - w - a) / r); pw = 1 - ease(pk); } }
    this.planW += (pw - this.planW) * (1 - Math.exp(-30 * dt)); const plans = plan ? plan(ph, pk) : null, pl = {}; if (plans) for (const q of plans) pl[q[0]] = q;
    const lead = Math.max(-5, Math.min(11, vxs * 0.05)), stepping = this.tips.filter((p) => p.lift >= 0).length;
    let started = 0;
    const out = this.tips.map((p, i) => {
      if (p.wx == null) p.wx = c.wx + f * p.off;
      const rel = (p.wx - c.wx) * f;                                         // where the planted tip is, in front of (+) or behind (-) the body
      if (p.lift < 0 && c.onGround) {
        const far = rel < p.off - REACH || rel > p.off + REACH + 2 || (Math.abs(vxs) < 25 && Math.abs(rel - p.off) > REACH * 1.25);
        if (far && stepping + started < 4) { p.lift = 0; p.x0 = p.wx; p.tg = c.wx + f * (p.off + lead + (vxs > 8 ? 9 : vxs < -8 ? -9 : 0)); started++; }
      } else if (p.lift >= 0) {
        p.lift += dt / STEP_T * (1 + Math.min(1, Math.abs(vxs) / 160));
        const k = Math.min(1, p.lift); p.wx = p.x0 + (p.tg - p.x0) * (k * k * (3 - 2 * k));
        if (p.lift >= 1) p.lift = -1;
      }
      if (!c.onGround && p.lift >= 0) p.lift = -1;
      // the floor under the tip: its height, or a droop when the floor ends
      const fl = c.floorAt ? c.floorAt(p.wx) : null;
      const gy = fl == null ? c.feetY + 16 : fl;
      const planted = 58 + Math.min(4, gy - c.feetY) + 1;      // (+1: with its thickness the tip's lowest pixel is then on the floor, like a foot)
      const arc = p.lift >= 0 ? Math.sin(Math.min(1, p.lift) * Math.PI) * (6 + Math.min(5, Math.abs(vxs) * 0.03)) : 0;
      const gTip = [32 + (p.wx - c.wx) * f, planted - arc];
      if (!c.onGround) { p.wx = c.wx + f * p.off; }                         // (in the air they follow him)
      const hip = c.hip, flutter = Math.sin(this.t * 14 + p.ph + i) * 2.2;
      const aTip = [hip[0] + p.off * 0.55 - vxs * 0.025 * f * 0 - Math.max(-6, Math.min(6, vxs * 0.03)), hip[1] + 15 + Math.max(-6, Math.min(8, c.vy * 0.03)) + flutter];
      let tip = [gTip[0] + (aTip[0] - gTip[0]) * this.air, gTip[1] + (aTip[1] - gTip[1]) * this.air];
      let slackSet = null, whip = 0;
      if (pl[i] && this.planW > 0.01) { const q = pl[i], w = this.planW, tx = hip[0] + q[1], ty = hip[1] + q[2]; tip = [tip[0] + (tx - tip[0]) * w, tip[1] + (ty - tip[1]) * w]; slackSet = q[3]; whip = q[4] * w; }
      const fl2 = this.flail;
      if (fl2 > 0.02) tip = [tip[0] + Math.sin(this.t * 22 + i * 1.7) * 7 * fl2, tip[1] - 5 * fl2 + Math.cos(this.t * 19 + i) * 5 * fl2];
      const [row, , up] = SLOTS[i];
      const root = [c.hip[0] + c.torso[0] * 6 * up, c.hip[1] + c.torso[1] * 6 * up];
      const dist = Math.hypot(tip[0] - root[0], tip[1] - root[1]);
      return { row, root, tip, sag: slackSet != null ? slackSet : Math.max(1, 21 - dist * 0.5), amp: p.lift >= 0 ? 1.6 + Math.min(1.6, Math.abs(vxs) * 0.008) : 0.7 + 2.2 * this.air + 3.5 * fl2 + Math.min(1.2, Math.abs(vxs) * 0.006) + (slackSet != null ? 0.6 + 2.4 * whip : 0), ph: p.ph + i, planted: p.lift < 0 && !this.air, out: i < 3 ? -1 : 1, t: this.t };
    });
    return out;
  }
}

/** one tentacle as a list of [x, y, width] points (a cubic curve: it splays out from the torso, droops, arrives at the tip; with a travelling wave along it) */
export function tentaclePoints(tn, n = 14, w0 = 4.4, w1 = 1.9) {
  const [x0, y0] = tn.root, [x3, y3] = tn.tip, side = Math.sign(x3 - x0) || tn.out;
  const x1 = x0 + side * 9, y1 = y0 + 3, x2 = x3 - side * 2, y2 = y3 - tn.sag;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, a = (1 - k) ** 3, b = 3 * (1 - k) ** 2 * k, c = 3 * (1 - k) * k * k, d = k ** 3;
    let x = a * x0 + b * x1 + c * x2 + d * x3, y = a * y0 + b * y1 + c * y2 + d * y3;
    const env = Math.sin(Math.PI * k) * (tn.planted ? 0.6 : 1);
    y += Math.sin(tn.t * 9 + tn.ph + k * 6) * tn.amp * 0.55 * env; x += Math.cos(tn.t * 8 + tn.ph + k * 5) * tn.amp * 0.35 * env;
    pts.push([x, y, w0 + (w1 - w0) * k]);
  }
  return pts;
}

/** a still pose for places that draw a fighter without animating him (the victory screen): tentacles resting under the body */
export function restingTentacles(J) {
  const u = [J.shoulder[0] - J.hip[0], J.shoulder[1] - J.hip[1]], len = Math.hypot(u[0], u[1]) || 1, torso = [u[0] / len, u[1] / len];
  return SLOTS.map(([row, off, up], i) => {
    const root = [J.hip[0] + torso[0] * 6 * up, J.hip[1] + torso[1] * 6 * up], tip = [32 + off * 1.1, 60];
    return { row, root, tip, sag: Math.max(1, 21 - Math.hypot(tip[0] - root[0], tip[1] - root[1]) * 0.5), amp: 0.6, ph: i * 1.3, planted: true, out: i < 3 ? -1 : 1, t: 0 };
  });
}
