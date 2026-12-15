// Stage 1: "Jungle Ground". One fixed screen, flat ground like Final Destination. Pixels in the 480x270 world.
export const STAGE = {
  ground: { x: 30, y: 190, w: 420, h: 80 },        // solid slab; its top is where feet stand
  art: { x: 29, y: 189 },                            // arena art incl. its 1px outline
  fgY: 228,                                          // foreground ferns start here (drawn over the slab's lower part)
  blast: { left: -70, right: 550, top: -110, bottom: 340 },   // past these lines you lose a stock
  spawns: [{ x: 160 }, { x: 320 }],
  respawn: { x: 240, y: 10 },
};
