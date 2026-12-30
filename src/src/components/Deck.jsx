import { forwardRef, memo, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ARTISTS, PLAYLISTS } from '../game/songs.js';
import { TURN, TAU, RIM, END, REST, layout, armAt, reachAt, partAt, grooveAt, glide, speedAt, notch, vinyl, mmss, createGate } from '../lib/deck.js';
import { useAwake } from '../lib/awake.js';
import { BPM, LOOP, createDeckSound, createDJ } from '../lib/deckbeat.js';
import { Night, Player, Songs, Keys, Pads } from './DeckStay.jsx';
import { room, label, arm as armOf, sleeves, LISTED, FIRST, pose } from '../lib/deckart.js';
import css from '../styles/deck-stay.css?raw';

// The loading screen of REDLINE: a record on a deck, at night, with the city behind the window. The arm runs from the rim to the label as the loading goes on.
// The record can be turned by hand, and somebody can pick who plays; the song then goes on in the game, because it is the game's own player (game/songs.js).
// With 'stay' it is no loading screen but a place to be (#/records, and Records in the garage): the sleeves show their songs, the arm follows the song and can be put down anywhere in it.
// The page paints the same record by itself before this file has come (lib/deckstill.js); the drawing is lib/deckart.js, and the sheet (styles/deck.css) is in the page.
// While nobody touches it nothing here runs on the page's own thread: the browser turns the record by itself, however busy the loading is.
const WAIT = { show: 0, least: 1000 }, FADE = 320, SOON = 350; // there at once, and never only a flash. SOON: before the game has come a song may be long on its way, so our own beat fills in at once
const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const SLEEVES = sleeves(ARTISTS), LABEL = { __html: label() }, now = (stay) => layout(window.innerWidth, window.innerHeight, notch(), stay);
/** a part of the drawing. It is only drawn anew when the window changes */
const Art = memo(function Art({ of, L, shade, ...rest }) { const html = useMemo(() => ({ __html: of(L, shade) }), [of, L, shade]); return <div {...rest} dangerouslySetInnerHTML={html} aria-hidden="true" />; });

/** step 0..1 (or ref.step(v), which draws nothing anew), ready, onDone() when the garage may be seen (with stay: what was playing, 'song', 'beat' or nothing), phone = fingers, not a mouse.
    stay = what the way out says, if this is a place to be and not a loading screen; modal = it lies over something else. onStay(what plays) instead of leaving for the garage; came = that word, handed to the deck that takes this one's place. onVolume(v), onMusic(on), onShuffle(on) go to the settings.
    here = the game has come. songs = the game's player; choice, link, music, sound, volume = what its settings say; onPick(id, link, v) starts it there (v = one song of that artist) and answers false if that is no link */
