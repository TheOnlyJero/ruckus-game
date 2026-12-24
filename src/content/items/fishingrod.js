// Drawn by tools/content/make_new.py (change it there, or paint over the rows here).
export default {
  id: 'fishingrod',
  name: 'FISHING ROD',
  kind: 'SPECIAL',
  behave: 'rod',
  pal: { a: '#2a1624', b: '#f0c078', c: '#f4bc3c', d: '#b6c0d6', e: '#e04850', f: '#c8844c', g: '#8e5236', h: '#7e8aac' },
  hand: [
    { ax: 6, ay: 2, rows: [
      'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.',
      'abbbabbbbacdeefffffbbffffffeefffffffbbfffffffda',
      'agggaggggachggggggggggggggggaaaaaaaaadaaaaaaaa.',
      'aaaaaaaaaaaaaaaaaaaaaaaaadaaa........a.........',
      '...........abdddha.......a.....................',
      '...........addcdhaaa...........................',
      '...........adddhhaea...........................',
      '............ahhhaaaa...........................',
      '.............aaa...............................',
    ] },
  ],
  rot: true,                     // held along the forearm (Rig.stampItem)
  baseRot: 0,
  backScale: 0.72,

  tip: 40,                       // the end of the rod, in pixels from the grip: the line starts there (FishHook.js)
};
