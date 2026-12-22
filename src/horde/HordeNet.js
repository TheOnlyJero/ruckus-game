// ONLINE HORDE (2 to 4 players). The host runs the whole Horde as if everyone sat at his screen; the guests run none of it. With every snapshot (NetSession.hostTick) the host adds
// `hordeSnap(horde)`: the wave, the score, every enemy as a sprite frame + place + tint, the pickups, and the few lines / laser pictures drawn that frame. The guests show it with
// HordeView, which keeps the same HUD, health bars and results screen as Horde itself. Nothing here knows what an enemy DOES, so a new enemy needs no change in this file.
import { Horde, DROPS } from './Horde.js';
import { ENEMY_TYPES, BOSSES } from './enemies.js';
import { itemById } from '../items/items.js';
import { itemFrameTexture } from '../items/Bomb.js';

const TYPES = Object.keys(ENEMY_TYPES), KINDS = Object.keys(DROPS);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const CMDS = ['lineStyle', 'lineBetween', 'fillStyle', 'fillRect', 'fillCircle', 'strokeEllipse', 'strokeCircle', 'fillTriangle'];

/** host: remember what is drawn into a Graphics since its last clear(), so the guests can draw the same */
function record(g) {
  g.rec = [];
  CMDS.forEach((m, i) => { const o = g[m].bind(g); g[m] = (...a) => { g.rec.push([i, ...a.map(r2)]); o(...a); return g; }; });
  const c = g.clear.bind(g); g.clear = () => { g.rec = []; c(); return g; };
}
/** host: start recording (once, when the match is made) */
export function hordeHost(h) { [h.gfx, h.shotG, h.fx].forEach(record); h.stampRec = []; }

/** host: everything a guest needs to draw this moment */
export function hordeSnap(h) {
  return {
    w: h.wave, k: h.kos, s: h.score,
    e: h.enemies.filter((e) => !e.dead).map((e) => {
      const p = e.sprite, held = e.held && e.held.visible ? [r1(e.held.x), r1(e.held.y), e.held.tintFill ? 1 : 0] : 0;
      const flags = (p.flipX ? 1 : 0) | (p.flipY ? 2 : 0) | (e.dying ? 4 : 0) | (p.tintFill ? 8 : 0) | ((e.dazed && e.state === 'hurt') || (e.ai === 'eyeboss' && e.s.mode === 'dizzy') ? 16 : 0);
      return [e.uid, TYPES.indexOf(e.type), e.boss ? BOSSES.indexOf(e.boss) : -1, r1(p.x), r1(p.y), +p.frame.name || 0, flags, Math.round(p.angle), r2(p.alpha), p.tintTopLeft, Math.max(0, Math.round(e.hp)), e.hpMax, held];
    }),
    d: h.drops.map((d) => [d.id, KINDS.indexOf(d.kind), Math.round(d.img.x), Math.round(d.img.y), r2(d.img.alpha)]),
    b: h.humans.map((p) => [r1(Math.max(0, p.powerT || 0)), r1(Math.max(0, p.speedT || 0)), p.shieldBuff ? 1 : 0]),
    g: [...h.gfx.rec, ...h.shotG.rec, ...h.fx.rec], t: h.stampRec,
  };
}

