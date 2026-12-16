#!/usr/bin/env node
// RUCKUS LAN server: serves the game AND relays up to four players to each other. No dependencies, just Node (v16+).
//   node server/lan.js            then open the address it prints on every device on the same Wi-Fi / network
//   PORT=9000 node server/lan.js  to use another port
// Why a server at all: a web page cannot listen for connections, so the two players talk through this small relay.
// Why it also serves the game: pages on https:// (GitHub Pages) may not open plain ws:// connections, so LAN play loads the game from here.
// The relay knows nothing about the game: it only keeps rooms (a host and up to three guests) and passes messages between them.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), PORT = +process.env.PORT || 8080;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2' };

// ---------------------------------------------------------------- static files
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT + path.sep) || /(^|[\\/])(\.|node_modules|server)/.test(path.relative(ROOT, file))) { res.writeHead(404); return res.end('not found'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

// ---------------------------------------------------------------- WebSocket (RFC 6455, text frames only)
class Sock {
  constructor(socket) { this.s = socket; this.buf = Buffer.alloc(0); this.frag = []; this.alive = true; this.onmessage = null; this.onclose = null;
    socket.on('data', (d) => { this.buf = Buffer.concat([this.buf, d]); this.parse(); });
    socket.on('close', () => this.end()); socket.on('end', () => this.end()); socket.on('error', () => this.end()); socket.setNoDelay(true); }
  end() { if (!this.alive) return; this.alive = false; try { this.s.destroy(); } catch (e) { /* gone */ } if (this.onclose) this.onclose(); }
  send(obj) {
    if (!this.alive) return;
    const b = Buffer.from(JSON.stringify(obj)), n = b.length;
    const h = n < 126 ? Buffer.from([0x81, n]) : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255]) : (() => { const x = Buffer.alloc(10); x[0] = 0x81; x[1] = 127; x.writeBigUInt64BE(BigInt(n), 2); return x; })();
    this.s.write(Buffer.concat([h, b]));
  }
  parse() {
    for (;;) {
      const b = this.buf; if (b.length < 2) return;
      const op = b[0] & 15, fin = !!(b[0] & 128), masked = !!(b[1] & 128); let len = b[1] & 127, o = 2;
      if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); o = 4; } else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); o = 10; }
      if (len > 1 << 20) return this.end();
      if (b.length < o + (masked ? 4 : 0) + len) return;
      let payload = b.subarray(o + (masked ? 4 : 0), o + (masked ? 4 : 0) + len);
      if (masked) { const m = b.subarray(o, o + 4); payload = Buffer.from(payload.map((v, i) => v ^ m[i & 3])); }
      this.buf = b.subarray(o + (masked ? 4 : 0) + len);
      if (op === 8) return this.end();
      if (op === 9) { this.s.write(Buffer.concat([Buffer.from([0x8a, payload.length]), payload])); continue; }
      if (op === 10) continue;
      this.frag.push(payload);
      if (fin) { const text = Buffer.concat(this.frag).toString('utf8'); this.frag = []; let m; try { m = JSON.parse(text); } catch (e) { continue; } if (this.onmessage) this.onmessage(m); }
    }
  }
}
server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (req.url.split('?')[0] !== '/ws' || !key) return socket.destroy();
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  client(new Sock(socket));
});

// ---------------------------------------------------------------- rooms: one host + up to 3 guests each (slot 0 = the host, guests are slots 1..max-1)
const rooms = new Map();                       // code -> { code, name, max, slots: [host, guest1, ...] }
const CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => { for (;;) { let c = ''; for (let i = 0; i < 4; i++) c += CODE[Math.floor(Math.random() * CODE.length)]; if (!rooms.has(c)) return c; } };
const count = (r) => r.slots.filter(Boolean).length;
function client(sock) {
  let room = null, slot = -1;
  const leave = () => {
    if (!room) return;
    const r = room;
    if (slot === 0) { for (const g of r.slots) if (g && g !== sock) g.send({ t: 'peer-left', slot: 0 }); rooms.delete(r.code); log(`room ${r.code} closed`); }      // the host left: the room is gone
    else { r.slots[slot] = null; if (r.slots[0]) r.slots[0].send({ t: 'peer-left', slot }); log(`room ${r.code}: slot ${slot} left`); }
    room = null; slot = -1;
  };
  sock.onmessage = (m) => {
    if (m.t === 'host') {
      leave(); const max = Math.max(2, Math.min(4, Math.round(+m.max) || 2));
      room = { code: newCode(), name: String(m.name || 'PLAYER').slice(0, 14), max, slots: [sock, ...Array(max - 1).fill(null)] }; slot = 0; rooms.set(room.code, room);
      sock.send({ t: 'hosted', code: room.code, max }); log(`room ${room.code} opened by ${room.name} for ${max}`);
    } else if (m.t === 'list') {
      sock.send({ t: 'rooms', rooms: [...rooms.values()].filter((r) => count(r) < r.max).map((r) => ({ code: r.code, name: r.name, count: count(r), max: r.max })) });
    } else if (m.t === 'join') {
      const r = rooms.get(String(m.code || '').toUpperCase());
      if (!r || count(r) >= r.max) return sock.send({ t: 'error', why: r ? 'ROOM IS FULL' : 'NO SUCH ROOM' });
      leave(); room = r; slot = r.slots.findIndex((x, i) => i > 0 && !x); r.slots[slot] = sock;
      sock.send({ t: 'joined', code: r.code, slot, max: r.max }); r.slots[0].send({ t: 'guest', slot, count: count(r) }); log(`room ${r.code}: slot ${slot} joined`);
    } else if (m.t === 'msg' && room) {
      if (slot === 0) {                                                   // the host talks to one guest (to: 2), some (to: [1, 3]) or all of them
        const to = m.to == null ? room.slots.map((_, i) => i).filter((i) => i > 0) : [].concat(m.to);
        for (const i of to) if (room.slots[i]) room.slots[i].send({ t: 'msg', d: m.d, from: 0 });
      } else if (room.slots[0]) room.slots[0].send({ t: 'msg', d: m.d, from: slot });      // a guest only talks to the host
    } else if (m.t === 'leave') leave();
  };
  sock.onclose = leave;
}

const log = (s) => console.log(new Date().toLocaleTimeString() + '  ' + s);
server.listen(PORT, '0.0.0.0', () => {
  console.log('\nRUCKUS LAN server is running. Open the game on every device (same Wi-Fi / network) at:\n');
  const ips = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
  for (const ip of ips) console.log(`   http://${ip}:${PORT}`);
  if (!ips.length) console.log(`   http://localhost:${PORT}   (no network address found)`);
  console.log('\nOne player picks VS > ONLINE > HOST (and how many players), the others pick JOIN. Ctrl+C stops the server.\n');
});
