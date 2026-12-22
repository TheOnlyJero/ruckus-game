# SKYFORGE (working name; alternative BRIDGE RUCKUS)

A build-then-fight mode: every player starts on a floating island, gets parts, builds, then fights with one life. First to 5 points.

**State: the first local version is playable** (lobby > GAME MODES > SKYFORGE: 1 or 2 humans, 2 to 4 fighters, bots fill the rest). Online is not built.
Straight into a match: `?skyforge&n=4&diff=hard` (n = fighters, diff = easy / normal / hard / insane), `?skyforge=2p` for two on one screen.

## The design (from the owner's brief)
1. **Draft / bet** (15-25 s): 6 random parts, at least one Epic or better. Each player splits 20 points in secret; highest bid wins; unspent points are lost; fair tie-break; parts with no bid go to a 5 s free grab.
2. **Build** (60-120 s): ghost preview, green / red, Q / E or a button to rotate, placed parts stay for the whole match, unplaced parts are kept, READY ends it early.
3. **Clash**: one life, normal RUCKUS combat, falling into the void is out. If everyone dies without any player-versus-player contact it is a draw.
- **Score**: last standing +1; kill by your trap / turret / summon +0.5; for environmental or unclear deaths the most damage dealt gets the credit (`damageByAttacker[victim][attacker]`); none if nobody contributed. Keep scoring modular.
- **Rarity**: common (white), uncommon (green), rare (blue), epic (purple), legendary (gold).
- **Later parts**: jelly / ice / disappearing / conveyor / cloud platforms, seesaws, drawbridges, bunkers; boxing gloves, banana peels, bear traps, quicksand, electric fences; bubble / freeze / boomerang turrets; drop hatches, grapple anchors; slime, golem, ghost, knight, dragon, bomb imp; shields, totems, beacons, magnets, gravity pads, mystery boxes, decoys.

## How it works now
- **Map:** a new one every match (`makeMap` in `rules.js`), the same through all its rounds. All islands have the same size and height, 504 px of air between neighbours (double the first version), neutral rocks in between from `PATTERNS` (each one its own mirror image). Who gets which island is random; two humans on one screen are always neighbours. About 2 to 4.5 screens wide.
- **Attached only:** `whyNot` in `rules.js` is the one rule for people and bots. A part must share an edge with your own island or your own solid parts; creatures stand on your own floor; nothing goes on a rival's island or parts (only a solid part may meet them, so a bridge can arrive). Neutral rocks hold nothing. The FLOATING PLATFORM (rare, x2) is the only part that may hang in the air, and you can build on from it.
- **Camera:** follows you like in the Horde, with arrows for the others. The whole map is shown at the start of a round, during READY and at the end (`camera.direct`). Building: A / D, the arrows or the screen edge move the view, on a phone drag; the magnifier (M) shows the map. Two on one screen: it zooms out to 42% at most.
- **Rounds:** every round is a fresh start of GameScene; `state.js` (on `game.sf`) keeps points, kits, built parts and looks. `Skyforge.js` runs draft > build > clash > score. The fight itself is the normal `Match` with one life.
- **Draft:** 25 s. Ties go to the player with fewer points, then to who won less in this draft, then a coin toss. Two humans on one device: bid in turns ("P2 look away"); in the scramble each has his own half of the screen.
- **Build:** 60 s (45 s each for two humans, one after the other). Everybody also gets planks: 5 wood + 1 stone at the start, 3 wood more every round, so nobody is ever stuck.
- **Clash:** parts wake up after 1.2 s. After 45 s the void rises until somebody is left. Everybody has one extra air jump in this mode (the Angel has two).
- **Who can be hurt:** spikes, spring, bumper, fan and portal work on everybody, the owner too. Turrets, bombs, the vortex and creatures only go for the owner's foes. Broken parts are back next round.
- **Creatures** are the Horde's enemies: same class, AI, sheets and numbers (plane, spider_s, goblin, golem). `Crew.js` gives every owner a view of the scene in which "the humans" are his opponents; `SkyNav.js` is their path finder over built floors. At most 10 at once.
- **Points:** `score.js`. Every blow goes through `Fighter.receive`, wrapped once in `Skyforge.js`, so the ledger sees everything. Shoves without damage (fan, spring, vortex) count for a fall right after them.
- **Items** now ask `scene.groundAt(x, y)` for the floor (in every other mode that is still the one floor line).

## Files
| File in `src/skyforge/` | What |
|---|---|
| `parts.js` | the parts as data: rarity, size, numbers. A new part starts here |
| `behaviors.js` | what each kind of part does, one entry per kind |
| `Works.js` | built parts in the world: pictures, solid boxes, health, shots |
| `Crew.js`, `SkyNav.js` | creatures, path finding |
| `rules.js`, `draft.js`, `score.js` | map + grid + placement, bidding, points. Pure, tested by `node tools/skyforge/check_rules.mjs` |
| `Skyforge.js`, `state.js`, `stage.js` | the round, what lasts between rounds, sky and islands |
| `Layer.js`, `DraftView.js`, `BuildView.js`, `ScoreView.js` | the screens |
| `SkyBrain.js`, `botBuild.js` | how bots fight and build |

**Adding a part:** an entry in `parts.js` + its PNG in `assets/skyforge/` + `icons/<id>.png`; a new kind of behaviour is one entry in `behaviors.js`. A creature is an entry with the `type` of an enemy from `horde/enemies.js`. Run the check.

## Known limits
- In the first rounds bots often do not meet before the void rises (little has been built yet).
- With 3 or 4 fighters the outer islands have one neighbour and the inner ones two; that is why seats are random.
- Creatures cannot climb walls; the spider runs and jumps like in the Horde.
- Balance numbers are a first guess: only bots have played full matches.
- Not tested on a real phone.

## Next
1. Play it, tune numbers.
2. Online: placements go guest > host, checked with `rules.js`; bids stay on the host until the reveal; send events, not every frame (the relay has a daily allowance).
3. More parts from the list above, the owner's own art, sounds of its own.
