import { useEffect, useRef, useState } from 'react';
import { T } from './render/field/reveal.js';

// The first machine comes out (render/field/reveal.js draws it, engine.js counts the time): the page keeps still until it stands, then says its name, and START, and then the lobby is there again. A press goes straight to the end.
// It begins once, when it is due, a moment after the lobby is there: you have seen the second line white. `begun` is called at once, so that it never comes twice.
export function useReveal({ due, eng, calm, begun, done }) {
  const [step, setStep] = useState(-1), now = useRef(null); now.current = { calm, begun, done }; // -1 = nothing of it, 0 no words, 1 the name, 2 and START
  useEffect(() => {
    if (!due && step < 0) return undefined; let raf = 0, wait = 0, on = false, n = 0; const since = performance.now(), quick = (e) => { if (e.type === 'keydown' && (e.repeat || e.metaKey || e.ctrlKey || e.altKey)) return; e.preventDefault(); e.stopPropagation(); if (e.type === 'pointerdown') { const eat = (c) => { c.preventDefault(); c.stopPropagation(); }; window.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', eat, true), 700); } /* the finger that skips must not press START as it lifts */ eng()?.hurry(); };
    const off = () => { cancelAnimationFrame(raf); clearInterval(wait); for (const e of ['pointerdown', 'keydown']) window.removeEventListener(e, quick, true); }, end = () => { off(); on = false; eng()?.lobby(0); setStep(-1); now.current.done(); };
    const look = () => { const t = eng()?.changing ?? 1e6; if (t >= T.end) { end(); return; } raf = requestAnimationFrame(look); const m = t >= T.start ? 2 : t >= T.name ? 1 : 0; if (m !== n) { n = m; setStep(m); } };
    wait = setInterval(() => { const g = eng(); const s = g?.world.light?.stage, past = performance.now() - since; if (past < 1600 || !s?.staged || g.changing != null || !(now.current.calm || s.primed || past > 15000)) return; /* nothing may be made for the first time while it comes out */ clearInterval(wait); now.current.begun(); if (now.current.calm) { g.struck(); now.current.done(); return; } on = true; for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, quick, true); g.lobby(2); setStep(0); raf = requestAnimationFrame(look); }, 200);
    return () => { off(); if (on) { eng()?.lobby(0); setStep(-1); now.current.done(); } };
  }, [due || step >= 0]); // eslint-disable-line react-hooks/exhaustive-deps
  return step;
}
