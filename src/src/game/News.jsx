import { useEffect, useState } from 'react';
import { onNewer, refresh, takeNewer } from '../lib/chunks.js';
import { getBestBy, setBestBy } from '../lib/store.js';
import { advice, SAYS, WAY } from './card.js';

/** One small notice in either garage: a newer version of the site is out (it loads by itself when you come back to the tab, unless a song is on), or the browser draws with the small card */
export default function News({ here, card, quiet }) {
  const [newer, setNewer] = useState(false), [shut, setShut] = useState(''), [how, setHow] = useState(false);
  const now = { here, quiet }; const [live] = useState(() => ({ ...now })); Object.assign(live, now);
  useEffect(() => onNewer(async (back) => { if (back && live.here && live.quiet() && await refresh()) return; setNewer(true); }), [live]);
  const about = card && !getBestBy('rl:card') ? advice(card, navigator.userAgent) : '', kind = newer && shut !== 'newer' ? 'newer' : about && shut !== 'card' ? 'card' : '';
  if (!here || !kind) return null;
  const close = () => { if (kind === 'card') setBestBy('rl:card', 1); setShut(kind); };
  return (
    <aside className="rl-told" role="status">
      {kind === 'newer' ? <><p><b>A newer version is out.</b></p><button type="button" className="rl-told__go" onClick={takeNewer}>Load it</button></> : <>
        <p><b>{SAYS[about][0]}</b> {SAYS[about][1]}</p>
        {about === 'small' && (how ? <ol>{WAY.map((w) => <li key={w}>{w}</li>)}</ol> : <button type="button" className="rl-told__go" onClick={() => setHow(true)}>Show me how</button>)}
      </>}
      <button type="button" className="rl-x" aria-label="Close" onClick={close}>×</button>
    </aside>
  );
}
