# RUCKUS: handoff (23 Dec 2026)

Read this first when starting a new chat. It replaces the older `PROJECT_SUMMARY.md` (15 Dec) wherever they disagree.

## Links
- Play: https://theonlyjero.github.io/ruckus-game/
- Repo: https://github.com/TheOnlyJero/ruckus-game (GitHub Pages serves `main`)
- Notion hub "RUCKUS: Game Hub": https://app.notion.com/p/437200c1dabe8114a53ccac028b6f25a
  - Out of date: last edited 15 Dec. No Horde, online Horde, new lobby or big level; says 320x180.

## The game
Pixel-art stickman party fighter by TheOnlyJero, on phone and PC. Smash-style: damage % raises knockback, 3 stocks. Phaser 3 (vendored), plain ES modules, no build step. 480x270 minimum, wider on phones.

## How to work on it
- Push finished work to `main` without asking: `git -c push.negotiate=true push origin HEAD:main`
- Before committing: `node tools/check_content.mjs`, then `node tools/make_pwa.js` (updates `sw-manifest.js` so phones get the new version).
- Art: preview first, and do not wire new art in until it is approved.
- Never reuse an API key that was pasted into a chat.
- The workspace blocks most sites. Do not try to get around that.
- Test in headless Chrome with Playwright; `node server/lan.js` (PORT env) for online tests. `?stage=ruins&bot=horde&seed=5` jumps straight into a match.
- UI text uses a 3x5 pixel font: `_` and `,` draw as "0", so avoid them.

## What is in the game
- **Fighting:** random combo chain, aimed and air kicks, guard, parry, hit-stop.
- **Fighters:** stick, brute, octo, angel, INK, TWINS, CRAYON, GLITCH, MAGNET, FRIDGE, TINY KING. **All are stickmen: no eyes, no faces.** 15 hats. 16 items: junk-o-matic, rubber chicken, black hole jar, do not press, vending machine, portal chalk, grappling noodle, bomb, molotov, boomerang, yo-yo, water gun, diamond sword, revolving door, fishing rod, paintbrush. Shields also have ABSORB, styles also have DRUNKEN.
- **Modes:** Versus (bots: easy, normal, hard, insane, dummy; 2 on one screen; online 2-4, FFA or 2v2), Horde (solo, 2 on one screen, online 2-4), training.
- **Maps:** Chamber, Desert, Scorched (one screen each), Moonlit Ruins (5 screens, scrolling). Horde is Ruins only.
- **Lobby:** GAME MODE bar + READY, then GAME MODES and PLAY screens. Online: host / join / no internet.

## Done recently (newest first)
0. **The wild side** (`docs/WILD.md`): made-up worlds, party games, boss, daily world, 5 fighters, 7 items, events, replays, pet, trophies, music.
0. A match keeps its size (`game.keepSize`, `fitSame` in `main.js`): fullscreen or a resized window never restart it, in any mode. The sound button is gone (Settings > SOUND, or M).
0. Impact frames (all modes) are drawn on the HUD layer in screen pixels, so they always fill the whole screen.
1. Black under the Ruins ground (a cyan strip showed when zoomed out).
2. Phones: floor line sits above the touch buttons on every map (camera only, so levels stay identical online). Two players on one phone zoom out to 75% at most.
3. Ruins became a 5-screen scrolling level: follow / shared camera, pillar gates, BOOM at 300% (blinks from 240%), O> arrows for off-screen players, full-screen online.
4. Online fills the screen height; fixed the doubled menu and oversized crown.
5. Host / join screens restored in card style (2-4 players); online Horde, harder per player.
6. New lobby; Horde only on the Ruins; planes knock back less.
7. Better floor alignment and enemy pathfinding with jumps.
8. Moonlit Ruins seeded procedural map.
9. Horde: art pack, eye laser effects, slower enemy unlocks, plane packs, Brood Mother boss, HUD fixes.
- A browser-zoom fix was tried, made things worse, and was removed at the owner's request.

## SKYFORGE (new mode, first local version, 22 Dec)
Draft parts with secret bids, build on floating islands, fight with one life, first to 5 points. In the lobby; 1-2 humans on one device plus bots, no online yet. 82 parts and cards (11 creature allies, platforms, bridges, movement gear, traps, turrets, launchers). Wide random maps with a follow camera, everything must be attached to your own island or parts. Everything about it: `docs/SKYFORGE.md`. Art to draw over: `assets/skyforge/` (keep names and sizes). Checks: `node tools/skyforge/check_rules.mjs`.

## Where things are
| Topic | Files | Doc |
|---|---|---|
| Wild worlds, party, boss, events, toys, pet | `src/wild/` | `docs/WILD.md` |
| Big level, camera, gates, arrows | `src/levels/bigLevel.js`, `src/camera/`, `src/ui/Offscreen.js` | `docs/BIG_LEVEL.md` (tuning numbers) |
| Ruins generator | `src/levels/ruins.js` | `docs/HORDE.md` |
| Horde | `src/horde/` | `docs/HORDE.md` |
| Online | `src/net/`, `src/scenes/OnlineScene.js`, `relay/`, `server/lan.js` | `relay/README.md` |
| Lobby | `src/menu/lobbyModes.js`, `src/scenes/LobbyScene.js` | |
| Lobby icons (placeholders to paint over) | `assets/ui/lobby/` | its `README.md` |
| New hat / item / character | `src/content/` | `docs/ADDING_CONTENT.md` |

`scene.add` draws in the world, `scene.uiAdd` draws on the HUD. `scene.view` is the screen, `scene.arena` is the level.

## Open points
- Needs real-phone testing: speed with 3-4 players in late waves, whether 300% BOOM feels right, rejoining while far apart.
- Player names and percentages are hard to read on the white Chamber map (offered to fix, not done).
- Guard and item buttons reach a little above the floor line.
- Two on one phone: when far apart the camera stays with one, so the other cannot see himself. Split screen is an option.
- Ideas suggested, not built: quick start, loadouts, stats, gem shop, daily challenge, music.
- `README.md`, `PROJECT_SUMMARY.md` and the Notion hub are out of date.
- Online players must all reload after an update.

The website and app icon is the owner's logo (22 Dec): `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`.
