// What the player sees of the police: how wanted, what is at stake, who is talking, and the two bars that matter (getting away, getting caught).
// Written to directly, like the rest of the HUD. Shell.jsx mounts it, ticks it, and hands it events through policeNews().
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { spot } from './map.js';
import { POLICE_WORDS as W } from './radio.js';
import { getBestBy, setBestBy } from '../lib/store.js';

const money = (n) => Math.round(n).toLocaleString('en-GB');
const DOTS = [0, 1, 2, 3, 4, 5, 6, 7], HIDES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const PoliceHud = forwardRef(function PoliceHud({ touch }, ref) {
  const el = useRef({}), was = useRef({}), r = (k) => (n) => { el.current[k] = n; };
  useImperativeHandle(ref, () => ({
    tick(t) {
      const e = el.current, w = was.current, p = t.police; if (!e.box || !p) return;
      const put = (k, v) => { if (w[k] !== v) { w[k] = v; e[k].textContent = v; } }, cls = (k, c, on) => { const q = k + c; if (w[q] !== on) { w[q] = on; e[k].classList.toggle(c, on); } }, sty = (k, v) => { if (w[`${k}v`] !== v) { w[`${k}v`] = v; e[k].style.setProperty('--v', v); } };
      const live = p.heat > 0 && !t.over && !t.done; cls('box', 'show', live); cls('rear', 'calm', !!p.calm);
      if (live) {
        for (let i = 0; i < 5; i++) { cls(`h${i}`, 'on', i < p.heat); sty(`h${i}`, i === p.heat ? p.heatBar.toFixed(2) : '0'); }
        put('bounty', money(p.bounty)); const lost = !p.seen; cls('box', 'lost', lost); sty('cool', lost ? p.cooldown.toFixed(3) : '0');
        put('word', lost ? (p.hiding ? W.hidden : W.cooling) : p.flat > 0.3 ? W.flat : W.bounty);
      }
      // the way through a closed road: on screen from the moment it matters until you are past it
      const C = live && p.closure && p.closure.near ? p.closure : null; cls('gap', 'show', !!C); if (C) { put('gapT', W.sign[C.side + 1]); put('gapS', W.behind.replace('{n}', Math.round(C.dist / 5) * 5)); if (w.gapSide !== C.side) { w.gapSide = C.side; e.gap.dataset.side = C.side; } }
      // who is behind you: a red and blue mark on the bottom edge, on the side they are on, bigger as they close in
      for (let i = 0; i < 3; i++) {
        const u = live && p.rear ? p.rear[i] : null, k = `b${i}`; cls(k, 'show', !!u); if (!u) { w[`${k}x`] = null; continue; }
        const to = Math.max(-34, Math.min(34, u.side * 6.5)), old = w[`${k}x`], x = old == null || w[`${k}id`] !== u.id ? to : old + (to - old) * 0.25; w[`${k}x`] = x; w[`${k}id`] = u.id;
        e[k].style.transform = `translateX(${x.toFixed(1)}vw) scale(${(1.15 - 0.75 * Math.min(1, u.dist / 80)).toFixed(3)})`; e[k].style.setProperty('--a', (1 - 0.6 * Math.min(1, u.dist / 80)).toFixed(2));
        if (i === 0) e.dist.style.transform = `translateX(${((Math.max(-9, Math.min(18, x)) - x) / (1.15 - 0.75 * Math.min(1, u.dist / 80))).toFixed(1)}vw)`; // the number keeps clear of the dials and the radio
        if (i === 0) put('dist', W.behind.replace('{n}', Math.round(u.dist < 10 ? u.dist : Math.round(u.dist / 5) * 5)));
      }
      const caught = live && p.bust > 0.04 && !p.nick; cls('bust', 'show', caught); if (caught) { sty('bustBar', p.bust.toFixed(2)); put('bustW', p.canBreak ? W.out : W.boxed); }
      const say = p.radio && !t.done ? p.radio.id : 0; if (w.say !== say) { w.say = say; if (say) { e.who.textContent = p.radio.who; e.text.textContent = p.radio.text; } e.radio.classList.toggle('show', !!say); }
    },
  }), []);
  return (
    <div className={`rl-police ${touch ? 'rl-police--touch' : ''}`} aria-hidden="true">
      <div className="rl-heat" ref={r('box')}>
        <ol>{[0, 1, 2, 3, 4].map((i) => <li key={i} ref={r(`h${i}`)} />)}</ol>
        <p><b ref={r('bounty')}>0</b><span ref={r('word')}>{W.bounty}</span></p>
        <i ref={r('cool')} />
      </div>
      <div className="rl-call" ref={r('radio')}><b ref={r('who')} /><span ref={r('text')} /></div>
      <div className="rl-gap" ref={r('gap')}><svg viewBox="0 0 60 34"><path d="M2 4V30M58 4V30" /><path className="way" d="M30 31V7M21 15L30 5L39 15" /></svg><div><b ref={r('gapT')} /><span ref={r('gapS')} /></div></div>
      <div className="rl-rear" ref={r('rear')}>{[2, 1, 0].map((i) => <i key={i} ref={r(`b${i}`)}>{i === 0 && <b ref={r('dist')} />}</i>)}</div>
      <div className="rl-bust" ref={r('bust')}><b ref={r('bustW')}>{W.boxed}</b><i ref={r('bustBar')} /></div>
    </div>
  );
});
export default PoliceHud;

