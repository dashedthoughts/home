import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { calm } from '../lib/scroll.js';

// The home page's drive: past the Tower and over the bridge, out of a tunnel and into the next, filmed out of the game itself (tools/film), one exact
// picture at a time, in one take that ends where it begins. A film starts at once on any graphics chip; the engine is only fetched where somebody drives.
// media/drive/<wide|tall>-<street|outrun>: .av1.mp4, .h264.mp4, .webp = its first picture (site.css lays it underneath, template.html
// asks for it early), .json = the speedometer, ten numbers a second.
const DIR = './media/drive/', TALL = '(max-aspect-ratio: 11/10)', KEY = 'nc2:drive', TAKE = '?4'; // TAKE: count it up with every new film, here, in site.css and in template.html, or a browser shows the old one
const mood = () => (document.documentElement.dataset.mood === 'outrun' ? 'outrun' : 'street');
const saving = () => { const c = navigator.connection; return !!(c?.saveData || /2g/.test(c?.effectiveType || '')); };
const wished = () => { try { return localStorage.getItem(KEY) === 'on'; } catch { return false; } }; // somebody who has motion turned off started it by hand: it stays on
// the smaller film only where the chip itself reads it; the other one plays on everything
let small = null;
const canSmall = () => (small ??= (async () => { try { const r = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: 'video/mp4; codecs="av01.0.09M.08"', width: 1680, height: 944, bitrate: 3e6, framerate: 60 } }); return r.supported && r.smooth && r.powerEfficient; } catch { return false; } })());

// onState hears loading, live, still (motion is off, or the line is being saved: wake() starts it) or failed. onSpeed(km/h) five times a second
const Drive = forwardRef(function Drive({ className = '', label, onState, onSpeed }, ref) {
  const film = useRef(null), hear = useRef({}); hear.current = { onState, onSpeed };
  const [name, setName] = useState(null), [asked, setAsked] = useState(false), [state, setState] = useState('loading');
  useImperativeHandle(ref, () => ({ wake() { try { localStorage.setItem(KEY, 'on'); } catch { /* private mode */ } setAsked(true); setState('loading'); film.current?.play?.().catch(() => {}); } }), []);
  useEffect(() => { hear.current.onState?.(state); }, [state]);
  useEffect(() => {
    const q = window.matchMedia(TALL), look = () => setName(`${DIR}${q.matches ? 'tall' : 'wide'}-${mood()}`); look();
    q.addEventListener('change', look); window.addEventListener('nc2:mood', look);
    return () => { q.removeEventListener('change', look); window.removeEventListener('nc2:mood', look); };
  }, []);

  useEffect(() => {
    const v = film.current; if (!name || !v) return undefined;
    if (!asked && !wished() && (calm() || saving())) { setState('still'); return undefined; }
    let dead = false, seen = true, speeds = [], tick = 0, left = []; setState('loading');
    const go = () => {
      if (dead || !v.getAttribute('src')) return;
      if (!seen || document.hidden) v.pause(); else v.play().catch((e) => { if (!dead && e.name === 'NotAllowedError') { setState('still'); window.addEventListener('pointerdown', go, { once: true }); } }); // a phone saving its battery: the first touch starts it
    };
    const live = () => { if (!dead) setState('live'); };
    const lost = () => { if (dead || !v.getAttribute('src')) return; if (left.length) { v.src = `${name}.${left.shift()}.mp4${TAKE}`; go(); } else setState('failed'); };
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((l) => { seen = l.at(-1).isIntersecting; go(); }) : null; io?.observe(v);
    v.muted = true; v.addEventListener('playing', live); v.addEventListener('error', lost); document.addEventListener('visibilitychange', go);
    canSmall().then((s) => { if (dead) return; left = s ? ['av1', 'h264'] : ['h264', 'av1']; v.src = `${name}.${left.shift()}.mp4${TAKE}`; go(); });
    fetch(`${name}.json${TAKE}`).then((r) => r.json()).then((s) => { speeds = s; }).catch(() => {});
    tick = setInterval(() => { if (!v.paused && speeds.length) hear.current.onSpeed?.(speeds[Math.floor(v.currentTime * 10) % speeds.length]); }, 200);
    return () => {
      dead = true; clearInterval(tick); io?.disconnect(); document.removeEventListener('visibilitychange', go); window.removeEventListener('pointerdown', go);
      v.removeEventListener('playing', live); v.removeEventListener('error', lost); v.pause(); v.removeAttribute('src'); v.load();
    };
  }, [name, asked]);

  return (
    <div className={`drive drive--${state} ${className}`} role="img" aria-label={label}>
      <video ref={film} muted loop playsInline disablePictureInPicture preload="auto" tabIndex={-1} aria-hidden="true" />
    </div>
  );
});
export default Drive;
