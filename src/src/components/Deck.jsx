import { forwardRef, memo, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ARTISTS } from '../game/songs.js';
import { TURN, TAU, layout, notch, glide, vinyl, createGate } from '../lib/deck.js';
import { room, label, arm as armOf, sleeves, FIRST, pose } from '../lib/deckart.js';
import { BPM, createDeckSound, createDJ } from '../lib/deckbeat.js';

// The loading screen of REDLINE: a record on a deck, at night, with the city behind the window. The arm runs from the rim to the label as the loading goes on.
// The record can be turned by hand, and somebody can pick who plays; the song then goes on in the game, because it is the game's own player (game/songs.js).
// The page paints the same record by itself before this file has come (lib/deckstill.js); the drawing is lib/deckart.js, and the sheet (styles/deck.css) is in the page.
// While nobody touches it nothing here runs on the page's own thread: the browser turns the record by itself, however busy the loading is.
const WAIT = { show: 0, least: 1000 }, FADE = 320, SOON = 350; // there at once, and never only a flash. SOON: before the game has come a song may be long on its way, so our own beat fills in at once
const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const SLEEVES = sleeves(ARTISTS), LABEL = { __html: label() }, now = () => layout(window.innerWidth, window.innerHeight, notch());
const PADS = [['filter', 'Filter'], ['stutter', 'Stutter'], ['bass', 'Bass']];
/** a part of the drawing. It is only drawn anew when the window changes */
const Art = memo(function Art({ of, L, shade, ...rest }) { const html = useMemo(() => ({ __html: of(L, shade) }), [of, L, shade]); return <div {...rest} dangerouslySetInnerHTML={html} aria-hidden="true" />; });

/** step 0..1 (or ref.step(v), which draws nothing anew), ready, onDone() when the garage may be seen, phone = fingers, not a mouse.
    songs = the game's player; choice, link, music, sound, volume = what its settings say; here = the game has come; onPick(id, link) starts it there and answers false if that is no link */
