import { forwardRef, useImperativeHandle, useRef } from 'react';
import * as CONFIG from './config.js';

// The driving end of the HUD: revs, gear, speed, nitrous, tyres, slipstream and the drift score. Written to directly, sixty
// numbers a second never touch React. Every value is read as "if it is there", so an older or newer car model both work.
const { LAUNCH = null } = { ...CONFIG }; // the start line's green window, if this car model has one
const CALM = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const ARC = 'M66 108C96 60 164 31 288 24'; // the sweep of the rev counter
const GREEN = LAUNCH ? { strokeDasharray: `0 ${LAUNCH.perfect[0] * 100} ${(LAUNCH.perfect[1] - LAUNCH.perfect[0]) * 100} 100` } : undefined; // where the needle has to be as the lights go out
const WORDS = { close: 'Close pass', tow: 'Slipstream', drift: 'Drift', crest: 'Over the crest', cut: 'Shortcut' };

// why the nitrous is filling, in one word. Each word stays long enough to read
export function why(t, w) {
  if (t.wheelie > 0.2 && !t.over && !t.done) { w.hold = 0; return (w.word = t.tipping ? 'Too far back' : `Wheelie ${t.wheelie.toFixed(1)} s`); }
  const now = performance.now(), n = t.nearMisses || 0; if (w.nm == null || n < w.nm) w.nm = n; if (n > w.nm) { w.nm = n; w.close = now + 800; }
  const next = t.over || t.done ? '' : now < (w.close || 0) ? WORDS.close : t.draft > 0.4 ? WORDS.tow : t.drift > 0 ? WORDS.drift : t.pi && !t.roam ? WORDS.cut : '';
  if (next !== w.word && (now > (w.hold || 0) || next === WORDS.close)) { w.word = next; w.hold = now + 600; }
  return w.word || '';
}

const Dials = forwardRef(function Dials({ touch, metric }, ref) {
  const el = useRef({}), r = (k) => (n) => { el.current[k] = n; }, was = useRef({});
  useImperativeHandle(ref, () => ({
    tick(t) {
      const e = el.current, w = was.current; if (!e.kmh) return;
      const put = (k, v) => { if (w[k] !== v && e[k]) { w[k] = v; e[k].textContent = v; } }, cls = (k, c, on) => { const q = k + c; if (w[q] !== on && e[k]) { w[q] = on; e[k].classList.toggle(c, on); } }, sty = (k, p, v) => { const q = k + p; if (w[q] !== v && e[k]) { w[q] = v; e[k].style.setProperty(p, v); } };
      put('kmh', String(metric ? t.kmh : Math.round(t.kmh * 0.6214))); put('gear', String(t.gear));
      const revs = Math.min(1, Math.max(0, t.revs > 0 ? t.revs : t.rpm || 0)); sty('box', '--rev', revs.toFixed(2)); const now = t.count > 0 ? !!LAUNCH && revs >= LAUNCH.perfect[0] && revs <= LAUNCH.perfect[1] : (t.shiftWin || 0) >= 0.999; cls('box', 'shift', now); cls('box', 'start', t.count > 0); sty('box', '--win', (t.shiftWin || 0).toFixed(1));
      cls('box', 'inside', t.cam === 'cockpit'); cls('box', 'bonnet', t.cam === 'bonnet');
      // nitrous: a tank of ten cells
      const nos = Math.max(0, Math.min(1, t.nos ?? t.boost ?? 0)); sty('nos', '--v', nos.toFixed(2)); cls('nos', 'full', nos > 0.98); cls('nos', 'on', !!t.nosOn); const word = why(t, w); put('nosW', word || (nos < 0.015 ? 'Empty' : 'Nitrous')); cls('nos', 'charging', !!word);
      if (t.tyre != null) { const k = t.tyre, s = k < 0.4 ? 'cold' : k > 0.9 ? 'hot' : ''; put('tyreW', s ? `Tyres ${s}` : 'Tyres'); sty('tyre', '--v', Math.min(1, k).toFixed(2)); cls('tyre', 'cold', s === 'cold'); cls('tyre', 'hot', s === 'hot'); cls('tyre', 'hide', false); }
      cls('slow', 'hide', t.calm == null); if (t.calm != null) { sty('slow', '--v', t.calm.toFixed(2)); cls('slow', 'on', !!t.calmOn); cls('slow', 'full', t.calm > 0.98); }
      const d = t.draft || 0; cls('tow', 'show', d > 0.08 && !t.over && !t.done); sty('tow', '--v', d.toFixed(1));
      // the drift score: big while the slide lives, with how long you have to start the next one
      const c = t.chain && !t.brawl && !t.over && !t.done ? t.chain : null; /* nobody counts points in a street fight */ cls('chain', 'show', !!(c && c.pts > 20)); if (c) { put('link', WORDS[c.word] || ''); put('pts', Math.round(c.pts).toLocaleString('en-US')); const m = `×${Number(c.mult).toFixed(c.mult % 1 ? 1 : 0)}`; if (w.mult !== m) { put('mult', m); const n = e.mult; if (n && n.animate && !CALM) n.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' }); } sty('chain', '--held', (c.left ?? 1).toFixed(2)); }
    },
  }), [metric]);
  return (
    <div className={`rl-hud rl-hud--dials ${touch ? 'rl-hud--touch' : ''}`} aria-hidden="true">
      <div className="rl-chain" ref={r('chain')}><b ref={r('pts')}>0</b><em ref={r('mult')}>×1</em><i /><span ref={r('link')} /></div>
      <div className="rl-tow" ref={r('tow')}><span>Slipstream</span>{[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 14 20" style={{ '--i': i }}><path d="M2 2l9 8-9 8" /></svg>)}</div>
      <div className="rl-br rl-dial" ref={r('box')}>
        {touch ? <>{/* on a phone: the figure, the gear, and the revs as a line under them. The tank and slow time are the rings round their buttons */}
          <div className="rl-speed"><p><em ref={r('gear')}>1</em><span>{metric ? 'km/h' : 'mph'}</span></p><b ref={r('kmh')}>0</b></div><i className="rl-revs" />
        </> : <>
          <svg className="rl-revs" viewBox="0 0 300 126">
            <defs><mask id="rl-seg" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="126"><path d={ARC} fill="none" stroke="#fff" strokeWidth="26" pathLength="100" strokeDasharray="2.7 1.0" /></mask></defs>
            <g mask="url(#rl-seg)" fill="none" strokeWidth="17"><path d={ARC} className="rl-revs__bg" pathLength="100" /><path d={ARC} className="rl-revs__top" pathLength="100" /><path d={ARC} className="rl-revs__go" pathLength="100" style={GREEN} /><path d={ARC} className="rl-revs__on" pathLength="100" /></g>
          </svg>
          <div className="rl-speed"><em ref={r('gear')}>1</em><b ref={r('kmh')}>0</b><span>{metric ? 'km/h' : 'mph'}</span></div>
          <div className="rl-nos" ref={r('nos')}><span ref={r('nosW')}>Nitrous</span><i /></div>
          <div className="rl-tyre hide" ref={r('tyre')}><span ref={r('tyreW')}>Tyres</span><i /></div>
          <div className="rl-tyre rl-slow hide" ref={r('slow')}><span>Slow time</span><i /></div>
        </>}
      </div>
    </div>
  );
});
export default Dials;
