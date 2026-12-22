/** SKYFORGE: what a bot notices around it: who to hit (fighters, but also creatures and turrets) and what to get out of the way of. How good it is at it depends on its level (SKILL). */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * dodge: how often it reacts to a danger   see: how early, seconds   mobs: how near a creature must be before it turns to it, px   smash: it goes for a rival's turrets and barricades within this distance
 * gap: the widest gap it dares to jump     push: how readily it leaves a fight it is losing  (0 = never)
 */
export const SKILL = {
  easy: { dodge: 0.15, see: 0.25, mobs: 48, smash: 0, gap: 116, push: 0 },
  normal: { dodge: 0.45, see: 0.32, mobs: 80, smash: 60, gap: 124, push: 0 },
  hard: { dodge: 0.8, see: 0.4, mobs: 110, smash: 110, gap: 150, push: 0.3 },
  insane: { dodge: 0.97, see: 0.5, mobs: 140, smash: 150, gap: 168, push: 0.7 },
};

const STILL = { velocity: { x: 0, y: 0 }, blocked: { down: true }, touching: { down: true } };
export const asFoe = (o) => ({ guarding: false, facing: 1, stocks: 1, percent: 0, stun: 0, dead: false, move: null, moveAt: 0, prey: true, ...o });

/** the nearest thing worth hitting that is closer than the rival fighter, dressed up as a fighter so the fighting brains can aim at it. null = go for the fighter */
export function prey(me, foe, sf, skill, tired = null) {
  const fd = foe && !foe.dead && Math.abs(foe.y - me.y) < 60 ? Math.abs(foe.x - me.x) : 1e9, feet = me.body.bottom; let best = null, bd = Math.min(fd - 6, skill.mobs);
  for (const e of sf.crew.list) {
    if (e.slot === me.slot || e.dying || e.dead) continue; const d = Math.abs(e.x - me.x), low = e.d.fly ? Math.abs(e.y - (me.y - 6)) : Math.abs(e.y - feet); if (d >= bd || low > 44) continue; bd = d;
    const hit = e.state === 'atk' && e.atk ? { t: [e.atk.strike, 0.15, 0.3], hitbox: { x1: 30 } } : e.s && (e.s.mode === 'wind' || e.s.mode === 'crouch') ? { t: [0.7, 0.15, 0.3], hitbox: { x1: 50 } } : null;
    best = asFoe({ x: e.x, y: e.d.fly ? me.y : e.y - 37, facing: e.facing, stun: e.stunT > 0 ? e.stunT : 0, move: hit, moveAt: hit ? (e.state === 'atk' ? e.t : e.s.t || 0) : 0, body: { velocity: e.body.velocity, blocked: { down: true }, touching: {}, bottom: e.d.fly ? feet : e.y }, src: e });
  }
  if (best || !skill.smash || fd < 130) return best; bd = skill.smash;
  for (const o of sf.works.list) {
    if (!(o.hp > 0 && o.r.owner !== me.slot) && !(o.p.kind === 'bell' && o.cd <= 0 && skill.smash > 60)) continue; if (o.broken || (tired && tired.has(o))) continue; const x = clamp(me.x, o.r.x, o.r.x + o.r.w), d = Math.abs(x - me.x); if (d >= (o.p.kind === 'bell' ? Math.min(bd, 60) : bd) || o.r.y > feet - 2 || o.r.y + o.r.h < me.body.top + 4) continue;
    bd = d; best = asFoe({ x: Math.abs(o.cx - me.x) < 8 ? me.x + 8 * (me.facing || 1) : x, y: me.y, body: { ...STILL, bottom: feet }, thing: o });
  }
  return best;
}

