// DIAMOND SWORD: the exact vanilla Minecraft one (an easter egg). Melee only, it cannot be thrown: side = a sweeping swing, up = an upward thrust that lifts him, down = a hop and a plunging crit.
// Code: GameScene.useSpecial ('smelee', 'slift', 'sjump'). rot: the blade turns with his forearm (Rig.stampItem / stampItemRot); baseRot = which way the blade points in the picture (up-right = -45 degrees).
export default {
  id: 'diamondsword',
  name: 'DIAMOND SWORD',
  kind: 'SPECIAL',
  behave: 'sword',
  moves: { throw: 'swslash', up: 'swthrust', down: 'swplunge' },
  rot: true,
  handScale: 1.5,      // the 16 px picture is drawn at double size so it matches the fighter (and rotates into clean blocks)
  backScale: 1.5,
  baseRot: -Math.PI / 4,
  pal: { a: '#0e3f36', b: '#082520', c: '#33ebcb', d: '#a4fdf0', e: '#2bc7ac', f: '#156355', g: '#1e8a77', h: '#493615', i: '#684e1e', j: '#281e0b', k: '#896727' },
  hand: [
    { ax: 3, ay: 12, rows: [
      '.............aaa',
      '............addb',
      '...........adedb',
      '..........adedb.',
      '.........adecb..',
      '........adecb...',
      '..aa...acecb....',
      '..afa.acecb.....',
      '...agbcgcb......',
      '...aggfcb.......',
      '....afab........',
      '...hibaab.......',
      '..hkj.bbab......',
      'aaij....bb......',
      'afb.............',
      'bbb.............',
    ] },
  ],
  hold: [0, 0],
  back: [0, 0],
};
