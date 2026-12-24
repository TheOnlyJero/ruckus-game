// The fishing rod, but dinner. Same code: src/items/FishHook.js
// Drawn by tools/content/make_toys.py (change it there, or paint over the rows here).
export default {
  id: 'noodle',
  name: 'GRAPPLING NOODLE',
  kind: 'SPECIAL',
  pal: { a: '#3d222a', b: '#ce9467', c: '#b4643a', d: '#eb866a', e: '#a4303c', f: '#fff1bd', g: '#fff2bc', h: '#e8a066', i: '#fff0d8', j: '#e0503e', k: '#8b2943', l: '#ffd872', m: '#ffe08c', n: '#7c3c34', o: '#fff0cf', p: '#d8b8b0', q: '#d99a44', r: '#b17648', s: '#38202a', t: '#6e323d', u: '#964f41', v: '#f08878' },
  hand: [
    { ax: 5, ay: 5, rows: [
      '........................................aaaa...',
      '.aaaaaaaaa...........aaaaa...........aaabbbca..',
      'addddddddea........aaffffgaa........affbhhccca.',
      'adiijjiijkaa......affllllgfga.......amchhccccna',
      'aojjiijjipfgaaaaaafllqrrrllgga.....afqchcscscta',
      'adjjjjjjjelgfffffflqrraaaqrlggaa.aafllcccccccta',
      'aekkkkkkkkrlllglllqraa...aaqlgfgafflqrucvssvnta',
      '.aaaaaaaaaaqrrlqrrra.......aqllgfllqraaccccnta.',
      '...........aaaqraaa.........aqrllqrra..anttta..',
      '..............aa.............aaqrraa....aaaa...',
      '...............................aaa.............',
    ] },
  ],
  behave: 'rod',
  rot: true,
  baseRot: 0,
  backScale: 0.72,
  hudScale: 0.7,
  tip: 38,
};
