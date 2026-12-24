import { pixelText } from '../ui/PixelText.js';
import { StickmanRenderer, solvePose } from '../character/Rig.js';
import { WING_PAD } from '../character/Rig.js';
import { SKINS } from '../character/characters.js';

const WHITE = [255, 255, 255], DARK = [24, 14, 52];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const SKY = [[16, 12, 70], [36, 18, 120], [76, 24, 160], [128, 34, 178], [196, 44, 170], [244, 76, 160]];     // deep blue-violet -> hot pink
const STREAK = [[255, 64, 168], [224, 44, 200], [255, 150, 214], [120, 200, 255], [255, 255, 255], [70, 110, 255], [255, 64, 168], [190, 70, 255]];
const ANGEL_SKY = [[84, 86, 138], [124, 108, 160], [170, 130, 174], [214, 160, 176], [240, 194, 182], [255, 226, 200]];      // the angel's win: a soft dawn, lilac to peach
const ANGEL_STREAK = [[255, 255, 255], [255, 241, 168], [226, 214, 255], [255, 255, 255], [255, 214, 190], [255, 255, 255]];
const rnd = (a, b) => a + Math.random() * (b - a);

const fresh = (scene, key, w, h) => { if (scene.textures.exists(key)) scene.textures.remove(key); return scene.textures.createCanvas(key, w, h); };
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

/**
 * The win screen: a neon speed-line sky, a "#1 CHAMPION" banner, the winner dropping in and doing the victory dance of their
 * character (data in characters.js), the winner's stats and the REMATCH / BACK TO LOBBY buttons. Everything is pixel art on the game grid.
 */
export class Victory {
  constructor(scene, match, winner) {
    this.s = scene; this.m = match; this.w = winner; this.t = 0; this.acc = 0; this.landed = false;
    const W = this.W = scene.view.w, H = this.H = scene.view.h, D = 100;
    this.items = [];
    const add = (o) => { this.items.push(o); return o; };

    // --- sky: flat bands, dithered only where two bands meet ---
    const holy = !!winner.character.wings, SKYC = holy ? ANGEL_SKY : SKY, STR = holy ? ANGEL_STREAK : STREAK;
    const bg = fresh(scene, 'vic_bg', W, H), c = bg.getContext(), img = c.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = Math.min(0.999, Math.max(0, (1 - x / W) * 0.62 + (y / H) * 0.3 + 0.02 * Math.sin((x * 0.6 + y) * 0.03) + 0.03));
      const f = v * (SKYC.length - 1), i = Math.floor(f), fr = f - i;
      const k = fr > 0.78 && fr - 0.78 > BAYER[(y & 3) * 4 + (x & 3)] * 0.22 ? i + 1 : i, col = SKYC[k], p = (y * W + x) * 4;
      img.data[p] = col[0]; img.data[p + 1] = col[1]; img.data[p + 2] = col[2]; img.data[p + 3] = 255;
    }
    c.putImageData(img, 0, 0); bg.refresh();
    this.bg = add(scene.uiAdd.image(0, 0, 'vic_bg').setOrigin(0, 0).setDepth(D).setAlpha(0));

    // --- stars (top right) ---
    this.stars = Array.from({ length: 46 }, () => add(scene.uiAdd.rectangle(Math.round(rnd(W * 0.35, W)), Math.round(rnd(0, H * 0.7)), 1, 1, 0xffffff).setOrigin(0, 0).setDepth(D + 1))).map((r) => ({ r, ph: rnd(0, 6.3) }));

    // --- speed lines: thin pixel streaks, all the same way, running along their own length ---
    this.streaks = [];
    for (let i = 0; i < 44; i++) {
      const sl = rnd(0.3, 0.55), len = Math.round(rnd(60, 240)), wd = Math.random() < 0.35 ? 1 : Math.random() < 0.5 ? 2 : Math.random() < 0.6 ? 4 : 7, col = STR[i % STR.length];
      const key = `vic_streak_${i}`, tw = Math.ceil(len * sl) + wd + 1, tex = fresh(scene, key, tw, len), g = tex.getContext();
      for (let y = 0; y < len; y++) {
        const fade = y < 6 || y > len - 6;                         // the ends thin out
        const x = Math.round(y * sl), w = fade && wd > 1 ? Math.max(1, wd - 1) : wd;
        g.fillStyle = rgb(col); g.fillRect(x, y, w, 1);
        if (wd >= 4 && !fade) { g.fillStyle = 'rgb(255,235,250)'; g.fillRect(x + 2, y, wd - 4, 1); }
      }
      tex.refresh();
      this.streaks.push({ img: add(scene.uiAdd.image(0, 0, key).setOrigin(0, 0).setDepth(D + 2).setAlpha(wd >= 3 ? 0.9 : 1)), sl, len, sp: rnd(70, 260) * (wd >= 3 ? 1.3 : 1), x0: rnd(-sl * H, W), y0: rnd(0, H + len + 20) });
    }

