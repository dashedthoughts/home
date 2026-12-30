// STREET FIGHT on the glass: who is beside you and how much is left of him, what is in your hand, the red sign when somebody draws back, what they say, and the way back to your bike.
// Written to directly, like the rest of the HUD: Shell.jsx mounts it, ticks it and hands it the taunts. What stands in it is worked out in fight-hud.js. Your strength is the bar at the lower left (Shell.jsx, Hud).
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { PAD } from './story.js';
import { WORDS as W, metres, wayBack, createSpeech, SAY } from './fight-hud.js';

/** what somebody has in his hand, seen from the side */
const HELD = {
  bat: 'M2 5.4h2.4v1.2C12 6.4 20 5.6 28 4.5 34 3.7 38.6 3 41 3c2.9 0 4.6 2.2 4.6 5s-1.7 5-4.6 5c-2.4 0-7-.7-13-1.5-8-1.1-16-1.9-23.6-2.1v1.2H2z',
  chain: 'M7 4.6a3.4 3.4 0 100 6.8h3a3.4 3.4 0 100-6.8zM14 8h5M23 4.6a3.4 3.4 0 100 6.8h3a3.4 3.4 0 100-6.8zM30 8h5M39 4.6a3.4 3.4 0 100 6.8h1.5a3.4 3.4 0 100-6.8z',
  baton: 'M3.4 4.6H17a1.2 1.2 0 011.2 1.2v.5H32v.6h11.4a1.5 1.5 0 011.5-1h.4a2.1 2.1 0 010 4.2h-.4a1.5 1.5 0 01-1.5-1H32v.6H18.2v.5A1.2 1.2 0 0117 11.4H3.4A1.4 1.4 0 012 10V6a1.4 1.4 0 011.4-1.4z',
};
const Held = forwardRef(function Held({ className = '' }, ref) { return <svg className={`rl-held ${className}`} viewBox="0 0 48 16"><path ref={ref} d={HELD.bat} /></svg>; });

/** his arm is up, but not right back yet: a word of warning beside his name, in a quiet colour. When it is time to hit, the red sign says so */
const Raised = () => <svg className="rl-raised" viewBox="0 0 18 22" aria-hidden="true"><path d="M3 19.5l8.6-4.6V8" /><rect x="7.6" y="1.4" width="8" height="7" rx="2" /></svg>;

