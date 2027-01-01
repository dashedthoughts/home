import { useEffect, useRef, useState } from 'react';
import { line, frame } from './letters.js';
import { COLOURS, WHITE, LOOKS, RULES, places, offered } from './line.js';
import LAPS from './laps.js';

// The other world of the lobby, as it is seen and pressed: the switch in the upper right corner of both lobbies, and the column with colour, place and start. What is kept: line.js. The picture behind it: render/field/.

/** a word in the line letters: the same strokes three times, a glow, the colour and a white core. draw 0..1 = how much of each stroke is there */
export function Letters({ text, h, w, c = 'var(--sig)', core = '#f2fbff', glow = 0.5, className = '' }) {
  const { w: wide, paths } = line(text), u = h / 8, s = (w || Math.max(2, h / 10)) / u, p = 2.4 * s, all = paths.map(({ d, x }, i) => <path key={i} d={d} transform={`translate(${x} 0)`} pathLength="1" />);
  return <svg className={`rlv-ln ${className}`} role="img" aria-label={text} viewBox={`${-p} ${-p} ${wide + 2 * p} ${8 + 2 * p}`} style={{ height: h + 2 * p * u, margin: -p * u }} fill="none"><g stroke={c} strokeWidth={s * 2.4} opacity={glow} style={{ filter: `blur(${Math.min(7, Math.max(2, h / 9))}px)` }}>{all}</g><g stroke={c} strokeWidth={s}>{all}</g><g stroke={core} strokeWidth={s * 0.46}>{all}</g></svg>;
}
/** a frame with two cut corners round whatever it stands in. It follows the size of the box */
export function Frame({ on, cut = 12, weight = 2 }) {
  const box = useRef(null), [q, setQ] = useState([200, 60]); useEffect(() => { const e = box.current, f = () => setQ([e.clientWidth || 200, e.clientHeight || 60]); f(); const r = new ResizeObserver(f); r.observe(e); return () => r.disconnect(); }, []);
  const d = frame(q[0], q[1], cut, weight / 2); return <svg ref={box} className={`rlv-fr ${on ? 'on' : ''}`} aria-hidden="true" fill="none">{on && <path className="glow" d={d} pathLength="1" strokeWidth={weight * 2.2} />}<path className="edge" d={d} pathLength="1" strokeWidth={weight} />{on && <path className="core" d={d} pathLength="1" strokeWidth={weight * 0.5} />}</svg>;
}

/** the switch. A tube of light with a knob in it: orange when that world is on */
export function WorldSwitch({ on, fresh, busy, onThrow, onTouch, bare }) {
  return <button type="button" role="switch" aria-checked={on} aria-label="VEKTOR world" title="One machine, its own world. L" className={`rlv-sw ${on ? 'on' : ''} ${fresh ? 'fresh' : ''} ${bare ? 'bare' : ''}`} aria-busy={busy} onPointerDown={onTouch} onClick={onThrow}>
    <svg className="rlv-tube" viewBox="-14 -14 92 52" fill="none" aria-hidden="true"><path className="k" d="M6 1H58L63 6V18L58 23H6L1 18V6Z" strokeWidth="5" opacity=".45" style={{ filter: 'blur(4px)' }} /><path className="k" d="M6 1H58L63 6V18L58 23H6L1 18V6Z" strokeWidth="2" />{fresh && <path className="glint" d="M6 1H58L63 6V18L58 23H6L1 18V6Z" pathLength="1" strokeWidth="2.5" />}
      <g className="knob"><path className="k" d="M5 12H29" strokeWidth="18" opacity=".5" style={{ filter: 'blur(6px)' }} /><path className="k" d="M5 12H29" strokeWidth="12" /><path d="M8 12H26" stroke="#fffdf8" strokeWidth="7" /></g></svg>
    <span className="rlv-sw__txt"><Letters text="VEKTOR" h={14} w={2} c="#eaf6ff" core="#fff" glow={0.2} /><small>{busy ? 'Loading' : on ? 'World on' : 'World off'}</small></span>
  </button>;
}

