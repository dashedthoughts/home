import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ARTISTS } from '../game/songs.js';
import { TURN, TAU, layout, armAngle, grooveAt, glide, city, dots, vinyl, createGate } from '../lib/deck.js';
import { BPM, createDeckSound, createDJ } from '../lib/deckbeat.js';
import css from '../styles/deck.css?raw';

// The loading screen of REDLINE: a record on a deck, at night, with the city behind the window. The arm runs from the rim to the label as the loading goes on.
// The record can be turned by hand, and somebody can pick who plays; the song then goes on in the game, because it is the game's own player (game/songs.js).
// While nobody touches it nothing here runs on the page's own thread: the browser turns the record by itself, however busy the loading is.
const WAIT = { show: 1200 }, FADE = 320, CREAM = '#f6e3bf', RED = '#ff5238', NIGHT = '#17143a';
const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const SLEEVES = [...ARTISTS, { id: 'house', name: 'House beat' }, { id: 'link', name: 'Paste a link' }];
const PADS = [['filter', 'Filter'], ['stutter', 'Stutter'], ['bass', 'Bass']];
const notch = () => { const s = getComputedStyle(document.documentElement), n = (k) => Math.max(0, parseFloat(s.getPropertyValue(k)) || 0), p = document.createElement('i'); p.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(p); const q = getComputedStyle(p), v = { t: parseFloat(q.paddingTop) || n('--none'), r: parseFloat(q.paddingRight) || 0, b: parseFloat(q.paddingBottom) || 0, l: parseFloat(q.paddingLeft) || 0 }; p.remove(); return v; };

