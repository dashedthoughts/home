import { useMemo } from 'react';
import { SONGS } from '../game/songs.js';
import { CREAM, RED, plan } from '../lib/deckart.js';

// What the deck has only where one stays (components/Deck.jsx with `stay`): the town through the night, buttons and volume, the songs in an open sleeve, the keys.
const PADS = [['filter', 'Filter'], ['stutter', 'Stutter'], ['bass', 'Bass']];
/** a press with a hand lets go of the button again: Space goes on meaning the record */
export const tap = (f) => (e) => { if (e.detail) e.currentTarget.blur(); f(); };
let turns = null; /** may a page turn a player's volume here? On an iPhone only the buttons on its side do, so there is no slider that would do nothing */
const canTurn = () => { if (turns === null) { const a = document.createElement('audio'); a.volume = 0.5; turns = a.volume === 0.5; } return turns; };
/** a town that is awake: behind some panes the light goes on, behind others it goes out, and the aerials blink. A few small squares, each with a clock of its own */
export function Night({ L }) {
  const { town, sill, edge, W, off } = useMemo(() => plan(L), [L]), cat = L.kind !== 'tall';
  const seen = ([x, y, w = 0, h = 0]) => x > W.x && x + w < W.x + W.w && y > W.y && y + h < sill && Math.hypot(x + w / 2 - L.cx, y + h - L.cy) > L.R + 6, some = (l, n) => { const q = l.filter(seen), s = Math.max(1, q.length / n); return Array.from({ length: Math.min(n, q.length) }, (_, i) => q[Math.floor(i * s)]); }, at = ([x, y, w, h], i, len) => ({ left: x, top: y, width: w, height: h, animationDuration: `${len + ((i * 7) % 11) * 4}s`, animationDelay: `${-((i * 23) % 61)}s` });
  return <div className="dk-room" aria-hidden="true">{some(town.dark, 9).map((p, i) => <i key={`a${i}`} className={`dk-pane ${i % 4 === 1 ? 'dk-pane--warm' : ''}`} style={{ ...at(p, i, 34), '--o': `${off}px` }} />)}{some(town.panes, 7).map((p, i) => <i key={`b${i}`} className="dk-pane dk-pane--out" style={{ ...at([p[0] - 1, p[1] - 1, p[2] + off + 2, p[3] + off + 2], i, 41) }} />)}{town.masts.filter(seen).slice(0, 3).map(([x, y], i) => <i key={`c${i}`} className="dk-mast" style={{ left: x - edge * 0.4, top: y - edge * 0.4, width: edge * 0.8, height: edge * 0.8, animationDelay: `${-i * 0.9}s` }} />)}{cat && <Cat x={W.x + W.w - L.R * 0.14} y={sill} u={L.R / 580} off={off} />}</div>;
}
/** somebody who lives here, from behind: she sits on the sill, watches the town, and now and then an ear or the tail has something to say */
const CAT = ['M50 42C31 46 19 76 17 102C16 116 22 121 50 121C78 121 84 116 83 102C81 76 69 46 50 42z', 'M29 32C27 20 28 9 31 2L44 14C48 12.8 52 12.8 56 14L69 2C72 9 73 20 71 32C69 46 60 55 50 55C40 55 31 46 29 32z'];
const Cat = ({ x, y, u, off }) => (
  <svg className="dk-cat" style={{ left: x - 52 * u, top: y - 121 * u }} width={120 * u} height={190 * u} viewBox="0 0 120 190">
    <g fill={RED} transform={`translate(${(off * 1.4) / u} ${off / u})`}>{CAT.map((d) => <path key={d} d={d} />)}</g>
    <path className="dk-cat__tail" fill="none" stroke="#ff9d6c" strokeWidth="11" strokeLinecap="round" d="M70 114C90 114 99 124 95 142C92 156 96 166 105 166" />
    <g fill="#ff9d6c">{CAT.map((d) => <path key={d} d={d} />)}</g>
    <path className="dk-cat__ear" fill="#ff9d6c" d="M54 15L69 2C72 9 73 20 71 33z" />
    <path fill="none" stroke="#a8504c" strokeWidth="4.6" strokeLinecap="round" d="M50 17V27M42 19.5V25M58 19.5V25M38 66Q50 72 62 66M32 81Q50 89 68 81M28 97Q50 106 72 97" />
  </svg>
);

