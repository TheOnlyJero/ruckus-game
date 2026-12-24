// THE LIST OF EXTRA CONTENT. To add a hat, an item or a character: put its file in the matching folder here and add ONE import line + ONE list entry below.
// Full guide: docs/ADDING_CONTENT.md. Start from the files in src/content/_templates/. Then run:  node tools/check_content.mjs
// (The original hats / items / characters are made by the tools in tools/ and live in src/cosmetics, src/items and src/character; the lists here are added after them.)

// --- hats ---
// import wizard from './hats/wizard.js';
import knight from './hats/knight.js';
import sleepycat from './hats/sleepycat.js';
export const EXTRA_HATS = [
  // wizard,
  knight,
  sleepycat,
];

// --- items ---
// import shuriken from './items/shuriken.js';
import yoyo from './items/yoyo.js';
import watergun from './items/watergun.js';
import diamondsword from './items/diamondsword.js';
import revdoor from './items/revdoor.js';
import fishingrod from './items/fishingrod.js';
import paintbrush from './items/paintbrush.js';
import junk from './items/junk.js';
import chicken from './items/chicken.js';
import holejar from './items/holejar.js';
import button from './items/button.js';
import vending from './items/vending.js';
import chalk from './items/chalk.js';
import noodle from './items/noodle.js';
export const EXTRA_ITEMS = [
  // shuriken,
  yoyo,
  watergun,
  diamondsword,
  revdoor,
  fishingrod,
  paintbrush,
  junk,
  chicken,
  holejar,
  button,
  vending,
  chalk,
  noodle,
];

// --- characters ---
import angel from './characters/angel.js';
import ink from './characters/ink.js';
import twins from './characters/twins.js';
import crayon from './characters/crayon.js';
import glitch from './characters/glitch.js';
import magnet from './characters/magnet.js';
import fridge from './characters/fridge.js';
import frogking from './characters/frogking.js';
export const EXTRA_CHARACTERS = [
  angel,
  ink,
  twins,
  crayon,
  glitch,
  magnet,
  fridge,
  frogking,
];
