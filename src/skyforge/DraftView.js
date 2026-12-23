import { Layer, WHITE, GOLD, RED, GREY, LAV, GREEN } from './Layer.js';
import { RARITY, partById, iconOf } from './parts.js';
import { TIME } from './rules.js';
import { POINTS, resolveBids, botBid } from './draft.js';
import { budgets } from './cards.js';
import { wrapText } from '../items/itemInfo.js';
import { key } from './stage.js';
import { CardFx, CardShow } from './CardShow.js';

const CW = 64, CH = 80, KEYS = { KeyA: [0, -1, 0], KeyD: [0, 1, 0], KeyF: [0, 0, 1], ArrowLeft: [1, -1, 0], ArrowRight: [1, 1, 0], KeyK: [1, 0, 1] };

/** PHASE A. The cards are dealt face down and turn over (CardShow). Then secret bids (on one device: hand the phone over), the reveal, and the scramble for what nobody bid on. Calls sf.drafted([[part ids], ...]) when it is over */
export class DraftView extends Layer {
  constructor(sf) {
    super(sf); const st = sf.state; this.pool = st.pool; this.money = budgets(st); this.bids = Array.from({ length: st.n }, (_, i) => (sf.human(i) ? this.pool.map(() => 0) : botBid(this.pool, Math.random, st.diff, this.money[i]))); this.won = this.bids.map(() => []);
    this.gap = Math.min(12, Math.floor((this.W - 6 * CW - 12) / 5)); this.x0 = Math.round((this.W - 6 * CW - 5 * this.gap) / 2); this.y = 30; this.sel = 0; this.who = 0; this.sec = -1; this.fx = new CardFx(this.s); this.spots = []; this.show = null; this.deal();
  }
  cx(i) { return this.x0 + i * (CW + this.gap); }
  /** the start: six backs, and then what they are */
  deal() { this.mode = 'deal'; this.t = 1e9; this.draw(); this.show = new CardShow(this, this.laid, { hero: true, deal: true }); }
  begin() { if (this.sf.state.two) this.pass(0); else this.bid(0); }
  /** a card with its back on top of it, for CardShow */
  lay(i, dim = false) { const x = this.cx(i); this.card(x, this.y, this.pool[i], false, dim); this.laid.push({ x, y: this.y, id: this.pool[i], face: this.faces, back: this.img(x, this.y, key('ui/card_back')) }); }
  used() { return this.bids[this.who].reduce((a, v) => a + v, 0); }
  bid(who) { this.who = who; this.mode = 'bid'; this.t = TIME.draft; this.sel = 0; this.draw(); }
  pass(who) { this.who = who; this.mode = 'pass'; this.t = 1e9; this.draw(); }
  change(i, d) { if (this.mode !== 'bid') return; const b = this.bids[this.who], v = Math.max(0, Math.min(b[i] + this.money[this.who] - this.used(), b[i] + d)); this.sel = i; if (v !== b[i]) { b[i] = v; this.s.sfx.play('color', { vol: 0.6 }); } this.draw(); }
  lock() {
    if (this.mode !== 'bid') return; this.s.sfx.play('select'); if (this.sf.state.two && this.who === 0) { this.pass(1); return; }
    this.result = resolveBids(this.bids, this.sf.state.scores, Math.random, this.money); this.result.forEach((r, i) => { if (r.winner >= 0) this.won[r.winner].push(this.pool[i]); }); this.mode = 'reveal'; this.t = TIME.reveal; this.draw(); this.show = new CardShow(this, this.laid, { open: (i) => this.winner(i) });
  }
  scramble() {
    this.free = this.pool.map((id, i) => ({ id, i, by: -1 })).filter((c) => this.result[c.i].winner < 0); if (!this.free.length) { this.end(); return; }
    this.mode = 'grab'; this.t = TIME.grab; this.cur = [0, Math.min(1, this.free.length - 1)]; this.grabs = [];
    for (let k = 0; k < this.sf.state.n; k++) if (!this.sf.human(k)) for (let j = 0; j < 3; j++) this.grabs.push({ who: k, at: 0.9 + Math.random() * 3.6 });      // the bots grab too, not instantly
    this.s.sfx.play('tell', { vol: 1 }); this.draw();
  }
  grab(who, k) { const c = this.free[k]; if (this.mode !== 'grab' || !c || c.by >= 0) return; c.by = who; this.won[who].push(c.id); this.s.sfx.play('catch'); this.draw(); if (this.free.every((q) => q.by >= 0)) this.t = Math.min(this.t, 0.9); }
  end() { this.mode = 'end'; this.sf.drafted(this.won); }