/** the pads of our own beat, to hold down */
export const Pads = ({ k }) => <div className="dk-pads" role="group" aria-label="Hold to change the beat">{PADS.map(([id, name]) => <button key={id} type="button" {...k.pad(id)}>{name}</button>)}</div>;
const Way = ({ d }) => <svg viewBox="0 0 30 16" aria-hidden="true"><path d={d} /></svg>;
/** what the keys do: only where there are some */
export const Keys = ({ L }) => (
  <ul className="dk-keys" aria-label="Keys" style={{ left: Math.max(24, L.w * 0.022), top: L.cy - L.R * 0.845 }}><li><kbd aria-label="Left and right"><Way d="M9 2L3 8l6 6M3 8h14M21 2l6 6-6 6M27 8H13" /></kbd> 5 seconds</li><li><kbd aria-label="Up and down"><Way d="M2 8l6-6 6 6M8 2v12M16 8l6 6 6-6M22 14V2" /></kbd> track</li><li><kbd>Space</kbd> play</li><li><kbd>Esc</kbd> back</li></ul>
);
/** previous, play, next, stop and how loud */
export const Player = ({ k, on, going, volume, onVolume }) => (
  <div className="dk-play" role="group" aria-label="Player">
    <button type="button" aria-label="Previous track" onClick={tap(() => k.skip(-1))}><svg viewBox="0 0 24 24"><path d="M4 4h4v16H4zM21 4v16L9 12z" /></svg></button>
    <button type="button" className="dk-play__go" aria-label={going ? 'Pause' : 'Play'} onClick={tap(k.toggle)}><svg viewBox="0 0 24 24"><path d={going ? 'M5 4h5v16H5zM14 4h5v16h-5z' : 'M6 3v18l15-9z'} /></svg></button>
    <button type="button" aria-label="Next track" onClick={tap(() => k.skip(1))}><svg viewBox="0 0 24 24"><path d="M16 4h4v16h-4zM3 4v16l12-8z" /></svg></button>
    <button type="button" aria-label="Stop" disabled={!on} onClick={tap(k.halt)}><svg viewBox="0 0 24 24"><path d="M5 5h14v14H5z" /></svg></button>
    {canTurn() && <svg className="dk-play__loud" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3zM16 8.5a5 5 0 0 1 0 7l1.5 1.5a7 7 0 0 0 0-10z" /></svg>}
    {canTurn() && <input type="range" className="dk-vol" aria-label="Volume" min="0" max="1" step="0.02" value={volume} style={{ '--v': volume }} onChange={(e) => onVolume(+e.target.value)} onPointerUp={(e) => e.currentTarget.blur()} />}
  </div>
);
/** what stands in an open sleeve: that artist's songs, the three pads of our own beat, or the line for a link (children). now = the song that is on */
export const Songs = ({ id, name, k, now, onPick, children }) => (
  <div className={`dk-open dk-sleeve--${id}`}>
    {id === 'link' ? <>{children}<p>A video or a whole playlist. YouTube plays it.</p></> : id === 'house' ? <><Pads k={k} /><p>Hold one down while it plays.</p></> : <ol aria-label={`Songs of ${name}`}>{SONGS.filter((x) => x.a === id).map((x) => <li key={x.v}><button type="button" aria-current={now === x.v ? 'true' : undefined} onClick={tap(() => onPick(x.v))}>{x.name}</button></li>)}</ol>}
  </div>
);
