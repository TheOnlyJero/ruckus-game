// The Horde's enemies: DATA. A new enemy = a new entry here + its sheet in assets/enemies/<sheet>.png and <sheet>.json (frame size, rows and delays are read from the JSON).
// Sprites face RIGHT; the game flips them. `origin` is the point on the frame that stands on the floor (the feet), `w`/`h` is the box that can be hit (px), `scale` should stay a whole number so the pixels stay square.
//   hp: health         speed: walk speed px/s        dmg: percent added to the player per hit      knock: how hard it throws the player
//   armor: hits weaker than this do not flinch it    weight: how hard it is to throw             pts: score          cd: seconds between attacks
//   ai: a hand-made behaviour from ai.js (the new enemies; the first three use the generic chase/attack below)    fly: floats, no gravity    hpScale: how much the wave number toughens it (default 1, 0 = never)
//   atks: attacks it picks from. { anim, strike: the frame the hit lands on, reach: how far in front it hits, dmg: x the base damage, lunge: forward push at the strike }
export const ENEMY_SHEETS = ['hornet', 'goblin', 'zombie', 'plane', 'eye', 'eye_boss', 'spider_s', 'spider_l', 'slime', 'bomber', 'golem', 'ghost'];
/** the eyes' laser art (assets/fx/eye/<name>.png, loaded as 'eyefx_<name>'): orbs = the charge before firing (4 frames, _s small eye / _l big eye), laser_s = the small eye's shot,
 *  beam_muzzle / beam_mid (tiles) / beam_tip = the big eye's sweeping beam, burst_0..2 = the hit / parry flash. All of them point right. */
export const EYE_FX = ['orb_s_0', 'orb_s_1', 'orb_s_2', 'orb_s_3', 'orb_l_0', 'orb_l_1', 'orb_l_2', 'orb_l_3', 'laser_s', 'beam_muzzle', 'beam_mid', 'beam_tip', 'burst_0', 'burst_1', 'burst_2'];

/** HARDER WITH EVERY EXTRA PLAYER (co-op on one screen or online). Per player beyond the first: how many more enemies a wave has, how much more health they have (bosses get a bit more), how much harder they hit, and how many more can be out at once. */
export const PER_PLAYER = { count: 0.4, hp: 0.25, bossHp: 0.45, dmg: 0.06, cap: 2, spawn: 0.18 };