    const cx = Math.round(W * 0.52), feetY = H - 12;
    const SCALE = this.S = Math.min(4.6, Math.max(2.6, (H - 66) / 50)) * (holy ? 0.6 : 1), FRAME = this.F = Math.round(SCALE * 80), FEET = this.FEET = Math.round(SCALE * 73.75);      // as big as the screen allows

    // --- the winner (its own big renderer on the same skeleton and colours) ---
    this.rend = new StickmanRenderer({ size: FRAME, scale: SCALE * (winner.size || 1), shape: winner.character.shape, feetRow: FEET, K: 3, thick: 1, headMul: 1, cover: 0.5, colors: winner.colors, hat: winner.hat, item: winner.item || null });
    if (winner.character.wings) {      // the wings get their own, bigger picture so nothing is cut off, drawn just behind him
      this.rend.wing = { open: 0.9 }; this.rend.wingSeparate = true; this.rend.wingPad = Math.round(FRAME * 0.55);
      const WP = this.rend.wingPad, WS = FRAME + 2 * WP; this.wtex = fresh(scene, 'vic_wings', WS, WS);
    }
    this.tex = fresh(scene, 'vic_actor', FRAME, FRAME);
    this.cx = cx; this.feetY = feetY;
    this.actor = add(scene.uiAdd.image(cx, feetY - (FEET - FRAME / 2), 'vic_actor').setDepth(D + 5));
    this.mate = winner.character.twins ? add(scene.uiAdd.image(cx - Math.round(SCALE * 17), feetY - (FEET - FRAME / 2), 'vic_actor').setDepth(D + 4).setFlipX(true).setTint(0xc8c8e0)) : null; if (this.mate) this.actor.x += Math.round(SCALE * 9);      // (TWINS: both of them dance)
    if (this.wtex) { this.wingImg = add(scene.uiAdd.image(cx, feetY - (FEET - FRAME / 2), 'vic_wings').setDepth(D + 4)); this.rays = add(scene.uiAdd.graphics().setDepth(D + 3)); this.orb = add(scene.uiAdd.graphics().setDepth(D + 7)); }
    this.drawActor(0);

    // --- banner: "#1" in a ring and a skewed blue plate ---
    const BW = 196, BH = 38, SK = 9, bt = fresh(scene, 'vic_banner', BW + SK, BH), bc = bt.getContext();
    for (let y = 0; y < BH; y++) {
      const off = Math.round((BH - 1 - y) * SK / BH), x0 = off, x1 = off + BW;
      bc.fillStyle = y < 2 ? 'rgb(190,225,255)' : y < 7 ? 'rgb(70,120,255)' : y < 26 ? 'rgb(36,44,170)' : 'rgb(22,26,120)'; bc.fillRect(x0, y, BW, 1);
      bc.fillStyle = 'rgb(235,245,255)'; bc.fillRect(x0, y, 1, 1); bc.fillRect(x1 - 1, y, 1, 1);
    }
    bt.refresh();
    const R2 = 21, rt = fresh(scene, 'vic_ring', R2 * 2 + 2, R2 * 2 + 2), rc = rt.getContext();
    for (let y = -R2; y <= R2; y++) for (let x = -R2; x <= R2; x++) {
      const d = Math.hypot(x, y); if (d > R2) continue;
      rc.fillStyle = d > R2 - 2 ? 'rgb(255,170,240)' : d > R2 - 4 ? 'rgb(150,60,220)' : 'rgb(40,44,170)'; rc.fillRect(R2 + x, R2 + y, 1, 1);
    }
    rt.refresh();
    const bx = Math.round(W / 2 - (BW + 28) / 2 + 28), by = 10, ringX = bx - 4;
    this.banner = [
      add(scene.uiAdd.image(bx, by, 'vic_banner').setOrigin(0, 0).setDepth(D + 20)),
      add(scene.uiAdd.image(ringX, by + BH / 2, 'vic_ring').setDepth(D + 21)),
      add(scene.uiAdd.image(ringX, by + BH / 2 + 1, pixelText(scene, match.rankText || '1', WHITE, match.rankText && match.rankText.length > 1 ? 5 : 7, 2)).setDepth(D + 22)),
      add(scene.uiAdd.image(bx + 30 + 80, by + 14, pixelText(scene, match.titleText || 'CHAMPION', WHITE, 3, 2)).setDepth(D + 22)),
      add(scene.uiAdd.image(bx + 30 + 80, by + 31, pixelText(scene, (match.winLabel || `${winner.fname} WINS`), [255, 226, 96], 2, 0)).setDepth(D + 22)),
    ];
    this.banner.forEach((o, i) => { o.setAlpha(0); scene.tweens.add({ targets: o, alpha: 1, scale: { from: 1.7, to: 1 }, delay: 350 + i * 40, duration: 220, ease: 'Quad.easeOut' }); });

