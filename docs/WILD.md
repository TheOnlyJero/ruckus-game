# The wild side (23 Dec 2026)
Everything in `src/wild/`. `Wild.js` is the director: GameScene asks it every frame, it owns the rest. It is off in SKYFORGE and turned down online.

| File | What |
|---|---|
| `seed.js` | random numbers from a seed, world / rival / film names, share codes |
| `biomes.js`, `world.js`, `paint.js` | made-up worlds: 11 biomes, islands that move, bounce, crumble and grow. `paint.js` = flat faceted drawing with a warm brown outline |
| `cc0art.js` | real CC0 sprites (made by `tools/content/import_cc0.py`): junk weapons, critters, food, button, anvil, small props |
| `fight.js` | screen cracks, craters, chalk outlines, backdrop that tears, clash mash, ghosts with banana peels, comic pages, slow replay |
| `alive.js` | weather, critters, crowd, tomatoes |
| `events.js` | colossus, worm, evil twin, screen flip, volcano, meteors, lightning, stampede |
| `rules.js` | strange rules per match, party games |
| `junk.js`, `toys.js`, `powers.js` | made-up weapons; jar, button, vending machine, chalk (net kind 9); Horde perks |
| `boss.js` | THE DOODLER |
| `meta.js`, `lobby.js`, `music.js` | rival, trophies, pet, announcer, lobby, made-up music |

**Settings:** MUSIC, ANNOUNCER, CHAOS, PET. The pause menu can share a world: `?world=CODE`.
**Straight into a match:** `?stage=wild&bot=hard`, `?bot=party&party=wild|stickball|hockey|lava|potato|king` (`party2` = two players), `?bot=daily`, `?bot=boss` (`boss2`).

## Art rules
- **Fighters are stickmen. No eyes, no faces, no outline.** Solid, two tones. The five new ones (CRAYON, GLITCH, MAGNET, FRIDGE, TINY KING) are painted over the skeleton in `src/character/SkinFx.js`; each adds one clear thing. The boss, the ghosts and the mirror twin follow the same rule. Pets, critters and enemies may have eyes.
- **Objects: copy a real sprite before drawing one.** Only CC0, so the game can be published. Sources are in the credits of `README.md`. `python3 tools/content/import_cc0.py <folder with the packs>` shrinks them, cuts the colours and turns black outlines warm brown.
- No free match was found for: vending machine, rubber chicken, noodle, chalk, black hole jar (`tools/content/make_toys.py`).

## Not built yet
Story mode, a lobby you can walk in, fused weapons, islands that fight each other, emotes, K.O. effect slots.
