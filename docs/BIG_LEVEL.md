# The big level (Moonlit Ruins, every mode)

A stage with `big: true` in `src/levels/arena.js` is a level 5 screens wide with a scrolling camera. The other maps are still exactly one screen.
`scene.view` = the screen, `scene.arena` = the level, `scene.big` = this kind of level.

| part | file | what it does |
|---|---|---|
| size, damage limit, pillar gates | `src/levels/bigLevel.js` | `LEVEL`, `GATE`, class `Gates` |
| what fills it | `src/levels/ruins.js` | the same seeded generator, filled part by part (600 px each) so no stretch is empty; `PARALLAX` |
| camera | `src/camera/LevelCamera.js` | `CAM`; modes `fixed` (small maps), `follow` (one player per screen), `group` (two on one screen) |
| HUD on its own camera | `src/camera/layers.js` | `scene.add` = world, `scene.uiAdd` = HUD in screen pixels |
| O> arrows | `src/ui/Offscreen.js` | `OFFSCREEN` |

## Numbers to tune
- `LEVEL`: `scale` 5, `onlineScreen` 600 (online level = scale x this, the same for everybody), `boomPct` 300 (blow up), `boomWarn` 240 (percent blinks), `respawnDist` 110.
- `GATE`: `width` 64, `launch` 380 (px/s sideways while knocked back: this fast flies over the gate; lower = more ring-outs).
- `CAM`: `follow` 7, `ahead` 34, `minZoom` 0.75, `groupPad` 90, `zoomSpeed` 4, `touchFloor` 0.31 (touch screens: the floor line sits this far up the screen, clear of the buttons; it holds there at any zoom).
- `OFFSCREEN`: `margin` 10 (how far out of view before the arrow shows), `inset`, `yMin`, `yMax`, `gap`.
- `SPAWN_VIEW` in `Horde.js` 310: online, enemies come in at least this far from a player.

## Rules worth knowing
- The gates only stop you on the way out, at any height. Landed behind the pillars after a launch? You can walk back in.
- Online, only the host runs the fight; each device has its own camera, and only shakes, flashes, freezes and hears what happens near its own picture (`scene.farAway`, `Sfx.ear`).
- Planes and the Big Eye use `scene.zone(x)`: about one screen of the level around their target.
