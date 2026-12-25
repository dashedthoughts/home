import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { dwell } from '../lib/dwell.js';

// A small card for the generative pieces. The thumbnail is the piece itself: its code downloads only
// when the card scrolls into view, draws one frame (Diwali night), and plays while hovered.
export default function PieceCard() {
  const card = useRef(null), cv = useRef(null);
  useEffect(() => {
    let alive = true, r = null, raf = 0, t = 15.3, last = 0, hover = false, off = () => {};
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = () => {
      const b = cv.current.parentElement.getBoundingClientRect();
      const s = r.size(b.width, b.height, Math.min(2, devicePixelRatio || 1));
      cv.current.style.width = `${s.width}px`; cv.current.style.height = `${s.height}px`;
      r.draw(t);
    };
    const loop = (now) => {
      if (hover) raf = requestAnimationFrame(loop);
      if (now - last < 1000 / 30 - 4) return; // 30 pictures a second, as on its own page
      t = (t + Math.min(0.1, (now - last) / 1000)) % 24;
      last = now;
      r.draw(t);
    };
    const enter = () => { off(); off = dwell(() => { if (!r || calm) return; hover = true; last = performance.now(); raf = requestAnimationFrame(loop); }); };
    const leave = () => { off(); hover = false; cancelAnimationFrame(raf); };
    const el = card.current;
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting || r) return;
      io.disconnect();
      const { createRenderer } = await import('../pieces/chhat/render.js');
      if (!alive) return;
      r = createRenderer(cv.current, { calm });
      draw();
    }, { rootMargin: '200px' });
    io.observe(el);
    return () => {
      alive = false; off(); io.disconnect(); cancelAnimationFrame(raf);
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
