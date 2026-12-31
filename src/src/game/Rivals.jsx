// Whom you race, and in what: one line in the race menu (Races.jsx) that says who it is, and the sheet it opens. The rules are in field.js, the pictures come from render/lineup.js.
// One sheet for all of it: how many of them, a car for each, or the race of three, where you take one of a set and race the other two.
import { useEffect, useRef, useState } from 'react';
import { CARS, RIVALS } from './config.js';
import { TRIO, trio, inTrio, against, fieldOf, realStats } from './field.js';

const W = 264, H = 156, WAYS = { kurogane: 'Brakes late and dives down the inside.', mira: 'Sits in your slipstream, then comes past.', otto: 'Brakes early and leaves you room.' };
const cap = (s) => s[0] + s.slice(1).toLowerCase(), names = (l) => l.map((k) => CARS[k].name).join(', '), figures = (c) => `${c.papers[0]} PS, ${c.papers[1].toLocaleString('en-GB')} kg`;
const key = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; const all = [...e.currentTarget.querySelectorAll('button')], i = all.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); all[(i + d + all.length) % all.length].focus(); };

/** the line in the menu */
export function Against({ cfg, race, onOpen }) {
  const list = fieldOf(cfg, race), three = race.kind !== 'duel' && inTrio(cfg);
  if (race.field === 1) return <p className="rl-against rl-against--none"><small>Against</small><b>Only the marks</b></p>;
  return <button type="button" className="rl-against" onClick={onOpen}><small>{three ? TRIO.name : race.kind === 'duel' ? 'One against one' : 'Against'}</small><b>{names(list.map((q) => q.car))}</b><em>Change</em></button>;
}

/** the sheet. onPick(patch) = a word for the settings, onClose() = back to the races */
export function Rivals({ cfg, race, eng, onPick, onClose }) {
  const duel = race.kind === 'duel', three = !duel && inTrio(cfg), list = fieldOf(cfg, race), [at, setAt] = useState(0), slot = Math.min(at, list.length - 1), foe = list[slot], set = trio(), box = useRef(null), btn = useRef(null);
  const all = against(cfg.car), chosen = duel ? cfg.duelCar : cfg.foeCars?.[foe.i], own = fieldOf(duel ? { ...cfg, duelCar: '' } : { ...cfg, three: false, foeCount: 3, foeCars: [] }, race)[duel ? 0 : foe.i].car, his = !(chosen && all.includes(chosen)), changed = duel ? !!cfg.duelCar : (cfg.foeCars || []).some(Boolean), shown = three ? set : all;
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
      {!duel && <div className="rl-races__maps rl-rivals__many" role="radiogroup" aria-label="How many rivals" onKeyDown={key}>
        {[1, 2, 3].map((n) => <button key={n} type="button" role="radio" aria-checked={!three && list.length === n} onClick={() => count(n)}>{n}<span> {n > 1 ? 'rivals' : 'rival'}</span></button>)}
        {set.length === 3 && <button type="button" role="radio" className="three" aria-checked={three} onClick={() => onPick({ three: true, ...(set.includes(cfg.car) ? {} : { car: set[0] }) })}>{TRIO.name}</button>}
      </div>}
      {three ? <div className="rl-rivals__in rl-rivals__in--three">
        <p>{TRIO.line}</p>
        <div className="rl-rivals__set" role="radiogroup" aria-label="Your car" onKeyDown={key}>{set.map((k) => <button key={k} type="button" role="radio" aria-checked={cfg.car === k} onClick={() => onPick({ car: k, three: true })}>{pic(k)}<b>{CARS[k].name}</b><small>{figures(CARS[k])}</small><em>{cfg.car === k ? 'You drive this' : `${cap(RIVALS[list.find((q) => q.car === k).i].name)} drives this`}</em></button>)}</div>
        {realStats.there && <button type="button" className="rl-rivals__real" role="switch" aria-checked={realStats.on(cfg)} onClick={() => onPick(realStats.set(!realStats.on(cfg)))}><b>Real stats</b><span>{realStats.on(cfg) ? 'On: published figures.' : 'Suggested for this race: published figures.'}</span></button>}
      </div> : <div className="rl-rivals__in">
        <div className="rl-rivals__who" role="radiogroup" aria-label="Rival" onKeyDown={key}>{list.map((q, i) => { const r = RIVALS[q.i]; return <button key={r.id} type="button" role="radio" aria-checked={i === slot} onClick={() => setAt(i)}>{pic(q.car)}<b><i style={{ '--a': r.body, '--b': r.stripe }} />{cap(r.name)}</b><small>{CARS[q.car].name}</small><span>{WAYS[r.id]}</span></button>; })}</div>
        <h3>A car for {cap(RIVALS[foe.i].name)}</h3>
        <div className="rl-rivals__cars" role="radiogroup" aria-label={`Car for ${cap(RIVALS[foe.i].name)}`} onKeyDown={key}>
          <button type="button" role="radio" aria-checked={his} onClick={() => give('')}>{pic(own)}<b>Own choice</b><small>{CARS[own].name}</small></button>
          {all.map((k) => <button key={k} type="button" role="radio" aria-checked={!his && chosen === k} onClick={() => give(k)}>{pic(k)}<b>{CARS[k].name}</b><small>{k === cfg.car ? 'Same as yours' : figures(CARS[k])}</small></button>)}
        </div>
      </div>}
      <footer><p role="status"><b>{CARS[cfg.car].name}</b><span>{`against ${names(list.map((q) => q.car))}`}</span></p>{!three && changed && <button type="button" className="rl-btn" onClick={() => onPick(duel ? { duelCar: '' } : { foeCars: [] })}>Own cars</button>}<button ref={btn} type="button" className="rl-btn rl-btn--go" onClick={onClose}>Done</button></footer>
    </div>
  );
}
