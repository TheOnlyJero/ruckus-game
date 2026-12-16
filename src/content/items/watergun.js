// HYDRO BLASTER: side = hold for a stream (2 s max), up = hydro boost, down = flood splash. Code: src/items/WaterStream.js, GameScene.useSpecial ('wspray' / 'wboost' / 'wsplash'), bombMoves.js, NetSession kind 5. The hand grips the pistol grip (anchor) while it sprays.
export default {
  id: 'watergun',
  name: 'WATER GUN',
  kind: 'SPECIAL',
  behave: 'watergun',
  moves: { throw: 'wgspray', up: 'wgboost', down: 'wgsplash' },
  pal: { o: '#1b2a4a', b: '#2f86c8', B: '#6cd4f3', d: '#1f5a96', w: '#f4fbff', g: '#b9d6e6', t: '#9ee3f5', T: '#d9f7ff', u: '#4aa8d8', y: '#f08a30', Y: '#b8561f', p: '#f6c844', P: '#c28a22', h: '#256fb0' },
  hand: [
    { ax: 6, ay: 12, rows: [
      '......oooooooooooooo........',
      '.....oTwtttttttttttttto.....',
      '.....oTttttttttttttuuto.....',
      '.....ottttttttttttuuuto.....',
      '......oooooooboooooooo......',
      '...ooooooooobBboooooooo.....',
      '..obBBBBBBoobbboowwwwwgooooo',
      '..obBBBBBBbbbbbbwwwwwwwooyyo',
      '..obbbbbbbbbbbbbgggggggooYYo',
      '..oddddddddddddddddddddooooo',
      '...oooooooooodbbooPPPPPPoo..',
      '....obbo....ooopppppppppPo..',
      '....obBbo......oppppppppPo..',
      '....obbbo.......ooooooooo...',
      '....obbbo...................',
      '....obbho...................',
      '.....ooo....................',
    ] },
  ],
  hold: [0, 0],
  back: [6, 4],
  muzzle: [18, -4],              // where the water leaves: the nozzle tip, in sprite pixels from the grip (ax, ay), pointing the way he faces
  grip: 3.5,                     // optional: his hand is drawn again on top of the item within this many pixels of the hand (the gun's handle)
};
