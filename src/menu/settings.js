// What the lobby lets you choose besides your colour (the colour is remembered by characters.js). Remembered between visits.
// Opening the game with ?stage=... or ?bot=... skips the lobby and starts a match straight away (handy for testing). Those values are not saved.
export const MAPS = [
  { id: 'chamber', name: 'CHAMBER' },
  { id: 'desert', name: 'DESERT' },
  { id: 'scorched', name: 'SCORCHED' },
  { id: 'ruins', name: 'RUINS' },
];
export const BOTS = ['easy', 'normal', 'hard', 'insane', 'dummy', 'p2', 'horde', 'horde2', 'online', 'hordenet'];
/** the two settings that lead to the multiplayer screens (OnlineScene): a VERSUS room or a HORDE room */
export const isNet = (bot) => bot === 'online' || bot === 'hordenet';      // the opponent: a bot of some level, a punching bag, 'p2' = a second human on the same keyboard (local 2-player), 'online' = another player over the network (OnlineScene)
const KEY = 'ruckus_menu';

export function loadSettings() {
  const q = new URLSearchParams(location.search), s = { stage: 'chamber', bot: 'normal' };
  try { Object.assign(s, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* private mode: defaults */ }
  if (!MAPS.some((m) => m.id === s.stage)) s.stage = 'chamber';
  if (!BOTS.includes(s.bot)) s.bot = 'normal';
  const direct = q.has('stage') || q.has('bot') || q.has('skyforge');
  if (q.has('skyforge')) s.skyforge = true;      // the unfinished SKYFORGE mode, for testing (never saved; the lobby switches it off)
  if (q.has('stage')) s.stage = q.get('stage');
  if (q.has('bot')) s.bot = q.get('bot');
  return { settings: s, direct };
}
export function saveSettings(s) { try { localStorage.setItem(KEY, JSON.stringify({ stage: s.stage, bot: s.bot, lastVs: s.lastVs, lastHz: s.lastHz })); } catch (e) { /* ignore */ } }
