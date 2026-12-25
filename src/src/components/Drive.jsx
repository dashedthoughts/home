import { useEffect, useRef, useState } from 'react';
import reelOf from '../lib/reel.js';
import { gather } from '../lib/ahead.js';

// The home page's drive: past the Tower and over the bridge, out of a tunnel and into the next, filmed out of the game itself (tools/film), one exact
// picture at a time, in one take that ends where it begins. A film starts at once on any graphics chip; the engine is only fetched where somebody drives.
// media/drive/<wide|tall>-<street|outrun>: .av1.mp4, .hevc.mp4 (both in full size), .h264.mp4 (smaller, plays everywhere), .webp = its first picture (site.css lays it underneath, template.html
// asks for it early), .json = the speedometer, ten numbers a second, .reel = the same film as single pictures (lib/reel.js), fetched only
// where a phone refuses to start a video.
// It is fetched while it stands, unseen, on the very picture the page already shows, and starts when enough of it is here to run without a stop (lib/ahead.js).
// A line too slow for the big film gets the light one; too slow for that too: the picture stands until the whole film is here.
// It runs for everybody without a press, also with less motion or a saved line: the owner decided. Its own small button stops it.
const DIR = './media/drive/', TALL = '(max-aspect-ratio: 11/10)', TAKE = '?8'; // TAKE: count it up with every new film, here, in site.css and in template.html, or a browser shows the old one
const mood = () => (document.documentElement.dataset.mood === 'outrun' ? 'outrun' : 'street');
// the smaller film only where the chip itself reads it; the other one plays on everything
let can = null;
/** which films this machine plays without effort, the best one first. h264 is the small picture that plays everywhere */
const plays = () => (can ??= (async () => {
  const [[w, h], out] = [window.matchMedia(TALL).matches ? [1680, 1200] : [2560, 1440], []];
  for (const [kind, codecs, bitrate] of [['av1', 'av01.0.12M.10', 6e6], ['hevc', 'hvc1.1.6.L150.B0', 8e6]]) { try { const r = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: `video/mp4; codecs="${codecs}"`, width: w, height: h, bitrate, framerate: 60 } }); if (r.supported && r.smooth && r.powerEfficient) out.push(kind); } catch { /* it cannot say: then not */ } }
  return [...out, 'h264', ...(out.includes('av1') ? [] : ['av1'])];
})());

/** the page is there and its first picture is drawn: only now may a film take the line. A slow stranger's server (the big letters, a brand mark)
    does not hold it up: once our own first picture has arrived, the rest of the page gets a second more and no longer */
const settled = (pic, then) => {
  let t = 0, off = false, gone = false; const go = () => { window.removeEventListener('load', go); clearTimeout(t); if (off || gone) return; gone = true; requestAnimationFrame(() => { t = setTimeout(() => { if (!off) then(); }, 0); }); };
  if (document.readyState === 'complete') go(); else {
    window.addEventListener('load', go); t = setTimeout(go, 4000);
    const i = new Image(); i.onload = () => { if (!off && !gone) { clearTimeout(t); t = setTimeout(go, 1000); } }; i.src = pic; // the same file the page itself is waiting for: not a second download
  }
  return () => { off = true; clearTimeout(t); window.removeEventListener('load', go); };
};

