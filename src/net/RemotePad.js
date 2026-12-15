/** The other player, seen from the host: fills in the same pad a keyboard or a bot does, from the messages the guest sends. */
export class RemotePad {
  constructor() { this.moveX = 0; this.moveY = 0; this.jumpHeld = false; this.hitHeld = false; this.guardHeld = false; this.specialHeld = false; this.pj = 0; this.ph = 0; this.ps = 0; this.seenJ = 0; this.seenH = 0; this.seenS = 0; }
  /** m = { x, y, j, h, g, jp, hp, sp }: the stick, what is held, and how many jump / hit / special presses there have been so far (so none is lost between messages) */
  apply(m) {
    this.moveX = m.x || 0; this.moveY = m.y || 0; this.jumpHeld = !!m.j; this.hitHeld = !!m.h; this.guardHeld = !!m.g; this.specialHeld = !!m.sh;
    if (m.jp < this.seenJ) this.seenJ = 0; if (m.hp < this.seenH) this.seenH = 0; if (m.sp < this.seenS) this.seenS = 0;      // the guest's counters start again at 0 after a rematch: without this its jump / hit / special presses were ignored until it passed its old totals
    if (m.jp > this.seenJ) { this.pj += m.jp - this.seenJ; this.seenJ = m.jp; }
    if (m.hp > this.seenH) { this.ph += m.hp - this.seenH; this.seenH = m.hp; }
    if (m.sp > this.seenS) { this.ps += m.sp - this.seenS; this.seenS = m.sp; }
  }
  get jumpPressed() { if (this.pj > 0) { this.pj--; return true; } return false; }
  get hitPressed() { if (this.ph > 0) { this.ph--; return true; } return false; }
  get specialPressed() { if (this.ps > 0) { this.ps--; return true; } return false; }
}
