# RUCKUS

A 2D pixel-art multiplayer party game with stickman fighters. Phaser 3, plain JavaScript, no build step.

## Run it
Any static server works, for example `python3 -m http.server` then open http://localhost:8000.
On GitHub Pages it runs straight from the `main` branch.

## Controls
- Touch: floating joystick on the left half, jump button on the right (multi-touch). Tap the small number in the top-right corner to switch between the 3 joystick styles.
- PC: arrows or A/D to move (hold to go from walk to run), Space / W / Up to jump.
- Gentle stick push = walk, full push = run. Jumping while running goes higher and uses a different pose.

## Layout
- `index.html`, `style.css`: page shell
- `src/`: game code (`main.js` setup, `config.js` constants, `scenes/`, `entities/`, `input/`)
- `src/character/`: the live stickman rig, poses and animator (see `docs/ANIMATION.md`)
- `tools/pose-lab.html`: preview every pose
- `src/levels/arena.js`: the stage (platforms, blast zones, spawns)
- `src/levels/desert.js`: draws the desert stage at runtime, sized to the screen (uses `vendor/pixel.js`). `node tools/world/preview_desert.mjs` renders previews to /tmp. Play it with `?stage=desert` (open stage: walk off a side and you lose a stock).
- `src/levels/scorched.js`: the scorched plaza (pillars, lava, animated fire), drawn at runtime like the desert. Play it with `?stage=scorched`. The fire is redrawn ~12x a second onto its own layer.
- Clouds can be tinted per stage: set `cloudTint: 0xRRGGBB` on the stage in `src/levels/arena.js` (the sprites are multiplied by it), or call `scene.clouds.setTint(0xRRGGBB)` at runtime (`null` clears it).
- `tools/world/make_clouds.js`: generates the low-poly cloud sprites into `assets/world/clouds/` (drawn by `src/levels/clouds.js` on stages with `clouds: true`, desert only for now).
- `tools/world/make_background.py`: draws the white chamber tile and the shaded floor tile
- `tools/ui/make_ui.py`: draws every control sprite pixel by pixel (edit and rerun)
- `assets/`: sprites used by the game
- `vendor/`: Phaser (vendored so the game has no CDN dependency)
- `tools/character/`: generator for the stickman (`character.py`), master views and part sprites
- `docs/CHARACTER_GUIDE.md`: art rules and how to edit the character

## Rules of the project
Small steps, always playable, mobile and PC both, no systems before they are needed.

## Pixel rules
The game is 480x270 and is scaled only by whole numbers of SCREEN pixels (on a 3x phone that is 1.33 CSS px per game pixel), so every pixel is the same size. Never scale sprites by fractions. Place everything on whole pixels.
