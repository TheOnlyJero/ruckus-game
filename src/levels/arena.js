// The arena fills the whole screen (see main.js): the room is built to the game size, at least 480x270.
// Only these numbers are fixed; everything else is worked out from the screen in GameScene.
export const FLOOR_H = 80;          // floor thickness, the ground top sits this far above the bottom of the screen
export const BLAST = 60;            // how far past the edges of an open stage you can go before losing a stock

// Stage looks. `clouds`: drifting low-poly clouds in the sky (only stages that have a sky). `walls`: closed room (solid walls + ceiling) instead of open edges.
export const STAGES = {
  chamber: { walls: true, look: 'tiles' },                 // white tile room, closed
  desert: { walls: false, look: 'painted', floorFrac: 0.12, clouds: true },   // open stage, drawn by code at the screen's size (levels/desert.js): walk off a side and you lose a stock. floorFrac: the line you stand on is 12% up from the bottom, so you stand well in front of the horizon (perspective)
};
export const DEFAULT_STAGE = 'chamber';
