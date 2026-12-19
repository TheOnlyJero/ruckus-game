/**
 * LOCAL PLAY: two phones find each other with no server and no internet. The "introduction" that the relay normally carries travels as a code instead:
 * the host shows a QR code, the friend scans it and shows a QR code back, the host scans that. After that the match runs over the same direct link as online play.
 * Here: the compact code (what the other phone needs to connect), the QR picture in the RUCKUS colours, and the camera scanner.
 * The QR libraries (vendor/qrcode.js to draw, vendor/jsQR.js to read) load only when Local play is opened.
 */
export const CODE_TAG = 'RK1';           // format version. The tag ends in o (the host's offer) or a (the friend's answer): RK1o / RK1a

const b64u = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** a data-channel SDP boiled down to what matters (ICE user and password, the certificate fingerprint, the phone's local addresses): about 150 characters instead of 500 */
export function packCode(sdp, kind) {
  const get = (re) => { const m = sdp.match(re); return m ? m[1] : null; };
  const ufrag = get(/a=ice-ufrag:(\S+)/), pwd = get(/a=ice-pwd:(\S+)/), fp = get(/a=fingerprint:sha-256 (\S+)/);
  if (!ufrag || !pwd || !fp) throw new Error('NO CODE');
  const cands = [];
  for (const l of sdp.split(/\r?\n/)) { const m = l.match(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/); if (m) cands.push(`${m[1]}~${m[2]}`); }      // (component 1 only; the first is the best)
  cands.sort((a, b) => (a.includes(':') ? 1 : 0) - (b.includes(':') ? 1 : 0));      // plain IPv4 addresses first, IPv6 after
  return [CODE_TAG + kind, ufrag, pwd, b64u(fp.split(':').map((h) => parseInt(h, 16))), ...cands.slice(0, 4)].join('|');
}
/** the other way: rebuild an SDP a browser accepts. kind: 'o' = the host's offer, 'a' = the friend's answer */
export function unpackCode(code, kind) {
  const p = String(code).trim().split('|');
  if (p[0] !== CODE_TAG + kind || p.length < 5) throw new Error('BAD CODE');
  const [, ufrag, pwd, fpb, ...cands] = p;
  const fp = [...unb64u(fpb)].map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(':');
  const lines = ['v=0', 'o=- 8388608 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    `a=ice-ufrag:${ufrag}`, `a=ice-pwd:${pwd}`, `a=fingerprint:sha-256 ${fp}`, `a=setup:${kind === 'o' ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144'];
  cands.forEach((c, i) => { const [addr, port] = c.split('~'); lines.push(`a=candidate:${i + 1} 1 udp ${2113937151 - i} ${addr} ${port} typ host generation 0`); });
  lines.push('a=end-of-candidates');
  return lines.join('\r\n') + '\r\n';
}

// ---------------------------------------------------------------------- libraries, camera permission
const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('NO QR LIBRARY')); document.head.appendChild(s); });
export async function loadQr() { if (!window.qrcode) await loadScript('vendor/qrcode.js'); if (!window.jsQR) await loadScript('vendor/jsQR.js'); }
/** ask for the camera once, up front: it lets the browser put the phone's real address into the code (instead of a hidden name), and the scan screen then opens at once */
export async function ensureCamera() {
  try { const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); s.getTracks().forEach((t) => t.stop()); return true; } catch (e) { return false; }
}

// ---------------------------------------------------------------------- the picture
const GLYPH_R = ['1111.', '1...1', '1...1', '1111.', '1.1..', '1..1.', '1...1'];
/** the code as a canvas in the game's colours: gold squares on dark, light-purple corner marks, a little R in the middle. At most `maxPx` wide; every square is a whole number of pixels. */
export function qrCanvas(text, maxPx = 170) {
  const qr = window.qrcode(0, 'Q'); qr.addData(text, 'Byte'); qr.make();
  const n = qr.getModuleCount(), b = 4, tot = n + 2 * b, s = Math.max(2, Math.floor(maxPx / tot)), size = tot * s;
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d');
  c.fillStyle = '#0a0618'; c.fillRect(0, 0, size, size);
  const mark = (r, k) => (r < 7 && k < 7) || (r < 7 && k >= n - 7) || (r >= n - 7 && k < 7);
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) { c.fillStyle = mark(r, k) ? '#cdb9ff' : '#ffe45a'; c.fillRect((k + b) * s, (r + b) * s, s, s); }
  let L = Math.round(n * 0.17); if (L % 2 === 0) L++;                   // an odd number of squares wide, in the middle
  const x0 = (b + Math.floor((n - L) / 2)) * s, w = L * s;
  c.fillStyle = '#0a0618'; c.fillRect(x0 - s, x0 - s, w + 2 * s, w + 2 * s); c.fillStyle = '#241a52'; c.fillRect(x0, x0, w, w);
  const cell = Math.max(1, Math.floor(w / 9)); c.fillStyle = '#ffe45a';
  GLYPH_R.forEach((row, r) => [...row].forEach((ch, k) => { if (ch === '1') c.fillRect(x0 + Math.floor((w - 5 * cell) / 2) + k * cell, x0 + Math.floor((w - 7 * cell) / 2) + r * cell, cell, cell); }));
  return cv;
}

// ---------------------------------------------------------------------- the scanner
/** open the camera and look for a code ~10 times a second. onCode(text) for each one found; `preview` (a small canvas) shows what the camera sees. Returns { stop() }. */
export async function startScan(onCode, preview) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  const video = document.createElement('video'); video.setAttribute('playsinline', ''); video.muted = true; video.srcObject = stream;
  video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none'; document.body.appendChild(video);
  await video.play();
  const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true }), pc = preview ? preview.getContext('2d') : null;
  let stopped = false, timer = null;
  const tick = () => {
    timer = null; if (stopped) return;
    const t0 = performance.now();
    if (video.videoWidth) {
      const sc = Math.min(1, 400 / video.videoWidth); cv.width = Math.round(video.videoWidth * sc); cv.height = Math.round(video.videoHeight * sc);
      c.drawImage(video, 0, 0, cv.width, cv.height);
      if (pc) pc.drawImage(video, 0, 0, preview.width, preview.height);
      const img = c.getImageData(0, 0, cv.width, cv.height), d = img.data;
      for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }      // our code is light on dark: flip the picture, then one normal look is enough (jsQR's own onlyInvert option is broken)
      const r = window.jsQR(d, img.width, img.height, { inversionAttempts: 'dontInvert' });
      if (r && r.data) onCode(r.data);
    }
    // the next look comes only after the game has had time to draw: a slow phone must never stall the screen (a stalled screen makes the page reload itself)
    if (!stopped) timer = setTimeout(tick, Math.max(120, (performance.now() - t0) * 2));
  };
  timer = setTimeout(tick, 100);
  return { stop() { stopped = true; clearTimeout(timer); stream.getTracks().forEach((t) => t.stop()); video.remove(); } };
}
