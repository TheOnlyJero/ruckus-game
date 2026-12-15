// RICOCHET YO-YO: a yo-yo on a string. Side: sleep and snapback (it shoots out, sleeps, snaps back; press again to pull it back early). Up: orbital arc over the head. Down: walk the dog along the floor.
// Behaviour code: src/items/YoYo.js, src/scenes/GameScene.js (useSpecial 'ythrow' / 'yup' / 'ydown'), src/items/bombMoves.js (yothrow / youp / yodown), src/net/NetSession.js (kind 4).
export default {
  id: 'yoyo',
  name: 'YO-YO',
  kind: 'SPECIAL',
  behave: 'yoyo',
  moves: { throw: 'yothrow', up: 'youp', down: 'yodown' },
  pal: { a: '#201c2c', b: '#471a1d', c: '#f07a6c', d: '#d6483d', e: '#932e2d', f: '#c78d3c', g: '#f1cb5a', h: '#403742' },
  hand: [
    { ax: 7, ay: 7, rows: [
      '....aaaaaaa...',
      '...abbbbbbba..',
      '..acddddddeda.',
      '.abdefffdddeda',
      'abdefgggfdcbda',
      'abefgghggeddea',
      'adefghhhggddea',
      'adefghhhggddea',
      'adefghhggeddea',
      'abdfgggggddbea',
      '.addegggddebea',
      '..adddeddeeeea',
      '...abddebbeba.',
      '....aaaaaaaa..',
    ] },
  ],
  hold: [0, 0],
  back: [0, 0],
};
