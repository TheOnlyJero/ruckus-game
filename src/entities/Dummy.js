import { PLAYER, CHARACTER, COMBAT, UNITS } from '../config.js';
import { StickmanAnimator } from '../character/StickmanAnimator.js';
import { pixelText } from '../ui/PixelText.js';
import { HURT_POSES } from '../character/Poses.js';

const COLORS = { near: [30, 120, 128], far: [96, 178, 182] };       // teal, so it never gets lost against black fighters
const pctColor = (p) => (p < 30 ? [244, 246, 250] : p < 60 ? [255, 226, 96] : p < 100 ? [255, 150, 50] : [255, 70, 52]);

/**
 * Training dummy: gets hit, builds up damage %, and the more damaged it is the further a hit sends it. It also raises its guard
 * now and then (random), so blocked punches can be tested. Falls off the screen -> the scene respawns it at 0%.
 */
export class Dummy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    const F = CHARACTER.frame;
    if (scene.textures.exists('dummy_live')) scene.textures.remove('dummy_live');
    const tex = scene.textures.createCanvas('dummy_live', F, F);
    super(scene, x, y, 'dummy_live');
    scene.add.existing(this); scene.physics.add.existing(this);
    this.tex = tex;
    this.animator = new StickmanAnimator({ size: F, scale: CHARACTER.scale, feetRow: CHARACTER.feetRow, thick: CHARACTER.thick, headMul: CHARACTER.headMul, cover: CHARACTER.cover, colors: COLORS });
    this.body.setSize(PLAYER.bodyW, PLAYER.bodyH).setOffset((F - PLAYER.bodyW) / 2, CHARACTER.feetRow - PLAYER.bodyH);
    this.body.setGravityY(PLAYER.gravity);
    this.setCollideWorldBounds(false);
    this.percent = 0; this.stun = 0; this.guard = false; this.guardTimer = 1.5; this.facing = -1; this.lastHit = -1; this.flash = 0; this.shown = ''; this.hurtPose = HURT_POSES.back;
    this.label = scene.add.image(x, y, pixelText(scene, '0%', pctColor(0))).setOrigin(0.5, 1).setDepth(55);
    this.comboLabel = scene.add.image(x, y, pixelText(scene, '2xHITS', [255, 226, 96])).setOrigin(0.5, 1).setDepth(55).setVisible(false);
  }

  reset(x, y) { this.percent = 0; this.stun = 0; this.guard = false; this.guardTimer = 1.5; this.lastHit = -1; this.setPosition(x, y); this.setVelocity(0, 0); }

  /** a punch connects. hit = { id, dmg, dir (+1 / -1 away from the attacker), knock: { angle, mul } }. Returns 'hit' or 'blocked'. */
  receive(hit) {
    this.lastHit = hit.id;
    this.facing = -hit.dir;                                           // turns toward the attacker
    if (this.guard && this.stun <= 0) {
      this.setVelocityX(hit.dir * 70 * UNITS); this.guardShake = 0.1;
      return 'blocked';
    }
    this.percent += hit.dmg; this.hurtPose = HURT_POSES[hit.reaction] || HURT_POSES.back;      // a different reaction for each kind of hit
    const speed = (COMBAT.knockBase + COMBAT.knockGrowth * this.percent) * hit.knock.mul;
    const vy = -Math.sin(hit.knock.angle) * speed;
    this.setVelocity(hit.dir * Math.cos(hit.knock.angle) * speed, this.body.blocked.down ? Math.min(vy, -70 * UNITS) : vy);
    this.stun = COMBAT.stunBase + speed * COMBAT.stunPerSpeed; this.guard = false; this.guardTimer = 1 + Math.random() * 1.5;
    this.flash = 0.09;
    return 'hit';
  }

  update(dt, playerX) {
    const b = this.body, onGround = b.blocked.down || b.touching.down;
    this.stun = Math.max(0, this.stun - dt); this.flash = Math.max(0, this.flash - dt); this.guardShake = Math.max(0, (this.guardShake || 0) - dt);
    if (this.stun <= 0) {
      this.facing = playerX >= this.x ? 1 : -1;
      this.guardTimer -= dt;
      if (this.guardTimer <= 0) { this.guard = !this.guard; this.guardTimer = this.guard ? 0.9 + Math.random() * 1.2 : 1.2 + Math.random() * 2; }
    }
    if (onGround) { const k = Math.min(Math.abs(b.velocity.x), PLAYER.brake * (this.stun > 0 ? 0.5 : 1) * dt); this.setVelocityX(b.velocity.x - Math.sign(b.velocity.x) * k); }
    this.setFlipX(this.facing < 0);
    this.tex.context.putImageData(this.animator.update(dt, { speed: Math.abs(b.velocity.x), vy: b.velocity.y, onGround, guard: this.guard && this.stun <= 0, hurt: this.stun > 0 ? this.hurtPose : false }), 0, 0);
    this.tex.refresh();
    if (this.flash > 0) this.setTintFill(0xffffff); else this.clearTint();
    // damage number floats above the head
    const txt = `${Math.min(999, Math.round(this.percent))}%`;
    if (txt !== this.shown) { this.shown = txt; this.label.setTexture(pixelText(this.scene, txt, pctColor(this.percent))); }
    this.label.setPosition(Math.round(this.x), Math.round(b.top - 2));
    if (this.comboLabel.visible) this.comboLabel.setPosition(Math.round(this.x), Math.round(b.top - 14));
  }

  showCombo(n) {
    if (n < 2) { this.comboLabel.setVisible(false); return; }
    this.comboLabel.setTexture(pixelText(this.scene, `${n}xHITS`, n >= 5 ? [255, 120, 60] : [255, 226, 96])).setVisible(true);
  }
  destroy(fromScene) { this.label.destroy(); this.comboLabel.destroy(); super.destroy(fromScene); }
}
