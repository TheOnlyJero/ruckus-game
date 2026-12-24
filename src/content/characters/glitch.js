// GLITCH: he lags on purpose. Hit him and now and then he is suddenly back where he was a moment ago (src/wild/powers.js).
// The look is painted over the skeleton in src/character/SkinFx.js.
export default {
  id: 'glitch',
  name: 'GLITCH',
  tip: ['A BIG HIT LAGS HIM BACK', 'TO WHERE HE JUST WAS'],      // his power in two short lines (the lobby shows it)
  stats: { speed: 1.08, jump: 1, weight: 0.88, power: 0.95 },
  shape: { fx: 'glitch' },
};
