// Draw a door. Draw another door. Code: src/wild/toys.js
// Picture made by tools/content/import_cc0.py.
export default {
  id: 'chalk',
  name: 'PORTAL CHALK',
  kind: 'SPECIAL',
  pal: { a: '#1a0a24', b: '#b070e0', c: '#f0e8e4', d: '#7c3ca0', e: '#baabba' },
  hand: [
    { ax: 7, ay: 4, rows: [
      '.aaaaaaaaa..............',
      'abbcccccccaaaaaaaaa.....',
      'abbdccccccccccccbcbaa...',
      'abbdcccdddddccccbcbbba..',
      'abbdccddddddddccdcbddba.',
      'abbdeeeeddddddccdcddddda',
      'abedeeeeeeeeeeeededddaa.',
      '.aaaaaaaaaaeeeeededaa...',
      '...........aaaaaaaa.....',
    ] },
  ],
  behave: 'toy',
  hold: [2, 0],
  back: [3, 0],
};