  destroy() { if (this.show) this.show.destroy(); this.show = null; this.fx.destroy(); super.destroy(); }
  tap(x, y) { if (this.show) { this.skip(); return true; } return super.tap(x, y); }
  skip() { if (this.show.t < 0.25) return; this.show.skip(); }
  light(rdt) {
    this.fx.clear(); if (this.show) { if (this.show.tick(rdt)) { this.show.destroy(); this.show = null; } } else for (const c of this.spots) if (!c.dim) this.fx.idle(c.x, c.y, c.rarity, c.x / 76);
    this.fx.tick(rdt);
  }
  update(rdt) {
    super.update(rdt); const was = this.show; this.light(rdt); if (was) { if (!this.show && this.mode === 'deal') this.begin(); return; } this.t -= rdt;
    if (this.mode === 'grab') for (const g of this.grabs) if (!g.done && TIME.grab - this.t > g.at) { g.done = true; const l = this.free.map((c, k) => (c.by < 0 ? k : -1)).filter((k) => k >= 0); if (l.length) this.grab(g.who, l[Math.floor(Math.random() * l.length)]); }
    if (this.t <= 0) { if (this.mode === 'bid') this.lock(); else if (this.mode === 'reveal') this.scramble(); else if (this.mode === 'grab') this.end(); return; }
    const sec = Math.ceil(this.t); if (sec !== this.sec && (this.mode === 'bid' || this.mode === 'grab')) { this.sec = sec; if (sec <= 5) this.s.sfx.play('color', { vol: 0.35, rate: 1.4 }); this.draw(); }
  }
  key(c) {
    const n = /^Digit([1-6])$/.exec(c), k = n ? Number(n[1]) - 1 : -1, enter = c === 'Enter' || c === 'Space';
    if (this.show) { if (enter) this.skip(); return; }
    if (this.mode === 'pass' && enter) this.bid(this.who);
    else if (this.mode === 'reveal' && enter) this.t = 0;
    else if (this.mode === 'bid') { if (enter) this.lock(); else if (k >= 0) this.change(k, 1); else if (c === 'ArrowLeft' || c === 'KeyA') { this.sel = (this.sel + 5) % 6; this.draw(); } else if (c === 'ArrowRight' || c === 'KeyD') { this.sel = (this.sel + 1) % 6; this.draw(); } else if (c === 'ArrowUp' || c === 'KeyW') this.change(this.sel, 1); else if (c === 'ArrowDown' || c === 'KeyS') this.change(this.sel, -1); }
    else if (this.mode === 'grab') {
      if (!this.sf.state.two) { if (k >= 0) this.grab(0, k); return; }
      const q = KEYS[c]; if (!q) return; if (q[2]) this.grab(q[0], this.cur[q[0]]); else { this.cur[q[0]] = (this.cur[q[0]] + q[1] + this.free.length) % this.free.length; this.draw(); }
    }
  }

