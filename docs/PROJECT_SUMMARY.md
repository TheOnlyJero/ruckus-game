# RUCKUS: project summary

*Written 15 Dec 2026. Live game: https://theonlyjero.github.io/ruckus-game/ · Repo: https://github.com/TheOnlyJero/ruckus-game*

## What it is
A 2D pixel-art stickman party fighter for phone and PC. Smash-style rules: damage % raises knockback, three stocks, knock your opponent off the screen. Phaser 3, plain JavaScript modules, no build step; GitHub Pages serves it straight from `main`.

## What works today
- **Fighting:** random jab / cross / kick / hook / roundhouse / uppercut chain with a growing combo, up / down / air / dive kicks, guard, hit-stop, screen shake and manga-style hit bursts. Hold jump to keep jumping.
- **Characters:** a bone-rigged stickman with hand-built poses (walk, run, jump, hit reactions, guard, victory). 13 hat cosmetics, each with five views (front, side, back, two 3/4) that follow the head and pose.
- **Second character, the BRUTE (V-flex):** picked in the lobby (FIGHTER < >, key C; saved per slot, sent online in the hello/loadout, the bot picks one at random). It is data in `characters.js` (`size` 1.12, `attack` 1.35 = every swing 35% slower, stats speed .86 / jump .9 / weight 1.55 / power 1.4) plus a `shape` the renderer draws (V torso, thick limbs, delts, fists, small head; arms and legs spread out when seen from the front). Bigger body and bigger attack hitboxes (scaled by `size`), damage x `power` (applied in `GameScene.resolve`; item damage is not scaled), knockback / `weight`. Own double-biceps victory. **Brute moveset** (`MOVESETS` in `combat/moves.js`, poses in `Poses.js`): random chain = heavy punch / overhead double-fist chop / haymaker (DK giant punch, the every-5th finisher); stick down = ground smash (Bowser: hits both sides, pops grounded fighters up, dust + shake); stick up = tiger uppercut (he leaves the ground); running + hit = shoulder charge (no flinch while it strikes); air + down = body slam (shockwave on landing). Numbers are first guesses.
- **Items:** the secondary attack a fighter carries, like a Smash special (a fourth button: SPECIAL; keys L/V solo, T p1, P p2; touch bomb button above punch). First item: BOMB, carried on the back and in the hand while throwing. The lobby has an ITEM card (square icon tile, < > to pick, key I). In a match (`src/items/`, `Fighter.startSpecial`, `GameScene.useSpecial/explode/boom`): special = THROW (neutral lob, up = high lob, down = pitch at the floor), UP+special (or jump held in the air) = BLAST JUMP (once per airtime), DOWN+special on the ground = drop a MINE. The bomb (`Bomb.js`) bounces, goes off on contact / fuse / mine proximity; on the ground it makes the fire PILLAR (launches straight up), in the air the round BLAST (radial launch). The owner is never hurt. Cooldown 2.4 / 4 / 3 s (bomb leaves his back, the HUD icon under the stock pips dims). Poses are in `bombMoves.js` (the animator accepts extra `keys` poses). Explosion sheets are converted from the reference GIFs (`tools/items/make_explosions.py`, references in `tools/items/reference/`). Online: the host simulates bombs, the snapshot carries `b` and the item-ready flag, booms are events; the item id goes in hello/loadout. Bots lob bombs at range and blast-jump back onto the stage. The blast jump now throws you about 3x the plain jump's height (`JUMP_BLAST` in GameScene). Second item: MOLOTOV (`src/items/Molotov.js`): throw = a tumbling bottle (the held sprite turned in 16 whole-pixel steps, `spinTexture`) that breaks on the first thing it touches (7 damage to whoever it hits) and leaves a FIRE PATCH on the floor (4.2 s, 3 damage every 0.5 s to everyone but the thrower, max 4 at once); up = FIRE JUMP (same height as the blast jump, leaves a patch if you were on the ground); down = smash it at your feet. Moves per item are in `ITEM_MOVES` (bombMoves.js). Fire art: all fire sprites share the 7-tone palette in `tools/items/fire_style.py` (from the fire-patch reference): `make_explosions.py` (blast, pillar) and `make_molotov_fx.py` (burst, glass break, patch; references in `tools/items/reference/`). Third item: BOOMERANG (`src/items/Boomerang.js`; sprite in the colours of a real painted one, yellow-and-red tips): thrown out it slows, turns and flies back to wherever the thrower is now, hurting everyone it touches once going out (7) and once coming back (5); it is ready again when caught. Neutral = a flat throw that curves up, up = thrown up and a small hop (once per airtime), down = skimmed along the floor. Its animation is a plain straight throw (`BOOM_POSES` in bombMoves.js: arm back, then swept through level; up = overhead with a hop; down = low sidearm), not the baseball pitch of the bomb and molotov. The lobby tile shows the real in-game sprite (items have no separate icon any more). Bots get a random item. Online: bombs/bottles go in the snapshot `b` (kind 0 bomb, 1 mine, 2 bottle, 3 boomerang), fire patches in `p`, the break is a `shatterFx` event. Not yet tuned or played on a real device.
- **Items so far:** bomb, molotov, boomerang, YO-YO (tethered: sleep and snapback / orbital arc / walk the dog) and WATER GUN (hold = stream, max 2 s; up = hydro boost; down = flood splash). The two newest are content files plus `YoYo.js` / `WaterStream.js`.
- **3-4 players online (LAN + relay):** HOST > pick 2 / 3 / 4 players (4 can be FFA or 2v2 teams) > a waiting ROOM where every player appears with a picture of his colour/hat/item/fighter; when full, the host taps START. Star network: the host runs the match, every guest has its own direct link (or the relay). `server/lan.js` and `relay/worker.js` hold rooms of up to 4 (slot 0 = host). Teams: no friendly fire (`hit.src` team check in `Fighter.receive`). A player who leaves is replaced by a bot; rematch needs every remaining player. Local 2-player and vs-bot are unchanged.
- **Adding content:** hats, items and characters are one file each in `src/content/` (templates in `_templates/`, registered in `src/content/index.js`, checked with `node tools/check_content.mjs`). Guide: `docs/ADDING_CONTENT.md`. A new item can reuse the bomb / molotov / boomerang behaviour with its own art (thrown objects and the online guest use the thrower's item); movesets are data too (`MOVESETS` in `combat/moves.js`).
- **Online rematch:** both players must press REMATCH (the button shows WAITING... / OPPONENT READY; the host decides when both are in). After a rematch the guest's press counters start again at 0, so the host's `RemotePad` resets its totals when they go down (before this the guest's special / jump presses were ignored).
- **Fullscreen safety (`src/main.js`):** resizes are settled and de-duplicated; no fullscreen request when the page already fills the screen or on Samsung Internet (a Galaxy S25 Ultra went black on the first tap); a watchdog reloads the page if no frame is drawn for 2.5 s or the canvas has no size; a small red banner shows any error. On Samsung Internet the game draws with Phaser's 2D canvas renderer instead of WebGL (`?canvas` / `?webgl` in the address force either; the 2D one cannot do the white hit flash), and `#game` is `position: fixed; inset: 0`.
- **Maps:** Chamber, Desert, Scorched (drawn in code).
- **Menus:** a Fortnite-style lobby (map, colour, hat, opponent, big READY), match intro / KO / results with a win screen and Rematch / Back to Lobby.
- **Opponents:** easy / normal / hard bots, a punching bag, a second human on the same screen, or an online friend.
- **Audio:** ZzFX-synthesised sound effects, mute button.
- **Controls:** touch (floating stick, jump / hit / guard / special) and keyboard; 2-player on one screen has two keyboard schemes (WASD+F/G/R and arrows+K/L/O) and a split-screen touch layout.
- **Online (new):** host or join a game from the lobby. Everyone sees every open game, with ones on your Wi-Fi marked NEAR.

## How online works
- The **host** runs the whole fight and is P1. The **guest** sends its controls and draws what the host sends (snapshots of both fighters plus one-off events like sounds and hit sparks). Both use a fixed 480x270 arena.
- A free **Cloudflare Worker relay** (`relay/`, address in `src/net/config.js`) lists the open games and introduces the two phones.
- After the introduction the phones try a **direct WebRTC link**. On the same Wi-Fi that uses no relay messages. If it can't open, the match runs through the relay with reduced traffic (30 snapshots per second, nothing while idle). A tag at the bottom left shows DIRECT or RELAY.
- `server/lan.js` is a no-account alternative: `node server/lan.js` serves the game and relays from one computer.
- Free plan limit: 100,000 relay requests a day (20 WebSocket messages = 1 request). Going over never charges; the relay pauses until midnight UTC.

## Where things are
| Folder | What |
|---|---|
| `src/entities`, `src/combat` | the fighter, moves, combo |
| `src/character`, `src/cosmetics` | rig, poses, animator, skins, hats |
| `src/scenes`, `src/match` | Lobby, Game, Online scenes; match rules; win screen |
| `src/input`, `src/ai` | touch, keyboard, bots |
| `src/net`, `relay`, `server` | online: client, session / snapshots, Cloudflare relay, LAN server |
| `src/levels` | maps and clouds |
| `tools`, `docs` | asset generators, guides |

## Known limits
- Online is tested with two headless browsers only; real phone-to-phone play (DIRECT on Wi-Fi, RELAY across networks) still needs confirming on devices. Some Wi-Fi networks block devices from seeing each other and will use RELAY.
- Different-network direct links rely on public STUN servers and may fall back to the relay.
- The guest feels one network round trip of delay on its own controls.
- Sounds are untested by ear; hat in-between views are blended approximations.
- Anyone who knows the relay address could flood it. It only pauses the free allowance, but a per-connection rate limit could be added.

## Roadmap
- Fight music, more characters and stages, gamepad support.
- Join by room code for friends on different networks (typing a code on a phone is clumsy).
- Rate limit and room cap on the relay; better lag handling for the guest.
