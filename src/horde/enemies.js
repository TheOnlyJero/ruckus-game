// The Horde's enemies: DATA. A new enemy = a new entry here + its sheet in assets/enemies/<sheet>.png and <sheet>.json (frame size, rows and delays are read from the JSON).
// Sprites face RIGHT; the game flips them. `origin` is the point on the frame that stands on the floor (the feet), `w`/`h` is the box that can be hit (px), `scale` should stay a whole number so the pixels stay square.
//   hp: health         speed: walk speed px/s        dmg: percent added to the player per hit      knock: how hard it throws the player
//   armor: hits weaker than this do not flinch it    weight: how hard it is to throw             pts: score          cd: seconds between attacks
//   atks: attacks it picks from. { anim, strike: the frame the hit lands on, reach: how far in front it hits, dmg: x the base damage, lunge: forward push at the strike }
export const ENEMY_SHEETS = ['hornet', 'goblin', 'zombie'];

export const ENEMY_TYPES = {
  goblin: { sheet: 'goblin', scale: 1, origin: [0.5, 1], w: 16, h: 28, hp: 26, speed: 58, dmg: 6, knock: 0.85, armor: 0, weight: 0.85, pts: 15, cd: 1.1, idle: 'idle', walk: 'walk', hurt: 'hurt',
    atks: [{ anim: 'attack', strike: 2, reach: 24, dmg: 1, lunge: 40 }, { anim: 'punch', strike: 2, reach: 19, dmg: 0.7, lunge: 20 }] },
  zombie: { sheet: 'zombie', scale: 1, origin: [0.5, 0.97], w: 22, h: 46, hp: 70, speed: 30, dmg: 9, knock: 1.15, armor: 9, weight: 1.6, pts: 30, cd: 1.5, idle: 'idle', walk: 'walk', hurt: 'hurt',
    atks: [{ anim: 'attack', strike: 2, reach: 34, dmg: 1, lunge: 30 }] },
  hornet: { sheet: 'hornet', scale: 1, origin: [0.5, 0.857], w: 26, h: 28, hp: 16, speed: 85, dmg: 5, knock: 0.7, armor: 0, weight: 0.7, pts: 10, cd: 1.7, fly: true, idle: 'hover', walk: 'hover', hurt: 'hurt',
    atks: [{ anim: 'sting', strike: 3, reach: 0, dmg: 1, dart: true }] },
};

// the mini-bosses: the same bodies, bigger and tougher (a new texture later just changes `type`). Every 5th wave, in this order.
export const BOSSES = [
  { name: 'GOBLIN KING', type: 'goblin', scale: 2, tint: 0xffd060, hp: 380, dmg: 1.7, speed: 0.9, armor: 14, weight: 3.2, pts: 400, summon: { type: 'goblin', n: 2, every: 9 }, reach: 1.7 },
  { name: 'ZOMBIE BRUTE', type: 'zombie', scale: 2, tint: 0xff9a8a, hp: 620, dmg: 1.5, speed: 0.9, armor: 18, weight: 4, pts: 600, slam: true, reach: 1.3 },
  { name: 'QUEEN HORNET', type: 'hornet', scale: 2, tint: 0xffa0d8, hp: 300, dmg: 1.6, speed: 0.9, armor: 12, weight: 2.6, pts: 500, summon: { type: 'hornet', n: 2, every: 7 }, reach: 1 },
];

/** what spawns in wave n: a list of enemy types (a boss wave starts with the boss). The same three enemies, more and more of them. */
export function waveList(n) {
  const boss = n % 5 === 0, list = [];
  const count = Math.min(24, 3 + Math.floor(n * 1.6)) - (boss ? Math.floor(n / 4) : 0);
  const wGob = 1, wHor = n >= 2 ? Math.min(0.9, 0.35 + 0.06 * n) : 0, wZom = n >= 3 ? Math.min(0.65, 0.15 + 0.05 * n) : 0;
  for (let i = 0; i < Math.max(2, count); i++) {
    let r = Math.random() * (wGob + wHor + wZom);
    list.push(r < wGob ? 'goblin' : r < wGob + wHor ? 'hornet' : 'zombie');
  }
  if (boss) list.unshift({ boss: BOSSES[(n / 5 - 1) % BOSSES.length], tier: Math.floor((n / 5 - 1) / BOSSES.length) });
  return list;
}
