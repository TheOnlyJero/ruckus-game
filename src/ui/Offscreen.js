// O> : the other fighters you cannot see. A dot in his colour and an arrow at the edge of the screen he is behind, with his name; gone as soon as he is back in view.
import { pixelText } from './PixelText.js';

export const OFFSCREEN = {
  margin: 10,          // he counts as out of sight when he is this far past the edge, px of the world
  inset: 14,           // how far from the edge of the screen the dot sits
  yMin: 62, yMax: 0.4, // the arrows stay below the HUD and above the pause and touch buttons (yMax: fraction of the screen height)
  gap: 22,             // two arrows on the same side keep this distance
  blink: 0.35,         // arrows of somebody in danger (over 150%) blink at this period, s
};
const ARROW = ['#.....', '###...', '#####.', '######', '#####.', '###...', '#.....'];

export class Offscreen {
  constructor(scene) {
    this.s = scene;
    if (!scene.textures.exists('off_arrow')) {                         // a small pixel arrow pointing right, white with a dark rim
      const t = scene.textures.createCanvas('off_arrow', 9, 9), c = t.getContext(), on = (x, y) => (ARROW[y] || '')[x] === '#';
      for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) { const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => on(x + a, y + b)); if (on(x, y) || near) { c.fillStyle = on(x, y) ? '#fff' : '#14121a'; c.fillRect(x + 1, y + 1, 1, 1); } }
      t.refresh();
    }
    this.marks = scene.fighters.map((f, i) => ({
      f, dot: scene.uiAdd.image(0, 0, scene.match.icon(f.colors.near)).setDepth(65).setVisible(false), arrow: scene.uiAdd.image(0, 0, 'off_arrow').setDepth(65).setVisible(false),
      name: scene.uiAdd.image(0, 0, pixelText(scene, scene.fighters.length > 2 || scene.isHorde || scene.netSession ? `P${i + 1}` : f.fname, scene.match.teamCol(f), 1, 1)).setDepth(65).setVisible(false),
    }));
  }
  update() {
    const s = this.s, cam = s.camera, r = cam.rect, V = s.view, O = OFFSCREEN, used = { l: [], r: [] };
    for (const m of this.marks) {
      const f = m.f, out = f.x < r.x - O.margin ? -1 : f.x > r.x + r.w + O.margin ? 1 : 0, show = !!out && !f.dead && s.match.state !== 'over' && !cam.punch;
      for (const o of [m.dot, m.arrow, m.name]) o.setVisible(show); if (!show) continue;
      let y = Math.round(Math.max(O.yMin, Math.min(V.h * O.yMax, (f.y - r.y) * cam.z))); const side = used[out < 0 ? 'l' : 'r'];
      const free = (v) => v >= O.yMin && v <= V.h * O.yMax && side.every((q) => Math.abs(q - v) >= O.gap);
      if (!free(y)) for (let v = O.yMin; v <= V.h * O.yMax; v++) if (free(v)) { y = v; break; }      // (taken: the first free place from the top)
      side.push(y);
      const x = out < 0 ? O.inset + 8 : V.w - O.inset - 8;             // dot, then the arrow on the outside:  <O   O>
      m.dot.setPosition(x, y); m.arrow.setPosition(x + out * 11, y).setFlipX(out < 0); m.name.setPosition(x, y - 10);
      m.arrow.setAlpha(f.percent > 150 && Math.floor(s.time.now / 1000 / O.blink) % 2 ? 0.25 : 1);
    }
  }
}
