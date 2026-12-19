// Game-wide constants. Keep numbers here, not scattered through scenes.
// One game pixel = one art pixel. The canvas is scaled only by WHOLE numbers (see main.js),
// so every pixel on screen is exactly the same size.
export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 270;
export const BG_COLOR = '#bcd6e6';


// The stickman is drawn live from a rig (src/character), so its size is just a number.
// CHARACTER_SCALE 1 = the full 64px design, 0.7 = about 36 px tall on a 180 px screen.
export const CHARACTER = { scale: 1, frame: 96, feetRow: 85, thick: 1, headMul: 1, cover: 0.5 }; // the original full-size design, untouched. He looks smaller because the game screen is bigger.

// Movement is tuned in "units": 1 unit = the old 320x180 game. UNITS converts to the current size.
export const UNITS = 1.43;
export const PLAYER = {
  walkSpeed: 48 * UNITS,        // px/s at a gentle stick push
  runSpeed: 118 * UNITS,        // px/s at full push
  accel: 560 * UNITS,           // ground acceleration
  brake: 760 * UNITS,           // ground braking when the stick is let go
  airAccel: 300 * UNITS,
  gravity: 640 * UNITS,
  jumpSpeed: 245 * UNITS,       // standing jump: height = v^2 / (2 * gravity) (was 200: a single press was far too low)
  jumpRunBonus: 85 * UNITS,     // extra jump speed at full run speed
  jumpCut: 0.5,                 // releasing the button early keeps this much upward speed
  coyote: 0.09,                 // seconds you can still jump after leaving a ledge
  buffer: 0.1,                  // seconds a jump press is remembered before landing
  bodyW: 10, bodyH: 47,         // physics body (feet at the bottom)
};

export const TOUCH = {
  stickRadius: 24,      // base art is 49x49 (centre pixel 24)
  stickTravel: 20,      // knob travel from the centre; the ring edge is at 24 and the knob is 11 wide, so it pokes out of the ring
  deadzone: 0.25,       // fraction of travel that is ignored
  buttonRadius: 16,     // jump button art is 33x33 (centre pixel 16)
  buttonGrab: 10,       // extra px around the button that still counts as a press
};


// Controls live on their own layer with their own whole-number scale (see input/TouchControls.js)
// UI_CSS_PX = how big one control art pixel should look on screen, in CSS px. Independent of the world zoom.
export const UI_CSS_PX = 2.25;
export const STOCKS = 3;

// Combat. Knockback speed = base + growth x damage %, so the more damaged a fighter is, the further a hit sends them.
export const COMBAT = {
  knockBase: 90 * UNITS, knockGrowth: 3.0 * UNITS, knockQuad: 0.012,      // (knockQuad: above 125% the knockback grows a little faster and faster, so long fights end a bit sooner; below that it is the plain Smash-like line)
  
  stunBase: 0.12, stunPerSpeed: 0.0007,        // seconds of hit-stun = base + speed x this
  parryWindow: 0.2, parryCd: 0.75,            // PARRY trait: a guard tapped this long before the hit lands is a perfect parry; then this long before the window can open again
  comboWindow: 1.3,                           // seconds after a landed hit to keep the chain alive
  comboSpeedUp: 0.05, comboSpeedMin: 0.72,    // each combo hit makes the next punch this much faster (down to the minimum)
  comboDamageUp: 0.1,                         // each combo hit adds this much damage to the next one
  finisherEvery: 5,                           // every 5th hit of a chain is an uppercut finisher
  guardMove: 0.4,                             // walking speed multiplier while guarding
};