export const ENEMY_TYPES = {
  goblin: { sheet: 'goblin', scale: 1, origin: [0.5, 1], w: 16, h: 28, hp: 26, speed: 58, dmg: 6, knock: 0.85, armor: 0, weight: 0.85, pts: 15, cd: 1.1, idle: 'idle', walk: 'walk', hurt: 'hurt',
    atks: [{ anim: 'attack', strike: 2, reach: 24, dmg: 1, lunge: 40 }, { anim: 'punch', strike: 2, reach: 19, dmg: 0.7, lunge: 20 }] },
  zombie: { sheet: 'zombie', scale: 1, origin: [0.5, 0.97], w: 22, h: 46, hp: 70, speed: 30, dmg: 9, knock: 1.15, armor: 9, weight: 1.6, pts: 30, cd: 1.5, idle: 'idle', walk: 'walk', hurt: 'hurt',
    atks: [{ anim: 'attack', strike: 2, reach: 34, dmg: 1, lunge: 30 }] },
  hornet: { sheet: 'hornet', scale: 1, origin: [0.5, 0.857], w: 26, h: 28, hp: 16, speed: 85, dmg: 5, knock: 0.7, armor: 0, weight: 0.7, pts: 10, cd: 1.7, fly: true, idle: 'hover', walk: 'hover', hurt: 'hurt',
    atks: [{ anim: 'sting', strike: 3, reach: 0, dmg: 1, dart: true }] },
  // ---- the second set (ai.js has what each of them does)
  plane: { sheet: 'plane', ai: 'plane', scale: 1, origin: [0.475, 0.71], w: 20, h: 14, hp: 1, hpScale: 0, speed: 330, dmg: 7, knock: 0.9, armor: 0, weight: 0.4, pts: 8, cd: 1, fly: true, noSep: true, idle: 'idle', walk: 'move', hurt: 'hurt', atks: [{ anim: 'attack', strike: 0, reach: 0, dmg: 1 }] },
  eye: { sheet: 'eye', ai: 'eye', scale: 1, origin: [0.48, 0.72], w: 24, h: 26, hp: 34, speed: 58, dmg: 6, knock: 0.8, armor: 4, weight: 0.8, pts: 25, cd: 1, fly: true, idle: 'idle', walk: 'move', hurt: 'hurt', atks: [{ anim: 'attack', strike: 3, reach: 0, dmg: 1 }] },
  eye_boss: { sheet: 'eye_boss', ai: 'eyeboss', scale: 1, origin: [0.46, 0.8], w: 56, h: 64, hp: 1, speed: 70, dmg: 8, knock: 1.6, armor: 16, weight: 4.5, pts: 700, cd: 1, fly: true, idle: 'idle', walk: 'move', hurt: 'hurt', atks: [{ anim: 'attack', strike: 3, reach: 0, dmg: 1 }] },
  spider_s: { sheet: 'spider_s', ai: 'spiderS', scale: 1, origin: [0.5, 0.7], w: 28, h: 20, hp: 7, hpScale: 0.4, speed: 118, dmg: 5, knock: 0.55, armor: 0, weight: 0.5, pts: 8, cd: 1, idle: 'idle', walk: 'move', hurt: 'hurt', atks: [{ anim: 'attack', strike: 3, reach: 0, dmg: 1 }] },
  spider_l: { sheet: 'spider_l', ai: 'spiderL', scale: 1, origin: [0.49, 0.76], w: 56, h: 38, hp: 62, speed: 46, dmg: 8, knock: 1.0, armor: 5, weight: 1.3, pts: 35, cd: 1, idle: 'idle', walk: 'move', hurt: 'hurt', atks: [{ anim: 'attack', strike: 3, reach: 0, dmg: 1 }] },
  slime: { sheet: 'slime', ai: 'slime', scale: 2, origin: [0.5, 0.72], w: 26, h: 24, hp: 48, speed: 62, dmg: 6, knock: 0.9, armor: 3, weight: 1.1, pts: 20, cd: 1, split: 'slime_s', idle: 'idle', walk: 'move', hurt: 'hurt', atks: [{ anim: 'attack', strike: 3, reach: 0, dmg: 1 }] },
  slime_s: { sheet: 'slime', ai: 'slime', scale: 1, origin: [0.5, 0.72], w: 26, h: 24, hp: 10, hpScale: 0.5, speed: 78, dmg: 3, knock: 0.6, armor: 0, weight: 0.6, pts: 6, cd: 1, tiny: true, idle: 'idle', walk: 'move', hurt: 'hurt', atks: [{ anim: 'attack', strike: 3, reach: 0, dmg: 1 }] },
  bomber: { sheet: 'bomber', ai: 'bomber', scale: 1, origin: [0.49, 0.81], w: 20, h: 46, hp: 22, speed: 100, dmg: 1, knock: 1.0, armor: 0, weight: 0.8, pts: 25, cd: 1, holds: 'bomb', idle: 'idle', walk: 'move', hurt: 'hurt', atks: [{ anim: 'attack', strike: 4, reach: 0, dmg: 1 }] },
  golem: { sheet: 'golem', ai: 'golem', scale: 1, origin: [0.5, 0.763], w: 60, h: 82, hp: 190, speed: 24, dmg: 11, knock: 1.5, armor: 10.5, weight: 3, pts: 70, cd: 1, idle: 'idle', walk: 'move', hurt: 'hurt', atks: [{ anim: 'attack', strike: 4, reach: 58, dmg: 1, slam: true }] },
  ghost: { sheet: 'ghost', ai: 'ghost', scale: 1, origin: [0.5, 0.73], w: 28, h: 34, hp: 38, speed: 62, dmg: 7, knock: 0.9, armor: 6, weight: 0.6, pts: 35, cd: 1, fly: true, noSep: true, idle: 'idle', walk: 'move', hurt: 'hurt', atks: [{ anim: 'attack', strike: 3, reach: 40, dmg: 1 }] },
};

// the mini-bosses: the same bodies, bigger and tougher (BIG EYE has a sheet of its own and its own tricks). Every 5th wave, in this order (each one after its own kind has been met: 5 goblin king, 10 zombie brute, 15 queen hornet, 20 big eye, 25 brood mother, then the same again, tougher).
export const BOSSES = [
  { name: 'GOBLIN KING', type: 'goblin', scale: 2, tint: 0xffd060, hp: 380, dmg: 1.7, speed: 0.9, armor: 14, weight: 3.2, pts: 400, summon: { type: 'goblin', n: 2, every: 9 }, reach: 1.7 },
  { name: 'ZOMBIE BRUTE', type: 'zombie', scale: 2, tint: 0xff9a8a, hp: 620, dmg: 1.5, speed: 0.9, armor: 18, weight: 4, pts: 600, slam: true, reach: 1.3 },
  { name: 'QUEEN HORNET', type: 'hornet', scale: 2, tint: 0xffa0d8, hp: 300, dmg: 1.6, speed: 0.9, armor: 12, weight: 2.6, pts: 500, summon: { type: 'hornet', n: 2, every: 7 }, reach: 1 },
  { name: 'BIG EYE', type: 'eye_boss', scale: 1, tint: 0, hp: 520, dmg: 1.4, speed: 1, armor: 16, weight: 4.5, pts: 700, reach: 1 },
  { name: 'BROOD MOTHER', type: 'spider_l', scale: 2, tint: 0xc090ff, hp: 560, dmg: 1.5, speed: 0.9, armor: 16, weight: 4, pts: 650, summon: { type: 'spider_s', n: 3, every: 8 }, reach: 1.3 },
];

