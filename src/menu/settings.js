// What the lobby lets you choose besides your colour (the colour is remembered by characters.js). Remembered between visits.
// Opening the game with ?stage=... or ?bot=... skips the lobby and starts a match straight away (handy for testing). Those values are not saved.
export const MAPS = [
  { id: 'chamber', name: 'CHAMBER' },
  { id: 'desert', name: 'DESERT' },
  { id: 'scorched', name: 'SCORCHED' },
  { id: 'ruins', name: 'RUINS' },
  { id: 'wild', name: 'WILD' },
];
export const BOTS = ['easy', 'normal', 'hard', 'insane', 'dummy', 'p2', 'horde', 'horde2', 'online', 'hordenet', 'sky', 'sky2', 'skytest', 'party', 'party2', 'daily', 'boss', 'boss2'];      // (sky / sky2 = SKYFORGE against bots / two players on one screen)
/** two humans on this device */
export const isTwo = (bot) => bot === 'p2' || bot === 'horde2' || bot === 'sky2' || bot === 'party2' || bot === 'boss2';
/** the two settings that lead to the multiplayer screens (OnlineScene): a VERSUS room or a HORDE room */
export const isNet = (bot) => bot === 'online' || bot === 'hordenet';      // the opponent: a bot of some level, a punching bag, 'p2' = a second human on the same keyboard (local 2-player), 'online' = another player over the network (OnlineScene)
const KEY = 'ruckus_menu';

export function loadSettings() {
  const q = new URLSearchParams(location.search), s = { stage: 'chamber', bot: 'normal' };
  try { Object.assign(s, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* private mode: defaults */ }
  if (!MAPS.some((m) => m.id === s.stage)) s.stage = 'chamber';
  if (!BOTS.includes(s.bot)) s.bot = 'normal';
  const direct = q.has('stage') || q.has('world') || q.has('bot') || q.has('skyforge');
  if (q.has('skyforge')) { s.bot = q.get('skyforge') === '2p' ? 'sky2' : q.get('skyforge') === 'test' ? 'skytest' : 'sky'; if (q.has('n')) s.skyN = Number(q.get('n')); if (q.has('diff')) s.skyDiff = q.get('diff'); }      // ?skyforge&n=4&diff=hard, ?skyforge=2p
  if (q.has('world')) { s.stage = 'wild'; if (!q.has('bot')) s.bot = 'normal'; }      // ?world=CODE: somebody shared a made-up world
  if (q.has('stage')) s.stage = q.get('stage');
  if (q.has('bot')) s.bot = q.get('bot'); if (q.has('party')) s.party = q.get('party');
  return { settings: s, direct };
}
export function saveSettings(s) { try { localStorage.setItem(KEY, JSON.stringify({ stage: s.stage, bot: s.bot, lastVs: s.lastVs, lastHz: s.lastHz, lastSky: s.lastSky, skyN: s.skyN, skyDiff: s.skyDiff, party: s.party, partyDiff: s.partyDiff, lastParty: s.lastParty, lastBoss: s.lastBoss })); } catch (e) { /* ignore */ } }
