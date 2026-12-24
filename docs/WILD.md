# The wild side (23 Dec 2026)
Everything in `src/wild/`. `Wild.js` is the director: GameScene asks it every frame, it owns the rest. It is off in SKYFORGE and turned down online.

| File | What |
|---|---|
| `seed.js` | random numbers from a seed, world / rival / film names, share codes |
| `biomes.js`, `world.js`, `paint.js` | made-up worlds: 11 biomes, islands that move, bounce, crumble and grow. `paint.js` = flat faceted drawing with a warm brown outline |
| `cc0art.js`, `petart.js` | real sprites in our look (made by `tools/content/import_cc0.py`): junk weapons, critters, food, button, anvil, small props; 26 pets |
| `fight.js` | screen cracks, craters, chalk outlines, backdrop that tears, clash mash, ghosts with banana peels, comic pages, slow replay |
| `alive.js` | weather, critters, crowd, tomatoes |
| `events.js` | colossus, worm, evil twin, screen flip, volcano, meteors, lightning, stampede |
| `rules.js` | strange rules per match, party games |
| `junk.js`, `toys.js`, `powers.js` | made-up weapons; jar, button, vending machine, chalk (net kind 9); Horde perks |
| `wax.js` | CRAYON's power: a jump leaves a wax line, landing closes the shape, whoever is inside gets coloured in and it comes alive. Tall = rocket, round = bomb, wide = car (`close()`). Two drawings of wax, it grows back. No button, no item slot |
| `boss.js` | THE DOODLER |
| `meta.js`, `lobby.js`, `music.js` | rival, trophies, pet, announcer, lobby, made-up music |

**Settings:** MUSIC, ANNOUNCER, CHAOS, PET. The pause menu can share a world: `?world=CODE`.
**Straight into a match:** `?stage=wild&bot=hard`, `?bot=party&party=wild|stickball|hockey|lava|potato|king` (`party2` = two players), `?bot=daily`, `?bot=boss` (`boss2`).

## Art rules
- **Fighters are stickmen. No eyes, no faces, no outline.** Solid, two tones. The five new ones (CRAYON, GLITCH, MAGNET, FRIDGE, TINY KING) are painted over the skeleton in `src/character/SkinFx.js`; each adds one clear thing. The boss, the ghosts and the mirror twin follow the same rule. Pets, critters and enemies may have eyes.
- **Objects, pets, critters: start from a real picture, then bring it into OUR look.** Our look = `assets/enemies/*.png` and the first items (bomb, molotov, boomerang, yo-yo): 1 pixel black outline (items: very dark purple), one shared dusty palette, light from the top left, real shapes. **Items are SIMPLE: 2 or 3 flat tones per part, about 6 to 10 colours in all, one glint.** NOT: pastel, blush, big cute eyes, brown outlines, long gradients, speckles or many colours (the owner turned all of these down).
- `tools/content/house.py` has that look as code (palette ramps, outline, shrink, shade). `tools/content/import_cc0.py <folder>` runs everything: small sprites from the CC0 packs, big pictures through `make_big.js`, baby pets out of our own enemy sheets. It writes `cc0art.js`, `petart.js` and the rows of 7 items.
- The rubber chicken is our own drawing (`tools/content/reference/chicken.png`). The rest comes from the sources in the credits of `README.md`.

## Fighter powers
A fighter's power never uses the item slot (the owner asked for this). Two short lines `tip: ['...', '...']` in the character file show it in the lobby.

## Not built yet
Story mode, a lobby you can walk in, fused weapons, islands that fight each other, emotes, K.O. effect slots.
