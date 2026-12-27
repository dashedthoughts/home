import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { createLosses, SAYS } from '../game/lost.js';

const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// data saver, a slow line, little memory or an old processor: the still frame, until somebody asks for the drive (the game itself still runs)
const frugal = () => { const c = navigator.connection; return !!(c?.saveData || /2g/.test(c?.effectiveType || '') || (navigator.deviceMemory && navigator.deviceMemory < 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)); };
const webgl2 = () => !!window.WebGL2RenderingContext; // asked without opening a second context: the engine opens the real one first and says if it cannot

const losses = createLosses(); // one for the whole visit, whichever page it happens on
let back = -1e9; if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) back = performance.now(); });
/** a phone takes the card away from a page in the background, and says so when you come back: that is no crash */
const taken = () => document.hidden || performance.now() - back < 3000;

const HANDS = ['wheel', 'touchmove', 'pointerdown', 'keydown', 'scroll'];
const later = (fn, timeout) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout }) : setTimeout(fn, 24));
/** the page comes first: rest() is kept when the backdrop is in view, nobody is scrolling or typing, and the browser has nothing better to do */
function manners(el) {
  let hand = 0, seen = true, gone = false; const wake = new Set();
  const touch = () => { hand = performance.now(); }, call = () => { if (seen && !document.hidden) { for (const f of wake) f(); wake.clear(); } };
  for (const n of HANDS) window.addEventListener(n, touch, { passive: true, capture: true });
  document.addEventListener('visibilitychange', call);
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((l) => { seen = l.at(-1).isIntersecting; call(); }) : null; io?.observe(el);
  const inView = () => (gone || (seen && !document.hidden) ? Promise.resolve() : new Promise((r) => { wake.add(r); }));
  const rest = async () => { for (;;) { await inView(); if (gone) return; const left = hand + 180 - performance.now(); if (left > 0 && hand) { await new Promise((r) => { setTimeout(r, left); }); continue; } await new Promise((r) => { later(r, 300); }); return; } };
  return {
    rest,
    first: async () => { if (document.readyState !== 'complete') await new Promise((r) => { window.addEventListener('load', r, { once: true }); }); await new Promise((r) => { setTimeout(r, 350); }); await rest(); },
    stop() { gone = true; for (const f of wake) f(); wake.clear(); io?.disconnect(); document.removeEventListener('visibilitychange', call); for (const n of HANDS) window.removeEventListener(n, touch, { capture: true }); },
  };
}

