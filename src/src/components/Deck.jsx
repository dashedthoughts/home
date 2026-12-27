import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ARTISTS, SONGS } from '../game/songs.js';
import { TURN, TAU, RIM, END, REST, layout, armAngle, armAt, reachAt, partAt, grooveAt, glide, speedAt, city, dots, vinyl, mmss, createGate } from '../lib/deck.js';
import { BPM, LOOP, createDeckSound, createDJ } from '../lib/deckbeat.js';
import css from '../styles/deck.css?raw';

// The loading screen of REDLINE: a record on a deck, at night, with the city behind the window. The arm runs from the rim to the label as the loading goes on.
// The record can be turned by hand, and somebody can pick who plays; the song then goes on in the game, because it is the game's own player (game/songs.js).
// With 'stay' it is no loading screen but a place to be (#/records, and Records in the garage): the sleeves show their songs, the arm follows the song and can be put down anywhere in it.
// While nobody touches it nothing here runs on the page's own thread: the browser turns the record by itself, however busy the loading is.
const WAIT = { show: 1200 }, FADE = 320, CREAM = '#f6e3bf', RED = '#ff5238', NIGHT = '#17143a';
const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const SLEEVES = [...ARTISTS, { id: 'house', name: 'House beat' }, { id: 'link', name: 'Paste a link' }];
const PADS = [['filter', 'Filter'], ['stutter', 'Stutter'], ['bass', 'Bass']];
const notch = () => { const s = getComputedStyle(document.documentElement), n = (k) => Math.max(0, parseFloat(s.getPropertyValue(k)) || 0), p = document.createElement('i'); p.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(p); const q = getComputedStyle(p), v = { t: parseFloat(q.paddingTop) || n('--none'), r: parseFloat(q.paddingRight) || 0, b: parseFloat(q.paddingBottom) || 0, l: parseFloat(q.paddingLeft) || 0 }; p.remove(); return v; };

let turns = null; /** may a page turn a player's volume here? On an iPhone only the buttons on its side do, so there is no slider that would do nothing */
const canTurn = () => { if (turns === null) { const a = document.createElement('audio'); a.volume = 0.5; turns = a.volume === 0.5; } return turns; };

