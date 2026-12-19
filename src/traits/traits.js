/**
 * TRAITS: choices that change HOW a fighter fights (picked in the lobby, saved per player, sent online with the rest of the loadout).
 * A category is one slot (for now only SHIELD); each option has an id, a name and a short text for the traits screen.
 * To add an option: put it in `options` and read it where it matters (the shield: Fighter.receive, GameScene.resolve). To add a category: add it here, and the lobby lists it by itself.
 */
export const TRAIT_CATEGORIES = [
  {
    id: 'shield', name: 'SHIELD', blurb: 'WHAT HAPPENS WHEN YOU HOLD GUARD.',
    options: [
      { id: 'normal', name: 'NORMAL', col: [205, 185, 255], text: 'THE PLAIN SHIELD. HOLD GUARD TO BLOCK WHAT YOU FACE. NO DAMAGE, ONLY A SMALL SHOVE.', tips: ['HOLD TO BLOCK', 'SAFE AND STEADY'] },
      { id: 'parry', name: 'PARRY', col: [90, 240, 255], text: 'TAP GUARD JUST BEFORE A HIT LANDS: NO DAMAGE AND A HUGE COUNTER HIT BACK.', tips: ['TAP AT THE RIGHT MOMENT', 'SHORT WAIT BETWEEN TRIES', 'HOLDING BLOCKS LIKE NORMAL'] },
      { id: 'bubble', name: 'BUBBLE', col: [120, 200, 255], text: 'A BUBBLE THAT BLOCKS FROM EVERY SIDE, EVEN BEHIND. IT POPS AFTER 3 HITS.', tips: ['POPPED: NO GUARD FOR 5 SECONDS', 'GROWS BACK ONE HIT AT A TIME'] },
      { id: 'roll', name: 'ROLL', col: [255, 211, 74], text: 'GUARD WHILE MOVING TO ROLL THROUGH A HIT. STAND STILL AND IT BLOCKS LIKE NORMAL.', tips: ['SAFE FOR A SPLIT SECOND', 'ABOUT 1 SECOND BETWEEN ROLLS'] },
      { id: 'thorns', name: 'THORNS', col: [107, 227, 107], text: 'BLOCKED ATTACKERS GET HURT: 5% AND A SHOVE THAT BREAKS THEIR COMBO.', tips: ['PUNISHES BUTTON MASHERS', 'ONLY WORKS ON BLOCKED HITS'] },
    ],
  },
];
export const TRAIT_DEFAULTS = Object.fromEntries(TRAIT_CATEGORIES.map((c) => [c.id, c.options[0].id]));
export const traitCategory = (cat) => TRAIT_CATEGORIES.find((c) => c.id === cat) || null;
export const validTrait = (cat, id) => { const c = traitCategory(cat); return c && c.options.some((o) => o.id === id) ? id : TRAIT_DEFAULTS[cat]; };

const KEY = (cat, slot) => `ruckus_trait_${cat}${slot === 2 ? '2' : ''}`;      // slot 2 = the second player in local 2-player
export function savedTrait(cat, slot = 1) { try { return validTrait(cat, localStorage.getItem(KEY(cat, slot))); } catch (e) { return TRAIT_DEFAULTS[cat]; } }
export function saveTrait(cat, id, slot = 1) { try { localStorage.setItem(KEY(cat, slot), validTrait(cat, id)); } catch (e) { /* private mode: fine */ } }
/** every trait of a player as one object: { shield: 'parry' } (what a Fighter and the online loadout carry) */
export const savedTraits = (slot = 1) => Object.fromEntries(TRAIT_CATEGORIES.map((c) => [c.id, savedTrait(c.id, slot)]));
/** make a traits object from anything received (online): unknown ids fall back to the default */
export const cleanTraits = (t) => Object.fromEntries(TRAIT_CATEGORIES.map((c) => [c.id, validTrait(c.id, t && t[c.id])]));
