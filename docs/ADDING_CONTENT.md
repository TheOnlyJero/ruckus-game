# Adding a hat, an item or a character

Everything new goes in `src/content/`. You do not need to touch the game code for a new hat, a new item that is "new art on an existing behaviour", or a new character that uses an existing moveset.

**Workflow (work anywhere, then hand it over):**
1. Copy the template from `src/content/_templates/` into `src/content/hats|items|characters/<id>.js` and fill it in.
2. Add one `import` line and one list entry in `src/content/index.js`.
3. Run `node tools/check_content.mjs`. It lists everything and says in plain words what is wrong (a colour letter missing from the palette, an anchor off the picture, a wrong moveset name...).
4. Open the game (any static server on the repo folder) and look in the lobby: the new hat / item / FIGHTER shows up on its own.
5. Send the changed files (or push a branch). The ids never change later: they are what players have saved.

## Hat (`_templates/hat.template.js`)
`id`, `name`, `rarity` (COMMON / RARE / EPIC / LEGENDARY), `pal` (letter -> `'#rrggbb'`) and `views.side` = `{ rows, ax, ay }`. Rows are pixel rows (`.` = clear), 1 hat pixel = 1 game pixel, the stickman head is 10 px wide. `(ax, ay)` = the pixel that sits on the head centre. Only `side` is required; `qf`, `front`, `qb`, `back` that you leave out use the side view.

## Item (`_templates/item.template.js`)
A picture plus `behave`: `'bomb'`, `'molotov'` or `'boomerang'`, which decides how it is thrown and how it hurts (see the template). The thrown object, the held picture and the lobby tile all use your picture, also online. Fields: `id`, `name`, `kind`, `behave`, `pal`, `hand` (frames: `{ rows, ax, ay }`, 2+ frames flicker), `hold: [dx, dy]`, optional `back: [back, up]`, `backFlip`, and `moves` (own move names).
The explosion / fire / boomerang effects are still the original ones.