  card(x, y, id, on = false, dim = false) {
    const p = partById(id), R = RARITY[p.rarity]; if (on) this.rect(x - 2, y - 2, CW + 4, CH + 4, 0xffffff, 1, 65);
    const a = [this.img(x, y, key('ui/card_' + p.rarity)), this.img(x + 32, y + 26, key(iconOf(p)), 0.5, 0.5, 67), this.img(x + 3, y + 3, key('ui/rarity_' + p.rarity), 0, 0, 68), this.text(x + 32, y + 52, p.short || p.name, WHITE, 1, 0.5), this.text(x + 32, y + 64, R.name, R.col, 1, 0.5)];
    if (p.kind === 'summon' || p.kind === 'card') a.push(this.text(x + 9, y + 39, p.kind === 'card' ? 'CARD' : 'ONE USE', GOLD, 1)); if (p.free && p.kind !== 'summon') a.push(this.text(x + 9, y + 39, 'FLOATS', [106, 200, 255], 1)); if (p.count > 1) a.push(this.text(x + 55, y + 38, 'x' + p.count, WHITE, 1, 1)); if (dim) a.forEach((o) => o.setAlpha(0.3)); this.faces = a; this.spots.push({ x, y, rarity: p.rarity, dim }); return p;
  }
  /** under a card that has just been turned over: who gets it */
  winner(i) {
    const x = this.cx(i), y = this.y, r = this.result[i]; if (r.winner < 0) { this.text(x + 32, y + CH + 8, 'NO BIDS', GREY, 1, 0.5); return; }
    this.text(x + 32, y + CH + 6, this.sf.name(r.winner), this.sf.tint(r.winner), 3, 0.5); if (r.tie) this.text(x + 32, y + CH + 25, 'TIE BROKEN', GOLD, 1, 0.5);
    this.bids.map((b, k) => [k, b[i]]).filter((q) => q[1]).sort((a, b) => b[1] - a[1]).forEach(([k, v], n) => this.text(x + 32, y + CH + 36 + n * 9, `${this.sf.name(k)} BID ${v}`, k === r.winner ? WHITE : GREY, 1, 0.5));
    if (partById(this.pool[i]).rarity === 'legendary') this.text(this.W / 2, y + CH + 82, `${this.sf.name(r.winner)} GOT A LEGENDARY!`, GOLD, 3, 0.5);
  }
  title(str, col = GOLD) { this.text(10, 8, str, col, 2); this.text(this.W - 10, 8, `ROUND ${this.sf.state.round}`, LAV, 2, 1); }

