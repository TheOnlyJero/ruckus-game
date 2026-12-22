/**
 * SKYFORGE part registry: every part is DATA here. The game asks the registry; it never names a part (except `portal`, which comes as two halves).
 *   cells   size in build-grid cells (CELL px each)        count  how many you get when you win it
 *   art     PNG under assets/skyforge/ (replace the file, keep the size); summons use `sheet`: the enemy sheet the Horde already has
 *   turn    'turn' = 4 quarter turns (drawn pointing up; a turned plank is a wall), 'aim' = 4 quarter turns (drawn pointing right), 'flip' = faces right or left, null = no rotation
 *   solid   'oneway' = stand on it, jump up through it; 'full' = blocks from every side; null = no body
 *   short   a name that fits on a draft card (15 letters)
 *   floor   it must stand on something of yours   free  it can be put anywhere, in mid air too (everything else must touch your own island or parts)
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

const part = (id, name, rarity, w, h, text, o) => ({ id, name, rarity, cells: [w, h], text, hang: false, hide: false, wooden: false, count: 1, turn: null, solid: null, floor: false, free: false, hp: 0, kind: null, bot: 'path', draft: true, custom: false, span: false, burns: false, pair: null, pairOf: null, art: null, sheet: null, ...o });

export const PARTS = [
  // common
  part('wood', 'WOOD PLANK', 'common', 4, 1, 'JUMP UP THROUGH IT. TURN IT FOR A WALL.', { wooden: true, art: 'platforms/wood', solid: 'oneway', turn: 'turn', count: 4 }),
  part('beam', 'LONG PLANK', 'common', 8, 1, 'TWICE AS LONG. TURN IT FOR A TALL WALL.', { wooden: true, art: 'platforms/beam', solid: 'oneway', turn: 'turn', count: 3 }),
  part('stone', 'STONE SLAB', 'common', 4, 1, 'SOLID FROM EVERY SIDE. TURN IT FOR A WALL.', { art: 'platforms/stone', solid: 'full', turn: 'turn', count: 3 }),
  part('spring', 'SPRING PAD', 'common', 2, 1, 'THROWS ANYONE THE WAY IT POINTS.', { art: 'traps/spring', turn: 'turn', kind: 'spring', power: 540, count: 2 }),
  part('spikes', 'SPIKE STRIP', 'common', 2, 1, 'HURTS EVERYONE WHO TOUCHES IT. YOU TOO.', { art: 'traps/spikes', turn: 'turn', kind: 'spikes', dmg: 9, knock: 1, count: 2, bot: 'foe' }),
  part('airplane', 'PAPER PLANE', 'common', 2, 2, 'FLIES BACK AND FORTH ALONG ITS LANE.', { free: true, sheet: 'plane', type: 'plane', turn: 'flip', kind: 'summon', bot: 'own' }),
  // uncommon
  part('dart', 'DART SHOOTER', 'uncommon', 2, 2, 'SHOOTS A DART EVERY 2 SECONDS.', { art: 'turrets/dart', turn: 'aim', kind: 'dart', every: 2.1, dmg: 6, knock: 0.7, speed: 270, hp: 30, bot: 'own' }),
  part('barricade', 'BARRICADE', 'uncommon', 1, 3, 'A WALL. IT BREAKS IF YOU HIT IT ENOUGH.', { wooden: true, art: 'platforms/barricade', solid: 'full', turn: 'turn', hp: 45, count: 2, bot: 'own' }),
  part('bumper', 'PUSH BUMPER', 'uncommon', 2, 2, 'BOUNCES ANYONE AWAY. HARD.', { free: true, art: 'traps/bumper', kind: 'bumper', dmg: 4, knock: 1.5, bot: 'mid' }),
  part('spider', 'SPIDER', 'uncommon', 3, 2, 'FAST. RUNS AT YOUR FOES AND BITES.', { sheet: 'spider_s', type: 'spider_s', turn: 'flip', floor: true, kind: 'summon', count: 2, bot: 'own' }),
  // rare
  part('floater', 'FLOATING PLATFORM', 'rare', 4, 2, 'A FIRM STEP IN MID AIR. BUILD ON FROM IT.', { art: 'platforms/floater', solid: 'oneway', free: true, count: 2 }),
  part('portal', 'PORTAL PAIR', 'rare', 2, 4, 'PLACE TWO. GO IN ONE AND COME OUT THE OTHER.', { free: true, art: 'portals/portal_in', kind: 'portal', bot: 'own', pair: 'portal_out' }),
  part('portal_out', 'PORTAL EXIT', 'rare', 2, 4, 'THE OTHER END OF YOUR PORTAL.', { free: true, art: 'portals/portal_out', kind: 'portal', bot: 'foe', draft: false, pairOf: 'portal' }),
  part('goblin', 'GOBLIN', 'rare', 2, 3, 'A SCRAPPY ALLY. HE FIGHTS FOR YOU.', { sheet: 'goblin', type: 'goblin', turn: 'flip', floor: true, kind: 'summon', bot: 'own' }),
  part('fan', 'WIND FAN', 'rare', 2, 2, 'BLOWS EVERYONE THE WAY IT POINTS.', { free: true, art: 'gadgets/fan', turn: 'turn', kind: 'fan', force: 900, lift: 1750, reach: 9, bot: 'own' }),
  // the other Horde enemies, as allies
  part('hornet', 'HORNET', 'common', 3, 3, 'TWO FLYING STINGERS. FAST AND FRAIL.', { free: true, sheet: 'hornet', type: 'hornet', turn: 'flip', kind: 'summon', count: 2, bot: 'own' }),
  part('zombie', 'ZOMBIE', 'uncommon', 3, 4, 'SLOW. TOUGH. HITS HARD.', { sheet: 'zombie', type: 'zombie', turn: 'flip', floor: true, kind: 'summon', bot: 'own' }),
  part('slime', 'SLIME', 'uncommon', 3, 3, 'HOPS AT YOUR FOES. SPLITS IN TWO WHEN IT DIES.', { sheet: 'slime', type: 'slime', turn: 'flip', floor: true, kind: 'summon', bot: 'own' }),
  part('eye', 'EYEBALL', 'rare', 3, 3, 'FLOATS AWAY FROM FOES AND SHOOTS A LASER.', { free: true, sheet: 'eye', type: 'eye', turn: 'flip', kind: 'summon', bot: 'own' }),
  part('bomber', 'BOMBER', 'rare', 3, 4, 'RUNS AT YOUR FOES WITH A LIVE BOMB.', { sheet: 'bomber', type: 'bomber', turn: 'flip', floor: true, kind: 'summon', bot: 'own' }),
  part('ghost', 'GHOST', 'epic', 3, 3, 'GOES THROUGH WALLS AND SWIPES.', { free: true, sheet: 'ghost', type: 'ghost', turn: 'flip', kind: 'summon', bot: 'own' }),
  part('bigspider', 'BIG SPIDER', 'epic', 5, 4, 'POUNCES AND SPITS WEBS THAT SLOW.', { sheet: 'spider_l', type: 'spider_l', turn: 'flip', floor: true, kind: 'summon', bot: 'own' }),

  // platforms and bridges (gear.js). custom = its solid boxes are made by its kind; span = a bot bridges with it
  part('conveyor', 'CONVEYOR PLANK', 'common', 4, 1, 'CARRIES WHOEVER IS ON IT ONE WAY. TURN IT.', { art: 'platforms/conveyor', solid: 'oneway', turn: 'turn', kind: 'conveyor', count: 2, span: true }),
  part('ice', 'ICE SLAB', 'common', 4, 1, 'NO GRIP. HITS THROW YOU TWICE AS FAR ON IT.', { art: 'platforms/ice', solid: 'oneway', turn: 'turn', kind: 'ice', count: 2, span: true }),
  part('cloud', 'CLOUD PUFF', 'common', 3, 1, 'HOLDS YOU ONE SECOND THEN LETS YOU FALL.', { free: true, art: 'platforms/cloud', solid: 'oneway', custom: true, kind: 'cloud', count: 3, span: true }),
  part('vine', 'VINE ROPE', 'common', 1, 5, 'CLIMB IT WITH JUMP OR UP. FIRE BURNS IT.', { wooden: true, art: 'platforms/vine', kind: 'vine', burns: true, count: 2 }),
  part('trapdoor', 'TRAPDOOR PLANK', 'uncommon', 4, 1, 'LOOKS LIKE WOOD. PRESS ITEM NEAR IT TO OPEN.', { wooden: true, short: 'TRAPDOOR', art: 'platforms/trapdoor', solid: 'oneway', custom: true, kind: 'trapdoor', span: true }),
  part('seesaw', 'SEESAW', 'uncommon', 6, 1, 'TIPS TO THE HEAVY SIDE. LAND HARD TO LAUNCH THE OTHER END.', { wooden: true, art: 'platforms/seesaw', solid: 'oneway', custom: true, kind: 'seesaw', span: true }),
  part('glass', 'GLASS BRIDGE', 'uncommon', 12, 1, 'VERY LONG. THE FOURTH LANDING BREAKS IT.', { art: 'platforms/glass', solid: 'oneway', kind: 'glass', span: true }),
  part('domino', 'DOMINO ROW', 'uncommon', 6, 3, 'A WALL. HIT THE BACK ONE AND IT FALLS INTO A BRIDGE.', { wooden: true, art: 'platforms/domino', turn: 'flip', floor: true, custom: true, kind: 'domino' }),
  part('drawbridge', 'DRAWBRIDGE', 'rare', 5, 1, 'FOLDS UP FOR RIVALS. COMES DOWN FOR YOU.', { wooden: true, art: 'platforms/drawbridge', solid: 'oneway', custom: true, kind: 'drawbridge', span: true }),
  part('elevator', 'ELEVATOR ROCK', 'rare', 3, 2, 'RIDES UP AND DOWN. CARRIES WHAT YOU PUT ON IT.', { free: true, art: 'platforms/elevator', solid: 'oneway', custom: true, kind: 'elevator' }),
  part('bubbles', 'BUBBLE BRIDGE', 'rare', 8, 1, 'EACH BUBBLE BOUNCES ONCE. HIGHER EACH TIME IN A ROW.', { free: true, art: 'platforms/bubbles', solid: 'oneway', custom: true, kind: 'bubbles', span: true }),
  part('seed', 'ISLAND SEED', 'legendary', 2, 2, 'GROWS INTO AN ISLAND IN TWO ROUNDS. BREAK IT AND IT IS GONE.', { art: 'platforms/seed', solid: 'oneway', custom: true, kind: 'seed', hp: 40 }),

  // movement (gear.js)
  part('umbrella', 'UMBRELLA STAND', 'common', 2, 3, 'TAKE ONE. HOLD JUMP TO FALL SLOWLY ONCE.', { short: 'UMBRELLA', art: 'gadgets/umbrella', kind: 'umbrella' }),
  part('grapple', 'GRAPPLE POST', 'uncommon', 1, 4, 'PRESS JUMP IN THE AIR NEAR IT TO SWING.', { free: true, art: 'gadgets/grapple', kind: 'grapple' }),
  part('skates', 'ROCKET SKATES', 'uncommon', 2, 1, 'DOUBLE SPEED FOR 5 SECONDS. NO STOPPING.', { art: 'gadgets/skates', kind: 'skates' }),
  part('zip', 'ZIPLINE', 'rare', 1, 4, 'PLACE TWO. SLIDE FROM THE HIGH ONE. KICKS ON THE WAY.', { art: 'gadgets/zip', kind: 'zip', pair: 'zip_end' }),
  part('zip_end', 'ZIPLINE END', 'rare', 1, 4, 'THE OTHER POST OF YOUR ZIPLINE.', { art: 'gadgets/zip_end', kind: 'zip', pairOf: 'zip', draft: false }),
  part('net', 'TRAMPOLINE NET', 'rare', 6, 1, 'CATCHES FALLS AND BOUNCES. RIVALS TOO.', { free: true, art: 'gadgets/net', kind: 'net' }),
  part('glider', 'PAPER GLIDER', 'rare', 3, 2, 'TOUCH IT AND FLY. ONE HIT AND IT FOLDS.', { free: true, art: 'gadgets/glider', turn: 'flip', kind: 'glider' }),
  part('swap', 'SWAP TOTEM', 'epic', 2, 3, 'TOUCH IT. THEN ITEM SWAPS YOU WITH A RIVAL.', { art: 'gadgets/swap', kind: 'swap' }),
  part('flag', 'CHECKPOINT FLAG', 'legendary', 2, 4, 'TOUCH IT. YOUR NEXT FALL BRINGS YOU BACK HERE.', { art: 'gadgets/flag', floor: true, kind: 'flag' }),

  // epic and legendary
  part('cannon', 'HEAVY CANNON', 'epic', 4, 3, 'FIRES AN EXPLODING BALL EVERY 4 SECONDS.', { art: 'turrets/cannon', turn: 'aim', kind: 'cannon', every: 4.2, dmg: 13, hp: 70, bot: 'own' }),
  part('laser', 'LASER TURRET', 'epic', 2, 3, 'A LONG BEAM. WATCH FOR THE THIN LINE.', { art: 'turrets/laser', turn: 'aim', kind: 'laser', every: 4.4, dmg: 11, knock: 1.1, hp: 50, bot: 'own' }),
  part('bombs', 'BOMB DISPENSER', 'epic', 3, 3, 'DROPS A LIVE BOMB EVERY 4 SECONDS.', { art: 'gadgets/bomb_dispenser', kind: 'bombs', every: 3.8, hp: 60, bot: 'mid' }),
  part('guardian', 'GUARDIAN', 'legendary', 5, 7, 'A STONE GOLEM. SLOW AND TOUGH. HITS LIKE A TRUCK.', { sheet: 'golem', type: 'golem', turn: 'flip', floor: true, kind: 'summon', bot: 'own' }),
  part('vortex', 'GRAVITY VORTEX', 'legendary', 4, 4, 'DRAGS YOUR FOES IN AND HURTS THEM.', { free: true, art: 'gadgets/vortex', kind: 'vortex', dmg: 3, range: 88, force: 1050, on: 3, off: 2.6, bot: 'mid' }),

  // traps and hazards (traps.js). hang = it hangs under one of your parts; hide = no owner mark; wooden = lava burns it
  part('banana', 'BANANA PEEL', 'common', 2, 1, 'SLIP AND SLIDE OFF. HIT IT TO KICK IT ALONG.', { art: 'traps/banana', floor: true, kind: 'banana', count: 2, bot: 'path' }),
  part('glue', 'GLUE PUDDLE', 'common', 4, 1, 'HALF SPEED AND NO JUMPING. STOPS CREATURES.', { art: 'traps/glue', floor: true, kind: 'glue', count: 2, bot: 'path' }),
  part('whoopee', 'WHOOPEE MINE', 'common', 2, 1, 'A HUGE NOISE. EVERYONE SEES WHERE THEY ARE.', { art: 'traps/whoopee', floor: true, kind: 'whoopee', count: 2, bot: 'path' }),
  part('alarm', 'ALARM BELL', 'common', 2, 2, 'RINGS WHEN A RIVAL STEPS ON YOUR LAND. YOUR TURRETS ALL FIRE.', { art: 'traps/alarm', floor: true, kind: 'alarm', hp: 25, bot: 'own' }),
  part('glove', 'BOXING GLOVE', 'uncommon', 2, 2, 'PUNCHES ANYONE WHO PASSES. TURN IT UP TO LAUNCH.', { art: 'traps/glove', turn: 'aim', kind: 'glove', bot: 'mid' }),
  part('bear', 'BEAR TRAP', 'uncommon', 2, 1, 'HOLDS ANYONE FOR 1.5 SECONDS. ANOTHER PLAYER CAN PUNCH IT OPEN.', { art: 'traps/bear', floor: true, kind: 'bear', bot: 'path' }),
  part('fakebox', 'FAKE ITEM BOX', 'uncommon', 2, 2, 'LOOKS LIKE A PICKUP. IT EXPLODES.', { free: true, art: 'traps/fakebox', kind: 'fakebox', hide: true, bot: 'path' }),
  part('mushroom', 'SLEEPY MUSHROOM', 'uncommon', 2, 2, 'STEP ON IT AND YOUR CONTROLS GO BACKWARDS FOR 3 SECONDS.', { art: 'traps/mushroom', floor: true, kind: 'mushroom', bot: 'path' }),
  part('axe', 'SWINGING AXE', 'rare', 2, 6, 'HANG IT UNDER YOUR PART. HIT IT TO CHANGE ITS RHYTHM.', { art: 'traps/axe', hang: true, kind: 'axe', bot: 'mid' }),
  part('tesla', 'TESLA FENCE', 'rare', 1, 4, 'PLACE TWO. LIGHTNING JUMPS BETWEEN THEM.', { free: true, art: 'traps/tesla', kind: 'tesla', pair: 'tesla_end', hp: 35, bot: 'own' }),
  part('tesla_end', 'TESLA POST', 'rare', 1, 4, 'THE OTHER POST OF YOUR FENCE.', { free: true, art: 'traps/tesla', kind: 'tesla', pairOf: 'tesla', hp: 35, draft: false, bot: 'foe' }),
  part('mirror', 'MIRROR PANEL', 'rare', 1, 4, 'BOUNCES LASERS AND DARTS AND BALLS BACK. THEY COUNT FOR YOU.', { free: true, art: 'traps/mirror', solid: 'full', turn: 'turn', kind: 'mirror', hp: 50, bot: 'own' }),
  part('piano', 'FALLING PIANO', 'epic', 4, 2, 'DROPS ON A RIVAL WHO STANDS STILL FOR 2 SECONDS.', { free: true, art: 'traps/piano', kind: 'piano', bot: 'own' }),
  part('lava', 'LAVA BUCKET', 'epic', 2, 2, 'POURS DOWN AND BURNS WOOD. STONE STOPS IT.', { free: true, art: 'traps/lava', kind: 'lava', hp: 40, bot: 'mid' }),
  // turrets and launchers (traps.js)
  part('bubblegun', 'BUBBLE CANNON', 'uncommon', 2, 2, 'TRAPS A FIGHTER IN A FLOATING BUBBLE. ANY HIT POPS IT.', { art: 'turrets/bubblegun', turn: 'aim', kind: 'bubblegun', every: 4.5, hp: 30, bot: 'own' }),
  part('chickengun', 'CHICKEN CANNON', 'uncommon', 2, 2, 'FIRES CHICKENS THAT PECK AND STAND IN THE WAY.', { art: 'turrets/chickengun', turn: 'aim', kind: 'chickengun', every: 4, hp: 40, bot: 'own' }),
  part('confetti', 'CONFETTI MORTAR', 'common', 2, 2, 'BURIES A RIVAL IN CONFETTI. IT HIDES THE TRAPS.', { art: 'turrets/confetti', kind: 'confetti', every: 9, hp: 30, bot: 'own' }),
  part('slimegun', 'SLIME CANNON', 'rare', 3, 2, 'FIRES A LIVE SLIME EVERY 6 SECONDS.', { art: 'turrets/slimegun', turn: 'aim', kind: 'slimegun', every: 6, hp: 50, bot: 'own' }),
  part('freeze', 'FREEZE RAY', 'rare', 2, 2, 'TURNS A FIGHTER INTO AN ICE BLOCK THAT SLIDES.', { art: 'turrets/freeze', turn: 'aim', kind: 'freeze', every: 5, hp: 40, bot: 'own' }),
  part('catapult', 'CATAPULT SEAT', 'rare', 3, 2, 'SIT IN IT AND FLY. TURN IT TO AIM.', { art: 'turrets/catapult', turn: 'cata', kind: 'catapult', hp: 50, floor: true, bot: 'own' }),
  part('magnet', 'MAGNET TOWER', 'rare', 1, 4, 'PULLS DARTS AND BOMBS AND BALLS INTO ITSELF.', { free: true, art: 'turrets/magnet', kind: 'magnet', hp: 60, bot: 'own' }),
  part('harpoon', 'HARPOON', 'epic', 3, 2, 'HOOKS A RIVAL AND REELS THEM TO YOUR ISLAND.', { art: 'turrets/harpoon', kind: 'harpoon', every: 6, hp: 50, bot: 'own' }),
  part('echo', 'ECHO CANNON', 'epic', 3, 2, 'COPIES THE LAST ITEM USED NEAR IT AND FIRES THAT.', { art: 'turrets/echo', kind: 'echo', every: 4.5, hp: 50, bot: 'own' }),
  part('gatling', 'CRANK GATLING', 'epic', 3, 2, 'FIRES FAST BUT ONLY WHILE YOU STAND AT IT.', { art: 'turrets/gatling', turn: 'aim', kind: 'gatling', every: 0.16, hp: 50, floor: true, bot: 'own' }),
  part('sun', 'SUN LENS', 'legendary', 3, 3, 'A SLOW BEAM THAT FOLLOWS THE NEAREST RIVAL. CLOUDS BLOCK IT.', { free: true, art: 'turrets/sun', kind: 'sun', hp: 55, bot: 'own' }),

  // sabotage and tricks (built like everything else)
  part('termites', 'TERMITES', 'rare', 2, 2, 'EAT A RIVALS PLANK EVERY 5 SECONDS. NOT IF IT TOUCHES STONE.', { art: 'sabotage/termites', kind: 'termites', every: 5, hp: 25, bot: 'own' }),
  part('decoy', 'DECOY DUMMY', 'uncommon', 2, 4, 'LOOKS LIKE YOU. CREATURES AND BOTS GO FOR IT FIRST.', { art: 'sabotage/decoy', floor: true, turn: 'flip', kind: 'decoy', hide: true, hp: 45, bot: 'path' }),
  part('fog', 'FOG MACHINE', 'uncommon', 2, 2, 'HIDES WHAT YOU BUILD NEAR IT UNTIL THE FIGHT.', { free: true, art: 'sabotage/fog', kind: 'fog', range: 150, bot: 'own' }),
  part('crate', 'MYSTERY CRATE', 'uncommon', 2, 2, 'TURNS INTO ANY PART WHEN YOU PLACE IT.', { art: 'sabotage/crate', kind: 'crate', bot: 'path' }),
  part('bell', 'LOW GRAVITY BELL', 'epic', 2, 3, 'HIT IT. EVERYONE FLOATS FOR 6 SECONDS.', { short: 'GRAVITY BELL', art: 'sabotage/bell', kind: 'bell', time: 6, every: 12, bot: 'path' }),
  part('bubble', 'TIME BUBBLE', 'legendary', 2, 2, 'EVERYTHING INSIDE IT IS HALF AS FAST. YOU TOO.', { free: true, art: 'sabotage/bubble', kind: 'bubble', range: 78, bot: 'mid' }),
  part('duck', 'RUBBER DUCK', 'common', 2, 2, 'QUACK.', { art: 'sabotage/duck', kind: 'duck', draft: false }),
  // cards: played, never built (cards.js)
  part('tax', 'TAX COLLECTOR', 'rare', 1, 1, 'NEXT DRAFT YOU HAVE 3 MORE POINTS PER RIVAL. THEY HAVE 3 LESS.', { kind: 'card' }),
  part('thief', 'BLUEPRINT THIEF', 'epic', 1, 1, 'COPIES THE LAST PART A RIVAL BUILT.', { kind: 'card' }),
  part('repo', 'REPO MAN', 'epic', 1, 1, 'TAKE ONE PART OFF A RIVAL.', { kind: 'card' }),
  part('paint', 'GLOW PAINT', 'common', 1, 1, 'PAINT A RIVAL TRAP. IT GLOWS AND HURTS YOU HALF.', { kind: 'card', count: 2 }),
  part('insurance', 'INSURANCE', 'common', 1, 1, 'FALL FIRST THIS ROUND AND GET 2 PARTS.', { kind: 'card' }),
  part('double', 'DOUBLE OR NOTHING', 'legendary', 1, 1, 'WIN THIS ROUND FOR 2 POINTS. LOSE IT AND DROP 1.', { short: 'DOUBLE/NOTHING', kind: 'card' }),
];
export const partById = (id) => PARTS.find((p) => p.id === id) || null;
/** the inventory picture of a part (assets/skyforge/icons/<id>.png) */
export const iconOf = (p) => 'icons/' + p.id;
