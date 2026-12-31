// THE LAST RIDER in the garage: a tab beside the three levels. Shut it shows him as a black shape and says what opens it; open it is his race. The rules are in last.js.
import { useEffect, useRef } from 'react';
import { LAST, ROAD, createLast, isLast } from './last.js';
import { season } from './Season.jsx';
import { getBestBy, setBestBy } from '../lib/store.js';

let him = null;
export const lastRider = () => (him ||= createLast({ get: getBestBy, set: setBestBy }, season));
/** where you stand with him, in a line */
export const lastLine = () => { const { tried, beat } = lastRider().state; return beat ? `Beaten ${beat === 1 ? 'once' : beat === 2 ? 'twice' : `${beat} times`}` : tried ? `Not beaten yet. ${tried} ${tried === 1 ? 'try' : 'tries'}` : 'Not ridden yet'; };
/** after the race: null if it was somebody else's, else { won, first, said: the words over the result } */
export function lastEnd(e) {
  const r = lastRider().settle(e); if (!r) return null;
  return { ...r, said: r.won ? { title: r.first ? 'You beat him' : 'Beaten again', line: r.first ? 'Nobody else is left on these roads. His black is yours, for good.' : 'He nods, and turns round for another one.' } : e.reason === 'finish' ? { title: 'He got home first', line: 'He will be there tomorrow night as well. Try as often as you like.' } : { title: e.reason === 'wreck' ? 'Wrecked' : 'Off the road', line: 'He did not even look round. The next try costs nothing.' } };
}

/** what the tab shows in place of the roads and the shop */
export default function LastRider({ cfg, eng }) {
  const cv = useRef(null), R = lastRider(), open = R.open;
  useEffect(() => { let stop = null, gone = false; import('./render/lineup.js').then((m) => { if (!gone) stop = m.takeAll(() => eng?.()?.booth, [{ key: 'last', car: LAST.car, paint: { body: LAST.body, stripe: LAST.stripe, trim: '#08080a', flake: 0.9 } }], (_, pic) => { const c = cv.current; if (!c) return; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(pic, 0, 0); c.classList.add('on'); }); }).catch(() => {}); return () => { gone = true; stop?.(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={`rl-last ${open ? '' : 'shut'}`}><canvas ref={cv} width={264} height={156} aria-hidden="true" /><div><b>{open ? ROAD.name : 'Finish level three'}</b><p>{open ? ROAD.line : 'Somebody waits behind the fifteenth road.'}</p>{open && <em>{isLast(cfg) ? lastLine() : ''}</em>}</div></div>;
}
