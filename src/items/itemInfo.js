// The short texts the lobby's item menu shows (src/scenes/LobbyScene.js, openItems). One entry per item id.
// text = what the item is; side / up / down = what each special move does. Keep them short: the pixel font has only A-Z 0-9 % ! . ? # / < > - : and space (no commas, no apostrophes).
export const ITEM_INFO = {
  bomb: { text: 'A BOUNCY BOMB. IT BLOWS UP WHEN IT TOUCHES SOMEONE OR WHEN THE FUSE ENDS.', side: 'THROW IT. A GROUND BLAST SHOOTS UP.', up: 'BLAST JUMP. BLOW YOURSELF UPWARD.', down: 'DROP A MINE. IT WAITS FOR A VICTIM.' },
  molotov: { text: 'A BOTTLE OF FIRE. THE FLAMES KEEP BURNING AFTER IT BREAKS.', side: 'THROW IT. BREAKS ON THE FIRST HIT.', up: 'FIRE JUMP. SMASH IT AT YOUR FEET.', down: 'SMASH IT RIGHT IN FRONT OF YOU.' },
  boomerang: { text: 'HITS ON THE WAY OUT AND AGAIN ON THE WAY BACK. CATCH IT TO THROW AGAIN.', side: 'THROW IT STRAIGHT.', up: 'THROW IT UP. IT LIFTS YOU TOO.', down: 'SKIM IT ALONG THE FLOOR.' },
  diamondsword: { text: 'A HEAVY BLADE FOR CLOSE FIGHTS. EVERY SWING HITS HARD.', side: 'SLASH. A WIDE SWING.', up: 'THRUST UP. LIFTS YOU OFF THE GROUND.', down: 'PLUNGE. JUMP AND STAB STRAIGHT DOWN.' },
  revdoor: { text: 'A DOOR THAT SPINS AND SHOVES EVERYONE. HITS VERY HARD.', side: 'SLAM. SLIDE THE DOOR INTO THEM.', up: 'SPIN IT OVER YOUR HEAD.', down: 'FLOOR TRAP. IT STAYS AND KEEPS SPINNING.' },
  watergun: { text: 'A WATER STREAM THAT SHOVES. LOW DAMAGE BUT IT PUSHES HARD.', side: 'SPRAY. HOLD THE BUTTON TO KEEP GOING.', up: 'HYDRO BOOST. JET YOURSELF UP.', down: 'FLOOD SPLASH. A WAVE AROUND YOU.' },
  yoyo: { text: 'STAYS ON A STRING AND KEEPS HITTING WHILE IT TOUCHES.', side: 'SLEEP. PRESS AGAIN TO SNAP IT BACK.', up: 'SWING IT OVER YOUR HEAD.', down: 'WALK THE DOG ALONG THE FLOOR.' },
  fishingrod: { text: 'HOOKS A RIVAL AND REELS HIM IN. A SHIELD STOPS THE HOOK.', side: 'CAST. PULLS THE FIRST ONE IT CATCHES.', up: 'HOOK A LEDGE. IT PULLS YOU UP.', down: 'YANK. TAKES THEIR FEET AWAY.' },
  paintbrush: { text: 'PAINTS THINGS THAT ARE REAL FOR A FEW SECONDS.', side: 'PAINT A WALL IN FRONT OF YOU.', up: 'PAINT A PLATFORM UNDER YOUR FEET.', down: 'SLIPPERY FLOOR. NOT FOR YOU.' },
};
export const NO_ITEM_INFO = { text: 'NO ITEM. YOU FIGHT WITH YOUR FISTS ONLY.' };
export const UNKNOWN_ITEM_INFO = { text: 'A NEW ITEM. TRY IT IN A MATCH.' };

/** upper case, and anything the pixel font cannot draw becomes a space (it would show as a 0) */
export const safeText = (s) => String(s).toUpperCase().replace(/[^A-Z0-9%!.?#/<>\-: ]/g, ' ');
/** break `str` into lines of at most `max` characters, at spaces */
export function wrapText(str, max) {
  const lines = []; let cur = '';
  for (const w of safeText(str).split(/\s+/).filter(Boolean)) {
    if (cur && cur.length + 1 + w.length > max) { lines.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  return lines;
}