### Adding a new behaviour (needs code)
1. `src/items/bombMoves.js`: add poses (copy `BOMB_POSES`) and entries in `BOMB_MOVES` (`special: 'yourkind'`, `spawnAt`, `cooldown`), and a row in `ITEM_MOVES`.
2. `src/scenes/GameScene.js` `useSpecial(f, kind, ...)`: add a branch for `'yourkind'` that spawns your object (copy how `addBoomerang` / `addBottle` work; pass `item: f.item`).
3. Online: the host snapshot (`src/net/NetSession.js`, the `bs` list) sends `[id, x, y, kind, facing, itemIndex, ownerIndex, aux]`; give your object a `kind` number and make `syncBombs` build it (kinds: 0 bomb, 1 mine, 2 bottle, 3 boomerang, 4 yo-yo, 5 water stream; `aux` = a small number your object needs to draw itself, `ownerIndex` = which fighter it belongs to so the guest can draw its string / follow it).
4. Held button: pads have `specialHeld` (touch, keyboard, bots, RemotePad via `sh` in the guest's input); `Fighter.step` keeps it in `fighter.specialHeld`. A fighter's running object is `fighter.tether`; if it has `recall()`, pressing special again calls it (yo-yo).

Examples to copy: `src/items/YoYo.js` (tethered, three modes, host simulates, guest draws the string) and `src/items/WaterStream.js` (follows the owner, runs while the button is held, cut after 2 s). Content: `src/content/items/yoyo.js`, `watergun.js`.

## Character (`_templates/character.template.js`)
Only write what is different: `stats {speed, jump, weight, power}` (1 = same as the stick), `size` (body, reach and drawing), `attack` (swing time multiplier), `moveset`, `shape` (the look: V torso, thick limbs, fists...; see the brute), `victory(t)` (win dance), `skins`.
`moveset` is a key of `MOVESETS` in `src/combat/moves.js`: `sweep / upkick / dive / airkick / dash` (what the stick directions and running pick) plus `chain` (the random combo pools) and `finisher`. To give a character NEW moves: add poses in `src/character/Poses.js` (`ATTACK_POSES`), the moves in `MOVES` (`src/combat/moves.js`) and a new entry in `MOVESETS`. Move fields: `t [windup, strike, recover]`, `dmg`, `hitbox`, `knock`, `lunge`, `hop`, `slam`, `armor`, `landSlam`, `shake`.

## What picks them
Lobby (HAT / ITEM arrows, FIGHTER arrows, key C), saved per player, sent online in the hello / loadout, and the bot picks random ones. Nothing else needs a list.

## Traits (how a fighter fights)

Traits live in `src/traits/traits.js`: a list of categories (for now only SHIELD), each with options (`id`, `name`, `text`, `tips`). The lobby's TRAITS slot and traits screen list them by themselves,
the choice is saved per player (`savedTrait` / `saveTrait`), carried by every `Fighter` as `fighter.traits` and sent online in the loadout (`traits` in the roster).
To add a SHIELD option: add it to `options`, then read `fighter.traits.shield` in `Fighter.receive` (the block) or `GameScene.resolve` (what happens after). PARRY is the example (`parryOpen` in `Fighter.step`, `GameScene.parryFx`).

### Fighting styles (TRAITS > STYLE)

A style is a moveset: `STYLE_SETS` in `src/combat/moves.js` (boxer, kicker, grappler) swaps which move each stick direction picks, the random chain and the finisher; `speed` makes every swing faster (under 1) or slower.
Its moves are in `MOVES` (b_*, k_*, g_*; `sx()` makes a tuned copy of an existing move) and the poses for the new ones are in `ATTACK_POSES` (`src/character/Poses.js`). A move name must be unique: online guests find moves by name.
Special flags: `grab: true` (goes through every shield, see `Fighter.receive` and `GameScene.resolve`). The boxer's counter-punch is `Fighter.counterT`.
Each style is tuned to the body doing it (end of `src/combat/moves.js`): the brute gets his heavy poses and armoured charges (`name_b` moves), OCTO punches with his arms and does every kick as a tentacle lash (`name_o` moves, `plan` = the tentacle choreography to borrow from `src/character/Tentacles.js`). They are made from the stick's moves by tables there; add a row when you add a style move.

## Wings (the ANGEL)

A character with `wings: true` (and `airJumps: 1` for the extra jump in the air) gets the feathered wings from `src/character/wingData.js` (10 openness steps, drawn in code). `Fighter.wingLook` picks the step every frame: tucked on the ground, a flap on the double jump, spread in the air, wrapped round the front while guarding. A move with `wing: 'slap' | 'sweep' | 'rise' | 'dive'` swings the wings (see MOVESETS.angel in `src/combat/moves.js`).

## INK, TWINS and the things that came with them
- **Hat states**: a hat can have `states: { guard: { side, front }, hurt: { side } }`: another look while the shield is up / just after a hit (`Fighter.hatMood`). The knight's visor and the sleepy cat use it.
- **Pictures** of the two hats and two items: `tools/content/make_new.py`, one letter per pixel. Keep to 3 or 4 flat tones, a soft dark outline and one bold shape, like the older hats. `python3 tools/content/make_new.py out.png` only makes a preview.
- **TWINS** (`src/entities/Twins.js`): the second body is a full Fighter in `f.twins.b`. It is NOT in `scene.fighters`: use `scene.bodies` (every body of the players) or `scene.targets` (those and the enemies) for anything that can hit. Online: `tw` in the snapshot.
- **Fishing rod** (`src/items/FishHook.js`, net kind 7) and **paint / ink spots** (`src/items/Paint.js`, net kind 8).
- **ABSORB** stores half of the blocked damage (at most 14, for 6 seconds) for the next hit. **DRUNKEN** sways out of one hit every 4 seconds (`Fighter.receive`).
