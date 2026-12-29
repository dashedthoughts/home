// The livery row of the garage: what goes over the paint. Small pictures drawn by the same hand as the car itself (render/liveries.js), one at a time, when the page has a moment.
// Arrow keys move along it, the bumpers of a pad too (Shell.jsx). A locked one says how to earn it, also to a finger.
import { useEffect, useRef, useState } from 'react';
import { CARS, LIVERIES, WRAPS, isPale, paintNo } from './config.js';

const W = 112, H = 80, shelf = new Map(); // the pictures already drawn: livery and paint, since the paint shows through some of them
const ALL = [{ id: '', name: 'NO LIVERY', note: 'Just the paint.' }, ...WRAPS];
export const isShut = (w, unlocks) => !!w.lock && !unlocks[w.lock];
/** the next livery you may have, d = 1 or -1 */
export const nextWrap = (id, d, unlocks) => { const open = ALL.filter((w) => !isShut(w, unlocks)); return open[(Math.max(0, open.findIndex((w) => w.id === id)) + d + open.length) % open.length].id; };

export default function LiveryRow({ cfg, unlocks, onPick, paintAsked = null, onAsk }) {
  const [told, setTold] = useState(null), row = useRef(null), paint = LIVERIES[paintNo(cfg)] || LIVERIES[0], now = ALL.find((w) => w.id === (cfg.wrap || '')) || ALL[0], shown = (told && ALL.find((w) => w.id === told)) || now, shut = isShut(shown, unlocks);
  useEffect(() => { if (paintAsked) setTold(null); }, [paintAsked]); // a locked paint is answered on the same line: the last one you asked about
  useEffect(() => {
    let gone = false, t = 0; const list = [...row.current.querySelectorAll('canvas')];
    const put = (cv, pic) => { const c = cv.getContext('2d'); c.clearRect(0, 0, W, H); c.drawImage(pic, 0, 0); };
    import('./render/liveries.js').then(({ thumb }) => { const next = () => { const cv = list.shift(); if (gone || !cv) return; const k = `${cv.dataset.id}|${paint.body}`; let pic = shelf.get(k), was = !!pic; if (!pic) { pic = document.createElement('canvas'); pic.width = W; pic.height = H; thumb(pic, cv.dataset.id, paint.body, isPale(paint.body)); shelf.set(k, pic); } put(cv, pic); if (was) next(); else t = setTimeout(next, 24); }; next(); });
    return () => { gone = true; clearTimeout(t); };
  }, [paint]);
  const pick = (w) => { onAsk?.(); if (isShut(w, unlocks)) { setTold(w.id); return; } setTold(null); if (w.id !== now.id) onPick(w.id); };
  const key = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const id = nextWrap(now.id, d, unlocks); setTold(null); onPick(id); row.current.querySelector(`[data-w="${id}"]`)?.focus(); };
  return (
    <div className="rl-wraps">
      <div ref={row} role="radiogroup" aria-label="Livery" onKeyDown={key}>
        {ALL.map((w) => { const s = isShut(w, unlocks), on = w.id === now.id; return <button key={w.id} data-w={w.id} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} aria-label={s ? `${w.name}, locked. ${w.how}` : w.name} title={`${w.name}${s ? `. ${w.how}` : ''}${w.best ? `. Drawn for the ${CARS[w.best].name}` : ''}`} aria-disabled={s || undefined} className={`${s ? 'shut' : ''}${w.best === cfg.car ? ' best' : ''}`} style={{ '--a': paint.body, '--b': (CARS[cfg.car].paint === paintNo(cfg) && CARS[cfg.car].second) || paint.stripe }} onClick={() => pick(w)}>{w.id ? <canvas data-id={w.id} width={W} height={H} aria-hidden="true" /> : <i aria-hidden="true" />}</button>; })}
      </div>
      <p aria-live="polite"><b>{paintAsked ? `${paintAsked.name} PAINT` : shown.id ? shown.name : `${paint.name} PAINT`}</b> <span className={paintAsked || shut ? 'how' : ''}>{paintAsked || shut ? `${(paintAsked || shown).how} to open it.` : shown.id ? shown.note : 'No livery.'}</span>{!paintAsked && !shut && shown.best === cfg.car && <i> Drawn for this car.</i>}</p>
    </div>
  );
}
