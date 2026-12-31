// Whom you race, and in what: one line in the race menu (Races.jsx) that says who it is, and the sheet it opens. The rules are in field.js, the pictures come from render/lineup.js.
// One sheet for all of it: how many of them, a car for each, or the race of three, where you take one of a set and race the other two.
import { useEffect, useRef, useState } from 'react';
import { CARS, RIVALS } from './config.js';
import { TRIO, trio, inTrio, against, fieldOf, takeTrio, papersOf, coatsOf, realStats } from './field.js';

const W = 264, H = 156, WAYS = { kurogane: 'Brakes late and dives down the inside.', mira: 'Sits in your slipstream, then comes past.', otto: 'Brakes early and leaves you room.' };
const cap = (s) => s[0] + s.slice(1).toLowerCase(), names = (l) => l.map((k) => CARS[k].name).join(', '), figures = (k, c) => { const p = papersOf(k, c); return `${p[0]} PS, ${p[1].toLocaleString('en-GB')} kg`; };
const key = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; const all = [...e.currentTarget.querySelectorAll('button')], i = all.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); all[(i + d + all.length) % all.length].focus(); };

/** the line in the menu */
export function Against({ cfg, race, onOpen }) {
  const list = fieldOf(cfg, race), three = race.kind !== 'duel' && inTrio(cfg);
  if (race.field === 1) return <p className="rl-against rl-against--none"><small>Against</small><b>Only the marks</b></p>;
  return <button type="button" className="rl-against" onClick={onOpen}><small>{three ? TRIO.name : race.kind === 'duel' ? 'One against one' : 'Against'}</small><b>{names(list.map((q) => q.car))}</b><em>Change</em></button>;
}

/** the race of three, as one more card in the list of races: it opens the sheet with the three of them */
export function ThreeCard({ cfg, on, eng, onOpen }) {
  const cv = useRef(null), set = trio(), all = set.join();
  useEffect(() => { if (set.length < 3) return undefined; let stop = null, gone = false; const at = { [set[0]]: 0, [set[1]]: 1, [set[2]]: 2 };
    import('./render/lineup.js').then((m) => { if (!gone) stop = m.takeAll(() => eng?.()?.booth, set, (id, pic) => { const c = cv.current; if (!c) return; c.getContext('2d').drawImage(pic, at[id] === 1 ? 54 : 0, at[id] * 104, 210, 124); c.classList.add('on'); }); }).catch(() => {}); return () => { gone = true; stop?.(); }; }, [all]); // eslint-disable-line react-hooks/exhaustive-deps
  if (set.length < 3) return null;
  return <button type="button" className={`rl-threecard ${on ? 'on' : ''}`} onClick={onOpen}><canvas ref={cv} width={W} height={332} aria-hidden="true" /><span><b>{TRIO.name}</b><i>Three cars</i><small>{names(set)}</small><em className={on ? 'set' : ''}>{on ? `You drive ${CARS[cfg.car].name}` : 'Take one, race the other two'}</em></span></button>;
}