const beam = (lamp, side, w, h) => `M${lamp.x - lamp.r * 0.9} ${lamp.y + lamp.r * 0.5}L${side.x - side.w * 0.14} ${h}H${w}V${lamp.y + side.w * 0.62}L${lamp.x + lamp.r * 0.9} ${lamp.y + lamp.r * 0.5}z`;
/** The room, drawn once for this window: wall, window, city, the box of the loudspeaker, the deck under the record */
function Room({ L }) {
  const art = useMemo(() => {
    const { kind, w, h, R, cx, cy, px, py, side } = L, tall = kind === 'tall', low = kind === 'low', edge = Math.max(4, R * 0.017), sill = cy - R * (tall ? 0.6 : 0.845);
    const S = { x: tall ? w * 0.045 : Math.max(low ? 14 : 24, w * 0.022), w: w * (tall ? 0.25 : 0.105) }, mid = S.x + S.w / 2, seen = Math.min(sill, cy - Math.sqrt(Math.max(0, R * R - (cx - mid) ** 2))), cone = { r: S.w * 0.34, x: mid }, horn = { r: S.w * 0.13, x: mid }; // seen: where the record or the deck begins to hide the loudspeaker
    cone.y = seen - S.w * 0.5; horn.y = cone.y - S.w * 0.66; S.y = horn.y - S.w * 0.27; S.h = sill - S.y;
    const W = { x: S.x + S.w + w * (tall ? 0.06 : 0.035), y: tall ? 0 : h * 0.075 }; W.w = (tall ? w + 20 : side.x - w * 0.045) - W.x; W.h = sill - W.y;
    const bars = [[W.x + W.w * (tall ? 0.42 : 0.36), W.y, edge, W.h], ...(tall ? [] : [[W.x + W.w * 0.36, W.y + W.h * 0.3, W.w * 0.64, edge]])], u = Math.max(5, Math.min(15, W.w / 58)), board = tall ? { x: px - R * 0.19, y: py - R * 0.19 } : null; // board: upright, the corner of the deck the arm stands on
    // the two lights of the room, in print dots: the town's own glow over the roofs, and the lamp
    const lamp = tall ? null : { x: side.x + side.w * 0.5, y: low ? -side.w * 0.3 : h * 0.085, r: side.w * 0.2 }, s = Math.max(6, Math.min(16, w / 122)), top = lamp ? lamp.y + lamp.r * 0.57 : 0, far = h * (low ? 0.6 : 0.33); /* gone where the words begin */
    const glow = dots(W.x, W.y, W.w, W.h * 0.66, s, (X, Y) => ((Y - W.y) / W.h - 0.1) * 1.5), shine = lamp ? dots(side.x - side.w * 0.2, Math.max(0, top), w - side.x + side.w * 0.2, far, s, (X, Y) => 0.95 * (1 - (Y - top) / far) ** 1.5) : '';
    return { lamp, shine, glow, S, W, bars, sill, edge, board, street: tall ? W.y + W.h * 0.62 : 0, town: city(W.x, W.y, W.w, W.h * (tall ? 0.62 : 1), u, board ? [...bars, [board.x, board.y, w, h]] : bars), cone, horn };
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
        <circle cx={cone.x} cy={cone.y} r={cone.r * 1.16} fill="#0c0a20" /><circle cx={horn.x} cy={horn.y} r={horn.r * 1.25} fill="#0c0a20" />
        {board && <><path fill="#110e2b" d={`M${board.x} ${board.y}H${w}V${h}H${board.x}z`} /><path fill="#5a3560" d={`M${board.x} ${board.y}H${w}v2H${board.x}z`} /></>}
      </svg>
      {[0, 1].map((k) => <svg key={k} className={`dk-lit dk-lit--${k}`} style={{ left: W.x, top: W.y }} width={W.w} height={W.h} viewBox={`${W.x} ${W.y} ${W.w} ${W.h}`}><g transform={`translate(${off} ${off * 0.8})`} fill={RED}><path d={town.lit[k]} /></g><path fill={CREAM} d={town.lit[k]} /><path fill={RED} d={town.warm[k]} /></svg>)}
      {[cone, horn].map((c, i) => <svg key={i} className="dk-cone" style={{ left: c.x - c.r * 1.1, top: c.y - c.r * 1.1 }} width={c.r * 2.2} height={c.r * 2.2} viewBox="-110 -110 220 220"><circle r="100" fill={i ? CREAM : RED} /><circle r="86" fill="#1b1744" />{!i && <circle r="58" fill="#231f52" />}<circle r="34" fill={i ? RED : CREAM} /></svg>)}
    </div>
  );
}

/** the label: a rev counter, with the needle's last stretch in full ink */
const Label = () => (
  <svg viewBox="-105 -105 210 210"><circle r="100" fill={CREAM} /><circle r="97.4" fill={RED} cx=".9" cy=".7" />
    <g stroke={NIGHT} fill="none">{Array.from({ length: 41 }, (_, i) => { const a = (-210 + i * 6) / 57.29578, big = i % 5 === 0, r = big ? 76 : 83, k = i > 32; return <path key={i} strokeWidth={big ? 3.4 : k ? 2.6 : 1.3} stroke={k ? CREAM : NIGHT} d={`M${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}L${(89 * Math.cos(a)).toFixed(2)} ${(89 * Math.sin(a)).toFixed(2)}`} />; })}</g>
    <text className="dk-name" y="-26" textAnchor="middle" textLength="112" lengthAdjust="spacingAndGlyphs" fill={CREAM}>REDLINE</text>
    <g className="dk-small" fill={NIGHT}><text x="-46" y="5" textAnchor="middle">SIDE A</text><text x="46" y="5" textAnchor="middle">33 RPM</text><text y="40" textAnchor="middle">Night pressing</text></g>
    <circle r="7" fill="#0a0913" /></svg>
);

/** step 0..1 (or ref.step(v), which draws nothing anew), ready, onDone() when the garage may be seen, phone = fingers, not a mouse.
    songs = the game's player; choice, link, music, sound, volume = what its settings say; onPick(id, link) starts it there and answers false if that is no link */
const Deck = forwardRef(function Deck({ step = 0, ready = false, onDone = () => {}, phone = false, songs = null, choice = 'metro', link = '', music = true, sound: effects = true, volume = 0.7, onPick = () => true }, ref) {
  const [shown, setShown] = useState(false), [bye, setBye] = useState(false), [held, setHeld] = useState(false), [on, setOn] = useState(false), [who, setWho] = useState('none'), [ask, setAsk] = useState(false), [bad, setBad] = useState(false), [, bump] = useState(0), [L, setL] = useState(null);
  const root = useRef(null), disc = useRef(null), turn = useRef(null), arm = useRef(null), live = useRef({}), K = useRef(null);
  live.current = { ready, onDone, songs, choice, link, music, effects, volume, onPick, phone, L, on, ask, shown };

  if (!K.current) K.current = desk(live, { root, turn, arm }, { setShown, setHeld, setBye, setOn, setWho });
  const k = K.current;
  useEffect(() => { k.open(); return () => k.close(); }, [k]);
  useEffect(() => { k.step(step); }, [k, step]); useImperativeHandle(ref, () => ({ step: k.step }), [k]);
  useEffect(() => { if (ready) k.gate.ready(); }, [k, ready]);
  useEffect(() => { k.settings(); }, [k, music, effects, volume]);
  useEffect(() => songs?.on(() => bump((n) => n + 1)), [songs]);

  useLayoutEffect(() => { if (!shown) return undefined; const fit = () => setL(layout(window.innerWidth, window.innerHeight, notch())); fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }, [shown]);
  useLayoutEffect(() => { if (!L) return; vinyl(disc.current, L.R, Math.min(window.devicePixelRatio || 1, 2.5)); k.place(); }, [L, k]);
  if (!shown || !L) return null;

  const { R, cx, cy, side, kind } = L, at = (r) => ({ left: cx - r, top: cy - r, width: 2 * r, height: 2 * r }), s = songs?.song(), note = songs?.note(), ours = who === 'beat' || who === 'fill';
  const [big, small] = !on ? [phone ? 'Tap to drop the needle' : 'Click to drop the needle', 'The city is still loading'] : who === 'song' ? [s.name, note || s.by] : who === 'wait' ? [s.name, note || 'The song is on its way'] : ours ? ['House beat', !effects ? 'Sound is off in the settings' : note || (choice === 'house' ? `${BPM} beats a minute` : who === 'fill' ? 'Until the song comes' : 'YouTube does not answer')] : !music ? ['Music is off', 'Pick a sleeve to turn it on'] : [s?.name || 'The needle is down', note || 'Paused'];
  const send = (e) => { e.preventDefault(); const v = new FormData(e.currentTarget).get('link').trim(); if (k.pick('link', v)) { setAsk(false); document.activeElement?.blur?.(); } else setBad(true); };
  const press = (id) => (e) => { if (e.detail) e.currentTarget.blur(); /* picked with a hand: Space and Enter go on meaning the record */ if (id === 'link') { setAsk(true); setBad(false); return; } setAsk(false); k.pick(id); };
  return (
    <section ref={root} className={`dk dk--${kind} ${on ? 'dk--on' : ''} ${ours && effects ? 'dk--beat' : who === 'song' ? 'dk--calm' : ''} ${ask ? 'dk--ask' : ''} ${bye ? 'dk--bye' : ''}`} role="dialog" aria-modal="true" aria-label="A record to play with while REDLINE loads" onPointerDown={(e) => { e.stopPropagation(); k.gate.down(); }} onPointerUp={() => k.gate.up()} onPointerCancel={() => k.gate.up()} onClick={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()}>
      <style>{css}</style>
      <p className="sr-only" role="status">{ready ? 'Ready' : 'Loading'}</p>
      <Room L={L} />
      <canvas ref={disc} className="dk-disc" style={at(R)} aria-hidden="true" />
      <i className="dk-ring" style={at(R)} aria-hidden="true" />
      <div ref={turn} className="dk-turn" style={at(R * 0.6)} aria-hidden="true"><i /><div><Label /></div></div>
      <div className="dk-grab" style={at(R)} role="button" tabIndex={0} aria-label={on ? 'The record. Left and right arrows turn it, Space stops it' : 'Drop the needle'} {...k.hand} />
      <div className="dk-arm dk-arm--shade" style={{ left: L.px, top: L.py }} aria-hidden="true"><div><Arm L={L} shade /></div></div>
      <div className="dk-arm" ref={arm} style={{ left: L.px, top: L.py }} aria-hidden="true"><div><Arm L={L} /></div></div>
      <div className="dk-side" style={{ left: side.x, top: side.y, width: side.w, height: side.h }}>
        <div className="dk-say">
          {held ? <button type="button" className="dk-go" onClick={() => k.gate.press()}>Ready. To the garage</button> : <p><b>{big}</b><span>{small}</span></p>}
          {!held && ours && effects && <div className="dk-pads" role="group" aria-label="Hold to change the beat">{PADS.map(([id, name]) => <button key={id} type="button" {...k.pad(id)}>{name}</button>)}</div>}
        </div>
        <div className="dk-crate" role="group" aria-label="Who plays">
          {SLEEVES.map((q) => q.id === 'link' && ask ? <form key="link" className="dk-link" onSubmit={send}><input name="link" type="text" inputMode="url" defaultValue={link} placeholder="YouTube link" aria-label="YouTube link" aria-invalid={bad} autoFocus onInput={() => { k.gate.touch(); setBad(false); }} /><button type="submit">{bad ? 'Not a link' : 'Play'}</button></form> : <button key={q.id} type="button" className={`dk-sleeve dk-sleeve--${q.id}`} aria-pressed={choice === q.id} onClick={press(q.id)}>{q.name}</button>)}
        </div>
      </div>
      {!held && <button type="button" className="dk-skip" onClick={() => k.gate.skip()}>To the garage</button>}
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
  const sound = createDeckSound(), rec = { a: 0, v: 1, t: 0, mode: 'free' }; let dj = null, raf = 0, runs = [], was = { a: 0, t: 0 }, speed = 0, grab = null, lean = 0, brake = false, stop = null, keys = 0, open = false;
  const clock = () => performance.now(), P = () => live.current, perSec = 360 / (TURN / 1000);
  const angle = (t = clock()) => (rec.mode === 'free' && !still ? rec.a + perSec * glide(0, rec.v, (t - rec.t) / 1000) : rec.a);
  const paint = () => { if (el.turn.current) el.turn.current.style.transform = `rotate(${rec.a.toFixed(2)}deg)`; };
  const quiet = () => { for (const r of runs) r.cancel(); runs = []; };
  /** the record goes back to its own speed. Two runs handed to the browser at once, so it needs nobody after this */
  const free = (v = 1) => {
    quiet(); rec.mode = 'free'; rec.v = v; rec.t = clock(); const n = el.turn.current; paint(); if (!n || still || !n.animate) return;
    const D = v === 1 ? 0 : TAU * 5.5, rot = (s) => `rotate(${(rec.a + perSec * glide(0, v, s)).toFixed(2)}deg)`, end = rec.a + perSec * glide(0, v, D);
    if (D) runs.push(n.animate(Array.from({ length: 29 }, (_, i) => ({ transform: rot((D * i) / 28) })), { duration: D * 1000 })); runs.push(n.animate([{ transform: `rotate(${end}deg)` }, { transform: `rotate(${end + 360}deg)` }], { duration: TURN, delay: D * 1000, iterations: Infinity }));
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
      was = { a: rec.a, t }; paint(); sound.hand(Math.abs(speed) < 0.015 ? 0 : Math.max(-7, Math.min(7, speed))); follow(); raf = requestAnimationFrame(frame);
    } else if (t < settle) { follow(); raf = requestAnimationFrame(frame); } else inTime();
  };
  const run = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const take = () => { hold(); speed = grab ? 0 : 1; dj?.duck(true); lights = pulses(); if (sound.playing()) for (const q of lights) q.pause(); run(); };
  const let_ = () => { const v = Math.max(-7, Math.min(7, speed)); rec.a = angle(); free(v); sound.free(v); settle = clock() + TAU * 4000; stop?.(); stop = after(260, () => dj?.duck(false)); run(); };

  // ---- the needle
  const music = (id, link) => { const c = P(); return dj.play(id, link, id ? true : c.music); };
  const begin = (id, link) => { // straight from a tap or a key, or the browser keeps it silent
    const c = P(), first = !c.on; const said = id ? music(id, link) : c.music ? music(c.choice, c.link) : dj.play('', '', false); if (said === false) return false;
    if (first) { sound.knock(); tell.setOn(true); } return true;
  };
  const gate = createGate({ after, now: clock, wait: WAIT.show, tell: (w) => {
    if (w === 'show') tell.setShown(true); else if (w === 'hold') tell.setHeld(true); else { const c = P(), seen = c.shown; open = false; dj?.leave(); if (!seen) { shut(); c.onDone(); return; } tell.setBye(true); after(FADE, () => { shut(); if (el.root.current?.contains(document.activeElement)) document.activeElement.blur(); P().onDone(); }); }
  } });
  const step = (v) => { const p = gate.step(+v || 0); place(p); return p; };
  const place = (p = gate.get()) => { const { L } = P(), r = el.root.current; if (!L || !r) return; r.style.setProperty('--arm', `${armAngle(L, p).toFixed(3)}deg`); r.style.setProperty('--ring', grooveAt(p).toFixed(4)); };

  // ---- the hand
  let eye = null; const look = (e) => { const q = e.currentTarget.getBoundingClientRect(); eye = { x: q.left + q.width / 2, y: q.top + q.height / 2, r: q.width / 2 }; }, far = (e) => Math.hypot(e.clientX - eye.x, e.clientY - eye.y) / eye.r, angleOf = (e) => Math.atan2(e.clientY - eye.y, e.clientX - eye.x) * 57.29578;
  const hand = {
    onPointerDown: (e) => { if (grab || e.button > 0) return; look(e); if (far(e) > 1) return; e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); grab = { id: e.pointerId, a: angleOf(e) }; if (!P().on && e.pointerType === 'mouse') begin(); else sound.unlock(); take(); },
    onPointerMove: (e) => { if (!grab || e.pointerId !== grab.id) return; if (far(e) < 0.06) return; const a = angleOf(e); let d = a - grab.a; d -= Math.round(d / 360) * 360; grab.a = a; rec.a += d; },
    onPointerUp: (e) => { if (!grab || e.pointerId !== grab.id) return; const mine = !P().on; grab = null; if (mine) begin(); /* a finger counts as a press only when it is lifted */ else sound.unlock(); let_(); },
    onPointerCancel: () => { if (!grab) return; grab = null; let_(); },
  };
  const pad = (id) => { const off = (e) => { e.currentTarget.classList.remove('on'); sound.pad(id, false); if (e.type === 'pointerup') e.currentTarget.blur(); }, down = (e) => { e.currentTarget.classList.add('on'); sound.pad(id, true); }; return { onPointerDown: (e) => { e.currentTarget.setPointerCapture?.(e.pointerId); down(e); }, onPointerUp: off, onPointerCancel: off, onKeyDown: (e) => { if (!e.repeat && /Enter|Space/.test(e.code)) down(e); }, onKeyUp: off, onBlur: off }; };

  // ---- the keys. The game listens on the window too, and Enter there means Drive: while the deck stands nothing gets past it
  const own = (e) => el.root.current?.contains(e.target) && /^(BUTTON|INPUT)$/.test(e.target.tagName);
  const key = (e) => {
    if (!open || !P().shown || e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return; const r = el.root.current; if (!r) return;
    if (e.code === 'Tab') { e.stopImmediatePropagation(); const list = [...r.querySelectorAll('button, input, [tabindex]')], i = list.indexOf(document.activeElement); e.preventDefault(); list[(i + (e.shiftKey ? (i < 0 ? 0 : -1) : 1) + list.length) % list.length]?.focus(); return; }
    if (e.target?.tagName === 'INPUT' && r.contains(e.target)) { gate.touch(); if (e.code === 'Escape') { e.target.blur(); } if (e.code === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); e.target.form.requestSubmit(); } else e.stopImmediatePropagation(); return; }
    const press = e.code === 'Enter' || e.code === 'Space'; if (press && own(e)) { if (e.target.closest('.dk-pads')) { gate.touch(); return; } e.stopImmediatePropagation(); e.preventDefault(); gate.touch(); if (!e.repeat) e.target.click(); return; }
    e.stopImmediatePropagation(); if (/^(Space|Arrow|Enter)/.test(e.code)) e.preventDefault(); if (e.repeat) return;
    if (e.code === 'Enter' && gate.press()) return; if (e.code === 'Escape') { gate.skip(); return; }
    if (press || e.code === 'ArrowLeft' || e.code === 'ArrowRight') { if (!P().on) { begin(); gate.touch(); return; } if (e.code === 'Enter') return; if (!keys) gate.down(); keys |= e.code === 'Space' ? 1 : e.code === 'ArrowLeft' ? 2 : 4; push(); }
  };
  const push = () => { brake = !!(keys & 1); lean = keys & 2 ? -1 : keys & 4 ? 1 : 0; if (keys && !grab && rec.mode === 'free') take(); };
  const up = (e) => { const bit = e.code === 'Space' ? 1 : e.code === 'ArrowLeft' ? 2 : e.code === 'ArrowRight' ? 4 : 0; if (!keys || !(keys & bit)) return; keys &= ~bit; if (keys) push(); else { brake = false; lean = 0; gate.up(); if (!grab) let_(); } };
  const lost = () => { if (keys) { keys = 0; brake = false; lean = 0; gate.up(); if (!grab) let_(); } };

  const settings = () => { const c = P(); const loud = c.effects !== false; sound.set({ sound: loud, music: loud && c.music !== false, volume: c.volume }); /* Sound off in the game silences its own tracks too, so our beat as well */ dj?.volume(c.volume); };
  const shut = () => { open = false; window.removeEventListener('keydown', key, true); window.removeEventListener('keyup', up, true); window.removeEventListener('blur', lost); cancelAnimationFrame(raf); raf = 0; quiet(); };
  return {
    gate, step, hand, pad, settings,
    place() { place(); if (rec.mode === 'free' && !runs.length) { rec.a = angle(); free(1); } },
    /** a sleeve is pulled: false if the link is none */
    pick: (id, link) => { gate.touch(); return begin(id, link); },
    open() { open = true; dj = createDJ({ songs: { on: (f) => P().songs?.on(f) || (() => {}), state: () => P().songs?.state(), wanted: () => P().songs?.wanted(), volume: (v) => P().songs?.volume(v) }, sound, ask: (id, link) => P().onPick(id, link), tell: (s) => { tell.setWho(s); if (s === 'beat' || s === 'fill') after(120, inTime); } }); settings(); window.addEventListener('keydown', key, true); window.addEventListener('keyup', up, true); window.addEventListener('blur', lost); gate.open(); },
    /** taken away. If the garage has the word already the beat runs out by itself within a second; otherwise it is over now */
    close() { const said = gate.left(); shut(); gate.stop(); for (const t of timers) clearTimeout(t); timers.clear(); if (!said) { dj?.destroy(); sound.destroy(); } },
  };
}
