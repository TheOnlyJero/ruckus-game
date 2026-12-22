/**
 * SKYFORGE part registry: every part is DATA here. The game asks the registry; it never names a part (except `portal`, which comes as two halves).
 *   cells   size in build-grid cells (CELL px each)        count  how many you get when you win it
 *   art     PNG under assets/skyforge/ (replace the file, keep the size); summons use `sheet`: the enemy sheet the Horde already has
 *   turn    'turn' = 4 quarter turns (drawn pointing up; a turned plank is a wall), 'aim' = 4 quarter turns (drawn pointing right), 'flip' = faces right or left, null = no rotation
 *   solid   'oneway' = stand on it, jump up through it; 'full' = blocks from every side; null = no body
 *   short   a name that fits on a draft card (15 letters)
 *   floor   it must stand on something of yours   free  it can hang in the air (everything else must touch your own island or parts)
 *   hp  it can be broken (until the next round)
 *           (creatures, kind 'summon', are used up: they fight in one round and are gone)
 *   kind    what it does: a function in behaviors.js (structures) 'summon' (Crew.js) or 'card' (cards.js: played, never built). The other numbers belong to that kind
 *   bot     where a bot likes to put it: path / own / foe / mid
 */
export const CELL = 12;

export const RARITY = {
  common: { name: 'COMMON', col: [217, 221, 230], weight: 40, value: 2 },
  uncommon: { name: 'UNCOMMON', col: [107, 227, 107], weight: 28, value: 4 },
  rare: { name: 'RARE', col: [90, 160, 255], weight: 18, value: 6 },
  epic: { name: 'EPIC', col: [176, 112, 255], weight: 10, value: 9 },
  legendary: { name: 'LEGENDARY', col: [255, 200, 60], weight: 4, value: 12 },
};
export const isEpic = (p) => p.rarity === 'epic' || p.rarity === 'legendary';

const part = (id, name, rarity, w, h, text, o) => ({ id, name, rarity, cells: [w, h], text, count: 1, turn: null, solid: null, floor: false, free: false, hp: 0, kind: null, bot: 'path', draft: true, art: null, sheet: null, ...o });

