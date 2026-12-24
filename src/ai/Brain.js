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
      const how = me.item.behave, [near, far] = how === 'yoyo' ? [30, 105] : how === 'watergun' ? [25, 125] : how === 'rod' ? [50, 145] : how === 'brush' ? [16, 48] : [70, 210];      // each item has its own good distance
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

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
// INSANE: the bot that studies you. It keeps a profile of how YOU fight (do you guard, spam, jump, run away, rush in?), saved on this device so it remembers you next match,
// and plays against exactly that. It reads your attacks and guards at the right moment, punishes whiffs, keeps combos going, picks the item move that fits the spot,
// and its FURY rises as lives run out (its own, or yours: it smells the finish).
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
const PROFILE_KEY = 'ruckus_ai_profile';
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const loadProfile = () => { try { return { guard: 0.2, atk: 0.4, jump: 0.15, run: 0.15, rush: 0.3, n: 0, ...(JSON.parse(localStorage.getItem(PROFILE_KEY)) || {}) }; } catch (e) { return { guard: 0.2, atk: 0.4, jump: 0.15, run: 0.15, rush: 0.3, n: 0 }; } };

export class InsaneBrain extends Pad {
  constructor() {
    super();
    this.p = loadProfile(); this.saveT = 0; this.t = 0; this.fury = 0; this.furyTier = 0;
    this.nextHit = 0; this.guardUntil = 0; this.jumpUntil = 0; this.seenAtk = false; this.reactAt = 0; this.react = false;
    this.mode = 'approach'; this.modeUntil = 0; this.itemAt = 0; this.dance = 0; this.lastFoeMoveId = -1; this.foeAtkCount = 0; this.foeAtkWin = 0;
  }
  /** how you play, as slow averages (0..1). Carried over from earlier matches, so it gets to know you */
  learn(me, foe, dt, adx, dir, foeAtk, foeGrounded) {
    const p = this.p, k = Math.min(1, dt * 0.35), mix = (key, v) => { p[key] += (v - p[key]) * k; };
    if (adx < 70) { mix('guard', foe.guarding ? 1 : 0); mix('atk', foeAtk ? 1 : 0); mix('rush', foe.body.velocity.x * dir > 40 ? 1 : 0); mix('run', foe.body.velocity.x * dir < -40 ? 1 : 0); }
    mix('jump', foeGrounded ? 0 : 1);
    this.saveT += dt; if (this.saveT > 6) { this.saveT = 0; p.n++; try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (e) { /* no storage */ } }
  }
  /** fury 0..1: more of it the fewer stocks the bot has left, and also the fewer YOU have (it goes for the kill). Steps up with a message */
  updateFury(me, foe, dt) {
    const target = clamp01(0.3 * (3 - me.stocks) + 0.2 * (3 - foe.stocks) + (me.stocks < foe.stocks ? 0.12 : 0) + (foe.stocks === 1 ? 0.12 : 0) + (me.percent > 120 ? 0.06 : 0));
    this.fury += (target - this.fury) * Math.min(1, dt * 1.5);
    const tier = this.fury > 0.8 ? 3 : this.fury > 0.5 ? 2 : this.fury > 0.2 ? 1 : 0;
    if (tier > this.furyTier) {
      const m = me.scene && me.scene.match, s = me.scene;
      if (m && m.banner && !s.guest) m.banner(['', 'BOT IS ANGRY', 'BOT IS ENRAGED', 'BOT GOES BERSERK'][tier], [255, 70, 50], 3, 1.1, 0.3);
      if (s && s.spark) s.spark(Math.round(me.x), Math.round(me.y - 6), [[255, 70, 50], [255, 190, 60]], 14);
    }
    this.furyTier = tier;
  }
  think(me, foe, dt, arena) {
    const F = this.fury, p = this.p;
    this.t += dt; this._specialHold = Math.max(0, this._specialHold - dt);
    this.moveX = 0; this.moveY = 0; this.guardHeld = false; this.hitHeld = false; this.jumpHeld = this.t < this.jumpUntil;
    if (foe.dead) return;
    this.updateFury(me, foe, dt);
    const dx = foe.x - me.x, adx = Math.abs(dx), dir = dx >= 0 ? 1 : -1, vfx = foe.body.velocity.x;
    const grounded = me.body.blocked.down || me.body.touching.down, foeGrounded = foe.body.blocked.down || foe.body.touching.down;
    const mv = foe.move, foeAtk = !!mv && foe.moveAt < mv.t[0] + mv.t[1], foeRecover = !!mv && !foeAtk && foe.moveAt >= mv.t[0] + mv.t[1];
    this.learn(me, foe, dt, adx, dir, foeAtk, foeGrounded);
    if (me.stun > 0) { this.guardHeld = (me.chain || 0) >= 4; this.moveX = -0.2 * dir; return; }            // comboed: hold guard to break out of it (5+ hits)
    if (me.locked) return;

    const REACH = 32, threat = mv && mv.hitbox ? Math.max(REACH, (mv.hitbox.x1 || 0) + 14) : REACH + 10;           // how far YOUR current attack reaches
    const predX = foe.x + vfx * (0.16 + 0.1 * (1 - F)), reactT = 0.07 - 0.03 * F;                                  // where you will be in a moment; how fast it notices (a blink)
    const edgeL = me.x < 36, edgeR = me.x > arena.w - 36;

    // ---- getting back from off the stage: blast jump, then head for the middle ----
    const lost = !grounded && (me.y > arena.gy - 6 || me.x < 4 || me.x > arena.w - 4);
    if (lost) {
      this.moveX = me.x < arena.w / 2 ? 1 : -1;
      if (me.itemReady && me.item && !me.blastUsed && me.item.behave !== 'sword' && me.item.behave !== 'revdoor') { this.moveY = -1; this._special = true; }
      else if (!this.jumpHeld && Math.random() < 0.25) { this._jump = true; this.jumpUntil = this.t + 0.25; }
      return;
    }

    // ---- reading your attacks: guard when the hit is about to land, mostly. It can be fooled, less so as fury rises ----
    if (foeAtk && !this.seenAtk) { this.seenAtk = true; this.reactAt = this.t + reactT * (0.6 + Math.random() * 0.8); this.willGuard = Math.random() < 0.8 + 0.18 * F; this.bait = Math.random() < 0.1 + 0.2 * (1 - F); }
    if (!foeAtk) this.seenAtk = false;
    if (this.seenAtk && this.willGuard && this.t >= this.reactAt && adx < threat + 16 && Math.sign(foe.facing) === dir) { this.guardUntil = this.t + 0.16; this.willGuard = false; }
    if (this.t < this.guardUntil && !me.move) { this.guardHeld = true; this.moveX = 0.05 * dir; return; }

    // ---- the item: each kind has a good moment ----
    if (me.itemReady && me.item && !me.move && this.t >= this.itemAt) { if (this.useItem(me, foe, adx, dir, predX, grounded, foeGrounded, F, foeAtk)) return; }

    // ---- combos: while you are in hit-stun, never stop. Up kick on a juggled foe, jump after you, dive from above ----
    const inReach = adx <= REACH + 6;
    if (foe.stun > 0 && adx < 90) {
      this.moveX = adx > REACH - 6 ? dir : 0.07 * dir;
      const above = foe.y < me.y - 26, below = foe.y > me.y + 14;
      if (grounded && above && adx < 50 && this.t > this.jumpUntil + 0.2) { this._jump = true; this.jumpUntil = this.t + 0.24; }
      if (this.t >= this.nextHit && (inReach || !grounded)) {
        this.nextHit = this.t + 0.09 + Math.random() * 0.05 - 0.02 * F;
        this.moveY = !grounded ? (below ? 1 : 0) : above ? -1 : (Math.random() < 0.18 ? 1 : 0);                         // (a sweep now and then keeps the chain going)
        this._hit = true;
      }
      return;
    }

    // ---- punish: your attack missed or is recovering, so hit back right now ----
    if (foeRecover && adx < threat + 22) {
      this.moveX = adx > REACH ? dir : 0.07 * dir;
      if (this.t >= this.nextHit && adx <= REACH + 14) { this.nextHit = this.t + 0.12; this.moveY = grounded ? 0 : 1; this._hit = true; }
      return;
    }

    // ---- spacing: how it plays depends on how YOU play ----
    const turtle = p.guard > 0.4, spammer = p.atk > 0.45, jumper = p.jump > 0.3, runner = p.run > 0.3, rusher = p.rush > 0.4;
    if (this.t >= this.modeUntil) {
      const r = Math.random();
      if (adx > REACH + 40) this.mode = 'approach';
      else if (spammer && !foeAtk && r < 0.5 - 0.3 * F) this.mode = 'bait';                                 // stay just out of range, so you whiff, then punish
      else if (turtle) this.mode = r < 0.5 ? 'mix' : 'attack';                                              // you hide behind your guard: low / high mix-ups
      else this.mode = r < 0.82 + 0.15 * F ? 'attack' : r < 0.9 ? 'guard' : 'bait';
      this.modeUntil = this.t + (this.mode === 'attack' ? 0.5 + Math.random() * 0.6 : 0.3 + Math.random() * 0.3);
    }
    this.moveX = 0.07 * dir;
    if (this.mode === 'approach') this.moveX = dir * (adx > 120 ? 1 : 0.85);
    else if (this.mode === 'bait') { const want = threat + 12; this.moveX = adx < want - 4 ? -dir * 0.8 : adx > want + 10 ? dir * 0.6 : 0.07 * dir; if (foeAtk && adx < threat + 16) this.moveX = -dir; }
    else if (this.mode === 'guard') this.guardHeld = true;
    else {
      if (adx > REACH - 4) this.moveX = dir * (runner ? 1 : 0.8);                                            // run you down if you flee
      if (rusher && adx < REACH + 10 && !foeAtk && Math.random() < 0.02) this.moveX = -dir * 0.7;              // you charge in: a step back, then hit
      if (this.t >= this.nextHit && (adx <= REACH + 6 || !grounded)) {
        this.nextHit = this.t + (0.13 + Math.random() * 0.14) / (1 + 0.5 * F);
        const above = foe.y < me.y - 28, r = Math.random();
        this.moveY = !grounded ? (foe.y > me.y + 10 && r < 0.7 ? 1 : 0) : (above || (jumper && !foeGrounded)) ? -1 : (this.mode === 'mix' ? (r < 0.5 ? 1 : 0) : (r < 0.1 ? 1 : 0));
        this._hit = true;
      }
    }
    // you jump a lot: wait for the landing; you are above: anti-air; dive after you in the air
    if (grounded && !foeGrounded && adx < 60 && foe.y < me.y - 18 && this.t >= this.nextHit) { this.moveY = -1; this._hit = true; this.nextHit = this.t + 0.2; }
    else if (grounded && ((!foeGrounded && adx < 80 && Math.random() < 0.05) || Math.random() < 0.003 + 0.004 * F)) { this._jump = true; this.jumpUntil = this.t + 0.22; }
    // do not walk off the stage on its own
    if (edgeL && this.moveX < 0) this.moveX = 0.4;
    if (edgeR && this.moveX > 0) this.moveX = -0.4;
  }
  /** pick the item move that fits the spot. returns true when it used one */
  useItem(me, foe, adx, dir, predX, grounded, foeGrounded, F, foeAtk) {
    const how = me.item.behave, p = this.p, ay = Math.abs(foe.y - me.y), pad = adx > 1 ? Math.abs(predX - me.x) : adx;
    let go = false, up = 0, hold = 0;
    const fire = () => { this._special = true; this.moveY = up; if (hold) this._specialHold = hold; this.itemAt = this.t + 0.2 + Math.random() * 0.2 - 0.1 * F; return true; };
    const aligned = ay < 55, foeAbove = foe.y < me.y - 30;
    if (how === 'sword') {
      if (adx < 26 && aligned && grounded) { return fire(); }                                                    // slash when close
      if (foeAbove && adx < 34 && grounded) { up = -1; return fire(); }                                           // thrust at you in the air
      if (adx > 20 && adx < 64 && grounded && foeGrounded && (p.guard > 0.3 || foe.guarding || Math.random() < 0.01 + 0.02 * F)) { up = 1; return fire(); }      // plunge crit: over your guard
    } else if (how === 'revdoor') {
      if (adx < 34 && aligned && grounded) return fire();                                                         // side slam
      if (foeAbove && adx < 30 && grounded) { up = -1; return fire(); }                                           // carousel lift
      if (grounded && adx > 40 && adx < 90 && (p.rush > 0.35 || foeAtk === false && Math.random() < 0.012)) { up = 1; return fire(); }      // floor trap where you will run in
    } else if (how === 'rod') {
      if (grounded && adx > 24 && adx < 112 && foeGrounded && aligned && Math.random() < 0.02 + 0.03 * F + (foe.guarding ? 0.06 : 0)) { up = 1; return fire(); }      // a turtle: take his feet
      if (pad > 48 && pad < 150 && ay < 24 && !foe.guarding && Math.random() < 0.05 + 0.05 * F) return fire();
    } else if (how === 'brush') {
      if (adx < 44 && aligned && grounded && (foeAtk || Math.random() < 0.03 + 0.02 * F)) return fire();          // the stroke hits, the wall stays between you
      if (grounded && foeGrounded && adx > 50 && adx < 120 && (p.rush > 0.35 || Math.random() < 0.01)) { up = 1; return fire(); }
    } else if (how === 'yoyo') {
      if (pad > 22 && pad < 112 && aligned) { return fire(); }
    } else if (how === 'watergun') {
      if (pad > 20 && pad < 130 && aligned && (foe.guarding || p.guard > 0.35 || Math.random() < 0.03 + 0.03 * F)) { hold = 0.6 + Math.random() * 0.9; return fire(); }      // soaks a turtle
    } else {                                                                                                    // bomb / molotov / boomerang
      if (grounded && adx < 38 && (foe.guarding || p.rush > 0.4 || Math.random() < 0.008)) { up = 1; return fire(); }      // a mine / smash at the feet
      if (pad > 60 && pad < 215 && aligned && (foe.guarding || p.run > 0.3 || Math.random() < 0.012 + 0.03 * F)) return fire();      // lobbed at a target that cannot dodge easily
      if (foeAbove && how === 'boomerang' && adx < 80 && Math.random() < 0.05) { up = -1; return fire(); }
    }
    return go;
  }
}
