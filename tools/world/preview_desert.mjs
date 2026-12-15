// Renders the desert stage at a few screen sizes so you can look at it:  node tools/world/preview_desert.mjs   -> /tmp/desert_*.png
// The stage itself is drawn at runtime by src/levels/desert.js; this only runs the same code in Node and saves pictures.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { createRequire } from 'module'; import { pathToFileURL, fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
globalThis.P = require(path.join(here, '..', '..', 'vendor', 'pixel.js'));
const tmp = path.join(os.tmpdir(), 'desert_module.mjs'); fs.copyFileSync(path.join(here, '..', '..', 'src', 'levels', 'desert.js'), tmp);
const { buildDesert } = await import(pathToFileURL(tmp).href);
const out = process.argv[2] || os.tmpdir();
for (const [name, W, H] of [['landscape', 480, 270], ['wide', 633, 293], ['ultrawide', 780, 300]]) {
  const gy = H - Math.round(H * 0.12); const t = Date.now();
  globalThis.P.save(buildDesert(W, H, gy), path.join(out, `desert_${name}.png`)); console.log(name, W + 'x' + H, 'floor y=' + gy, (Date.now() - t) + 'ms');
}
