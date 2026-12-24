/** Hard-edged pixel painting on a 2D canvas: the shapes every made-up thing (worlds, weapons, pets, bosses) is drawn with. */
export function poly(c, pts, col) {
  let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  c.fillStyle = col;
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(c.canvas.height - 1, Math.ceil(y1)); y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= y + 0.5) !== (b[1] <= y + 0.5)) xs.push(a[0] + (y + 0.5 - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) c.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])), 1);
  }
}
export function line(c, x0, y0, x1, y1, w, col) {
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1, s = Math.max(1, Math.round(w)); c.fillStyle = col;
  for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n - s / 2), Math.round(y0 + (y1 - y0) * i / n - s / 2), s, s);
}
export function ell(c, x, y, rx, ry, col, a0 = -1, a1 = 1) {      // a0..a1: which part of the height (-1 top .. 1 bottom)
  c.fillStyle = col; for (let j = Math.round(ry * a0); j <= Math.round(ry * a1); j++) { const h = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / (ry || 1)) ** 2))); if (h > 0) c.fillRect(Math.round(x) - h, Math.round(y) + j, h * 2, 1); }
}
export const disc = (c, x, y, r, col) => ell(c, x, y, r, r, col);
export const box = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/** a chequer of single pixels: two colours that melt into each other */
export function dither(c, x, y, w, h, col, step = 2) { c.fillStyle = col; for (let j = 0; j < h; j++) for (let i = (j % 2) * (step / 2); i < w; i += step) c.fillRect(Math.round(x + i), Math.round(y + j), 1, 1); }
export function canvas(w, h) { const t = document.createElement('canvas'); t.width = Math.max(1, Math.round(w)); t.height = Math.max(1, Math.round(h)); return t; }
/** draw with fn(ctx), then a 1 px warm dark outline all the way round and flat light / shade tones of each pixel's own colour, lit from the top left: the look of every small object */
export function thing(w, h, fn, ink = '#3d222a') {
  const t = canvas(w, h), c = t.getContext('2d', { willReadFrequently: true }); fn(c);
  const im = c.getImageData(0, 0, w, h), d = im.data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127, edge = [], tone = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!on(x, y)) { if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) edge.push([x, y]); continue; }
    const i = (y * w + x) * 4, lit = !on(x, y - 1) || !on(x - 1, y), dim = !on(x, y + 1) || !on(x + 1, y);
    if (lit === dim || d[i] + d[i + 1] + d[i + 2] < 200) continue;      // corners between the two, thin parts and eyes keep their colour
    const [to, k] = lit ? [[255, 240, 190], 0.34] : [[74, 24, 84], 0.28];
    tone.push([x, y, `rgb(${[0, 1, 2].map((n) => Math.round(d[i + n] + (to[n] - d[i + n]) * k)).join(',')})`]);
  }
  for (const [x, y, col] of tone) { c.clearRect(x, y, 1, 1); c.fillStyle = col; c.fillRect(x, y, 1, 1); }
  c.fillStyle = ink; for (const [x, y] of edge) c.fillRect(x, y, 1, 1);
  return t;
}
/** put a canvas in the texture list under `key` and give back the key to use. A picture that is still on screen is never thrown away: the same size is painted over, another size gets a new key. All gone when the scene ends (at once: the next one may want the same names) */
export function tex(scene, key, cv) {
  const T = scene.textures; let k = key, n = 0;
  while (T.exists(k)) { const c = T.get(k).getSourceImage(); if (c.width === cv.width && c.height === cv.height && c.getContext) { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(cv, 0, 0); T.get(k).source[0].update(); return k; } k = `${key}~${++n}`; }
  T.addCanvas(k, cv); if (!scene.wildTex) { scene.wildTex = new Set(); scene.events.once('destroy', () => { scene.wildTex = null; }); }
  if (!scene.wildTex.size) scene.events.once('shutdown', () => { const l = [...scene.wildTex]; scene.wildTex.clear(); l.forEach((q) => T.exists(q) && T.remove(q)); });
  scene.wildTex.add(k); return k;
}
export const texOnce = (scene, key, make) => { if (!scene.textures.exists(key)) scene.textures.addCanvas(key, make()); return key; };
