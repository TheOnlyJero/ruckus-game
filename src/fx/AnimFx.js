/**
 * The sprite-sheet effects in assets/fx/vfx (one strip each, frame size + per-frame delays + loop in vfx_animations.json)
 * and the horde icons in assets/ui/horde. Every effect is anchored on its frame centre.
 *
 *   afx.play(name, x, y, o)        one-shot (destroyed after its last frame). o: rot, flipX, flipY, depth, follow: () => {x, y} | null (moves with something; null ends it)
 *   afx.hold(owner, name, x, y, o) keep a looping effect on something: call it every frame while it should show (daze stars over a stunned enemy, sparkles on a pickup).
 *                                  It is removed by itself on the first frame nobody holds it. o.blink = true: play it once, then again after a random pause (a glint).
 *   afx.frame()                    once per frame, after everybody had a chance to hold their effects
 */
export const VFX = ['parry_ring', 'metal_glint', 'weapon_glint', 'dive_warning_streak', 'daze_stars', 'pickup_sparkles', 'warning_flash'];
export const HORDE_ICONS = ['heart_pickup', 'orb_power', 'orb_speed', 'orb_shield', 'score_coin', 'skull', 'star', 'best_wave_crown', 'wave_flag', 'wave_banner_medium', 'wave_banner_small', 'rematch', 'lobby_players', 'horde_lobby_tile'];
const rnd = (a, b) => a + Math.random() * (b - a);

/** load everything (call from a scene's preload) */
export function preloadAnimFx(scene) {
  if (!scene.cache.json.exists('vfx_anims')) scene.load.json('vfx_anims', 'assets/fx/vfx/vfx_animations.json');
  for (const n of VFX) if (!scene.textures.exists('vfx_' + n)) scene.load.image('vfx_' + n, `assets/fx/vfx/${n}.png`);
  preloadHordeIcons(scene);
}
export function preloadHordeIcons(scene, only = HORDE_ICONS) { for (const n of only) if (!scene.textures.exists('hz_' + n)) scene.load.image('hz_' + n, `assets/ui/horde/${n}.png`); }

export class AnimFx {
  constructor(scene) {
    this.s = scene; this.live = []; this.held = new Map(); this.frameNo = 0;
    const j = scene.cache.json.get('vfx_anims') || {}; this.meta = j;
    for (const n of VFX) {
      const a = j[n], tex = scene.textures.exists('vfx_' + n) && scene.textures.get('vfx_' + n); if (!a || !tex) continue;
      for (let i = 0; i < a.frames; i++) if (!tex.has(String(i))) tex.add(String(i), 0, (i % a.columns) * a.frameWidth, Math.floor(i / a.columns) * a.frameHeight, a.frameWidth, a.frameHeight);
      const frames = []; for (let i = 0; i < a.frames; i++) frames.push({ key: 'vfx_' + n, frame: String(i), duration: a.delaysMs[i] });
      if (!scene.anims.exists('vfx_' + n)) scene.anims.create({ key: 'vfx_' + n, frames, repeat: a.loop ? -1 : 0 });
      if (!scene.anims.exists('vfx_' + n + '_once')) scene.anims.create({ key: 'vfx_' + n + '_once', frames, repeat: 0 });
    }
  }
  ok(name) { return this.s.anims.exists('vfx_' + name); }
  sprite(name, x, y, o) {
    const rot = o.rot || 0, sp = this.s.add.sprite(rot ? x : Math.round(x), rot ? y : Math.round(y), 'vfx_' + name, '0');
    return sp.setDepth(o.depth ?? 47).setRotation(rot).setFlip(!!o.flipX, !!o.flipY);
  }
  play(name, x, y, o = {}) {
    if (!this.ok(name)) return null;
    const sp = this.sprite(name, x, y, o); sp.play('vfx_' + name + '_once');
    sp.once('animationcomplete', () => sp.destroy());
    if (o.follow) this.live.push({ sp, follow: o.follow });
    return sp;
  }
  hold(owner, name, x, y, o = {}) {
    if (!this.ok(name)) return null;
    let m = this.held.get(owner); if (!m) this.held.set(owner, (m = {}));
    let h = m[name];
    if (!h || !h.sp.active) {
      const sp = this.sprite(name, x, y, o); h = m[name] = { sp };
      if (o.blink) {                                                                              // a glint: once, a random pause, once again...
        const go = () => { if (!sp.active) return; sp.setVisible(true).play('vfx_' + name + '_once'); };
        sp.on('animationcomplete', () => { sp.setVisible(false); this.s.time.delayedCall(rnd(o.gapMin ?? 700, o.gapMax ?? 2200), go); });
        sp.setVisible(false); this.s.time.delayedCall(rnd(0, 900), go);
      } else sp.play({ key: 'vfx_' + name, startFrame: Math.floor(Math.random() * (this.meta[name] ? this.meta[name].frames : 1)) });     // (a random start, so two of them never pulse in step)
    }
    h.seen = this.frameNo; h.sp.setPosition(Math.round(x), Math.round(y)); if (o.depth !== undefined) h.sp.setDepth(o.depth);
    return h.sp;
  }
  frame() {
    for (const l of this.live) { if (!l.sp.active) continue; const p = l.follow(); if (!p) l.sp.destroy(); else l.sp.setPosition(Math.round(p.x), Math.round(p.y)); }
    this.live = this.live.filter((l) => l.sp.active);
    for (const [owner, m] of this.held) {
      for (const k of Object.keys(m)) if (m[k].seen !== this.frameNo || !m[k].sp.active) { m[k].sp.destroy(); delete m[k]; }
      if (!Object.keys(m).length) this.held.delete(owner);
    }
    this.frameNo++;
  }
}
