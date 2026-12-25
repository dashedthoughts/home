import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { dwell } from '../lib/dwell.js';

/* global __CHHAT_STILL__ */ // the painter's file beside this one, named by the build (tools/workers.mjs)
/** one picture, drawn on another thread. → null where that cannot be done */
const still = (ask) => new Promise((done) => {
  if (typeof __CHHAT_STILL__ === 'undefined' || typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function') { done(null); return; }
  let w; const end = (v) => { clearTimeout(late); w?.terminate(); done(v); }, late = setTimeout(end, 8000, null);
  try { w = new Worker(new URL(__CHHAT_STILL__, import.meta.url)); w.onmessage = (e) => end(e.data); w.onerror = () => end(null); w.postMessage(ask); } catch { end(null); }
});

// A small card for the generative pieces. The thumbnail is the piece itself: its code downloads only
// when the card scrolls into view, draws one frame (Diwali night), and plays while hovered.
export default function PieceCard() {
  const card = useRef(null), cv = useRef(null);
  useEffect(() => {
    let alive = true, r = null, raf = 0, t = 15.3, last = 0, hover = false, off = () => {};
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, box = () => { const b = cv.current.parentElement.getBoundingClientRect(); return [b.width, b.height, Math.min(2, devicePixelRatio || 1)]; };
    const fit = (s) => { cv.current.style.width = `${s.width}px`; cv.current.style.height = `${s.height}px`; };
    const engine = async () => { // here on the page itself: to play, or where there is no other thread to draw on
      const { createRenderer } = await import('../pieces/chhat/render.js');
      if (!alive || r) return;
      r = createRenderer(cv.current, { calm }); fit(r.size(...box())); r.draw(t);
    };
    const loop = (now) => {
      if (hover) raf = requestAnimationFrame(loop);
      if (now - last < 1000 / 30 - 4) return; // 30 pictures a second, as on its own page
      t = (t + Math.min(0.1, (now - last) / 1000)) % 24;
      last = now;
      r.draw(t);
    };
    const enter = () => { off(); hover = true; off = dwell(async () => { if (calm) return; await engine().catch(() => {}); if (!r || !hover) return; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }); };
    const leave = () => { off(); hover = false; cancelAnimationFrame(raf); };
    const el = card.current;
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting || r) return;
      io.disconnect();
      const [w, h, dpr] = box(), s = await still({ w, h, dpr, t, calm });
      if (!alive || r) return;
      if (!s) { engine(); return; }
      cv.current.width = s.pic.width; cv.current.height = s.pic.height; fit(s);
      cv.current.getContext('2d', { alpha: false }).drawImage(s.pic, 0, 0); s.pic.close();
    }, { rootMargin: '200px' });
    io.observe(el);
    return () => {
      alive = false; leave(); io.disconnect();
      el.removeEventListener('pointerenter', enter); el.removeEventListener('pointerleave', leave);
    };
  }, []);
  return (
    <Link to="/chhat" className="piece" ref={card}>
      <span className="piece__thumb" aria-hidden="true"><canvas ref={cv} /></span>
      <span className="piece__body">
        <span className="piece__k">PIECES · 01 · GENERATIVE</span>
        <b className="piece__title"><span lang="hi">छत</span> · Chhat</b>
        <span className="piece__tag">A year on an Indian terrace in 24 seconds: mangoes, monsoon, diyas, fog and kites. Every dot is drawn by the code beside it.</span>
        <span className="piece__go">WATCH ▸</span>
      </span>
    </Link>
  );
}