/** arrow keys inside a row where one of several is chosen */
const walk = (n, i, set) => (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const to = (i + d + n) % n; set(to); e.currentTarget.querySelectorAll('[role=radio]')[to]?.focus(); };
/** a lap, small */
function Lap({ id }) { const P = LAPS[id], X = P.map((p) => p[0]), Z = P.map((p) => p[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Z), d = Math.max(...Z), m = (b - a) / 40; return <svg className="rlv-lap" viewBox={`${a - m} ${c - m} ${b - a + 2 * m} ${d - c + 2 * m}`} aria-hidden="true" fill="none">{['glow', 'edge', 'core'].map((k) => <path key={k} className={k} d={`M${P.map((p) => p.join(' ')).join('L')}Z`} vectorEffect="non-scaling-stroke" />)}</svg>; }
const NAMES = { suit: 'Suit', helmet: 'Helmet', rider: 'Rider' }, cap = (s) => s[0].toUpperCase() + s.slice(1);

/** the column. l = what is kept (line.js), stage = how much of it is there while the world comes in: 1 the name, 2 the colours, 3 the places, 4 the way in, 5 all of it, in full light. first: the first machine has come out and can be chosen. comes: it is coming out just now (useReveal.js), 0 no words, 1 its name, 2 and START */
export function WorldLobby({ l, stage, comes = -1, first, busy, all, field, onSet, onStart }) {
  const P = places(field), white = first && l.white, looks = white ? [] /* who rides it wears white */ : Object.keys(LOOKS).filter((k) => offered(k, all).length), six = first ? [...COLOURS, WHITE] : COLOURS, i7 = white ? 6 : l.colour, pick = (i) => onSet(i === 6 ? { white: true } : { white: false, colour: i }), c = comes >= 0 ? WHITE : six[i7], at = Math.max(0, P.findIndex((p) => p.id === l.place));
  return <section className={`rlv-col s${stage} ${stage < 5 ? 'part' : ''} ${comes >= 0 ? `comes c${comes}` : ''}`} style={{ '--sig': c.hex }} aria-label="VEKTOR world">
    <h1 className="rlv-name"><Letters text={white || comes >= 0 ? 'WHITE' : 'VEKTOR'} h={48} w={4} /></h1>
    <div className="rlv-sets">
      <div className="rlv-row rlv-row--colour"><p><span id="rlv-c">Colour</span><b>{c.name}</b></p>
        <div className={`rlv-six ${first ? 'seven' : ''}`} role="radiogroup" aria-labelledby="rlv-c" onKeyDown={walk(six.length, i7, pick)}>{six.map((q, i) => <button key={q.id} type="button" role="radio" aria-checked={i === i7} aria-label={q.name} tabIndex={i === i7 ? 0 : -1} style={{ '--c': q.hex }} onClick={() => pick(i)}><i /></button>)}</div>
        {looks.length > 0 && <div className="rlv-looks">{looks.map((k) => { const L = offered(k, all), i = Math.max(0, L.indexOf(l[k])); return <button key={k} type="button" aria-label={`${NAMES[k]}: ${cap(L[i])}. Press for the next one`} onClick={() => onSet({ [k]: L[(i + 1) % L.length] })}><span>{NAMES[k]}</span><b>{cap(L[i])}</b><em aria-hidden="true">{L.map((q, j) => <i key={q} className={i === j ? 'on' : ''} />)}</em></button>; })}</div>}
      </div>
      <div className="rlv-row rlv-row--place"><p><span id="rlv-p">Place</span></p>
        <div className={`rlv-places ${P.length < 2 ? 'one' : ''}`} role="radiogroup" aria-labelledby="rlv-p" onKeyDown={walk(P.length, at, (i) => onSet({ place: P[i].id }))}>{P.map((p, i) => <button key={p.id} type="button" role="radio" aria-checked={i === at} tabIndex={i === at ? 0 : -1} onClick={() => onSet({ place: p.id })}><Frame on={i === at} weight={i === at ? 2 : 1} /><Lap id={p.id} /><span><b>{p.name}</b><small>{p.about}</small></span></button>)}</div>
      </div>
      <div className="rlv-row rlv-row--light"><p><span id="rlv-l">Light</span></p>
        <div className="rlv-rules" role="radiogroup" aria-labelledby="rlv-l" onKeyDown={walk(RULES.length, Math.max(0, RULES.findIndex((r) => r.hard === l.hard)), (i) => onSet({ hard: RULES[i].hard }))}>{RULES.map((r) => { const is = r.hard === l.hard; return <button key={r.name} type="button" role="radio" aria-checked={is} tabIndex={is ? 0 : -1} onClick={() => onSet({ hard: r.hard })}><Frame on={is} weight={is ? 2 : 1} /><b>{r.name}</b><small>{r.about}</small></button>; })}</div>
      </div>
      <button type="button" className="rlv-start" aria-label={busy ? 'Loading' : 'Start'} aria-busy={busy} onClick={onStart}><Frame on weight={3} cut={14} /><Letters text="START" h={26} w={3} /></button>
    </div>
  </section>;
}

const BARS = [0.5, 0.9, 0.35, 0.7, 1, 0.45, 0.8, 0.3], ICON = { prev: 'M16 4L7 10L16 16ZM4 4V16', pause: 'M7 4V16M13 4V16', play: 'M6 4L16 10L6 16Z', next: 'M4 4L13 10L4 16ZM16 4V16', see: 'M2 4H18V16H2ZM8 7.5L12.5 10L8 12.5Z' };
/** what is playing in there. No field for a link and no other list: this world has its own songs. YouTube's player comes out with the last button, as everywhere */
export function WorldSongs({ songs, on, gone, onPlay, onPause }) {
  const [, bump] = useState(0); useEffect(() => songs?.on(() => bump((n) => n + 1)), [songs]); if (!songs) return null; const s = songs.song(), state = songs.state(), live = on && (state === 'playing' || state === 'loading'), seen = songs.seen?.() || '', many = songs.list().of > 1;
  const b = (k, label, f, more) => <button type="button" aria-label={label} title={{ prev: 'Shift N', pause: 'M', play: 'M', next: 'N' }[k]} onClick={f} {...more}><svg viewBox="0 0 20 20" aria-hidden="true"><path d={ICON[k]} /></svg></button>;
  return <section className={`rlv-slit ${on && state === 'playing' ? 'live' : ''}`} aria-label="Songs"><div className="rlv-eq" aria-hidden="true">{BARS.map((v, i) => <i key={i} style={{ '--h': v, '--d': `${-i * 0.23}s` }} />)}</div>
    <p role="status"><b>{s.name}</b><span>{gone ? 'No answer' : !on ? 'Music off' : seen === 'advert' ? 'Advert first' : s.by}</span></p>
    <div>{many && b('prev', 'Previous song', () => { onPlay(); songs.next(-1); })}{b(live ? 'pause' : 'play', live ? 'Pause the song' : 'Play the song', live ? onPause : () => { onPlay(); songs.play(); })}{many && b('next', 'Next song', () => { onPlay(); songs.next(); })}{on && b('see', seen === 'hand' ? 'Hide the YouTube player' : 'Show the YouTube player', () => songs.show(), { 'aria-pressed': !!seen, disabled: !!seen && seen !== 'hand' })}</div></section>;
}
