/**
 * The connection to the RUCKUS LAN server (server/lan.js), a WebSocket on the same address the page was loaded from.
 * It also tries to open a direct phone-to-phone link (WebRTC) once two players are matched: the websocket is then only the introduction and
 * the fall-back, and the match itself runs over the direct link (same Wi-Fi = no internet round trip, and no relay messages used).
 * It only carries messages; what they mean is up to NetSession. Set `client.handler = (m) => ...` to receive:
 *   { t: 'hosted', code, max }  { t: 'rooms', rooms: [{ code, name, count, max, near }] }  { t: 'joined', code, slot, max }  { t: 'guest', slot, count }  { t: 'error', why }
 *   { t: 'peer-left', slot }  { t: 'msg', d, from }   (d = whatever the other player sent with send(); from = the slot of the sender, 0 = the host)
 * A room has up to 4 players: slot 0 is the HOST (it runs the match), slots 1-3 are guests. A guest talks to the host only; the host talks to one guest (send(d, slot)) or to all (send(d)).
 * Every guest gets its own direct link to the host (a `peer` per slot); a guest whose link does not open stays on the server while the others go direct.
 */
import { RELAY_URL } from './config.js';
import { packCode, unpackCode } from './localCode.js';

/** which server to talk to: ?relay=... wins, then the one we were loaded from if it is the LAN server (http), else the hosted relay */
function serverUrl() {
  const q = new URLSearchParams(location.search).get('relay');
  if (q) return q;
  if (location.protocol === 'http:') return `ws://${location.host}/ws`;
  return RELAY_URL;
}

const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };      // only needed to find each other across different networks

export class NetClient {
  constructor() { this.ws = null; this.handler = null; this.open = false; this.peers = {}; this.slots = new Set(); }

