import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import source from '../pieces/chhat/scene.js?raw';
import { YEAR, MONTHS } from '../pieces/chhat/scene.js';
import { createRenderer } from '../pieces/chhat/render.js';
import { createPanel } from '../pieces/chhat/panel.js';
import { can, toggle as fullScreen, useFullscreen } from '../lib/fullscreen.js';

// छत · CHHAT — a year on the terrace. The scene on the left is drawn, dot by dot, by the code on
// the right (the real source of scene.js), which follows whichever function is busiest.
// #/chhat?reel=1 is a fixed 1080×1920 layout for recording; window.__piece drives it frame by frame.

const MONTH_KEYS = MONTHS.map((m) => m[0]);
const wrap = (t) => ((t % YEAR) + YEAR) % YEAR;
const pad = (n, w = 3) => String(n).padEnd(w, ' ');
const PHONE = '(max-width: 760px) and (orientation: portrait), (max-height: 500px) and (orientation: landscape)'; // LANES.md: the two phone conditions
const say = (el, s) => { const n = el?.firstChild; if (n && n.data !== s) n.data = s; }; // the letters change, the page does not

function CodePanel({ bodyRef, stateRef }) {
  return (
    <section className="cp" aria-label="The source code of the scene">
      <header className="cp__head">
        <span>chhat.js</span>
        <span className="cp__run" ref={stateRef}><i>●</i> running · 30 fps</span>
      </header>
      <div className="cp__body" ref={bodyRef} tabIndex={0} />
    </section>
  );
}

