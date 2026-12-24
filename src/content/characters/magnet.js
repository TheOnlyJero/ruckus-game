// MAGNET: while he guards, rivals and things that fly are pulled to him (src/wild/powers.js).
// The look is painted over the skeleton in src/character/SkinFx.js.
export default {
  id: 'magnet',
  name: 'MAGNET',
  tip: ['HOLD THE SHIELD TO PULL', 'PEOPLE AND THROWN THINGS IN'],      // his power in two short lines (the lobby shows it)
  stats: { speed: 0.94, jump: 0.98, weight: 1.12, power: 1 },
  shape: { fx: 'magnet', d: { torsoW: 4.6, headR: 3.4, armW: [3.6, 3.2], legW: [3.6, 3.2] } },
};