/**
 * what spawns in wave n: a list of enemy types (a boss wave starts with the boss). New types come in one by one (UNLOCK), the simple ones first, and from wave 9 on a themed pair
 * (a Golem with a Bomber, an Eyeball with a Ghost...) is thrown in, so the player has to deal with opposites. Small spiders come as a pack of 3 to 5.
 */
const UNLOCK = {      // type: [first wave, weight at that wave, weight growth per wave, max weight, cost (how much of the wave's size it uses)]
  goblin: [1, 1, -0.02, 0.55, 1], plane: [3, 0.25, 0.03, 0.4, 1.2], zombie: [6, 0.25, 0.04, 0.55, 2], hornet: [7, 0.25, 0.04, 0.6, 1], slime: [8, 0.25, 0.04, 0.6, 1], spider_s: [9, 0.3, 0.04, 0.7, 0.6],
  bomber: [11, 0.25, 0.04, 0.5, 1], spider_l: [12, 0.25, 0.04, 0.5, 2], eye: [13, 0.25, 0.04, 0.55, 1.5], ghost: [14, 0.25, 0.04, 0.5, 1.5], golem: [16, 0.2, 0.03, 0.45, 4],
};
const PAIRS = [['golem', 'bomber'], ['eye', 'ghost'], ['slime', 'bomber'], ['spider_l', 'eye'], ['golem', 'ghost']];
const PACKS = { spider_s: [3, 5], plane: [2, 3] };      // these always come together
export function waveList(n, mul = 1) {      // mul: the size of the wave (more than 1 with more players, see PER_PLAYER)
  const boss = n % 5 === 0, list = [];
  let budget = Math.round(Math.min(22, 3 + Math.floor((n - 1) * 0.9)) * mul); if (boss) budget = Math.ceil(budget * 0.55);
  const open = Object.entries(UNLOCK).filter(([, u]) => n >= u[0]).map(([t, u]) => [t, Math.max(0.12, Math.min(u[3], u[1] + u[2] * (n - u[0]))), u[4]]);
  if (n >= 17 && Math.random() < 0.75) {
    const ok = PAIRS.filter((p) => p.every((t) => UNLOCK[t][0] <= n)), p = ok[Math.floor(Math.random() * ok.length)];
    if (p) for (const t of p) { list.push(t); budget -= UNLOCK[t][4]; }
  }
  const fresh = !boss && Object.entries(UNLOCK).find(([t, u]) => u[0] === n && t !== 'goblin');      // the wave a type unlocks shows it off: a few of it, the rest goblins
  if (fresh) {
    const [t, u] = fresh, pk = PACKS[t], k = pk ? pk[0] + Math.floor(Math.random() * (pk[1] - pk[0] + 1)) : (u[4] >= 2 ? 1 : 2);
    for (let i = 0; i < k; i++) list.push(t);
    budget -= pk ? u[4] * (t === 'plane' ? 1 : k) : k * u[4];
    while (budget > 0.5 && list.length < 8 * mul) { list.push('goblin'); budget -= 1; }
    budget = 0;
  }
  const CAP = { plane: n >= 20 ? 2 : 1, spider_s: n >= 20 ? 2 : 1, golem: 2 }, packs = {};      // (one pack of each per wave, a few golems at most)
  while (budget > 0.5 && list.length < 40) {
    const total = open.reduce((a, o) => a + o[1], 0); if (!open.length || total <= 0) break;
    let r = Math.random() * total, pick = open[0];
    for (const o of open) { if (r < o[1]) { pick = o; break; } r -= o[1]; }
    const t = pick[0], have = list.filter((q) => q === t).length;
    if (PACKS[t]) {
      if ((packs[t] || 0) >= CAP[t] || (t === 'plane' && fresh && fresh[0] === 'plane')) { open.splice(open.indexOf(pick), 1); continue; }
      packs[t] = (packs[t] || 0) + 1;
      const pk = PACKS[t], k = pk[0] + Math.floor(Math.random() * (pk[1] - pk[0] + 1)); for (let i = 0; i < k; i++) list.push(t); budget -= t === 'plane' ? pick[2] : k * pick[2];
    } else if (CAP[t] && have >= CAP[t]) { open.splice(open.indexOf(pick), 1); continue; }
    else { list.push(t); budget -= pick[2]; }
  }
  while (list.length < 2) list.push('goblin');
  for (let i = list.length - 1; i > 0; i--) { const pk = (t) => t === 'spider_s' || t === 'plane'; if (pk(list[i]) || pk(list[i - 1])) continue; const j = Math.floor(Math.random() * (i + 1)); if (!pk(list[j])) [list[i], list[j]] = [list[j], list[i]]; }      // (shuffled, but a pack stays together)
  if (boss) list.unshift({ boss: BOSSES[(n / 5 - 1) % BOSSES.length], tier: Math.floor((n / 5 - 1) / BOSSES.length) });
  return list;
}
