import { InkDrops } from '../character/InkDrops.js';
import { PLAYER, CHARACTER, UNITS, COMBAT } from '../config.js';
import { Combo } from '../combat/Combo.js';
import { MOVES, MOVESETS, moveByName, movesetFor } from '../combat/moves.js';
import { ITEMS } from '../items/items.js';
import { itemFrameTexture } from '../items/Bomb.js';
import { BOMB_MOVES, ITEM_MOVES } from '../items/bombMoves.js';
import { FX_COLORS, fxHex, ARC_STYLES } from '../fx/Effects.js';
import { WING_PAD } from '../character/Rig.js';
import { StickmanAnimator } from '../character/StickmanAnimator.js';
import { clamp, HURT_POSES } from '../character/Poses.js';
import { pixelText } from '../ui/PixelText.js';
import { CHARACTERS, DEFAULT_CHARACTER } from '../character/characters.js';

// stick push (0..1) -> target speed: first half of the stick walks, the rest ramps up to a run
const speedFor = (n) => {
  const w = 0.55;
  return n <= w ? (n / w) * PLAYER.walkSpeed : PLAYER.walkSpeed + ((n - w) / (1 - w)) * (PLAYER.runSpeed - PLAYER.walkSpeed);
};
const NEUTRAL = { moveX: 0, moveY: 0, jumpHeld: false, jumpPressed: false, hitPressed: false, hitHeld: false, guardHeld: false, specialPressed: false, specialHeld: false };
let UID = 0;

/**
 * A fighter: the stickman with moves, guard, damage %, knockback, stocks. It reads only a list of pads
 * ({ moveX, moveY, jumpHeld, jumpPressed, hitPressed, hitHeld, guardHeld, specialPressed }), so a human (touch / keyboard) and a bot (src/ai/Brain.js)
 * drive it the same way and use exactly the same moves.
 */
