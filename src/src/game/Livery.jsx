// The livery row of the garage: what goes over the paint. Each button is a picture of your own car wearing it, taken by the game's own graphics card (render/portrait.js), one at a time, when the page has a moment.
// Arrow keys move along it, the bumpers of a pad too (Shell.jsx). A locked one says how to earn it, also to a finger.
import { useEffect, useRef, useState } from 'react';
import { CARS, WRAPS, coatOf, paintNo, paintFor } from './config.js';

const W = 264, H = 156, shelf = new Map(); // the pictures already taken: vehicle, paint, livery. The last few dozen, 160 KB each
const ALL = [{ id: '', name: 'NO LIVERY', note: 'Just the paint.' }, ...WRAPS];
export const isShut = (w, unlocks) => !!w.lock && !unlocks[w.lock];
/** the next livery you may have, d = 1 or -1 */
export const nextWrap = (id, d, unlocks) => { const open = ALL.filter((w) => !isShut(w, unlocks)); return open[(Math.max(0, open.findIndex((w) => w.id === id)) + d + open.length) % open.length].id; };

export default function LiveryRow({ cfg, unlocks, onPick, paintAsked = null, onAsk, eng }) {
  const [told, setTold] = useState(null), row = useRef(null), paint = coatOf(cfg), now = ALL.find((w) => w.id === (cfg.wrap || '')) || ALL[0], shown = (told && ALL.find((w) => w.id === told)) || now, shut = isShut(shown, unlocks);
  useEffect(() => { if (paintAsked) setTold(null); }, [paintAsked]); // a locked paint is answered on the same line: the last one you asked about
  useEffect(() => {
    let gone = false, t = 0; const list = [...row.current.querySelectorAll('canvas')], from = performance.now(), key = (id) => `${cfg.car}|${paint.name}${paint.body}|${id}`, put = (cv, pic) => { const c = cv.getContext('2d'); c.clearRect(0, 0, W, H); if (pic) c.drawImage(pic, 0, 0); cv.classList.toggle('on', !!pic); };
    for (const cv of list) put(cv, shelf.get(key(cv.dataset.id))); const todo = list.filter((cv) => !shelf.has(key(cv.dataset.id))).sort((a, b) => (b.dataset.id === (cfg.wrap || '')) - (a.dataset.id === (cfg.wrap || ''))); if (!todo.length) return undefined;
    const later = (f, ms) => { t = setTimeout(f, ms); };
    import('./render/portrait.js').then(({ portrait }) => {
      const next = async () => {
        if (gone || !todo.length) return; const b = eng?.()?.booth, v = b?.v; if (!v || v.kind !== cfg.car || (!v.near && b.full && performance.now() - from < 6000)) { later(next, 160); return; } // the car you picked is still on its way, or stands there in its far form
        const cv = todo.shift(), k = key(cv.dataset.id), pic = document.createElement('canvas'); pic.width = W; pic.height = H; try { await portrait(b.renderer, v, paintFor({ ...cfg, wrap: cv.dataset.id }), pic); } catch { return; } if (v.near || !b.full) { shelf.set(k, pic); if (shelf.size > 60) shelf.delete(shelf.keys().next().value); } if (!gone) { put(cv, pic); later(next, 40); }
      }; later(next, 60);
    });
    return () => { gone = true; clearTimeout(t); };
  }, [cfg.car, paint]); // eslint-disable-line react-hooks/exhaustive-deps -- the rest of the settings does not change the pictures
  useEffect(() => () => { import('./render/portrait.js').then((m) => setTimeout(m.forget, 400)); }, []); // off to the race: the little studio is taken down
  const pick = (w) => { onAsk?.(); if (isShut(w, unlocks)) { setTold(w.id); return; } setTold(null); if (w.id !== now.id) onPick(w.id); };
  const key = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const id = nextWrap(now.id, d, unlocks); setTold(null); onPick(id); row.current.querySelector(`[data-w="${id}"]`)?.focus(); };
  return (
    <div className="rl-wraps">
      <div ref={row} role="radiogroup" aria-label="Livery" onKeyDown={key}>
        {ALL.map((w) => { const s = isShut(w, unlocks), on = w.id === now.id; return <button key={w.id} data-w={w.id} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} aria-label={s ? `${w.name}, locked. ${w.how}` : w.name} title={`${w.name}${s ? `. ${w.how}` : ''}${w.best ? `. Drawn for the ${CARS[w.best].name}` : ''}`} aria-disabled={s || undefined} className={`${s ? 'shut' : ''}${w.best === cfg.car ? ' best' : ''}`} style={{ '--a': paint.body, '--b': (CARS[cfg.car].paint === paintNo(cfg) && CARS[cfg.car].second) || paint.stripe }} onClick={() => pick(w)}><canvas data-id={w.id} width={W} height={H} aria-hidden="true" /></button>; })}
      </div>
      <p aria-live="polite"><b>{paintAsked ? `${paintAsked.name} PAINT` : shown.id ? shown.name : `${paint.name} PAINT`}</b> <span className={paintAsked || shut ? 'how' : ''}>{paintAsked || shut ? `${(paintAsked || shown).how} to open it.` : shown.id ? shown.note : 'No livery.'}</span>{!paintAsked && !shut && shown.best === cfg.car && <i> Drawn for this car.</i>}</p>
    </div>
  );
}
