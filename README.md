# RUCKUS

A 2D pixel-art multiplayer party game with stickman fighters. Phaser 3, plain JavaScript, no build step.

## Run it
Any static server works, for example `python3 -m http.server` then open http://localhost:8000.
On GitHub Pages it runs straight from the `main` branch.

## Layout
- `index.html`, `style.css`: page shell
- `src/`: game code (`main.js` config, `config.js` constants, `scenes/`)
- `assets/`: sprites used by the game
- `vendor/`: Phaser (vendored so the game has no CDN dependency)
- `tools/character/`: generator for the stickman (`character.py`), master views and part sprites
- `docs/CHARACTER_GUIDE.md`: art rules and how to edit the character

## Rules of the project
Small steps, always playable, mobile and PC both, no systems before they are needed.