  /** true when every link of this player is a direct one (the host: every guest's) */
  get direct() { const l = Object.keys(this.peers).map((k) => this.peers[k]); return l.length > 0 && l.length >= (this.isHost ? this.slots.size : 1) && l.every((p) => p.direct); }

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
        if (m.t === 'msg' && m.d && m.d.k === 'rtc') { this.onRtc(m.d, m.from ?? 0); return; }                 // the introduction for a direct link
        if (m.t === 'hosted') { this.isHost = true; this.slots = new Set(); }
        if (m.t === 'joined') { this.isHost = false; this.slot = m.slot ?? 1; }
        if (m.t === 'guest') { m.slot = m.slot ?? 1; this.slots.add(m.slot); }                                  // (an older relay sends no slot: a room of 2 has only slot 1)
        if (m.t === 'peer-left') { m.slot = m.slot ?? 0; this.slots.delete(m.slot); this.stopDirect(m.slot); }
        if (m.t === 'closed') this.stopDirect();
        if (m.t === 'msg' && m.from === undefined) m.from = this.isHost ? 1 : 0;
        if (this.handler) this.handler(m);
      };
      ws.onclose = () => { clearInterval(this.beat); this.stopDirect(); const was = this.open; this.open = false; if (was && this.handler) this.handler({ t: 'closed' }); };
    });
  }
  /** a server command: host, list, join, leave */
  ctl(o) { if (this.open) this.ws.send(JSON.stringify(o)); }
  /** a message for the other players: the host sends to one guest (slot) or to every guest; a guest sends to the host.
   *  Over a direct link when there is one, else through the server. Controls and plain snapshots can be lost (the next one replaces them); everything else is delivered in order. */
  send(d, to) {
    const lossy = d.k === 'in' || (d.k === 's' && !d.e);
    const via = (slot) => {                                           // true when it went over the direct link
      const p = this.peers[slot];
      if (!p || !p.direct) return false;
      const ch = lossy ? p.fast : p.rel;
      if (ch && ch.readyState === 'open') { try { ch.send(JSON.stringify(d)); return true; } catch (e) { /* fall through to the server */ } }
      return false;
    };
    if (!this.isHost) { if (!via(0) && this.open) this.ws.send(JSON.stringify({ t: 'msg', d })); return; }
    const all = to == null ? [...this.slots] : [].concat(to), rest = all.filter((sl) => !via(sl));
    if (rest.length && this.open) this.ws.send(JSON.stringify(rest.length === this.slots.size && to == null ? { t: 'msg', d } : { t: 'msg', d, to: rest }));
  }
  close() { clearInterval(this.beat); this.stopDirect(); this.handler = null; this.open = false; try { this.ws && this.ws.close(); } catch (e) { /* closed */ } }

  // ------------------------------------------------------------------ the direct links (one per other player)
  /** the host calls this with a guest's slot when it arrives, a guest calls it with 0 (it also starts by itself on the first offer) */
  startDirect(slot, isHost = slot !== 0) {
    if (this.peers[slot] || typeof RTCPeerConnection === 'undefined') return;
    let pc; try { pc = new RTCPeerConnection(ICE); } catch (e) { return; }
    const peer = this.peers[slot] = { pc, fast: null, rel: null, direct: false, queue: [], timer: null };
    const signal = (o) => { if (this.open) this.ws.send(JSON.stringify(isHost ? { t: 'msg', d: { k: 'rtc', ...o }, to: slot } : { t: 'msg', d: { k: 'rtc', ...o } })); };
    peer.signal = signal;
    const check = () => { peer.direct = !!(peer.fast && peer.rel && peer.fast.readyState === 'open' && peer.rel.readyState === 'open'); };
    const wire = (ch) => {
      ch.onmessage = (e) => { let d; try { d = JSON.parse(e.data); } catch (err) { return; } if (this.handler) this.handler({ t: 'msg', d, from: slot }); };
      ch.onopen = check; ch.onclose = check;
    };
    pc.onicecandidate = (e) => { if (e.candidate) signal({ c: e.candidate.toJSON() }); };
    if (isHost) {
      peer.fast = pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }); peer.rel = pc.createDataChannel('rel');
      wire(peer.fast); wire(peer.rel);
      pc.createOffer().then((o) => pc.setLocalDescription(o)).then(() => signal({ sdp: pc.localDescription.toJSON() })).catch(() => {});
    } else {
      pc.ondatachannel = (e) => { if (e.channel.label === 'fast') peer.fast = e.channel; else peer.rel = e.channel; wire(e.channel); check(); };
    }
    peer.timer = setTimeout(() => { if (!peer.direct) this.stopDirect(slot); }, 10000);      // no luck (blocked Wi-Fi, strict NAT): stay on the server
  }
  onRtc(d, from) {
    if (!this.peers[from]) this.startDirect(from, false);
    const peer = this.peers[from]; if (!peer) return;
    const pc = peer.pc;
    if (d.sdp) {
      pc.setRemoteDescription(d.sdp)
        .then(() => (d.sdp.type === 'offer' ? pc.createAnswer().then((a) => pc.setLocalDescription(a)).then(() => peer.signal({ sdp: pc.localDescription.toJSON() })) : null))
        .then(() => { for (const c of peer.queue) pc.addIceCandidate(c).catch(() => {}); peer.queue = []; })
        .catch(() => {});
    } else if (d.c) { if (pc.remoteDescription) pc.addIceCandidate(d.c).catch(() => {}); else peer.queue.push(d.c); }
  }
  // ------------------------------------------------------------------ LOCAL PLAY: no server, no internet (2 players)
  // The introduction that the relay would carry is a code the two players show each other (src/net/localCode.js, scanned as a QR code). Once the link is open this
  // sends the same events the relay does ({t:'guest'} to the host, {t:'joined'} to the guest, {t:'peer-left'} when it breaks), so the room and the match do not know the difference.
  localPeer(slot, isHost) {
    this.stopDirect(slot);
    const pc = new RTCPeerConnection({ iceServers: [] });      // no STUN: both phones are on the same network (and it makes the code ready at once)
    const peer = this.peers[slot] = { pc, fast: null, rel: null, direct: false, queue: [], timer: null, announced: false, gone: false };
    const emit = (m) => { if (this.handler) this.handler(m); };
    const gone = () => { if (peer.announced && !peer.gone) { peer.gone = true; peer.direct = false; this.slots.delete(slot); emit({ t: 'peer-left', slot }); } };
    const check = () => {
      peer.direct = !!(peer.fast && peer.rel && peer.fast.readyState === 'open' && peer.rel.readyState === 'open');
      if (peer.direct && !peer.announced) {
        peer.announced = true; this.isHost = isHost;
        if (isHost) { this.slots.add(slot); emit({ t: 'guest', slot, count: 2 }); } else { this.slot = 1; emit({ t: 'joined', code: 'LOCAL', slot: 1, max: 2 }); }
      } else if (!peer.direct) gone();
    };
    peer.wire = (ch) => {
      ch.onmessage = (e) => { let d; try { d = JSON.parse(e.data); } catch (err) { return; } emit({ t: 'msg', d, from: slot }); };
      ch.onopen = check; ch.onclose = check;
    };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') gone(); };
    if (!isHost) pc.ondatachannel = (e) => { if (e.channel.label === 'fast') peer.fast = e.channel; else peer.rel = e.channel; peer.wire(e.channel); check(); };
    return peer;
  }
  /** resolves when the phone has found its own addresses (a moment: there is no STUN to wait for) */
  localReady(pc, ms = 4000) {
    return new Promise((res) => {
      if (pc.iceGatheringState === 'complete') return res();
      const t = setTimeout(res, ms);
      pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
    });
  }
  /** host, step 1: the code to show the friend */
  async localHost() {
    const peer = this.localPeer(1, true), pc = peer.pc;
    peer.fast = pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }); peer.rel = pc.createDataChannel('rel'); peer.wire(peer.fast); peer.wire(peer.rel);
    await pc.setLocalDescription(await pc.createOffer()); await this.localReady(pc);
    return packCode(pc.localDescription.sdp, 'o');
  }
  /** host, step 2: the code the friend shows back. The link opens by itself after this. */
  async localAccept(code) { const peer = this.peers[1]; if (!peer) throw new Error('NO CODE'); await peer.pc.setRemoteDescription({ type: 'answer', sdp: unpackCode(code, 'a') }); }
  /** friend: take the host's code, give back the code to show the host */
  async localJoin(code) {
    const sdp = unpackCode(code, 'o'), peer = this.localPeer(0, false), pc = peer.pc;
    await pc.setRemoteDescription({ type: 'offer', sdp }); await pc.setLocalDescription(await pc.createAnswer()); await this.localReady(pc);
    return packCode(pc.localDescription.sdp, 'a');
  }
  /** back to nothing (leave the room, or start over) */
  localReset() { this.stopDirect(); this.slots = new Set(); this.isHost = false; }

  /** close one link (slot) or all of them */
  stopDirect(slot) {
    for (const k of slot === undefined ? Object.keys(this.peers) : [slot]) {
      const p = this.peers[k]; if (!p) continue;
      p.gone = true; clearTimeout(p.timer); p.direct = false;
      for (const c of [p.fast, p.rel]) { try { c && c.close(); } catch (e) { /* closed */ } }
      try { p.pc && p.pc.close(); } catch (e) { /* closed */ }
      delete this.peers[k];
    }
  }
}