const FightHud = forwardRef(function FightHud({ touch, pad }, ref) {
  const el = useRef({}), was = useRef({ at: 0, gone: 9 }), voice = useRef(null), r = (k) => (n) => { el.current[k] = n; }; voice.current ||= createSpeech();
  useImperativeHandle(ref, () => ({
    /** a new race: nobody goes on with what he said in the last one */
    reset() { voice.current?.clear(); },
    /** somebody has said something */
    hear(e) { voice.current.hear(e); }, quiet(name) { voice.current.drop(name); },
    tick(t) {
      const e = el.current, w = was.current; if (!e.box) return; const now = performance.now(), dt = Math.min(0.1, (now - w.at) / 1000); w.at = now;
      const put = (k, v) => { if (w[k] !== v) { w[k] = v; e[k].textContent = v; } }, cls = (k, c, on) => { const q = k + c; if (w[q] !== on) { w[q] = on; e[k].classList.toggle(c, on); } }, sty = (k, p, v) => { const q = k + p; if (w[q] !== v) { w[q] = v; e[k].style.setProperty(p, v); } }, held = (k, v) => { if (v && w[k] !== v) { w[k] = v; e[k].setAttribute('d', HELD[v] || HELD.bat); e[k].parentNode.classList.toggle('line', v === 'chain'); } };
      const b = t.brawl, live = !!b && !(t.count > 0) && !t.over && !t.done; if (!b) return;
      // he: he stays a moment longer than he is beside you, or the plate would blink whenever two of them change places
      const F = live ? b.foe : null; w.gone = F ? 0 : w.gone + dt; const on = live && !b.run && (!!F || w.gone < 0.7); cls('foe', 'show', on);
      if (F) { if (w.id !== F.id) { w.id = F.id; e.foe.classList.add('new'); void e.foe.offsetWidth; e.foe.classList.remove('new'); } put('name', F.name); sty('foe', '--v', F.hp.toFixed(3)); cls('foe', 'cop', F.cop); cls('foe', 'low', F.hp < 0.3); cls('foe', 'armed', !!F.weapon); cls('foe', 'up', !!F.up); held('his', F.weapon); }
      // the red sign, on his side. The button on that side lights as well (Shell.jsx, Touch)
      for (const k of ['l', 'r']) { const D = (live && b.draw && b.draw[k]) || null; cls(k, 'show', !!D); if (D) put(`${k}T`, D.weapon ? (touch ? W.takeTouch : W.take).replace('{w}', W[D.weapon] || 'weapon') : W.beat); }
      // what is in your hand, and how often it will still do
      cls('arm', 'show', live && !!b.weapon && b.uses > 0); if (b.weapon) { held('mine', b.weapon); put('armT', W[b.weapon] || b.weapon); sty('arm', '--n', String(b.of)); sty('arm', '--uses', String(b.uses)); cls('arm', 'last', b.uses <= 1); }
      // your bike, only when it is hurt: for a moment after every knock, and all the time once it is bad
      if (w.bike != null && b.bike < w.bike - 0.004) w.bikeT = 4; w.bike = b.bike; w.bikeT = (w.bikeT || 0) - dt; cls('wear', 'show', live && !touch && (b.bike < 0.4 || w.bikeT > 0)); sty('wear', '--v', b.bike.toFixed(2)); cls('wear', 'low', b.bike < 0.34);
      // on foot: there is one thing to do
      const R = live ? b.run : null, go = !!R; cls('run', 'show', go); if (!go) w.far = w.ran = 0; if (go) { const f = R.phase; if (f === 'run') w.far = Math.max(w.far || 0, R.left); put('runT', f === 'up' ? W.up : f === 'run' ? W.run : f === 'mount' ? W.mount : W.off); put('runS', f === 'run' ? metres(R.left) : ''); sty('run', '--back', wayBack(b.foot, w.far).toFixed(3)); cls('run', 'way', R.phase === 'run' && t.brawl.way != null); if (t.brawl.way != null) sty('arrow', '--turn', `${(Math.round(t.brawl.way * 57.3 / 5) * 5)}deg`); if (!w.ran && R.phase === 'run') { w.ran = 1; w.hint = 5; } w.hint = (w.hint || 0) - dt; w.off = f === 'fly' ? 0 : (w.off || 0) + dt; put('runH', f === 'slide' && w.off > 1.6 /* the word of the fall stands there until then */ ? W.wait : f === 'run' && w.hint > 0 ? (touch ? W.runTouch : W.runKeys) : ''); }
      const A = go && R.phase === 'run' && R.left > 7 && b.bikeAt; cls('mark', 'show', !!A); if (A) e.mark.style.transform = `translate(${(A[0] * window.innerWidth).toFixed(0)}px, ${(A[1] * window.innerHeight).toFixed(0)}px)`;
      // their lights, before you see them
      const Z = live && !go && b.siren ? b.siren : null, glow = Z ? Math.round(Z.k * 20) / 20 : 0; cls('siren', 'show', glow > 0.04); if (glow > 0.04) { sty('siren', '--k', glow.toFixed(2)); sty('siren', '--x', (Math.round(Z.side * 5) / 5).toFixed(1)); }
      // the arrest: the same bar the patrol cars have, unless they are using theirs
      const caught = live && b.bust > 0.04 && !(t.police?.heat > 0.02); cls('bust', 'show', caught); if (caught) { sty('bust', '--v', b.bust.toFixed(2)); put('bustT', W.arrest[b.bust > 0.7 ? 0 : R ? 2 : 1]); }
      // one voice at a time
      const S = live || t.brawl.run ? voice.current.step(dt) : null; if (w.say !== S) { w.say = S; if (S) { e.who.textContent = S.name; e.line.textContent = S.line; e.say.dataset.mood = S.mood; } e.say.classList.toggle('show', !!S); }
    },
  }), [touch]);
  return (
    <div className={`rl-fight ${touch ? 'rl-fight--touch' : ''}`} aria-hidden="true" ref={r('box')}>
      <div className="rl-siren" ref={r('siren')}><i /><i /></div>
      <div className="rl-rival" ref={r('foe')}><p><b ref={r('name')} /><Raised /><Held ref={r('his')} /></p><i /></div>
      <div className="rl-run" ref={r('run')}><svg viewBox="0 0 24 24" ref={r('arrow')}><path d="M12 21V5M5 11l7-7 7 7" /></svg><div><b ref={r('runT')}>{W.run}</b><span ref={r('runS')} /></div><i /><small ref={r('runH')} /></div>
      <div className="rl-bust rl-bust--foot" ref={r('bust')}><b ref={r('bustT')} /><i /></div>
      <div className="rl-taunt" ref={r('say')} style={{ '--say': `${SAY}s` }}><b ref={r('who')} /><span ref={r('line')} /></div>
      {['l', 'r'].map((k) => <div key={k} className={`rl-draw ${k}`} ref={r(k)}><p>{touch && !pad ? <svg viewBox="0 0 12 20"><path d={k === 'l' ? 'M9 3L3 10l6 7' : 'M3 3l6 7-6 7'} /></svg> : <kbd>{pad ? (k === 'l' ? PAD.left : PAD.right) : k === 'l' ? 'Q' : 'E'}</kbd>}<b ref={r(`${k}T`)}>{W.beat}</b></p></div>)}
      <div className="rl-arm" ref={r('arm')}><Held ref={r('mine')} /><b ref={r('armT')} /><i /></div>
      <div className="rl-wear" ref={r('wear')}><span>Bike</span><i /></div>
      <div className="rl-bikemark" ref={r('mark')}><svg viewBox="0 0 24 14"><path d="M1 1h22L12 13z" /></svg></div>
    </div>
  );
});
export default FightHud;
