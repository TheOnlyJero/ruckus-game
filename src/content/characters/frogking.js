// TINY KING: the king is tiny, the frog is not. Huge jumps, and landing on somebody squashes him (src/wild/powers.js).
// The look is painted over the skeleton in src/character/SkinFx.js.
export default {
  id: 'frogking',
  name: 'TINY KING',
  tip: ['LAND ON HEADS', 'TO SQUISH AND BOUNCE'],      // his power in two short lines (the lobby shows it)
  stats: { speed: 0.98, jump: 1.22, weight: 1.02, power: 0.96 },
  shape: { fx: 'frogking' },
};
