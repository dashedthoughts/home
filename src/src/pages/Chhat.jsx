import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import source from '../pieces/chhat/scene.js?raw';
import { YEAR, MONTHS, focusAt } from '../pieces/chhat/scene.js';
import { createRenderer } from '../pieces/chhat/render.js';
import { tokenize, functionMap } from '../pieces/chhat/highlight.js';

// छत · CHHAT — a year on the terrace. The scene on the left is drawn, dot by dot, by the code on
// the right (the real source of scene.js), which follows whichever function is busiest.
// #/chhat?reel=1 is a fixed 1080×1920 layout for recording; window.__piece drives it frame by frame.

const LINES = source.replace(/\s+$/, '').split('\n');
const FN = functionMap(LINES);
const MONTH_KEYS = MONTHS.map((m) => m[0]);
const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const wrap = (t) => ((t % YEAR) + YEAR) % YEAR;
const pad = (n, w = 3) => String(n).padEnd(w, ' ');

// 1600 lines and 20000 words of code: handed to the browser as one piece of text, not built word by word
const safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let listing = null;
const listed = () => (listing ||= { __html: LINES.map((l, n) => `<div class="cp__ln"><i>${n + 1}</i><code>${tokenize(l).map(([c, s]) => (c === 'ws' || c === 'plain' ? safe(s) : `<span class="t-${c}">${safe(s)}</span>`)).join('')}</code></div>`).join('') });

function CodePanel({ bodyRef, stateRef }) {
  return (
    <section className="cp" aria-label="The source code of the scene">
      <header className="cp__head">
        <span>chhat.js</span>
        <span className="cp__run" ref={stateRef}><i>●</i> running · 30 fps</span>
      </header>
      <div className="cp__body" ref={bodyRef} tabIndex={0} dangerouslySetInnerHTML={listed()} />
    </section>
  );
}

export default function Chhat() {
  const [params] = useSearchParams();
  const reel = params.get('reel') === '1';
  const calm = useMemo(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const canvasRef = useRef(null), screenRef = useRef(null), bodyRef = useRef(null), runRef = useRef(null);
  const statusRef = useRef(null), clockRef = useRef(null), scrubRef = useRef(null);
  const tRef = useRef(0), frozen = useRef(false), playingRef = useRef(true);
  const rendererRef = useRef(null), panel = useRef({ fn: null, cur: -1, lineH: 0 });
  const [playing, setPlaying] = useState(true);
  const [month, setMonth] = useState(0);

  // move the code panel to the function at work: a pure function of t, so the reel is repeatable
  const follow = useCallback((t) => {
    const body = bodyRef.current;
    if (!body) return;
    const P = panel.current;
    if (!P.lineH) P.lineH = body.firstChild?.offsetHeight || 20;
    const f = focusAt(t), now = FN[f.name], before = FN[f.prev];
    if (!now) return;
    const view = body.clientHeight;
    const top = (fn) => Math.max(0, (fn ? fn.start : 0) * P.lineH - view * 0.2);
    body.scrollTop = before ? top(before) + (top(now) - top(before)) * ease((t - f.since) / 0.55) : top(now);
    const kids = body.children;
    if (P.fn !== f.name) {
      if (P.span) for (let n = P.span.start; n <= P.span.end; n++) kids[n]?.classList.remove('is-fn');
      for (let n = now.start; n <= now.end; n++) kids[n]?.classList.add('is-fn');
      P.fn = f.name; P.span = now;
    }
    // the line being "run": a cursor stepping through the body
    const len = Math.max(1, now.end - now.start - 1);
    const cur = now.start + 1 + (Math.floor((t - f.since) * 3.2) % len);
    if (cur !== P.cur) {
      kids[P.cur]?.classList.remove('is-cur');
      kids[cur]?.classList.add('is-cur');
      P.cur = cur;
    }
  }, []);

  const paint = useCallback(() => {
    const r = rendererRef.current;
    if (!r) return null;
    const t = tRef.current;
    const out = r.draw(t);
    const s = out.stats;
    if (statusRef.current) {
      statusRef.current.textContent = `${out.season.padEnd(7, ' ')} · drops ${pad(s.drops)} · boats ${s.boats} · diyas ${pad(s.diyas, 2)} · kites ${s.kites} · ${out.month}`;
    }
    if (clockRef.current) clockRef.current.textContent = `t ${t.toFixed(2).padStart(5, '0')}s`;
    if (scrubRef.current && document.activeElement !== scrubRef.current) scrubRef.current.value = String(t);
    follow(t);
    const m = MONTHS.indexOf(out.month);
    setMonth((x) => (x === m ? x : m));
    return out;
  }, [follow]);

  // renderer + sizing
  useEffect(() => {
    const cv = canvasRef.current, box = screenRef.current;
    const r = createRenderer(cv, { calm });
    rendererRef.current = r;
    const fit = () => {
      const b = box.getBoundingClientRect();
      const dpr = reel ? 1 : Math.min(2, window.devicePixelRatio || 1);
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
    // a calm monospace for the code; falls back to the system's if it cannot load
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap';
    document.head.appendChild(link);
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
      link.remove();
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
          Space pauses, the arrow keys step a month.
        </p>
      )}
    </main>
  );
}
