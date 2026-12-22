# Horde mode

Waves of enemies walk and fly in from both sides. Solo or two players on one screen (lobby: pick **HORDE**, then **SOLO** or **CO-OP**; `?bot=horde` / `?bot=horde2` in the address starts one straight away).

## Rules
- Your damage is the normal percent: the higher it is, the further enemy blows throw you. 3 stocks each. The run ends when every human is out of stocks.
- A wave ends when everything that was going to spawn is dead. 4 seconds of calm (a little healing) follow, and a pickup drops.
- Every 5th wave is a mini-boss wave: Goblin King (5), Zombie Brute (10), Queen Hornet (15), then again, tougher.
- Score = enemy points x a streak multiplier (3 kills in a row = x1.25 ... up to x3), plus a wave bonus. KOs and score are in the HUD; the **best wave** is saved in `localStorage` (`ruckus_horde_solo` / `ruckus_horde_coop`).
- Pickups: heart (-35% damage), star (POWER: 1.6x damage to enemies for 14s), shield (6s untouchable).
- Everything you own works on enemies: punches, finishers, dives, the bomb, mines, boomerang, bottle, yo-yo, door, water gun. Perfect parries stun enemies and give the same reward as against a fighter. Enemies blink before they strike: guard or parry.
- Results screen: **REMATCH** (or R) restarts the run, **BACK TO LOBBY** (or L).

## Files
| file | what |
|---|---|
| `src/horde/enemies.js` | **data**: enemy stats, attacks, bosses, and `waveList(n)` (what spawns in wave n) |
| `src/horde/Enemy.js` | one enemy: light sprite with its own physics and AI (walk / attack / hurt / die) |
| `src/horde/Horde.js` | the mode: waves, spawning, melee against enemies, enemy attacks, pickups, score, HUD, best wave |
| `assets/enemies/*.png/.json` | sprite sheets and their JSON (frame size, rows, per frame delays) |
| `tools/enemies/` | how the hornet sheet was rigged and packed (`pack_hornet.js`) |

## Adding an enemy (the plan for tomorrow's textures)
1. Put `name.png` + `name.json` in `assets/enemies/` (same JSON format as the others: `frameWidth`, `frameHeight`, `columns`, `animations: { idle|walk|attack|hurt: { row, frames, delaysMs, loop } }`, sprites facing right).
2. Add the name to `ENEMY_SHEETS` in `src/horde/enemies.js` and its frame size to `sheetFrame()` in `GameScene.js`, and to the list in `registerEnemyAnims` (`Enemy.js`).
3. Add an entry to `ENEMY_TYPES` (hp, speed, dmg, box size, `atks` with the frame the hit lands on) and, if it should spawn, a weight in `waveList`.
4. A new mini-boss is one line in `BOSSES` (a type, a scale and a tint, or its own sheet later).

## Testing checklist
- Lobby: B (or the arrows) cycles ... P2, **HORDE SOLO**, **HORDE CO-OP**, online. READY starts it; co-op shows two HUDs and uses the 2-player keys / second touch pad.
- Wave 1 starts after FIGHT!; goblins first, hornets from wave 2, zombies from wave 3. Wave 5 = Goblin King with a boss bar under the HUD.
- Kill a few: score and KOS go up; hearts / stars / shields drop; walking into one picks it up.
- Get hit while guarding with the PARRY trait just in time: the enemy is stunned, slow-mo pop, chime.
- Run out of stocks: GAME OVER, results with WAVE / KOS / SCORE, "NEW BEST WAVE" when you beat it; REMATCH or R starts a fresh run, BACK TO LOBBY or L leaves.

