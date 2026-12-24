// FRIDGE: a stickman who wears a fridge. Heavy, slow, and his hits leave you chilled (src/wild/powers.js).
// The look is painted over the skeleton in src/character/SkinFx.js.
export default {
  id: 'fridge',
  name: 'FRIDGE',
  tip: ['HIS PUNCHES MAKE', 'THE FLOOR ICY FOR YOU'],      // his power in two short lines (the lobby shows it)
  stats: { speed: 0.88, jump: 0.92, weight: 1.28, power: 1.08 },
  shape: { fx: 'fridge', d: { armW: [3.6, 3.2], legW: [3.8, 3.4] }, fist: 2.6 },
};
