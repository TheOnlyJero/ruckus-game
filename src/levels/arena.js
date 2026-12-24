// The arena fills the whole screen (see main.js): the room is built to the game size, at least 480x270.
// Only these numbers are fixed; everything else is worked out from the screen in GameScene.
export const FLOOR_H = 80;          // floor thickness, the ground top sits this far above the bottom of the screen
export const BLAST = 60;            // how far past the edges of an open stage you can go before losing a stock

// Stage looks. `art`: which painter draws a 'painted' stage (levels/desert.js or levels/scorched.js). `cloudTint`: tint for the clouds. `clouds`: drifting low-poly clouds in the sky (only stages that have a sky). `walls`: closed room (solid walls + ceiling) instead of open edges.
// `big`: a level much wider than the screen, with a scrolling camera and pillar gates at the ends (levels/bigLevel.js).
export const STAGES = {
  chamber: { walls: true, look: 'tiles' },                 // white tile room, closed
  desert: { walls: false, look: 'painted', art: 'desert', floorFrac: 0.12, clouds: true },   // open stage, drawn by code at the screen's size (levels/desert.js): walk off a side and you lose a stock. floorFrac: the line you stand on is 12% up from the bottom, so you stand well in front of the horizon (perspective)
  ruins: { walls: false, look: 'ruins', floorH: 56, big: true },      // MOONLIT RUINS: open stage built from a seed (levels/ruins.js): a flat floor plus floating platforms you can jump up to, a moon, pillars, a flag
  scorched: { walls: false, look: 'painted', art: 'scorched', floorFrac: 0.12, clouds: true, cloudTint: 0xffa070 },   // pillars, lava and animated fire under a glowing sky. cloudTint: colour the drifting clouds are multiplied by (omit for white)
};
// (not in the lobby's map list: only SKYFORGE uses it. floorFrac keeps the islands above the touch buttons)
STAGES.skyforge = { walls: false, look: 'skyforge', floorFrac: 0.31, big: true };      // (big: the camera follows. How wide it is comes from the map: skyforge/rules.js)
STAGES.wild = { walls: false, look: 'wild', floorH: 74 };      // WILD: a new made-up world every match (src/wild/world.js)
export const DEFAULT_STAGE = 'chamber';
