// A NEW ITEM (the special button). Copy this file to src/content/items/<id>.js, draw it, then add it to src/content/index.js.
// An item is a picture plus the behaviour it borrows. `behave` says how it plays:
//   'bomb'      : thrown, goes off after a fuse, a mine when dropped, a blast jump when you press up (the explosion hurts)
//   'molotov'   : a bottle that shatters into a patch of fire, a fire jump, a smash at the feet
//   'boomerang' : flies out and comes back, hits twice, you cannot throw again until you catch it
// So a new item that is "only" new art is just this file. NEW BEHAVIOUR (a new kind of projectile) needs code: see docs/ADDING_CONTENT.md, "Adding a new behaviour".
// Drawing: 1 pixel = 1 game pixel. Rows: '.' = clear, any other character = a colour of `pal`. Same palette letters in every frame.
export default {
  id: 'example',                 // lower case, never changed later
  name: 'EXAMPLE',               // what the lobby shows
  kind: 'SPECIAL',               // the small label under the name
  behave: 'bomb',                // bomb | molotov | boomerang
  pal: { a: '#1a0032', b: '#e0e0e0', c: '#5e6e8f' },
  // the frames held in his hand (give 2 or more for a flicker). ax, ay = the pixel of the picture that is the centre of the item
  hand: [
    { ax: 4, ay: 4, rows: [
      '..aaa..',
      '.abbba.',
      'abbcbba',
      '.abbba.',
      '..aaa..',
    ] },
  ],
  hold: [0, 0],                  // where the picture sits in his hand: [dx, dy] from the hand
  back: [0, 0],                  // optional: [back, up] pixels to move it when it is carried on his back (long items need it so they show)
  // backFlip: true,             // optional: carried the other way round on the back
  // moves: { throw: 'bombthrow', up: 'bombblast', down: 'bombdrop' },   // optional: own move names (see src/items/bombMoves.js); the default is the `behave` ones
};