  draw() {
    this.wipe(); this.shade(); this.spots = []; this.laid = []; const { W, H, y } = this, two = this.sf.state.two, sec = Math.ceil(this.t);
    if (this.mode === 'pass') {
      const n = `P${this.who + 1}`; this.text(W / 2, H * 0.3, `${n} BIDS IN SECRET`, this.sf.tint(this.who), 4, 0.5); this.text(W / 2, H * 0.3 + 34, `P${2 - this.who} LOOK AWAY`, GREY, 2, 0.5); this.button(W / 2 - 70, H * 0.62, 140, 30, `I AM ${n}`, () => { this.s.sfx.play('select'); this.bid(this.who); }); return;
    }
    if (this.mode === 'deal') { this.title('THE CARDS ARE DEALT'); this.pool.forEach((id, i) => this.lay(i)); this.text(W / 2, H - 20, 'TAP TO SKIP', GREY, 1, 0.5); return; }
    if (this.mode === 'bid') {
      const b = this.bids[this.who], all = this.money[this.who], left = all - this.used(); this.title(two ? `P${this.who + 1} BID FOR PARTS` : 'BID FOR PARTS'); this.text(W / 2, 6, sec, sec <= 5 ? RED : WHITE, 3, 0.5);
      this.pool.forEach((id, i) => {
        const x = this.cx(i); this.card(x, y, id, i === this.sel); this.zone(x, y, CW, CH, () => this.change(i, 1), true);
        this.img(x + 17, y + CH + 11, key('ui/bet_chip'), 0.5, 0.5); this.text(x + 27, y + CH + 6, b[i], b[i] ? GOLD : GREY, 2);
        this.img(x + 1, y + CH + 20, key('ui/bet_minus')).setAlpha(b[i] ? 1 : 0.35); this.zone(x - 2, y + CH + 4, 34, 46, () => this.change(i, -1), true);
        this.img(x + 33, y + CH + 20, key('ui/bet_plus')).setAlpha(left ? 1 : 0.35); this.zone(x + 32, y + CH + 4, 34, 46, () => this.change(i, 1), true);
      });
      const p = partById(this.pool[this.sel]), py = y + CH + 54, pw = this.cx(5) + CW - this.x0 - 122; this.panel(this.x0, py, pw, 40); this.text(this.x0 + 9, py + 6, p.name, RARITY[p.rarity].col, 2); wrapText(p.text, Math.floor((pw - 16) / 4)).slice(0, 2).forEach((l, i) => this.text(this.x0 + 9, py + 21 + i * 8, l, LAV));
      this.lobbyButton('LOCK IN', () => this.lock());
      this.text(this.x0, py + 50, 'POINTS LEFT', GREY, 2); const step = Math.min(12, Math.floor((this.cx(5) + CW - this.x0 - 112) / Math.max(all, POINTS))); for (let i = 0; i < all; i++) this.img(this.x0 + 100 + i * step, py + 49, key('ui/bet_chip')).setAlpha(i < left ? 1 : 0.18);
      if (all !== POINTS) this.text(W / 2, 22, all > POINTS ? `TAX DAY! YOU HAVE ${all} POINTS` : `TAX DAY! ONLY ${all} POINTS`, all > POINTS ? GREEN : RED, 1, 0.5);
      return;
    }
    if (this.mode === 'reveal') {
      this.title('WHO GETS WHAT'); this.pool.forEach((id, i) => this.lay(i, this.result[i].winner < 0));
      this.button(W - 118, H - 42, 106, 26, 'NEXT', () => { this.t = 0; }); return;
    }
    if (this.mode === 'grab') {
      this.title('NOBODY WANTED THESE'); this.text(W / 2, 6, sec, RED, 3, 0.5); this.text(W / 2, y + 3, 'GRAB THEM!', GREEN, 3, 0.5);
      const n = this.free.length, tag = (c, x, yy) => { if (c.by >= 0) this.text(x, yy, this.sf.name(c.by), this.sf.tint(c.by), 3, 0.5, 70); };
      if (!two) { const x1 = Math.round((W - n * CW - (n - 1) * this.gap) / 2); this.free.forEach((c, k) => { const x = x1 + k * (CW + this.gap); this.card(x, y + 40, c.id, false, c.by >= 0); tag(c, x + 32, y + 62); this.zone(x - 3, y + 34, CW + 6, CH + 12, () => this.grab(0, k)); }); if (this.sf.keys) this.text(W / 2, y + 136, `CLICK OR PRESS 1 TO ${n}`, GREY, 1, 0.5); return; }
      for (const w of [0, 1]) {      // one device: each player has his own half
        const cols = Math.min(3, n), hx = w * W / 2, x1 = Math.round(hx + (W / 2 - cols * 50 + 10) / 2); this.text(hx + W / 4, y + 34, `P${w + 1}`, this.sf.tint(w), 3, 0.5); if (this.sf.keys) this.text(hx + W / 4, H - 22, w ? 'ARROWS AND K' : 'A D AND F', GREY, 1, 0.5);
        this.free.forEach((c, k) => { const x = x1 + (k % cols) * 50, yy = y + 62 + Math.floor(k / cols) * 54, p = partById(c.id), a = c.by >= 0 ? 0.25 : 1; this.img(x, yy, key(this.sf.keys && this.cur[w] === k ? 'ui/slot_selected' : 'ui/slot')).setScale(1.25).setAlpha(a); this.img(x + 20, yy + 20, key(iconOf(p)), 0.5, 0.5, 67).setAlpha(a); this.img(x + 2, yy + 2, key('ui/rarity_' + p.rarity), 0, 0, 68); tag(c, x + 20, yy + 13); this.zone(x - 4, yy - 4, 48, 50, () => this.grab(w, k)); });
      }
      this.rect(W / 2 - 1, y + 30, 2, H - y - 40, 0x5a52a0);
    }
  }
}
