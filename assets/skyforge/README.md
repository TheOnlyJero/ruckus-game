# SKYFORGE art (draw over any of it)

Draw over any PNG and keep its name and size: no code changes needed. Transparent background, hard edges, 1 px black outline, lit from the top left. A part is `cells x 12` px. Then run `node tools/make_pwa.js` so phones fetch it.

`python3 tools/skyforge/make_art.py` only makes missing files and rebuilds `sheets/` (never edit the sheets). `--force` overwrites your drawings.

Paper plane, spider, goblin and guardian are the Horde sheets in `assets/enemies/` (plane, spider_s, goblin, golem). Only their icons are here. The lobby icons are `assets/ui/lobby/mode_skyforge.png` (64x64) and `mode_skyforge_s.png` (24x24).

| File | Size | Used for |
|---|---|---|
| `platforms/barricade.png` | 12x36 | the part in the arena |
| `platforms/beam.png` | 96x12 | the part in the arena |
| `platforms/bubbles.png` | 96x12 | the part in the arena |
| `platforms/cloud.png` | 36x12 | the part in the arena |
| `platforms/conveyor.png` | 48x12 | the part in the arena |
| `platforms/domino.png` | 72x36 | the part in the arena |
| `platforms/drawbridge.png` | 60x12 | the part in the arena |
| `platforms/elevator.png` | 36x24 | the part in the arena |
| `platforms/floater.png` | 48x24 | the part in the arena |
| `platforms/glass.png` | 144x12 | the part in the arena |
| `platforms/ice.png` | 48x12 | the part in the arena |
| `platforms/island.png` | 96x36 | a player's island |
| `platforms/seed.png` | 24x24 | the part in the arena |
| `platforms/seesaw.png` | 72x12 | the part in the arena |
| `platforms/stone.png` | 48x12 | the part in the arena |
| `platforms/trapdoor.png` | 48x12 | the part in the arena |
| `platforms/vine.png` | 12x60 | the part in the arena |
| `platforms/wood.png` | 48x12 | the part in the arena |
| `traps/alarm.png` | 24x24 | the part in the arena |
| `traps/axe.png` | 24x72 | the part in the arena |
| `traps/banana.png` | 24x12 | the part in the arena |
| `traps/bear.png` | 24x12 | the part in the arena |
| `traps/bear_shut.png` | 24x12 | the part in the arena |
| `traps/bumper.png` | 24x24 | the part in the arena |
| `traps/fakebox.png` | 24x24 | the part in the arena |
| `traps/glove.png` | 24x24 | the part in the arena (faces right) |
| `traps/glue.png` | 48x12 | the part in the arena |
| `traps/lava.png` | 24x24 | the part in the arena |
| `traps/mirror.png` | 12x48 | the part in the arena |
| `traps/mushroom.png` | 24x24 | the part in the arena |
| `traps/piano.png` | 48x24 | the part in the arena |
| `traps/spikes.png` | 24x12 | the part in the arena (points up) |
| `traps/spring.png` | 24x12 | the part in the arena (points up) |
| `traps/tesla.png` | 12x48 | the part in the arena |
| `traps/whoopee.png` | 24x12 | the part in the arena |
| `turrets/bubble_shot.png` | 10x10 | what it shoots (faces right) |
| `turrets/bubblegun.png` | 24x24 | the part in the arena (faces right) |
| `turrets/cannon.png` | 48x36 | the part in the arena (faces right) |
| `turrets/cannon_ball.png` | 11x11 | what it shoots (faces right) |
| `turrets/catapult.png` | 36x24 | the part in the arena |
| `turrets/chicken.png` | 12x12 | what it shoots (faces right) |
| `turrets/chickengun.png` | 24x24 | the part in the arena (faces right) |
| `turrets/confetti.png` | 24x24 | the part in the arena |
| `turrets/dart.png` | 24x24 | the part in the arena (faces right) |
| `turrets/dart_shot.png` | 13x5 | what it shoots (faces right) |
| `turrets/echo.png` | 36x24 | the part in the arena |
| `turrets/echo_rang.png` | 10x10 | what it shoots (faces right) |
| `turrets/freeze.png` | 24x24 | the part in the arena (faces right) |
| `turrets/gatling.png` | 36x24 | the part in the arena (faces right) |
| `turrets/harpoon.png` | 36x24 | the part in the arena |
| `turrets/hook.png` | 8x8 | what it shoots (faces right) |
| `turrets/ice_shot.png` | 10x8 | what it shoots (faces right) |
| `turrets/laser.png` | 24x36 | the part in the arena (faces right) |
| `turrets/magnet.png` | 12x48 | the part in the arena |
| `turrets/slimegun.png` | 36x24 | the part in the arena (faces right) |
| `turrets/sun.png` | 36x36 | the part in the arena |
| `portals/portal_in.png` | 24x48 | the part in the arena |
| `portals/portal_out.png` | 24x48 | the part in the arena |
| `gadgets/bomb_dispenser.png` | 36x36 | the part in the arena |
| `gadgets/fan.png` | 24x24 | the part in the arena (points up) |
| `gadgets/flag.png` | 24x48 | the part in the arena |
| `gadgets/glider.png` | 36x24 | the part in the arena |
| `gadgets/grapple.png` | 12x48 | the part in the arena |
| `gadgets/net.png` | 72x12 | the part in the arena |
| `gadgets/skates.png` | 24x12 | the part in the arena |
| `gadgets/swap.png` | 24x36 | the part in the arena |
| `gadgets/umbrella.png` | 24x36 | the part in the arena |
| `gadgets/vortex.png` | 48x48 | the part in the arena |
| `gadgets/zip.png` | 12x48 | the part in the arena |
| `gadgets/zip_end.png` | 12x48 | the part in the arena |
| `sabotage/bell.png` | 24x36 | the part in the arena |
| `sabotage/bubble.png` | 24x24 | the part in the arena |
| `sabotage/crate.png` | 24x24 | the part in the arena |
| `sabotage/decoy.png` | 24x48 | only a picture: in the game it is a copy of its owner |
| `sabotage/duck.png` | 24x24 | the part in the arena |
| `sabotage/fog.png` | 24x24 | the part in the arena |
| `sabotage/fogbank.png` | 312x204 | the cloud of the fog machine |
| `sabotage/termites.png` | 24x24 | the part in the arena |
| `ui/bet_chip.png` | 11x11 | bidding |
| `ui/bet_minus.png` | 30x24 | bidding |
| `ui/bet_plus.png` | 30x24 | bidding |
| `ui/card_back.png` | 64x80 | draft card |
| `ui/card_common.png` | 64x80 | draft card |
| `ui/card_epic.png` | 64x80 | draft card |
| `ui/card_legendary.png` | 64x80 | draft card |
| `ui/card_rare.png` | 64x80 | draft card |
| `ui/card_uncommon.png` | 64x80 | draft card |
| `ui/confirm.png` | 32x32 | build button |
| `ui/invalid.png` | 32x32 | build button |
| `ui/map.png` | 32x32 | build button |
| `ui/more.png` | 32x32 | build button |
| `ui/preview_bad.png` | 12x12 | one cell of the build preview |
| `ui/preview_ok.png` | 12x12 | one cell of the build preview |
| `ui/rarity_common.png` | 9x9 | rarity mark |
| `ui/rarity_epic.png` | 9x9 | rarity mark |
| `ui/rarity_legendary.png` | 9x9 | rarity mark |
| `ui/rarity_rare.png` | 9x9 | rarity mark |
| `ui/rarity_uncommon.png` | 9x9 | rarity mark |
| `ui/rotate.png` | 32x32 | build button |
| `ui/slot.png` | 32x32 | inventory slot |
| `ui/slot_selected.png` | 32x32 | inventory slot |
| `icons/airplane.png` | 32x32 | inventory and draft card picture |
| `icons/alarm.png` | 32x32 | inventory and draft card picture |
| `icons/axe.png` | 32x32 | inventory and draft card picture |
| `icons/banana.png` | 32x32 | inventory and draft card picture |
| `icons/barricade.png` | 32x32 | inventory and draft card picture |
| `icons/beam.png` | 32x32 | inventory and draft card picture |
| `icons/bear.png` | 32x32 | inventory and draft card picture |
| `icons/bell.png` | 32x32 | inventory and draft card picture |
| `icons/bigspider.png` | 32x32 | inventory and draft card picture |
| `icons/bomber.png` | 32x32 | inventory and draft card picture |
| `icons/bombs.png` | 32x32 | inventory and draft card picture |
| `icons/bubble.png` | 32x32 | inventory and draft card picture |
| `icons/bubblegun.png` | 32x32 | inventory and draft card picture |
| `icons/bubbles.png` | 32x32 | inventory and draft card picture |
| `icons/bumper.png` | 32x32 | inventory and draft card picture |
| `icons/cannon.png` | 32x32 | inventory and draft card picture |
| `icons/catapult.png` | 32x32 | inventory and draft card picture |
| `icons/chickengun.png` | 32x32 | inventory and draft card picture |
| `icons/cloud.png` | 32x32 | inventory and draft card picture |
| `icons/confetti.png` | 32x32 | inventory and draft card picture |
| `icons/conveyor.png` | 32x32 | inventory and draft card picture |
| `icons/crate.png` | 32x32 | inventory and draft card picture |
| `icons/dart.png` | 32x32 | inventory and draft card picture |
| `icons/decoy.png` | 32x32 | inventory and draft card picture |
| `icons/domino.png` | 32x32 | inventory and draft card picture |
| `icons/double.png` | 32x32 | inventory and draft card picture |
| `icons/drawbridge.png` | 32x32 | inventory and draft card picture |
| `icons/duck.png` | 32x32 | inventory and draft card picture |
| `icons/echo.png` | 32x32 | inventory and draft card picture |
| `icons/elevator.png` | 32x32 | inventory and draft card picture |
| `icons/eye.png` | 32x32 | inventory and draft card picture |
| `icons/fakebox.png` | 32x32 | inventory and draft card picture |
| `icons/fan.png` | 32x32 | inventory and draft card picture |
| `icons/flag.png` | 32x32 | inventory and draft card picture |
| `icons/floater.png` | 32x32 | inventory and draft card picture |
| `icons/fog.png` | 32x32 | inventory and draft card picture |
| `icons/freeze.png` | 32x32 | inventory and draft card picture |
| `icons/gatling.png` | 32x32 | inventory and draft card picture |
| `icons/ghost.png` | 32x32 | inventory and draft card picture |
| `icons/glass.png` | 32x32 | inventory and draft card picture |
| `icons/glider.png` | 32x32 | inventory and draft card picture |
| `icons/glove.png` | 32x32 | inventory and draft card picture |
| `icons/glue.png` | 32x32 | inventory and draft card picture |
| `icons/goblin.png` | 32x32 | inventory and draft card picture |
| `icons/grapple.png` | 32x32 | inventory and draft card picture |
| `icons/guardian.png` | 32x32 | inventory and draft card picture |
| `icons/harpoon.png` | 32x32 | inventory and draft card picture |
| `icons/hornet.png` | 32x32 | inventory and draft card picture |
| `icons/ice.png` | 32x32 | inventory and draft card picture |
| `icons/insurance.png` | 32x32 | inventory and draft card picture |
| `icons/laser.png` | 32x32 | inventory and draft card picture |
| `icons/lava.png` | 32x32 | inventory and draft card picture |
| `icons/magnet.png` | 32x32 | inventory and draft card picture |
| `icons/mirror.png` | 32x32 | inventory and draft card picture |
| `icons/mushroom.png` | 32x32 | inventory and draft card picture |
| `icons/net.png` | 32x32 | inventory and draft card picture |
| `icons/paint.png` | 32x32 | inventory and draft card picture |
| `icons/piano.png` | 32x32 | inventory and draft card picture |
| `icons/portal.png` | 32x32 | inventory and draft card picture |
| `icons/portal_out.png` | 32x32 | inventory and draft card picture |
| `icons/repo.png` | 32x32 | inventory and draft card picture |
| `icons/seed.png` | 32x32 | inventory and draft card picture |
| `icons/seesaw.png` | 32x32 | inventory and draft card picture |
| `icons/skates.png` | 32x32 | inventory and draft card picture |
| `icons/slime.png` | 32x32 | inventory and draft card picture |
| `icons/slimegun.png` | 32x32 | inventory and draft card picture |
| `icons/spider.png` | 32x32 | inventory and draft card picture |
| `icons/spikes.png` | 32x32 | inventory and draft card picture |
| `icons/spring.png` | 32x32 | inventory and draft card picture |
| `icons/stone.png` | 32x32 | inventory and draft card picture |
| `icons/sun.png` | 32x32 | inventory and draft card picture |
| `icons/swap.png` | 32x32 | inventory and draft card picture |
| `icons/tax.png` | 32x32 | inventory and draft card picture |
| `icons/termites.png` | 32x32 | inventory and draft card picture |
| `icons/tesla.png` | 32x32 | inventory and draft card picture |
| `icons/tesla_end.png` | 32x32 | inventory and draft card picture |
| `icons/thief.png` | 32x32 | inventory and draft card picture |
| `icons/trapdoor.png` | 32x32 | inventory and draft card picture |
| `icons/umbrella.png` | 32x32 | inventory and draft card picture |
| `icons/vine.png` | 32x32 | inventory and draft card picture |
| `icons/vortex.png` | 32x32 | inventory and draft card picture |
| `icons/whoopee.png` | 32x32 | inventory and draft card picture |
| `icons/wood.png` | 32x32 | inventory and draft card picture |
| `icons/zip.png` | 32x32 | inventory and draft card picture |
| `icons/zip_end.png` | 32x32 | inventory and draft card picture |
| `icons/zombie.png` | 32x32 | inventory and draft card picture |
