// Tiny 3x5 pixel font drawn onto canvas textures (cached), so numbers and labels stay crisp at any zoom.
const G = {
  '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'], '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '###', '..#', '###'], '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'], '7': ['###', '..#', '..#', '.#.', '.#.'], '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'], '%': ['#.#', '..#', '.#.', '#..', '#.#'], 'x': ['...', '#.#', '.#.', '#.#', '...'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
  S: ['###', '#..', '###', '..#', '###'], B: ['##.', '#.#', '##.', '#.#', '##.'], L: ['#..', '#..', '#..', '#..', '###'],
  O: ['###', '#.#', '#.#', '#.#', '###'], C: ['###', '#..', '#..', '#..', '###'], K: ['#.#', '#.#', '##.', '#.#', '#.#'],
};
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const OUT = 'rgb(22,16,26)';

/** returns the texture key for `str` in colour `col` ([r,g,b]); makes it the first time. Each glyph is 3x5 art px at `scale`, with a 1 px dark drop shadow. */
export function pixelText(scene, str, col, scale = 2) {
  const key = `txt_${str}_${col.join('-')}_${scale}`;
  if (scene.textures.exists(key)) return key;
  const w = (str.length * 4 - 1) * scale + 2, h = 5 * scale + 2;   // +2 for the shadow
  const tex = scene.textures.createCanvas(key, w, h), c = tex.getContext();
  const draw = (ox, oy, color) => {
    c.fillStyle = color;
    [...str].forEach((ch, i) => (G[ch] || G['0']).forEach((row, y) => [...row].forEach((v, x) => { if (v === '#') c.fillRect(ox + (i * 4 + x) * scale, oy + y * scale, scale, scale); })));
  };
  draw(2, 2, OUT);                                  // hard drop shadow down and right: readable on any stage, and the digits keep their holes
  draw(0, 0, rgb(col));
  tex.refresh();
  return key;
}
