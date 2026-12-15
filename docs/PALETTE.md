# RUCKUS palette rules

## On-screen controls (joystick, buttons, any future touch UI)
Use ONLY these 7 colours. No other colour, no gradients, no anti-aliasing.

| Name | Hex | Used for |
|---|---|---|
| white | `#f4f6fa` | arrows, highlights, the jump arrow |
| light | `#d9dde6` | outer rings, light band of the knob |
| midLight | `#b4b9c7` | shaded band of the knob |
| mid | `#8a90a3` | knob rim, pressed-button ring |
| dark | `#4a4f63` | inner ring |
| deep | `#2a2d3c` | base fill, button fill |
| ink | `#16171f` | darkest colour, title text |

Rules
1. Outlines are 2 px thick.
2. Shading is flat bands, lit from the top-left. No gradients, no dither.
3. Transparency is done in the game (sprite alpha), never baked into the art.
4. Art uses odd sizes so there is a true centre pixel (stick 49, knob 23, button 33).
5. Add a new control by drawing it in `tools/ui/make_ui.py` with these colours, then run the script. Never paint over the PNGs by hand.
6. The code names are in `src/palette.js`; the art uses the same values in `tools/ui/make_ui.py`.

## Stickman (separate from the controls)
Near limbs `#0c0c0c`, far limbs `#4e4e4e`. See `CHARACTER_GUIDE.md`.

## Level and background
Not locked yet. Current placeholders: sky `#bcd6e6`, ground `#5b6b7a`, edge `#3b4753`.

## Controls vs world size (done)

The controls are drawn on their own transparent canvas over the game (`src/input/TouchControls.js`), not inside the world.
Each control art pixel is a whole number of **device** pixels (`UI_CSS_PX` in `config.js`, about 2.25 CSS px), so the controls
look the same size and stay pixel-perfect however the world is zoomed.