const beam = (lamp, side, w, h) => `M${lamp.x - lamp.r * 0.9} ${lamp.y + lamp.r * 0.5}L${side.x - side.w * 0.14} ${h}H${w}V${lamp.y + side.w * 0.62}L${lamp.x + lamp.r * 0.9} ${lamp.y + lamp.r * 0.5}z`;
/** a town that is awake: behind some panes the light goes on, behind others it goes out, and the aerials blink. A few small squares, each with a clock of its own */
function Night({ town, sill, edge, L, W, off }) {
  const seen = ([x, y, w = 0, h = 0]) => x > W.x && x + w < W.x + W.w && y > W.y && y + h < sill && Math.hypot(x + w / 2 - L.cx, y + h - L.cy) > L.R + 6, some = (l, n) => { const q = l.filter(seen), s = Math.max(1, q.length / n); return Array.from({ length: Math.min(n, q.length) }, (_, i) => q[Math.floor(i * s)]); }, at = ([x, y, w, h], i, len) => ({ left: x, top: y, width: w, height: h, animationDuration: `${len + ((i * 7) % 11) * 4}s`, animationDelay: `${-((i * 23) % 61)}s` });
  return <>{some(town.dark, 9).map((p, i) => <i key={`a${i}`} className={`dk-pane ${i % 4 === 1 ? 'dk-pane--warm' : ''}`} style={{ ...at(p, i, 34), '--o': `${off}px` }} />)}{some(town.panes, 7).map((p, i) => <i key={`b${i}`} className="dk-pane dk-pane--out" style={{ ...at([p[0] - 1, p[1] - 1, p[2] + off + 2, p[3] + off + 2], i, 41) }} />)}{town.masts.filter(seen).slice(0, 3).map(([x, y], i) => <i key={`c${i}`} className="dk-mast" style={{ left: x - edge * 0.4, top: y - edge * 0.4, width: edge * 0.8, height: edge * 0.8, animationDelay: `${-i * 0.9}s` }} />)}</>;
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
/** The room, drawn once for this window: wall, window, city, the box of the loudspeaker, the deck under the record */
function Room({ L, alive = false }) {
  const art = useMemo(() => {
    const { kind, w, h, R, cx, cy, px, py, side } = L, tall = kind === 'tall', low = kind === 'low', edge = Math.max(4, R * 0.017), sill = cy - R * (tall ? 0.6 : 0.845);
    const S = { x: tall ? w * 0.045 : Math.max(low ? 14 : 24, w * 0.022), w: w * (tall ? 0.25 : 0.105) }, mid = S.x + S.w / 2, seen = Math.min(sill, cy - Math.sqrt(Math.max(0, R * R - (cx - mid) ** 2))), cone = { r: S.w * 0.34, x: mid }, horn = { r: S.w * 0.13, x: mid }; // seen: where the record or the deck begins to hide the loudspeaker
    cone.y = seen - S.w * 0.5; horn.y = cone.y - S.w * 0.66; S.y = horn.y - S.w * 0.27; const one = S.y < (tall ? 0 : -9); if (one) { cone.y -= S.w * 0.16; S.y = cone.y - S.w * 0.52; } /* no room for both: the big cone alone */ S.h = sill - S.y;
    const W = { x: S.x + S.w + w * (tall ? 0.06 : 0.035), y: tall ? 0 : h * 0.075 }; W.w = (tall ? w + 20 : side.x - w * 0.045) - W.x; W.h = sill - W.y;
    const bars = [[W.x + W.w * (tall ? 0.42 : 0.36), W.y, edge, W.h], ...(tall ? [] : [[W.x + W.w * 0.36, W.y + W.h * 0.3, W.w * 0.64, edge]])], u = Math.max(5, Math.min(15, W.w / 58)), board = tall ? { x: px - R * 0.19, y: py - R * 0.19 } : null; // board: upright, the corner of the deck the arm stands on
    // the two lights of the room, in print dots: the town's own glow over the roofs, and the lamp
    const lamp = tall ? null : { x: side.x + side.w * 0.5, y: low ? -side.w * 0.3 : h * 0.085, r: side.w * 0.2 }, s = Math.max(6, Math.min(16, w / 122)), top = lamp ? lamp.y + lamp.r * 0.57 : 0, far = h * (low ? 0.6 : 0.33); /* gone where the words begin */
    const glow = dots(W.x, W.y, W.w, W.h * 0.66, s, (X, Y) => ((Y - W.y) / W.h - 0.1) * 1.5), shine = lamp ? dots(side.x - side.w * 0.2, Math.max(0, top), w - side.x + side.w * 0.2, far, s, (X, Y) => 0.95 * (1 - (Y - top) / far) ** 1.5) : '';
    return { lamp, shine, glow, S, W, bars, sill, edge, board, street: tall ? W.y + W.h * 0.62 : 0, town: city(W.x, W.y, W.w, W.h * (tall ? 0.62 : 1), u, board ? [...bars, [board.x, board.y, w, h]] : bars), cone, horn: one ? null : horn };
  }, [L]);
  const { w, h, kind, side, R } = L, { S, W, bars, sill, edge, board, street, town, cone, horn, lamp, shine, glow } = art, view = { width: w, height: h, viewBox: `0 0 ${w} ${h}` }, off = Math.max(1.4, R * 0.0045);
  return (
    <div className="dk-room" aria-hidden="true">
      <svg {...view}>
        <path fill="#231f52" d={`M0 0h${w}v${h}h${-w}z`} />
        {lamp && <><clipPath id="dk-cone"><path d={beam(lamp, side, w, h)} /></clipPath><path fill="#4a2a52" d={beam(lamp, side, w, h)} /><path clipPath="url(#dk-cone)" fill="#a8504c" d={shine} />
          <path fill={NIGHT} d={`M${lamp.x - 1} 0h2v${lamp.y}h-2z`} /><path fill={RED} transform={`translate(${off} ${off})`} d={`M${lamp.x - lamp.r} ${lamp.y + lamp.r * 0.5}a${lamp.r} ${lamp.r * 0.62} 0 0 1 ${lamp.r * 2} 0z`} /><path fill={CREAM} d={`M${lamp.x - lamp.r} ${lamp.y + lamp.r * 0.5}h${lamp.r * 2}v${lamp.r * 0.07}h${-lamp.r * 2}z`} /></>}
        <path fill="#363a9c" d={`M${W.x} ${W.y}h${W.w}v${W.h}h${-W.w}z`} />
        <svg x={W.x} y={W.y} width={W.w} height={W.h} viewBox={`${W.x} ${W.y} ${W.w} ${W.h}`}><path fill="#7c4590" d={glow} /><path fill="#2a2a78" d={town.far} /><path fill={NIGHT} d={town.near + (street ? `M${W.x} ${street - 1}h${W.w}v${h}h${-W.w}z` : '')} /></svg>
        {bars.map((b, i) => <path key={i} fill="#231f52" d={`M${b[0]} ${b[1]}h${b[2]}v${b[3]}h${-b[2]}z`} />)}
        <path fill="#110e2b" d={`M0 ${sill}H${kind === 'tall' ? w : side.x - side.w * 0.14}V${h}H0z`} /><path fill="#5a3560" d={`M0 ${sill}H${kind === 'tall' ? w : side.x - side.w * 0.14}v${Math.max(1.5, edge * 0.4)}H0z`} />
        <path fill={NIGHT} d={`M${S.x} ${S.y}h${S.w}v${S.h}h${-S.w}z`} /><path fill="#5a3560" d={`M${S.x + S.w - edge * 0.7} ${S.y}h${edge * 0.7}v${S.h}h${-edge * 0.7}z`} />
        <circle cx={cone.x} cy={cone.y} r={cone.r * 1.16} fill="#0c0a20" />{horn && <circle cx={horn.x} cy={horn.y} r={horn.r * 1.25} fill="#0c0a20" />}
        {board && <><path fill="#110e2b" d={`M${board.x} ${board.y}H${w}V${h}H${board.x}z`} /><path fill="#5a3560" d={`M${board.x} ${board.y}H${w}v2H${board.x}z`} /></>}
      </svg>
      {[0, 1].map((k) => <svg key={k} className={`dk-lit dk-lit--${k}`} style={{ left: W.x, top: W.y }} width={W.w} height={W.h} viewBox={`${W.x} ${W.y} ${W.w} ${W.h}`}><g transform={`translate(${off} ${off * 0.8})`} fill={RED}><path d={town.lit[k]} /></g><path fill={CREAM} d={town.lit[k]} /><path fill={RED} d={town.warm[k]} /></svg>)}
      {alive && <Night town={town} sill={sill} edge={edge} L={L} W={W} off={off} />}
      {alive && kind !== 'tall' && <Cat x={W.x + W.w - R * 0.14} y={sill} u={R / 580} off={off} />}
      {[cone, horn].map((c, i) => c && <svg key={i} className="dk-cone" style={{ left: c.x - c.r * 1.1, top: c.y - c.r * 1.1 }} width={c.r * 2.2} height={c.r * 2.2} viewBox="-110 -110 220 220"><circle r="100" fill={i ? CREAM : RED} /><circle r="86" fill="#1b1744" />{!i && <circle r="58" fill="#231f52" />}<circle r="34" fill={i ? RED : CREAM} /></svg>)}
    </div>
  );
}

const Way = ({ d }) => <svg viewBox="0 0 30 16" aria-hidden="true"><path d={d} /></svg>;
/** the label: a rev counter, with the needle's last stretch in full ink */
const Label = () => (
  <svg viewBox="-105 -105 210 210"><circle r="100" fill={CREAM} /><circle r="97.4" fill={RED} cx=".9" cy=".7" />
    <g stroke={NIGHT} fill="none">{Array.from({ length: 41 }, (_, i) => { const a = (-210 + i * 6) / 57.29578, big = i % 5 === 0, r = big ? 76 : 83, k = i > 32; return <path key={i} strokeWidth={big ? 3.4 : k ? 2.6 : 1.3} stroke={k ? CREAM : NIGHT} d={`M${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}L${(89 * Math.cos(a)).toFixed(2)} ${(89 * Math.sin(a)).toFixed(2)}`} />; })}</g>
    <text className="dk-name" y="-26" textAnchor="middle" textLength="112" lengthAdjust="spacingAndGlyphs" fill={CREAM}>REDLINE</text>
    <g className="dk-small" fill={NIGHT}><text x="-46" y="5" textAnchor="middle">SIDE A</text><text x="46" y="5" textAnchor="middle">33 RPM</text><text y="40" textAnchor="middle">Night pressing</text></g>
    <circle r="7" fill="#0a0913" /></svg>
);

/** step 0..1 (or ref.step(v), which draws nothing anew), ready, onDone() when the garage may be seen (with stay: what was playing, 'song', 'beat' or nothing), phone = fingers, not a mouse.
    stay = what the way out says, if this is a place to be and not a loading screen; modal = it lies over something else. onVolume(v), onMusic(on) go to the settings.
    songs = the game's player; choice, link, music, sound, volume = what its settings say; onPick(id, link, v) starts it there (v = one song of that artist) and answers false if that is no link */
const Deck = forwardRef(function Deck({ step = 0, ready = false, onDone = () => {}, phone = false, songs = null, choice = 'metro', link = '', music = true, sound: effects = true, volume = 0.7, onPick = () => true, stay = '', modal = true, onVolume = () => {}, onMusic = () => {} }, ref) {
  const [shown, setShown] = useState(!!stay), [up, setUp] = useState(false), [bye, setBye] = useState(false), [held, setHeld] = useState(false), [on, setOn] = useState(false), [who, setWho] = useState('none'), [ask, setAsk] = useState(false), [bad, setBad] = useState(false), [, bump] = useState(0), [L, setL] = useState(null);
  const root = useRef(null), disc = useRef(null), turn = useRef(null), arm = useRef(null), time = useRef(null), flag = useRef(null), needle = useRef(null), live = useRef({}), K = useRef(null);
  live.current = { ready, onDone, songs, choice, link, music, effects, volume, onPick, phone, L, on, ask, shown, stay: !!stay, modal, onVolume, onMusic };

  if (!K.current) K.current = desk(live, { root, turn, arm, time, flag, needle }, { setShown, setHeld, setBye, setOn, setWho, setUp });
  const k = K.current;
  useEffect(() => { k.open(); return () => k.close(); }, [k]);
  useEffect(() => { k.step(step); }, [k, step]); useImperativeHandle(ref, () => ({ step: k.step }), [k]);
  useEffect(() => { if (ready) k.gate.ready(); }, [k, ready]);
  useEffect(() => { k.settings(); }, [k, music, effects, volume]);
  useEffect(() => songs?.on(() => bump((n) => n + 1)), [songs]);

  useLayoutEffect(() => { if (!shown) return undefined; const fit = () => setL(layout(window.innerWidth, window.innerHeight, notch(), !!stay)); fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps -- a deck does not change what it is for
  useLayoutEffect(() => { if (!L) return; vinyl(disc.current, L.R, Math.min(window.devicePixelRatio || 1, 2.5)); k.place(); }, [L, k]);
  if (!shown || !L) return null;

  const { R, cx, cy, side, kind } = L, at = (r) => ({ left: cx - r, top: cy - r, width: 2 * r, height: 2 * r }), s = songs?.song(), note = songs?.note(), ours = who === 'beat' || who === 'fill', going = on && who !== 'hush' && who !== 'none', open = ask || !s ? 'link' : /house|link/.test(choice) ? choice : s.a;
  const [big, small] = stay ? (!on ? ['Pick a record', 'Or lay the arm on this one'] : who === 'song' ? [s.name, note || s.by] : who === 'wait' ? [s.name, note || 'The song is on its way'] : who === 'hush' ? [k.last() === 'beat' ? 'House beat' : s?.name, 'Paused'] : ['House beat', choice === 'house' ? `${BPM} beats a minute` : who === 'fill' ? 'Until the song comes' : 'YouTube does not answer, so this is our own']) : !on ? [phone ? 'Tap to drop the needle' : 'Click to drop the needle', 'The city is still loading'] : who === 'song' ? [s.name, note || s.by] : who === 'wait' ? [s.name, note || 'The song is on its way'] : ours ? ['House beat', !effects ? 'Sound is off in the settings' : note || (choice === 'house' ? `${BPM} beats a minute` : who === 'fill' ? 'Until the song comes' : 'YouTube does not answer')] : !music ? ['Music is off', 'Pick a sleeve to turn it on'] : [s?.name || 'The needle is down', note || 'Paused'];
  const send = (e) => { e.preventDefault(); const v = new FormData(e.currentTarget).get('link').trim(); if (k.pick('link', v)) { setAsk(false); document.activeElement?.blur?.(); } else setBad(true); };
  const press = (id) => (e) => { if (e.detail) e.currentTarget.blur(); /* picked with a hand: Space and Enter go on meaning the record */ if (id === 'link') { setAsk(true); setBad(false); return; } setAsk(false); k.pick(id); };
  const link_ = <form key="link" className="dk-link" onSubmit={send}><input name="link" type="text" inputMode="url" defaultValue={link} placeholder={stay ? 'YouTube song or playlist' : 'YouTube link'} aria-label="YouTube link" aria-invalid={bad} autoFocus={ask} onInput={() => { k.gate.touch(); setBad(false); }} /><button type="submit">{bad ? 'Not a link' : 'Play'}</button></form>;
  const pads = <div className="dk-pads" role="group" aria-label="Hold to change the beat">{PADS.map(([id, name]) => <button key={id} type="button" {...k.pad(id)}>{name}</button>)}</div>;
  const tap = (f) => (e) => { if (e.detail) e.currentTarget.blur(); f(); }, sill = cy - R * 0.845;
  return (
    <section ref={root} className={`dk dk--${kind} ${on ? 'dk--on' : ''} ${ours && effects ? 'dk--beat' : who === 'song' ? 'dk--calm' : ''} ${ask && !stay ? 'dk--ask' : ''} ${bye ? 'dk--bye' : ''} ${stay ? `dk--stay ${going && !up ? 'dk--down' : ''}` : ''}`} role={modal ? 'dialog' : 'region'} aria-modal={modal || undefined} aria-label={stay ? 'Record player' : 'A record to play with while REDLINE loads'} onPointerDown={(e) => { e.stopPropagation(); k.gate.down(); }} onPointerUp={() => k.gate.up()} onPointerCancel={() => k.gate.up()} onClick={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()}>
      <style>{css}</style>
      <p className="sr-only" role="status">{stay ? (going ? `Playing ${big}` : big) : ready ? 'Ready' : 'Loading'}</p>
      <Room L={L} alive={!!stay} />
      <canvas ref={disc} className="dk-disc" style={at(R)} aria-hidden="true" />
      <i className="dk-ring" style={at(R)} aria-hidden="true" />
      <div ref={turn} className="dk-turn" style={at(R * 0.6)} aria-hidden="true"><i /><div><Label /></div></div>
      <div className="dk-grab" style={at(R)} role="button" tabIndex={0} aria-label={stay ? 'The record. Turn it with your hand' : on ? 'The record. Left and right arrows turn it, Space stops it' : 'Drop the needle'} {...k.hand} />
      <div className="dk-arm dk-arm--shade" style={{ left: L.px, top: L.py }} aria-hidden="true"><div><Arm L={L} shade /></div></div>
      <div className="dk-arm" ref={arm} style={{ left: L.px, top: L.py }} aria-hidden={stay ? undefined : 'true'}><div><Arm L={L} />{stay && <div ref={needle} className="dk-needle" style={{ left: L.len * 0.5, width: L.len * 0.6, height: Math.max(60, R * 0.17), top: -Math.max(30, R * 0.085) }} role="slider" tabIndex={0} aria-label="The needle: where in the song" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} aria-valuetext="At the beginning" {...k.arm} />}</div></div>
      {stay && <output ref={flag} className="dk-flag" hidden aria-hidden="true" />}
      {stay && !phone && kind === 'wide' && <ul className="dk-keys" aria-label="Keys" style={{ left: Math.max(24, L.w * 0.022), top: sill }}><li><kbd aria-label="Left and right"><Way d="M9 2L3 8l6 6M3 8h14M21 2l6 6-6 6M27 8H13" /></kbd> 5 seconds</li><li><kbd aria-label="Up and down"><Way d="M2 8l6-6 6 6M8 2v12M16 8l6 6 6-6M22 14V2" /></kbd> track</li><li><kbd>Space</kbd> play</li><li><kbd>Esc</kbd> back</li></ul>}
      <div className="dk-side" style={{ left: side.x, top: side.y, width: side.w, height: side.h }}>
        <div className="dk-say">
          {stay ? <p><b>{big}</b><span><em>{small}</em><time ref={time} /></span></p> : held ? <button type="button" className="dk-go" onClick={() => k.gate.press()}>Ready. To the garage</button> : <p><b>{big}</b><span>{small}</span></p>}
          {!stay && !held && ours && effects && pads}
        </div>
        {stay && <div className="dk-play" role="group" aria-label="Player">
          <button type="button" aria-label="Previous track" onClick={tap(() => k.skip(-1))}><svg viewBox="0 0 24 24"><path d="M4 4h4v16H4zM21 4v16L9 12z" /></svg></button>
          <button type="button" className="dk-play__go" aria-label={going ? 'Pause' : 'Play'} onClick={tap(k.toggle)}><svg viewBox="0 0 24 24"><path d={going ? 'M5 4h5v16H5zM14 4h5v16h-5z' : 'M6 3v18l15-9z'} /></svg></button>
          <button type="button" aria-label="Next track" onClick={tap(() => k.skip(1))}><svg viewBox="0 0 24 24"><path d="M16 4h4v16h-4zM3 4v16l12-8z" /></svg></button>
          <button type="button" aria-label="Stop" disabled={!on} onClick={tap(k.halt)}><svg viewBox="0 0 24 24"><path d="M5 5h14v14H5z" /></svg></button>
          {canTurn() && <svg className="dk-play__loud" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3zM16 8.5a5 5 0 0 1 0 7l1.5 1.5a7 7 0 0 0 0-10z" /></svg>}
          {canTurn() && <input type="range" className="dk-vol" aria-label="Volume" min="0" max="1" step="0.02" value={volume} style={{ '--v': volume }} onChange={(e) => onVolume(+e.target.value)} onPointerUp={(e) => e.currentTarget.blur()} />}
        </div>}
        <div className="dk-crate" role="group" aria-label="Who plays">
          {stay ? SLEEVES.flatMap((q) => [<button key={q.id} type="button" className={`dk-sleeve dk-sleeve--${q.id}`} aria-pressed={open === q.id} onClick={press(q.id)}>{q.name}</button>, open === q.id && <div key={`${q.id}-in`} className={`dk-open dk-sleeve--${q.id}`}>
            {q.id === 'link' ? <>{link_}<p>A video or a whole playlist. YouTube plays it.</p></> : q.id === 'house' ? <>{pads}<p>Hold one down while it plays.</p></> : <ol aria-label={`Songs of ${q.name}`}>{SONGS.filter((x) => x.a === q.id).map((x) => <li key={x.v}><button type="button" aria-current={on && !ours && s.v === x.v ? 'true' : undefined} onClick={tap(() => { setAsk(false); k.pick(q.id, undefined, x.v); })}>{x.name}</button></li>)}</ol>}
          </div>]) : SLEEVES.map((q) => q.id === 'link' && ask ? link_ : <button key={q.id} type="button" className={`dk-sleeve dk-sleeve--${q.id}`} aria-pressed={choice === q.id} onClick={press(q.id)}>{q.name}</button>)}
        </div>
      </div>
      {!held && <button type="button" className="dk-skip" onClick={() => k.gate.skip()}>{stay || 'To the garage'}</button>}
    </section>
  );
});
export default Deck;

/** the arm, lying along the line from its post to the needle: pipe, head and weight */
function Arm({ L, shade = false }) {
  const l = L.len, u = L.R / 100, c = (a, b) => (shade ? '#05040d' : a || b), D = `M0 0C${l * 0.3} ${-5 * u} ${l * 0.62} ${-5 * u} ${l * 0.86} ${-1.2 * u}`;
  return (
    <svg style={{ left: -26 * u, top: -20 * u }} width={l + 34 * u} height={40 * u} viewBox={`${-26 * u} ${-20 * u} ${l + 34 * u} ${40 * u}`}>
      {!shade && <><circle r={11.5 * u} fill="#231f52" /><circle r={8.4 * u} fill={NIGHT} /></>}
      <path d={`M${-22 * u} ${-4.6 * u}h${13 * u}v${9.2 * u}h${-13 * u}z`} fill={c(RED)} /><path d={`M${-9 * u} ${-1.4 * u}h${9 * u}v${2.8 * u}h${-9 * u}z`} fill={c(CREAM)} />
      <path d={D} fill="none" stroke={c(CREAM)} strokeWidth={2.5 * u} strokeLinecap="round" />{!shade && <path d={D} fill="none" stroke="#b98f7c" strokeWidth={0.7 * u} transform={`translate(0 ${0.85 * u})`} />}
      <circle r={4.6 * u} fill={c(CREAM)} />{!shade && <circle r={1.8 * u} fill={RED} />}
      <g transform={`translate(${l} 0) rotate(9)`}><path d={`M${-17 * u} ${-3.6 * u}h${13 * u}l${4.8 * u} ${2 * u}v${4.4 * u}l${-4.8 * u} ${1.4 * u}h${-13 * u}z`} fill={c(CREAM)} />{!shade && <><path d={`M${-13 * u} ${-3.6 * u}h${3.2 * u}v${7.8 * u}h${-3.2 * u}z`} fill={RED} /><path d={`M${-1.1 * u} ${-1 * u}h${1.9 * u}v${2.6 * u}h${-1.9 * u}z`} fill={RED} /></>}</g>
    </svg>
  );
}

/** everything about the deck that is not drawing: the hand, the keys, the sound, and the door to the garage. One for the life of the component */
export function desk(live, el, tell) {
  const still = calm(), timers = new Set(), after = (ms, f) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); return () => { clearTimeout(t); timers.delete(t); }; };
  const sound = createDeckSound(), rec = { a: 0, v: live.current.stay ? 0 : 1, to: live.current.stay ? 0 : 1, t: 0, mode: 'free' }; let dj = null, raf = 0, runs = [], was = { a: 0, t: 0 }, speed = 0, grab = null, lean = 0, brake = false, stop = null, keys = 0, open = false;
  const clock = () => performance.now(), P = () => live.current, perSec = 360 / (TURN / 1000);
  const angle = (t = clock()) => (rec.mode === 'free' && !still ? rec.a + perSec * glide(0, rec.v, (t - rec.t) / 1000, rec.to) : rec.a);
  const paint = () => { if (el.turn.current) el.turn.current.style.transform = `rotate(${rec.a.toFixed(2)}deg)`; };
  const quiet = () => { for (const r of runs) r.cancel(); runs = []; };
  /** the record goes back to its own speed, or, on a deck that is off, to none. Two runs handed to the browser at once, so it needs nobody after this */
  const free = (v = 1) => {
    const to = turning() ? 1 : 0; quiet(); rec.mode = 'free'; rec.v = v; rec.to = to; rec.t = clock(); const n = el.turn.current; paint(); if (!n || still || !n.animate) return;
    const D = v === to ? 0 : TAU * 5.5, rot = (s) => `rotate(${(rec.a + perSec * glide(0, v, s, to)).toFixed(2)}deg)`, end = rec.a + perSec * glide(0, v, D, to);
    if (D) runs.push(n.animate(Array.from({ length: 29 }, (_, i) => ({ transform: rot((D * i) / 28) })), { duration: D * 1000 })); if (!to) { n.style.transform = rot(D); return; } runs.push(n.animate([{ transform: `rotate(${end}deg)` }, { transform: `rotate(${end + 360}deg)` }], { duration: TURN, delay: D * 1000, iterations: Infinity }));
  };
  const hold = () => { rec.a = angle(); rec.mode = 'hand'; quiet(); paint(); was = { a: rec.a, t: clock() }; };
  // the lights and the cone run by the browser too; on our own beat they are put where the beat is, and under a hand they go with it
  const pulses = () => el.root.current?.getAnimations?.({ subtree: true }).filter((q) => /^dk-(beat|kick)/.test(q.animationName || '')) || [];
  let settle = 0, lights = []; const follow = () => { if (!sound.playing()) return; const at = sound.pos() * 1000; for (const q of lights) q.currentTime = at; };
  const inTime = () => { if (!sound.playing()) return; const at = sound.pos() * 1000; for (const q of pulses()) { q.currentTime = at; q.play(); } };

  const frame = () => {
    raf = 0; const t = clock(), dt = Math.max(1, t - was.t) / 1000;
    if (rec.mode === 'hand') {
      if (!grab) { const to = brake ? 0 : lean * 2.6; speed += (to - speed) * Math.min(1, dt * (brake ? 11 : 16)); rec.a += speed * perSec * dt; } else { const v = (rec.a - was.a) / perSec / dt; speed += (v - speed) * Math.min(1, dt * 34); }
      was = { a: rec.a, t }; paint(); if (needleDown()) sound.hand(Math.abs(speed) < 0.015 ? 0 : Math.max(-7, Math.min(7, speed))); follow(); raf = requestAnimationFrame(frame);
    } else if (t < settle) { follow(); raf = requestAnimationFrame(frame); } else inTime();
  };
  const run = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const take = () => { hold(); speed = grab ? 0 : 1; dj?.duck(true); lights = pulses(); if (sound.playing()) for (const q of lights) q.pause(); run(); };
  const let_ = () => { const v = Math.max(-7, Math.min(7, speed)); rec.a = angle(); free(v); if (needleDown()) sound.free(v); settle = clock() + TAU * 4000; stop?.(); stop = after(260, () => dj?.duck(false)); run(); };

  // ---- the needle
  const music = (id, link) => { const c = P(); return dj.play(id, link, id ? true : c.music); };
  const begin = (id, link) => { // straight from a tap or a key, or the browser keeps it silent
    const c = P(), first = !c.on; const said = id ? music(id, link) : c.music ? music(c.choice, c.link) : dj.play('', '', false); if (said === false) return false;
    if (first) { sound.knock(); tell.setOn(true); } return true;
  };
  const gate = createGate({ after, now: clock, wait: WAIT.show, tell: (w) => {
    if (w === 'show') tell.setShown(true); else if (w === 'hold') tell.setHeld(true); else { const c = P(), seen = c.shown, on = down && who !== 'hush' ? last : ''; open = false; dj?.leave(); if (!seen) { shut(); c.onDone(); return; } tell.setBye(true); after(FADE, () => { shut(); if (el.root.current?.contains(document.activeElement)) document.activeElement.blur(); P().onDone(on); }); }
  } });

  // ---- a deck to stay at: play, pause, stop, the songs, and the arm that goes with them
  let who = 'none', last = '', down = false, lifted = null, pend = null, at = 0, rut = 0.3, T = { t: 0, d: 0 }, off = null, sought = 0; // down: the needle is on the record. at: where in the song (0 to 1) the arm was sent. pend: where to begin, once the song is there. rut: our beat has no end, so the needle stays in one groove
  const stays = () => !!P().stay, turning = () => !stays() || /wait|fill|song|beat/.test(who), needleDown = () => !stays() || (turning() && !lifted);
  const heard = (s) => {
    who = s; if (/song|beat|fill/.test(s)) last = s === 'song' ? 'song' : 'beat'; tell.setWho(s); if (s === 'beat' || s === 'fill') after(120, inTime); if (!stays()) return;
    if (rec.mode === 'free' && rec.to !== +turning()) { const v = speedAt(rec.v, (clock() - rec.t) / 1000, rec.to); rec.a = angle(); free(Math.abs(v - rec.to) < 0.01 ? rec.to : v); }
    if (s === 'wait') send(pend ?? 0, 700); else if (last === 'beat' && s !== 'none') send(rut, 700); if (last === 'beat' || s === 'none') write(0, 0);
  };
  /** the arm to r, in so many ms: the browser moves it */
  const sway = (r, ms, ease = 'cubic-bezier(.3,.1,.3,1)') => { const { L } = P(), n = el.root.current; if (!L || !n) return; const set = (k, v) => n.style.setProperty(k, v); set('--arm-t', `${ms}ms`); set('--arm-e', ease); set('--arm', `${armAt(L, r).toFixed(3)}deg`); set('--ring', Math.min(RIM, r).toFixed(4)); };
  const send = (p, ms, ease) => { at = p; if (!lifted) sway(grooveAt(p), ms, ease); };
  const write = (t, d) => { const n = el.needle?.current; if (el.time?.current) el.time.current.textContent = d ? `${mmss(t)} / ${mmss(d)}` : ''; if (n) { n.setAttribute('aria-valuenow', d ? Math.round((t / d) * 100) : 0); n.setAttribute('aria-valuetext', d ? `${mmss(t)} of ${mmss(d)}` : 'At the beginning'); } };
  /** the player says how far it is, once a second: from there the arm glides to where it will be a second later */
  const report = (t, d, s) => {
    T = { t, d }; if (last !== 'song' || who === 'none' || who === 'wait') return; write(t, d);
    if (pend !== null && d && s === 'playing') { const p = pend; pend = null; P().songs.seek(p * d); return; }
    if (!d) send(pend ?? 0, 600); else if (s === 'playing' && Math.abs(t / d - at) * d < 3) send(Math.min(1, (t + 1) / d), 1000, 'linear'); else send(t / d, 500);
  };
  /** put a record on: from a sleeve, a song of it, or the needle put down at p */
  const start = (id, link, v, p = null) => {
    const c = P(); pend = p; if (dj.play(id || c.choice, id ? link : c.link, true, v) === false) { pend = null; return false; }
    if (!down) { sound.knock(); down = true; tell.setOn(true); } return true;
  };
  const toggle = () => { if (!down) start(); else if (who !== 'hush') { dj.pause(); P().onMusic(false); } else if (dj.resume()) P().onMusic(true); else start(); };
  const halt = () => { if (!down) return; dj.stop(); pend = null; down = false; tell.setOn(false); P().onMusic(false); sway(REST, 800); };
  const skip = (d) => { if (!down || last === 'beat') { if (P().choice !== 'house' || !down) start(); return; } if (d < 0 && T.t > 4) { P().songs.seek(0); return; } if (who === 'hush') P().onMusic(true); P().songs.next(d); };
  const jump = (s) => { if (!down) return; if (last === 'beat') { sound.seek(sound.pos() + s); inTime(); } else if (T.d) P().songs.seek(T.t + s); };
  // the arm in somebody's hand. It turns about its post, so only the angle counts; beside the record it is put away
  const flag = (e) => { const n = el.flag?.current, { L } = P(); if (!n) return; n.hidden = !lifted?.far; if (n.hidden) return; const a = armAt(L, lifted.r) / 57.29578, p = partAt(lifted.r); n.textContent = lifted.r > 1 ? 'Off' : last === 'song' && T.d && down ? mmss(p * T.d) : 'Here'; n.style.left = `${Math.max(56, Math.min(L.w - 56, L.px + L.len * Math.cos(a)))}px`; n.style.top = `${Math.max(66, L.py + L.len * Math.sin(a) - (e.pointerType === 'mouse' ? 34 : 62))}px`; };
  const bend = (e) => Math.atan2(e.clientY - P().L.py, e.clientX - P().L.px) * 57.29578;
  const letDown = () => { lifted = null; tell.setUp(false); if (el.flag?.current) el.flag.current.hidden = true; dj?.duck(false); sound.lift(false); };
  const arm = {
    onPointerDown: (e) => { if (lifted || e.button > 0) return; e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); const { L } = P(), r = down ? grooveAt(at) : REST; lifted = { id: e.pointerId, by: armAt(L, r) - bend(e), r, x: e.clientX, y: e.clientY, far: false }; sound.unlock(); tell.setUp(true); dj.duck(true, 0); sound.lift(true); },
    onPointerMove: (e) => { if (!lifted || e.pointerId !== lifted.id) return; if (Math.hypot(e.clientX - lifted.x, e.clientY - lifted.y) > 5) lifted.far = true; if (!lifted.far) return; lifted.r = Math.max(END, Math.min(REST, reachAt(P().L, bend(e) + lifted.by))); sway(lifted.r, 0); flag(e); },
    onPointerUp: (e) => { if (!lifted || e.pointerId !== lifted.id) return; const { r, far } = lifted, p = partAt(r); letDown(); if (!far) toggle(); else if (r > 1) { if (down) halt(); else sway(REST, 400); } else put(p); },
    onPointerCancel: () => { if (!lifted) return; letDown(); if (down) send(at, 400); else sway(REST, 400); },
  };
  /** the needle comes down at p */
  const put = (p) => {
    if (!down) { rut = p; start(undefined, undefined, undefined, p); send(p, 200); return; } send(p, 200);
    if (last === 'beat' && who !== 'wait') { rut = p; if (who === 'hush') toggle(); sound.seek(p * LOOP); inTime(); return; } if (!T.d) { pend = p; return; } P().songs.seek(p * T.d); if (who === 'hush') toggle();
  };

  const step = (v) => { const p = gate.step(+v || 0); place(p); return p; };
  const place = (p = gate.get()) => { if (stays()) { if (down) send(at, 0); else sway(REST, 0); return; } const { L } = P(), r = el.root.current; if (!L || !r) return; r.style.setProperty('--arm', `${armAngle(L, p).toFixed(3)}deg`); r.style.setProperty('--ring', grooveAt(p).toFixed(4)); };

  // ---- the hand
  let eye = null; const look = (e) => { const q = e.currentTarget.getBoundingClientRect(); eye = { x: q.left + q.width / 2, y: q.top + q.height / 2, r: q.width / 2 }; }, far = (e) => Math.hypot(e.clientX - eye.x, e.clientY - eye.y) / eye.r, angleOf = (e) => Math.atan2(e.clientY - eye.y, e.clientX - eye.x) * 57.29578;
  const hand = {
    onPointerDown: (e) => { if (grab || e.button > 0) return; look(e); if (far(e) > 1) return; e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); grab = { id: e.pointerId, a: angleOf(e) }; if (!P().on && e.pointerType === 'mouse') { if (stays()) { start(); grab.new = true; } else begin(); } else sound.unlock(); grab.a0 = rec.a; grab.t = clock(); take(); },
    onPointerMove: (e) => { if (!grab || e.pointerId !== grab.id) return; if (far(e) < 0.06) return; const a = angleOf(e); let d = a - grab.a; d -= Math.round(d / 360) * 360; grab.a = a; rec.a += d; },
    onPointerUp: (e) => { if (!grab || e.pointerId !== grab.id) return; const mine = !P().on && !grab.new, tapped = clock() - grab.t < 350 && Math.abs(rec.a - grab.a0) < 4; grab = null; if (mine) { if (stays()) start(); else begin(); } /* a finger counts as a press only when it is lifted */ else sound.unlock(); if (stays() && tapped && who === 'hush') toggle(); let_(); },
    onPointerCancel: () => { if (!grab) return; grab = null; let_(); },
  };
  const pad = (id) => { const off = (e) => { e.currentTarget.classList.remove('on'); sound.pad(id, false); if (e.type === 'pointerup') e.currentTarget.blur(); }, down = (e) => { e.currentTarget.classList.add('on'); sound.pad(id, true); }; return { onPointerDown: (e) => { e.currentTarget.setPointerCapture?.(e.pointerId); down(e); }, onPointerUp: off, onPointerCancel: off, onKeyDown: (e) => { if (!e.repeat && /Enter|Space/.test(e.code)) down(e); }, onKeyUp: off, onBlur: off }; };

  // ---- the keys. The game listens on the window too, and Enter there means Drive: while the deck stands nothing gets past it
  const own = (e) => el.root.current?.contains(e.target) && /^(BUTTON|INPUT)$/.test(e.target.tagName);
  const key = (e) => {
    if (!open || !P().shown || e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return; const r = el.root.current; if (!r) return;
    if (e.code === 'Tab') { if (!P().modal) return; e.stopImmediatePropagation(); const list = [...r.querySelectorAll('button, input, [tabindex]')], i = list.indexOf(document.activeElement); e.preventDefault(); list[(i + (e.shiftKey ? (i < 0 ? 0 : -1) : 1) + list.length) % list.length]?.focus(); return; }
    if (e.target?.tagName === 'INPUT' && e.target.type !== 'range' && r.contains(e.target)) { gate.touch(); if (e.code === 'Escape') { e.target.blur(); } if (e.code === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); e.target.form.requestSubmit(); } else e.stopImmediatePropagation(); return; }
    if (stays() && e.target?.type === 'range' && /^(Arrow|Home|End|Page)/.test(e.code)) { e.stopImmediatePropagation(); return; }
    const press = e.code === 'Enter' || e.code === 'Space'; if (press && own(e)) { if (e.target.closest('.dk-pads')) { gate.touch(); return; } e.stopImmediatePropagation(); e.preventDefault(); gate.touch(); if (!e.repeat) e.target.click(); return; }
    e.stopImmediatePropagation(); if (/^(Space|Arrow|Enter)/.test(e.code)) e.preventDefault(); if (e.repeat && !(stays() && /^Arrow(Left|Right)$/.test(e.code) && clock() - sought > 220)) return; sought = clock();
    if (stays()) { stayKey(e); return; }
    if (e.code === 'Enter' && gate.press()) return; if (e.code === 'Escape') { gate.skip(); return; }
    if (press || e.code === 'ArrowLeft' || e.code === 'ArrowRight') { if (!P().on) { begin(); gate.touch(); return; } if (e.code === 'Enter') return; if (!keys) gate.down(); keys |= e.code === 'Space' ? 1 : e.code === 'ArrowLeft' ? 2 : 4; push(); }
  };
  const stayKey = (e) => { if (e.code === 'Escape') gate.skip(); else if (e.code === 'Space' || e.code === 'Enter') toggle(); else if (e.code === 'ArrowUp') skip(-1); else if (e.code === 'ArrowDown') skip(1); else if (e.code === 'ArrowLeft') jump(-5); else if (e.code === 'ArrowRight') jump(5); else if (el.needle?.current && e.target === el.needle.current && T.d) { if (e.code === 'Home') P().songs.seek(0); if (e.code === 'PageUp') jump(30); if (e.code === 'PageDown') jump(-30); } };
  const push = () => { brake = !!(keys & 1); lean = keys & 2 ? -1 : keys & 4 ? 1 : 0; if (keys && !grab && rec.mode === 'free') take(); };
  const up = (e) => { const bit = e.code === 'Space' ? 1 : e.code === 'ArrowLeft' ? 2 : e.code === 'ArrowRight' ? 4 : 0; if (!keys || !(keys & bit)) return; keys &= ~bit; if (keys) push(); else { brake = false; lean = 0; gate.up(); if (!grab) let_(); } };
  const lost = () => { if (keys) { keys = 0; brake = false; lean = 0; gate.up(); if (!grab) let_(); } };

  const settings = () => { const c = P(), loud = stays() || c.effects !== false; /* whoever comes to play records wants to hear them */ sound.set({ sound: loud, music: loud && (stays() || c.music !== false), volume: c.volume }); /* Sound off in the game silences its own tracks too, so our beat as well */ dj?.volume(c.volume); };
  const shut = () => { open = false; window.removeEventListener('keydown', key, true); window.removeEventListener('keyup', up, true); window.removeEventListener('blur', lost); cancelAnimationFrame(raf); raf = 0; quiet(); };
  return {
    gate, step, hand, arm, pad, settings, toggle, halt, skip, last: () => last,
    place() { place(); if (rec.mode === 'free' && !runs.length) { rec.a = angle(); free(+turning()); } },
    /** a sleeve is pulled: false if the link is none */
    pick: (id, link, v) => { gate.touch(); return stays() ? start(id, link, v) : begin(id, link); },
    open() { open = true; dj = createDJ({ songs: { on: (f) => P().songs?.on(f) || (() => {}), state: () => P().songs?.state(), wanted: () => P().songs?.wanted(), volume: (v) => P().songs?.volume(v), play: () => P().songs?.play(), pause: () => P().songs?.pause(), stop: () => P().songs?.stop() }, sound, ask: (id, link, v) => P().onPick(id, link, v), tell: heard }); settings(); window.addEventListener('keydown', key, true); window.addEventListener('keyup', up, true); window.addEventListener('blur', lost); if (!stays()) { gate.open(); return; }
      gate.stay(); if (dj.adopt()) { last = 'song'; down = true; tell.setOn(true); } off = P().songs?.clock?.(report) || null; },
    /** taken away. If the garage has the word already the beat runs out by itself within a second; otherwise it is over now */
    close() { const said = gate.left(); off?.(); off = null; shut(); gate.stop(); for (const t of timers) clearTimeout(t); timers.clear(); if (!said) { dj?.destroy(); sound.destroy(); } },
  };
}
