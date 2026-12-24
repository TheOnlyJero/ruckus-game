import { Fighter } from './Fighter.js';
import { BLAST } from '../levels/arena.js';
import { LEVEL } from '../levels/bigLevel.js';

const DELAY = 0.1, BESIDE = 20, HOLD = 0.55;      // how long after you he does it, how far beside you he walks, how long guard is held to leave him / call him
/** the second twin is a bit lighter (or darker, for the light skins), so you can tell them apart */
const other = (c) => { const l = (c.near[0] * 3 + c.near[1] * 6 + c.near[2]) / 10, t = l < 120 ? 255 : 0, k = l < 40 ? 0.34 : 0.26, m = (v) => Math.round(v + (t - v) * k); return { ...c, near: c.near.map(m), far: c.far.map(m) }; };

/**
 * The second body of the TWINS. He is a whole Fighter of his own (own damage, own moves, he can be hit), but not in scene.fighters: he has no stocks, no HUD slot and no pad.
 * scene.partners lists these; scene.bodies = everybody who can be hit. The host runs him, a guest shows him (NetSession: `tw`).
 */
export class Twins {
  constructor(scene, f) {
    this.s = scene; this.f = f; this.q = []; this.stay = false; this.latch = false; this.t = 0; this.pad = {}; this.jumpT = 0; this.stepUp = 0;
    const b = this.b = new Fighter(scene, f.x - f.facing * BESIDE, f.y, { name: f.fname, colors: other(f.colors), facing: f.facing, character: f.character.id, hat: f.hat, item: null, traits: f.traits });
    b.twinOf = f; b.slot = f.slot; b.team = f.team; b.stats = f.stats; b.stocks = 1; b.hordePower = f.hordePower; b.setDepth(f.depth - 0.1); f.twins = this;
    scene.physics.add.collider(b, scene.platforms); if (scene.guest) b.makePuppet();
  }
  get alive() { return !this.b.dead; }
  /** what the player pressed (Fighter.step: the presses are used up there) */
  record(p) { this.q.push({ ...p, at: this.t }); if (this.q.length > 90) this.q.shift(); }
  solo(on) { const f = this.f; f.stat = on ? f.character.solo : f.character.stats; f.soloTwin = on; }
  step(dt) {
    const f = this.f, b = this.b, s = this.s; this.t += dt; b.team = f.team; b.stats = f.stats; b.locked = f.locked;
    if (s.guest) { b.step([], dt); return; }
    b.hordePower = f.hordePower; b.hordeSpeed = f.hordeSpeed; if (b.dead) { this.q.length = 0; return; }
    if (f.dead) { b.die(); return; }
    // holding guard (without being hit) leaves him there / calls him back
    if (f.guarding && f.guardT > HOLD && !this.latch) { this.latch = true; this.stay = !this.stay; s.popText(b.x, b.y - 28, this.stay ? 'STAY!' : 'COMING!', [255, 236, 40]); s.sfx.play('color', { x: b.x, rate: this.stay ? 0.9 : 1.3 }); } else if (!f.guarding) this.latch = false;
    let p = null, hit = false, jump = false; while (this.q.length && this.q[0].at <= this.t - DELAY) { p = this.q.shift(); hit = hit || p.hitPressed; jump = jump || p.jumpPressed; } if (p) this.pad = p; const o = this.pad, ground = b.body.blocked.down || b.body.touching.down, a = s.arena;
    let foe = null, fd = 1e9; for (const t of s.targets) { if (t.team === f.team || t.dead || t.dying) continue; const d = Math.abs(t.x - b.x) + Math.abs(t.y - b.y); if (d < fd) { fd = d; foe = t; } }
    let x = o.moveX || 0, y = o.moveY || 0; const want = f.x - f.facing * BESIDE, gap = want - b.x, far = Math.abs(f.x - b.x), wantHit = hit || o.hitHeld;
    if (this.stay) x = 0;
    else if (far > 62 || (Math.abs(x) < 0.3 && Math.abs(gap) > 9)) x = Math.sign(gap) * (far > 62 ? 1 : 0.5);
    if (foe && fd < 90 && wantHit && (this.stay || Math.abs(x) < 0.3)) x = Math.sign(foe.x - b.x) * 0.07; else if (foe && this.stay) x = Math.sign(foe.x - b.x || 1) * 0.06;
    this.stepUp -= dt; if (!this.stay && ground && f.y < b.y - 26 && (f.body.blocked.down || f.body.touching.down) && this.stepUp <= 0) { jump = true; this.jumpT = 0.3; this.stepUp = 0.6; }      // (you stand higher up: he jumps after you)
    if (this.stay) jump = false;
    if (b.x < 12 && x <= 0) x = 1; else if (b.x > a.w - 12 && x >= 0) x = -1; this.jumpT = Math.max(0, this.jumpT - dt);
    b.step([{ moveX: x, moveY: y, jumpHeld: (!this.stay && !!o.jumpHeld) || this.jumpT > 0, jumpPressed: jump, hitPressed: hit, hitHeld: !!o.hitHeld, guardHeld: !!o.guardHeld, specialPressed: false, specialHeld: false }], dt);
    if (s.gates) s.gates.fighter(b);
    const off = b.x < -10 || b.x > a.w + 10 || b.y < -40 || b.y > a.h + 10; b.offT = off ? (b.offT || 0) + dt : 0;
    if (s.match.fighting && (!Number.isFinite(b.x + b.y) || b.x < -BLAST || b.x > a.w + BLAST || b.y < -BLAST - 50 || b.y > a.h + BLAST || b.offT > 1.5 || (s.big && b.percent >= LEVEL.boomPct) || (s.skyforge && s.skyforge.voidY != null && b.body.bottom > s.skyforge.voidY + 16))) this.lost();
  }
  /** the second one is out: you go on alone */
  lost() {
    const b = this.b, s = this.s, a = s.arena, c = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : (lo + hi) / 2); s.match.koBurst(c(b.x, 0, a.w), c(b.y, 0, a.h)); b.die(); this.alone();
  }
  alone() { const f = this.f, s = this.s; this.stay = false; this.q.length = 0; this.solo(true); s.popText(f.x, f.y - 34, 'ANGRY!', [255, 84, 56]); s.vfx('ring', Math.round(f.x), Math.round(f.y), 1, 30, 1); s.sfx.play('tell', { x: f.x, rate: 0.7 }); }
  /** Match.knockOut: you are out while the other one still stands. You become him, and no stock is lost */
  takeOver() {
    const f = this.f, b = this.b, s = this.s, a = s.arena; if (b.dead || f.dead) return false;
    const x = Math.max(0, Math.min(a.w, Number.isFinite(f.x) ? f.x : a.w / 2)), y = Math.max(0, Math.min(a.h, Number.isFinite(f.y) ? f.y : a.h / 2)); s.match.koBurst(x, y);
    const v = { x: b.body.velocity.x, y: b.body.velocity.y }, px = b.x, py = b.y, pc = b.percent; b.die(); f.body.reset(px, py); f.setVelocity(v.x, v.y); f.percent = pc; f.stun = 0; f.move = null; f.offT = 0; f.gateX = null; f.chain = 0; f.lastHitBy = {}; f.invuln = Math.max(f.invuln, 0.9);
    for (const k of ['boxT', 'holdT', 'glueT', 'dizzyT', 'flungT']) f[k] = 0; f.body.setAllowGravity(true); this.alone(); return true;
  }
  /** a new stock: both are back */
  back() { const f = this.f, b = this.b; this.solo(false); this.stay = false; this.q.length = 0; b.respawn(f.x - f.facing * BESIDE, f.y); b.facing = f.facing; }
}