/** what is about to hurt me: { do: 'guard' | 'jump' | 'away', x (where it comes from) } or null. Every danger is judged once (`seen` remembers it), so a bot sometimes simply does not notice */
export function danger(me, sf, skill, seen, now) {
  const b = me.body, mid = (b.top + b.bottom) / 2, s = sf.s, notice = (k, life = 1.2) => { const q = seen.get(k); if (q && q.t > now) return q.yes; const yes = Math.random() < skill.dodge; seen.set(k, { yes, t: now + life }); return yes; };
  for (const q of sf.works.shots) {
    if (q.o.r.owner === me.slot) continue; const dx = me.x - q.x, dy = mid - q.y, t = Math.abs(q.vx) > 60 ? dx / q.vx : dy / (q.vy || 1); if (t < 0 || t > skill.see) continue;
    const y = q.y + q.vy * t + q.g * t * t / 2, x = q.x + q.vx * t; if (y < b.top - 8 || y > b.bottom + 8 || Math.abs(x - me.x) > 22) continue; if (notice(q)) return { do: q.boom ? 'jump' : 'guard', x: q.x };
  }
  for (const o of sf.works.list) {
    if (o.broken) continue; const k = o.p.kind, mine = o.r.owner === me.slot;
    if (k === 'laser' && !mine && o.dir[0] && (o.cd < skill.see || o.beamT > 0)) { const [x, y] = sf.works.spot(o, 12, -10), d = (me.x - x) * o.dir[0]; if (d > 0 && d < 430 && y > b.top - 2 && y < b.bottom + 2 && notice(o, 2)) return { do: 'jump', x }; }
    if (k === 'spikes' && b.velocity.x) { const d = (o.cx - me.x) * Math.sign(b.velocity.x); if (d > 8 && d < 34 && Math.abs(o.r.y + o.r.h - b.bottom) < 6 && notice(o, 2)) return { do: 'jump', x: me.x, on: true }; }
    if (k === 'tesla' && !mine && !o.p.pairOf && o.t % 2.8 > 1.1) { const q = sf.works.partner(o); if (q) { const x = clamp(me.x, Math.min(o.cx, q.cx), Math.max(o.cx, q.cx)); if (Math.abs(x - me.x) < 26 && Math.abs((o.r.y + q.r.y) / 2 + 7 - mid) < 40 && notice(o, 2)) return { do: 'jump', x }; } }
    if (((k === 'lava' && o.t % 6 > 3.3 && o.cy < mid) || (k === 'axe') || (k === 'piano' && !mine && o.state === 'fall')) && Math.abs((k === 'axe' ? o.tipX || o.cx : k === 'piano' ? o.dx : o.cx) - me.x) < 26 && Math.abs((k === 'axe' ? o.tipY || o.cy : k === 'lava' ? mid : o.dy) - mid) < 50 && notice(o, 1.5)) return { do: 'away', x: k === 'axe' ? o.tipX || o.cx : k === 'piano' ? o.dx : o.cx };
    if (k === 'vortex' && !mine && o.t % (o.p.on + o.p.off) < o.p.on && Math.hypot(o.cx - me.x, o.cy - mid) < o.p.range + 10 && notice(o, 3)) return { do: 'away', x: o.cx };
  }
  for (const q of s.bombs) { const own = q.owner; if ((q.kind !== 'throw' && q.kind !== 'mine') || own === me || (own && own.team === me.team)) continue; if (Math.abs(q.x - me.x) < 44 && Math.abs(q.y - mid) < 46 && q.fuse < 1.1 && notice(q)) return { do: 'away', x: q.x }; }
  for (const e of sf.crew.list) {
    if (e.slot === me.slot || e.dying) continue; const dx = me.x - e.x;
    if (e.d.fly) { if (Math.sign(e.vx) === Math.sign(dx) && Math.abs(e.vx) > 60 && Math.abs(dx / e.vx) < skill.see && Math.abs(e.y - mid) < 34 && notice(e, 0.9)) return { do: 'guard', x: e.x }; } else if (e.type === 'golem' && e.s && e.s.mode === 'wind' && Math.abs(dx) < 95 && Math.abs(e.y - b.bottom) < 16 && e.s.t > 0.7 - skill.see && notice(e, 1)) return { do: 'jump', x: e.x };      // (his shockwave runs along the floor)
  }
  return null;
}
