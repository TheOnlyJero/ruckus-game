// Makes up a new weapon every life (src/wild/junk.js). Online it is a plain flying bin
// Real CC0 art, put here by tools/content/import_cc0.py.
export default {
  id: 'junk',
  name: 'JUNK-O-MATIC',
  kind: 'SPECIAL',
  pal: { a: '#2e1a1e', b: '#f4e49b', c: '#bc7533', d: '#9a6d47', e: '#d59e4e', f: '#894c1b', g: '#b3a178', h: '#ffface', i: '#573112' },
  hand: [
    { ax: 13, ay: 10, rows: [
      '.......aaaaaaaaaaaaaaa....',
      '....aaaaaaaaaaaaaaaaaaa...',
      '...aaabccccccccccbbdddaa..',
      '..aabbccccccceccbbdddddaa.',
      '..abfccccfccceeeggdffffdaa',
      '.aagcccchbbbgfccggdffffdaa',
      '.aagccchbbbbbfccggdffffdaa',
      'aaagccchbiibbfccggdffffdaa',
      'aahbbbbbbiihbbbbbhggggggga',
      'aahbbbbbbiibbbbbbhggggggga',
      'aaagfffbbbbbbfffggdfffddaa',
      'aaagffffbbbbffffggdfffdda.',
      '..agcccffffffcccggdfffdaa.',
      '..aacccccfccccccggdfffda..',
      '..aagfcccfccccfcggdfffda..',
    ] },
  ],
  behave: 'boomerang',
  hold: [0, 0],
  back: [2, 0],
};
