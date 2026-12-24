// One big view for everything that is looked at: the pages of a deck, the photographs. It fills the window.
// Turn: the bar, a swipe, the arrow keys. Enlarge: two fingers, a double tap, the wheel with Ctrl, the + button.
// Leave: the cross, Escape, a click beside the picture. The keyboard then goes back to where it came from.
//
//   const Viewer = lazy(() => import('./Viewer.jsx'));                      (a small file, fetched when first wanted)
//   {open && <Viewer items={[...]} at={3} onTurn={(i) => ...} onClose={() => ...} label="Photographs" from={button} />}
//
// items: { src, alt } and, where known, w and h in real pixels (saves a jump), small (a tiny copy to show until src is
//   there: needs w and h, a good guess will do), tall (a page to read: as wide as the window, scrolls down).
// from:  what gets the focus back (else whatever had it).   turn: on an upright phone a wide picture lies along the long side.
// full:  the caller has just put the page on the whole screen for this: leaving one leaves the other.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { calm, focusOn } from '../lib/scroll.js';
import { can, on, subscribe, toggle } from '../lib/fullscreen.js';

const pad = (n) => String(n).padStart(2, '0');
const far = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

export default function Viewer({ items, at, onTurn, onClose, label, from, turn = false, full = false }) {
  const n = items.length, it = items[at];
  const box = useRef(null), view = useRef(null), sheet = useRef(null), pic = useRef(null), out = useRef(null);
  const g = useRef({ k: 1, raf: 0, start: null, tap: null, pinch: null }).current; // the enlargement and the fingers
  const screen = useRef({ ours: full, together: full }).current; // who asked for the full screen
  const [big, setBig] = useState(false);
  const [dir, setDir] = useState(0);
  const told = useRef(false); if (big) told.current = true; // whoever has enlarged a page needs no hint
  const [read, setRead] = useState({}); // sizes nobody told us, or told us wrongly, read from the pictures
  const w0 = read[it.src]?.[0] || it.w, h0 = read[it.src]?.[1] || it.h;

  // ---- in and out
  useLayoutEffect(() => { // first, so that there is a size to lay the picture out in
    const d = box.current, back = from || document.activeElement;
    d.showModal(); focusOn(out.current);
    const stop = subscribe(() => { if (!on() && screen.together) d.close(); });
    return () => { stop(); if (screen.ours && on()) toggle(); if (back?.isConnected) focusOn(back); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // ---- where the picture lies
  const fit = useCallback(() => {
    const W = view.current.clientWidth, H = view.current.clientHeight, r = w0 / h0, lies = turn && !it.tall && W <= 760 && H > W && r > 1.05;
    const w = it.tall ? Math.min(W, w0, 1100) : Math.min(...(lies ? [H, W * r] : [W, H * r]), w0); // never past its real pixels
    return { W, H, w, h: w / r, lies, most: Math.min(4, Math.max(2, w0 / w)) };
  }, [w0, h0, turn, it.tall]);
  /** draw it k times as large; what is under (x, y) stays there */
  const lay = useCallback((k, x, y) => {
    const v = view.current, s = sheet.current; if (!v || !s || !w0) return;
    const f = fit(), a = s.getBoundingClientRect(), b = v.getBoundingClientRect();
    const px = x ?? b.left + f.W / 2, py = y ?? b.top + f.H / 2, fx = a.width ? (px - a.left) / a.width : 0.5, fy = a.height ? (py - a.top) / a.height : it.tall ? 0 : 0.5;
    g.k = Math.min(f.most, Math.max(1, k));
    const w = f.w * g.k, h = f.h * g.k, sw = f.lies ? h : w, sh = f.lies ? w : h;
    Object.assign(s.style, { width: `${sw}px`, height: `${sh}px` });
    Object.assign(pic.current.style, { width: `${w}px`, height: `${h}px`, transform: `translate(-50%, -50%)${f.lies ? ' rotate(90deg)' : ''}` });
    v.scrollLeft = Math.max(0, (f.W - sw) / 2) + fx * sw - (px - b.left);
    v.scrollTop = Math.max(0, (f.H - sh) / 2) + fy * sh - (py - b.top);
    setBig(g.k > 1.02);
  }, [fit, g, w0, it.tall]);
  const zoom = useCallback((k, x, y) => {
    cancelAnimationFrame(g.raf);
    if (calm()) { lay(k, x, y); return; }
    const a = g.k, t0 = performance.now(), step = (t) => { const q = Math.min(1, Math.max(0, (t - t0) / 170)); lay(a + (k - a) * (1 - (1 - q) ** 3), x, y); if (q < 1) g.raf = requestAnimationFrame(step); };
    g.raf = requestAnimationFrame(step);
  }, [g, lay]);
  const swap = useCallback((x, y) => { // a document grows from where its lines begin
    const m = fit().most, r = view.current.getBoundingClientRect();
    zoom(g.k > 1.02 ? 1 : Math.min(m, 2.5), x ?? (it.tall ? r.left : undefined), y ?? (it.tall ? r.top : undefined));
  }, [fit, g, zoom, it.tall]);
  useLayoutEffect(() => { // another picture, or another size of window: whole again
    cancelAnimationFrame(g.raf); lay(1);
    if (it.tall) view.current.scrollTop = 0;
    const ro = new ResizeObserver(() => lay(g.k > 1.02 ? g.k : 1, undefined, it.tall ? view.current.getBoundingClientRect().top : undefined)); ro.observe(view.current);
    return () => { ro.disconnect(); cancelAnimationFrame(g.raf); };
  }, [at, g, it.tall, lay]);

  const go = useCallback((d) => { const to = at + d; if (to < 0 || to >= n) return false; setDir(d); setBig(false); onTurn(to); return true; }, [at, n, onTurn]);
  const ready = (e) => {
    const im = e.currentTarget; if (!it.w || Math.abs(im.naturalWidth / it.w - 1) > 0.02) setRead((m) => ({ ...m, [it.src]: [im.naturalWidth, im.naturalHeight] }));
    im.style.backgroundImage = 'none';
    for (const k of [at + 1, at - 1]) if (items[k]) new Image().src = items[k].src; // the neighbours, once this one is here
  };

  const wide = () => { screen.ours = !on(); screen.together = false; toggle(); };

  useEffect(() => {
    const key = (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      const v = view.current, side = { ArrowRight: 1, ArrowLeft: -1 }[e.key], down = { ArrowDown: 0.16, ArrowUp: -0.16, PageDown: 0.85, PageUp: -0.85 }[e.key], soft = { behavior: calm() ? 'instant' : 'smooth' };
      if (side) {
        e.preventDefault();
        const room = side > 0 ? v.scrollWidth - v.clientWidth - v.scrollLeft : v.scrollLeft;
        if (g.k > 1.02 && room > 2) v.scrollBy({ left: side * v.clientWidth * 0.3, ...soft }); else go(side);
      } else if (down) {
        e.preventDefault();
        if (v.scrollHeight > v.clientHeight + 2) v.scrollBy({ top: down * v.clientHeight, ...soft }); else if (Math.abs(down) > 0.5) go(Math.sign(down));
      } else if (e.key === '+' || e.key === '=') zoom(g.k * 1.5); else if (e.key === '-' || e.key === '0') zoom(e.key === '0' ? 1 : g.k / 1.5);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [g, go, zoom]);

  // ---- two fingers, and the wheel with Ctrl (what a trackpad sends for a pinch). The browser must not enlarge the bar along with it
  useEffect(() => {
    const v = view.current, stop = (e) => { if (e.cancelable) e.preventDefault(); };
    const begin = (e) => { if (e.touches.length !== 2) return; stop(e); settle(); g.start = null; g.tap = null; g.pinch = { d: far(e.touches[0], e.touches[1]), k: g.k }; };
    const move = (e) => { if (!g.pinch || e.touches.length !== 2) return; stop(e); const [a, b] = e.touches; lay(g.pinch.k * far(a, b) / g.pinch.d, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); };
    const end = (e) => { if (e.touches.length < 2) g.pinch = null; };
    const wheel = (e) => { if (!e.ctrlKey) return; stop(e); cancelAnimationFrame(g.raf); lay(g.k * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY); };
    const all = [['touchstart', begin], ['touchmove', move], ['touchend', end], ['touchcancel', end], ['wheel', wheel], ['gesturestart', stop]];
    for (const [t, f] of all) v.addEventListener(t, f, { passive: false });
    return () => { for (const [t, f] of all) v.removeEventListener(t, f); };
  }, [g, lay]);

  // ---- one finger, or the mouse: along the picture turns it over, twice enlarges it, and an enlarged one is pulled about
  const settle = () => { const s = sheet.current; if (s) Object.assign(s.style, { transition: calm() ? '' : 'transform .18s ease-out', transform: '' }); };
  const down = (e) => {
    if (!e.isPrimary || e.button) { g.start = null; return; }
    if (e.pointerType === 'mouse') { e.preventDefault(); view.current.setPointerCapture(e.pointerId); }
    g.start = { x: e.clientX, y: e.clientY, t: e.timeStamp, l: view.current.scrollLeft, u: view.current.scrollTop, big: g.k > 1.02 };
  };
  const along = (e) => { const dx = e.clientX - g.start.x, dy = e.clientY - g.start.y, lies = fit().lies; return { dx, dy, lies, run: lies && Math.abs(dy) > Math.abs(dx) ? dy : Math.abs(dx) > Math.abs(dy) ? dx : 0 }; };
  const move = (e) => {
    const s = g.start; if (!s || g.pinch || !e.isPrimary || !w0) return;
    const { dx, dy, run, lies } = along(e);
    if (s.big || (it.tall && e.pointerType === 'mouse')) { if (e.pointerType === 'mouse') { view.current.scrollLeft = s.l - dx; view.current.scrollTop = s.u - dy; } return; }
    const end = !items[at + (run < 0 ? 1 : -1)], by = run * (end ? 0.2 : 0.9); // it gives a little at the ends, and no more
    Object.assign(sheet.current.style, { transition: '', transform: lies && run === dy ? `translateY(${by}px)` : `translateX(${by}px)` });
  };
  const up = (e) => {
    const s = g.start; g.start = null; if (!s || g.pinch || !w0) return;
    g.start = s; const { dx, dy, run } = along(e); g.start = null;
    if (Math.hypot(dx, dy) < 9) {
      settle();
      const r = sheet.current.getBoundingClientRect(), beside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      if (e.pointerType === 'mouse' && beside) { box.current.close(); return; }
      if (g.tap && e.timeStamp - g.tap.t < 320 && Math.hypot(e.clientX - g.tap.x, e.clientY - g.tap.y) < 32) { g.tap = null; swap(e.clientX, e.clientY); } else g.tap = { t: e.timeStamp, x: e.clientX, y: e.clientY };
      return;
    }
    if (s.big || (it.tall && e.pointerType === 'mouse')) return;
    const flick = Math.abs(run) / Math.max(1, e.timeStamp - s.t) > 0.45;
    if (!(Math.abs(run) > (flick ? 24 : 64) && go(run < 0 ? 1 : -1))) settle();
  };

  const first = at === 0, last = at === n - 1;
  return (
    <dialog className="viewer" ref={box} aria-label={label} onClose={(e) => { if (e.target === box.current) onClose(); }}>
      <div className={`viewer__view${it.tall ? ' is-tall' : ''}${big ? ' is-big' : ''}`} ref={view} tabIndex={it.tall || big ? 0 : -1} role="group" aria-label={it.alt}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { g.start = null; settle(); }}>
        <div className={`viewer__sheet${dir ? ' is-new' : ''}`} key={at} ref={sheet} style={{ '--from': dir }}>
          <img ref={pic} src={it.src} alt={it.alt} draggable="false" onLoad={ready} style={{ visibility: w0 ? undefined : 'hidden', ...(it.small && { backgroundImage: `url("${it.small}")` }) }} />
        </div>
      </div>
      {it.tall && !told.current && <p className="viewer__hint" aria-hidden="true">Tap twice to enlarge, or turn the phone</p>}
      <div className="viewer__bar">
        <span className="viewer__label" aria-hidden="true">{label}</span>
        {n > 1 && <span className="viewer__turn">
          <button type="button" onClick={() => go(-1)} aria-disabled={first} aria-label="Previous">‹</button>
          <span className="viewer__count" aria-live="polite">{pad(at + 1)} <i>/ {pad(n)}</i></span>
          <button type="button" onClick={() => go(1)} aria-disabled={last} aria-label="Next">›</button>
        </span>}
        <span className="viewer__tools">
          <button type="button" onClick={() => swap()} aria-pressed={big} aria-label="Enlarge">{big ? '−' : '+'}</button>
          {can() && <button type="button" className="viewer__full" onClick={wide} aria-label="Full screen">⤢</button>}
          <button type="button" className="viewer__x" ref={out} onClick={() => box.current.close()} aria-label="Close">✕</button>
        </span>
      </div>
    </dialog>
  );
}
