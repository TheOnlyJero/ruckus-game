// THE LIST OF EXTRA CONTENT. To add a hat, an item or a character: put its file in the matching folder here and add ONE import line + ONE list entry below.
// Full guide: docs/ADDING_CONTENT.md. Start from the files in src/content/_templates/. Then run:  node tools/check_content.mjs
// (The original hats / items / characters are made by the tools in tools/ and live in src/cosmetics, src/items and src/character; the lists here are added after them.)

// --- hats ---
// import wizard from './hats/wizard.js';
export const EXTRA_HATS = [
  // wizard,
];

// --- items ---
// import shuriken from './items/shuriken.js';
import yoyo from './items/yoyo.js';
import watergun from './items/watergun.js';
import diamondsword from './items/diamondsword.js';
import revdoor from './items/revdoor.js';
export const EXTRA_ITEMS = [
  // shuriken,
  yoyo,
  watergun,
  diamondsword,
  revdoor,
];

// --- characters ---
// import ninja from './characters/ninja.js';
export const EXTRA_CHARACTERS = [
  // ninja,
];
