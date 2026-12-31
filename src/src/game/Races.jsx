// The races as a player picks them: a map, then a route on it, each drawn small with its length, its height, what wins it and your best.
// The races themselves are data (track/routes.js). Records: the store keys of keyOf (config.js), one set for every race.
import { useEffect, useRef, useState } from 'react';
import { MAPS, mapOf } from './track/circuit.js';
import { routesOf, raced, KINDS, FOES } from './track/routes.js';
import { RIVALS, keyOf } from './config.js';
import { art, routeArt } from './map.js';
import { getBestBy, setBestBy } from '../lib/store.js';
import { Against, Rivals, ThreeCard } from './Rivals.jsx';
import { inTrio, takeTrio, open } from './field.js';

const clock = (t) => { const m = Math.floor(t / 60); return `${m}:${(t - m * 60).toFixed(2).padStart(5, '0')}`; };
export const figure = (kind, v, metric) => (kind === 'speed' ? `${Math.round(v * (metric ? 1 : 0.6214))} ${metric ? 'km/h' : 'mph'}` : Math.round(v).toLocaleString('en-GB'));
/** the race these settings mean, or null (free drive, zen) */
export const raceOf = (c) => raced(c.mode, mapOf(c.map), c.route);
/** where a record of these settings is kept. The full laps keep the places they always had */
export const keyFor = (kind, c) => { const r = raceOf(c); return keyOf(kind, { ...c, map: mapOf(c.map), route: r && !r.full ? r.id : null }); };
/** a duel: how many of the three you have beaten here, and who is next */
export const beaten = (r) => getBestBy(`rl:duel:${r.id}`) || 0;
export const foeOf = (n) => RIVALS[FOES[n % 3]];
/** settings as the engine wants them: the race named, the next rival in line, and the race's own weather unless you have picked yours */
export const dressed = (c, touch) => { const r = raceOf(c); return { ...c, route: r?.id || null, foe: r?.kind === 'duel' ? beaten(r) % 3 : 0, weather: r?.rain && !c.ownSky ? 'rain' : c.weather, auto: c.auto == null && touch ? true : c.auto, assist: c.assist == null ? touch : c.assist, radio: c.radio || 'synth' }; };
/** your best at a race, in words, or '' */
export function bestOf(r, c, metric) {
  if (r.kind === 'duel') { const n = Math.min(3, beaten(r)); return n ? `${n} of 3 beaten` : ''; }
  const k = keyFor(c.mode === 'trial' ? 'lap' : 'race', { ...c, map: r.map, route: r.id }), v = getBestBy(k); if (!v) return '';
  return r.kind === 'speed' || r.kind === 'drift' ? `Best ${figure(r.kind, v, metric)}` : `Best ${clock(c.mode === 'trial' ? v.t : v)}`;
}
/** what a finished race leaves behind: { best, old } of this race, whichever way it is counted */
export function record(r, c, e) {
  if (r.kind === 'duel') { if (e.pos === 1) setBestBy(`rl:duel:${r.id}`, beaten(r) + 1); return null; }
  const k = keyFor('race', c), old = getBestBy(k) || 0, more = r.kind === 'speed' || r.kind === 'drift', v = more ? e.value : e.time, best = more ? v > old : !old || v < old; if (best && v > 0) setBestBy(k, v); return { best, old };
}
const distance = (r) => { const a = routeArt(r), n = r.full ? 2 : a.laps; return n > 1 ? `${n} laps of ${a.km} km` : `${a.km} km`; };

/** one against one: a ring where it starts and a chequered flag where it ends. k = how big */
export const Ends = ({ route, k }) => { const { A, Z } = routeArt(route); return (
  <><circle className="rl-route__from" cx={A[0]} cy={A[1]} r={62 * k} style={{ '--k': k }} /><g className="rl-route__flag" transform={`translate(${Z[0]} ${Z[1]}) scale(${(k * 1.15).toFixed(3)})`}><rect x="-84" y="-84" width="168" height="168" />{[0, 2, 4, 6, 8, 10, 12, 14].map((i) => { const y = i >> 2, x = (i & 3) + (y & 1); return <path key={i} d={`M${-72 + x * 36} ${-72 + y * 36}h36v36h-36z`} />; })}</g></>); };