/** the sheet. onPick(patch) = a word for the settings, onClose() = back to the races */
export function Rivals({ cfg, race, eng, onPick, onClose }) {
  const duel = race.kind === 'duel', three = !duel && inTrio(cfg), list = fieldOf(cfg, race), [at, setAt] = useState(0), slot = Math.min(at, list.length - 1), foe = list[slot], set = trio(), box = useRef(null), btn = useRef(null);
  const all = against(cfg.car), chosen = duel ? cfg.duelCar : cfg.foeCars?.[foe.i], own = fieldOf(duel ? { ...cfg, duelCar: '' } : { ...cfg, three: false, foeCount: 3, foeCars: [] }, race)[duel ? 0 : foe.i].car, his = !(chosen && all.includes(chosen)), changed = duel ? !!cfg.duelCar : (cfg.foeCars || []).some(Boolean), shown = three ? set : all, coats = coatsOf(cfg);
  useEffect(() => { btn.current?.focus({ preventScroll: true }); const f = (e) => { if (e.code !== 'Escape') return; e.preventDefault(); e.stopImmediatePropagation(); onClose(); }; window.addEventListener('keydown', f, true); return () => window.removeEventListener('keydown', f, true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // the pictures, those you can see first
    let stop = null, gone = false; const put = (id, pic) => box.current?.querySelectorAll(`canvas[data-car="${id}"]`).forEach((cv) => { const c = cv.getContext('2d'); c.clearRect(0, 0, W, H); c.drawImage(pic, 0, 0); cv.classList.add('on'); });
    import('./render/lineup.js').then((m) => { if (!gone) stop = m.takeAll(() => eng?.()?.booth, [...new Set([...list.map((q) => q.car), ...shown])], put); }).catch(() => {}); return () => { gone = true; stop?.(); };
  }, [three, duel, cfg.car, list.map((q) => q.car).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const count = (n) => { onPick({ three: false, foeCount: n }); if (at >= n) setAt(0); };
  const give = (car) => { if (duel) onPick({ duelCar: car }); else { const foeCars = [0, 1, 2].map((i) => cfg.foeCars?.[i] || ''); foeCars[foe.i] = car; onPick({ three: false, foeCars }); } };
  const pic = (car) => <canvas data-car={car} width={W} height={H} aria-hidden="true" />;
  return (
    <div className="rl-world rl-rivals" role="dialog" aria-modal="true" aria-label="Rivals" ref={box}>
      <header><h2>{duel ? 'One against one' : 'Rivals'}</h2><button type="button" className="rl-x" aria-label="Back to the races" onClick={onClose}>×</button></header>
      {duel ? <p className="rl-rivals__one">Pick the car you want beside you.</p> : <div className="rl-races__maps rl-rivals__many" role="radiogroup" aria-label="How many rivals" onKeyDown={key}>
        {[1, 2, 3].map((n) => <button key={n} type="button" role="radio" aria-checked={!three && list.length === n} onClick={() => count(n)}>{n}<span> {n > 1 ? 'rivals' : 'rival'}</span></button>)}
        {set.length === 3 && <button type="button" role="radio" className="three" aria-checked={three} onClick={() => onPick(takeTrio(cfg))}>{TRIO.name}</button>}
      </div>}
      {three ? <div className="rl-rivals__in rl-rivals__in--three">
        <p>{TRIO.line}</p>
        <div className="rl-rivals__set" role="radiogroup" aria-label="Your car" onKeyDown={key}>{set.map((k) => <button key={k} type="button" role="radio" aria-checked={cfg.car === k} onClick={() => onPick({ car: k, three: true })}>{pic(k)}<b>{CARS[k].name}</b><small>{figures(k, cfg)}</small><em>{cfg.car === k ? 'You drive this' : `${cap(RIVALS[list.find((q) => q.car === k).i].name)} drives this`}</em></button>)}</div>
        {realStats.there && <button type="button" className="rl-rivals__real" role="switch" aria-checked={realStats.on(cfg)} onClick={() => onPick(realStats.set(!realStats.on(cfg)))}><b>Real stats</b><span>{realStats.on(cfg) ? 'On: published figures.' : 'Suggested for this race: published figures.'}</span></button>}
      </div> : <div className="rl-rivals__in">
        <div className="rl-rivals__who" role="radiogroup" aria-label="Rival" onKeyDown={key}>{list.map((q, i) => { const r = RIVALS[q.i], coat = coats[q.i]; return <button key={r.id} type="button" role="radio" aria-checked={i === slot} onClick={() => setAt(i)}>{pic(q.car)}<b><i style={{ '--a': coat.body, '--b': coat.stripe }} />{cap(r.name)}</b><small>{CARS[q.car].name}</small><span>{WAYS[r.id]}</span></button>; })}</div>
        <h3>A car for {cap(RIVALS[foe.i].name)}</h3>
        <div className="rl-rivals__cars" role="radiogroup" aria-label={`Car for ${cap(RIVALS[foe.i].name)}`} onKeyDown={key}>
          <button type="button" role="radio" aria-checked={his} onClick={() => give('')}>{pic(own)}<b>Own choice</b><small>{CARS[own].name}</small></button>
          {all.map((k) => <button key={k} type="button" role="radio" aria-checked={!his && chosen === k} onClick={() => give(k)}>{pic(k)}<b>{CARS[k].name}</b><small>{k === cfg.car ? 'Same as yours' : figures(k, cfg)}</small></button>)}
        </div>
      </div>}
      <footer><p role="status"><b>{CARS[cfg.car].name}</b><span>{`against ${names(list.map((q) => q.car))}`}</span></p>{!three && changed && <button type="button" className="rl-btn" onClick={() => onPick(duel ? { duelCar: '' } : { foeCars: [] })}>Reset</button>}<button ref={btn} type="button" className="rl-btn rl-btn--go" onClick={onClose}>Done</button></footer>
    </div>
  );
}
