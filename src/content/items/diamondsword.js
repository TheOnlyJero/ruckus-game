// DIAMOND SWORD (melee only, it cannot be thrown): side = a sweeping swing, up = an upward thrust that lifts him, down = a hop and a plunging crit.
// Code: GameScene.useSpecial ('smelee', 'slift', 'sjump'). rot: the blade turns with his forearm when he swings (Rig.stampItem / stampItemRot).
export default {
  id: 'diamondsword',
  name: 'DIAMOND SWORD',
  kind: 'SPECIAL',
  behave: 'sword',
  moves: { throw: 'swslash', up: 'swthrust', down: 'swplunge' },
  rot: true,
  pal: { o: '#0b3b3f', d: '#1f9a96', c: '#3fd1c6', l: '#9ff5ea', w: '#e9fffb', b: '#6b3d1a', B: '#8f5a2a', k: '#2a1608', g: '#145f63' },
  hand: [
    { ax: 5, ay: 4, rows: [
      '........kkk....................',
      '........kBk....................',
      'kk......kBkooooooooooooooooo...',
      'kBkkkkkkkBklllwlllwlllwlllwlol.',
      'kbbBbBbBkBkccccccccccccccccccco',
      'kBkkkkkkkBkdgdddgdddgdddgdddod.',
      'kk......kBkooooooooooooooooo...',
      '........kBk....................',
      '........kkk....................',
    ] },
  ],
  hold: [0, 0],
  back: [0, 0],
};
