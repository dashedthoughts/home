// Head to head, the parts a player sees: the card that asks, the line across the top that says who leads and how far it is to the gate, the map of the route
// with both cars on it, and the card that says who won. What happens on the road is decided in duel.js; Shell.jsx puts these on the page.
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { CARS } from './config.js';
import { spot, routeArt } from './map.js';
import { RouteMap } from './Races.jsx';
import { DUEL, PAD } from './story.js';

const title = (n) => n.toLowerCase().replace(/(^| )\w/g, (c) => c.toUpperCase());
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
const clock = (t) => { const m = Math.floor(t / 60); return `${m}:${(t - m * 60).toFixed(2).padStart(5, '0')}`; };
const bits = (n) => [0, 1, 2].filter((k) => n & (1 << k)).length;
/** metres as somebody reads them at speed */
const far = (m) => (m > 995 ? `${(m / 1000).toFixed(1)} km` : `${m > 200 ? Math.round(m / 20) * 20 : Math.round(m / 10) * 10} m`);
/** who leads, in one line. Side by side counts as nobody */
export const leads = (gap, who) => (Math.abs(gap) < 2.5 ? DUEL.level : fill(gap > 0 ? DUEL.lead : DUEL.trail, { who: title(who), n: Math.round(Math.abs(gap)) }));

const DOTS = [0, 1, 2];
const Beaten = ({ n }) => <span className="rl-duel__beaten" aria-label={`${n} of 3 beaten here`}>{DOTS.map((k) => <i key={k} className={k < n ? 'on' : ''} />)}</span>;

/** somebody is waiting at a start line: who, in what, where it goes and what is in it for you. hold(key) = the page's way to press a key with a thumb */
export const Offer = forwardRef(function Offer({ duel, touch, pad, hold, onNo }, ref) {
  const el = useRef(null), was = useRef(''), { route: r, who } = duel, a = routeArt(r), rec = (duel.marks || {})[r.id];
  useImperativeHandle(ref, () => ({ tick(t) { const s = t.duel ? far(Math.max(0, t.duel.start)) : ''; if (s !== was.current && el.current) { was.current = s; el.current.textContent = s; } } }), []);
  return (
    <section className="rl-duel" role="dialog" aria-label={`${title(who)} wants to race`}>
      <RouteMap route={r} />
      <div className="rl-duel__txt">
        <h2>{title(who)}<small>{CARS[duel.car].name}</small></h2>
        <p className="rl-duel__way">{DUEL.ways[duel.rid]}</p>
        <p><b>{r.name}</b><span>{fill(DUEL.length, { km: a.km, ends: r.ends })}</span></p>
        <p className="rl-duel__win">{DUEL.win}<Beaten n={bits(rec?.beat || 0)} />{rec?.t > 0 && <span>{fill(DUEL.best, { t: clock(rec.t) })}</span>}</p>
      </div>
      <div className="rl-duel__btns">
        <button type="button" tabIndex={-1} className="rl-btn rl-btn--go" {...hold('act')}>{(pad || !touch) && <kbd>{pad ? PAD.yes : 'F'}</kbd>}{DUEL.yes}<small ref={el} /></button>
        <button type="button" tabIndex={-1} className="rl-btn" onPointerDown={(e) => { e.preventDefault(); onNo(); }}>{(pad || !touch) && <kbd>{pad ? PAD.no : 'G'}</kbd>}{DUEL.no}</button>
      </div>
    </section>
  );
});

/** it is over, and you are still driving: who won, by how much, both times, the same map, and one press for the next one */
export function Verdict({ duel, touch, pad, hold, onNo }) {
  const { route: r, result: R } = duel, who = title(R.who), apart = R.secs == null ? '' : R.secs < 10 ? `${R.secs.toFixed(R.secs < 1 ? 2 : 1)} s` : `${Math.round(R.secs)} s`;
  return (
    <section className={`rl-duel rl-duel--done ${R.won ? 'won' : 'lost'}`} role="status">
      <RouteMap route={r} />
      <div className="rl-duel__txt">
        <h2>{fill(R.won ? DUEL.won : DUEL.lost, { who })}</h2>
        <p><b>{R.secs == null ? DUEL.late : fill(DUEL.by, { m: Math.max(1, Math.round(R.by)), s: apart })}</b><span>{r.name}</span></p>
        <dl>{[[DUEL.you, R.time], [who, R.his]].sort((p, q) => (p[1] || 1e9) - (q[1] || 1e9)).map(([n, t]) => <div key={n}><dt>{n}</dt><dd>{t ? clock(t) : DUEL.nowhere}</dd></div>)}</dl>
        <p className="rl-duel__win"><Beaten n={R.beaten} /><span>{R.time > 0 && (R.best ? (R.old ? DUEL.newBest : DUEL.first) : fill(DUEL.best, { t: clock(R.old) }))}</span></p>
      </div>
      <div className="rl-duel__btns">
        <button type="button" tabIndex={-1} className="rl-btn rl-btn--go" {...hold('act')}>{(pad || !touch) && <kbd>{pad ? PAD.yes : 'F'}</kbd>}{R.won ? fill(DUEL.next, { who: title(R.nextName) }) : DUEL.again}</button>
        <button type="button" tabIndex={-1} className="rl-btn" onPointerDown={(e) => { e.preventDefault(); onNo(); }}>{(pad || !touch) && <kbd>{pad ? PAD.no : 'G'}</kbd>}{DUEL.on}</button>
      </div>
    </section>
  );
}

