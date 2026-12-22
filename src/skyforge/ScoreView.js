import { Layer, WHITE, GOLD, RED, GREY, LAV, GREEN } from './Layer.js';
import { TIME, TARGET } from './rules.js';

/** After a round: who got what, and how far everybody is. calls sf.next() */
export class ScoreView extends Layer {
  constructor(sf, gain, winner) { super(sf); this.gain = gain; this.winner = winner; this.t = 0; this.shown = false; this.draw(); }
  update(rdt) { this.t += rdt; if (!this.shown && this.t > 0.8) { this.shown = true; if (this.gain.some((g) => g.points)) this.s.sfx.play('pickup'); this.draw(); } if (this.t > TIME.score + (this.winner >= 0 ? -1.5 : 0)) this.go(); }
  go() { if (this.over) return; this.over = true; this.sf.next(); }
  key(c) { if (this.t > 0.9 && (c === 'Enter' || c === 'Space')) this.go(); }
  draw() {
    this.wipe(); this.shade(0.72); const { W, H } = this, st = this.sf.state, n = st.n, any = this.gain.some((g) => g.points || g.lost), h = 30, w = Math.min(380, W - 40), x = Math.round((W - w) / 2), y0 = Math.round(H / 2 - (n * h) / 2) + 6;
    this.text(W / 2, y0 - 42, any ? `ROUND ${st.round}` : this.sf.quiet ? 'NOBODY FOUGHT' : 'DRAW!', any ? GOLD : RED, 5, 0.5);
    for (let i = 0; i < n; i++) {
      const y = y0 + i * h, g = this.gain[i], now = st.scores[i], pts = this.shown ? now : now - g.points, pw = 22; this.panel(x, y, w, h - 4); this.text(x + 10, y + 7, this.sf.name(i), this.sf.tint(i), 2);
      for (let k = 0; k < TARGET; k++) { const px = x + 62 + k * (pw + 3), f = Math.max(0, Math.min(1, pts - k)), gone = this.shown && g.points < 0 && k < now - g.points && !f; this.rect(px, y + 7, pw, 12, gone ? 0x7a2030 : 0x2a2548, 1, 66); if (f) this.rect(px, y + 7, Math.round(pw * f), 12, k >= now - g.points ? 0x78ff8c : 0xffd646, 1, 67); }
      this.text(x + 62 + TARGET * (pw + 3) + 6, y + 8, pts, WHITE, 2); if ((g.points || g.lost) && this.shown) { const l = g.why.find((q) => q === 'DOUBLE!' || q === 'NOTHING') || g.why[0]; this.text(x + w - 8, y + 5, `${g.points} PT`, g.lost ? RED : GREEN, 2, 1); this.text(x + w - 8, y + 17, l, LAV, 1, 1); }
    }
    this.text(W / 2, y0 + n * h + 6, `FIRST TO ${TARGET} POINTS`, GREY, 1, 0.5); this.zone(0, 0, W, H, () => { if (this.t > 0.9) this.go(); });
  }
}
