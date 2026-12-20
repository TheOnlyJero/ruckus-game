/** how long an animation lasts (s), and when frame n starts (s) (read from the sheet's JSON: each sheet's frame delays) */
export function animTimes(scene, sheet, name, strikeFrame = 0) {
  const j = scene.cache.json.get('en_' + sheet + '_json'), a = j && j.animations[name]; if (!a) return { total: 0.6, strike: 0.22 };
  let t = 0, s = 0; a.delaysMs.forEach((d, i) => { if (i < strikeFrame) s += d; t += d; });
  return { total: t / 1000, strike: s / 1000 };
}
