/**
 * The connection to the RUCKUS LAN server (server/lan.js), a WebSocket on the same address the page was loaded from.
 * It also tries to open a direct phone-to-phone link (WebRTC) once two players are matched: the websocket is then only the introduction and
 * the fall-back, and the match itself runs over the direct link (same Wi-Fi = no internet round trip, and no relay messages used).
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

const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };      // only needed to find each other across different networks

export class NetClient {
  constructor() { this.ws = null; this.handler = null; this.open = false; this.pc = null; this.fast = null; this.rel = null; this.direct = false; this.queue = []; }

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
      ws.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch (err) { return; }
        if (m.t === 'msg' && m.d && m.d.k === 'rtc') { this.onRtc(m.d); return; }                 // the introduction for the direct link
        if ((m.t === 'peer-left' || m.t === 'closed') ) this.stopDirect();
        if (this.handler) this.handler(m);
      };
      ws.onclose = () => { clearInterval(this.beat); this.stopDirect(); const was = this.open; this.open = false; if (was && this.handler) this.handler({ t: 'closed' }); };
    });
  }
  /** a server command: host, list, join, leave */
  ctl(o) { if (this.open) this.ws.send(JSON.stringify(o)); }
  /** a message for the other player: over the direct link when there is one, else through the server.
   *  Controls and plain snapshots can be lost (the next one replaces them); everything else is delivered in order. */
  send(d) {
    if (this.direct) {
      const ch = d.k === 'in' || (d.k === 's' && !d.e) ? this.fast : this.rel;
      if (ch && ch.readyState === 'open') { try { ch.send(JSON.stringify(d)); return; } catch (e) { /* fall through to the server */ } }
    }
    if (this.open) this.ws.send(JSON.stringify({ t: 'msg', d }));
  }
  close() { clearInterval(this.beat); this.stopDirect(); this.handler = null; this.open = false; try { this.ws && this.ws.close(); } catch (e) { /* closed */ } }

  // ------------------------------------------------------------------ the direct link
  /** the host calls this with true when a guest arrives, the guest with false when it has joined (it also starts by itself on the first offer) */
  startDirect(isHost) {
    if (this.pc || typeof RTCPeerConnection === 'undefined') return;
    let pc; try { pc = new RTCPeerConnection(ICE); } catch (e) { return; }
    this.pc = pc; this.queue = [];
    const signal = (o) => { if (this.open) this.ws.send(JSON.stringify({ t: 'msg', d: { k: 'rtc', ...o } })); };
    const check = () => { this.direct = !!(this.fast && this.rel && this.fast.readyState === 'open' && this.rel.readyState === 'open'); };
    const wire = (ch) => {
      ch.onmessage = (e) => { let d; try { d = JSON.parse(e.data); } catch (err) { return; } if (this.handler) this.handler({ t: 'msg', d }); };
      ch.onopen = check; ch.onclose = check;
    };
    pc.onicecandidate = (e) => { if (e.candidate) signal({ c: e.candidate.toJSON() }); };
    if (isHost) {
      this.fast = pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }); this.rel = pc.createDataChannel('rel');
      wire(this.fast); wire(this.rel);
      pc.createOffer().then((o) => pc.setLocalDescription(o)).then(() => signal({ sdp: pc.localDescription.toJSON() })).catch(() => {});
    } else {
      pc.ondatachannel = (e) => { if (e.channel.label === 'fast') this.fast = e.channel; else this.rel = e.channel; wire(e.channel); check(); };
    }
    this.directTimer = setTimeout(() => { if (!this.direct) this.stopDirect(); }, 10000);      // no luck (blocked Wi-Fi, strict NAT): stay on the server
  }
  onRtc(d) {
    if (!this.pc) this.startDirect(false);
    const pc = this.pc; if (!pc) return;
    if (d.sdp) {
      pc.setRemoteDescription(d.sdp)
        .then(() => (d.sdp.type === 'offer' ? pc.createAnswer().then((a) => pc.setLocalDescription(a)).then(() => this.ws.send(JSON.stringify({ t: 'msg', d: { k: 'rtc', sdp: pc.localDescription.toJSON() } }))) : null))
        .then(() => { for (const c of this.queue) pc.addIceCandidate(c).catch(() => {}); this.queue = []; })
        .catch(() => {});
    } else if (d.c) { if (pc.remoteDescription) pc.addIceCandidate(d.c).catch(() => {}); else this.queue.push(d.c); }
  }
  stopDirect() {
    clearTimeout(this.directTimer); this.direct = false;
    for (const c of [this.fast, this.rel]) { try { c && c.close(); } catch (e) { /* closed */ } }
    try { this.pc && this.pc.close(); } catch (e) { /* closed */ }
    this.pc = this.fast = this.rel = null; this.queue = [];
  }
}
