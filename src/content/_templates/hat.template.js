// A NEW HAT. Copy this file to src/content/hats/<id>.js, draw it, then add it to src/content/index.js (one import, one list entry).
// Draw on the game's pixel grid: the stickman's head is a circle 10 pixels wide, 1 hat pixel = 1 game pixel. Facing RIGHT.
// rows = one string per pixel row, '.' = clear, any other character = a colour from `pal`. Rows may have different lengths (the short ones are padded).
// ax, ay = the pixel of your drawing that sits on the CENTRE of the head (a hat on top has its anchor near the bottom of the drawing, or even a little BELOW it: that is where the head is).
// You only HAVE to draw `side`. Views you leave out (qf = front 3/4, front, qb = back 3/4, back) show the side view, which is fine for a first version.
export default {
  id: 'example',                 // lower case, no spaces, never change it later (it is what players have saved)
  name: 'EXAMPLE HAT',           // what the lobby shows (capital letters)
  rarity: 'COMMON',              // COMMON | RARE | EPIC | LEGENDARY (only changes the colour of the name)
  pal: { a: '#101018', b: '#c03030', c: '#f0d040' },
  views: {
    side: {
      ax: 5, ay: 7,
      rows: [
        '..aaaa..',
        '.abbbba.',
        'abbbbbba',
        'accccccc',
        '.aaaaaa.',
      ],
    },
    // front: { ax: .., ay: .., rows: [...] },   // optional extra views
  },
};
