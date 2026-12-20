const P = require(process.env.CODIXEL + "/core/pixel.js");
const fs = require("fs");
const { rig } = require("./step5_rig.js");
const W = 56, H = 56, OX = 10, OY = 14, TAU = Math.PI * 2;
const OUT = P.rgb(7, 6, 8);
const solid = (b, x, y) => x >= 0 && y >= 0 && x < b.w && y < b.h && (b.px[y * b.w + x] >>> 24) > 0;
function fixFrame(b) {
  // 1) pinholes left by rotation: an empty pixel with 3+ filled 4-neighbours takes its most common neighbour colour (2 passes)
  for (let pass = 0; pass < 2; pass++) {
    const add = [];
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      if (solid(b, x, y)) continue;
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => solid(b, x + dx, y + dy));
      if (n.length >= 3) { const cnt = new Map(); n.forEach(([dx, dy]) => { const c = b.px[(y + dy) * b.w + x + dx]; cnt.set(c, (cnt.get(c) || 0) + 1); }); add.push([x, y, [...cnt.entries()].sort((p, q) => q[1] - p[1])[0][0]]); }
    }
    add.forEach(([x, y, c]) => (b.px[y * b.w + x] = c));
  }
  // 2) uniform outline: every empty pixel touching (8-neighbour) a filled non-outline pixel becomes outline colour
  const o = [];
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    if (solid(b, x, y)) continue;
    let t = false;
    for (let dy = -1; dy <= 1 && !t; dy++) for (let dx = -1; dx <= 1; dx++) if (solid(b, x + dx, y + dy) && b.px[(y + dy) * b.w + x + dx] !== OUT) { t = true; break; }
    if (t) o.push(y * b.w + x);
  }
  o.forEach((i) => (b.px[i] = OUT));
  return dropStrays(b);
}
function comps(b) { const seen = new Uint8Array(b.px.length), list = []; for (let i = 0; i < b.px.length; i++) { if (seen[i] || !(b.px[i] >>> 24)) continue; const st = [i], c = []; seen[i] = 1; while (st.length) { const j = st.pop(); c.push(j); const x = j % b.w, y = (j / b.w) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= b.w || Y >= b.h) continue; const k = Y * b.w + X; if (!seen[k] && (b.px[k] >>> 24)) { seen[k] = 1; st.push(k); } } } list.push(c); } return list; }
function dropStrays(b) { const l = comps(b).sort((p, q) => q.length - p.length); l.slice(1).forEach((c) => c.forEach((i) => (b.px[i] = 0))); return b; }
const frame = (pose, o = {}) => { const b = new P.Buf(W, H); rig.draw(b, OX + (o.dx || 0), OY + (o.dy || 0), pose, {}); const n0 = comps(b); const f = fixFrame(fixFrame(b)); frame.log.push(n0.length + ">" + n0.slice(1).map((c) => c.length).join("+")); return f; };
frame.log = [];
// HOVER: 8 frames loop. wings beat twice per loop (fast buzz), body bobs once, abdomen counter-sways.
const hover = [];
for (let i = 0; i < 8; i++) {
  const t = i / 8, beat = Math.sin(t * TAU * 2), bob = Math.sin(t * TAU);
  hover.push(frame({
    body: { a: 0.04 * Math.sin(t * TAU + 1), dy: Math.round(bob * 1.4) },
    wingF: -0.12 - 0.5 * beat,
    wingB: -0.02 - 0.42 * Math.sin(t * TAU * 2 + 0.7),
    abdomen: 0.12 * Math.sin(t * TAU - 0.8),
    head: -0.05 * Math.sin(t * TAU + 0.5),
  }));
}
// STING: wind-up (abdomen curls back, flash), dart forward, jab with stinger, recover. 8 frames
const E = P.ease;
const stingKeys = [
  { dx: 0, dy: 0, ab: 0, wf: -0.1, h: 0 },        // 0 ready
  { dx: 2, dy: -1, ab: -0.45, wf: -0.5, h: 0.1 },  // 1 wind-up: abdomen back, wings up (telegraph)
  { dx: 3, dy: -2, ab: -0.6, wf: -0.6, h: 0.14 },  // 2 hold / flash
  { dx: -5, dy: 2, ab: 0.55, wf: 0.1, h: -0.1 },   // 3 DART
  { dx: -8, dy: 3, ab: 0.8, wf: 0.25, h: -0.14 },  // 4 jab
  { dx: -6, dy: 3, ab: 0.65, wf: 0.1, h: -0.1 },   // 5 hit hold
  { dx: -2, dy: 1, ab: 0.2, wf: -0.2, h: 0 },      // 6 recover
  { dx: 0, dy: 0, ab: 0.05, wf: -0.1, h: 0 },      // 7
];
const sting = stingKeys.map((k, i) => frame({ body: { dy: 0 }, abdomen: k.ab, wingF: k.wf + (i % 2 ? 0.15 : -0.15), wingB: k.wf * 0.8 + (i % 2 ? -0.1 : 0.1), head: k.h }, { dx: k.dx, dy: k.dy }));
// HURT: 4 frames: knocked back, wings flutter wide, abdomen curls, 1 white flash
const hurtKeys = [{ dx: 3, dy: -1, ab: -0.3, wf: -0.8 }, { dx: 5, dy: 0, ab: -0.5, wf: 0.5 }, { dx: 4, dy: 1, ab: -0.3, wf: -0.5 }, { dx: 1, dy: 0, ab: -0.1, wf: 0 }];
const flash = (b) => { const o = new P.Buf(b.w, b.h); for (let i = 0; i < b.px.length; i++) if (b.px[i] >>> 24) o.px[i] = b.px[i] === OUT ? OUT : P.rgb(255, 255, 255); return o; };
const hurt = hurtKeys.map((k, i) => { const f = frame({ abdomen: k.ab, wingF: k.wf, wingB: k.wf * 0.8, head: 0.12, body: { a: -0.1 } }, { dx: k.dx, dy: k.dy }); return i === 0 ? flash(f) : f; });
const sheetItems = [...hover.map((b, i) => ({ buf: b, label: "H" + i, scale: 3 })), ...sting.map((b, i) => ({ buf: b, label: "S" + i, scale: 3 })), ...hurt.map((b, i) => ({ buf: b, label: "X" + i, scale: 3 }))];
P.save(P.sheet(sheetItems, { cols: 8, gap: 4 }), "preview/hornet_frames.png");
// gifs on a light "chamber" floor colour
const bg = (b) => { const o = new P.Buf(b.w, b.h); o.clear([236, 238, 242]); for (let i = 0; i < b.px.length; i++) if (b.px[i] >>> 24) o.px[i] = b.px[i]; return o; };
const seq = [...hover, ...hover, ...sting, ...hover.slice(0, 4), ...hurt, ...hurt.slice(3), ...hover];
fs.writeFileSync("preview/hornet_anim.gif", P.gif(seq.map(bg), { delay: seq.map((_, i) => (i >= 16 && i < 24 ? 110 : 70)), scale: 6, loop: 0 }));
// motion check: wing pixels changed hover frame to frame
const ch = (a, b) => { let n = 0, t = 0; for (let i = 0; i < a.px.length; i++) { if ((a.px[i] >>> 24) || (b.px[i] >>> 24)) t++; if (a.px[i] !== b.px[i]) n++; } return (n / t * 100).toFixed(0) + "%"; };
console.log("hover frame-to-frame change:", hover.map((f, i) => ch(f, hover[(i + 1) % 8])).join(" "));
console.log("edge nubs/strips/holes in f0:", JSON.stringify(P.edgeCheck(hover[0])).slice(0, 160));
console.log("components before fix (n>sizes of detached bits):", frame.log.join("  "));
console.log("components after fix:", [...hover, ...sting, ...hurt].map((b) => comps(b).length).join(""));
module.exports = { hover, sting, hurt };
