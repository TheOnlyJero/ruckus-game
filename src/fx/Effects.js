/**
 * Fight effects (the "epic" layer): slash arcs, ground shockwaves, rings, light pillars, speed lines, falling feathers.
 * Everything is one call, `vfx(scene, kind, x, y, dir, a, b)`, so GameScene.vfx can be sent to the online guest like spark() / fx().
 * Colours: 0 = white, 1 = gold (the ANGEL), 2 = cyan.
 */
const COLS = [[0xffffff, 0xcfe6ff], [0xfff1a8, 0xffc83c], [0xc8fbff, 0x4ad8ff]];
const rnd = (a, b) => a + Math.random() * (b - a);

/** a crescent: the outer edge is a circle of radius r, the inner edge is the same circle pushed over by `thick`, so it is thick in the middle and sharp at the ends */
function crescent(g, x, y, r, a0, a1, thick, color, alpha) {
  const n = 14, pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); pts.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r }); }
  const mid = (a0 + a1) / 2;
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * (i / n), k = Math.sin((i / n) * Math.PI); pts.push({ x: x + Math.cos(a) * (r - thick * k) + Math.cos(mid) * 0, y: y + Math.sin(a) * (r - thick * k) }); }
  g.fillStyle(color, alpha); g.fillPoints(pts, true);
}

export function vfx(scene, kind, x, y, dir = 1, a = 0, b = 0) {
  const C = COLS[b] || COLS[0], D = 74;
  if (kind === 'arc') {      // a swing: a bright crescent that sweeps and fades. a = radius, direction = the way he faces
    const r = a || 30, g = scene.add.graphics().setDepth(D), s0 = dir > 0 ? -1.15 : Math.PI + 1.15, s1 = dir > 0 ? 0.95 : Math.PI - 0.95;
    g.setPosition(x, y);
    const st = { t: 0 };
    scene.tweens.add({ targets: st, t: 1, duration: 210, onUpdate: () => {
      g.clear(); const e = st.t, lead = s0 + (s1 - s0) * Math.min(1, e * 2.6), tail = s0 + (s1 - s0) * Math.max(0, Math.min(1, (e - 0.12) * 1.5)), al = 1 - e * e;      // the front races round the swing, the tail follows, then it fades
      if (Math.abs(lead - tail) < 0.05) return;
      crescent(g, 0, 0, r, Math.min(lead, tail), Math.max(lead, tail), r * 0.5, C[1], al);
      crescent(g, 0, 0, r - 1, Math.min(lead, tail), Math.max(lead, tail), r * 0.26, C[0], al);
    }, onComplete: () => g.destroy() });
  } else if (kind === 'wave') {      // a ground shockwave: flat rings run along the floor and dust jumps up. a = strength (1 = a landing, 2 = a smash)
    const k = a || 1, g = scene.add.graphics().setDepth(D - 4), st = { t: 0 };
    scene.tweens.add({ targets: st, t: 1, duration: 260, onUpdate: () => {
      g.clear(); const e = st.t, w = (14 + 40 * k) * Math.sqrt(e), h = 3 + 2 * k * (1 - e);
      g.lineStyle(2, C[0], 1 - e); g.strokeEllipse(x, y - 1, w * 2, h * 2); g.lineStyle(1, C[1], (1 - e) * 0.8); g.strokeEllipse(x, y - 1, w * 1.4, h * 1.3);
    }, onComplete: () => g.destroy() });
    for (let i = 0; i < 5 + 3 * k; i++) {      // grey rock-dust shards flying out low and fast
      const sd = i % 2 ? 1 : -1, w = rnd(2, 4) * (k > 1 ? 1.2 : 1), r = scene.add.triangle(x + sd * rnd(2, 8), y - 1, 0, w * 2, w, w * 2, w / 2, 0, i % 3 ? 0xcfcfd6 : 0x8c8c96).setOrigin(0.5, 1).setDepth(D - 5).setAngle(sd * rnd(30, 70));
      scene.tweens.add({ targets: r, x: x + sd * rnd(14, 26 + 14 * k), y: y - rnd(2, 6 + 5 * k), scaleY: 0.3, alpha: 0, duration: rnd(200, 330), ease: 'Quad.easeOut', onComplete: () => r.destroy() });
    }
  } else if (kind === 'ring') {      // a light ring that grows out (the ANGEL's burst, the KO of a heavy)
    const g = scene.add.graphics().setDepth(D), st = { t: 0 }, R = a || 40;
    scene.tweens.add({ targets: st, t: 1, duration: 320, ease: 'Quad.easeOut', onUpdate: () => {
      g.clear(); const e = st.t; g.lineStyle(Math.max(1, 5 * (1 - e)), C[1], 1 - e * 0.6); g.strokeCircle(x, y, R * e + 4); g.lineStyle(Math.max(1, 2 * (1 - e)), C[0], 1 - e); g.strokeCircle(x, y, R * e * 0.8);
    }, onComplete: () => g.destroy() });
  } else if (kind === 'pillar') {      // a column of light shooting up from the ground
    const g = scene.add.graphics().setDepth(D - 6), st = { t: 0 }, H = a || 90;
    scene.tweens.add({ targets: st, t: 1, duration: 340, onUpdate: () => {
      g.clear(); const e = st.t, w = 12 * (1 - e) + 2; g.fillStyle(C[1], 0.55 * (1 - e)); g.fillRect(x - w, y - H * Math.min(1, e * 3), w * 2, H * Math.min(1, e * 3)); g.fillStyle(C[0], 0.9 * (1 - e)); g.fillRect(x - w / 2, y - H * Math.min(1, e * 3), w, H * Math.min(1, e * 3));
    }, onComplete: () => g.destroy() });
  } else if (kind === 'streak') {      // speed lines trailing behind a fast move
    for (let i = 0; i < 6; i++) {
      const len = rnd(20, 44), yy = y + rnd(-22, 4), r = scene.add.rectangle(x - dir * rnd(4, 14), yy, len, i % 3 ? 1 : 2, i % 2 ? C[0] : C[1]).setOrigin(dir > 0 ? 1 : 0, 0.5).setDepth(D - 3).setAlpha(0.9);
      scene.tweens.add({ targets: r, x: r.x - dir * rnd(14, 30), scaleX: 0.2, alpha: 0, duration: rnd(140, 240), onComplete: () => r.destroy() });
    }
  } else if (kind === 'feather') {      // white feathers drifting down
    for (let i = 0; i < (a || 6); i++) {
      const r = scene.add.rectangle(x + rnd(-16, 16), y + rnd(-18, 6), 3, 1, i % 4 ? 0xffffff : 0xffe9a0).setDepth(D - 2).setAngle(rnd(-40, 40)), t0 = rnd(0, 6);
      scene.tweens.add({ targets: r, y: r.y + rnd(26, 50), x: r.x + rnd(-18, 18), angle: r.angle + rnd(-120, 120), alpha: 0, duration: rnd(600, 1000), ease: 'Sine.easeInOut', onComplete: () => r.destroy() });
    }
  }
}