/** the lines of a race, over a faint map: a bar where it starts, squares where it ends */
export function RouteLines({ route, rest = true, k }) {
  const a = routeArt(route); return <g className="rl-route">{rest && <path className="rl-route__rest" d={art(route.map).LOOP} />}<path className="rl-route__case" d={a.d} /><path className="rl-route__road" d={a.d} /><path className="rl-route__start" d={a.START} />{a.END && <path className="rl-route__end" d={a.END} />}{route.kind === 'duel' && <Ends route={route} k={k || a.K} />}</g>;
}
/** a race drawn, as big as it can be. whole = with the rest of the lap round it */
export function RouteMap({ route, whole = false, className = '', children }) {
  const a = routeArt(route), k = whole ? 1 : a.K;
  return <svg className={`rl-map ${whole ? '' : 'rl-map--part '}${className}`} viewBox={whole ? art(route.map).VIEW : a.VIEW} style={{ '--k': k }} role="img" aria-label={`Map of ${route.name}`}><RouteLines route={route} rest={whole || !route.full} k={k} />{children}</svg>;
}
export const about = (r) => `${KINDS[r.kind]}, ${distance(r)}, ${routeArt(r).lift}`;

/** the race menu. onGo = start it now, onClose(route) = keep it and go back to the garage */
export function RaceMenu({ cfg, metric, eng, onRivals, onGo, onClose }) {
  const [route, setRoute] = useState(() => raceOf(cfg)), [foes, setFoes] = useState(false), btn = useRef(null), trial = cfg.mode === 'trial';
  useEffect(() => { btn.current?.focus({ preventScroll: true }); }, [foes]);
  if (foes) return <Rivals cfg={dressed({ ...cfg, map: route.map, route: route.id })} race={route} eng={eng} onPick={(p) => onRivals(mapOf(cfg.map) === route.map ? { ...p, route: route.id } : p)} onClose={() => setFoes(false)} />;
  const list = routesOf(route.map, cfg.mode);
  const key = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = list[(list.indexOf(route) + d + list.length) % list.length]; setRoute(n); e.currentTarget.querySelectorAll('button')[list.indexOf(n)]?.focus(); };
  return (
    <div className="rl-world rl-races" role="dialog" aria-modal="true" aria-label="Pick a race">
      <header><h2>{trial ? 'Time trial' : 'Race'}</h2><button type="button" className="rl-x" aria-label="Back to the garage" onClick={() => onClose(route)}>×</button></header>
      <div className="rl-races__maps" role="radiogroup" aria-label="Map">
        {Object.entries(MAPS).map(([k, m]) => <button key={k} type="button" role="radio" aria-checked={route.map === k} onClick={() => { if (route.map !== k) setRoute(routesOf(k, cfg.mode)[0]); }}>{m.name.replace(/ (Night )?Loop$/, '')}</button>)}
      </div>
      <div className="rl-races__list" role="radiogroup" aria-label="Route" onKeyDown={key}>
        {list.map((r) => { const best = bestOf(r, cfg, metric); return (
          <button key={r.id} type="button" role="radio" aria-checked={r === route} tabIndex={r === route ? 0 : -1} onClick={() => setRoute(r)} onDoubleClick={() => onGo(r)}>
            <RouteMap route={r} /><span><b>{r.name}</b><i>{KINDS[r.kind]}</i><small>{distance(r)}</small><small>{routeArt(r).lift}</small><em className={best ? 'set' : ''}>{best || 'Not raced yet'}</em></span>
          </button>); })}
        {!trial && <ThreeCard cfg={cfg} on={open(route) && inTrio(cfg)} eng={eng} onOpen={() => { if (!open(route)) setRoute(list.find(open)); onRivals(takeTrio(cfg)); setFoes(true); }} />}
      </div>
      <footer><p role="status"><b>{route.name}</b><span>{route.line}</span></p>{!trial && <Against cfg={dressed({ ...cfg, map: route.map, route: route.id })} race={route} onOpen={() => setFoes(true)} />}<button ref={btn} type="button" className="rl-btn rl-btn--go" onClick={() => onGo(route)}>{trial ? 'Drive' : 'Race'}</button></footer>
    </div>
  );
}
