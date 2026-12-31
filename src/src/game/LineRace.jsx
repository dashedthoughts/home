import { forwardRef, useImperativeHandle, useRef } from 'react';
import { GLYPHS } from './letters.js';
import { COLOURS, runningOrder, togo } from './line.js';
import { Letters, Frame } from './Line.jsx';

// The race of light, as it is read: two figures and two lines in the lower corners (upper ones on a phone, where the thumbs have the lower ones), and nothing else. The middle is road.
// Left: your place, how far it still is, and the line of the six colours in the order they ride in. Right: how fast, and the tank. Written to directly, no number of it goes through React.

/** figures in the line letters: one stroke each, changed in place. n = how many there is room for, they stand at the right end when back is set */
const Fig = forwardRef(function Fig({ n = 1, h = 64, back = false, fresh = false }, ref) {
  const el = useRef([]), was = useRef(''), all = useRef(null);
  useImperativeHandle(ref, () => ({ set(v) {
    const s = String(v).slice(-n), t = back ? s.padStart(n, ' ') : s.padEnd(n, ' '); if (was.current === t) return; const first = !was.current; was.current = t;
    for (let i = 0; i < n; i++) el.current[i]?.forEach((p) => p?.setAttribute('d', t[i] === ' ' ? '' : GLYPHS[t[i]]?.[1] || ''));
    if (fresh && !first) { const a = all.current; a.classList.remove('new'); void a.getBoundingClientRect(); a.classList.add('new'); } // the new one draws itself
  } }), [n, back, fresh]);
  const w = n * 10.5 - 2.5; return <svg ref={all} className="rlv-fig" viewBox={`-1 -1 ${w + 2} 10`} style={{ '--w': (w + 2) / 10, '--h': `${(h * 10) / 8}px` }} fill="none" aria-hidden="true">{Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${i * 10.5} 0)`} ref={(g) => { el.current[i] = g && [...g.children]; }}><path className="glow" pathLength="1" /><path pathLength="1" /></g>)}</svg>;
});

export const WorldHud = forwardRef(function WorldHud({ mine, metric, state }, ref) {
  const pos = useRef(null), speed = useRef(null), el = useRef({}), r = (k) => (n) => { el.current[k] = n; }, was = useRef({ t: 0 }), six = useRef([]);
  useImperativeHandle(ref, () => ({ tick(t) {
    const e = el.current, w = was.current, S = state(), now = performance.now(); if (!S || !e.box) return; const put = (k, v) => { if (w[k] !== v) { w[k] = v; e[k].textContent = v; } }, cls = (k, c, on) => { const q = `${k} ${c}`; if (w[q] !== on) { w[q] = on; e[k].classList.toggle(c, on); } };
    pos.current.set(t.pos); if (now - w.t > 100 || t.count > 0) { w.t = now; speed.current.set(metric ? t.kmh : Math.round(t.kmh * 0.6214)); put('way', togo(S, metric)); }
    const O = runningOrder(S, mine), key = O.join(); if (w.key !== key) { w.key = key; O.forEach((id, i) => { const n = six.current[i]; if (!n) return; n.style.setProperty('--c', COLOURS.find((c) => c.id === id)?.hex || '#8ff2ff'); n.classList.toggle('me', id === mine); }); }
    const v = Math.max(0, Math.min(1, t.nos ?? 0)).toFixed(3); if (w.v !== v) { cls('tank', 'more', +v > +(w.v || 0)); w.v = v; e.tank.style.setProperty('--v', v); cls('tank', 'full', +v > 0.985); }
    const on = t.count > 0 ? (t.count > 2 ? 1 : t.count > 1 ? 2 : 3) : 0; if (w.on !== on) { cls('lamps', 'go', !on && w.on > 0); w.on = on; [...e.lamps.children].forEach((q, i) => q.classList.toggle('on', on ? i < on : false)); cls('lamps', 'wait', on > 0); }
    cls('box', 'over', !!(t.done || t.over));
  } }), [mine, metric, state]);
  return <div className="rlv-hud" ref={r('box')} aria-hidden="true">
    <div className="rlv-hud__l"><p><Fig ref={pos} fresh /><span>of 6</span><em ref={r('way')} /></p><div className="rlv-order">{COLOURS.map((c, i) => <i key={c.id} ref={(n) => { six.current[i] = n; }} />)}</div></div>
    <div className="rlv-hud__r"><p><Fig ref={speed} n={3} back /><span>{metric ? 'km/h' : 'mph'}</span></p><div className="rlv-tank" ref={r('tank')}><i /></div></div>
    <div className="rlv-lamps" ref={r('lamps')}><i /><i /><i /></div>
  </div>;
});

const Big = forwardRef(function Big({ text, on, onClick }, ref) { return <button ref={ref} type="button" className={`rlv-start ${on ? '' : 'rlv-start--two'}`} aria-label={text} onClick={onClick}><Frame on={on} weight={on ? 3 : 1} cut={14} /><Letters text={text} h={on ? 22 : 18} w={on ? 3 : 2} c={on ? undefined : '#9dbccb'} glow={on ? 0.5 : 0} /></button>; });
/** held in the middle of the race */
export function WorldPause({ main, onGo, onAgain, onLobby, children }) {
  return <div className="rl-pause rlv-card" role="dialog" aria-modal="true" aria-label="Paused"><div className="rlv-col"><h2 className="rlv-name"><Letters text="PAUSED" h={40} w={4} /></h2>
    <div className="rlv-sets rlv-btns">{children}<Big ref={main} text="KEEP RIDING" on onClick={onGo} /><Big text="RESTART" onClick={onAgain} /><Big text="LOBBY" onClick={onLobby} /></div></div></div>;
}
const TH = ['', '1ST', '2ND', '3RD', '4TH', '5TH', '6TH'], cap = (s) => s[0].toUpperCase() + s.slice(1);
/** how it ended. e = { pos, time, order: the six in the order they came in, by their colours, gap: seconds behind the first }. Won: the picture belongs to the ride, so there is little on it, down in the corner */
export function WorldEnd({ main, e, mine, clock, onAgain, onLobby }) {
  const won = e.pos === 1, first = COLOURS.find((c) => c.id === e.order[0]);
  return <div className={`rlv-card ${won ? 'rlv-won' : 'rlv-lost'}`} role="dialog" aria-label="Results"><div className="rlv-col"><h2 className="rlv-name"><Letters text={TH[e.pos] || `${e.pos}TH`} h={won ? 64 : 80} w={won ? 5 : 6} /></h2>
    <div className="rlv-sets">{won ? <p className="rlv-time"><Letters text={clock(e.time)} h={30} w={3} c="#cfeef8" glow={0.3} /></p> : <><ol className="rlv-order rlv-order--end">{e.order.map((id, i) => <li key={id} className={id === mine ? 'me' : ''} style={{ '--c': COLOURS.find((c) => c.id === id)?.hex, '--n': i }}><i /><span>{id === mine ? 'You' : i + 1}</span></li>)}</ol>
      <p className="rlv-said"><b>{e.gap > 0 && e.gap < 60 ? `${e.gap.toFixed(2)} s behind ${cap(first?.name || 'the first')}` : `${cap(first?.name || 'The first')} was far ahead`}</b><span>Your time {clock(e.time)}</span></p></>}
      <div className="rlv-btns"><Big ref={main} text="START AGAIN" on onClick={onAgain} /><Big text="LOBBY" onClick={onLobby} /></div></div></div></div>;
}
