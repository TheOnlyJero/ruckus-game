# RUCKUS Stickman: character guide

Source of truth: `character.py`. Everything (views, parts, sheet) is generated from the `PARAMS` dict at the top. Change a number, run `python3 character.py`, and all assets regenerate in the same style. Never hand-edit the PNGs.

## Files
| File | What it is |
|---|---|
| `views/tpose_front.png`, `tpose_side.png`, `tpose_back.png` | Master T-pose references, 64x64, transparent |
| `parts/*.png` + `parts/parts.json` | Every limb as a separate sprite with its pivot |
| `parts_sheet.png` | Labelled overview of all parts (red ring = pivot) |
| `character.py` | Generator and parameters |

## The design rules (do not break these)
1. **Solid black, rounded.** Limbs are round-capped capsules, the head is a filled circle. No outlines, no feet, no hands: fists are just the round end of the forearm.
2. **Two tones only.** Near limbs `#0C0C0C`, far limbs `#4E4E4E`. The far limb is always behind and slightly thinner.
3. **Frame:** 64x64, centre x = 32, feet at y = 60 (feet touch the bottom row region), transparent background.
4. **Proportions (px):** head 10, body (shoulder to hip, plus neck) about 22, legs 20, arm 14.6 (shoulder to fist centre).
5. **Thickness:** torso 5.4, near leg 4.0, far leg 3.6, near arm 3.4, far arm 3.0. Limbs are always thinner than the torso.
6. **Head sits low,** right on the shoulders, with only a short neck (3.5 px).
7. **Anti-aliasing is never used.** The generator draws at 8x, averages down and thresholds at 50%. Keep that method so new art matches.

## Editing the character
- **Change a limb length or thickness:** edit it in `PARAMS` (`arm_len`, `leg_len`, `leg_w`, ...), run the script, check `views/`.
- **Change colours:** edit `near` and `far`.
- **Taller or shorter:** scale `head_cy`, `shoulder_y`, `hip_y` together, keep `feet_y` fixed so the feet stay on the baseline.
- **Always re-check** all three views after any change. The side view shares the head and torso numbers with the front view.

## Using the parts for rigging and animation
Each part sprite is stored upright. `parts.json` gives its size and its **pivot** (the centre of the end cap that attaches to the body). In Phaser, set the part's origin to `pivot / size` and attach it to its parent joint:

| Part | Attaches to | Rotates around |
|---|---|---|
| `torso` | root (hip) | top of torso |
| `neck` | top of torso | bottom of neck |
| `head` | top of neck | head centre |
| `shoulder_bar_front` | top of torso | its centre (front view only) |
| `upper_arm_*` | shoulder | its pivot |
| `forearm_*` | end of upper arm | its pivot (elbow) |
| `thigh_*` | hip | its pivot |
| `shin_*` | end of thigh | its pivot (knee) |

Rules for animating:
- Parts drawn **far** (gray) go behind the torso. Parts drawn **near** (black) go in front.
- Draw order, back to front: far leg, far arm, near leg, torso, near arm, neck, head.
- Rotate parts in Phaser with `setAngle`; do not redraw frames by hand. Pixel-art rotation gets ragged at small angles, so for idle, breathing and walk cycles it is usually cleaner to **re-render each frame with the generator** (move joints in code), the way the breathing idle was made.
- Limb lengths never change during an animation. If a limb looks longer or shorter, a joint was moved, not the limb.

## Workflow for new poses
1. Pick the view (front / side).
2. Write the pose as joint positions or angles in code (see `render_view`).
3. Render at 8x, downscale, threshold, same as the existing views.
4. Check at 1x on a plain background that the silhouette still reads as the same character.
5. Add the frames to the sprite sheet and note the frame size and delay in the docs.
