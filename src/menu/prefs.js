/**
 * Player preferences (this device only), remembered between visits: screen shake, flashes, vibration, the touch layout (left-handed, size, moved buttons),
 * a random item after every respawn, and the last online room you made. Edited in the pause menu (src/menu/PauseMenu.js).
 */
const KEY = 'ruckus_prefs';
export const prefs = { shake: 'full', flash: 'full', haptics: true, left: false, size: 1, offs: {}, itemMode: 'keep', chaos: 'full', music: 'on', voice: 'on', pet: 'on', room: { max: 2, mode: 'ffa' } };
try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && typeof v === 'object') Object.assign(prefs, v); } catch (e) { /* private mode: defaults */ }
export function savePrefs() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* ignore */ } }
/** a short vibration on phones that have one (a hit you take, a knock-out) */
export function buzz(ms) { if (prefs.haptics && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* not allowed */ } } }
/** how strong shake / flashes are: 1, 0.35 or 0 */
export const strength = (v) => (v === 'off' ? 0 : v === 'low' ? 0.35 : 1);
