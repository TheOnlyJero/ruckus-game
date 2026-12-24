// TWINS: two small fighters, one player (src/entities/Twins.js). The second one copies what you do a moment later. Hold guard: he stays where he is (hold it again: he comes back).
// Each has his own damage. One of them goes out: the other fights on alone, faster and angrier (solo). Both out = a stock.
export default {
  id: 'twins',
  name: 'TWINS',
  size: 0.8,
  twins: true,
  stats: { speed: 1.04, jump: 1, weight: 0.84, power: 0.6 },
  solo: { speed: 1.16, jump: 1.04, weight: 0.88, power: 0.92 },
  shape: { d: { headR: 6 } },
};
