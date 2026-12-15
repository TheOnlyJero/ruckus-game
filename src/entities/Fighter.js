import { PLAYER, CHARACTER, UNITS, COMBAT } from '../config.js';
import { Combo } from '../combat/Combo.js';
import { MOVES } from '../combat/moves.js';
import { StickmanAnimator } from '../character/StickmanAnimator.js';
import { clamp, HURT_POSES } from '../character/Poses.js';
import { pixelText } from '../ui/PixelText.js';
import { CHARACTERS, DEFAULT_CHARACTER } from '../character/characters.js';

// stick push (0..1) -> target speed: first half of the stick walks, the rest ramps up to a run
const speedFor = (n) => {
  const w = 0.55;
  return n <= w ? (n / w) * PLAYER.walkSpeed : PLAYER.walkSpeed + ((n - w) / (1 - w)) * (PLAYER.runSpeed - PLAYER.walkSpeed);
};
const NEUTRAL = { moveX: 0, moveY: 0, jumpHeld: false, jumpPressed: false, hitPressed: false, hitHeld: false, guardHeld: false };
let UID = 0;

/**
 * A fighter: the stickman with moves, guard, damage %, knockback, stocks. It reads only a list of pads
 * ({ moveX, moveY, jumpHeld, jumpPressed, hitPressed, hitHeld, guardHeld }), so a human (touch / keyboard) and a bot (src/ai/Brain.js)
 * drive it the same way and use exactly the same moves.
 */