const Deck = forwardRef(function Deck({ step = 0, ready = false, onDone = () => {}, phone = false, songs = null, choice = 'metro', link = '', music = true, sound: effects = true, volume = 0.7, here = true, onPick = () => true, stay = '', came = null, modal = true, onStay = null, onVolume = () => {}, onMusic = () => {}, onShuffle = () => {} }, ref) {
  const [shown, setShown] = useState(!!stay || !WAIT.show), [up, setUp] = useState(false), [bye, setBye] = useState(false), [held, setHeld] = useState(false), [on, setOn] = useState(false), [who, setWho] = useState('none'), [ask, setAsk] = useState(false), [bad, setBad] = useState(false), [, bump] = useState(0), [L, setL] = useState(() => (stay || !WAIT.show ? now(!!stay) : null));
  const root = useRef(null), disc = useRef(null), turn = useRef(null), time = useRef(null), flag = useRef(null), needle = useRef(null), live = useRef({}), K = useRef(null);
  live.current = { ready, onDone, songs, choice, link, music, effects, volume, onPick, phone, here, L, on, ask, shown, stay: !!stay, came, modal, onStay, onVolume, onMusic };

  if (!K.current) K.current = desk(live, { root, turn, time, flag, needle }, { setShown, setHeld, setBye, setOn, setWho, setUp });
  const k = K.current;
  useEffect(() => { k.open(); return () => k.close(); }, [k]);
  useEffect(() => { k.step(step); }, [k, step]); useImperativeHandle(ref, () => ({ step: k.step, /** what a hand did before this file had come (lib/deckstill.js) */ tap: (id) => { if (id === 'skip') k.gate.skip(); else if (id === 'stay') k.stayOn(); else if (id === 'link') setAsk(true); else k.pick(id === 'disc' ? undefined : id); } }), [k]);
  useEffect(() => { if (ready) k.gate.ready(); }, [k, ready]);
  useEffect(() => { k.settings(); }, [k, music, effects, volume]);
  useEffect(() => songs?.on(() => bump((n) => n + 1)), [songs]);
  useAwake(!!stay && who === 'song'); // a phone that goes dark stops YouTube

  useLayoutEffect(() => { if (!shown) return undefined; const fit = () => setL((was) => { const n = now(!!stay); return JSON.stringify(was) === JSON.stringify(n) ? was : n; }); fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps -- a deck does not change what it is for
  useLayoutEffect(() => { if (!L) return; vinyl(disc.current, L.R, Math.min(window.devicePixelRatio || 1, 2.5)); k.place(); }, [L, k]);
  if (!shown || !L) return null;

  const { R, cx, cy, side, kind } = L, at = (r) => ({ left: cx - r, top: cy - r, width: 2 * r, height: 2 * r }), s = songs?.song(), list = songs?.list?.(), note = songs?.seen?.() === 'advert' ? 'Advert first' : songs?.note(), ours = who === 'beat' || who === 'fill', going = on && who !== 'hush' && who !== 'none', open = ask || !s ? 'link' : /house|link/.test(choice) ? choice : list?.id || s.a, foot = LISTED.has(open) ? PLAYLISTS.at(-1).id : open === 'house' ? 'link' : open; // foot: the sleeve under which the open one lies. Those that share a row stay together
  const [big, small] = stay ? (!on ? ['Pick a record', 'Or lay the arm on this one'] : who === 'song' ? [s.name, note || s.by] : who === 'wait' ? [s.name, note || 'The song is on its way'] : who === 'hush' ? [k.last() === 'beat' ? 'House beat' : s?.name, 'Paused'] : ['House beat', choice === 'house' ? `${BPM} beats a minute` : who === 'fill' ? 'Until the song comes' : 'YouTube does not answer, so this is our own']) : !on ? FIRST(phone) : who === 'song' ? [s.name, note || s.by] : who === 'wait' ? [s.name, note || 'The song is on its way'] : ours ? ['House beat', !effects ? 'Sound is off in the settings' : note || (choice === 'house' ? `${BPM} beats a minute` : who === 'fill' ? 'Until the song comes' : 'YouTube does not answer')] : !music ? ['Music is off', 'Pick a sleeve to turn it on'] : [s?.name || 'The needle is down', note || 'Paused'];
  const send = (e) => { e.preventDefault(); const v = new FormData(e.currentTarget).get('link').trim(); if (k.pick('link', v)) { setAsk(false); document.activeElement?.blur?.(); } else setBad(true); };
  const press = (id) => (e) => { if (e.detail) e.currentTarget.blur(); /* picked with a hand: Space and Enter go on meaning the record */ if (id === 'link') { setAsk(true); setBad(false); return; } setAsk(false); k.pick(id); };
  const link_ = <form key="link" className="dk-link" onSubmit={send}><input name="link" type="text" inputMode="url" defaultValue={link} placeholder={stay ? 'YouTube song or playlist' : 'YouTube link'} aria-label="YouTube link" aria-invalid={bad} autoFocus={ask} onInput={() => { k.gate.touch(); setBad(false); }} /><button type="submit">{bad ? 'Not a link' : 'Play'}</button></form>;
  return (
    <section ref={root} className={`dk dk--${kind} ${on ? 'dk--on' : ''} ${ours && effects ? 'dk--beat' : who === 'song' ? 'dk--calm' : ''} ${ask && !stay ? 'dk--ask' : ''} ${bye ? 'dk--bye' : ''} ${stay ? `dk--stay ${going && !up ? 'dk--down' : ''}` : ''}`} style={pose(L, k.gate.get())} role={modal ? 'dialog' : 'region'} aria-modal={modal || undefined} aria-label={stay ? 'Record player' : 'A record to play with while REDLINE loads'} onPointerDown={(e) => { e.stopPropagation(); k.gate.down(); }} onPointerUp={() => k.gate.up()} onPointerCancel={() => k.gate.up()} onClick={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()}>
      {stay && <style>{css}</style>}
      <p className="sr-only" role="status">{stay ? (going ? `Playing ${big}` : big) : ready ? 'Ready' : 'Loading'}</p>
      <Art className="dk-room" of={room} L={L} />
      {stay && <Night L={L} />}
      <canvas ref={disc} className="dk-disc" style={at(R)} aria-hidden="true" />
      <i className="dk-ring" style={at(R)} aria-hidden="true" />
      <div ref={turn} className="dk-turn" style={at(R * 0.6)} aria-hidden="true" dangerouslySetInnerHTML={LABEL} />
      <div className="dk-grab" style={at(R)} role="button" tabIndex={0} aria-label={stay ? 'The record. Turn it with your hand' : on ? 'The record. Left and right arrows turn it, Space stops it' : 'Drop the needle'} {...k.hand} />
      <Art className="dk-arm dk-arm--shade" style={{ left: L.px, top: L.py }} of={armOf} L={L} shade />
      <Art className="dk-arm" style={{ left: L.px, top: L.py }} of={armOf} L={L} />
      {stay && <div className="dk-arm" style={{ left: L.px, top: L.py }}><div><div ref={needle} className="dk-needle" style={{ left: L.len * 0.5, width: L.len * 0.6, height: Math.max(60, R * 0.17), top: -Math.max(30, R * 0.085) }} role="slider" tabIndex={0} aria-label="The needle: where in the song" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} aria-valuetext="At the beginning" {...k.arm} /></div></div>}
      {stay && <output ref={flag} className="dk-flag" hidden aria-hidden="true" />}
      {stay && !phone && kind === 'wide' && <Keys L={L} />}
      <div className="dk-side" style={{ left: side.x, top: side.y, width: side.w, height: side.h }}>
        <div className="dk-say">
          {stay ? <p><b>{big}</b><span><em>{small}</em><time ref={time} /></span></p> : held ? <button type="button" className="dk-go" onClick={() => k.gate.press()}>Ready. To the garage</button> : <p><b>{big}</b><span>{small}</span></p>}
          {!stay && !held && ours && effects && !(ask && kind === 'tall') && <Pads k={k} />}
        </div>
        {stay && <Player k={k} on={on} going={going} volume={volume} onVolume={onVolume} shuffle={/house|link/.test(open) ? null : !!list?.shuffle} onShuffle={onShuffle} />}
        <div className="dk-crate" role="group" aria-label="Who plays">
          {stay ? SLEEVES.flatMap((q) => [<button key={q.id} type="button" className={`dk-sleeve dk-sleeve--${q.id}${LISTED.has(q.id) ? ' dk-list' : ''}`} aria-pressed={open === q.id} onClick={press(q.id)}>{q.name}</button>, foot === q.id && <Songs key={`${open}-in`} id={open} name={SLEEVES.find((x) => x.id === open).name} k={k} now={on && !ours ? s?.v : ''} list={list} onPick={(v) => { setAsk(false); k.pick(open, undefined, v); }}>{link_}</Songs>]) : SLEEVES.map((q) => q.id === 'link' && ask ? link_ : <button key={q.id} type="button" className={`dk-sleeve dk-sleeve--${q.id}${LISTED.has(q.id) ? ' dk-list' : ''}`} aria-pressed={choice === q.id} onClick={press(q.id)}>{q.name}</button>)}
        </div>
      </div>
      <div className="dk-skips">
        {!held && <button type="button" className="dk-skip" onClick={() => k.gate.skip()}>{stay || 'To the garage'}</button>}
        {stay && s && who === 'song' && <button type="button" className="dk-skip" aria-pressed={songs.seen?.() === 'hand'} onClick={() => songs.show()}>YouTube player</button>}
        {onStay && <button type="button" className="dk-skip" onClick={k.stayOn}>Just play records</button>}
      </div>
    </section>
  );
});
export default Deck;

/** everything about the deck that is not drawing: the hand, the keys, the sound, and the door to the garage. One for the life of the component */
export function desk(live, el, tell) {
  const still = calm(), timers = new Set(), after = (ms, f) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); return () => { clearTimeout(t); timers.delete(t); }; };
  const sound = createDeckSound(), off0 = !!live.current.stay && live.current.came == null, rec = { a: 0, v: off0 ? 0 : 1, to: off0 ? 0 : 1, t: 0, mode: 'free' }; let dj = null, raf = 0, runs = [], was = { a: 0, t: 0 }, speed = 0, grab = null, lean = 0, brake = false, stop = null, keys = 0, open = false, spun = !!live.current.stay && !off0; // spun: it takes over from the deck of the loading, whose record turns
  const clock = () => performance.now(), P = () => live.current, perSec = 360 / (TURN / 1000);
  const angle = (t = clock()) => (rec.mode === 'free' && !still ? rec.a + perSec * glide(0, rec.v, (t - rec.t) / 1000, rec.to) : rec.a);
  const paint = () => { if (el.turn.current) el.turn.current.style.transform = `rotate(${rec.a.toFixed(2)}deg)`; };
  const quiet = () => { for (const r of runs) r.cancel(); runs = []; };
  /** the record goes back to its own speed, or, on a deck that is off, to none. Two runs handed to the browser at once, so it needs nobody after this */
  const free = (v = 1) => {
    const to = turning() ? 1 : 0; quiet(); rec.mode = 'free'; rec.v = v; rec.to = to; rec.t = clock(); const n = el.turn.current; paint(); if (!n || still || !n.animate) return;
    const D = v === to ? 0 : TAU * 5.5, rot = (s) => `rotate(${(rec.a + perSec * glide(0, v, s, to)).toFixed(2)}deg)`, end = rec.a + perSec * glide(0, v, D, to);
    if (D) runs.push(n.animate(Array.from({ length: 29 }, (_, i) => ({ transform: rot((D * i) / 28) })), { duration: D * 1000 })); if (!to) { n.style.transform = rot(D); for (const r of runs) r.startTime = rec.t; return; } runs.push(n.animate([{ transform: `rotate(${end}deg)` }, { transform: `rotate(${end + 360}deg)` }], { duration: TURN, delay: D * 1000, iterations: Infinity })); for (const r of runs) r.startTime = rec.t; // by the page's own clock, not from the next picture on: that may be late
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
  const gate = createGate({ after, now: clock, wait: WAIT.show, least: WAIT.least, tell: (w) => {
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
  const place = (p = gate.get()) => { if (stays()) { if (down) send(at, 0); else sway(REST, 0); return; } const { L } = P(), r = el.root.current; if (!L || !r) return; for (const [k, v] of Object.entries(pose(L, p))) r.style.setProperty(k, v); };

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
    place() { place(); if (rec.mode === 'free' && !runs.length) { rec.a = angle(); free(spun ? 1 : +turning()); spun = false; } },
    /** no garage yet: the deck to stay at takes this one's place, and hears what is on */
    stayOn: () => { if (!gate.left()) P().onStay?.(P().on && who !== 'hush' && who !== 'none' ? (who === 'beat' ? 'beat' : 'song') : ''); },
    /** a sleeve is pulled: false if the link is none */
    pick: (id, link, v) => { gate.touch(); return stays() ? start(id, link, v) : begin(id, link); },
    open() { open = true; dj = createDJ({ songs: { on: (f) => P().songs?.on(f) || (() => {}), state: () => P().songs?.state(), seen: () => P().songs?.seen?.(), wanted: () => P().songs?.wanted(), volume: (v) => P().songs?.volume(v), play: () => P().songs?.play(), pause: () => P().songs?.pause(), stop: () => P().songs?.stop() }, sound, ask: (id, link, v) => P().onPick(id, link, v), patience: () => (P().here ? 6000 : SOON), tell: heard }); settings(); window.addEventListener('keydown', key, true); window.addEventListener('keyup', up, true); window.addEventListener('blur', lost); if (!stays()) { gate.open(); return; }
      gate.stay(); if (dj.adopt()) { last = 'song'; down = true; tell.setOn(true); } else if (P().came === 'beat') start(); off = P().songs?.clock?.(report) || null; },
    /** taken away. If the garage has the word already the beat runs out by itself within a second; otherwise it is over now */
    close() { const said = gate.left(); off?.(); off = null; shut(); gate.stop(); for (const t of timers) clearTimeout(t); timers.clear(); if (!said) { dj?.destroy(); sound.destroy(); } },
  };
}
