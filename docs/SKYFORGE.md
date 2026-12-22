# SKYFORGE (working name; alternative BRIDGE RUCKUS)

A build-then-fight mode: every player starts on a floating island, gets parts, builds, then fights with one life. First to 5 points.

Test it: `https://theonlyjero.github.io/ruckus-game/?skyforge` (not in the lobby yet).

## The design (from the owner's brief)
1. **Draft / bet** (15-25 s): 6 random parts, at least one Epic or better. Each player splits 20 points in secret; highest bid wins; unspent points are lost; fair tie-break; parts with no bid go to a 5 s free grab.
2. **Build** (60-120 s): ghost preview, green / red, Q / E or a button to rotate, placed parts stay for the whole match, unplaced parts are kept, READY ends it early.
3. **Clash**: one life, normal RUCKUS combat, falling into the void is out. If everyone dies without any player-versus-player contact it is a draw.
- **Score**: last standing +1; kill by your trap / turret / summon +0.5; for environmental or unclear deaths the most damage dealt gets the credit (`damageByAttacker[victim][attacker]`); none if nobody contributed. Keep scoring modular.
- **Rarity**: common (white), uncommon (green), rare (blue), epic (purple), legendary (gold).
- **Later parts**: jelly / ice / disappearing / conveyor / cloud platforms, seesaws, drawbridges, bunkers; boxing gloves, banana peels, bear traps, quicksand, electric fences; bubble / freeze / boomerang turrets; drop hatches, grapple anchors; slime, golem, ghost, knight, dragon, bomb imp; shields, totems, beacons, magnets, gravity pads, mystery boxes, decoys.

## What the existing game gives us
| Need | Reuse | Note |
|---|---|---|
| Movement, combat, knockback, guard, traits, characters | `entities/Fighter.js`, `combat/`, `traits/` | used as they are |
| Damage attribution | `Fighter.receive(hit)` | every hit passes through it with `hit.src`: one place to record damage |
| Solid and jump-through platforms | `scene.addSolid` (+ `checkCollision`, as `levels/ruins.js`) | used for islands and planks |
| Start, K.O., winner, win screen, rematch | `match/Match.js` | one life = `stocks = 1` |
| A mode controller beside the scene | like `horde/Horde.js` | `skyforge/Skyforge.js` |
| Online | `net/NetSession.js` (the host runs the game, guests send input) | needs new messages, see below |
| UI text, sounds, sparks | `ui/PixelText.js`, `audio/`, `scene.spark / vfx` | |

## What does not exist yet, or does not fit
- **No rounds or points.** `Match` is a single match. A small layer above it has to keep score, kits and placed parts across scene restarts.
- **Items assume one solid floor** (`arena.gy`): molotov fire, water stream, blast height. They are switched off in SKYFORGE until fixed.
- **Horde enemies also walk on `arena.gy`** (`horde/Enemy.js`), so summons need their own "what is under me" movement. Their sprites and attack ideas can be reused.
- **Bots know nothing about the void.** The test opponent stands still.
- **Online**: placements go guest to host, the host checks them with `skyforge/rules.js` (pure, written for this) and sends the list. Secret bids stay on the host until the reveal. The hosted relay has a daily message allowance, so send events, not every frame.

## Files
```
src/skyforge/parts.js       the part registry (data) and rarities       done
src/skyforge/rules.js       islands, grid, placement rules (pure)       done
src/skyforge/Skyforge.js    build phase: ghost, tray, placing           done
src/skyforge/StandBrain.js  test opponent                               done
src/skyforge/Rounds.js      phases, points, what carries over           to do
src/skyforge/Draft.js       cards and bids                              to do
src/skyforge/score.js       damage records and scoring rules (pure)     to do
src/skyforge/behaviors/     one file per trap / turret kind             to do
src/skyforge/Summon.js      shared creature movement and targeting      to do
assets/skyforge/            placeholder art (see its README.md)         done
tools/skyforge/             make_art.py, check_rules.mjs                done
```
Adding a part: an entry in `parts.js`, its PNG, and (when it does something) a behaviour file named by the entry.

## Roadmap
1. [x] Inspect and plan.
2. [x] Arena and islands, test address.
3. [x] Build phase: grid, ghost, rotate, place, timer, READY; wood (jump-through) and stone (solid).
4. [x] Placeholder art for the starting roster and the UI.
5. [ ] Traps: spikes, spring, bumper, barricade (with health). Damage records.
6. [ ] Rounds and scoring, first to 5, parts carried over.
7. [ ] Draft, bids and free grab.
8. [ ] Items on a floorless arena; a second builder on one screen; 3-4 players.
9. [ ] Turrets and launchers, then summons (with a cap for phone speed).
10. [ ] Online.
11. [ ] Lobby entry, polish, phone testing.

## Open questions for the owner
- Online first, or playable on one device first? (Secret bids need online, or a pass-the-phone screen.)
- One-screen arena (as now) or a bigger scrolling one for 4 players?
