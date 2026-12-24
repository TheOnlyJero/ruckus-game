// INK: a living blot of ink. Stick down + hit (or run + hit) melts him into a PUDDLE that slides along the floor under everything high (moves.js i_puddle, Fighter.setPuddle).
// A hit he lands leaves a spot of ink on the floor; only he runs faster on it (src/items/Paint.js, mode 'ink'). He pays for it: very light, he flies far.
// The look (drips, the melting legs, the wet shine) is shape.ink in src/character/Rig.js.
export default {
  id: 'ink',
  name: 'INK',
  stats: { speed: 1, jump: 1, weight: 0.82, power: 1.02 },
  moveset: 'ink',
  shape: { ink: true, d: { torsoW: 6.4, neckW: 4.4, headR: 5.2, legW: [5.2, 4.6], armW: [4, 3.6] }, fist: 2.7 },
};