export const PARTS = [
  // common
  part('wood', 'WOOD PLANK', 'common', 4, 1, 'JUMP UP THROUGH IT. TURN IT FOR A WALL.', { art: 'platforms/wood', solid: 'oneway', turn: 'turn', count: 4 }),
  part('beam', 'LONG PLANK', 'common', 8, 1, 'TWICE AS LONG. TURN IT FOR A TALL WALL.', { art: 'platforms/beam', solid: 'oneway', turn: 'turn', count: 3 }),
  part('stone', 'STONE SLAB', 'common', 4, 1, 'SOLID FROM EVERY SIDE. TURN IT FOR A WALL.', { art: 'platforms/stone', solid: 'full', turn: 'turn', count: 3 }),
  part('spring', 'SPRING PAD', 'common', 2, 1, 'THROWS ANYONE THE WAY IT POINTS.', { art: 'traps/spring', turn: 'turn', kind: 'spring', power: 540, count: 2 }),
  part('spikes', 'SPIKE STRIP', 'common', 2, 1, 'HURTS EVERYONE WHO TOUCHES IT. YOU TOO.', { art: 'traps/spikes', turn: 'turn', kind: 'spikes', dmg: 9, knock: 1, count: 2, bot: 'foe' }),
  part('airplane', 'PAPER PLANE', 'common', 2, 2, 'FLIES BACK AND FORTH ALONG ITS LANE.', { sheet: 'plane', type: 'plane', turn: 'flip', kind: 'summon', bot: 'own' }),
  // uncommon
  part('dart', 'DART SHOOTER', 'uncommon', 2, 2, 'SHOOTS A DART EVERY 2 SECONDS.', { art: 'turrets/dart', turn: 'aim', kind: 'dart', every: 2.1, dmg: 6, knock: 0.7, speed: 270, hp: 30, bot: 'own' }),
  part('barricade', 'BARRICADE', 'uncommon', 1, 3, 'A WALL. IT BREAKS IF YOU HIT IT ENOUGH.', { art: 'platforms/barricade', solid: 'full', turn: 'turn', hp: 45, count: 2, bot: 'own' }),
  part('bumper', 'PUSH BUMPER', 'uncommon', 2, 2, 'BOUNCES ANYONE AWAY. HARD.', { art: 'traps/bumper', kind: 'bumper', dmg: 4, knock: 1.5, bot: 'mid' }),
  part('spider', 'SPIDER', 'uncommon', 3, 2, 'FAST. RUNS AT YOUR FOES AND BITES.', { sheet: 'spider_s', type: 'spider_s', turn: 'flip', floor: true, kind: 'summon', count: 2, bot: 'own' }),
  // rare
  part('floater', 'FLOATING PLATFORM', 'rare', 4, 2, 'THE ONLY PART THAT CAN HANG IN THE AIR. BUILD ON FROM IT.', { art: 'platforms/floater', solid: 'oneway', free: true, count: 2 }),
  part('portal', 'PORTAL PAIR', 'rare', 2, 4, 'PLACE TWO. GO IN ONE AND COME OUT THE OTHER.', { art: 'portals/portal_in', kind: 'portal', bot: 'own' }),
  part('portal_out', 'PORTAL EXIT', 'rare', 2, 4, 'THE OTHER END OF YOUR PORTAL.', { art: 'portals/portal_out', kind: 'portal', bot: 'foe', draft: false }),
  part('goblin', 'GOBLIN', 'rare', 2, 3, 'A SCRAPPY ALLY. HE FIGHTS FOR YOU.', { sheet: 'goblin', type: 'goblin', turn: 'flip', floor: true, kind: 'summon', bot: 'own' }),
  part('fan', 'WIND FAN', 'rare', 2, 2, 'BLOWS EVERYONE THE WAY IT POINTS.', { art: 'gadgets/fan', turn: 'turn', kind: 'fan', force: 900, lift: 1750, reach: 9, bot: 'own' }),
  // epic and legendary
  part('cannon', 'HEAVY CANNON', 'epic', 4, 3, 'FIRES AN EXPLODING BALL EVERY 4 SECONDS.', { art: 'turrets/cannon', turn: 'aim', kind: 'cannon', every: 4.2, dmg: 13, hp: 70, bot: 'own' }),
  part('laser', 'LASER TURRET', 'epic', 2, 3, 'A LONG BEAM. WATCH FOR THE THIN LINE.', { art: 'turrets/laser', turn: 'aim', kind: 'laser', every: 4.4, dmg: 11, knock: 1.1, hp: 50, bot: 'own' }),
  part('bombs', 'BOMB DISPENSER', 'epic', 3, 3, 'DROPS A LIVE BOMB EVERY 4 SECONDS.', { art: 'gadgets/bomb_dispenser', kind: 'bombs', every: 3.8, hp: 60, bot: 'mid' }),
  part('guardian', 'GUARDIAN', 'legendary', 5, 7, 'A STONE GOLEM. SLOW AND TOUGH. HITS LIKE A TRUCK.', { sheet: 'golem', type: 'golem', turn: 'flip', floor: true, kind: 'summon', bot: 'own' }),
  part('vortex', 'GRAVITY VORTEX', 'legendary', 4, 4, 'DRAGS YOUR FOES IN AND HURTS THEM.', { art: 'gadgets/vortex', kind: 'vortex', dmg: 3, range: 88, force: 1050, on: 3, off: 2.6, bot: 'mid' }),

  // sabotage and tricks (built like everything else)
  part('termites', 'TERMITES', 'rare', 2, 2, 'EAT A RIVALS PLANK EVERY 5 SECONDS. NOT IF IT TOUCHES STONE.', { art: 'sabotage/termites', kind: 'termites', every: 5, hp: 25, bot: 'own' }),
  part('decoy', 'DECOY DUMMY', 'uncommon', 2, 4, 'LOOKS LIKE YOU. CREATURES AND BOTS GO FOR IT FIRST.', { art: 'sabotage/decoy', floor: true, turn: 'flip', kind: 'decoy', hp: 45, bot: 'path' }),
  part('fog', 'FOG MACHINE', 'uncommon', 2, 2, 'HIDES WHAT YOU BUILD NEAR IT UNTIL THE FIGHT.', { art: 'sabotage/fog', kind: 'fog', range: 150, bot: 'own' }),
  part('crate', 'MYSTERY CRATE', 'uncommon', 2, 2, 'TURNS INTO ANY PART WHEN YOU PLACE IT.', { art: 'sabotage/crate', kind: 'crate', bot: 'path' }),
  part('bell', 'LOW GRAVITY BELL', 'epic', 2, 3, 'HIT IT. EVERYONE FLOATS FOR 6 SECONDS.', { short: 'GRAVITY BELL', art: 'sabotage/bell', kind: 'bell', time: 6, every: 12, bot: 'path' }),
  part('bubble', 'TIME BUBBLE', 'legendary', 2, 2, 'EVERYTHING INSIDE IT IS HALF AS FAST. YOU TOO.', { art: 'sabotage/bubble', kind: 'bubble', range: 78, bot: 'mid' }),
  part('duck', 'RUBBER DUCK', 'common', 2, 2, 'QUACK.', { art: 'sabotage/duck', kind: 'duck', draft: false }),
  // cards: played, never built (cards.js)
  part('tax', 'TAX COLLECTOR', 'rare', 1, 1, 'NEXT DRAFT YOU HAVE 3 MORE POINTS PER RIVAL. THEY HAVE 3 LESS.', { kind: 'card' }),
  part('thief', 'BLUEPRINT THIEF', 'epic', 1, 1, 'COPIES THE LAST PART A RIVAL BUILT.', { kind: 'card' }),
  part('repo', 'REPO MAN', 'epic', 1, 1, 'TAKE ONE PART OFF A RIVAL. HE GETS 2 PLANKS.', { kind: 'card' }),
  part('paint', 'GLOW PAINT', 'common', 1, 1, 'PAINT A RIVAL TRAP. IT GLOWS AND HURTS YOU HALF.', { kind: 'card', count: 2 }),
  part('insurance', 'INSURANCE', 'common', 1, 1, 'FALL FIRST THIS ROUND AND GET 2 PARTS.', { kind: 'card' }),
  part('double', 'DOUBLE OR NOTHING', 'legendary', 1, 1, 'WIN THIS ROUND FOR 2 POINTS. LOSE IT AND DROP 1.', { short: 'DOUBLE/NOTHING', kind: 'card' }),
];
export const partById = (id) => PARTS.find((p) => p.id === id) || null;
/** the inventory picture of a part (assets/skyforge/icons/<id>.png) */
export const iconOf = (p) => 'icons/' + p.id;

/** everybody can always build a little: the first round, and what is added every round after it */
export const STARTER_KIT = { wood: 5, beam: 1, stone: 1 };
export const ROUND_KIT = { wood: 3 };
