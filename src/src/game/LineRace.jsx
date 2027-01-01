import { forwardRef, useImperativeHandle, useRef } from 'react';
import { GLYPHS } from './letters.js';
import { COLOURS, colourOf, runningOrder, togo } from './line.js';
import { Letters, Frame } from './Line.jsx';
import { createHints } from './hints.js';
import { HOME } from './light.js';
import { CELLS } from './render/burn.js'; // the same cells as on the machine
import { main, sample, wrap, mapId } from './track/circuit.js';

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
  const w = n * 10.5 - 2.5; return <svg ref={all} className="rlv-fig" viewBox={`-1 -1 ${w + 2} 10`} style={{ '--w': (w + 2) / 10, '--h': `${(h * 10) / 8}px` }} fill="none" aria-hidden="true">{Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${i * 10.5} 0)`} ref={(g) => { el.current[i] = g && [...g.children]; }}><path className="edge" pathLength="1" /><path className="glow" pathLength="1" /><path pathLength="1" /></g>)}</svg>;
});

/** the lap as one thin line, and where the six are on it */
const Way = forwardRef(function Way(_, ref) {
  const line = useRef(null), under = useRef(null), dots = useRef([]), of = useRef(''), box = useRef([0, 0, 1]), at = useRef({});
  useImperativeHandle(ref, () => ({ set(S, mine) {
    const o = at.current, id = `${mapId}${main.L}`, xy = (d) => { sample(main, wrap(d), o); const [a, b, k] = box.current; return [(o.x - a) * k, (o.z - b) * k]; };
    if (of.current !== id) { of.current = id; const P = Array.from({ length: 180 }, (_, i) => { sample(main, (i / 180) * main.L, o); return [o.x, o.z]; }), X = P.map((p) => p[0]), Z = P.map((p) => p[1]), a = Math.min(...X), b = Math.min(...Z), w = Math.max(...X) - a, h = Math.max(...Z) - b, k = 88 / Math.max(w, h); box.current = [a - (100 / k - w) + 6 / k /* against the right edge */, b - 6 / k, k]; for (const n of [under.current, line.current]) n.setAttribute('d', `M${P.map((p) => [(p[0] - box.current[0]) * k, (p[1] - box.current[1]) * k].map((v) => v.toFixed(1)).join(' ')).join('L')}Z`); }
    [...S.rivals.map((r, i) => [r.d, S.light.others[i]?.id]), [S.d, mine]].forEach(([d, who], i) => { const n = dots.current[i]; if (!n) return; const p = xy(d); n.setAttribute('transform', `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`); if (n.dataset.who !== who) { n.dataset.who = who; n.style.setProperty('--c', colourOf(who)?.hex); } });
  } }), []);
  return <svg className="rlv-way" viewBox="0 0 100 100" aria-hidden="true"><path ref={under} className="under" fill="none" vectorEffect="non-scaling-stroke" /><path ref={line} fill="none" vectorEffect="non-scaling-stroke" />{Array.from({ length: 6 }, (_, i) => <g key={i} ref={(n) => { dots.current[i] = n; }}><circle r={i === 5 ? 4.6 : 3.2} />{i === 5 && <circle className="core" r="2.4" />}</g>)}</svg>;
});

/** what stands in the picture all the time is his place, his speed and his tank. The rest comes with news and goes again: SAYS seconds after the start, another place, another lap, the last kilometre. The song's name: when another begins */
export const SAYS = 4, newsOf = (S, pos) => `${pos} ${S.lap} ${S.end > 0 && S.end - S.d < 1000}`;
export const WorldHud = forwardRef(function WorldHud({ metric, state, touch, pad, song, known, onKnown }, ref) {
  const pos = useRef(null), speed = useRef(null), way = useRef(null), el = useRef({}), r = (k) => (n) => { el.current[k] = n; }, was = useRef({ t: 0 }), six = useRef([]), told = useRef(null), songNow = useRef(song); songNow.current = song;
  useImperativeHandle(ref, () => ({ tick(t) {
    const e = el.current, w = was.current, S = state(), now = performance.now(); if (!S?.light || !e.box) return; const mine = S.light.me.id, put = (k, v) => { if (w[k] !== v) { w[k] = v; e[k].textContent = v; } }, cls = (k, c, on) => { const q = `${k} ${c}`; if (w[q] !== on) { w[q] = on; e[k].classList.toggle(c, on); } };
    const news = newsOf(S, t.pos); if (w.news !== news || t.count > 0) { w.news = news; w.till = now + SAYS * 1000; } if (w.song !== songNow.current) { w.song = songNow.current; w.sung = now + SAYS * 1000; }
    cls('box', 'quiet', now > w.till); cls('box', 'sings', now < w.sung);
    pos.current.set(t.pos); if (now - w.t > 100 || t.count > 0) { w.t = now; speed.current.set(metric ? t.kmh : Math.round(t.kmh * 0.6214)); put('left', togo(S, metric)); way.current.set(S, mine); hint(S, t, Math.max(0, Math.min(5, S.raceT - (w.raced ?? 0) || 0))); w.raced = S.raceT; }
    const O = runningOrder(S, mine), key = O.join(); if (w.key !== key) { w.key = key; O.forEach((id, i) => { const n = six.current[i]; if (!n) return; n.style.setProperty('--c', colourOf(id)?.hex || '#8ff2ff'); n.classList.toggle('me', id === mine); }); }
    if (w.mine !== mine) { w.mine = mine; e.box.style.setProperty('--me', colourOf(mine)?.hex); }
    const H = S.light.hard, lives = H ? H.lives : -1; if (w.lives !== lives) { const lost = lives >= 0 && lives < w.lives; w.lives = lives; e.lives.hidden = lives < 0; [...e.lives.children].forEach((q, i) => { q.classList.toggle('gone', i >= lives); q.classList.toggle('now', lost && i === lives); }); }
    const v = Math.max(0, Math.min(1, t.nos ?? 0)).toFixed(3); if (w.v !== v) { cls('tank', 'more', +v > +(w.v || 0)); w.v = v; [...e.tank.children].forEach((q, i) => { const k = Math.max(0, Math.min(1, +v * CELLS - i)).toFixed(2); if (q.dataset.k !== k) { q.dataset.k = k; q.style.setProperty('--k', k); } }); cls('tank', 'full', +v > 0.985); } cls('tank', 'burn', !!t.nosOn); cls('tank', 'dry', +v < 0.02);
    const on = t.count > 0 ? (t.count > 2 ? 1 : t.count > 1 ? 2 : 3) : 0; if (w.on !== on) { cls('lamps', 'go', !on && w.on > 0); w.on = on; [...e.lamps.children].forEach((q, i) => q.classList.toggle('on', on ? i < on : false)); cls('lamps', 'wait', on > 0); }
    cls('box', 'over', !!(t.done || t.over)); cls('box', 'seat', t.cam === 'cockpit'); // the seat has a display of its own, and says how fast
  } }), [metric, state]); // eslint-disable-line react-hooks/exhaustive-deps
  function hint(S, t, dt) {
    const w = was.current, e = el.current, show = (told.current ||= createHints(known, onKnown)).step(S, t, dt);
    const id = show?.id || ''; if (w.hint === id) return; w.hint = id; e.hint.classList.toggle('on', !!show); if (show) { e.key.textContent = pad ? show.pad : touch ? '' : show.keys; e.word.textContent = show.word; }
  }
  return <div className="rlv-hud" ref={r('box')} aria-hidden="true">
    <div className="rlv-hud__l"><p><Fig ref={pos} fresh /><b className="rlv-lives" ref={r('lives')} hidden><i /><i /><i /></b><span>of 6</span><em ref={r('left')} /></p><div className="rlv-order">{COLOURS.map((c, i) => <i key={c.id} ref={(n) => { six.current[i] = n; }} />)}</div></div>
    <div className="rlv-hud__r"><p><Fig ref={speed} n={3} back /><span>{metric ? 'km/h' : 'mph'}</span></p><div className="rlv-tank" ref={r('tank')}>{Array.from({ length: CELLS }, (_, i) => <i key={i} />)}</div></div>
    <div className="rlv-hud__m"><Way ref={way} />{song && <small>{song}</small>}</div>
    <div className="rlv-lamps" ref={r('lamps')}><i /><i /><i /></div>
    <div className="rlv-hint" ref={r('hint')}><b ref={r('word')} /><kbd ref={r('key')} /></div>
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
    <div className="rlv-sets">{won ? <p className="rlv-time"><Letters text={clock(e.time)} h={30} w={3} c="#cfeef8" glow={0.3} />{e.cuts > 0 && <span>{e.cuts} cut</span>}</p> : <><ol className="rlv-order rlv-order--end">{e.order.map((id, i) => <li key={id} className={id === mine ? 'me' : ''} style={{ '--c': colourOf(id)?.hex, '--n': i }}><i /><span>{id === mine ? 'You' : i + 1}</span></li>)}</ol>
      <p className="rlv-said"><b>{e.out ? HOME.out : e.gap > 0 && e.gap < 60 ? `${e.gap.toFixed(2)} s behind ${cap(first?.name || 'the first')}` : `${cap(first?.name || 'The first')} was far ahead`}</b>{!e.out && <span>Your time {clock(e.time)}</span>}</p></>}
      <div className="rlv-btns"><Big ref={main} text="START AGAIN" on onClick={onAgain} /><Big text="LOBBY" onClick={onLobby} /></div></div></div></div>;
}
/** out in the real city, home first: small, high, and he rides on under it */
export const WorldOut = ({ e, clock, onLobby }) => <div className="rlv-out" role="status"><Letters text={TH[e.pos] || '1ST'} h={26} w={3} /><span>{clock(e.time)}</span>{e.cuts > 0 && <span>{e.cuts} cut</span>}<button type="button" onClick={onLobby}>Lobby</button></div>;
