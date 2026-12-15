// Flat ground arena. Gameplay area is always 480x270 (world x 0..480, ground top y=190);
// the screen can show more than that around it, but that is only decoration.
export const STAGE = {
  groundY: 190,
  blast: { left: -60, right: 540, top: -110, bottom: 340 },   // open stages: past these lines you lose a stock
  spawns: [{ x: 160 }, { x: 320 }],
  respawn: { x: 240, y: 10 },
};

// Stage looks. `walls`: closed room (solid walls + ceiling) instead of open edges.
export const STAGES = {
  chamber: { bg: 'bg_chamber', walls: true },
  volcano: { bg: 'bg_volcano', walls: false },
};
export const DEFAULT_STAGE = 'chamber';
