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
    server.serializeAttachment({ net: netKey(req.headers.get('X-Client-IP')), code: null, role: null, slot: -1, max: 2, name: '' });
    return new Response(null, { status: 101, webSocket: client });
  }

  att(ws) { return ws.deserializeAttachment() || {}; }
  set(ws, patch) { ws.serializeAttachment({ ...this.att(ws), ...patch }); }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) { /* already closed */ } }
  hosts() { return this.state.getWebSockets().filter((w) => this.att(w).role === 'host'); }
  /** everyone in a room, by slot (0 = the host) */
  members(code) { const m = []; for (const w of this.state.getWebSockets()) { const a = this.att(w); if (a.code === code) m[a.slot] = w; } return m; }
  count(code) { return this.members(code).filter(Boolean).length; }

  webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const me = this.att(ws);
    if (m.t === 'msg') {
      if (!me.code) return;
      const mem = this.members(me.code);
      if (me.slot === 0) {                                              // the host talks to one guest (to: 2), some (to: [1, 3]) or all of them
        const to = m.to == null ? mem.map((_, i) => i).filter((i) => i > 0) : [].concat(m.to);
        for (const i of to) if (mem[i]) this.send(mem[i], { t: 'msg', d: m.d, from: 0 });
      } else if (mem[0]) this.send(mem[0], { t: 'msg', d: m.d, from: me.slot });      // a guest only talks to the host
    }
    else if (m.t === 'host') {
      this.drop(ws);
      const taken = new Set(this.hosts().map((h) => this.att(h).code));
      let code; do { code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join(''); } while (taken.has(code));
      const max = Math.max(2, Math.min(4, Math.round(+m.max) || 2));
      this.set(ws, { code, role: 'host', slot: 0, max, name: String(m.name || 'PLAYER').slice(0, 12) });
      this.send(ws, { t: 'hosted', code, max });
    } else if (m.t === 'list') {
      // everyone's open games; the ones on your own Wi-Fi (same public IP) come first and are marked near
      const rooms = this.hosts().filter((h) => h !== ws && this.count(this.att(h).code) < this.att(h).max)
        .map((h) => ({ code: this.att(h).code, name: this.att(h).name, near: this.att(h).net === me.net, count: this.count(this.att(h).code), max: this.att(h).max }))
        .sort((a, b) => b.near - a.near).slice(0, 8);
      this.send(ws, { t: 'rooms', rooms });
    } else if (m.t === 'join') {
      const code = String(m.code || '').toUpperCase(), host = this.hosts().find((h) => this.att(h).code === code);
      if (!host) return this.send(ws, { t: 'error', why: 'NO SUCH ROOM' });
      const mem = this.members(code), max = this.att(host).max;
      if (host === ws || mem.filter(Boolean).length >= max) return this.send(ws, { t: 'error', why: 'ROOM IS FULL' });
      this.drop(ws);
      let slot = 1; while (mem[slot]) slot++;
      this.set(ws, { code, role: 'guest', slot, max });
      this.send(ws, { t: 'joined', code, slot, max }); this.send(host, { t: 'guest', slot, count: this.count(code) });
    } else if (m.t === 'leave') this.drop(ws);
    // anything else (the client's keep-alive ping) is ignored
  }

  /** leave the room: a guest leaving is told to the host only; the host leaving closes the room (every guest is told) */
  drop(ws) {
    const me = this.att(ws);
    if (!me.code) return;
    const mem = this.members(me.code);
    this.set(ws, { code: null, role: null, slot: -1 });
    if (me.slot === 0) { for (const g of mem) if (g && g !== ws) { this.send(g, { t: 'peer-left', slot: 0 }); this.set(g, { code: null, role: null, slot: -1 }); } }
    else if (mem[0]) this.send(mem[0], { t: 'peer-left', slot: me.slot });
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
