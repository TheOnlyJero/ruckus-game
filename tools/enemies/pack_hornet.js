// Packs the hornet frames (flipped to face right) into assets/enemies/hornet.png + hornet.json
const fs = require('fs'); const path = require('path');
const P = require(process.env.CODIXEL + '/core/pixel.js');
const { hover, sting, hurt } = require('./step6_anim.js');
const flip = (b) => { const o = new P.Buf(b.w, b.h); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) o.px[y * b.w + (b.w - 1 - x)] = b.px[y * b.w + x]; return o; };
const rows = [['hover', hover, 90, true], ['sting', sting, null, false], ['hurt', hurt, 90, false]];
const FW = 56, FH = 56, COLS = 8, out = new P.Buf(FW * COLS, FH * rows.length);
const anims = {};
rows.forEach(([name, fr, d, loop], r) => {
  fr.forEach((b, i) => { const f = flip(b); for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) out.px[(r * FH + y) * out.w + i * FW + x] = f.px[y * FW + x]; });
  anims[name] = { row: r, frames: fr.length, delaysMs: fr.map((_, i) => name === 'sting' ? [110,110,140,50,50,80,90,100][i] : d), loop };
});
const out2 = path.resolve(__dirname, '../../assets/enemies');
P.save(out, out2 + '/hornet.png');
fs.writeFileSync(out2 + '/hornet.json', JSON.stringify({ frameWidth: FW, frameHeight: FH, columns: COLS, rows: rows.length, facing: 'right', animations: anims }, null, 2));
console.log('ok', out.w, out.h);
