// The film of the home page's drive, on whatever box it is given. It begins on the still first screen, before the real page is there, and moves
// over into the real page without a stop: the first pictures move while the name is still being written.
// media/drive/<wide|tall>-<street|outrun>: .av1.mp4, .hevc.mp4 (both in full size), .h264.mp4 (plays everywhere), .webp = its first picture (site.css lays it underneath, template.html
// asks for it early), .json = the speedometer, ten numbers a second, .reel = the same film as single pictures (lib/reel.js), fetched only
// where a phone refuses to start a video.
// It is fetched while it stands, unseen, on the very picture the page already shows, and starts when enough of it is here to run without a stop (lib/ahead.js).
// A line too slow for the big film gets the light one; too slow for that too: the picture stands until the whole film is here.
// It runs for everybody without a press, also with less motion or a saved line: the owner decided. Its own small button stops it.
import reelOf from './reel.js';
import { gather, readyAhead } from './ahead.js';

const DIR = './media/drive/', TAKE = '?9'; // TAKE: count it up with every new film, here, in site.css and in template.html, or a browser shows the old one
export const TALL = '(max-aspect-ratio: 11/10)';
export const filmNow = () => `${DIR}${window.matchMedia(TALL).matches ? 'tall' : 'wide'}-${document.documentElement.dataset.mood === 'outrun' ? 'outrun' : 'street'}`;
const KEY = 'nc2:drive'; // 'off': this visitor stopped the drive, and it stays stopped
export const resting = () => { try { return localStorage.getItem(KEY) === 'off'; } catch { return false; } };
export const rest = (on) => { try { localStorage.setItem(KEY, on ? 'off' : 'on'); } catch { /* private mode */ } };

let can = null, early = null; // early: the film that runs before there is a page
/** which films this machine plays without effort, the best one first. h264 plays everywhere */
const plays = () => (can ??= (async () => {
  const [width, height] = window.matchMedia(TALL).matches ? [1680, 1200] : [2560, 1440];
  const out = await Promise.all([['av1', 'av01.0.12M.10', 6e6], ['hevc', 'hvc1.1.6.L150.B0', 8e6]].map(async ([kind, codecs, bitrate]) => { try { const r = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: `video/mp4; codecs="${codecs}"`, width, height, bitrate, framerate: 60 } }); return r.supported && r.smooth && r.powerEfficient && kind; } catch { return false; /* it cannot say: then not */ } }));
  return [...out.filter(Boolean), 'h264', ...(out[0] ? [] : ['av1'])];
})());
/** then(), once the first picture is drawn: before that the film takes nothing from the line */
const pictured = (pic, then) => {
  let off = false, t = setTimeout(() => go(), 4000); const i = new Image(), go = () => { if (off) return; off = true; clearTimeout(t); then(); };
  i.onload = () => { if (off) return; clearTimeout(t); t = setTimeout(go, 60); }; i.src = pic; // the same file the page itself is waiting for: not a second download
  return () => { off = true; clearTimeout(t); };
};
const el = (tag, set) => { const e = document.createElement(tag); for (const [k, v] of Object.entries({ 'aria-hidden': 'true', ...set })) e.setAttribute(k, v); return e; };

