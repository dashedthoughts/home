// What stands in the garage while the city is still on its way: nothing for the first moment, then the start lights to play with (lights.js), how far it is, and the controls.
// It has a place of its own beside the menu, so the menu can be used all the while. It draws with the page's own means, never on the graphics card: that one is busy.
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { getBestBy, setBestBy } from '../lib/store.js';
import { HOW } from './story.js';
import { catcher, createLights, FIRST, QUIET, LAMPS, LIT, MORE, stageAt, thousandths } from './lights.js';

const LEAVE = 260; // the fade at the end
const timed = () => { try { return !!PerformanceObserver.supportedEntryTypes?.includes('element'); } catch { return false; } };

/** on: the garage is waiting. here: the garage is what you see. hush: something lies over it. word: what is being done, if the engine's own step does not say it.
    ref.over() tells the lights that the game is ready and answers whether it may come; ref.wait() takes that back; ref.step(v) hears how far it is */
const Wait = forwardRef(function Wait({ on, here, hush, touch, word = '' }, ref) {
  const [bye, setBye] = useState(false), [stage, setStage] = useState(stageAt(0)), [tip, setTip] = useState(0), [L, setL] = useState({ phase: 'rest', n: 0, round: 0, say: null, over: false, shown: false, long: false });
  const box = useRef(null), line = useRef(null), p = useRef(0), game = useRef(null), live = useRef({}), hand = useRef({ quiet: 0, place: null });
  const up = L.shown && here && !hush; live.current = { up };

  if (!game.current) game.current = createLights({
    after: (ms, fn) => { const t = setTimeout(fn, ms); return () => clearTimeout(t); }, now: () => performance.now(), best: getBestBy('rl:lights') || 0, keep: (ms) => setBestBy('rl:lights', ms),
    tell: (v) => {
      if (v.over) { const H = hand.current; H.quiet = performance.now() + QUIET; H.place = box.current?.getBoundingClientRect() || H.place; }
      if (v.phase !== 'out') { setL(v); return; }
      // the lamps go dark in the very next picture. Chrome says itself when that picture was on the screen (the word Now, elementtiming); elsewhere it is the end of that picture's work, or a picture later at most
      requestAnimationFrame(() => {
        if (game.current.phase !== 'out') return; // put away meanwhile
        flushSync(() => setL(v)); const flip = performance.now(), c = new MessageChannel();
        c.port1.onmessage = () => { const done = performance.now(), say = () => game.current.painted(Math.min(done, flip + 17), done - flip < 60, v.round); c.port1.close(); if (timed()) setTimeout(say, 250); else say(); }; c.port2.postMessage(0);
      });
    },
  });
  useEffect(() => { if (!timed()) return undefined; const o = new PerformanceObserver((l) => { for (const e of l.getEntries()) { const r = /^lights-(\d+)$/.exec(e.identifier || ''); if (r && e.renderTime) game.current.painted(e.renderTime, true, +r[1]); } }); o.observe({ type: 'element' }); return () => o.disconnect(); }, []);

  // ---- when it comes and when it goes
  useEffect(() => { if (on) { setBye(false); game.current.open(); } else game.current.ready(); }, [on]);
  useEffect(() => { if (on || !L.shown || !L.over) return undefined; setBye(true); const t = setTimeout(() => game.current.leave(), LEAVE); return () => clearTimeout(t); }, [on, L.shown, L.over]);
  useEffect(() => { if (!here) game.current.leave(); }, [here]);
  useEffect(() => { if (!up || !on) return undefined; const g = game.current, t = setTimeout(() => g.start(), FIRST), hid = () => { if (document.hidden) g.stop(); }; document.addEventListener('visibilitychange', hid); return () => { clearTimeout(t); document.removeEventListener('visibilitychange', hid); }; }, [up, on]);
  useEffect(() => { if (hush) game.current.stop(); }, [hush]);
  useEffect(() => () => { game.current.ready(); game.current.leave(); }, []);
  useEffect(() => { if (!up || !touch) return undefined; const t = setInterval(() => setTip((i) => (i + 1) % HOW.length), 4000); return () => clearInterval(t); }, [up, touch]);

  // ---- an upright phone: it stands on the menu, however high that is today
  useLayoutEffect(() => { if (!up) return undefined; const fit = () => { const t = document.querySelector('.rl-panel .rl-cars')?.getBoundingClientRect().top; if (t) box.current?.style.setProperty('--floor', `${Math.round(window.innerHeight - t + 10)}px`); }; fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }, [up]);
  useLayoutEffect(() => { line.current?.style.setProperty('--p', p.current); }, [up]);

  // the presses
  useEffect(() => catcher({ win: window, game: game.current, up: () => live.current.up, box: () => box.current, hand: hand.current }), []);

  useImperativeHandle(ref, () => ({ over: () => !live.current.up || game.current.ready(), wait: () => game.current.open(), step(v) { p.current = v; line.current?.style.setProperty('--p', v); setStage(stageAt(v)); } }), []);

  if (!up) return null;
  const how = touch ? 'touch' : 'keys', S = L.say, now = word || stage;
  const [big, small] = L.phase === 'out' ? [LIT.now, ''] : S?.k === 'time' ? [`${thousandths(S.ms)} s`, !S.was ? LIT.first : S.ms < S.was ? LIT.best : LIT.than.replace('{t}', thousandths(S.best))] : S ? LIT[S.k] : [LIT.name, L.phase === 'lit' || (!L.round && !L.over) ? LIT.ask[how] : L.over ? '' : LIT.rest[how]];
  return (
    <section className={`rl-wait ${bye ? 'bye' : ''}`} ref={box} aria-label="While it loads">
      <p className="sr-only" role="status">{now}</p>
      <div className="rl-wait__game" aria-hidden="true">
        <div className="rl-wait__lamps">{Array.from({ length: LAMPS }, (_, i) => <i key={i} className={i < L.n ? 'on' : ''} />)}</div>
        <p className={`rl-wait__say ${L.phase === 'out' ? 'now' : S?.k || ''}`}><b key={L.phase === 'out' ? L.round : 'said'} elementtiming={L.phase === 'out' ? `lights-${L.round}` : undefined}>{big}</b><span>{small}</span></p>
      </div>
      <div className="rl-wait__far" aria-hidden="true"><span>{now}</span><i ref={line} /><small className={L.long ? 'on' : ''}>{MORE.slow}</small></div>
      {touch ? <p className="rl-wait__tip" aria-hidden="true">{HOW[tip].touch}</p> : <dl className="rl-wait__keys">{HOW.map((h) => <div key={h.id}><dt>{h.keys}</dt><dd>{h.text}</dd></div>)}</dl>}
    </section>
  );
});
export default Wait;