/** guest: the Horde as the host tells it */
export class HordeView extends Horde {
  constructor(scene) { super(scene); this.byId = new Map(); this.dropById = new Map(); this.stamps = []; }
  /** a new snapshot arrived */
  apply(m) {
    const s = this.s;
    if (m.w !== this.wave || m.k !== this.kos || m.s !== this.score) { this.wave = m.w; this.kos = m.k; this.score = m.s; this.refreshHud(); }
    const seen = new Set(); this.bossRef = null;
    for (const [id, ti, bi, x, y, fr, flags, ang, al, tint, hp, hpMax, held] of m.e) {
      seen.add(id); let e = this.byId.get(id);
      if (!e) {
        const d = ENEMY_TYPES[TYPES[ti]]; if (!d) continue; const boss = BOSSES[bi] || null, sc = boss ? boss.scale : d.scale;
        e = { uid: id, d, boss, sc, x, y, w: d.w * sc, h: d.h * sc, sprite: s.add.sprite(x, y, 'en_' + d.sheet, 0).setOrigin(d.origin[0], d.origin[1]).setScale(sc).setDepth(-0.5), held: null };
        this.byId.set(id, e);
      }
      e.tx = x; e.ty = y; e.hp = hp; e.hpMax = hpMax; e.dying = !!(flags & 4); e.ceil = !!(flags & 2); e.dazed = !!(flags & 16);
      const p = e.sprite; p.setFrame(fr).setFlip(!!(flags & 1), !!(flags & 2)).setAngle(ang).setAlpha(al);
      if (flags & 8) p.setTintFill(tint); else if (tint === 0xffffff) p.clearTint(); else p.setTint(tint);
      if (held) {
        const it = itemById('bomb'), t = itemFrameTexture(s, it, Math.floor(s.time.now / 90) % it.frames.length);
        if (!e.held) e.held = s.add.image(0, 0, t.key).setScale(2).setDepth(-0.4);
        e.hx = held[0] - x; e.hy = held[1] - y; e.held.setVisible(true).setTexture(t.key).setOrigin(t.ox, t.oy); if (held[2]) e.held.setTintFill(0xff5a3c); else e.held.clearTint();
      } else if (e.held) e.held.setVisible(false);
      if (e.boss && !e.dying) this.bossRef = e;
    }
    for (const [id, e] of this.byId) if (!seen.has(id)) { e.dead = true; e.sprite.destroy(); if (e.held) e.held.destroy(); this.byId.delete(id); }
    this.enemies = [...this.byId.values()];
    const ds = new Set();
    for (const [id, ki, x, y, al] of m.d) {
      ds.add(id); let d = this.dropById.get(id);
      if (!d) { const kind = KINDS[ki]; if (!kind) continue; d = { kind, img: s.add.image(x, y, DROPS[kind].icon).setDepth(30) }; this.dropById.set(id, d); }
      d.img.setPosition(x, y).setAlpha(al);
    }
    for (const [id, d] of this.dropById) if (!ds.has(id)) { d.img.destroy(); this.dropById.delete(id); }
    m.b.forEach(([pw, sp, sh], i) => { const p = this.humans[i]; if (p) { p.powerT = pw; p.speedT = sp; p.shieldBuff = !!sh; } });
    const g = this.fx; g.clear(); for (const [i, ...a] of m.g) if (CMDS[i]) g[CMDS[i]](...a);
    this.stamps = m.t;
  }
  /** every frame: glide between the snapshots, then the same HUD as the host */
  update(dt, rdt) {
    this.hudTick(); this.stampBegin(); for (const [n, x, y, o] of this.stamps) this.stamp(n, x, y, o);
    const k = Math.min(1, rdt * 28 + 0.05), af = this.s.afx;
    for (const e of this.enemies) {
      const dx = e.tx - e.x, dy = e.ty - e.y; if (Math.abs(dx) + Math.abs(dy) > 80) { e.x = e.tx; e.y = e.ty; } else { e.x += dx * k; e.y += dy * k; }
      e.sprite.setPosition(Math.round(e.x), Math.round(e.y)); if (e.held) e.held.setPosition(Math.round(e.x + (e.hx || 0)), Math.round(e.y + (e.hy || 0)));
      if (e.dazed && af) { const b = e.sprite.getBounds(); af.hold(e, 'daze_stars', e.x, Math.max(34, b.top - 4) - 8, { depth: 55 }); }
    }
    if (af) for (const d of this.dropById.values()) { const sp = af.hold(d, 'pickup_sparkles', d.img.x, d.img.y, { depth: 29 }); if (sp) sp.setAlpha(d.img.alpha); if (DROPS[d.kind].glint) af.hold(d, 'metal_glint', d.img.x + 5, d.img.y - 6, { depth: 31, blink: true }); }
    this.drawBars(); if (this.s.match.state === 'fight') this.buffHud();
  }
}
