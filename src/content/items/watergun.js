// HYDRO BLASTER: a water gun. Side: hold the button for a stream (cut off after 2 s) that pushes enemies back. Up: hydro boost, a rocket jump. Down: flood splash around the feet.
// Behaviour code: src/items/WaterStream.js, src/scenes/GameScene.js (useSpecial 'wspray' / 'wboost' / 'wsplash'), src/items/bombMoves.js (wgspray / wgboost / wgsplash), src/net/NetSession.js (kind 5), the held-button plumbing (specialHeld) in the pads.
export default {
  id: 'watergun',
  name: 'WATER GUN',
  kind: 'SPECIAL',
  behave: 'watergun',
  moves: { throw: 'wgspray', up: 'wgboost', down: 'wgsplash' },
  pal: { a: '#201c2c', b: '#2d4a6b', c: '#39b1e6', d: '#66341c', e: '#93b8ca', f: '#84dcf4', g: '#f5bd47', h: '#d07834', i: '#fadd73', j: '#263148', k: '#2a7abe', l: '#daf0f6' },
  hand: [
    { ax: 8, ay: 11, rows: [
      '........aaaaaaaa..........',
      '.....aaabcbbbbbba.........',
      '...aadeeefeeeeeeea........',
      '..agdhfccccccfffceaaaa....',
      '.aijjdjcccccccccckjjcca...',
      '.adjjjjjjkkbbbbbbjllllja..',
      '.accffkkkcckllllllllllhha.',
      '.acccckccccklccfflllllhha.',
      '.akkcckkkkklleeeeelllldda.',
      '..akcccccccccfeeiiiiieja..',
      '...ajjkkkkkjkkeegggggeba..',
      '...ajjccchjjjjjjhhhhhjja..',
      '...ajjcccjjjjjjjjjjjjja...',
      '...ajccckaaaaaaaaaaaaa....',
      '...acccka.................',
      '...acccka.................',
      '....akca..................',
      '.....aa...................',
    ] },
  ],
  hold: [2, -1],
  back: [4, 3],
};
