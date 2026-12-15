/**
 * The connection to the RUCKUS LAN server (server/lan.js), a WebSocket on the same address the page was loaded from.
 * It only carries messages; what they mean is up to NetSession. Set `client.handler = (m) => ...` to receive:
 *   { t: 'hosted', code }  { t: 'rooms', rooms: [{ code, name }] }  { t: 'joined', code }  { t: 'guest' }  { t: 'error', why }
 *   { t: 'peer-left' }  { t: 'msg', d }   (d = whatever the other player sent with send())
 */
import { RELAY_URL } from './config.js';

/** which server to talk to: ?relay=... wins, then the one we were loaded from if it is the LAN server (http), else the hosted relay */
function serverUrl() {
  const q = new URLSearchParams(location.search).get('relay');
  if (q) return q;
  if (location.protocol === 'http:') return `ws://${location.host}/ws`;
  return RELAY_URL;
}

export class NetClient {
  constructor() { this.ws = null; this.handler = null; this.open = false; }

  /** resolves when connected, rejects with a short reason */
  connect(timeoutMs = 6000) {
    return new Promise((resolve, reject) => {
      const url = serverUrl();
      if (!url) return reject(new Error('ONLINE IS NOT SET UP YET'));
      let ws; try { ws = new WebSocket(url); } catch (e) { return reject(new Error('NO CONNECTION')); }
      this.ws = ws;
      const timer = setTimeout(() => { reject(new Error('COULD NOT CONNECT')); try { ws.close(); } catch (e) { /* closed */ } }, timeoutMs);
      ws.onopen = () => { clearTimeout(timer); this.open = true; this.beat = setInterval(() => this.ctl({ t: 'ping' }), 20000); resolve(); };      // keep-alive: a waiting host sends nothing else
      ws.onerror = () => { clearTimeout(timer); reject(new Error('COULD NOT CONNECT')); };
      ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } if (this.handler) this.handler(m); };
      ws.onclose = () => { clearInterval(this.beat); const was = this.open; this.open = false; if (was && this.handler) this.handler({ t: 'closed' }); };
    });
  }
  /** a server command: host, list, join, leave */
  ctl(o) { if (this.open) this.ws.send(JSON.stringify(o)); }
  /** a message for the other player */
  send(d) { if (this.open) this.ws.send(JSON.stringify({ t: 'msg', d })); }
  close() { clearInterval(this.beat); this.handler = null; this.open = false; try { this.ws && this.ws.close(); } catch (e) { /* closed */ } }
}
