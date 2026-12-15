// Where the online relay lives. After you deploy relay/ to Cloudflare (see relay/README.md), paste its address here, e.g.
//   export const RELAY_URL = 'wss://ruckus-game.yourname.workers.dev/ws';
// The game uses it when it is opened from GitHub Pages (or any https page). Opened from `node server/lan.js` it uses that server instead.
// For testing you can also add ?relay=wss://... to the game's address.
export const RELAY_URL = 'wss://ruckus-game.jerobenja2106.workers.dev/ws';