export default function Chhat() {
  const [params] = useSearchParams();
  const reel = params.get('reel') === '1';
  const phone = useMemo(() => (reel || typeof matchMedia === 'undefined' ? { matches: false } : matchMedia(PHONE)), [reel]), full = useFullscreen();
  const calm = useMemo(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const canvasRef = useRef(null), screenRef = useRef(null), bodyRef = useRef(null), runRef = useRef(null);
  const statusRef = useRef(null), clockRef = useRef(null), scrubRef = useRef(null);
  const tRef = useRef(0), frozen = useRef(false), playingRef = useRef(true);
  const rendererRef = useRef(null), panel = useRef(null), seen = useRef({ code: true, picture: true });
  const [playing, setPlaying] = useState(true);
  const [month, setMonth] = useState(0);

  // the panel goes with the picture, unless nobody can see it
  const follow = useCallback((t) => { if (seen.current.code || reel) panel.current?.follow(t); }, [reel]);

  const paint = useCallback(() => {
    const r = rendererRef.current;
    if (!r) return null;
    const t = tRef.current;
    if (!seen.current.picture && !reel) { follow(t); return null; } // the picture is off the screen: only the code goes on
    const out = r.draw(t);
    const s = out.stats;
    // a phone has room for the counts alone: the season stands with the clock, the month is lit under the slider
    say(statusRef.current, phone.matches ? `drops ${pad(s.drops)}   boats ${s.boats}   diyas ${pad(s.diyas, 2)}   kites ${s.kites}` : `${out.season.padEnd(7, ' ')} · drops ${pad(s.drops)} · boats ${s.boats} · diyas ${pad(s.diyas, 2)} · kites ${s.kites} · ${out.month}`);
    say(clockRef.current, `${phone.matches ? `${out.season} · ` : ''}t ${t.toFixed(2).padStart(5, '0')}s`);
    if (scrubRef.current && document.activeElement !== scrubRef.current) scrubRef.current.value = String(t);
    follow(t);
    const m = MONTHS.indexOf(out.month);
    setMonth((x) => (x === m ? x : m));
    return out;
  }, [follow, reel, phone]);

  // renderer + sizing
  useEffect(() => {
    const cv = canvasRef.current, box = screenRef.current;
    const r = createRenderer(cv, { calm });
    rendererRef.current = r;
    let was = '';
    const fit = () => {
      const b = box.getBoundingClientRect();
      if (was === (was = `${b.width}x${b.height}x${devicePixelRatio}`)) return;
      const dpr = reel ? 1 : Math.min(3, window.devicePixelRatio || 1); // a phone shows three points to a dot of the page: with two every dot had a soft edge
      const s = r.size(b.width, b.height, dpr);
      cv.style.width = `${s.width}px`;
      cv.style.height = `${s.height}px`;
      paint();
    };
    const ro = 'ResizeObserver' in window ? new ResizeObserver(fit) : null;
    ro?.observe(box);
    fit();
    return () => ro?.disconnect();
  }, [calm, reel, paint]);

  // the code, after the first picture. What is off the screen is not worked on
  useEffect(() => {
    const body = bodyRef.current, P = panel.current = createPanel(body, source);
    const measure = () => { P.measure(); P.follow(tRef.current); };
    const ro = new ResizeObserver(measure), io = new IntersectionObserver((l) => {
      for (const e of l) seen.current[e.target === body ? 'code' : 'picture'] = e.isIntersecting;
      paint();
    });
    const read = () => { if (body.matches(':focus-visible')) P.all(true); }, leave = () => { P.all(false); measure(); };
    ro.observe(body); io.observe(body); io.observe(screenRef.current);
    body.addEventListener('focus', read); body.addEventListener('blur', leave);
    document.fonts?.ready.then(measure);
    return () => { ro.disconnect(); io.disconnect(); body.removeEventListener('focus', read); body.removeEventListener('blur', leave); };
  }, [paint]);

  // the clock: one year every 24 s (much slower when motion is reduced)
  useEffect(() => {
    let raf = 0, last = performance.now(), drawn = -1, shown = -99;
    const speed = calm ? 0.3 : 1;
    const tick = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!frozen.current && playingRef.current) tRef.current = wrap(tRef.current + dt * speed);
      // paused: only repaint when something moved t (the scrubber, a month button)
      // and 30 pictures a second, whatever the screen can do: every dot is worked out again for each one
      if (!frozen.current && tRef.current !== drawn && now - shown > 1000 / 30 - 4) { paint(); drawn = tRef.current; shown = now; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [calm, paint]);

  // deterministic capture: window.__piece = { t, set(t), freeze(bool), frame() }
  useEffect(() => {
    const api = {
      get t() { return tRef.current; },
      set(t) { tRef.current = wrap(+t || 0); return paint(); },
      freeze(v = true) { frozen.current = !!v; },
      frame() { return paint(); },
    };
    window.__piece = api;
    return () => { if (window.__piece === api) delete window.__piece; };
  }, [paint]);

  const toggle = useCallback(() => {
    playingRef.current = !playingRef.current;
    setPlaying(playingRef.current);
    if (runRef.current) runRef.current.innerHTML = playingRef.current ? '<i>●</i> running · 30 fps' : '<i>●</i> paused';
  }, []);

  useEffect(() => {
    const t = document.title;
    document.title = 'छत · Chhat · a year on the terrace';
    const key = (e) => {
      if (e.target instanceof HTMLInputElement && e.key !== ' ') return;
      if (e.key === ' ') { e.preventDefault(); toggle(); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        tRef.current = wrap(tRef.current + (e.key === 'ArrowRight' ? 2 : -2));
        paint();
      }
    };
    if (!reel) addEventListener('keydown', key);
    if (reel) document.documentElement.classList.add('is-reel');
    document.documentElement.classList.add('is-chhat'); // no site-wide scanlines over the dots
    return () => {
      document.title = t;
      removeEventListener('keydown', key);
      document.documentElement.classList.remove('is-reel', 'is-chhat');
    };
  }, [reel, toggle, paint]);

  const scrub = (e) => { tRef.current = wrap(parseFloat(e.target.value)); paint(); };

  return (
    <main id="content" className={`chhat${reel ? ' chhat--reel' : ''}`}>
      {!reel && (
        <header className="chhat__top">
          <Link to="/arcade" className="chhat__back">← arcade</Link>
          <h1 className="chhat__title"><span lang="hi">छत</span> · Chhat</h1>
          <p className="chhat__sub">a year on the terrace · one loop, 24 seconds</p>
          {can() && <button type="button" className="chhat__full" aria-pressed={full} aria-label="Full screen" onClick={fullScreen}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={full ? 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5' : 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'} /></svg></button>}
        </header>
      )}
      <div className="chhat__stage">
        <div className="chhat__left">
          <figure className="chhat__screen" ref={screenRef}>
            <canvas ref={canvasRef} role="img" aria-label="A dot-matrix picture of a flat Indian rooftop through one year: summer heat, monsoon rain, Diwali lamps, winter fog and kites" />
          </figure>
          <div className="chhat__status" aria-live="off">
            <p><b>@dashedthoughts</b><span ref={clockRef}>t 00.00s</span></p>
            <p ref={statusRef}>summer</p>
          </div>
          {!reel && (
            <div className="chhat__controls">
              <button type="button" className="chhat__play" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
                {playing ? '❚❚' : '▶'}
              </button>
              <div className="chhat__scrub">
                <input ref={scrubRef} type="range" min="0" max={YEAR} step="0.01" defaultValue="0" onInput={scrub} aria-label="Month of the year" />
                <ol aria-hidden="true">{MONTH_KEYS.map((m, i) => <li key={i} className={i === month ? 'on' : ''}>{m}</li>)}</ol>
              </div>
            </div>
          )}
        </div>
        <CodePanel bodyRef={bodyRef} stateRef={runRef} />
      </div>
      {!reel && (
        <p className="chhat__note">
          The flat concrete roof of an old town house, from April round to March. Every dot is one cell of a 96 × 104 grid,
          coloured by the code beside it; nothing is random, so any moment of the year always looks the same.
          <span className="chhat__keys">Space pauses, the arrow keys step a month.</span>
        </p>
      )}
    </main>
  );
}
