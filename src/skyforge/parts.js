/**
 * SKYFORGE part registry: every draftable part is DATA here. Game code asks the registry and never names a part.
 * cells = size in build-grid cells (CELL px each). art = path under assets/skyforge/ (replace the PNG, keep the size).
 * ready = it works in the game. A part that is not ready is only listed (and has placeholder art); it is never handed out.
 * solid: 'oneway' = stand on it, jump up through it; 'full' = blocks from every side.
 * Still to come per behaviour: health, damage, knockback, trigger, cooldown (see docs/SKYFORGE.md).
 */
export const CELL = 12;

export const RARITY = {
  common: { name: 'COMMON', col: [217, 221, 230] },
  uncommon: { name: 'UNCOMMON', col: [107, 227, 107] },
  rare: { name: 'RARE', col: [90, 160, 255] },
  epic: { name: 'EPIC', col: [176, 112, 255] },
  legendary: { name: 'LEGENDARY', col: [255, 200, 60] },
};

const part = (id, name, rarity, w, h, art, extra = {}) => ({ id, name, rarity, cells: [w, h], art, rotates: false, solid: null, ready: false, ...extra });

export const PARTS = [
  part('wood', 'WOOD PLANK', 'common', 4, 1, 'platforms/wood', { solid: 'oneway', ready: true }),
  part('stone', 'STONE SLAB', 'common', 4, 1, 'platforms/stone', { solid: 'full', rotates: true, ready: true }),
  part('spring', 'SPRING PAD', 'common', 2, 1, 'traps/spring', { rotates: true }),
  part('spikes', 'SPIKE STRIP', 'common', 2, 1, 'traps/spikes', { rotates: true }),
  part('airplane', 'PAPER AIRPLANE', 'common', 2, 1, 'summons/airplane', { rotates: true }),
  part('dart', 'DART SHOOTER', 'uncommon', 2, 2, 'turrets/dart', { rotates: true }),
  part('barricade', 'BARRICADE', 'uncommon', 1, 3, 'platforms/barricade'),
  part('bumper', 'PUSH BUMPER', 'uncommon', 2, 2, 'traps/bumper'),
  part('spider', 'SPIDER', 'uncommon', 2, 2, 'summons/spider'),
  part('portal', 'PORTAL PAIR', 'rare', 2, 3, 'portals/portal_in', { art2: 'portals/portal_out' }),
  part('goblin', 'GOBLIN', 'rare', 2, 2, 'summons/goblin'),
  part('fan', 'WIND FAN', 'rare', 2, 2, 'gadgets/fan', { rotates: true }),
  part('cannon', 'HEAVY CANNON', 'epic', 4, 3, 'turrets/cannon', { rotates: true }),
  part('laser', 'LASER TURRET', 'epic', 2, 3, 'turrets/laser', { rotates: true }),
  part('guardian', 'GUARDIAN', 'legendary', 3, 4, 'summons/guardian'),
  part('vortex', 'GRAVITY VORTEX', 'legendary', 4, 4, 'gadgets/vortex'),
  part('bombs', 'BOMB DISPENSER', 'epic', 3, 3, 'gadgets/bomb_dispenser'),
];
export const partById = (id) => PARTS.find((p) => p.id === id) || null;

/** what everybody gets until the draft exists */
export const STARTER_KIT = { wood: 6, stone: 3 };