// React shell around the REDLINE engine, which is loaded on demand (its own chunk).
// mode="attract" → autopilot backdrop. mode="play" → driven by the Play page.
// lite: the home page's drive. polite: a backdrop that waits for its page (lite always does). onState hears loading, live, still or failed.
// When the card lets go of the picture it comes back once, lean, and not a second time by itself (lost.js). onEvent then hears { type: 'lost', stage: 'lean' | 'stop' | 'cannot' | 'taken' | 'before', text }.
// eager: polite, but the drive is what the page is for (Night Shift). It starts at once and waits for nobody.
const GameCanvas = forwardRef(function GameCanvas(
  { mode = 'attract', view = 'chase', frame, config, lite = false, polite = lite, eager = false, lockTime = false, onTick, onEvent, onReady, onStep, onState, when, className = '', label, autoPause = true }, // when: a promise. The city is laid, but the graphics card is left alone until it is kept
  ref,
) {
  const canvasRef = useRef(null);
  const engine = useRef(null);
  const cbs = useRef({});
  cbs.current = { onTick, onEvent, onReady, onStep, onState, config };
  const [state, setState] = useState('loading'); // loading | live | still | lost | failed. lost: the card has let go of it twice
  const [why, setWhy] = useState('cannot'), [word, setWord] = useState(''), main = view === 'showroom'; // main: the drive is what the page is for, so it says what helps. Elsewhere it is a backdrop, and a still picture will do
  const [nonce, setNonce] = useState(0); // bumps to rebuild the engine after a GPU reset
  const asked = useRef(false);

  useImperativeHandle(ref, () => ({ get engine() { return engine.current; }, wake() { asked.current = true; setState('loading'); setNonce((n) => n + 1); } }));
  useEffect(() => { cbs.current.onState?.(state); }, [state]);
  useEffect(() => { if (!word) return undefined; const t = setTimeout(() => setWord(''), 12000); return () => clearTimeout(t); }, [word]);
  const chosen = useRef(config?.quality); useEffect(() => { if (config?.quality !== chosen.current) { chosen.current = config?.quality; losses.forget(); setWord(''); } }, [config?.quality]); // chosen by hand: the engine takes it, and nothing holds it back the next time
  const again = () => { setState('loading'); setNonce((n) => n + 1); };

  useEffect(() => {
    if (!webgl2()) { setWhy('cannot'); setState('failed'); cbs.current.onEvent?.({ type: 'lost', stage: 'cannot', text: SAYS.cannot.text }); return undefined; }
    if (polite && !asked.current && (frugal() || (lite && reduced()))) { setState('still'); return undefined; }
    let g = null, dead = false, io = null, onMood = null; const el = canvasRef.current, lean = !lite && losses.lately();
    const sync = () => g && (document.hidden || !sync.visible ? g.pause() : g.resume());
    sync.visible = true;
    // heard on the canvas itself: it can happen while the city is still being laid, before there is an engine to say so
    const lost = () => {
      if (dead) return; dead = true; const say = (stage) => { cbs.current.onEvent?.({ type: 'context-lost' }); cbs.current.onEvent?.({ type: 'lost', stage, text: SAYS[stage]?.text || SAYS[stage] || '' }); };
      if (taken()) { setState('loading'); say('taken'); const come = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', come); setTimeout(again, 350); }; document.addEventListener('visibilitychange', come); come(); return; }
      const stage = losses.note(); if (stage === 'stop' || lite) { setState(main ? 'lost' : 'still'); say('stop'); if (g) { const old = g; g = engine.current = null; old.pause(); old.hush(); setTimeout(() => old.destroy(), 250); } return; }
      setState('loading'); if (main) setWord(SAYS.lean); say('lean'); setTimeout(again, 900); // the driver needs a moment to stand up again
    };
    el.addEventListener('webglcontextlost', lost); if (lean) cbs.current.onEvent?.({ type: 'lost', stage: 'before', text: '' }); // it starts lean because of an earlier one
    const kind = polite && !eager ? manners(canvasRef.current.parentElement) : null;
    (kind ? kind.first() : Promise.resolve())
      .then(() => (dead ? null : import('../game/engine.js')))
      .then(async (E) => {
        if (dead || !E) return;
        const moodTime = () => (lite && !lockTime ? { time: document.documentElement.dataset.mood === 'outrun' ? 'outrun' : 'tokyo' } : {});
        const made = await E.openRedline(canvasRef.current, {
          mode, view, frame, lite, lean, watch: polite && !lite, gentle: polite && !eager, when, config: { ...(cbs.current.config || {}), ...moodTime() },
          reducedMotion: reduced(),
          onTick: (s) => cbs.current.onTick?.(s),
          onEvent: (e) => {
            if (e.type === 'context-lost') { lost(); return; }
            if (e.type === 'cannot' && !dead && !asked.current) { setState('still'); setTimeout(() => { if (!dead) { dead = true; g?.destroy(); g = engine.current = null; } }, 700); }
            cbs.current.onEvent?.(e);
          },
        }, { onStep: (v) => cbs.current.onStep?.(v), alive: () => !dead, ...(kind && { rest: kind.rest }) });
        kind?.stop();
        if (!made) return;
        g = made;
        engine.current = g;
        if (lite) { onMood = () => g?.configure(moodTime()); window.addEventListener('nc2:mood', onMood); }
        window.__redline = g; // debug/test handle
        g.start();
        requestAnimationFrame(() => requestAnimationFrame(() => { if (!dead) { setState('live'); cbs.current.onReady?.(g); } }));
        if (autoPause) {
          document.addEventListener('visibilitychange', sync);
          if ('IntersectionObserver' in window) {
            io = new IntersectionObserver((l) => { sync.visible = l.at(-1).intersectionRatio > 0.12; sync(); }, { threshold: [0, 0.12, 0.2] }); // a strip under the nav is not worth a drawing
            io.observe(canvasRef.current);
          }
        }
      })
      .catch((err) => { console.error(err); if (dead) return; const gl = /webgl|context/i.test(String(err?.message)); dead = true; setWhy(gl ? 'cannot' : 'broken'); setState('failed'); setWord(''); if (gl) cbs.current.onEvent?.({ type: 'lost', stage: 'cannot', text: SAYS.cannot.text }); });
    return () => {
      dead = true;
      el.removeEventListener('webglcontextlost', lost);
      kind?.stop();
      document.removeEventListener('visibilitychange', sync);
      io?.disconnect();
      if (onMood) window.removeEventListener('nc2:mood', onMood);
      if (g && window.__redline === g) delete window.__redline;
      engine.current = null;
      // the next page first, then the clearing up: giving a whole city back takes a moment
      if (g) { const old = g; g = null; old.pause(); old.hush(); setTimeout(() => later(() => old.destroy(), 1500), 250); }
    };
    // the engine is created once; later changes go through engine.configure / setMode
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce]);

  return (
    <div className={`game-canvas game-canvas--${state} ${className}`}>
      <div className="game-poster" aria-hidden="true" />
      {state !== 'failed' && state !== 'lost' && state !== 'still' && <canvas key={nonce} ref={canvasRef} role="img" aria-label={label || 'REDLINE game'} />}
      {state === 'failed' && !main && <span className="game-note">{SAYS.backdrop}</span>}
      {main && word && <span className="game-note game-note--up" role="status">{word}</span>}
      {main && (state === 'failed' || state === 'lost') && (
        <div className="game-help" role="alert">
          <b>{SAYS[state === 'lost' ? 'stop' : why].head}</b>
          <p>{SAYS[state === 'lost' ? 'stop' : why].text}</p>
          <button type="button" className="btn" onClick={again}>Try again</button>
        </div>
      )}
    </div>
  );
});

export default GameCanvas;
