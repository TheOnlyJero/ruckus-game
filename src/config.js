// Game-wide constants. Keep numbers here, not scattered through scenes.
// One game pixel = one art pixel. The canvas is scaled only by WHOLE numbers (see main.js),
// so every pixel on screen is exactly the same size.
export const GAME_WIDTH = 320;
export const GAME_HEIGHT = 180;
export const BG_COLOR = '#bcd6e6';

export const CHARACTER_FRAME = 64;     // stickman frames are 64x64
export const FLOOR_Y = 130;            // top of the floor

export const PLAYER = {
  speed: 80,            // px/s
  jumpSpeed: 250,       // px/s, jump height = jumpSpeed^2 / (2 * gravity)
  gravity: 600,
  bodyW: 14, bodyH: 48, // physics body inside the 64x64 frame
  offsetX: 25, offsetY: 13,
};

export const TOUCH = {
  stickRadius: 24,      // base art is 49x49
  stickTravel: 13,      // how far the knob can move from the centre
  deadzone: 0.25,       // fraction of travel that is ignored
  buttonRadius: 16,     // jump button art is 32x32
  buttonGrab: 10,       // extra px around the button that still counts as a press
};

export const CONTROL_STYLES = ['a', 'b', 'c'];