    // --- stats box (bottom left) ---
    const st = winner.stats, lines = match.statLines || [`HITS ${st.hits}`, `BEST COMBO ${st.maxCombo}`, `DAMAGE ${Math.round(st.dealt)}`];
    const icons = match.statIcons && match.statIcons.every((k) => scene.textures.exists(k)) ? match.statIcons : null;      // (Horde: an icon beside each line, so the rows are taller)
    const rowH = icons ? 24 : 13, boxH = icons ? lines.length * rowH + 6 : 46, boxW = icons ? 136 : 110, tx = icons ? 44 : 17;
    add(scene.uiAdd.rectangle(8, H - 8 - boxH, boxW, boxH, 0x120a30, 0.72).setOrigin(0, 0).setDepth(D + 20));
    add(scene.uiAdd.rectangle(8, H - 8 - boxH, 3, boxH, 0xffe45a).setOrigin(0, 0).setDepth(D + 21));
    lines.forEach((l, i) => {
      const y0 = H - 8 - boxH + (icons ? 3 : 5) + i * rowH;
      if (icons) add(scene.uiAdd.image(28, y0 + rowH / 2, icons[i]).setDepth(D + 22));
      add(scene.uiAdd.image(tx, y0 + (icons ? rowH / 2 - 5 : 0), pixelText(scene, l, WHITE, 2, 0)).setOrigin(0, 0).setDepth(D + 22));
    });

    // --- buttons (bottom right) ---
    this.btn = { rematch: { x: W - 136, y: H - 48, w: 128, h: 18 }, lobby: { x: W - 136, y: H - 26, w: 128, h: 18 } };
    const mk = (b, fill, edge, label) => {
      add(scene.uiAdd.rectangle(b.x, b.y + 2, b.w, b.h, edge).setOrigin(0, 0).setDepth(D + 20));
      const r = add(scene.uiAdd.rectangle(b.x, b.y, b.w, b.h, fill).setOrigin(0, 0).setDepth(D + 21));
      const lb = add(scene.uiAdd.image(b.x + b.w / 2, b.y + 9, pixelText(scene, label, DARK, 2, 0)).setOrigin(0.5, 0.5).setDepth(D + 22)); r.lbl = lb;
      return r;
    };
    this.rBtn = mk(this.btn.rematch, 0xffec28, 0xa88a00, 'REMATCH');
    if (scene.textures.exists('hz_rematch')) add(scene.uiAdd.image(this.btn.rematch.x + 13, this.btn.rematch.y + 9, 'hz_rematch').setDepth(D + 23));      // the rematch icon on the button's left end
    this.lBtn = mk(this.btn.lobby, 0xcdb9ff, 0x6a58b0, 'BACK TO LOBBY');
    this.hint = add(scene.uiAdd.image(this.btn.rematch.x - 4, H - 48 + 9, pixelText(scene, '<', WHITE, 2, 0)).setOrigin(1, 0.5).setDepth(D + 22).setVisible(false));