## Enemies and bosses (slow unlock; `UNLOCK` in enemies.js)
| Wave | New | Notes |
|---|---|---|
| 1-2 | Goblin | goblins only |
| 3 | Paper Airplane | always a pack of 2-3. 0.4 s wobble at the edge, zips across, **turns 180 degrees at each edge (0.3 s shiver) and keeps going until killed**; survives hitting a player; **parry reflects it** (then it hurts enemies and leaves) |
| 5 | **GOBLIN KING** (boss) | |
| 6 | Zombie | |
| 7 | Hornet | |
| 8 | Slime | splits into 2 tiny slimes on KO |
| 9 | Small Spider | packs of 3-5; may crawl on the ceiling on closed stages |
| 10 | **ZOMBIE BRUTE** (boss) | |
| 11 | Bomber | throws the real bomb item; explosions hurt players AND enemies |
| 12 | Big Spider | stalk, crouch, pounce; web spit slows you |
| 13 | Angry Eyeball | flash + charge orb on the pupil, slow laser (parry reflects it, cyan) |
| 14 | Ghost | drifts, solidifies, swipes, fades |
| 15 | **QUEEN HORNET** (boss) | |
| 16 | Golem | super armor, big smash |
| 17-19 | themed pairs (golem+bomber, eye+ghost...) | denser each wave |
| 20 | **BIG EYE** (boss) | sweeping beam, summons, anger dash |
| 25 | **BROOD MOTHER** (boss, big spider x2) | pounces, web, summons small spiders; then the bosses loop, tougher (tier) |

A wave where a type unlocks shows it off: a few of it, the rest goblins. Wave size grows ~0.9 per wave (cap 22), boss waves are about half size; one plane pack and one spider pack per wave at most.

## Eye laser art (assets/fx/eye)
Made from one sheet, shared 16-colour palette, all pointing right. Loaded as `eyefx_<name>` (list: `EYE_FX` in enemies.js), drawn each frame by `Horde.stamp()` (pooled images, nothing to clean up).
- `orb_s_0..3` / `orb_l_0..3`: the charge before firing (small eye 21 px, big eye 33 px), 4 frames over the telegraph.
- `laser_s`: the small eye's shot (31x9). `beam_muzzle` + `beam_mid` (45 px tile, seamless, drawn every 44 px) + `beam_tip`: the big eye's beam (`Horde.beam`).
- `burst_0..2`: hit / parry flash, 70 ms a frame (`Horde.burst`). A parried laser and its burst use cyan copies made at start (`cyanFx`).
- Where the laser comes out: the `pupil` map in `eye.json` / `eye_boss.json` (frame -> point, measured from the sprite) and `Enemy.pupilPos()`.

## Pickups
Heart (heals 35%), POWER orb (x1.6 damage, 14 s), SHIELD orb (6 s invulnerable), SPEED orb (x1.35 run speed, 12 s) and the SCORE gem (+25 + 5 x wave; 15% of kills drop one, a boss drops 3).
They lie on the floor with sparkles around them (shield and gem glint now and then); active buffs show as icons under that player's HUD corner and blink in their last 2 s.

## Effects and icons (assets/fx/vfx, assets/ui/horde)
`src/fx/AnimFx.js` loads both. The strips' frame size, per-frame delays and loop flag are in `assets/fx/vfx/vfx_animations.json`; every effect is anchored on its frame centre.
- `parry_ring`: at the contact point of every perfect parry (versus and horde, also a parried laser).
- `daze_stars`: over a fighter or enemy stunned by a parry, and over the Big Eye while it is dizzy.
- `metal_glint`: where a golem is hit; now and then on shield and gem pickups.
- `weapon_glint`: on the goblin's / zombie's striking hand on the first attack frame (`WEAPON_TIP` in Enemy.js).
- `dive_warning_streak`: along the paper plane's path during its 0.4 s wobble.
- `warning_flash`: over the head ~0.3-0.5 s before the bomber throws or blows up, and before every boss attack (`Enemy.alert()`).
- `pickup_sparkles`: around pickups, and a burst when one is collected.
- HUD: small wave banner + flag, skull by KOS, gem by the score. Each wave starts with the medium banner sliding in (boss waves keep the red text). Two stars pop in beside WAVE CLEAR.
- Results: flag / skull / gem / crown beside WAVE, KOS, SCORE, BEST WAVE; the rematch icon on REMATCH.
- Lobby: with HORDE picked, the Horde card replaces the map preview (map arrows and name stay), with the crown and best wave in its corner; the players icon and count sit by SOLO / CO-OP.