/** who leads and by how much, and under it the whole route as one straight line: you, the other one, and the gate at the end */
export const Lead = forwardRef(function Lead(_, ref) {
  const el = useRef({}), was = useRef({}), r = (k) => (n) => { el.current[k] = n; };
  useImperativeHandle(ref, () => ({
    tick(t) {
      const D = t.duel, e = el.current, w = was.current, show = !!D && (D.phase === 'line' || D.phase === 'race') && !(D.phase === 'race' && t.count > 0) && !t.done && !t.over; /* on the grid the lit board with the name of the race stands there */ if (!e.box) return;
      if (w.show !== show) { w.show = show; e.box.classList.toggle('show', show); } if (!show) return;
      const roll = D.phase === 'line', near = !roll && D.left < 400, now = performance.now(), put = (k, v) => { if (w[k] !== v) { w[k] = v; e[k].textContent = v; } }, state = roll ? 'roll' : D.home ? 'behind' : Math.abs(D.gap) < 2.5 ? '' : D.gap > 0 ? 'ahead' : 'behind';
      if (roll || D.home || !(now - (w.at || 0) < 200) || w.state !== state) { w.at = now; put('who', roll ? fill(DUEL.roll, { who: title(D.who) }) : D.home ? fill(DUEL.home, { who: title(D.who) }) : leads(D.gap, D.who)); if (w.state !== state) { w.state = state; e.box.dataset.at = state; } } // five times a second is as fast as anybody reads
      put('left', roll ? fill(DUEL.toStart, { n: far(Math.max(0, D.start)) }) : fill(DUEL.toGo, { n: near ? `${Math.ceil(D.left / 10) * 10} m` : far(D.left) })); if (w.near !== near) { w.near = near; e.box.classList.toggle('near', near); }
      const me = (D.me * 100).toFixed(1), him = (D.him * 100).toFixed(1); if (w.me !== me) { w.me = me; e.box.style.setProperty('--me', `${me}%`); } if (w.him !== him) { w.him = him; e.box.style.setProperty('--him', `${him}%`); }
    },
  }), []);
  return <div className="rl-lead" ref={r('box')}><b ref={r('who')} /><div className="rl-lead__road"><i className="him" /><i className="me" /></div><span ref={r('left')} /></div>;
});

/** a route's map with the two of you on it. whole = with the rest of the lap round it */
export const DuelMap = forwardRef(function DuelMap({ route, whole, className }, ref) {
  const el = useRef({}), a = routeArt(route), k = whole ? 1.2 : a.K * 1.6;
  useImperativeHandle(ref, () => ({ tick(t) { const e = el.current; if (!e.me || t.map !== route.map) return; const p = spot(t.pi, t.s, t.x), R = t.rivals[0]; e.me.setAttribute('transform', `translate(${p[0].toFixed(0)} ${p[1].toFixed(0)}) rotate(${(p[2] * 57.2958).toFixed(0)}) scale(${k.toFixed(2)})`); e.him.style.display = R ? '' : 'none'; if (R) { const q = spot(0, R.s, R.x); e.him.setAttribute('transform', `translate(${q[0].toFixed(0)} ${q[1].toFixed(0)}) scale(${k.toFixed(2)})`); } } }), [route, k]);
  return <RouteMap route={route} whole={whole} className={className}><circle ref={(n) => { el.current.him = n; }} className="rl-map__rival" r="46" style={{ display: 'none' }} /><path ref={(n) => { el.current.me = n; }} className="rl-map__me" d="M0 -84L58 66L0 34L-58 66Z" /></RouteMap>;
});
