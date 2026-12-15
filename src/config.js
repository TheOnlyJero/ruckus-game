// Game-wide constants. Keep numbers here, not scattered through scenes.
// One game pixel = one art pixel. The canvas is scaled only by WHOLE numbers (see main.js),
// so every pixel on screen is exactly the same size.
export const GAME_WIDTH = 320;
export const GAME_HEIGHT = 180;
export const BG_COLOR = '#bcd6e6';

export const FLOOR_Y = 130;            // top of the floor

// The stickman is drawn live from a rig (src/character), so its size is just a number.
// CHARACTER_SCALE 1 = the full 64px design, 0.7 = about 36 px tall on a 180 px screen.
export const CHARACTER = { scale: 0.7, frame: 48, feetRow: 45, thick: 1.15, headMul: 1.1, cover: 0.3 }; // a faithful shrink of the full-size design: cover keeps thin limbs from vanishing, head is drawn as a clean round disc

export const PLAYER = {
  walkSpeed: 48,        // px/s at a gentle stick push
  runSpeed: 118,        // px/s at full push
  accel: 560,           // ground acceleration
  brake: 760,           // ground braking when the stick is let go
  airAccel: 300,
  gravity: 640,
  jumpSpeed: 200,       // standing jump: height = v^2 / (2 * gravity)
  jumpRunBonus: 85,     // extra jump speed at full run speed
  jumpCut: 0.5,         // releasing the button early keeps this much upward speed
  coyote: 0.09,         // seconds you can still jump after leaving a ledge
  buffer: 0.1,          // seconds a jump press is remembered before landing
  bodyW: 8, bodyH: 33,  // physics body (feet at the bottom)
};

export const TOUCH = {
  stickRadius: 24,      // base art is 49x49 (centre pixel 24)
  stickTravel: 20,      // knob travel from the centre; the ring edge is at 24 and the knob is 11 wide, so it pokes out of the ring
  deadzone: 0.25,       // fraction of travel that is ignored
  buttonRadius: 16,     // jump button art is 33x33 (centre pixel 16)
  buttonGrab: 10,       // extra px around the button that still counts as a press
};