// onSpeed(km/h) five times a second
export default function Drive({ className = '', label, paused = false, onSpeed }) {
  const film = useRef(null), still = useRef(null), now = useRef({}); now.current.paused = paused; now.current.onSpeed = onSpeed;
  const [name, setName] = useState(null), [state, setState] = useState('loading'); // then live (the film), reel (its pictures) or failed
  useEffect(() => {
    const q = window.matchMedia(TALL), look = () => setName(`${DIR}${q.matches ? 'tall' : 'wide'}-${mood()}`); look();
    q.addEventListener('change', look); window.addEventListener('nc2:mood', look);
    return () => { q.removeEventListener('change', look); window.removeEventListener('nc2:mood', look); };
  }, []);
  useEffect(() => { now.current.go?.(); }, [paused]);

  useEffect(() => {
    const v = film.current; if (!name || !v) return undefined;
    let dead = false, seen = true, open = false, asked = false, refused = false, speeds = [], left = [], pics = null, watch = 0; setState('loading');
    let held = true, primed = false, shown = false, count = null, dry = 0, stops = 0, whole = null, blob = ''; // held: it stands and fills up
    const wanted = () => open && seen && !document.hidden && !now.current.paused;
    const go = () => {
      if (dead) return;
      if (!wanted()) { v.pause(); pics?.pause(); count?.(); count = null; return; }
      if (!asked) { // the first time it may run. Somebody who stopped it never pays for it
        asked = true; fetch(`${name}.json${TAKE}`).then((r) => r.json()).then((s) => { speeds = s; }).catch(() => {});
        plays().then((s) => { if (dead) return; left = [...s]; take(); });
      }
      if (!v.getAttribute('src')) return;
      pics?.play();
      if (held && primed) { fill(); return; }
      v.play().catch((e) => { if (e.name === 'NotAllowedError') refuse(); });
      clearTimeout(watch); watch = setTimeout(() => { if (!dead && wanted() && v.paused && !(held && primed)) refuse(); }, 2500); // refused without a word
    };
    const take = (src) => { held = true; primed = false; count?.(); count = null; v.src = src || `${name}.${left.shift()}.mp4${TAKE}`; go(); };
    const fill = () => { count ||= gather(v, { ready: () => { count = null; roll(); }, slow: () => { count = null; lighter(); } }); };
    // it comes up while it still stands: the same picture as underneath, so nobody sees the change; then it moves
    const roll = () => { if (dead) return; held = false; if (!shown) { shown = true; live(); setTimeout(go, 180); } else go(); };
    const lighter = () => {
      if (dead) return; const i = left.indexOf('h264'); if (i >= 0) { left.splice(0, i); take(); return; }
      if (blob) { roll(); return; } if (whole) return; // it is all here already, or on its way
      const url = v.currentSrc || v.src; whole = new AbortController(); v.removeAttribute('src'); v.load(); /* one download, not two; the picture underneath stands in */ fetch(url, { signal: whole.signal }).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => { if (dead) return; blob = URL.createObjectURL(b); take(blob); }).catch(() => { if (!dead) { whole = null; pictures(); } });
    };
    // the line dropped while it ran: better one short stop than a stutter
    const thin = () => { clearTimeout(dry); dry = setTimeout(() => { if (dead || held || blob || v.seeking || v.paused || v.readyState > 2) return; held = true; v.pause(); if (++stops > 1) lighter(); else fill(); }, 350); };
    const started = () => { if (dead) return; if (held) { primed = true; if (pics) { held = false; live(); return; } v.pause(); fill(); return; } live(); };
    // A phone saving its battery starts no video by itself: the pictures move instead, and the first real touch tries the film again
    // (touchend and click count as one there, pointerdown does not).
    const hands = (on) => { for (const k of ['touchend', 'click']) window[on ? 'addEventListener' : 'removeEventListener'](k, go, { capture: true, passive: true }); };
    const refuse = () => { if (dead || !wanted()) return; if (!refused) { refused = true; hands(true); } pictures(); };
    const pictures = () => {
      if (pics) return;
      pics = reelOf(still.current, `${name}.reel${TAKE}`, { onLive: () => { if (!dead && pics) setState('reel'); }, onLost: () => { if (!dead && pics) setState('failed'); } });
      if (wanted()) pics.play();
    };
    const live = () => { if (dead) return; setState('live'); refused = false; hands(false); const p = pics; pics = null; shown = true; if (p) setTimeout(p.end, 500); }; // the film fades in over them
    const lost = () => { if (dead || !v.getAttribute('src')) return; if (left.length) take(); else pictures(); };
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((l) => { seen = l.at(-1).isIntersecting; go(); }) : null; io?.observe(v);
    v.muted = true; v.addEventListener('playing', started); v.addEventListener('waiting', thin); v.addEventListener('error', lost); document.addEventListener('visibilitychange', go);
    now.current.go = go;
    const wait = settled(`${name}.webp${TAKE}`, () => { open = true; go(); });
    const tick = setInterval(() => { if (speeds.length && wanted() && (pics || !v.paused)) now.current.onSpeed?.(speeds[Math.floor((pics ? pics.at() : v.currentTime) * 10) % speeds.length]); }, 200);
    return () => {
      dead = true; now.current.go = null; clearInterval(tick); clearTimeout(watch); wait(); hands(false); pics?.end(); io?.disconnect(); document.removeEventListener('visibilitychange', go);
      count?.(); clearTimeout(dry); whole?.abort(); if (blob) URL.revokeObjectURL(blob);
      v.removeEventListener('playing', started); v.removeEventListener('waiting', thin); v.removeEventListener('error', lost); v.pause(); v.removeAttribute('src'); v.load();
    };
  }, [name]);

  return (
    <div className={`drive drive--${state} ${className}`} role="img" aria-label={label}>
      <canvas ref={still} aria-hidden="true" />
      <video ref={film} muted loop playsInline disablePictureInPicture preload="auto" tabIndex={-1} aria-hidden="true" />
    </div>
  );
}
