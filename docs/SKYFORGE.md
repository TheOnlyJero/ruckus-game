# SKYFORGE (working name; alternative BRIDGE RUCKUS)

A build-then-fight mode: every player starts on a floating island, gets parts, builds, then fights with one life. First to 5 points.

**State: the first local version is playable** (lobby > GAME MODES > SKYFORGE: 1 or 2 humans, 2 to 4 fighters, bots fill the rest). Online is not built.
Straight into a match: `?skyforge&n=4&diff=hard` (n = fighters, diff = easy / normal / hard / insane), `?skyforge=2p` for two on one screen, `?skyforge=test` for the test room.

**Test room** (lobby: SKYFORGE > TEST ROOM): every buildable part, free and unlimited, on six shelves (planks, move, traps, turrets, allies, tricks); UNDO and CLEAR; no timer. Parts go anywhere (creatures and hanging parts still need a floor or your own part, and any floor will do, the bot's too). TEST starts a fight with no void and no points; anyone who falls comes back. BUILD returns with everything still standing, AGAIN restarts the fight, BOT STANDS / BOT FIGHTS switches the dummy. Draft cards (sabotage, bidding) and the Mystery Crate are not in it. It is for testing only: normal matches give no free parts.

## The design (from the owner's brief)
1. **Draft / bet** (15-25 s): 6 random parts, at least one Epic or better. Each player splits 20 points in secret; highest bid wins; unspent points are lost; fair tie-break; parts with no bid go to a 5 s free grab.
2. **Build** (60-120 s): ghost preview, green / red, Q / E or a button to rotate, placed parts stay for the whole match, unplaced parts are kept, READY ends it early.
3. **Clash**: one life, normal RUCKUS combat, falling into the void is out. If everyone dies without any player-versus-player contact it is a draw.
- **Score**: last standing +1; kill by your trap / turret / summon +0.5; for environmental or unclear deaths the most damage dealt gets the credit (`damageByAttacker[victim][attacker]`); none if nobody contributed. Keep scoring modular.
- **Rarity**: common (white), uncommon (green), rare (blue), epic (purple), legendary (gold).
- **Later parts**: jelly / ice / disappearing / conveyor / cloud platforms, seesaws, drawbridges, bunkers; boxing gloves, banana peels, bear traps, quicksand, electric fences; bubble / freeze / boomerang turrets; drop hatches, grapple anchors; slime, golem, ghost, knight, dragon, bomb imp; shields, totems, beacons, magnets, gravity pads, mystery boxes, decoys.

## How it works now
- **Map:** only the islands: same size, same height, 1008 px of air between neighbours (`GAP` in `rules.js`), nothing in between. Who gets which island is random every match; two humans on one screen are always neighbours. 1104 px per extra player.
- **Attached only:** `whyNot` in `rules.js` is the one rule for people and bots. A part must share an edge with your own island or your own solid parts; creatures stand on your own floor; nothing goes on a rival's island or parts (only a solid part may meet them, so a bridge can arrive). The FLOATING PLATFORM (rare, x2) is the only part that may hang in the air, and you can build on from it.
- **Floating parts:** `free: true` in `parts.js` = it can be put anywhere, mid air too (not over a start spot, not touching a rival's island or parts). The draft card says FLOATS. Things that need a floor or hang from a part are not free.
- **Placing helps:** a part jumps to the nearest allowed spot within 66 px (`nearest`). Planks, slabs, barricades, springs, spikes and fans turn four ways (a turned plank is a wall), dart, cannon and laser aim four ways, creatures flip. Q / E, the wheel, right click or the ROTATE button.
- **Camera:** follows you like in the Horde, with arrows for the others. The whole map is shown at the start of a round, during READY and at the end (`camera.direct`). Building: A / D, the arrows or the screen edge move the view, on a phone drag; the magnifier (F) shows the map. Two on one screen: it zooms out to 35% at most.
- **Rounds:** every round is a fresh start of GameScene; `state.js` (on `game.sf`) keeps points, kits, built parts and looks. `Skyforge.js` runs draft > build > clash > score. The fight itself is the normal `Match` with one life.
- **Cards:** `CardShow.js`. The six cards are dealt face down and turn over one by one, legendary ones last: they fly to the middle, shake with light leaking out, stand still for half a second, then turn over with a burst. After LOCK IN they lie face down again and turn over with the winner's name. `BEATS` has all the times. A tap skips it. The flash and shake settings count. While you bid, legendary cards glow and shine (epic ones a little).
- **Draft:** 25 s. Ties go to the player with fewer points, then to who won less in this draft, then a coin toss. Two humans on one device: bid in turns ("P2 look away"); in the scramble each has his own half of the screen.
- **Build:** 60 s (45 s each for two humans, one after the other). Nothing is free (the owner's rule): you build only with what you won in a draft, and every draft offers two kinds of plank to bid on. A round in which the void takes everybody at the same moment is a draw.
- **Clash:** parts wake up after 1.2 s. After 80 s the void rises until somebody is left. Everybody has one extra air jump in this mode (the Angel has two).
- **Who can be hurt:** spikes, spring, bumper, fan and portal work on everybody, the owner too. Turrets, bombs, the vortex and creatures only go for the owner's foes. Broken parts are back next round.
- **Creatures** are the Horde's enemies: same class, AI, sheets and numbers (every non-boss enemy: plane, spider_s, goblin, golem, hornet, zombie, slime, eye, bomber, ghost, spider_l). The eyes' lasers and the webs are the Horde's own shot code; a wall or floor stops them; a slime splits; the bomber's fuse waits until a foe is within 220 px. `Crew.js` gives every owner a view of the scene in which "the humans" are his opponents; `SkyNav.js` is their path finder over built floors. At most 10 at once. They are used up: a creature fights in one round and is gone.
- **Points:** `score.js`. Last one standing 1; a K.O. by your trap or creature 0.5. If that K.O. is the one that wins the round, it is only the 0.5. Every blow goes through `Fighter.receive`, wrapped once in `Skyforge.js`, so the ledger sees everything. Shoves without damage (fan, spring, vortex) count for a fall right after them.
- **Bots give up:** a bot with no way to anybody (and nobody to it) and no blows for 14 to 19 s jumps into the void (`SkyBrain.hopeless`), so stranded early rounds end quickly. A round in which nobody was hit or shoved gives no points to anybody (and Double or Nothing costs nothing).
- **Cards** (`cards.js`, kind `card`) are won like parts but played, not built: they lie in the tray with a USE button, and unused ones stay for later rounds. Repo Man and Glow Paint need a target: NEXT goes round the rivals' parts (the camera goes there), a tap on the marked part or USE plays the card. Everybody reads who played what (`Skyforge.say`).
- **Tax Collector:** next draft each rival bids with 3 fewer points and you with 3 more per rival (`budgets`). Not for the leader.
- **Double or Nothing:** last one standing is worth 2 in all, anything else is -1 (never below 0).
- **Fog Machine:** hides its owner's parts around it (`Tricks.hidden`) from everybody else until FIGHT, also from cards and bots. On one shared screen nobody sees through any fog except the one who is building.
- **Glow Paint:** a painted trap shines through fog and hurts the painter half as much (our addition: without a fog machine there is nothing to reveal).
- **Termites** eat the rival plank nearest to the last one they ate, every 5 s, for this round. A plank that touches a stone slab of the same owner is safe. The nest can be broken.
- **Mystery Crate:** opens where you put it; what does not fit there, and cards, go to the tray. One in ten: the rubber duck.
- **Decoy:** a still copy of its owner. Rival creatures within 340 px go for it, turrets hit it, bots fall for it by level (`FOOLED`).
- **Bell / bubble:** half gravity and 1.4x knockback for everybody for 6 s / half speed inside. The bubble works through `Skyforge.pace(x, y)`; fighters are slowed for the physics engine only (`slowDown` / `fullSpeed`).
- **Items** now ask `scene.groundAt(x, y)` for the floor (in every other mode that is still the one floor line).
- **Platforms, bridges and movement gear** (`gear.js`, all 20 from the ideas list): parts that move or switch off make their own solid boxes (`W.box` / `W.shape`, `custom: true` in `parts.js`). The item button is offered to built parts first (`Skyforge.use`: trapdoor, swap totem). The island seed grows at the end of each round (`Skyforge.next`); broken while growing, it is gone for good.
- **Traps, hazards, turrets and launchers** (`traps.js`, 13 + 11, the whole of those two lists). What a trap does to a fighter is a timer on him (`holdT`, `boxT`, `glueT`, `dizzyT`, `flungT`), read in `Fighter.step`. A mirror bounces shots and the laser; the alarm bell fires its owner's turrets; lava burns parts marked `wooden`.
- **Choices made where the idea did not say:** trapdoor opens for 2 s; the domino row only falls when hit from the back end (or by a blast) and then lies as a bridge; the drawbridge stays up until its owner comes near; skates last until a wall, a rival or 5 s; the swap totem gives one swap, used with the item button; the umbrella opens while you hold jump.

## Files
| File in `src/skyforge/` | What |
|---|---|
| `parts.js` | the parts as data: rarity, size, numbers. A new part starts here |
| `behaviors.js` | what each kind of part does, one entry per kind |
| `gear.js` | the same for platforms, bridges and movement gear |
| `traps.js` | the same for traps, hazards, turrets and launchers, plus the chickens and what is drawn on a trapped fighter |
| `Works.js` | built parts in the world: pictures, solid boxes, health, shots |
| `cards.js` | what the cards do, crate contents, which card a bot plays. Pure |
| `Tricks.js` | fog, paint, the decoy's disguise |
| `Crew.js`, `SkyNav.js` | creatures, path finding |
| `rules.js`, `draft.js`, `score.js` | map + grid + placement, bidding, points. Pure, tested by `node tools/skyforge/check_rules.mjs` |
| `Skyforge.js`, `state.js`, `stage.js` | the round, what lasts between rounds, sky and islands |
| `Layer.js`, `DraftView.js`, `BuildView.js`, `ScoreView.js` | the screens |
| `CardShow.js` | the cards turning over, glow, shine, rays, sparks |
| `tools/skyforge/art/` | the approved art as code (`build.py OUT_FOLDER`; it never writes into assets by itself) |
| `testroom.js` | the test room: shelves, endless kit, its map and buttons (`game.sf.test`) |
| `SkyBrain.js`, `senses.js`, `botBuild.js` | how bots fight, what they notice (`SKILL` per level: dodging, hunting creatures, breaking turrets, jump range), how they build. Bids by level: `botBid` in `draft.js` |

**Adding a card:** an entry in `parts.js` (kind `card`), one in `cards.js`, and `icons/<id>.png`.

**Adding a part:** an entry in `parts.js` + its PNG in `assets/skyforge/` + `icons/<id>.png`; a new kind of behaviour is one entry in `behaviors.js`. A creature is an entry with the `type` of an enemy from `horde/enemies.js`. Run the check.

## Known limits

- Bots walk into most traps, stand at their own gatling and may fall for a fake item box, but do not plan with the catapult.
- The piano, the lava bucket and the sun lens can be hung over a rival's island (not tuned yet).- With 3 or 4 fighters the outer islands have one neighbour and the inner ones two; that is why seats are random.
- Bots use bridges, nets, posts and gear when they run into them, but do not plan routes with ziplines, grapple posts or gliders.
- Creatures cannot climb walls; the spider runs and jumps like in the Horde.
- Balance numbers are a first guess: only bots have played full matches.
- Not tested on a real phone.

## Next
1. Play it, tune numbers.
2. Online: placements go guest > host, checked with `rules.js`; bids stay on the host until the reveal; send events, not every frame (the relay has a daily allowance).
3. More parts from the list above (the section Sabotage, tricks and bidding cards is built; more ideas: https://claude.ai/artifact/6dFN5ktsMsZYz61knoUK14), the owner's own art, sounds of its own.
