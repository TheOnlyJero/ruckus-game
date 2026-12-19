// ANGEL: a plain stickman with feathered wings. One extra jump in the air (a flap), wing attacks (slap, sweep, rise, dive) and the guard wraps the wings round its front.
// A little light and a little weaker than the stick, to pay for the double jump (see MOVESETS.angel in src/combat/moves.js, wings in src/character/Rig.js and Fighter.wingLook).
export default {
  id: 'angel',
  name: 'ANGEL',
  stats: { speed: 1, jump: 0.96, weight: 0.88, power: 0.92 },
  moveset: 'angel',
  wings: true,
  airJumps: 1,
  float: true,      // hovers when he stands (the idle pose floats a little above the ground)
};
