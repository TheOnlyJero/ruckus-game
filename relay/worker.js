// RUCKUS relay for Cloudflare Workers (free plan). Same protocol as server/lan.js, but it also works for the GitHub Pages version of the game.
// One Durable Object ("Hub") holds every connection. Everyone sees every open game; the ones from the same public IP (same Wi-Fi) are marked "near" and listed first. It uses the
// WebSocket Hibernation API, so it costs nothing while idle and all state lives on the sockets themselves (nothing is stored).

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

/** Same Wi-Fi = same public IP. IPv6 phones each get their own address, so for those compare only the network part (the first 64 bits). */
function netKey(ip) {
  if (!ip || !ip.includes(':')) return ip || 'unknown';
  const [head, tail = ''] = ip.split('::');
  const a = head ? head.split(':') : [], b = tail ? tail.split(':') : [];
  const full = [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return full.slice(0, 4).join(':');
}

export class Hub {
  constructor(state) { this.state = state; }

  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('RUCKUS relay is running.');
    const { 0: client, 1: server } = new WebSocketPair();
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ net: netKey(req.headers.get('X-Client-IP')), code: null, role: null, name: '', full: false });
    return new Response(null, { status: 101, webSocket: client });
  }

  att(ws) { return ws.deserializeAttachment() || {}; }
  set(ws, patch) { ws.serializeAttachment({ ...this.att(ws), ...patch }); }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) { /* already closed */ } }
  hosts() { return this.state.getWebSockets().filter((w) => this.att(w).role === 'host'); }
  peerOf(ws) { const c = this.att(ws).code; return c ? this.state.getWebSockets().find((w) => w !== ws && this.att(w).code === c) : null; }

  webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const me = this.att(ws);
    if (m.t === 'msg') { const p = this.peerOf(ws); if (p) this.send(p, { t: 'msg', d: m.d }); }
    else if (m.t === 'host') {
      this.drop(ws);
      const taken = new Set(this.hosts().map((h) => this.att(h).code));
      let code; do { code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join(''); } while (taken.has(code));
      this.set(ws, { code, role: 'host', name: String(m.name || 'PLAYER').slice(0, 12), full: false });
      this.send(ws, { t: 'hosted', code });
    } else if (m.t === 'list') {
      // everyone's open games; the ones on your own Wi-Fi (same public IP) come first and are marked near
      const rooms = this.hosts().filter((h) => h !== ws && !this.att(h).full)
        .map((h) => ({ code: this.att(h).code, name: this.att(h).name, near: this.att(h).net === me.net }))
        .sort((a, b) => b.near - a.near).slice(0, 8);
      this.send(ws, { t: 'rooms', rooms });
    } else if (m.t === 'join') {
      const code = String(m.code || '').toUpperCase(), host = this.hosts().find((h) => this.att(h).code === code);
      if (!host) return this.send(ws, { t: 'error', why: 'NO SUCH ROOM' });
      if (this.att(host).full || host === ws) return this.send(ws, { t: 'error', why: 'ROOM IS FULL' });
      this.drop(ws);
      this.set(host, { full: true }); this.set(ws, { code, role: 'guest' });
      this.send(ws, { t: 'joined', code }); this.send(host, { t: 'guest' });
    } else if (m.t === 'leave') this.drop(ws);
    // anything else (the client's keep-alive ping) is ignored
  }

  /** leave the room: the other player is told, and a room whose host left is gone */
  drop(ws) {
    const me = this.att(ws), p = this.peerOf(ws);
    if (!me.code) return;
    this.set(ws, { code: null, role: null, full: false });
    if (p) { this.send(p, { t: 'peer-left' }); this.set(p, { code: null, role: null, full: false }); }
  }
  webSocketClose(ws) { this.drop(ws); }
  webSocketError(ws) { this.drop(ws); }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/ws') return new Response('RUCKUS relay is running.', { headers: { 'content-type': 'text/plain' } });
    const hub = env.HUB.get(env.HUB.idFromName('main'));
    const headers = new Headers(req.headers); headers.set('X-Client-IP', req.headers.get('CF-Connecting-IP') || '');
    return hub.fetch(new Request(req, { headers }));
  },
};