    // --- confetti ---
    this.conf = Array.from({ length: 34 }, () => {
      const col = (holy ? [0xffffff, 0xfff1a8, 0xffffff, 0xffe9a0, 0xe8dcff] : [0xff40a8, 0x78c8ff, 0xffe45a, 0xffffff, 0xc060ff])[Math.floor(Math.random() * 5)];
      return { r: add(scene.uiAdd.rectangle(0, 0, Math.random() < 0.5 ? 2 : 3, 2, col).setOrigin(0, 0).setDepth(D + 6)), x: rnd(0, W), y: rnd(-H, 0), vy: rnd(28, 70), ph: rnd(0, 6.3), sw: rnd(4, 12) };
    });
    this.conf.forEach((q) => q.r.setVisible(false));
    scene.tweens.add({ targets: this.bg, alpha: 1, duration: 220 });
  }

  drawActor(t) {
    const v = this.w.character.victory(t), p = { ...v.pose };
    if (v.wing !== undefined && this.rend.wing) this.rend.wing = { open: v.wing, front: false, far: Math.max(0, v.wing - 0.04 * Math.sin(t * 3)) };
    this.tex.context.putImageData(this.rend.render(solvePose(p)), 0, 0); this.tex.refresh();
    this.actor.y = Math.round(this.feetY - (this.FEET - this.F / 2) - v.rise * this.S); if (this.mate) this.mate.y = this.actor.y;
    if (this.wingImg) {
      this.wtex.context.putImageData(this.rend.wbuf, 0, 0); this.wtex.refresh(); this.wingImg.setPosition(this.actor.x, this.actor.y);
      const hand = this.rend.lastJ && this.rend.lastJ.arms ? this.rend.map(this.rend.lastJ.arms[0].hand) : null, K = this.rend.K;
      const hx = hand ? this.actor.x - this.F / 2 + hand[0] / K : this.actor.x, hy = hand ? this.actor.y - this.F / 2 + hand[1] / K : this.actor.y;
      const cy = this.actor.y - this.F * 0.08, R = Math.hypot(this.W, this.H) * 1.2, g = this.rays; g.clear();      // slow turning rays of light behind him
      for (let i = 0; i < 9; i++) { const a = t * 0.18 + (i / 9) * Math.PI * 2, w = 0.07; g.fillStyle(0xffffff, 0.13 + 0.05 * Math.sin(t * 1.3 + i)); g.fillTriangle(this.actor.x, cy, this.actor.x + Math.cos(a - w) * R, cy + Math.sin(a - w) * R, this.actor.x + Math.cos(a + w) * R, cy + Math.sin(a + w) * R); }
      const o = this.orb; o.clear();
      if (v.orb) { const pu = 1 + 0.18 * Math.sin(t * 5); o.fillStyle(0xfff1a8, 0.25); o.fillCircle(hx, hy, 7 * pu); o.fillStyle(0xffffff, 0.55); o.fillCircle(hx, hy, 4.5 * pu); o.fillStyle(0xffffff, 1); o.fillCircle(hx, hy, 2.4); o.fillStyle(0xffffff, 0.9); o.fillRect(hx - 9 * pu, hy, 18 * pu, 1); o.fillRect(hx, hy - 9 * pu, 1, 18 * pu); }
    }
    if (!this.landed && (v.land !== undefined ? v.land : (v.rise === 0 && t > 0.3))) {              // touchdown: flash, shake, a ring of sparks
      this.landed = true; this.s.sfx.play('victory'); this.m.flash(0.5, 0.2); this.s.cameras.main.shake(180, 0.008);
      this.conf.forEach((q) => q.r.setVisible(true));
      for (let i = 0; i < 18; i++) {
        const a = Math.PI + (i / 17) * Math.PI, d = 30 + Math.random() * 40, r = this.s.uiAdd.rectangle(this.cx, this.feetY, 3, 3, i % 2 ? 0xffffff : 0xff8cdc).setDepth(110);
        this.s.tweens.add({ targets: r, x: this.cx + Math.cos(a) * d * 1.6, y: this.feetY + Math.sin(a) * d * 0.6, alpha: 0, duration: 520, onComplete: () => r.destroy() });
      }
    }
  }

  update(rdt) {
    this.t += rdt; const W = this.W, H = this.H;
    for (const s of this.streaks) {
      const span = H + s.len + 20, y = ((s.y0 + s.sp * this.t) % span) - s.len;
      s.img.setPosition(Math.round(s.x0 + s.sl * (y + s.len)), Math.round(y));
    }
    for (const q of this.stars) q.r.setAlpha(0.35 + 0.65 * Math.abs(Math.sin(this.t * 1.7 + q.ph)));
    for (const q of this.conf) { q.y += q.vy * rdt; if (q.y > H) { q.y = -4; q.x = rnd(0, W); } q.r.setPosition(Math.round(q.x + Math.sin(this.t * 2 + q.ph) * q.sw), Math.round(q.y)); }
    this.acc += rdt;
    if (this.acc >= 1 / 30) { this.acc = 0; this.drawActor(this.t); }
  }

  /** the REMATCH button's words: REMATCH, WAITING..., OPPONENT READY */
  setRematchText(t) { this.rBtn.lbl.setTexture(pixelText(this.s, t, DARK, t.length > 9 ? 1 : 2, 0)); }

  /** a tap at (fx, fy) = fractions of the screen */
  tap(fx, fy) {
    const x = fx * this.W, y = fy * this.H, hit = (b) => x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 2 && y <= b.y + b.h + 4;
    if (hit(this.btn.rematch)) this.m.rematch(); else if (hit(this.btn.lobby)) this.m.toLobby();
  }
}
