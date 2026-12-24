// CRAYON: he draws. His jumps leave a wax line; jump over somebody and the shape closes round them and comes alive (src/wild/wax.js).
// The look is painted over the skeleton in src/character/SkinFx.js.
export default {
  id: 'crayon',
  name: 'CRAYON',
  tip: ['JUMP OVER SOMEONE TO TRAP THEM', 'IN A DRAWING THAT COMES ALIVE'],      // his power in two short lines (the lobby shows it)
  stats: { speed: 1.02, jump: 1, weight: 0.95, power: 0.97 },
  shape: { fx: 'crayon', d: { torsoW: 6.2, neckW: 4.6, legW: [3.6, 3.2], armW: [3.4, 3.0], headR: 2.2 } },
};
