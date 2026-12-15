// Stage 1: "Volcano". One fixed screen, Smash-style. All numbers are pixels in the 480x270 world.
export const STAGE = {
  main: { x: 100, y: 185, w: 280, solidH: 40 },     // the big floating island (solid, art is 56 tall)
  platforms: [                                       // one-way: jump up through, land on top
    { x: 125, y: 123, w: 72 },
    { x: 283, y: 123, w: 72 },
    { x: 204, y: 61, w: 72 },
  ],
  blast: { left: -70, right: 550, top: -110, bottom: 340 },   // past these lines you lose a stock
  spawns: [{ x: 190 }, { x: 290 }],                  // standing spots on the island
  respawn: { x: 240, y: 10 },
};
