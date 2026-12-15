// Brains: they fill in the same pad a human has (moveX, moveY, jump, hit, guard), so a bot uses exactly the same moves as a player.
class Pad {
  constructor() { this.moveX = 0; this.moveY = 0; this.jumpHeld = false; this.hitHeld = false; this.guardHeld = false; this._jump = false; this._hit = false; this._special = false; this._specialHold = 0; }
  get specialHeld() { return this._specialHold > 0; }
  get jumpPressed() { const v = this._jump; this._jump = false; return v; }
  get hitPressed() { const v = this._hit; this._hit = false; return v; }
  get specialPressed() { const v = this._special; this._special = false; return v; }
}

/** Standing target: raises its guard now and then (random), does nothing else. */
export class DummyBrain extends Pad {
  constructor() { super(); this.t = 1.5; this.guard = false; }
  think(me, foe, dt) {
    this.t -= dt; this.moveX = 0.07 * (foe.x >= me.x ? 1 : -1);          // just turns to face you
    if (this.t <= 0) { this.guard = !this.guard; this.t = this.guard ? 0.9 + Math.random() * 1.2 : 1.2 + Math.random() * 2; }
    this.guardHeld = this.guard && me.stun <= 0;
  }
}

/**
 * A fighting bot. level 0..1 (easy..hard): how fast it reacts to your attacks, how often it guards them, how aggressive it is.
 * It walks up, picks a mode every so often (attack / guard / back off), aims up kicks at you in the air and dives at you from above.
 */
export class BotBrain extends Pad {
  constructor(level = 0.5) {
    super();
    this.level = level; this.t = 0; this.mode = 'approach'; this.modeUntil = 0; this.nextHit = 0; this.guardUntil = 0;
    this.seenAtk = false; this.reactAt = 0; this.jumpUntil = 0;
  }
  think(me, foe, dt, arena) {
    const L = this.level, REACH = 32;
    this.t += dt; this._specialHold = Math.max(0, this._specialHold - dt);
    this.moveX = 0; this.moveY = 0; this.guardHeld = false; this.hitHeld = false; this.jumpHeld = this.t < this.jumpUntil;
    if (me.stun > 0 || me.locked || foe.dead) { this.mode = 'approach'; this.modeUntil = 0; return; }
    const dx = foe.x - me.x, adx = Math.abs(dx), dir = dx >= 0 ? 1 : -1;
    const grounded = me.body.blocked.down || me.body.touching.down;
    const foeGrounded = foe.body.blocked.down || foe.body.touching.down;
    const foeAtk = !!foe.move && foe.moveAt < foe.move.t[0] + foe.move.t[1];

    // reacting to your attacks: it notices them after a short delay (shorter on hard) and may put its guard up
    if (foeAtk && !this.seenAtk) { this.seenAtk = true; this.reactAt = this.t + (0.38 - 0.28 * L) * (0.6 + Math.random() * 0.8); this.willGuard = Math.random() < 0.2 + 0.65 * L; }
    if (!foeAtk) this.seenAtk = false;
    if (this.seenAtk && this.willGuard && this.t >= this.reactAt && adx < REACH + 26) { this.guardUntil = this.t + 0.4; this.willGuard = false; }

    // pick what to do next
    if (this.t >= this.modeUntil) {
      const r = Math.random(), aggr = 0.55 + 0.35 * L;
      if (adx > REACH + 14) this.mode = 'approach';
      else this.mode = r < aggr ? 'attack' : r < aggr + 0.18 ? 'guard' : 'retreat';
      this.modeUntil = this.t + (this.mode === 'attack' ? 0.7 + Math.random() * 0.8 : 0.3 + Math.random() * 0.4);
    }

    // the item: lob the bomb from a distance now and then; when it has been blown off the side, a blast jump to get back
    if (me.itemReady && me.item && !me.move) {
      if (!grounded && me.y > arena.gy - 10 && (me.x < 20 || me.x > arena.w - 20) && !me.blastUsed) { this.moveY = -1; this.moveX = me.x < 20 ? 0.6 : -0.6; this._special = true; return; }
      const how = me.item.behave, [near, far] = how === 'yoyo' ? [30, 105] : how === 'watergun' ? [25, 125] : [70, 210];      // each item has its own good distance
      if (adx > near && adx < far && Math.abs(foe.y - me.y) < 60 && Math.random() < 0.004 + 0.01 * L) { this._special = true; if (how === 'watergun') this._specialHold = 0.5 + Math.random() * 1.4; }      // (the stream runs while the bot "holds" the button)
    }
    this.moveX = 0.07 * dir;                                                  // always face you
    if (this.t < this.guardUntil) { this.guardHeld = true; return; }
    if (this.mode === 'approach') this.moveX = dir * (adx > 150 ? 1 : 0.65);
    else if (this.mode === 'retreat') this.moveX = -dir * 0.75;
    else if (this.mode === 'guard') this.guardHeld = true;
    else if (this.mode === 'attack') {
      if (adx > REACH) this.moveX = dir * 0.5;
      if (this.t >= this.nextHit && (adx <= REACH + 6 || !grounded)) {
        this.nextHit = this.t + (0.2 + Math.random() * 0.25) / (0.7 + 0.6 * L);
        const above = foe.y < me.y - 30, r = Math.random();
        this.moveY = !grounded ? (foe.y > me.y + 10 && r < 0.6 ? 1 : 0) : above ? -1 : (r < 0.14 ? 1 : 0);      // up kick at you in the air, dive from above, sometimes a sweep
        this._hit = true;
      }
    }
    // jumping: after you when you are in the air, or a random hop
    if (grounded && ((!foeGrounded && adx < 70 && Math.random() < 0.02) || Math.random() < 0.002)) { this._jump = true; this.jumpUntil = this.t + 0.22; }
    // do not walk off the stage on its own
    if (me.x < 40 && this.moveX < 0) this.moveX = 0.3;
    if (me.x > arena.w - 40 && this.moveX > 0) this.moveX = -0.3;
  }
}