export class Fighter extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, { name = 'P1', colors, facing = 1, character = DEFAULT_CHARACTER, hat = null } = {}) {
    const F = CHARACTER.frame, key = `fighter_${++UID}`;
    const tex = scene.textures.createCanvas(key, F, F);
    super(scene, x, y, key);
    scene.add.existing(this); scene.physics.add.existing(this);
    this.character = CHARACTERS[character]; this.stat = this.character.stats; this.uid = UID; this.fname = name; this.colors = colors; this.hat = hat; this.texKey = key; this.tex = tex;
    this.animator = new StickmanAnimator({ size: F, scale: CHARACTER.scale, feetRow: CHARACTER.feetRow, thick: CHARACTER.thick, headMul: CHARACTER.headMul, cover: CHARACTER.cover, colors, hat });
    this.body.setSize(PLAYER.bodyW, PLAYER.bodyH).setOffset((F - PLAYER.bodyW) / 2, CHARACTER.feetRow - PLAYER.bodyH);
    this.body.setGravityY(PLAYER.gravity);
    this.setCollideWorldBounds(false);                 // leaving the blast zone costs a stock (the match decides)
    this.coyote = 0; this.buffered = 0; this.facing = facing; this.setFlipX(facing < 0);
    this.combo = new Combo(); this.move = null; this.moveT = 0; this.moveAt = 0; this.moveSpeed = 1; this.moveId = 0; this.hitBuf = 0; this.guarding = false; this.lunged = false;
    this.percent = 0; this.stun = 0; this.invuln = 0; this.flash = 0; this.hurtPose = HURT_POSES.back; this.lastHitBy = {};
    this.locked = false; this.dead = false; this.stocks = 3;
    this.stats = { hits: 0, dealt: 0, maxCombo: 0 };
    this.comboLabel = scene.add.image(x, y, pixelText(scene, '2xHITS', [255, 226, 96])).setOrigin(0.5, 1).setDepth(55).setVisible(false); this.shownCombo = 0;
  }

  /** read the pads (always, so one-shot presses are used up), then act */
  step(inputs, dt) {
    if (this.puppet) { this.puppetStep(dt); return; }
    let moveX = 0, moveY = 0, held = false, pressed = false, hitP = false, hitH = false, guardH = false;
    for (const c of inputs) {
      hitP = c.hitPressed || hitP; hitH = c.hitHeld || hitH; guardH = c.guardHeld || guardH;
      if (Math.abs(c.moveY || 0) > Math.abs(moveY)) moveY = c.moveY;
      if (Math.abs(c.moveX) > Math.abs(moveX)) moveX = c.moveX;
      held = held || c.jumpHeld; pressed = c.jumpPressed || pressed;
    }
    if (this.dead) return;
    this.stun = Math.max(0, this.stun - dt); this.invuln = Math.max(0, this.invuln - dt); this.flash = Math.max(0, this.flash - dt);
    const hurt = this.stun > 0;
    if (this.locked || hurt) { moveX = 0; moveY = 0; held = false; pressed = false; hitP = false; hitH = false; guardH = false; }
    if (hurt) { this.move = null; this.moveAt = 0; this.hitBuf = 0; this.buffered = 0; }
    const b = this.body, onGround = b.blocked.down || b.touching.down;
    // landing thud: the fall speed is remembered while in the air (the physics has already stopped the body when this runs)
    if (!onGround) this.fallV = Math.max(this.fallV || 0, b.velocity.y);
    else { if (this.fallV > 230 * UNITS) this.scene.sfx.play('land', { x: this.x, vol: clamp(this.fallV / (420 * UNITS), 0.4, 1.2) }); this.fallV = 0; }

    // --- you hit where you look: the stick can turn you again while a hit is still winding up, and before the next one starts (also while the button is held) ---
    if (Math.abs(moveX) > 0.05 && (!this.move || this.moveAt < this.move.t[0])) this.facing = Math.sign(moveX);

    // --- hit / guard ---
    this.combo.update(dt);
    this.hitBuf = hitP || hitH ? 0.12 : this.hitBuf - dt;      // holding the button keeps hitting
    if (this.move) {
      this.moveT += dt;
      const [w, a, r] = this.move.t, T = (w + a + r) * this.moveSpeed;
      if (this.moveT >= T) this.move = null;
      else if (this.move.dive && onGround && this.moveAt > this.move.t[0] && this.moveAt < this.move.t[0] + this.move.t[1]) this.endActive();      // the dive kick stops when you land
    }
    this.guarding = guardH && !this.move && !hurt;
    if (!this.move && !this.guarding && this.hitBuf > 0) {            // start a hit: random, but the chain decides what it can be
      const down = moveY > 0.5, up = moveY < -0.5;
      this.move = !onGround ? (down ? MOVES.dive : MOVES.airkick) : down ? MOVES.sweep : up ? MOVES.upkick : this.combo.next();     // stick direction picks the kick, otherwise random
      if (this.move.dive) this.setVelocity(this.facing * 70 * UNITS, 260 * UNITS);
      this.scene.sfx.swing(this.move, this.x);
      this.moveT = 0; this.moveSpeed = this.combo.speed; this.moveId++; this.hitBuf = 0; this.lunged = false;
    }
    this.moveAt = this.move ? this.moveT / this.moveSpeed : 0;         // time in the move at normal speed (what the pose uses)

    if (hurt) {
      // knocked back: no control, just sliding (a little friction on the ground)
      if (onGround) { const k = Math.min(Math.abs(b.velocity.x), PLAYER.brake * 0.5 * dt); this.setVelocityX(b.velocity.x - Math.sign(b.velocity.x) * k); }
    } else {
      // --- horizontal: eased toward the target speed, never snapped ---
      const busy = this.move && onGround ? 0.3 : this.guarding && onGround ? COMBAT.guardMove : 1;
      const target = Math.sign(moveX) * speedFor(Math.abs(moveX)) * busy * this.stat.speed;
      const braking = Math.abs(target) < Math.abs(b.velocity.x) || Math.sign(target) !== Math.sign(b.velocity.x);
      const rate = onGround ? (braking ? PLAYER.brake : PLAYER.accel) : PLAYER.airAccel;
      this.setVelocityX(b.velocity.x + clamp(target - b.velocity.x, -rate * dt, rate * dt));
      // --- jump: coyote time + buffer, and a faster run = a higher jump ---
      this.coyote = onGround ? PLAYER.coyote : this.coyote - dt;
      this.buffered = pressed || (held && onGround) ? PLAYER.buffer : this.buffered - dt;      // holding jump keeps jumping: every landing jumps again at full force
      if (this.buffered > 0 && this.coyote > 0) {
        const run = clamp(Math.abs(b.velocity.x) / PLAYER.runSpeed, 0, 1);
        this.setVelocityY(-(PLAYER.jumpSpeed + PLAYER.jumpRunBonus * run) * this.stat.jump);
        this.buffered = 0; this.coyote = 0;
        this.scene.sfx.play('jump', { x: this.x, vol: 0.8 });
      }
      if (!held && b.velocity.y < -80 * UNITS) this.setVelocityY(b.velocity.y * (1 - (1 - PLAYER.jumpCut) * Math.min(1, dt * 14)));
    }
    this.setFlipX(this.facing < 0);

    // --- look ---
    const img = this.animator.update(dt, { speed: Math.abs(b.velocity.x), vy: b.velocity.y, onGround, move: this.move, at: this.moveAt, guard: this.guarding, hurt: hurt ? this.hurtPose : false });
    this.tex.context.putImageData(img, 0, 0); this.tex.refresh();
    if (this.flash > 0) this.setTintFill(0xffffff); else this.clearTint();
    this.setAlpha(this.invuln > 0 && Math.floor(this.invuln * 18) % 2 === 0 ? 0.3 : 1);      // blinks while it cannot be hurt
    if (this.comboLabel.visible) this.comboLabel.setPosition(Math.round(this.x), Math.round(b.top - 4));
  }

  /** a hit connects. hit = { id, dmg, dir (+1 / -1: the way the attacker faces), knock: { angle, mul }, reaction }. Returns 'hit', 'blocked' or 'none' (cannot be hurt right now). */
  receive(hit) {
    if (this.dead || this.invuln > 0) return 'none';
    const facingAttacker = this.facing === -hit.dir;
    if (this.guarding && facingAttacker && this.stun <= 0) {                     // a guard only works against what you are facing
      this.setVelocityX(hit.dir * 70 * UNITS);
      return 'blocked';
    }
    this.percent += hit.dmg; this.stats.taken = (this.stats.taken || 0) + hit.dmg;
    this.hurtKey = HURT_POSES[hit.reaction] ? hit.reaction : 'back'; this.hurtPose = HURT_POSES[this.hurtKey];
    const speed = (COMBAT.knockBase + COMBAT.knockGrowth * this.percent) * hit.knock.mul / this.stat.weight;
    const vy = -Math.sin(hit.knock.angle) * speed;
    this.setVelocity(hit.dir * Math.cos(hit.knock.angle) * speed, (this.body.blocked.down || this.body.touching.down) ? Math.min(vy, -70 * UNITS) : vy);
    this.stun = COMBAT.stunBase + speed * COMBAT.stunPerSpeed; this.flash = 0.09;
    this.facing = -hit.dir; this.combo.blocked(); this.guarding = false; this.move = null;
    return 'hit';
  }

  // ---- online: the guest's fighters are puppets. They run no physics or rules; they are placed and posed from what the host sends (src/net/NetSession.js) ----
  makePuppet() { this.puppet = true; this.body.enable = false; this.tgt = null; this.vx = 0; this.vy = 0; this.ground = true; this.mvName = 0; this.hurtKeyNow = 0; return this; }
  /** a = one fighter of a host snapshot (see NetSession.hostTick) */
  applySnap(a) {
    const [x, y, vx, vy, facing, ground, mv, at, guard, hurt, pc, sk, dead, fl, iv, cc, lk, st] = a;
    this.tgt = { x, y }; this.vx = vx; this.vy = vy; this.facing = facing; this.ground = !!ground; this.mvName = mv; this.moveAt = at; this.guarding = !!guard; this.hurtKeyNow = hurt;
    this.percent = pc; this.stocks = sk; this.flash = fl ? 0.05 : 0; this.invuln = iv; this.combo.count = cc; this.locked = !!lk; this.stats = { hits: st[0], dealt: st[1], maxCombo: st[2] };
    if (dead && !this.dead) { this.dead = true; this.setVisible(false); this.comboLabel.setVisible(false); this.shownCombo = 0; }
    else if (!dead && this.dead) { this.dead = false; this.setVisible(true); this.setPosition(x, y); }
  }
  puppetStep(dt) {
    if (!this.tgt || this.dead) return;
    const dx = this.tgt.x - this.x, dy = this.tgt.y - this.y;
    if (Math.abs(dx) + Math.abs(dy) > 80) this.setPosition(this.tgt.x, this.tgt.y);                       // a respawn or a big jump: no gliding
    else { const k = Math.min(1, dt * 32 + 0.05); this.setPosition(this.x + dx * k, this.y + dy * k); }
    this.setFlipX(this.facing < 0);
    const img = this.animator.update(dt, { speed: Math.abs(this.vx), vy: this.vy, onGround: this.ground, move: this.mvName ? MOVES[this.mvName] : null, at: this.moveAt, guard: this.guarding, hurt: this.hurtKeyNow ? HURT_POSES[this.hurtKeyNow] || HURT_POSES.back : false });
    this.tex.context.putImageData(img, 0, 0); this.tex.refresh();
    if (this.flash > 0) this.setTintFill(0xffffff); else this.clearTint();
    this.setAlpha(this.invuln > 0 && Math.floor(this.invuln * 18) % 2 === 0 ? 0.3 : 1);
    if (this.comboLabel.visible) this.comboLabel.setPosition(Math.round(this.x), Math.round(this.y - 22));
  }

  /** change colours on the fly (the same skeleton, other skin) */
  setColors(colors) { this.colors = colors; this.animator.renderer.colors = colors; }

  /** the hit area while a strike is on (null otherwise): { x, y, w, h } in world pixels */
  hitbox() {
    const m = this.move; if (!m || this.dead) return null;
    const [w, a] = m.t;
    if (this.moveAt < w || this.moveAt >= w + a) return null;
    const hb = m.hitbox, feet = this.body.bottom, f = this.facing, x0 = this.x + f * hb.x0, x1 = this.x + f * hb.x1;
    if (!this.lunged) { this.lunged = true; this.setVelocityX(this.body.velocity.x + f * m.lunge); }
    return { x: Math.min(x0, x1), y: feet + hb.y0, w: Math.abs(x1 - x0), h: hb.y1 - hb.y0 };
  }

  /** skip to the recovery of the current move (the strike is over: landed on the ground, or bounced off a hit) */
  endActive() { if (this.move) this.moveT = Math.max(this.moveT, (this.move.t[0] + this.move.t[1]) * this.moveSpeed); }

  /** the opponent's combo shows above this fighter while it is being comboed */
  showCombo(n) {
    if (n === this.shownCombo) return;
    this.shownCombo = n;
    if (n < 2) { this.comboLabel.setVisible(false); return; }
    this.comboLabel.setTexture(pixelText(this.scene, `${n}xHITS`, n >= 5 ? [255, 120, 60] : [255, 226, 96])).setVisible(true);
  }

  /** out of the match for a moment (knocked out) */
  die() { this.dead = true; this.setVisible(false); this.body.enable = false; this.comboLabel.setVisible(false); this.shownCombo = 0; }
  /** back in: 0%, a short time where nothing can hurt it */
  respawn(x, y) {
    this.dead = false; this.setVisible(true); this.body.enable = true; this.setPosition(x, y); this.setVelocity(0, 0);
    this.percent = 0; this.stun = 0; this.move = null; this.guarding = false; this.invuln = 2; this.lastHitBy = {}; this.combo.blocked();
  }
  destroy(fromScene) { if (this.comboLabel) this.comboLabel.destroy(); if (this.scene && this.scene.textures.exists(this.texKey)) this.scene.textures.remove(this.texKey); super.destroy(fromScene); }
}