/** their dots, the road block and the hiding places, inside the small map */
export const PoliceMap = forwardRef(function PoliceMap(_, ref) {
  const el = useRef({}), was = useRef({}), r = (k) => (n) => { el.current[k] = n; };
  useImperativeHandle(ref, () => ({
    tick(t) {
      const e = el.current, w = was.current, p = t.police; if (!e.c0 || !p) return;
      const at = (n, q) => { n.setAttribute('cx', q[0].toFixed(0)); n.setAttribute('cy', q[1].toFixed(0)); }, vis = (k, on) => { if (w[k] !== on) { w[k] = on; e[k].style.display = on ? '' : 'none'; } };
      DOTS.forEach((i) => { const u = p.units[i], k = `c${i}`; vis(k, !!u); if (u) { at(e[k], spot(u.pi, u.s, u.x)); const c = `rl-map__cop ${p.seen ? '' : 'blind'}`; if (w[`${k}c`] !== c) { w[`${k}c`] = c; e[k].setAttribute('class', c); } } });
      HIDES.forEach((i) => { const h = p.hides[i], k = `h${i}`; vis(k, !!h); if (h && w[`${k}s`] !== h.s) { w[`${k}s`] = h.s; at(e[k], spot(h.pi, h.s, h.x)); } });
      vis('block', !!p.closure); if (p.closure) { const q = spot(0, p.closure.s, 0); e.block.setAttribute('transform', `translate(${q[0].toFixed(0)} ${q[1].toFixed(0)}) rotate(${(q[2] * 57.2958).toFixed(0)})`); }
    },
  }), []);
  const off = { display: 'none' };
  return (
    <g>
      {HIDES.map((i) => <circle key={i} ref={r(`h${i}`)} className="rl-map__hide" r="34" style={off} />)}
      <path ref={r('block')} className="rl-map__block" d="M-90 0H90" style={off} />
      {DOTS.map((i) => <circle key={i} ref={r(`c${i}`)} className="rl-map__cop" r="42" style={off} />)}
    </g>
  );
});

function remember(r) { const old = getBestBy('rl:chase'), best = !old || r.bounty > old.bounty; if (best) setBestBy('rl:chase', { bounty: Math.round(r.bounty), time: r.time, heat: r.heat }); return { old, best }; }
/** the bigger moments, as one line each. Keeps the best chase */
export function policeNews(e, say) {
  const fill = ([a, b], n) => [a, b.replace('{n}', money(n))];
  switch (e.type) {
    case 'police': say(...W[`heat${e.level || 1}`], 'bad', 2600); break;
    case 'heat': if (e.level > 1) say(...W[`heat${e.level}`], 'bad', 2400); break;
    case 'takedown': if (e.mine) say(W.takedown, `+${money(e.pay)}`, 'good', 1500); break;
    case 'escaped': {
      const { old, best } = remember(e);
      const [a, b] = fill(e.bored ? W.bored : W.escaped, e.bounty); say(a, best && old ? `${b}. ${W.best}` : b, 'good', 2800); break;
    }
    case 'complete': case 'over': if (e.chase?.kept) remember(e.chase); break;
    case 'nabbed': if (!e.over) say(...fill(W.busted, e.lost), 'bad', 3000); break;
    default:
  }
}
/** one figure for the results card: what this run earned from the police */
export function chaseFigure(final) {
  const c = final.chase, best = getBestBy('rl:chase')?.bounty || 0; if (!(final.bounty > 0) && !c) return null;
  return { label: W.bounty, value: money(final.bounty), best, note: c ? (c.kept ? (final.reason === 'park' ? W.slipped : W.flag) : W.kept).replace('{n}', money(c.bounty)) : '' };
}