export class Fighter extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, { name = 'P1', colors, facing = 1, character = DEFAULT_CHARACTER, hat = null, item = null, traits = null } = {}) {
    const F = CHARACTER.frame, key = `fighter_${++UID}`;
    const tex = scene.textures.createCanvas(key, F, F);
    super(scene, x, y, key);
    scene.add.existing(this); scene.physics.add.existing(this);
    this.character = CHARACTERS[character]; this.stat = this.character.stats; this.size = this.character.size || 1; this.uid = UID; this.fname = name; this.colors = colors; this.hat = hat; this.item = item; this.traits = { shield: 'normal', style: 'normal', ...(traits || {}) }; this.set = movesetFor(this.character, this.traits.style); this.styleSpeed = this.set.speed || 1; this.wings = !!this.character.wings; this.airJumps = 0; this.flapT = 0; this.wingT = 0; this.lastVy = 0; this.counterT = 0; this.guardT = 0; this.parryOpen = 0; this.parryCd = 0; this.bubbleHp = 3; this.bubbleCd = 0; this.bubbleT = 0; this.bubblePop = 0; this.rollT = 0; this.rollCd = 0; this.rollDir = 1; this.texKey = key; this.tex = tex;
    this.animator = new StickmanAnimator({ size: F, scale: CHARACTER.scale * this.size, shape: this.character.shape, feetRow: CHARACTER.feetRow, thick: CHARACTER.thick, headMul: CHARACTER.headMul, cover: CHARACTER.cover, colors, hat });
    this.animator.floatIdle = !!this.character.float; this.animator.drunk = this.traits.style === 'drunken'; this.absorb = 0; this.absorbT = 0; this.swayCd = 0; this.inkFast = 0; this.puddled = false; this.moodT = 0; this.bodyH = 0;
    if (this.character.wings) this.initWingLayer(scene, F);      // (the ANGEL hovers when he stands)
    const bw = Math.round(PLAYER.bodyW * (this.size > 1 ? this.size * 1.3 : 1)), bh = Math.round(PLAYER.bodyH * this.size);      // a bigger fighter is a bigger target
    this.body.setSize(bw, bh).setOffset((F - bw) / 2, CHARACTER.feetRow - bh);
    this.bodyW = bw; this.bodyH = bh;
    this.body.setGravityY(PLAYER.gravity);
    this.setCollideWorldBounds(false);                 // leaving the blast zone costs a stock (the match decides)
    this.coyote = 0; this.buffered = 0; this.facing = facing; this.setFlipX(facing < 0);
    this.combo = new Combo(this.set); this.move = null; this.moveT = 0; this.moveAt = 0; this.moveSpeed = 1; this.moveId = 0; this.hitBuf = 0; this.guarding = false; this.lunged = false;
    this.percent = 0; this.stun = 0; this.invuln = 0; this.flash = 0; this.hurtPose = HURT_POSES.back; this.lastHitBy = {};
    this.locked = false; this.dead = false; this.stocks = 3; this.team = UID;      // (a fighter is his own team; the match puts the 2v2 teams together)
    this.specialCd = 0; this.specialBuf = 0; this.blastUsed = false; this.spawned = true; this.itemReady = true;      // the item (a special move with a cooldown): itemReady = the bomb is on his back
    this.stats = { hits: 0, dealt: 0, maxCombo: 0 };
    this.comboLabel = scene.add.image(x, y, pixelText(scene, '2xHITS', [255, 226, 96])).setOrigin(0.5, 1).setDepth(55).setVisible(false); this.shownCombo = 0;
  }

  /** read the pads (always, so one-shot presses are used up), then act */
  step(inputs, dt) {
    if (this.puppet) { this.puppetStep(dt); return; }
    let moveX = 0, moveY = 0, held = false, pressed = false, hitP = false, hitH = false, guardH = false, specialP = false, specialH = false;
    for (const c of inputs) {
      hitP = c.hitPressed || hitP; specialP = c.specialPressed || specialP; specialH = c.specialHeld || specialH; hitH = c.hitHeld || hitH; guardH = c.guardHeld || guardH;
      if (Math.abs(c.moveY || 0) > Math.abs(moveY)) moveY = c.moveY;
      if (Math.abs(c.moveX) > Math.abs(moveX)) moveX = c.moveX;
      held = held || c.jumpHeld; pressed = c.jumpPressed || pressed;
    }
    if (this.twins) this.twins.record({ moveX, moveY, jumpHeld: held, jumpPressed: pressed, hitPressed: hitP, hitHeld: hitH, guardHeld: guardH });      // (the second twin does the same a moment later)
    this.mashN = (this.mashN || 0) + (hitP ? 1 : 0); this.ghostX = moveX;      // (clashes and ghosts read these: src/wild/fight.js)
    if (this.dead) return;
    this.absorbT = Math.max(0, this.absorbT - dt); if (this.absorbT <= 0) this.absorb = 0; this.swayCd = Math.max(0, this.swayCd - dt); this.inkFast = Math.max(0, this.inkFast - dt);
    this.stun = Math.max(0, this.stun - dt); this.invuln = Math.max(0, this.invuln - dt); this.flash = Math.max(0, this.flash - dt);
    this.chainT = Math.max(0, (this.chainT || 0) - dt); if (this.chainT <= 0) this.chain = 0;          // how many hits in a row he has taken (each hit keeps the chain alive for a second)
    if (this.stun > 0 && (this.chain || 0) >= 5 && guardH) this.breakFree();                           // comboed 5+ times: holding guard breaks out of it
    const hurt = this.stun > 0;
    if (this.locked || hurt) { moveX = 0; moveY = 0; held = false; pressed = false; hitP = false; hitH = false; guardH = false; specialP = false; specialH = false; }
    // SKYFORGE traps (skyforge/traps.js): held by a bear trap, frozen or in a bubble, glued, dizzy, thrown
    this.holdT = Math.max(0, (this.holdT || 0) - dt); this.boxT = Math.max(0, (this.boxT || 0) - dt); this.glueT = Math.max(0, (this.glueT || 0) - dt); this.dizzyT = Math.max(0, (this.dizzyT || 0) - dt); this.flungT = Math.max(0, (this.flungT || 0) - dt);
    if (this.boxT > 0) { hitP = false; hitH = false; guardH = false; specialP = false; specialH = false; }
    if (this.boxT > 0 || this.holdT > 0) { moveX = 0; moveY = 0; held = false; pressed = false; }
    if (this.glueT > 0) { held = false; pressed = false; }
    if (this.dizzyT > 0) { moveX = -moveX; moveY = -moveY; }
    this.pad = { moveY, held, pressed }; this.iceT = Math.max(0, (this.iceT || 0) - dt);      // (SKYFORGE's gear reads these)
    if (specialP && this.scene.skyforge && this.scene.skyforge.use(this)) specialP = false;      // (something built answers the button first)
    this.specialHeld = specialH;                                   // (the water gun's stream reads this)
    if (specialP && this.tether && this.tether.recall) { this.tether.recall(); specialP = false; }      // the yo-yo: pressing again pulls it back
    if (hurt) { this.move = null; this.moveAt = 0; this.hitBuf = 0; this.buffered = 0; }
    const b = this.body, onGround = b.blocked.down || b.touching.down;
    // landing thud: the fall speed is remembered while in the air (the physics has already stopped the body when this runs)
    if (!onGround) this.fallV = Math.max(this.fallV || 0, b.velocity.y);
    else { if (this.fallV > 230 * UNITS) { this.scene.sfx.play('land', { x: this.x, vol: clamp(this.fallV / (420 * UNITS), 0.4, 1.2) }); if (this.scene.vfx) this.scene.vfx('wave', Math.round(this.x), Math.round(b.bottom), 1, this.fallV > 400 * UNITS ? 2 : 1, 0); } this.fallV = 0; }

    // --- you hit where you look: the stick can turn you again while a hit is still winding up, and before the next one starts (also while the button is held) ---
    if (Math.abs(moveX) > 0.05 && (!this.move || this.moveAt < this.move.t[0])) this.facing = Math.sign(moveX);

    // --- hit / guard ---
    this.combo.update(dt);
    this.hitBuf = hitP || hitH ? 0.12 : this.hitBuf - dt;      // holding the button keeps hitting
    if (this.move) {
      this.moveT += dt;
      const [w, a, r] = this.move.t, T = (w + a + r) * this.moveSpeed;
      if (this.moveT >= T) this.move = null;
      else if (this.move.dive && onGround && this.moveAt > this.move.t[0] && this.moveAt < this.move.t[0] + this.move.t[1]) { if (this.move.landSlam) this.scene.slamFx(this); this.endActive(); }      // the dive kick stops when you land
    }
    // --- the special (the item): a button press is remembered a moment, then it starts as soon as nothing else is going on and the item is ready ---
    this.specialCd = Math.max(0, this.specialCd - dt); this.specialBuf = specialP ? 0.15 : this.specialBuf - dt;
    if (onGround) this.blastUsed = false;
    if (!this.move && !hurt && this.item && this.specialBuf > 0 && this.specialCd <= 0) this.startSpecial(moveY, held, onGround);
    if (this.move && this.move.special && !this.spawned && this.moveT / this.moveSpeed >= this.move.spawnAt) { this.spawned = true; this.specialCd = this.move.cooldown; this.scene.useSpecial(this, this.move.special, this.specialAim, moveX); }
    this.itemReady = this.specialCd <= 0;
    this.counterT = Math.max(0, this.counterT - dt); this.bubblePop = Math.max(0, this.bubblePop - dt); this.rollT = Math.max(0, this.rollT - dt); this.rollCd = Math.max(0, this.rollCd - dt);
    if (this.traits.shield === 'bubble') {      // BUBBLE: popped = no guard until it is back; hurt-free time grows it back a hit at a time
      if (this.bubbleHp <= 0) { this.bubbleCd -= dt; if (this.bubbleCd <= 0) { this.bubbleHp = 3; this.bubbleT = 0; this.scene.spark(Math.round(this.x), Math.round(this.y - 2), [[120, 200, 255], [255, 255, 255]], 8); } guardH = false; }
      else if (this.bubbleHp < 3) { this.bubbleT += dt; if (this.bubbleT > 3.5) { this.bubbleHp++; this.bubbleT = 0; } }
    }
    const wasGuarding = this.guarding; this.guarding = guardH && !this.move && !hurt && this.rollT <= 0;
    if (this.traits.shield === 'roll' && this.guarding && !wasGuarding && onGround && this.rollCd <= 0 && Math.abs(moveX) > 0.5) {      // ROLL: a guard pressed while moving is a roll instead (a split second where nothing can hurt)
      this.rollT = 0.26; this.rollCd = 0.95; this.rollDir = Math.sign(moveX); this.facing = this.rollDir; this.invuln = Math.max(this.invuln, 0.3); this.guarding = false;
      this.scene.spark(Math.round(this.x), Math.round(this.body.bottom - 1), [[214, 196, 164], [255, 255, 255]], 6); this.scene.sfx.play('whoosh', { x: this.x, rate: 1.2 });
    }
    this.guardT = this.guarding ? this.guardT + dt : 0; this.parryOpen = Math.max(0, this.parryOpen - dt); this.parryCd = Math.max(0, this.parryCd - dt);
    if (this.guarding && !wasGuarding && this.traits.shield === 'parry' && this.parryCd <= 0) {      // PARRY: a fresh guard opens a short window where a hit is parried; mashing guard does not keep it open
      this.parryOpen = COMBAT.parryWindow; this.parryCd = COMBAT.parryCd; this.flash = Math.max(this.flash, 0.05);
    }
    if (!this.move && !this.guarding && this.hitBuf > 0) {            // start a hit: random, but the chain decides what it can be
      const down = moveY > 0.5, up = moveY < -0.5;
      const set = this.set, running = onGround && set.dash && Math.abs(b.velocity.x) > 88 * UNITS && Math.sign(b.velocity.x) === this.facing;
      this.move = !onGround ? (down ? set.dive : set.airkick) : down ? set.sweep : up ? set.upkick : running ? set.dash : this.combo.next();     // stick direction picks the kick (the brute: smash, tiger uppercut), running + hit = the brute's charge, otherwise random
      if (this.move.dive) this.setVelocity(this.facing * 70 * UNITS, 260 * UNITS);
      this.scene.sfx.swing(this.move, this.x);
      this.moveT = 0; this.moveSpeed = this.combo.speed * (this.character.attack || 1) * this.styleSpeed; this.moveId++; this.hitBuf = 0; this.lunged = false;
    }
    this.moveAt = this.move ? this.moveT / this.moveSpeed : 0; this.setPuddle(this.isMelted());         // time in the move at normal speed (what the pose uses)

    if (hurt) {
      // knocked back: no control, just sliding (a little friction on the ground)
      if (onGround) { const k = Math.min(Math.abs(b.velocity.x), PLAYER.brake * 0.5 * dt * (this.iceT > 0 ? 0.08 : 1)); this.setVelocityX(b.velocity.x - Math.sign(b.velocity.x) * k); }
    } else {
      // --- horizontal: eased toward the target speed, never snapped ---
      const busy = this.move && onGround ? 0.3 : this.guarding && onGround ? COMBAT.guardMove : 1;
      let target = Math.sign(moveX) * speedFor(Math.abs(moveX)) * busy * this.stat.speed * (this.webT > 0 ? 0.45 : 1) * (this.glueT > 0 ? 0.4 : 1) * (this.hordeSpeed || 1) * (this.inkFast > 0 ? 1.3 : 1);      // (hordeSpeed: the Horde SPEED pickup)      // (WEBBED by a big spider: slow)
      this.carryT = Math.max(0, (this.carryT || 0) - dt);
      if (this.carryT > 0 && Math.sign(moveX) === Math.sign(this.carryV) && Math.abs(moveX) > 0.05) target = Math.sign(moveX) * Math.max(Math.abs(target), Math.abs(this.carryV));      // the speed of the turn is kept for a moment, not eased back down to a walk
      this.runT = Math.max(0, (this.runT || 0) - dt);
      if (onGround && Math.abs(b.velocity.x) > PLAYER.walkSpeed * 1.25 && Math.sign(b.velocity.x) !== Math.sign(moveX || 0) * -1) { this.runV = b.velocity.x; this.runT = 0.18; }      // (remembers the last run speed for a moment)
      if (onGround && !this.move && !this.guarding && this.runT > 0 && Math.abs(moveX) > 0.2 && Math.sign(moveX) === -Math.sign(this.runV)) {      // a sharp turn at a run keeps the speed: no stop, no crawl back up
        this.setVelocityX(-this.runV * 0.9); this.carryV = -this.runV * 0.9; this.carryT = 0.35; this.runT = 0; this.runV = 0; this.scene.spark(Math.round(this.x), Math.round(this.body.bottom - 1), [[214, 196, 164], [255, 255, 255]], 4);
      }
      const braking = Math.abs(target) < Math.abs(b.velocity.x) || Math.sign(target) !== Math.sign(b.velocity.x);
      const rate = (onGround ? (braking ? PLAYER.brake : PLAYER.accel) : PLAYER.airAccel) * (onGround && this.iceT > 0 ? (braking ? 0.05 : 0.3) : 1);      // (ice: slow to start, very slow to stop)
      if (onGround && this.flungT < 1.9) this.flungT = 0;
      if (!(this.flungT > 0)) this.setVelocityX(b.velocity.x + clamp(target - b.velocity.x, -rate * dt, rate * dt));      // (a catapult's throw is not slowed)
      if (this.rollT > 0) this.setVelocityX(this.rollDir * 235 * UNITS);      // (the roll)
      // --- jump: coyote time + buffer, and a faster run = a higher jump ---
      this.coyote = onGround ? PLAYER.coyote : this.coyote - dt;
      this.buffered = pressed || (held && onGround) ? PLAYER.buffer : this.buffered - dt;      // holding jump keeps jumping: every landing jumps again at full force
      this.jumpAge = (this.jumpAge === undefined ? 9 : this.jumpAge) + dt;      // time since the jump began: a short tap still rises almost the whole jump (the early-release cut only starts after 0.2 s)
      let jumpedNow = false;
      if (this.buffered > 0 && this.coyote > 0) {
        jumpedNow = true;
        const run = clamp(Math.abs(b.velocity.x) / PLAYER.runSpeed, 0, 1);
        this.setVelocityY(-(PLAYER.jumpSpeed + PLAYER.jumpRunBonus * run) * this.stat.jump);
        this.buffered = 0; this.coyote = 0; this.jumpAge = 0;
        this.scene.sfx.play('jump', { x: this.x, vol: 0.8 });
      }
      if (this.wings || this.skyJumps) {      // ANGEL: one extra jump in the air, with a flap of the wings (skyJumps: SKYFORGE gives everybody one more)
        if (onGround) this.airJumps = (this.wings ? this.character.airJumps || 1 : 0) + (this.skyJumps || 0);
        else if (pressed && !jumpedNow && this.coyote <= 0 && this.airJumps > 0 && !this.move && !this.guarding) {
          this.airJumps--; this.flapT = 0.3; this.buffered = 0;
          this.setVelocityY(-PLAYER.jumpSpeed * 1.02 * this.stat.jump); this.jumpAge = 0; if (this.scene.vfx) { this.scene.vfx('ring', Math.round(this.x), Math.round(this.y), 1, 26, 1); if (this.wings) this.scene.vfx('feather', Math.round(this.x), Math.round(this.y - 10), 1, 8); }
          this.scene.sfx.play('jump', { x: this.x, vol: 0.8 });
          this.scene.spark(Math.round(this.x), Math.round(this.y + 6), [[255, 252, 244], [250, 243, 228], [238, 226, 205]], 7);
        }
      }
      if (!held && this.jumpAge > 0.2 && b.velocity.y < -80 * UNITS) this.setVelocityY(b.velocity.y * (1 - (1 - PLAYER.jumpCut) * Math.min(1, dt * 14)));
    }
    this.setFlipX(this.facing < 0);
    this.setRotation(this.rollT > 0 ? (1 - this.rollT / 0.26) * Math.PI * 2 * this.rollDir : 0);      // a roll tumbles

    // --- look ---
    this.itemLook(); this.hatMood(dt, hurt);
    this.ghostTick(dt);
    this.wingLook(dt, onGround, b.velocity.y, hurt);
    const img = this.animator.update(dt, { speed: Math.abs(b.velocity.x), vy: b.velocity.y, onGround, move: this.move, at: this.moveAt, guard: this.guarding, hurt: hurt ? this.hurtPose : false, world: this.worldInfo(b.velocity.x, b.bottom) });
    this.tex.context.putImageData(img, 0, 0); this.tex.refresh();
    this.wingSync();
    if (this.flash > 0) this.setTintFill(0xffffff); else this.clearTint();
    this.setAlpha(this.invuln > 0 && Math.floor(this.invuln * 18) % 2 === 0 ? 0.3 : 1);      // blinks while it cannot be hurt
    if (this.comboLabel.visible) this.comboLabel.setPosition(Math.round(this.x), Math.round(b.top - 4));
    this.shieldFx(); this.feel(dt);
  }

  // ---------------------------------------------------------------- feel: telegraphs and the high-% overdrive (visuals only, drawn from state both sides can see)
  /** a heavy strike: the finisher (every 5th hit), a dive, a slam or an armoured charge */
  isHeavyMove(m) { return !!m && !m.special && (m.fx === 'big' || m.dive || m.slam || m.armor); }
  isFinisherMove(m) { return !!m && (m === MOVES[this.set.finisher] || m.name === this.set.finisher); }
  /**
   * TELEGRAPH: during the wind-up of a finisher or a heavy / dive attack the fighter blinks gold and a glint grows at the fist, so it can be read and answered (guard, parry, dodge).
   * OVERDRIVE (150%+): a few sparks orbiting the body and the odd zap (no ring), hotter the higher the percent. Subtle on purpose.
   */
  feel(dt) {
    const sc = this.scene; if (!sc || !sc.add) return;
    if (!this.fg) this.fg = sc.add.graphics().setDepth(this.depth + 0.4);
    const g = this.fg; g.clear();
    if (this.dead || !this.visible) return;
    const m = this.move, t = sc.time.now / 1000;
    if (this.character.shape && this.character.shape.ink) {                                  // INK: drops that fall, fly and splash (only for the eye)
      const d = this.drops || (this.drops = new InkDrops(sc, this.depth + 0.3)), pup = this.puppet, on = pup ? this.ground : this.body.blocked.down || this.body.touching.down;
      d.follow(this, dt, on, pup ? this.vx : this.body.velocity.x, pup ? this.vy : this.body.velocity.y, this.handPos()); d.update(dt, this.colors, (x, y) => sc.floorAt(x, y));
    }
    // --- ABSORB: what he has saved up glows round his fist. The SLEEPY CAT snores
    if (this.absorb > 0) { const h = this.handPos(), k = this.absorb / 14, r = 2 + Math.round(4 * k + Math.sin(t * 14)); g.fillStyle(0xff8cdc, 0.3).fillCircle(Math.round(h[0]), Math.round(h[1]), r + 3); g.fillStyle(0xff8cdc, 0.9).fillCircle(Math.round(h[0]), Math.round(h[1]), r); g.fillStyle(0xffffff, 1).fillRect(Math.round(h[0]) - 1, Math.round(h[1]) - 1, 2, 2); }
    if (this.hat && this.hat.id === 'sleepycat' && this.moodT <= 0 && !m && !this.puddled) { const u = (t * 0.55 + this.uid * 0.3) % 1, zx = Math.round(this.x + this.facing * (11 + 5 * u)), zy = Math.round(this.y - 30 * this.size - 12 - 12 * u); if (u < 0.85) { g.fillStyle(0xffffff, 0.9 * (1 - u)); g.fillRect(zx, zy, 4, 1).fillRect(zx + 2, zy + 1, 1, 1).fillRect(zx + 1, zy + 2, 1, 1).fillRect(zx, zy + 3, 4, 1); } }
    // --- telegraph
    if (m && !m.special && (this.isFinisherMove(m) || this.isHeavyMove(m)) && this.moveAt < m.t[0]) {
      const k = Math.max(0, Math.min(1, this.moveAt / m.t[0])), fin = this.isFinisherMove(m), col = fin ? 0xffd23c : 0xffffff;
      if (this.tellId !== this.moveId) { this.tellId = this.moveId; if (!this.puppet) sc.sfx.play('tell', { x: this.x, vol: fin ? 1 : 0.7 }); }
      if (Math.floor(k * 9) % 2 === 0) this.setTintFill(fin ? 0xffe27a : 0xffffff);                       // the blink
      const fx = Math.round(this.x + this.facing * 12), fy = Math.round(this.y - 8), r = 2 + Math.round(k * 4);      // a crisp glint at the fist that grows as the strike comes
      g.fillStyle(col, 0.95).fillRect(fx - 1, fy - 1, 2, 2); g.fillStyle(col, 0.55 + 0.45 * k).fillRect(fx - r, fy, r * 2, 1).fillRect(fx, fy - r, 1, r * 2);
    } else if (!m) this.tellId = -1;
    // --- overdrive
    if (this.percent >= 150) {
      const hot = Math.min(1, (this.percent - 150) / 120), pulse = 0.5 + 0.5 * Math.sin(t * (7 + 5 * hot) + this.uid), cx = this.x, cy = this.y - 2;
      const col = hot > 0.55 ? 0xff4a2a : hot > 0.2 ? 0xff9a2e : 0xffd23c;
      for (let i = 0; i < 4; i++) {                                                                    // sparks orbit and flicker
        const a = t * (3 + 2 * hot) + i * 1.57 + this.uid, rr = 15 + 3 * Math.sin(t * 9 + i), on = Math.sin(t * 17 + i * 2.3) > -0.2;
        if (on) g.fillStyle(i % 2 ? 0xffffff : col, 0.9).fillRect(Math.round(cx + Math.cos(a) * rr * 0.9), Math.round(cy + Math.sin(a) * rr * 1.3), 2, i % 2 ? 2 : 1);
      }
      if (Math.random() < dt * (3 + 6 * hot)) { const x = cx + (Math.random() - 0.5) * 16, y = cy + 10 - Math.random() * 30; this.zap = { x, y, life: 0.12 }; }
      if (this.zap) { const z = this.zap; z.life -= dt; if (z.life <= 0) this.zap = null; else { g.lineStyle(1, 0xffffff, 0.9); g.beginPath(); g.moveTo(z.x, z.y); g.lineTo(z.x + (Math.random() - 0.5) * 7, z.y - 4 - Math.random() * 4); g.lineTo(z.x + (Math.random() - 0.5) * 9, z.y - 9 - Math.random() * 4); g.strokePath(); } }
    }
  }

  /** a point in the rig's design space (centre 32, feet row 60) to the world. The old code used the 64 frame's centre; the frame is bigger now, so it goes through the real mapping (item offsets are already in sprite pixels, raw = true) */
  spriteToWorld(px, py, f, raw) {
    const S = this.animator.renderer.S, F = CHARACTER.frame, Fy = CHARACTER.feetRow;
    const sx = raw ? (px - 32) : (px - 32) * S, sy = raw ? (py - 60) : (py - 60) * S;
    return [this.x + sx * f, this.y + (Fy - F / 2) + sy];
  }
  /** the wings' own picture: a bigger texture drawn as a second image, BEHIND every fighter when the wings are on his back (so they never cover another player), and just above him when they wrap round the front */
  initWingLayer(scene, F) {
    const W = F + 2 * WING_PAD; this.wingKey = `${this.texKey}_wing`;
    this.wingTex = scene.textures.createCanvas(this.wingKey, W, W);
    this.animator.renderer.wingSeparate = true;
    this.wingImg = scene.add.image(this.x, this.y, this.wingKey).setDepth(-1);
  }
  wingSync() {
    const im = this.wingImg, r = this.animator.renderer; if (!im) return;
    if (!r.wing || !r.wbuf || !this.visible || this.dead) { im.setVisible(false); return; }
    this.wingTex.context.putImageData(r.wbuf, 0, 0); this.wingTex.refresh();
    im.setVisible(true).setPosition(this.x, this.y).setFlipX(this.flipX).setRotation(this.rotation).setAlpha(this.alpha).setDepth(r.wing.front ? this.depth + 0.5 : -1);
    if (this.flash > 0) im.setTintFill(0xffffff); else im.clearTint();
  }

  /** the ANGEL's wings for this frame: tucked when standing, a quick flap on the double jump, spread in the air, wrapped round the front when guarding, swung in the wing attacks */
  wingLook(dt, onGround, vy, hurt) {
    if (!this.wings) return;
    const r = this.animator.renderer, m = this.move, at = this.moveAt || 0;
    this.wingT += dt; this.flapT = Math.max(0, this.flapT - dt);
    if (!this.puppet) this.lastVy = vy; else { if (!onGround && vy < this.lastVy - 150) this.flapT = 0.3; this.lastVy = vy; }      // (a puppet cannot see the jump press: a sudden upward push in the air is the flap)
    const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
    let open, front = false, far;
    if (this.guarding) { open = 0.5; front = true; }
    else if (m && m.wing) {
      const t0 = m.t[0], t1 = m.t[1], k = m.wing;
      if (k === 'dive') open = 0.1;
      else if (k === 'glide') open = 0.05;
      else if (k === 'burst') { open = at < t0 ? lerp(0.5, 0.2, at / t0) : 1; far = open; }
      else if (k === 'rise') open = at < t0 ? lerp(0.2, 0.5, at / t0) : at < t0 + t1 ? 1 : lerp(1, 0.5, (at - t0 - t1) / 0.2);
      else { front = true; open = at < t0 ? lerp(0.25, 0.4, at / t0) : at < t0 + t1 ? lerp(0.55, 1, (at - t0) / (t1 * 0.5)) : lerp(1, 0.5, (at - t0 - t1) / 0.2); }
    }
    else if (hurt) open = 1;
    else if (this.flapT > 0) { const u = 1 - this.flapT / 0.3; open = u < 0.4 ? lerp(1, 0.1, u / 0.4) : lerp(0.1, 0.98, (u - 0.4) / 0.6); far = open; }
    else if (!onGround) {      // rising: quick beats; falling: held high and wide, a slow ripple
      if (vy < -40) { open = 0.78 + 0.2 * Math.sin(this.wingT * 20); far = 0.78 + 0.2 * Math.sin(this.wingT * 20 + 0.7); }
      else { open = 0.93 + 0.06 * Math.sin(this.wingT * 6); far = 0.93 + 0.06 * Math.sin(this.wingT * 6 + 1.1); }
    }
    else {      // on the ground: a slow breathing, and the wings beat with the stride when he walks and run back when he sprints
      const sp = Math.min(1, Math.abs(this.body ? this.body.velocity.x : 0) / (PLAYER.runSpeed || 1));
      const idle = (1 - sp), pulse = idle * 0.2 * Math.pow(Math.max(0, Math.sin(this.wingT * 1.7)), 3);      // standing still: a slow breath, and every few seconds a lazy flap
      open = 0.7 + 0.1 * Math.sin(this.wingT * 2.6) + pulse - 0.1 * sp + 0.14 * sp * Math.sin(this.wingT * 13);
      far = 0.7 + 0.1 * Math.sin(this.wingT * 2.6 + 0.9) + pulse * 0.9 - 0.1 * sp + 0.14 * sp * Math.sin(this.wingT * 13 + 0.8);
    }
    const cl = (v) => Math.max(0, Math.min(1, v));
    r.wing = { open: cl(open), front, far: far === undefined ? undefined : cl(far) };
  }

  /** the near hand in the world (the joints of the last drawn frame; the sprite is 64 wide, centred on the fighter, mirrored when he faces left) */
  handPos() {
    const J = this.animator.renderer.lastJ, f = this.facing || 1;
    if (!J) return [this.x + f * 5, this.y + 4];
    return this.spriteToWorld(J.arms[0].hand[0], J.arms[0].hand[1], f);
  }
  /** the nozzle of a held item that has one (the water gun): the hand + where the item sits + the nozzle's place on the sprite */
  muzzlePos() {
    const J = this.animator.renderer.lastJ, it = this.item, f = this.facing || 1;
    if (!J || !it || !it.muzzle) return this.handPos();
    const hd = J.arms[0].hand, sc = this.animator.renderer.S * this.animator.renderer.headMul;
    return this.spriteToWorld(hd[0] + (it.hold[0] + it.muzzle[0]) * sc, hd[1] + (it.hold[1] + it.muzzle[1]) * sc, f, true);
  }
  /** where the fighter is in the world, for the tentacles (OCTO only; the others never read it) */
  worldInfo(vx, feetY) {
    if (!this.animator.tent) return null;
    const sc = this.scene;
    return { wx: this.x, facing: this.facing, vx, onGround: this.puppet ? this.ground : (this.body.blocked.down || this.body.touching.down), feetY, floorAt: (x) => (sc.floorAt ? sc.floorAt(x, feetY) : feetY) };
  }
  /** the item's special starts. Stick up (or the jump button in the air) = blast jump (once per time in the air), down = drop it at the feet (or lob it down from the air), otherwise throw it */
  startSpecial(moveY, held, onGround) {
    const up = moveY < -0.5 || (!onGround && held), down = moveY > 0.5;
    const set = this.item.moves || ITEM_MOVES[this.item.behave] || ITEM_MOVES.bomb;
    const m = BOMB_MOVES[up && !this.blastUsed ? set.up : down && onGround ? set.down : set.throw];
    this.specialAim = m.special.endsWith('throw') ? (up ? -1 : down ? 1 : 0) : 0;
    this.move = m; this.moveT = 0; this.moveSpeed = 1; this.moveId++; this.hitBuf = 0; this.specialBuf = 0; this.lunged = true; this.spawned = false; this.guarding = false;
  }
  // ---- INK's puddle
  isMelted() { const m = this.move; return !!m && !!m.puddle && this.moveAt >= m.t[0] * 0.5 && this.moveAt < m.t[0] + m.t[1]; }
  /** a puddle is as low as the floor: what does not reach down there goes over him */
  setPuddle(on) {
    this.animator.melt = on; if (this.puddled === on || !this.body) return; this.puddled = on; const F = CHARACTER.frame, h = on ? 11 : this.bodyH;
    this.body.setSize(this.bodyW, h).setOffset((F - this.bodyW) / 2, CHARACTER.feetRow - h); const b = this.body, d = (on ? 1 : -1) * (this.bodyH - 11); b.position.y += d; b.prev.y += d; b.prevFrame.y += d; b.updateCenter();      // (his feet stay where they are, in this very frame)
    if (on) this.scene.spark(Math.round(this.x), Math.round(this.body.bottom - 3), [[18, 14, 36], [60, 48, 102], [140, 132, 208]], 9);
  }
  /** hats that react: the knight's visor comes down while he guards, the cat wakes up when he is hit */
  hatMood(dt, hurt) {
    const h = this.hat; if (!h || !h.states) return; if (hurt && !this.wasHurt && h.states.hurt) { if (this.moodT <= 0 && !this.puppet) this.scene.sfx.play('hiss', { x: this.x }); this.moodT = 1.5; } this.wasHurt = hurt; this.moodT = Math.max(0, this.moodT - dt);
    this.animator.renderer.hatMood = this.moodT > 0 && h.states.hurt ? 'hurt' : this.guarding && h.states.guard ? 'guard' : null;
  }
  /** what the item looks like right now: on his back when it is ready, in his hand from the start of the move until it is thrown or placed, gone while it grows back */
  itemLook() {
    const r = this.animator.renderer, m = this.move, held = !!(m && m.special && (this.moveAt < m.spawnAt || m.keepHeld));
    r.item = this.item && (held || this.itemReady) ? this.item : null; r.itemHeld = held; r.backSeparate = true; this.backLayerLook(held); r.itemFrame = this.item && this.item.still ? (m && m.name === 'drlift' ? Math.floor(this.scene.time.now / 45) % 8 : 0) : Math.floor(this.scene.time.now / 90) % 4;
  }

  /** an item with backLayer (the revolving door) is carried on the back as its own picture, one layer behind every fighter, so no other fighter ever looks as if it is inside the door */
  backLayerLook(held) {
    const it = this.item, show = !!(it && it.backLayer && !held && this.itemReady && !this.dead && this.visible);
    if (!show) { if (this.backImg) this.backImg.setVisible(false); return; }
    const tk = itemFrameTexture(this.scene, it, 0);
    if (!this.backImg) this.backImg = this.scene.add.image(0, 0, tk.key).setDepth(-1);
    this.backImg.setTexture(tk.key).setOrigin(0.5, 1).setPosition(Math.round(this.x - this.facing * 5), Math.round(this.y + 27)).setVisible(true).setAlpha(this.alpha);
  }

  /** combo breaker: after 5 hits in a row, holding guard shakes off the stun, a short moment of safety and a small shove away from the corner */
  breakFree() {
    this.stun = 0; this.chain = 0; this.chainT = 0; this.invuln = Math.max(this.invuln, 0.6); this.flash = 0.12; this.hurtKey = 0; this.hitBuf = 0;
    this.setVelocityX(-this.facing * 90 * UNITS);
    this.scene.spark(Math.round(this.x), Math.round(this.y - 4), [[255, 255, 255], [150, 220, 255]], 10); this.scene.sfx.play('block', { x: this.x });
  }

  /** a hit connects. hit = { id, dmg, dir (+1 / -1: the way the attacker faces), knock: { angle, mul }, reaction }. Returns 'hit', 'blocked' or 'none' (cannot be hurt right now). */
  receive(hit) {
    if (this.scene.wild) hit = this.scene.wild.bend(this, hit);
    if (this.dead || this.invuln > 0) return 'none';
    if (hit.src && hit.src !== this && hit.src.team === this.team) return 'none';      // teams: no friendly fire
    if (hit.src && hit.src !== this) this.lastAtt = hit.src;      // (who to credit a K.O.'s impact frame to)
    if (hit.melee && !hit.grab && this.move && this.move.sway && this.swayCd <= 0 && this.stun <= 0 && this.moveAt < this.move.t[0]) {      // DRUNKEN: he happens to lean the other way
      this.swayCd = 4; this.invuln = Math.max(this.invuln, 0.12); this.scene.popText(this.x, this.y - 32, 'SWAY!', [120, 230, 170]); this.scene.sfx.play('whoosh', { x: this.x, rate: 1.5 }); return 'none';
    }
    const facingAttacker = this.facing === -hit.dir;
    const guardable = !hit.grab;      // (a GRAB goes through every shield)
    if (guardable && this.traits.shield === 'bubble' && this.guarding && this.stun <= 0 && this.bubbleHp > 0) {      // BUBBLE: blocks from every side
      this.bubbleHp--; this.bubbleT = 0; this.bubblePop = 0.2; this.setVelocityX(hit.dir * 50 * UNITS);
      if (this.bubbleHp <= 0) { this.bubbleCd = 5; this.guarding = false; this.scene.spark(Math.round(this.x), Math.round(this.y - 2), [[120, 200, 255], [255, 255, 255]], 14); this.scene.sfx.play('block', { x: this.x, vol: 1.3 }); }
      return 'blocked';
    }
    if (guardable && this.guarding && facingAttacker && this.stun <= 0 && this.parryOpen > 0 && hit.melee) {      // PARRY: guard tapped right on time = no damage (the scene then fires the counter)
      this.parryOpen = 0; this.invuln = Math.max(this.invuln, 0.35);
      return 'parried';
    }
    if (guardable && this.guarding && facingAttacker && this.stun <= 0) {                     // a guard only works against what you are facing
      this.setVelocityX(hit.dir * (this.traits.shield === 'absorb' ? 100 : 70) * UNITS);
      if (this.traits.shield === 'absorb') { this.absorb = Math.min(14, this.absorb + hit.dmg * 0.5); this.absorbT = 6; this.scene.spark(Math.round(this.x + this.facing * 8), Math.round(this.y - 6), [[255, 140, 220], [255, 255, 255]], 5); }      // ABSORB: half of it goes into his fists (GameScene.resolve lets it out)
      if (this.traits.style === 'boxer') this.counterT = 0.8;      // BOXER: the next punch within this time is a counter-punch
      if (this.traits.shield === 'thorns' && hit.melee && hit.src && hit.src !== this) this.scene.thornsFx(this, hit.src, hit.dir);      // THORNS: the attacker pays
      return 'blocked';
    }
    if (this.move && this.move.armor && this.moveAt >= this.move.t[0] && this.moveAt < this.move.t[0] + this.move.t[1]) {      // the charge: he keeps going. He takes the damage, a small shove, but no flinch
      this.percent += hit.dmg; this.stats.taken = (this.stats.taken || 0) + hit.dmg; this.flash = 0.09; this.setVelocityX(this.body.velocity.x + hit.dir * 25 * UNITS); if (this.scene.wild) this.scene.wild.struck(this, hit);
      return 'hit';
    }
    this.chain = (this.chainT > 0 ? this.chain || 0 : 0) + 1; this.chainT = 1.0;
    this.percent += hit.dmg; this.stats.taken = (this.stats.taken || 0) + hit.dmg;
    this.hurtKey = HURT_POSES[hit.reaction] ? hit.reaction : 'back'; this.hurtPose = HURT_POSES[this.hurtKey];
    const speed = Math.min(COMBAT.knockBase * 16, (COMBAT.knockBase + COMBAT.knockGrowth * this.percent + COMBAT.knockQuad * Math.max(0, this.percent - 125) ** 2) * hit.knock.mul / this.stat.weight);      // (capped: a huge percent after a long combo must not throw a fighter through the walls in one step)
    const vy = -Math.sin(hit.knock.angle) * speed;
    this.setVelocity(hit.dir * Math.cos(hit.knock.angle) * speed, (this.body.blocked.down || this.body.touching.down) ? Math.min(vy, -70 * UNITS) : vy);
    this.stun = COMBAT.stunBase + speed * COMBAT.stunPerSpeed; this.flash = 0.09;
    this.facing = -hit.dir; this.combo.blocked(); this.guarding = false; this.move = null;
    if (this.scene.wild) this.scene.wild.struck(this, hit);
    return 'hit';
  }

  // ---- online: the guest's fighters are puppets. They run no physics or rules; they are placed and posed from what the host sends (src/net/NetSession.js) ----
  makePuppet() { this.puppet = true; this.body.enable = false; this.tgt = null; this.vx = 0; this.vy = 0; this.ground = true; this.mvName = 0; this.hurtKeyNow = 0; return this; }
  /** a = one fighter of a host snapshot (see NetSession.hostTick) */
  applySnap(a) {
    const [x, y, vx, vy, facing, ground, mv, at, guard, hurt, pc, sk, dead, fl, iv, cc, lk, st] = a;
    this.tgt = { x, y }; this.vx = vx; this.vy = vy; this.facing = facing; this.ground = !!ground; this.mvName = mv; this.moveAt = at; this.guarding = !!guard; this.hurtKeyNow = hurt;
    this.chain = a[19] | 0; this.chainT = this.chain ? 0.5 : 0; const ii = a[20]; if (ii !== undefined && ii >= 0 && ITEMS[ii] && this.item !== ITEMS[ii]) { this.item = ITEMS[ii]; if (this.scene.match) this.scene.match.refreshItem(this); } this.absorb = a[21] || 0;
    this.itemReady = a[18] !== 0; this.percent = pc; this.stocks = sk; this.flash = fl ? 0.05 : 0; this.invuln = iv; this.combo.count = cc; this.locked = !!lk; this.stats = { hits: st[0], dealt: st[1], maxCombo: st[2] };
    if (dead && !this.dead) { this.dead = true; this.setVisible(false); this.comboLabel.setVisible(false); this.shownCombo = 0; }
    else if (!dead && this.dead) { this.dead = false; this.setVisible(true); this.setPosition(x, y); }
  }
  puppetStep(dt) {
    if (!this.tgt || this.dead) return;
    this.move = this.mvName ? moveByName(this.mvName) : null;      // (only for the item's look: a puppet runs no moves)
    this.itemLook(); this.animator.melt = this.isMelted(); this.hatMood(dt, !!this.hurtKeyNow);
    const dx = this.tgt.x - this.x, dy = this.tgt.y - this.y;
    if (Math.abs(dx) + Math.abs(dy) > 80) this.setPosition(this.tgt.x, this.tgt.y);                       // a respawn or a big jump: no gliding
    else { const k = Math.min(1, dt * 32 + 0.05); this.setPosition(this.x + dx * k, this.y + dy * k); }
    this.setFlipX(this.facing < 0);
    this.wingLook(dt, this.ground, this.vy, false);
    const img = this.animator.update(dt, { speed: Math.abs(this.vx), vy: this.vy, onGround: this.ground, move: this.mvName ? moveByName(this.mvName) : null, at: this.moveAt, guard: this.guarding, world: this.worldInfo(this.vx, this.y + 29), hurt: this.hurtKeyNow ? HURT_POSES[this.hurtKeyNow] || HURT_POSES.back : false });
    this.tex.context.putImageData(img, 0, 0); this.tex.refresh();
    this.wingSync();
    if (this.flash > 0) this.setTintFill(0xffffff); else this.clearTint();
    this.setAlpha(this.invuln > 0 && Math.floor(this.invuln * 18) % 2 === 0 ? 0.3 : 1);
    if (this.comboLabel.visible) this.comboLabel.setPosition(Math.round(this.x), Math.round(this.y - 22));
    this.shieldFx(); this.feel(dt);
  }

  /** the BUBBLE shield's picture: a ring round the fighter while he guards (it flares when it takes a hit and fades toward red as it wears down) */
  shieldFx() {
    if (this.traits.shield !== 'bubble') return;
    const g = this.bubbleG || (this.bubbleG = this.scene.add.graphics().setDepth(53)); g.clear();
    if (!this.guarding || this.dead || !this.visible) return;
    const hp = this.puppet ? 3 : this.bubbleHp, col = hp >= 3 ? 0x78c8ff : hp === 2 ? 0xb8e070 : 0xff7a50, r = 22 + (this.bubblePop > 0 ? 3 : 0), cy = this.puppet ? this.y + 3 : this.body.center.y;
    g.fillStyle(col, this.bubblePop > 0 ? 0.34 : 0.16); g.fillCircle(Math.round(this.x), Math.round(cy), r); g.lineStyle(2, col, 0.95); g.strokeCircle(Math.round(this.x), Math.round(cy), r);
  }

  /** change colours on the fly (the same skeleton, other skin) */
  setColors(colors) { this.colors = colors; this.animator.renderer.colors = colors; }

  /** the hit area while a strike is on (null otherwise): { x, y, w, h } in world pixels */
  hitbox() {
    const m = this.move; if (!m || this.dead || !m.hitbox) return null;      // (the item's specials have no hitbox: their bomb does the hurting)
    const [w, a] = m.t;
    if (this.moveAt < w || this.moveAt >= w + a) return null;
    const hb = m.hitbox, z = this.size, feet = this.body.bottom, f = this.facing, x0 = this.x + f * hb.x0 * z, x1 = this.x + f * hb.x1 * z;
    if (!this.lunged) {
      this.lunged = true; this.setVelocityX(this.body.velocity.x + f * m.lunge);
      if (m.hop) this.setVelocityY(-m.hop);                              // the tiger uppercut takes him off the ground
      if (m.slam) this.scene.slamFx(this);                               // the ground smash: dust and shake the moment the fists land
      this.strikeFx(m, feet, f, z);
    }
    return { x: Math.min(x0, x1), y: feet + hb.y0 * z, w: Math.abs(x1 - x0), h: (hb.y1 - hb.y0) * z };
  }

  /** the epic layer at the start of every strike: a slash arc, speed lines for the fast ones, shockwaves for the smashes, light for the ANGEL's specials (src/fx/Effects.js) */
  strikeFx(m, feet, f, z) {
    const sc = this.scene; if (!sc.vfx) return;
    const col = this.fxColor(), style = ARC_STYLES.indexOf(this.traits.arcStyle), hb = m.hitbox, reach = hb.x1 - Math.min(0, hb.x0), x = Math.round(this.x), cy = Math.round(feet + (hb.y0 + hb.y1) / 2 * z);
    if (reach >= 24 && !m.dive) {
      if (style >= 4) {      // INFERNO: starts at the front of the fighter, grows with how hard the move hits, rides along while running; AUTO colour keeps the fire palette
        const k = Math.max(0.85, Math.min(1.7, 0.75 + (m.dmg || 8) * 0.06)), fc = this.traits.arcColor && this.traits.arcColor !== 'auto' ? col : this.wings ? col : 99;
        sc.vfxFollow = this; sc.vfx('arc', Math.round(this.x + f * 7 * z), cy, f, Math.round(Math.max(16, reach * 0.62) * z * k), fc, 4 + (m.knock && m.knock.angle >= 0.8 ? 1 : 0)); sc.vfxFollow = null;
      } else sc.vfx('arc', Math.round(this.x + f * hb.x0 * 0.35 * z), cy, f, Math.round(Math.max(16, reach * 0.62) * z), col, Math.max(0, style));
    }
    if (m.lunge >= 110 * UNITS || m.wing === 'glide') sc.vfx('streak', x, Math.round(feet - 16), f, 0, col);
    if (m.slam) sc.vfx('wave', x + f * 14, Math.round(feet), f, 2, 0);
    if (m.wing === 'glide') sc.vfx('wave', x, Math.round(feet), f, 1, col);
    if (m.wing === 'rise') { sc.vfx('pillar', x, Math.round(feet), f, 70, col); sc.vfx('feather', x, Math.round(feet - 20), f, 7); }
    if (m.wing === 'burst') { sc.vfx('ring', x, Math.round(feet - 24), f, 64, col); sc.vfx('pillar', x, Math.round(feet), f, 110, col); sc.vfx('wave', x, Math.round(feet), f, 2, col); sc.vfx('feather', x, Math.round(feet - 24), f, 14); }
  }

  /** the colour index of this fighter's effects (src/fx/Effects.js): the ARC COLOR custom, or by default gold for the ANGEL and white for everyone else */
  fxColor() { const i = FX_COLORS.indexOf(this.traits.arcColor); return i >= 0 ? i : this.wings ? 1 : 0; }

  /** afterimages: fast moves leave ghost copies of the fighter that fade out */
  ghostTick(dt) {
    const m = this.move, fast = m && (m.wing === 'glide' || m.wing === 'dive' || m.dive || m.lunge >= 150 * UNITS) && this.moveAt >= m.t[0] * 0.6;
    this.ghostT = (this.ghostT || 0) - dt; if (!fast || this.ghostT > 0 || !this.visible) return;
    this.ghostT = 0.045;
    const mk = (key) => { const g = this.scene.add.image(this.x, this.y, key).setFlipX(this.flipX).setDepth(this.depth - 0.2).setTintFill(fxHex(this.fxColor())).setAlpha(0.45); this.scene.tweens.add({ targets: g, alpha: 0, duration: 190, onComplete: () => g.destroy() }); };
    mk(this.texKey); if (this.wingImg && this.wingImg.visible) mk(this.wingKey);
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
  die() { this.absorb = 0; if (this.puddled) this.setPuddle(false); this.animator.melt = false; if (this.fg) this.fg.clear(); if (this.drops) this.drops.clear(); this.dead = true; if (this.wingImg) this.wingImg.setVisible(false); if (this.bubbleG) this.bubbleG.clear(); this.setRotation(0); this.setVisible(false); this.body.enable = false; this.comboLabel.setVisible(false); this.shownCombo = 0; }
  /** back in: 0%, a short time where nothing can hurt it */
  respawn(x, y) {
    this.dead = false; this.setVisible(true); this.body.enable = true; this.setPosition(x, y); this.setVelocity(0, 0);
    this.offT = 0; this.absorb = 0; this.swayCd = 0; this.moodT = 0; this.setPuddle(false); this.percent = 0; this.stun = 0; this.move = null; this.guarding = false; this.invuln = 2; this.guardT = 0; this.parryOpen = 0; this.bubbleHp = 3; this.bubbleCd = 0; this.rollT = 0; this.chain = 0; this.chainT = 0; this.specialCd = 0; this.blastUsed = false; this.lastHitBy = {}; this.lastAtt = null; this.combo.blocked();
  }
  destroy(fromScene) { if (this.drops) { this.drops.destroy(); this.drops = null; } if (this.twins) { const b = this.twins.b; this.twins = null; b.destroy(fromScene); } if (this.wingImg) this.wingImg.destroy(); if (this.scene && this.wingKey && this.scene.textures.exists(this.wingKey)) this.scene.textures.remove(this.wingKey); if (this.comboLabel) this.comboLabel.destroy(); if (this.bubbleG) this.bubbleG.destroy(); if (this.fg) this.fg.destroy(); if (this.scene && this.scene.textures.exists(this.texKey)) this.scene.textures.remove(this.texKey); super.destroy(fromScene); }
}
