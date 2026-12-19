// The loading screen: a page overlay (so it paints at once, before the heavy work of building a match starts). show() when a match is about to be built, hide() once its first frame is drawn.
let el = null, bar = null, t0 = 0;
const make = () => {
  if (el) return;
  const st = document.createElement('style');
  st.textContent = '#loading{position:fixed;inset:0;z-index:150;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#120a30;font-family:monospace;color:#ffd646}#loading h1{margin:0;font-size:34px;letter-spacing:6px}#loading p{margin:0;font-size:13px;letter-spacing:3px;color:#cdb9ff}#loading .track{width:min(60vw,260px);height:8px;background:#2a1d5a;overflow:hidden}#loading .bar{width:40%;height:100%;background:#ffec28;animation:ldslide 0.9s linear infinite}@keyframes ldslide{from{margin-left:-40%}to{margin-left:100%}}';
  document.head.appendChild(st);
  el = document.createElement('div'); el.id = 'loading'; el.innerHTML = '<h1>RUCKUS</h1><div class="track"><div class="bar"></div></div><p>LOADING...</p>';
  document.body.appendChild(el);
};
export const Loading = {
  show() { make(); t0 = performance.now(); el.style.display = 'flex'; },
  /** hide it after the next two drawn frames (and never before it has been up for a moment, so it does not just blink) */
  hide() {
    if (!el || el.style.display === 'none') return;
    const done = () => { el.style.display = 'none'; };
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, Math.max(0, 350 - (performance.now() - t0)))));
  },
};