## Map: MOONLIT RUINS (`src/levels/ruins.js`, stage id `ruins`)
Built from a seed; same seed and screen size = same map. `?seed=123` in the address replays one, online games always use seed 20260101, otherwise every run is new. In the console: `__ruckus.scene.getScene('GameScene').ruins.regen(seed)` rebuilds it on the spot.
- `generateRuins(W, H, gy, { seed, density, tiers, pits })` returns plain data (ground segments, platforms, pillars, moon, flag), no Phaser. Platforms are placed floor by floor, each relative to a surface that can already be reached, using the jump numbers of the weakest character (`MAX_RISE` about 49 px, `gapMax(rise)`); `verify()` flood-fills the result and a failed layout is regenerated. 400 seeds on four screen sizes: all valid.
- Two platform sizes: the big wooden deck (`m`, 114 px) and the small plank (`s`, 54 px). The floating island is not used. Floors: 1 = reached from the ground (rise 30-46 px), 2 = from floor 1. HUD zone: no platform top above y=100. At least 3 platforms; wider screens get more.
- `pits` (default 0) cuts jumpable gaps in the ground. Off because on an open stage a pit costs a stock and Horde ground enemies walk on one flat line.
- Platforms are one-way: you land on top, pass through from below and the sides. No drop-through yet: walk off the edge.
- Layers (depth): sky -22 (mirror-tiled), moon -21, far pillars -20 + mist -19, near pillars -18 + mist -17, ground -5, platforms -4. Pillars are blended into the haze at load time (`ensureHazed`), with flat mist bands over their feet. Layers carry scroll factors for a scrolling camera later.
- Art: `assets/world/ruins/` (trimmed from the MAP zip; `sky.png` is the original mirrored next to itself so it tiles).

## Enemy pathfinding (`src/horde/nav.js`, `scene.nav`)
Ground enemies read the stage as a few surfaces (the ground + platforms). `Nav.floor(x, y)` is the floor under them (platforms are one-way for enemies too: they land on top, rise through from below, walk off edges and fall). `Nav.goal(e, tgt)` finds the cheapest chain of jumps / drops to the floor the player stands on (Dijkstra, per enemy: speed and jump power decide which edges it can use) and returns the spot to walk to now (`proxy: true` = a waypoint, the AI must not attack it) and a `jump` when it stands at the launch point. Used by the generic chase (goblin, zombie, Goblin King, Zombie Brute), small and big spiders (and the Brood Mother), slime, bomber and golem. Jump power: 345 px/s (about 60 px) unless the enemy def has `jump`. Fliers (hornet, eye) now rise to the height of a player standing on a platform. On a flat stage nothing changes.

## Online Horde (2 to 4 players)

- Lobby > HORDE > READY > ONLINE > HOST or JOIN (`src/scenes/OnlineScene.js`). Works on the same Wi-Fi, on different ones (through the relay), and with NO INTERNET for two phones.
- The host runs everything. `src/horde/HordeNet.js` puts the wave, score, enemies (sprite frame, place, tint, health), pickups and the lines / laser pictures of the moment into each snapshot; guests show it with `HordeView`. A new enemy needs no net code.
- **Harder per player** (also in same-screen co-op): `PER_PLAYER` in `enemies.js`. For every player beyond the first: +40% enemies in a wave, +25% enemy health (+45% for bosses), +6% damage, 2 more on screen at once, faster spawning.
- A guest who leaves is out (no bot takes over) and the next enemies are easier again; he can join the same room to drop back in with the stocks he had. If the host leaves, the run ends.
- The best wave is kept per way of playing: solo, coop, online.

The Horde is played on the big scrolling Ruins: see `docs/BIG_LEVEL.md`.
