const P = require("../../vendor/pixel.js");
// 5 tones, lit -> shaded (cool grey-blue shadows like the reference)
const T = [[255,255,255],[238,244,251],[208,221,238],[172,190,216],[136,158,192]];
const A = (c) => [c[0], c[1], c[2], 255];
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
// Bowyer-Watson Delaunay triangulation
function delaunay(pts) {
  const M = 1e5, st = [[-M, -M], [M, -M], [0, M]], P2 = [...pts, ...st], n = pts.length;
  let tris = [[n, n + 1, n + 2]];
  const circ = (t, p) => { const [a, b, c] = t.map(i => P2[i]); const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])); const ux = ((a[0] ** 2 + a[1] ** 2) * (b[1] - c[1]) + (b[0] ** 2 + b[1] ** 2) * (c[1] - a[1]) + (c[0] ** 2 + c[1] ** 2) * (a[1] - b[1])) / d, uy = ((a[0] ** 2 + a[1] ** 2) * (c[0] - b[0]) + (b[0] ** 2 + b[1] ** 2) * (a[0] - c[0]) + (c[0] ** 2 + c[1] ** 2) * (b[0] - a[0])) / d; return (p[0] - ux) ** 2 + (p[1] - uy) ** 2 < (a[0] - ux) ** 2 + (a[1] - uy) ** 2; };
  for (let i = 0; i < n; i++) {
    const bad = tris.filter(t => circ(t, P2[i])), edges = [];
    for (const t of bad) for (let k = 0; k < 3; k++) { const e = [t[k], t[(k + 1) % 3]]; const dup = bad.some(o => o !== t && o.includes(e[0]) && o.includes(e[1])); if (!dup) edges.push(e); }
    tris = tris.filter(t => !bad.includes(t)); for (const e of edges) tris.push([e[0], e[1], i]);
  }
  return tris.filter(t => t.every(i => i < n)).map(t => t.map(i => P2[i]));
}
// a cloud: angular top built from humps, nearly flat underside, tapered ends
function cloud(w, h, humps, sd, density) {
  seed = sd;
  const top = [], n = Math.max(6, Math.round(w / 9));
  const hs = Array.from({ length: humps }, (_, i) => ({ c: (i + 0.5 + (rnd() - 0.5) * 0.5) / humps, a: 0.5 + 0.5 * rnd() }));
  for (let i = 0; i <= n; i++) {
    const t = i / n; let y = 0;
    for (const b of hs) { const u = Math.abs(t - b.c) / (0.72 / humps); y = Math.max(y, b.a * Math.sqrt(Math.max(0, 1 - u * u))); }                   // rounded bumps, notches where they meet
    const edge = Math.min(1, Math.min(t, 1 - t) / 0.1), env = edge * edge * (3 - 2 * edge);                 // smooth taper at both tips
    top.push([t * w, h * 0.74 - h * 0.7 * y * env * (0.9 + 0.2 * rnd())]);
  }
  const bot = [], nb = Math.max(4, Math.round(w / 16));
  for (let i = nb; i >= 0; i--) { const t = i / nb, e = Math.sin(Math.PI * t) ** 0.6; bot.push([t * w, h * 0.74 + h * 0.24 * e * (0.35 + 0.65 * rnd()) * (i % 2 ? 1 : 0.55)]); }
  const sil = [...top, ...bot];
  const pts = sil.map(p => [p[0], p[1]]);
  const sp = Math.max(6, w / (density * 1.35));
  for (let t = 0; t < 800; t++) { const x = rnd() * w, y = rnd() * h; if (inPoly(sil, x, y) && pts.every(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 > sp * sp)) pts.push([x, y]); }
  const tris = delaunay(pts).filter(t => { const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3; return inPoly(sil, cx, cy); });
  const W = Math.ceil(w) + 2, H = Math.ceil(h) + 2, B = new P.Buf(W, H);
  const minY = Math.min(...sil.map(p => p[1])), maxY = Math.max(...sil.map(p => p[1]));
  P.Buf.prototype.poly.call(B, sil.map(p => [p[0] + 1, p[1] + 1]), A(T[1]));
  for (const t of tris) {
    const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
    const down = (cy - minY) / (maxY - minY), v = 0.7 * down ** 1.2 + 0.25 * (cx / w) + (rnd() - 0.5) * 0.42;      // darker toward the bottom and the right, with facet-to-facet variation
    let k = Math.max(0, Math.min(4, Math.floor(v * 4.4))); if (down > 0.62) k = Math.max(k, 3); if (down > 0.8 || (down > 0.62 && cx > w * 0.6)) k = 4;
    B.poly(t.map(p => [p[0] + 1, p[1] + 1]), A(T[k]));
  }
  let o = P.trim(B, 0); const nn = w >= 70 ? 2 : 1; for (let i = 0; i < nn; i++) o = P.outline(o, A([66, 42, 42]));
  return o;
}
const designs = [
  ['big_a', 132, 54, 4, 11, 9], ['big_b', 124, 52, 3, 21, 9], ['big_c', 112, 46, 3, 33, 8],
  ['mid_a', 84, 34, 3, 41, 7], ['mid_b', 76, 32, 2, 52, 7], ['small_a', 44, 22, 2, 61, 5], ['small_b', 36, 18, 2, 73, 5],
  ['long', 150, 24, 3, 83, 10], ['tiny', 24, 16, 1, 91, 4]
];
const out = [];
for (const [name, w, h, hu, sd, dn] of designs) { const b = cloud(w, h, hu, sd, dn); P.save(b, "assets/world/clouds/cloud_" + name + ".png"); out.push({ buf: b, label: name + " " + b.w + "x" + b.h }); console.log(name, b.w, b.h); }
// preview sheet on a sky-blue background, 3x
const SW = 560, SH = 330, S = new P.Buf(SW, SH);
for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) S.pset(x, y, A(P.mix([90,152,214],[140,190,232], y / SH).map(Math.round)));
const place = [[18,14,0],[300,10,1],[230,100,2],[14,112,3],[110,236,7],[410,108,5],[470,170,8],[286,196,4],[420,260,6]];
place.forEach(([x, y, i]) => S.sprite(out[i].buf, x, y));
P.save(S.scaled(2), "/tmp/clouds_sheet.png");