/** → { name, at(box): move over into another box, pause(on), onSpeed (km/h, five times a second), end } */
export function ride(box, name, paused = false) {
  const v = el('video', { loop: '', playsinline: '', muted: '', preload: 'auto', tabindex: -1, disablepictureinpicture: '' }), still = el('canvas'), me = { name, onSpeed: null };
  let dead = false, seen = true, open = false, asked = false, refused = false, speeds = [], left = [], pics = null, watch = 0, state = '';
  let held = true, primed = false, shown = false, count = null, dry = 0, stops = 0, chokes = 0, since = 0, whole = null, blob = ''; // held: it stands and fills up
  const say = (s) => { box.classList.remove(`drive--${state}`); state = s; box.classList.add(`drive--${s}`); }; // loading, then live (the film), reel (its pictures) or failed
  const wanted = () => open && seen && !document.hidden && !paused;
  const go = () => {
    if (dead) return;
    if (!wanted()) { v.pause(); pics?.pause(); count?.(); count = null; if (whole?.stop) { const { stop } = whole; whole.stop = null; stop.abort(); } return; }
    if (!asked) { // the first time it may run. Somebody who stopped it never pays for it
      asked = true; fetch(`${name}.json${TAKE}`, { priority: 'low' }).then((r) => r.json()).then((s) => { speeds = s; }).catch(() => {});
      plays().then((s) => { if (dead) return; left = [...s]; take(); });
    }
    if (whole) bring();
    if (!v.getAttribute('src')) return;
    pics?.play();
    if (held && primed) { fill(); return; }
    v.play().catch((e) => { if (e.name === 'NotAllowedError') refuse(); });
    clearTimeout(watch); watch = setTimeout(() => { if (!dead && wanted() && v.paused && !(held && primed)) refuse(); }, 2500); // refused without a word
  };
  const take = (src) => { since = performance.now(); held = true; primed = false; count?.(); count = null; v.src = src || `${name}.${left.shift()}.mp4${TAKE}`; go(); };
  const fill = () => { count ||= gather(v, { since, ready: () => { count = null; roll(); }, slow: () => { count = null; lighter(); } }); };
  // it comes up while it still stands: the same picture as underneath, so nobody sees the change; then it moves
  const roll = () => { if (dead) return; held = false; if (!shown) { shown = true; live(); setTimeout(go, 180); } else go(); };
  const lighter = () => {
    if (dead) return; const i = left.indexOf('h264'); if (i >= 0) { left.splice(0, i); take(); return; }
    if (blob) { roll(); return; } if (whole) return; // it is all here already, or on its way
    whole = { url: v.currentSrc || v.src, bits: [], have: 0, stop: null, tries: 0 }; v.removeAttribute('src'); v.load(); /* one download, not two; the picture underneath stands in */ bring();
  };
  // the whole of it, but only while somebody looks: on such a line the pictures further down need the room more. It goes on where it stopped
  const bring = async () => {
    const w = whole; if (dead || !w || w.stop || blob) return; const stop = w.stop = new AbortController();
    try {
      const r = await fetch(w.url, { signal: stop.signal, ...(w.have ? { headers: { Range: `bytes=${w.have}-` } } : {}) }); if (!r.ok) throw new Error(r.status);
      if (w.have && r.status !== 206) { w.bits = []; w.have = 0; }
      for (const pieces = r.body.getReader(); ;) { const { done, value } = await pieces.read(); if (done) break; w.bits.push(value); w.have += value.length; }
      if (dead) return; blob = URL.createObjectURL(new Blob(w.bits, { type: 'video/mp4' })); whole = null; take(blob);
    } catch { if (dead || w.stop !== stop) return; w.stop = null; if (++w.tries > 3) { whole = null; pictures(); } else setTimeout(() => { if (wanted()) bring(); }, 1500); }
  };
  // the line dropped while it ran: better one short stop than a stutter
  const thin = () => { clearTimeout(dry); dry = setTimeout(() => { if (dead || held || blob || v.seeking || v.paused || v.readyState > 2) return; if (readyAhead(v) > 1 && ++chokes < 4) return; /* it is all here, the machine was busy for a moment (the page is being built): it catches up by itself */ since = 0; held = true; v.pause(); if (++stops > 1) lighter(); else fill(); }, 350); };
  const started = () => { if (dead) return; if (held) { primed = true; if (pics) { held = false; live(); return; } v.pause(); fill(); return; } live(); };
  // A phone saving its battery starts no video by itself: the pictures move instead, and the first real touch tries the film again
  // (touchend and click count as one there, pointerdown does not).
  const hands = (on) => { for (const k of ['touchend', 'click']) window[on ? 'addEventListener' : 'removeEventListener'](k, go, { capture: true, passive: true }); };
  const refuse = () => { if (dead || !wanted()) return; if (!refused) { refused = true; hands(true); } pictures(); };
  const pictures = () => {
    if (pics) return;
    pics = reelOf(still, `${name}.reel${TAKE}`, { onLive: () => { if (!dead && pics) say('reel'); }, onLost: () => { if (!dead && pics) say('failed'); } });
    if (wanted()) pics.play();
  };
  const live = () => { if (dead) return; say('live'); refused = false; hands(false); const p = pics; pics = null; shown = true; if (p) setTimeout(p.end, 500); }; // the film fades in over them
  const lost = () => { if (dead || !v.getAttribute('src')) return; if (left.length) take(); else pictures(); };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((l) => { seen = l.at(-1).isIntersecting; go(); }) : null;
  me.at = (b) => { box = b; b.append(still, v); if (state) b.classList.add(`drive--${state}`); io?.disconnect(); io?.observe(b); }; // in one go: a film that is back in the page at once does not stop
  me.pause = (on) => { paused = on; go(); };
  v.muted = true; say('loading'); me.at(box); v.addEventListener('playing', started); v.addEventListener('waiting', thin); v.addEventListener('error', lost); document.addEventListener('visibilitychange', go);
  const wait = pictured(`${name}.webp${TAKE}`, () => { open = true; go(); });
  const tick = setInterval(() => {
    if (!box.isConnected) { me.end(); return; } // the still screen went away and no page took the film over
    if (speeds.length && wanted() && (pics || !v.paused)) me.onSpeed?.(speeds[Math.floor((pics ? pics.at() : v.currentTime) * 10) % speeds.length]);
  }, 200);
  me.end = () => {
    if (dead) return; dead = true; if (early === me) early = null; clearInterval(tick); clearTimeout(watch); wait(); hands(false); pics?.end(); io?.disconnect(); document.removeEventListener('visibilitychange', go);
    count?.(); clearTimeout(dry); whole?.stop?.abort(); if (blob) URL.revokeObjectURL(blob); box.classList.remove(`drive--${state}`); still.remove(); v.remove();
    v.removeEventListener('playing', started); v.removeEventListener('waiting', thin); v.removeEventListener('error', lost); v.pause(); v.removeAttribute('src'); v.load();
  };
  return me;
}

/** on the still first screen (static.jsx), as soon as this code is there: long before React is (first.js) */
export function begin() {
  const box = !document.documentElement.classList.contains('deep') && document.querySelector('[data-static] .drive'); if (!box || early || resting()) return;
  plays(); early = ride(box, filmNow()); const n = document.querySelector('[data-static] .hero__tele b'); early.onSpeed = (k) => { if (n) n.textContent = `${k} KM/H`; };
}
/** for the real page: the film that is running already, or a new one */
export function board(box, name, paused) {
  const r = early; early = null; if (r && r.name === name) { r.at(box); r.pause(paused); return r; } r?.end(); return ride(box, name, paused);
}
