/** What the made-up fighters can do beyond their moves. Host only; called every step for every body, and on hits. */
import { UNITS } from '../config.js';
import { makeJunk } from './junk.js';

export function power(w, f, dt) {
  const s = w.s, id = f.character.id; if (f.dead || f.puppet) return;
  if (id === 'crayon') { if (f.doodle && f.itemReady && !f.move && !s.netSession) { f.doodle = false; f.item = makeJunk(); s.match.refreshItem(f); s.popText(f.x, f.y - 38, f.item.name.split(' ').slice(0, 2).join(' '), [255, 255, 255]); s.spark(Math.round(f.x), Math.round(f.y), [f.colors.near, f.colors.far, [255, 255, 255]], 14); } if (f.move && f.move.special) f.doodle = true; }
  if (id === 'glitch') {      // a trail of where he was; the lag itself is in struck()
    const q = f.lag || (f.lag = []); q.push([f.x, f.y]); if (q.length > 42) q.shift(); f.lagCd = Math.max(0, (f.lagCd || 0) - dt); if (f.lagT > 0 && (f.lagT -= dt) <= 0 && !f.dead) { const [x, y] = f.lagTo; s.spark(Math.round(f.x), Math.round(f.y), [[255, 40, 90], [40, 230, 255], [255, 255, 255]], 16); f.body.reset(x, y); f.setPosition(x, y); f.stun = 0; f.invuln = Math.max(f.invuln, 0.35); s.popText(x, y - 38, 'LAG', [40, 230, 255]); s.sfx.play('critPop', { x, rate: 0.6 }); }
  }
  if (id === 'magnet' && f.guarding) { for (const v of s.targets) { if (v === f || v.dead || v.team === f.team || (v.d && v.boss)) continue; const dx = f.x - v.x, d = Math.abs(dx); if (d > 150 || d < 22 || Math.abs(v.y - f.y) > 70) continue; v.setVelocityX(v.body.velocity.x + Math.sign(dx) * 620 * dt * (1.2 - d / 150)); } for (const b of s.bombs) if (b.owner !== f && b.vx !== undefined && Math.hypot(b.x - f.x, b.y - f.y) < 150) { b.vx += Math.sign(f.x - b.x) * 800 * dt; b.vy += Math.sign(f.y - b.y) * 500 * dt; } if (Math.random() < dt * 14) s.vfx('ring', Math.round(f.x), Math.round(f.y - 10), 1, 30 + Math.random() * 40, 3); }
  if (id === 'frogking' && f.body.velocity.y > 190) for (const v of s.targets) { if (v === f || v.dead || v.team === f.team || Math.abs(v.x - f.x) > 18 || f.body.bottom < v.body.top - 4 || f.body.bottom > v.body.top + 16 || s.time.now < (f.stompT || 0)) continue; f.stompT = s.time.now + 400; const r = v.receive({ src: f, id: ++s.bombId + 9800, dmg: 7, dir: f.facing, knock: { angle: -0.9, mul: 0.7 }, reaction: 'fold' }); if (r === 'none') continue; if (r === 'hit') { f.stats.hits++; f.stats.dealt += 7; } f.setVelocityY(-330 * UNITS); f.jumpAge = 0; s.popText(v.x, v.y - 38, 'SQUISH!', [122, 224, 90]); s.fx('big', Math.round(v.x), Math.round(v.body.top), f.facing); s.hitStop(0.06); s.sfx.play('hitMed', { x: v.x, rate: 0.8 }); }
}
/** v was hit by o */
export function powerHit(w, v, o, hit) {
  const s = w.s; if (v.character && v.character.id === 'glitch' && !(v.lagCd > 0) && v.lag && v.lag.length > 30 && hit.dmg > 3) { v.lagCd = 6; v.lagT = 0.28; v.lagTo = v.lag[0]; }
  if (o && o.character && o.character.id === 'fridge' && v.setVelocityX && hit.melee) { v.iceT = Math.max(v.iceT || 0, 1.6); s.spark(Math.round(v.x), Math.round(v.y), [[190, 236, 255], [255, 255, 255]], 6); }
}