const Deck = forwardRef(function Deck({ step = 0, ready = false, onDone = () => {}, phone = false, songs = null, choice = 'metro', link = '', music = true, sound: effects = true, volume = 0.7, here = true, onPick = () => true }, ref) {
  const [shown, setShown] = useState(!WAIT.show), [bye, setBye] = useState(false), [held, setHeld] = useState(false), [on, setOn] = useState(false), [who, setWho] = useState('none'), [ask, setAsk] = useState(false), [bad, setBad] = useState(false), [, bump] = useState(0), [L, setL] = useState(() => (WAIT.show ? null : now()));
  const root = useRef(null), disc = useRef(null), turn = useRef(null), live = useRef({}), K = useRef(null);
  live.current = { ready, onDone, songs, choice, link, music, effects, volume, onPick, phone, here, L, on, ask, shown };

  if (!K.current) K.current = desk(live, { root, turn }, { setShown, setHeld, setBye, setOn, setWho });
  const k = K.current;
  useEffect(() => { k.open(); return () => k.close(); }, [k]);
  useEffect(() => { k.step(step); }, [k, step]); useImperativeHandle(ref, () => ({ step: k.step, /** what a hand did before this file had come (lib/deckstill.js) */ tap: (id) => { if (id === 'skip') k.gate.skip(); else if (id === 'link') setAsk(true); else k.pick(id === 'disc' ? undefined : id); } }), [k]);
  useEffect(() => { if (ready) k.gate.ready(); }, [k, ready]);
  useEffect(() => { k.settings(); }, [k, music, effects, volume]);
  useEffect(() => songs?.on(() => bump((n) => n + 1)), [songs]);

  useLayoutEffect(() => { if (!shown) return undefined; const fit = () => setL((was) => { const n = now(); return JSON.stringify(was) === JSON.stringify(n) ? was : n; }); fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }, [shown]);
  useLayoutEffect(() => { if (!L) return; vinyl(disc.current, L.R, Math.min(window.devicePixelRatio || 1, 2.5)); k.place(); }, [L, k]);
  if (!shown || !L) return null;

  const { R, cx, cy, side, kind } = L, at = (r) => ({ left: cx - r, top: cy - r, width: 2 * r, height: 2 * r }), s = songs?.song(), note = songs?.note(), ours = who === 'beat' || who === 'fill';
  const [big, small] = !on ? FIRST(phone) : who === 'song' ? [s.name, note || s.by] : who === 'wait' ? [s.name, note || 'The song is on its way'] : ours ? ['House beat', !effects ? 'Sound is off in the settings' : note || (choice === 'house' ? `${BPM} beats a minute` : who === 'fill' ? 'Until the song comes' : 'YouTube does not answer')] : !music ? ['Music is off', 'Pick a sleeve to turn it on'] : [s?.name || 'The needle is down', note || 'Paused'];
  const send = (e) => { e.preventDefault(); const v = new FormData(e.currentTarget).get('link').trim(); if (k.pick('link', v)) { setAsk(false); document.activeElement?.blur?.(); } else setBad(true); };
  const press = (id) => (e) => { if (e.detail) e.currentTarget.blur(); /* picked with a hand: Space and Enter go on meaning the record */ if (id === 'link') { setAsk(true); setBad(false); return; } setAsk(false); k.pick(id); };
  return (
    <section ref={root} className={`dk dk--${kind} ${on ? 'dk--on' : ''} ${ours && effects ? 'dk--beat' : who === 'song' ? 'dk--calm' : ''} ${ask ? 'dk--ask' : ''} ${bye ? 'dk--bye' : ''}`} style={pose(L, k.gate.get())} role="dialog" aria-modal="true" aria-label="A record to play with while REDLINE loads" onPointerDown={(e) => { e.stopPropagation(); k.gate.down(); }} onPointerUp={() => k.gate.up()} onPointerCancel={() => k.gate.up()} onClick={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()}>
      <p className="sr-only" role="status">{ready ? 'Ready' : 'Loading'}</p>
      <Art className="dk-room" of={room} L={L} />
      <canvas ref={disc} className="dk-disc" style={at(R)} aria-hidden="true" />
      <i className="dk-ring" style={at(R)} aria-hidden="true" />
      <div ref={turn} className="dk-turn" style={at(R * 0.6)} aria-hidden="true" dangerouslySetInnerHTML={LABEL} />
      <div className="dk-grab" style={at(R)} role="button" tabIndex={0} aria-label={on ? 'The record. Left and right arrows turn it, Space stops it' : 'Drop the needle'} {...k.hand} />
      <Art className="dk-arm dk-arm--shade" style={{ left: L.px, top: L.py }} of={armOf} L={L} shade />
      <Art className="dk-arm" style={{ left: L.px, top: L.py }} of={armOf} L={L} />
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
    if (D) runs.push(n.animate(Array.from({ length: 29 }, (_, i) => ({ transform: rot((D * i) / 28) })), { duration: D * 1000 })); runs.push(n.animate([{ transform: `rotate(${end}deg)` }, { transform: `rotate(${end + 360}deg)` }], { duration: TURN, delay: D * 1000, iterations: Infinity })); for (const r of runs) r.startTime = rec.t; // by the page's own clock, not from the next picture on: that may be late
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
  const gate = createGate({ after, now: clock, wait: WAIT.show, least: WAIT.least, tell: (w) => {
    if (w === 'show') tell.setShown(true); else if (w === 'hold') tell.setHeld(true); else { const c = P(), seen = c.shown; open = false; dj?.leave(); if (!seen) { shut(); c.onDone(); return; } tell.setBye(true); after(FADE, () => { shut(); if (el.root.current?.contains(document.activeElement)) document.activeElement.blur(); P().onDone(); }); }
  } });
  const step = (v) => { const p = gate.step(+v || 0); place(p); return p; };
  const place = (p = gate.get()) => { const { L } = P(), r = el.root.current; if (!L || !r) return; for (const [k, v] of Object.entries(pose(L, p))) r.style.setProperty(k, v); };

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
    open() { open = true; dj = createDJ({ songs: { on: (f) => P().songs?.on(f) || (() => {}), state: () => P().songs?.state(), wanted: () => P().songs?.wanted(), volume: (v) => P().songs?.volume(v) }, sound, ask: (id, link) => P().onPick(id, link), patience: () => (P().here ? 6000 : SOON), tell: (s) => { tell.setWho(s); if (s === 'beat' || s === 'fill') after(120, inTime); } }); settings(); window.addEventListener('keydown', key, true); window.addEventListener('keyup', up, true); window.addEventListener('blur', lost); gate.open(); },
    /** taken away. If the garage has the word already the beat runs out by itself within a second; otherwise it is over now */
    close() { const said = gate.left(); shut(); gate.stop(); for (const t of timers) clearTimeout(t); timers.clear(); if (!said) { dj?.destroy(); sound.destroy(); } },
  };
}
