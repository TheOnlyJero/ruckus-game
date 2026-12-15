// RUCKUS control palette. The on-screen controls may ONLY use these 7 colours.
// (Same values as tools/ui/make_ui.py. If you change one, change both and re-run the script.)
export const CONTROL_PALETTE = {
  white:  0xf4f6fa,   // arrows, highlights, button arrow
  light:  0xd9dde6,   // outer rings, knob light band
  midLight: 0xb4b9c7, // knob shade band
  mid:    0x8a90a3,   // knob rim, pressed-button ring
  dark:   0x4a4f63,   // inner ring
  deep:   0x2a2d3c,   // base fill, button fill
  ink:    0x16171f,   // darkest: title text
};
