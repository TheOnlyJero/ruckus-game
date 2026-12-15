# RUCKUS

A 2D pixel-art multiplayer party game with stickman fighters. Phaser 3, plain JavaScript, no build step.

## Run it
Any static server works, for example `python3 -m http.server` then open http://localhost:8000.
On GitHub Pages it runs straight from the `main` branch.

## Controls
- Touch: floating joystick on the left half, jump button on the right (multi-touch). Tap the small number in the top-right corner to switch between the 3 joystick styles.
- PC: arrows or A/D to move, Space / W / Up to jump.

## Layout
- `index.html`, `style.css`: page shell
- `src/`: game code (`main.js` setup, `config.js` constants, `scenes/`, `entities/`, `input/`)
- `tools/ui/make_ui.py`: draws every control sprite pixel by pixel (edit and rerun)
- `assets/`: sprites used by the game
- `vendor/`: Phaser (vendored so the game has no CDN dependency)
- `tools/character/`: generator for the stickman (`character.py`), master views and part sprites
- `docs/CHARACTER_GUIDE.md`: art rules and how to edit the character

## Rules of the project
Small steps, always playable, mobile and PC both, no systems before they are needed.

## Pixel rules
The game is 320x180 and is scaled only by whole numbers (2x, 3x...), so every pixel is the same size. Never scale sprites by fractions. Place everything on whole pixels.
