# RUCKUS animation system

The stickman is **drawn live every frame** from a rig, not played from a sprite sheet. That is what keeps every
transition smooth: poses are just numbers, so the game can blend any two of them.

## Files
- `src/character/Rig.js`: body measurements, joint solver (feet are locked to the ground), and the pixel renderer
- `src/character/Poses.js`: idle, walk, run, crouch and the air poses
- `src/character/StickmanAnimator.js`: turns speed / vertical speed / on-ground into a blended pose
- `tools/pose-lab.html`: open it in a browser to see every pose in a strip (works on the live site too: `/tools/pose-lab.html`)

## Rules
1. **Never snap.** Every change (idle, walk, run, jump, land) goes through `approach()` or a blend weight.
2. **Speed decides the look.** Gait blend = walk (slow) to run (fast), continuous. Leg cycle speed follows ground speed.
3. **Jumps depend on speed.** Standing: simple jump. Running: higher jump (`jumpRunBonus`) and the running-leap poses.
   The two looks are blended by how fast he is moving, and the look is kept through the air.
4. **Landing absorbs.** A crouch fades in on landing, bigger for harder falls, smaller when running.
5. **Pixel look.** Limbs are drawn at 6x, averaged, and kept when 50% covered. No anti-aliasing, whole pixels only.
6. **Original pixels, never redrawn smaller.** He is always drawn at the full 64 px design (`CHARACTER.scale = 1`). To make him look smaller, make the game screen bigger (`GAME_WIDTH/HEIGHT` in `src/config.js`) and re-tune speeds with `UNITS`.
7. **New move = new pose recipe** in `Poses.js` (plain numbers), then blend it in the animator. Check it in the pose lab first.

## Angles
Measured from "straight down", positive toward the way he faces. Arms: about 2.4 = up. Knee bend only folds backward.
