import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import GameCanvas from '../components/GameCanvas.jsx';
import { projects } from '../data/content.js';
import { LAUNCH, SLOW, CARS, rideIn, WRAPS, wrapOf, paintNo, coatOf, TIMES, WEATHER, DIFFICULTY, MODES, QUALITY } from './config.js';
import { HOME } from './light.js';
import { MAPS, mapOf, DISTRICTS, main } from './track/circuit.js';
import { art, plan, routeArt, spot, placeOn } from './map.js';
import { STORY, ENDS, GOAL, HOW, SLIDE, PAD, ROAM, DUEL } from './story.js';
import { RaceMenu, RouteMap, RouteLines, raceOf, keyFor, dressed, record, foeOf, beaten, bestOf, figure, about } from './Races.jsx';
import { Offer, Verdict, Lead, DuelMap } from './Duel.jsx';
import { planOf } from './track/routes.js';
import Season, { season, Bill, bookIn, streetOf, streetPatch, streetTold, standing } from './Season.jsx';
import { lensFor, stillFor } from './still.js';
import { addDecrypted, setRaceConfig, getBestBy, oldTimes, setBestBy } from '../lib/store.js';
import { useTitle } from '../lib/title.js';
import BustedCard from './BustedCard.jsx';
import { WORDS as NAB } from './busted.js';
import News from './News.jsx'; import { advice, plainName, SAYS, WAY } from './card.js';
import { sheet } from '../lib/chunks.js';
import FightHud from './FightHud.jsx';
import { WORDS as FIGHT, news as fightNews, credits, metres, yen } from './fight-hud.js';
import PoliceHud, { PoliceMap, policeNews, chaseFigure } from './PoliceHud.jsx';
import { goals, earned, paintOf } from './goals.js';
import { LATE } from './duel.js';
import { nextWrap } from './Livery.jsx';
import Customise from './Customise.jsx';
import { garageOf, isReal } from './real.js';
import { TRIO, inTrio, open } from './field.js';
import { isLast, lastTold, skyTold } from './last.js';
import { lastEnd, lastLine } from './LastRider.jsx';
import Dials, { why } from './Dials.jsx';
import Wait from './Wait.jsx';
import { MORE } from './lights.js';
import Radio from './Radio.jsx';
import SongPanel from './SongPanel.jsx';
import { crowd, fingers, held, AGAIN } from './press.js';
import { createBanner, PHONE } from './banner.js';
import { ARTISTS, PLAYLISTS, nextList, nameOf } from './songs.js';
import { parseYT, onYT, choiceOf } from './tunes.js';
import { coarse } from './front.js';
import { useTilt, Lean, TiltSwitch } from './Tilt.jsx';
import { lined, merge, win, WON, COLOURS, placed, due, undercloth, WHITE } from './line.js';
import { useReveal } from './useReveal.js';
import { useLine } from './useLine.js';
import { useNear } from './useNear.js';
import { WorldSwitch, WorldLobby, WorldSongs } from './Line.jsx';
import { WorldHud, WorldPause, WorldEnd, WorldOut } from './LineRace.jsx';
import Tune, { hasBench, hasGears } from './Tune.jsx';
import { MiniMap, WorldMap, createDiary, roamNews, startOf, pickOf, district, fill } from './Roam.jsx';

// photo mode costs nothing until you drive: its code comes once you are on the road, so it is there when you press. It is asked for again if it did not come
let photoHere = null, photoAsked = null;
const fetchPhoto = () => (photoAsked ||= Promise.all([import('./Photo.jsx'), sheet('photo')]).then(([m]) => { photoHere = m.default; }, (e) => { photoAsked = null; throw e; }));
/** photo mode, or the wait for it. The road stands still all the while: a press on Photo never throws you back into the drive */
function PhotoRoom(rest) {
  const [at, setAt] = useState(photoHere ? 'here' : 'wait'), [n, setN] = useState(0);
  useEffect(() => { if (photoHere) { setAt('here'); return undefined; } let gone = false; setAt('wait'); (async () => { for (const ms of [0, 700, 2000]) { await new Promise((r) => { setTimeout(r, ms); }); if (gone) return; try { await fetchPhoto(); if (!gone) setAt('here'); return; } catch { /* once more */ } } if (!gone) setAt('lost'); })(); return () => { gone = true; }; }, [n]);
  if (at === 'here' && photoHere) { const Room = photoHere; return <Room {...rest} onLost={() => setAt('broken')} />; }
  return <div className="rl-pause rl-photowait" role="dialog" aria-modal="true" aria-label="Photo mode"><section><h2>{at === 'wait' ? 'Opening photo mode' : 'Photo mode did not open'}</h2>{at !== 'wait' && <p>{at === 'lost' ? 'Its files did not arrive. The site may have been updated while you were driving.' : 'Something went wrong while it was opening.'}</p>}
    <div className="rl-pause__btns">{at !== 'wait' && <button type="button" className="rl-btn rl-btn--go" onClick={() => { photoHere = at === 'broken' ? photoHere : null; setAt('wait'); setN((v) => v + 1); }}>Try again</button>}<button type="button" className="rl-btn" onClick={rest.onClose}>{rest.back || 'Keep driving'}</button>{at === 'lost' && <button type="button" className="rl-btn" onClick={() => window.location.reload()}>Reload the page</button>}</div></section></div>;
}
const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'hand', ShiftLeft: 'boost', ShiftRight: 'boost', KeyX: 'boost', KeyE: 'shiftUp', KeyQ: 'shiftDown', KeyT: 'reset', KeyF: 'act', KeyV: 'slow', KeyZ: 'wheel', // on a bike the front wheel, in a car slow time as well (engine.js, feed)
};
/** STREET FIGHT: the two keys beside the steering hand are your fists. The gears look after themselves */
const FISTS = { KeyQ: 'punchL', KeyE: 'punchR' }, racy = (m) => m === 'race' || m === 'brawl';
const VIEWS = { chase: 'Chase view', cockpit: 'Driver\'s seat', bonnet: 'Bonnet view', far: 'Far view' };
const num = (n) => Math.round(n).toLocaleString('en-GB');
const credit = <>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></>;
const NTH = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th'];
const clock = (t, d = 2) => { if (!t) return '-:--.--'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(d).padStart(d ? 3 + d : 2, '0')}`; };
const prize = (k) => `${paintOf(k).name} paint${wrapOf(k) ? `, ${wrapOf(k).name} livery` : ''}`; // what a feat pays
const cap = (n) => n.toLowerCase().replace(/(^| )(\d\S*|pa\b|\w)/g, (c) => c.toUpperCase()); // 130R keeps its letter, and Daikoku PA both of its own
const HOLDS = ((n) => `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`)(Object.values(CARS).filter((c) => c.tc).map((c) => c.name)); // the cars with traction control of their own
const delta = (d) => `${d < 0 ? '-' : '+'}${Math.abs(d).toFixed(2)}`;

// ---------------------------------------------------------------- the radio: real songs on YouTube's player (songs.js), our own three tracks (music.js), or a link of yours
/** what the engine is told: the race you picked, whether its own tracks play, and the name of the song for the screen in the car */
const told = (c, touch, yt, song) => ({ ...dressed(c, touch), ...(c.mode === 'brawl' ? { gears: 'auto', bike: getBestBy('rl:bike') || '', ...streetTold(c), ...lastTold(c, season().kit()), ...skyTold(c) } : {}), raced: getBestBy('rl:raced') || 0, form: getBestBy('rl:form') || 0, radio: yt ? 'songs' : 'synth', song: yt ? song : null }); // song = { name, state } of YouTube's player, for the screen in the car
/** what a tab of Customise is about, and where the lens stands for it: az = how far round the car, 0 = its nose */
const LOOK_AT = { paint: {}, livery: { az: 0.95 }, wheels: { az: 1.15 }, rear: { az: 2.6 }, plate: { az: 2.85 }, helmet: { az: 0.7 }, seat: { az: 0.9 }, glow: { az: 0.8 }, place: {}, stats: {} };
function Seg({ label, value, options, onChange, wide }) {
  return (
    <div className={`rl-seg ${wide ? 'rl-seg--wide' : ''}`} role="radiogroup" aria-label={label}>
      {!wide && <span>{label}</span>}
      <div>{options.map(([v, t]) => <button key={String(v)} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}>{t}</button>)}</div>
    </div>
  );
}
const Switch = ({ label, checked, onChange }) => <label className="rl-switch"><span>{label}</span><input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} /><i aria-hidden="true" /></label>;

// ---------------------------------------------------------------- the loop, drawn
const Loop = ({ LOOP, CUTS, PARTS }) => <><path className="rl-map__case" d={LOOP} />{CUTS.map((c) => <path key={c.id} className="rl-map__cut" d={c.d} />)}{PARTS.map((p, i) => <path key={i} className="rl-map__part" d={p.d} style={{ stroke: p.color }} />)}</>;
function CircuitMap({ id, children, className = '' }) {
  const { name, VIEW, LOOP, CUTS } = art(id);
  return (
    <svg className={`rl-map ${className}`} viewBox={VIEW} role="img" aria-label={`Map of the ${name}`}>
      <path className="rl-map__case" d={LOOP} />
      {CUTS.map((c) => <path key={c.id} className="rl-map__cut" d={c.d} />)}
      <path className="rl-map__line" d={LOOP} />
      {children}
    </svg>
  );
}

// free drive has no laps: the corner says where you are, or how the race or the drift you are in is going
function drive(t, put, cls, metric) {
  const R = t.duel && t.duel.phase !== 'offer' ? t.duel : null, Z = t.zone, N = t.run, D = DISTRICTS[t.district], big = N ? `${Math.round(N.V * 3.6 * (metric ? 1 : 0.6214))} ${metric ? 'km/h' : 'mph'}` : R ? clock(R.t || 0.001, 1) : Z ? `${Z.pts.toLocaleString('en-GB')} points` : '';
  put('lap', R ? R.route.name : Z ? cap(Z.name) : N ? `${cap(N.name)}, average` : t.next ? `To ${cap(t.next.name)}` : t.onto ? cap(t.onto) : D ? district(D.name) : ''); put('time', big); cls('time', 'hide', !big);
  put('gap', R ? '' : Z && Z.best > 1 ? fill(ROAM.old, { n: Z.best.toLocaleString('en-GB') }) : N && N.best > 1 ? fill(ROAM.old, { n: Math.round(N.best * 3.6 * (metric ? 1 : 0.6214)) }) : '');
  const P = t.prompt, K = t.police?.house, A = ROAM.safe, ask = t.over || t.done || t.duel ? '' : K ? (K.phase === 'held' && K.t > 0.8 ? (coarse() ? A.tap : A.go) : '') : P?.kind === 'safe' ? fill(P.slow ? A.slow : P.state !== 'open' ? A[P.state] : P.heat ? A.hide : A.rest, { name: cap(P.text) }) : P ? (P.slow ? fill(ROAM.slow, { name: cap(P.text) }) : fill(ROAM.stop[P.kind], { name: P.text })) : '';
  cls('ask', 'show', !!ask); if (ask) { put('askT', ask); cls('ask', 'info', !!K || !!P?.slow || (P?.kind === 'safe' && P.state !== 'open')); cls('ask', 'safe', !K && P?.kind === 'safe' && P.state === 'open'); }
}
const gapTo = (t) => (t.field > 1 && t.ahead ? `${cap(t.ahead.name)} ${t.ahead.t < 9.9 ? `+${t.ahead.t.toFixed(1)}s` : 'far ahead'}` : t.field > 1 && t.behind ? `${cap(t.behind.name)} ${t.behind.t < 9.9 ? `-${t.behind.t.toFixed(1)}s` : 'far behind'}` : '');
// ---------------------------------------------------------------- HUD: written to directly, sixty numbers a second never touch React
const TURN = ['', 'M6 22V13C6 9 9 7 13 7H22M17 2l5 5-5 5', 'M6 22V12C6 8 9 6 13 6H22M17 1l5 5-5 5', 'M5 22V11C5 6 9 3 13 3S20 6 20 11V20M15 15l5 5 5-5'];
const Hud = forwardRef(function Hud({ touch, metric, map, race: way, duel, roam, hold, brawl, pad, onFix }, ref) { // way = the race, if it is not the full lap. duel = the head to head of free drive you are in: its route takes the place of the small map
  const el = useRef({}), r = (k) => (n) => { el.current[k] = n; }, was = useRef({}), police = useRef(null), dots = useRef(null), mini = useRef(null), lead = useRef(null), fight = useRef(null), fileAt = art(map).FILES, Frame = way ? RouteMap : CircuitMap, frameOf = way ? { route: way } : { id: map };
  useImperativeHandle(ref, () => ({
    hear(e) { fight.current?.hear(e); }, quiet(name) { fight.current?.quiet(name); }, fresh() { fight.current?.reset(); },
    tick(t) {
      police.current?.tick(t); fight.current?.tick(t); dots.current?.tick(t); mini.current?.tick(t); lead.current?.tick(t);
      const e = el.current, w = was.current; if (!e.lap) return;
      const put = (k, v) => { if (w[k] !== v && e[k]) { w[k] = v; e[k].textContent = v; } }, cls = (k, c, on) => { const q = k + c; if (w[q] !== on && e[k]) { w[q] = on; e[k].classList.toggle(c, on); } }, sty = (k, p, v) => { const q = k + p; if (w[q] !== v && e[k]) { w[q] = v; e[k].style.setProperty(p, v); } };
      const race = t.field > 1; cls('pos', 'hide', !race); if (race) { put('posN', String(t.pos)); put('posF', `/${t.field}`); }
      if (roam) drive(t, put, cls, metric); else if (t.brawl) { // a fight: the place, how far it still is, and for a moment what you have just earned. Nobody reads a clock with a chain coming at him
        const now = performance.now(), B = t.brawl; if (w.cash != null && B.cash > w.cash) { w.got = (now < (w.cashT || 0) ? w.got : 0) + B.cash - w.cash; w.cashT = now + 2600; put('time', `+${yen(w.got)}`); put('gap', B.cash > w.got ? `${yen(B.cash)} tonight` : ''); } w.cash = B.cash; cls('road', 'cash', now < (w.cashT || 0)); put('lap', t.left ? `${metres(t.left)} to go` : 'Street fight');
        if (w.pos != null && w.pos !== t.pos && !(t.count > 0)) { w.posT = now + 900; w.up = t.pos < w.pos; } w.pos = t.pos; const live = now < (w.posT || 0); cls('pos', 'up', live && w.up); cls('pos', 'back', live && !w.up);
      } else if (way && t.laps && !way.loop) { const G = t.goal, D = t.duel, up = G && [...G.marks].reverse().find((m) => m.v >= G.value); put('lap', D ? way.name : t.roll ? 'Rolling start' : t.left > 950 ? `${(t.left / 1000).toFixed(1)} km to go` : `${Math.ceil(t.left / 50) * 50} m to go`); put('time', G ? figure(G.kind, G.value, metric) : t.time ? clock(t.time, 1) : '0:00.0');
        put('gap', G ? (up ? `${cap(up.name)} ${figure(G.kind, up.v, metric)}` : 'Best so far') : D ? '' : gapTo(t)); } else { put('lap', t.laps > 1 ? `Lap ${Math.min(t.lap, t.laps)}/${t.laps}` : t.laps === 0 ? 'Free run' : t.mode === 'zen' ? 'Zen' : t.brawl ? 'Street fight' : t.roll ? 'Rolling start' : 'Time trial'); put('time', t.time ? clock(t.time, 1) : '0:00.0');
      put('gap', gapTo(t)); }
      cls('hp', 'hide', !t.damage); const hp = t.brawl ? Math.max(0, t.brawl.hp) : t.hp; put('hpT', t.brawl ? 'You' : 'Car'); sty('hp', '--v', hp.toFixed(2)); if (t.brawl) sty('hp', '--size', (t.brawl.size || 1).toFixed(2)); cls('hp', 'low', hp < 0.35); cls('hp', 'hurt', hp < 0.8 || !!t.brawl); cls('fix', 'on', !t.brawl && !t.over && !t.done && !(t.count > 0) && (!!t.dented || (t.damage && hp < 0.8))); { const M = t.brawl?.marks; cls('foe', 'on', !!M); if (M) e.foe.style.transform = `translate(${(M[0] * window.innerWidth).toFixed(0)}px, ${(M[1] * window.innerHeight).toFixed(0)}px)`; } if (w.seen !== t.files) { if (w.seen != null && t.files > w.seen) w.found = performance.now() + 3000; w.seen = t.files; } cls('files', 'new', performance.now() < (w.found || 0)); cls('files', 'hide', t.mode === 'trial' || !!way); put('filesN', `${t.files}/10`);
      // what is coming: one sign, the most urgent thing
      const c = t.corner && !(t.duel?.phase === 'race' && t.left > 0 && t.corner.dist > t.left) ? t.corner : null, /* a bend beyond the finish is no news */ f = t.fork, sign = t.count > 0 || t.over || t.done || t.police?.house || t.brawl?.run ? '' /* on the way into a safe house and out of it the car drives itself */ : t.wrong > 0.7 ? 'wrong' : t.stuck ? 'stuck' : t.bust > 0.04 || t.police?.closure?.near ? '' : f && !(c && (c.brake || (c.level > 1 && c.dist < f.dist))) && /* a side road behind the bend waits until you are round it */ !(!f.in && (t.duel?.phase === 'line' || t.duel?.phase === 'race')) ? 'fork' : c && (c.level > 1 || c.brake || c.call) ? 'turn' : '';
      cls('sign', 'show', !!sign); cls('sign', 'brake', sign === 'wrong' || sign === 'stuck' || (sign === 'turn' && c.brake));
      if (sign === 'wrong' || sign === 'stuck') { const d = TURN[3]; if (w.d !== d) { w.d = d; e.arrow.setAttribute('d', d); } sty('icon', '--flip', '1'); const s = sign === 'stuck'; put('signT', s ? 'Stuck' : 'Wrong way'); put('signS', t.pad ? (s ? PAD.back : PAD.turn) : s ? (touch ? 'Back on the road in a moment' : 'Press T to get back on the road') : touch ? 'Turn round' : 'Turn round, or press T'); }
      else if (sign === 'turn') { const d = TURN[c.level]; if (w.d !== d) { w.d = d; e.arrow.setAttribute('d', d); } sty('icon', '--flip', String(c.dir)); const far = c.dist > 4 ? `${Math.round(c.dist / 5) * 5} m` : 'now'; put('signT', c.brake ? 'Brake' : c.call ? c.name : c.level === 3 ? 'Hairpin' : 'Tight turn'); put('signS', c.brake && c.call ? `${c.name}, ${far}` : far); } // a circuit is learned by its corner names, so there they are said
      else if (sign === 'fork') { const d = 'M12 23V14L4 5M12 14L20 5M20 11V5H14'; if (w.d !== d) { w.d = d; e.arrow.setAttribute('d', d); } sty('icon', '--flip', String(f.side || 1)); put('signT', cap(f.name)); put('signS', f.in ? ROAM.turnIn : roam ? (f.link ? ROAM.exit : ROAM.cut)[f.side || 1] : `Shortcut, keep ${f.side < 0 ? 'left' : 'right'}`); }
      if (roam || way?.kind === 'duel') return;
      // the map
      const p = spot(t.pi, t.s, t.x); e.me.setAttribute('transform', `translate(${p[0].toFixed(0)} ${p[1].toFixed(0)}) rotate(${(p[2] * 57.2958).toFixed(0)})`);
      for (let i = 0; i < 3; i++) { const n = e[`r${i}`], k = t.rivals[i]; n.style.display = k ? '' : 'none'; if (k) { const q = spot(0, k.s, k.x); n.setAttribute('cx', q[0].toFixed(0)); n.setAttribute('cy', q[1].toFixed(0)); } }
      if (w.nf !== t.files || w.md !== t.mode) { w.nf = t.files; w.md = t.mode; fileAt.forEach((_, i) => { e[`f${i}`].style.display = t.mode === 'trial' || way || t.found.includes(i) ? 'none' : ''; }); }
    },
  }), [metric, fileAt, roam, way, touch]);
  return (
    <div className={`rl-hud ${touch ? 'rl-hud--touch' : ''}`} aria-hidden="true">
      <PoliceHud ref={police} touch={touch} />
      <Lead ref={lead} />
      {brawl && <FightHud ref={fight} touch={touch} pad={pad} />}
      <div className="rl-tl">
        <div className="rl-pos" ref={r('pos')}><b ref={r('posN')}>4</b><span ref={r('posF')}>/4</span></div>
        <div className="rl-lap" ref={r('road')}><span ref={r('lap')} /><b ref={r('time')} /><small ref={r('gap')} /></div>
      </div>
      <div className="rl-sign" ref={r('sign')}><svg viewBox="0 0 25 25" ref={r('icon')}><path ref={r('arrow')} d={TURN[1]} /></svg><div><b ref={r('signT')} /><span ref={r('signS')} /></div></div>
      <div className="rl-tr">
        {duel || way?.kind === 'duel' ? <DuelMap ref={mini} route={duel || way} /> : roam ? <MiniMap ref={mini} map={map} touch={touch} /> : <Frame {...frameOf}>
          {fileAt.map((p, i) => <rect key={i} ref={r(`f${i}`)} className="rl-map__file" x={p[0] - 34} y={p[1] - 27} width="68" height="54" />)}
          {[0, 1, 2].map((i) => <circle key={i} ref={r(`r${i}`)} className="rl-map__rival" r="38" />)}
          <PoliceMap ref={dots} />
          <path ref={r('me')} className="rl-map__me" d="M0 -84L58 66L0 34L-58 66Z" />
        </Frame>}
      </div>
      {roam && <button type="button" tabIndex={-1} className="rl-ask" ref={r('ask')} {...hold('act')}>{(pad || !touch) && <kbd>{pad ? PAD.yes : 'F'}</kbd>}<b ref={r('askT')} /></button>}
      <div className="rl-foe" ref={r('foe')} aria-hidden="true"><svg viewBox="0 0 24 14"><path d="M1 1h22L12 13z" /></svg></div>
      <div className="rl-bl">
        <div className="rl-files" ref={r('files')}><svg viewBox="0 0 24 20"><path d="M1 2h8l2 3h12v14H1z" /></svg><b ref={r('filesN')}>0/10</b><span>files</span></div>
        <div className="rl-hp" ref={r('hp')}><span ref={r('hpT')}>Car</span><i /></div>
        <button type="button" className="rl-fix" ref={r('fix')} tabIndex={-1} onPointerDown={(e) => { e.stopPropagation(); if (touch) { e.preventDefault(); onFix?.(); } }} onClick={() => { if (!touch) onFix?.(); }}>{!touch && !pad && <kbd>H</kbd>}Fix</button>
      </div>
    </div>
  );
});

/** let a key go. A tap on yes or on reset lasts at least one frame, however slow the machine */
const release = (i, k) => { if (!i) return; if (k === 'act' || k === 'reset' || k === 'punchL' || k === 'punchR' || k === 'shiftUp' || k === 'shiftDown') setTimeout(() => { i[k] = false; }, 120); else i[k] = false; };
const holder = (input) => (k) => ({ onPointerDown: (e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); const i = input(); if (i) i[k] = true; }, onPointerUp: () => release(input(), k), onPointerCancel: () => release(input(), k), onLostPointerCapture: () => release(input(), k), onContextMenu: (e) => e.preventDefault() });
// ---------------------------------------------------------------- touch: a thumb anywhere on the left steers (or the phone itself, Tilt.jsx), three buttons on the right
function Stick({ input, note, heard }) {
  const [st, setSt] = useState(null), id = useRef(null), x0 = useRef(0);
  const move = (e) => { if (e.pointerId !== id.current) return; const R = 58; let d = e.clientX - x0.current; if (Math.abs(d) > R) { x0.current += d - Math.sign(d) * R; d = Math.sign(d) * R; } const v = d / R, i = input(); if (i) i.axis = Math.sign(v) * Math.max(0, Math.abs(v) - 0.06) / 0.94; setSt((s) => s && { ...s, x: x0.current, d }); };
  const up = (e) => { if (e.pointerId !== id.current) return; id.current = null; const i = input(); if (i) i.axis = 0; setSt(null); };
  return (
    <div className="rl-touch__zone" onPointerDown={(e) => { e.preventDefault(); heard(); if (id.current != null) return; id.current = e.pointerId; e.currentTarget.setPointerCapture?.(e.pointerId); x0.current = e.clientX; setSt({ x: e.clientX, y: e.clientY, d: 0 }); }} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
      <div className="rl-stick" style={st ? { left: st.x, top: st.y, opacity: 1 } : undefined}><i style={{ '--d': st ? st.d / 58 : 0 }} /></div>
      {note && <p className="rl-stick__note" role="status">{note}</p>}
    </div>
  );
}
const Touch = forwardRef(function Touch({ input, tilt, fists, bike, gears, words = ['Drift', 'Nitro'] }, ref) {
  const btn = useRef(null), slow = useRef(null), word = useRef(null), was = useRef({}), fist = useRef({}), hand = (k) => (n) => { fist.current[k] = n; };
  // the tank is a ring round the button that spends it, and the word under it says what is filling it
  const lit = (k, B) => { const n = fist.current[k], w = was.current, F = B?.foe, D = B?.draw?.[k], c = `${D ? 'now' : ''} ${F && F.near < 4 && (F.side < 0 ? 'l' : 'r') === k ? 'near' : ''} ${B?.run ? 'off' : ''}`, s = D?.weapon ? 'Take' : 'Hit'; if (!n) return; if (w[`c${k}`] !== c) { w[`c${k}`] = c; for (const q of ['now', 'near', 'off']) n.classList.toggle(q, c.includes(q)); } if (w[`s${k}`] !== s) { w[`s${k}`] = s; n.querySelector('b').textContent = s; } }; // the fist on the side where somebody is stands out, and turns red when he draws back
  useImperativeHandle(ref, () => ({ tick(t) { const b = btn.current, w = was.current; if (!b) return; if (fists) { lit('l', t.brawl); lit('r', t.brawl); } { const g = fist.current.up, on = t.shiftWin >= 0.999; if (g && w.g !== on) { w.g = on; g.classList.toggle('go', on); } } const v = (t.nos ?? t.boost).toFixed(2); if (w.v !== v) { w.v = v; b.style.setProperty('--v', v); b.classList.toggle('full', v > 0.98); } const c = t.calm == null ? '' : t.calm.toFixed(2); if (w.c !== c) { w.c = c; const q = slow.current; q.style.display = c ? '' : 'none'; q.style.setProperty('--v', c || 0); q.classList.toggle('low', !(c > SLOW.least)); } const s = why(t, w); if (w.s !== s) { w.s = s; word.current.textContent = s; } } }), [fists]);
  const hold = holder(input);
  return (
    <div className="rl-touch">
      {tilt.on ? <Lean bar={tilt.bar} /> : <Stick input={input} note={tilt.note} heard={tilt.heard} />}
      {fists ? <><button type="button" ref={hand('l')} className="rl-tb rl-tb--fist l" aria-label="Strike left" {...hold('punchL')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg><b>Hit</b></button><button type="button" ref={hand('r')} className="rl-tb rl-tb--fist r" aria-label="Strike right" {...hold('punchR')}><b>Hit</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button></>
        : <button type="button" className="rl-tb rl-tb--drift" {...hold('hand')}>{words[0]}</button>}
      {bike && <button type="button" className="rl-tb rl-tb--wheel" {...hold('wheel')}>Wheelie</button>}
      {gears && [['up', 'Gear up', 'shiftUp', 'M5 15l7-7 7 7'], ['down', 'Gear down', 'shiftDown', 'M5 9l7 7 7-7']].map(([c, n, k, d]) => <button key={c} type="button" ref={hand(c)} className={`rl-tb rl-tb--gear ${c}`} aria-label={n} {...hold(k)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg></button>)}{/* your own gears: without them a phone would stay in first */}
      <button type="button" className="rl-tb rl-tb--brake" {...hold('down')}>Brake</button>
      <button ref={slow} type="button" className="rl-tb rl-tb--slow" style={{ display: 'none' }} {...hold('slow')}>Slow</button>
      <button ref={btn} type="button" className="rl-tb rl-tb--boost" {...hold('boost')}>{words[1]}<small ref={word} /></button>
    </div>
  );
});

/** the opening of a race: the name of it, then whose car you are looking at */
function Intro({ e, race, way, car }) {
  const who = e.i === 0 ? null : e.id ? [cap(e.name), CARS[e.car]?.name, DUEL.ways[e.id]] : ['You', car.name, ''];
  return <div className={`rl-intro ${who ? '' : 'wide'}`} role="status">{who ? <><i>{who[1]}</i><b>{who[0]}</b>{who[2] && <span>{who[2]}</span>}</> : <><b>{race?.name}</b><span>{way ? GOAL[way.kind].replace('{n}', way.laps) : GOAL.circuit.replace('{n}', MODES.race.laps)}</span></>}</div>;
}

/** front: what this page and the record in front of it know of each other (front.js): the songs' player, the settings as they stand, how far the loading is */
export default function Shell({ front }) {
  useTitle('REDLINE · Arcade · Anuraag Dash');
  const { wait, songs, side } = useSyncExternalStore(front.on, front.get), [kept, setKept] = useState(() => front.get().cfg), cfg = useMemo(() => lined(kept), [kept]), world = !!kept.line?.on; /* kept: what you have picked. cfg: what the game drives with, the same thing but in the other world of the lobby (line.js) */ // wait: the record stands before everything (components/Deck.jsx, put there by pages/Play.jsx); the lamps come after it, for whoever goes to the garage early. side: the same record, to stay at
  const [phase, setPhase] = useState('garage'); // garage | race | end
  const [paused, setPaused] = useState(false);
  const [more, setMore] = useState(false);
  const [ready, setReady] = useState(false), [laying, setLaying] = useState(false), [stocked, setStocked] = useState(false), [want, setWant] = useState(false), [off, setOff] = useState(false), bar = useRef(null), lamps = useRef(null); // off: there is no picture and none is coming, the canvas says why (GameCanvas.jsx). want: Drive was pressed before the city stood. lamps: the start lights to play with meanwhile (Wait.jsx)
  const [toast, setToast] = useState(null), [anew, setAnew] = useState(false); // anew: R is being held, and a race is about to start afresh
  const [take, setTake] = useState(null) /* the scene of a takedown (takedown.js) */, takeT = useRef(0);
  const [count, setCount] = useState(0), gauge = useRef(null), [intro, setIntro] = useState(null); // gauge: the needle beside the lights. intro: whose car the opening is looking at
  const [pads, setPads] = useState(false); // a gamepad is what is in your hands
  const [how, setHow] = useState(-1), [fightHint, setFightHint] = useState(false), firstFight = useRef(0), [left, setLeft] = useState(''); // fightHint: the one line of a first street fight. left: the car that had to stay in the garage for it
  const [final, setFinal] = useState(null);
  const [duel, setDuel] = useState(null), ask = useRef(null), chart = useRef(null), ticked = useRef(null); // free drive, one against one: what duel.js says, taken down whenever it changes. chart = the map in the pause screen
  const [shown, setShown] = useState(false), [home1, setHome1] = useState(null); // home1: through the gate and out in the real city (way-out.js), { e: how the race ended, word: it may be written }
  const [nab, setNab] = useState(null); // an arrest: from the first picture of the cut scene until you go on (BustedCard.jsx)
  const [noYT, setNoYT] = useState(front.gone), [song, setSong] = useState(null), yt = !!songs && !noYT && onYT(cfg); // noYT: when YouTube last did not answer. Our own tracks fill in, the choice stays, and the next start asks again
  const [coat, setCoat] = useState(false), [side1, setSide1] = useState(null), [fresh, setFresh] = useState(() => !getBestBy('rl:custom')); // coat: Customise is open. side1: which side of the car its tab is about. fresh: nobody has opened it yet
  const [bench, setBench] = useState(false), dials = useRef(null);
  useEffect(() => { setBench(false); setCoat(false); }, [phase]);
  const [unlocks, setUnlocks] = useState(() => getBestBy('rl:unlocks') || {});
  const [touch] = useState(coarse);
  const [stale] = useState(oldTimes); // lap times from before the cars had real figures: said once, in the garage, to whoever has some
  const [panel, setPanel] = useState(null), sideBtn = useRef(null); // panel: 'map' | 'garage' | 'photo' over the road, 'map' | 'races' | 'photo' in the garage
  useEffect(() => { for (const row of document.querySelectorAll('.rl-panel .rl-cars, .rl-stop :is(.rl-cars, .rl-paints, .rl-wraps > div)')) { const b = row.querySelector('[aria-checked="true"]'); if (!b || row.scrollWidth <= row.clientWidth) continue; const r = row.getBoundingClientRect(), q = b.getBoundingClientRect(); row.scrollTo({ left: row.scrollLeft + q.left - r.left - (r.width - q.width) / 2, behavior: ready ? 'smooth' : 'auto' }); } }, [cfg.car, phase, panel]); // eslint-disable-line react-hooks/exhaustive-deps -- a phone has them in one row to swipe: the one you have is in view
  const diary = useMemo(createDiary, []); useEffect(() => { if (live.current.phase !== 'race') diary.open(isReal(cfg)); }, [diary, cfg.stats]); // eslint-disable-line react-hooks/exhaustive-deps -- its own speeds to beat on each of the two
  const game = useRef(null), hud = useRef(null), pad = useRef(null), toastT = useRef(0), shownT = useRef(0), live = useRef({}), rootRef = useRef(null), mainBtn = useRef(null), [keys] = useState(() => fingers(KEYS)), broke = useRef(false), [from0, setFrom0] = useState(''); // keys: which are down. broke: the graphics card was reset in the middle of a drive. from0: where the photo mode goes back to, '' = the road
  live.current = { world, cfg, phase, coat, paused, how, final, shown, unlocks, panel, yt, songs, duel, nab, intro: !!intro, pads, from: live.current.from || '', shut: !ready || laying || want, off };
  const eng = useCallback(() => game.current?.engine, []), raceNow = useCallback(() => game.current?.engine?.state(), []), phaseNow = () => live.current.phase, [looksAll] = useState(() => /[?&]looks=all/.test(window.location.hash));
  /** the pad in the other lobby: up and down through the column, and the bumpers along the colours */
  const walk1 = (d) => { const l = [...document.querySelectorAll('.rlv-col button:not([tabindex="-1"]), .rlv-sw')], i = l.indexOf(document.activeElement); l[i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length]?.focus(); }, change = (d) => { const e = ['.rlv-places', '.rlv-rules'].find((q) => document.activeElement?.closest?.(q)) || '.rlv-six', r = [...document.querySelectorAll(`${e} [role=radio]`)], i = r.findIndex((b) => b.getAttribute('aria-checked') === 'true'); r[(i + d + r.length) % r.length]?.click(); };
  const input = useCallback(() => eng()?.input, []);
  const grip = useCallback(() => keys.grip(input()), [input, keys]);
  useEffect(() => crowd(rootRef.current), []);

  const update = useCallback((patch) => setKept((c) => { const next = merge(c, patch); setRaceConfig(next); return next; }), []);
  const [book, setBook] = useState(0), engineCfg = useMemo(() => ({ light: null, ...told(cfg, touch, yt, song), ...(world && !yt ? { music: false } : null) }), [cfg, touch, yt, song, book]); // eslint-disable-line react-hooks/exhaustive-deps -- book: a page of the season has been written, what is on the bike may have changed
  const shutLine = useCallback(() => { setMore(false); setBench(false); setCoat(false); setPanel(null); live.current.panel = null; }, []), switched = useRef(world), gave = useRef(null);
  const other = useLine({ kept, set: useCallback((next) => { setRaceConfig(next); setKept(next); }, []), eng, front, shut: !ready || laying || want || off || phase !== 'garage', calm: cfg.effects === 'reduced' || (typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), close: shutLine });
  live.current.acting = other.acting; live.current.swapped = other.swapped; live.current.flying = other.flying; // after it is there: read above, it stopped the whole page
  useEffect(() => { if (!ready) return; const g = eng(); if (!g) return; if (home1 && phaseNow() !== 'garage') { if (gave.current?.[1] !== engineCfg) { gave.current = [g, engineCfg]; g.riding(engineCfg); } return; } /* he rides home: no race may be put back under him */ const away = phaseNow() === 'garage' && mapOf(engineCfg.map) !== mapOf(g.mapId()), wait = away && (switched.current === world || g.waitFor(engineCfg.map, !kept.line.on)); /* the place is kept: both change in the black, in one picture */ if (wait && switched.current !== world) g.configure({ ...engineCfg, map: g.mapId(), mode: 'roam', route: null, start: null }, true); /* else the machine first, the other map when the change is over */ if (wait && other.acting) return; switched.current = world; if (!away && gave.current?.[0] === g && gave.current[1] === engineCfg) return; /* the change is over, and nothing is new */ gave.current = [g, engineCfg]; g.configure(engineCfg, phaseNow() === 'garage'); }, [engineCfg, ready, other.acting]); // eslint-disable-line react-hooks/exhaustive-deps
  const outs = useReveal({ due: ready && !!world && phase === 'garage' && !other.acting && !laying && !want && !off && !panel && due(getBestBy(WON)), eng, calm: cfg.effects === 'reduced' || (typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), begun: () => { shutLine(); setBestBy(WON, { ...getBestBy(WON), seen: 1 }); }, done: () => update({ line: { ...kept.line, white: true } }) }); // both are won: what stands under the cloth comes out, once (useReveal.js)
  useEffect(() => { const g = eng(); if (g) g.fx.wins = undercloth(getBestBy(WON), kept.line); }, [ready, phase, world, other.acting, outs, kept.line]); // eslint-disable-line react-hooks/exhaustive-deps

  // where the car sits beside the panels
  const compose = useCallback(() => {
    const g = eng(); if (!g) return; const w = window.innerWidth, h = window.innerHeight, tall = w / h < 0.9, { phase: p } = live.current;
    g.fx.road = !coarse() || !window.matchMedia(PHONE).matches ? 0 : tall && h < 640 ? 0.08 : 0.04; // on a phone the road lies a little higher in the picture: the thumbs have the lower end
    if (live.current.nab) g.frame(tall ? { x: 0, y: 0.24, zoom: 1 } : { x: 0.17, y: 0.02, zoom: 1 });
    else if (p === 'garage' || live.current.panel === 'garage') g.frame(side1 && live.current.coat ? { ...lensFor(w, h), ...(tall ? { y: 0.23, zoom: 1.42 } : h < 480 ? null : { y: 0.02, zoom: 1.12 }), ...LOOK_AT[side1] } : lensFor(w, h)); // the still behind the menu is made with the same lens (still.js)
    else g.frame(tall ? { x: 0, y: 0.27, zoom: 1.15 } : { x: -0.21, y: 0, zoom: 1.1 });
  }, [side1, coat]);
  useEffect(() => { compose(); window.addEventListener('resize', compose); return () => window.removeEventListener('resize', compose); }, [compose, phase, ready, panel, !!nab]);

  live.current.throwIt = other.throwIt;
  const lit = world || (phase !== 'garage' && /[?&]light=/.test(window.location.hash)); // a race of light, from its lobby or straight from the address (engine.js, askedFor): it has a display of its own
  useNear(rootRef, lit && phase === 'race');
  const face = useMemo(() => createBanner(() => rootRef.current), []), tune0 = useRef(''); tune0.current = cfg.music ? (yt ? song?.name : cfg.track) || '' : ''; // face: on a phone, what stands under the top edge
  /** one line for the player. On a phone it waits, for four seconds at most, while a bend or the police have the place */
  const say = useCallback((text, sub = '', tone = '', ms = 1900) => {
    clearTimeout(toastT.current); const last = performance.now() + 4000, show = () => { setToast({ text, sub, tone, k: Date.now() + Math.random() }); toastT.current = setTimeout(() => setToast(null), ms); };
    const wait = () => { if (performance.now() < last && face.busy()) toastT.current = setTimeout(wait, 150); else show(); }; if (touch && !/flag/.test(tone) && window.matchMedia(PHONE).matches) wait(); else show();
  }, [face, touch]);

  const tilt = useTilt({ touch, want: !!cfg.tilt, driving: phase === 'race' && !paused && !panel && !final && !nab, input, onWant: (v) => update({ tilt: v }) });

  // ---------------------------------------------------------------- the end of a run: what happened, what is new
  const ahead = useRef(null); // the season: the road that comes after the one you have just come through on; the garage puts you there
  const settle = useCallback((e) => {
    if (e.light) { // the race of light: no record, prize or count of the ordinary game moves. light.js, LIGHTS: e.light is the one it was
      const H = eng()?.state()?.light?.hard; if (e.pos === 1) setBestBy(WON, win(getBestBy(WON), e.light.id, !!H)); // kept for good: the two lines beside the cover in its lobby
      const E = ENDS[e.pos === 1 ? 'win' : e.pos === e.field ? 'last' : 'podium'], by = e.standings.find((s) => s.home && !s.you), gap = by ? Math.max(0.1, Math.abs(e.time - by.home)).toFixed(1) : ''; setFinal({ ...e, cuts: H?.cuts || 0, way: e.light, his: 0, rec: null, plan: null, k: e.pos === 1 ? 'win' : 'podium', best: 0, prev: null, isBest: false, splitsOf: null, news: [], slow: false, seen: 0, chainBest: 0, title: E.title.replace('{pos}', NTH[e.pos]), line: (e.reason === 'out' ? HOME.out : e.pos === 1 ? (gap && gap < 60 ? HOME.win : HOME.alone) : HOME.lose).replace('{gap}', `${gap} s`).replace('{who}', by ? cap(by.name) : '') }); return;
    }
    const bill = e.mode === 'brawl' && e.route ? bookIn(e) : null; if (bill) { setBook((n) => n + 1); ahead.current = bill.passed ? bill.next : null; if (arrest.current && e.reason === 'busted') arrest.current.note = `Fine ${yen(bill.fine)}${bill.repair ? `, repairs ${yen(bill.repair)}` : ''}. You have ${yen(bill.total)}.`; }
    const { cfg: c, unlocks: u } = live.current, news = [], key = keyFor('lap', c), ghostKey = keyFor('ghost2', c), R = raceOf(c), plan = R && !R.full ? planOf(R) : null, way = plan ? R : null, prev = getBestBy(key) || null;
    const quickest = (ok) => e.laps.reduce((b, t, i) => (ok(i) && (b < 0 || t < e.laps[b]) ? i : b), -1), lapI = quickest(() => true), fairI = quickest((i) => !e.slowed[i]); // a lap with slow time in it is no record and no ghost
    const best = e.laps[lapI] || 0, fair = e.laps[fairI] || 0, splits = e.splits[lapI] || null, sat = e.mode === 'race' || e.mode === 'trial', isNew = !!(sat && fair && (!prev || fair < prev.t)), isBest = isNew && fairI === lapI;
    if (isNew) setBestBy(key, { t: fair, splits: e.splits[fairI] });
    if (sat && fair && e.rec) { const g = getBestBy(ghostKey) || null; if (!g || fair < g.t) setBestBy(ghostKey, { t: fair, rec: e.rec }); } // ghost2: rolling start, race laps too
    const rec = e.mode === 'race' && e.reason === 'finish' ? record(R, c, e) : null; if (e.mode === 'race' && e.reason === 'finish') { setBestBy('rl:raced', (getBestBy('rl:raced') || 0) + 1); setBestBy('rl:form', Math.round((eng()?.sim.minds.form || 0) * 1000) / 1000); } // your first few races are a shade kinder
    const seen = new Set(getBestBy('rl:files') || []); e.found.forEach((i) => seen.add(i)); if (e.found.length) setBestBy('rl:files', [...seen]);
    const nu = { ...u }; if (e.reason === 'finish' && e.mode === 'race' && e.pos === 1 && !u.win) { nu.win = 1; news.push(prize('win')); } const lone = e.mode === 'brawl' ? lastEnd(e) : null; if (lone?.won && !u.last) { nu.last = 1; news.push(prize('last')); } for (const k of earned(diary.get(), [...seen], u)) { nu[k] = 1; news.push(prize(k)); }
    if (news.length) { setBestBy('rl:unlocks', nu); setUnlocks(nu); }
    const k = e.reason === 'wreck' ? 'wreck' : e.reason === 'busted' ? 'busted' : e.reason === 'files' ? 'files' : e.reason === 'park' ? 'park' : e.mode === 'zen' ? 'zen' : e.mode === 'trial' ? (isBest && prev ? 'trialBest' : 'trial') : e.pos === 1 ? 'win' : e.pos === e.field && e.field > 2 ? 'last' : 'podium';
    const other = e.standings.find((s) => s.home && !s.you), apart = other && e.time ? Math.max(0.1, Math.abs(e.time - other.home)) : 0, E = ENDS[k]; // the winner, or whoever came second to you
    const line = k === 'win' ? (apart && apart < 60 ? E.line : E.alone) : k === 'podium' && !(apart && apart < 3) ? E.far : E.files && e.found.length ? `${E.line} ${E.files}` : E.line;
    const m = c.units !== 'mph', his = e.duel && e.standings.find((q) => !q.you)?.home, G = way && e.reason === 'finish' && e.mode === 'race' && (way.kind === 'duel' ? e.duel : ENDS[way.kind]), next = G && G.win && e.standings[Math.max(0, e.pos - 2)], X = ENDS.duel; // a duel, a top speed and a drift are told in their own words
    const told = !G ? null : way.kind === 'duel' ? { title: (e.pos === 1 ? X.won : X.lost).replace('{who}', cap(G.who)), line: (G.late ? X.late : X.line[e.pos === 1 ? 0 : 1]).replace('{who}', cap(G.who)).replace('{gap}', `${Math.max(0.01, Math.abs(e.time - his)).toFixed(2)} s`) } : { title: E.title.replace('{pos}', NTH[e.pos]), line: (e.pos === 1 ? G.win : G.lose).replace('{v}', figure(way.kind, e.value, m)).replace('{who}', cap(next.name)).replace('{m}', figure(way.kind, next.value, m)) };
    setFinal({ ...e, way, his, rec, plan, k: told && way.kind === 'duel' && e.pos > 1 ? 'podium' : k, best, prev, isBest, splitsOf: splits, news, slow: !!(sat && !(way && !way.loop) && e.slowed[lapI] && (!prev || best < prev.t)), seen: seen.size, title: E.title.replace('{pos}', NTH[e.pos]), line: line.replace('{gap}', `${apart.toFixed(1)} s`).replace('{who}', other ? cap(other.name) : ''), ...told, ...(bill ? { bill, ...bill.said } : null), ...(lone ? lone.said : null) });
  }, [diary]);
  /** a goal of free drive reached: the paint is yours at once, and you hear about it when the last message has been read */
  const reward = useCallback(() => {
    const u = live.current.unlocks, now = earned(diary.get(), getBestBy('rl:files') || [], u); if (!now.length) return; const nu = { ...u }; for (const k of now) nu[k] = 1;
    live.current.unlocks = nu; setBestBy('rl:unlocks', nu); setUnlocks(nu); setTimeout(() => { if (live.current.phase === 'race') say(fill(ROAM.paint[0], { name: now.map((k) => `${paintOf(k).name}${wrapOf(k) ? `, and the ${wrapOf(k).name} livery` : ''}`).join(', ') }), ROAM.paint[1], 'good', 3200); }, 2500);
  }, [diary, say]);

  const onEvent = useCallback((e) => {
    const L = live.current;
    if (e.type === 'complete' || e.type === 'over') policeNews(e, say);
    switch (e.type) {
      case 'laying': setLaying(e.on); break;
      case 'through': setHome1((h) => ({ e: h?.e || L.final, word: e.word })); setFinal(null); setToast(null); break; // no card and no end: he rides on
      case 'context-lost': { // the card was reset, or a phone took it away while you were elsewhere. The canvas builds itself again (GameCanvas.jsx) and knows nothing of your drive: that starts again by itself, at a pause. A free drive from the same spot, a race from its grid
        const race = L.phase === 'race' && !L.final; if (race) keep(); if (!race && L.panel !== 'photo') { if (L.phase !== 'race') break; }
        setPanel(null); live.current.panel = null; if (L.phase === 'garage') break; clearTimeout(shownT.current); setNab(null); live.current.nab = null; setFinal(null); setHome1(null); setShown(false); setDuel(null); setIntro(null); live.current.intro = false; setCount(0); setHow(-1); setToast(null); setMore(false); setPaused(false); live.current.paused = false;
        setPhase('garage'); live.current.phase = 'garage'; setReady(false); setStocked(false); broke.current = race; setWant(race); break;
      }
      case 'stocked': setStocked(true); break;
      case 'count': setCount(e.n); break;
      case 'intro': setIntro(e.i < 0 ? null : e); live.current.intro = e.i >= 0; break;
      case 'go': if (L.cfg.mode !== 'roam') tilt.straight(); setCount(-1); setTimeout(() => setCount((c) => (c < 0 ? 0 : c)), 700); if (e.launch) say(e.launch === 'perfect' ? 'Perfect start' : 'Good start', '', 'good'); else if (e.duel) break; else if (e.fault) say(e.fault === 'spin' ? 'Wheelspin' : 'Slow start', e.fault === 'spin' ? 'Hold fewer revs next time' : 'Hold more revs next time', 'slow', 1700); if (!getBestBy('rl:learned')) setHow(0); break;
      case 'launch': say(e.launch === 'perfect' ? 'Perfect start' : 'Good start', '', 'good'); break;
      case 'casefile': { if (L.cfg.mode === 'roam') { diary.save(eng()?.state(), eng()?.mapId()); setBestBy('rl:files', [...new Set([...(getBestBy('rl:files') || []), e.idx])]); reward(); } const p = projects[e.idx]; if (p) { addDecrypted(p.slug); if (!L.duel || L.duel.result) /* never over the gate of a head to head: the sound and the count say it */ say(p.title, e.n >= 10 ? (L.cfg.mode === 'roam' ? ROAM.allFiles : STORY.fileLast) : STORY.fileOpen.replace('{n}', e.n), 'file', 2400); } break; }
      case 'photo': if (!L.nab) photo(); break;
      case 'garage': if (L.phase === 'race' && !L.panel) { keep(); setToast(null); eng()?.setView('showroom'); eng()?.uiSound('ui'); setPanel('garage'); live.current.panel = 'garage'; } break;
      case 'race-found': diary.save(eng()?.state(), eng()?.mapId()); if (!L.duel) say(fill(ROAM.found[0], { name: e.name }), ROAM.found[1], 'good', 2600); break;
      case 'gate': if (L.phase === 'race' && !L.panel) { const at = keep(); eng()?.uiSound('ui'); origin.current = at || { map: eng().mapId(), s: 0, flip: false }; begin({ mode: 'race', map: eng().mapId(), route: e.id }, true); } break;
      case 'arrive': diary.save(); setKept((c) => { if (c.line?.on) return c; const next = { ...c, map: e.map, start: null }; setRaceConfig(next); return next; }); break;
      case 'duel-offer': case 'duel-on': { const S = eng()?.state(); if (S?.duel) { setToast(null); setDuel({ ...S.duel, marks: S.marks.duels }); } break; }
      case 'duel-home': say(fill(DUEL.soon[0], { who: cap(e.who) }), fill(DUEL.soon[1], { n: LATE }), 'slow', 2400); break;
      case 'duel-end': diary.save(eng()?.state(), eng()?.mapId()); setCount(0); setToast(null); setDuel({ ...eng().state().duel }); reward(); break;
      case 'duel-off': setDuel(null); setCount(0); if (e.live) say(DUEL.off, '', '', 1600); break;
      case 'pad-no': if (L.world && L.phase === 'garage') { walk1(1); break; } if (L.coat) { dressed1('down'); break; } if (L.nab) break; if (L.paused && !L.panel) { step(1); break; } if (L.duel && !L.panel) refuse(); else photo(); break; // down on the cross: no to a race, and otherwise a photo
      case 'zone': case 'camera': case 'out': diary.save(eng()?.state(), eng()?.mapId()); roamNews(e, say, { metric: L.cfg.units !== 'mph' }); reward(); break;
      case 'heading': roamNews(e, say, { chased: eng()?.state().heat > 0 }); break;
      case 'pad-map': if (!L.nab && L.cfg.mode === 'roam' && (L.phase === 'race' || L.phase === 'garage')) toggleMap(); break;
      case 'nabbed': arrest.current = { ...e.report, first: e.text ? { who: e.who, text: e.text } : null, second: null, stamped: false }; break;
      case 'hush': setNab((n) => n && { ...n, first: null }); break; // the radio has said its piece
      case 'officer': setNab((n) => n && { ...n, second: { who: e.who, text: e.text } }); break;
      case 'stamp': setNab((n) => n && { ...n, stamped: true }); break;
      case 'police': case 'heat': case 'takedown': case 'block-near': case 'escaped': case 'safe': case 'safe-shut': policeNews(e, say); break;
      case 'taunt': hud.current?.hear(e); break;
      case 'blow': if (e.by === 'YOU' && firstFight.current) { firstFight.current = 0; setBestBy('rl:fought', 1); setFightHint(false); } break;
      case 'scene': clearTimeout(takeT.current); if (e.on) { clearTimeout(toastT.current); setToast(null); setTake({ ...credits(e, L.cfg.units !== 'mph'), k: Date.now() }); } else { setTake((q) => q && { ...q, off: true }); takeT.current = setTimeout(() => setTake(null), 320); } break;
      case 'floored': case 'fell': case 'snatch': case 'broke': case 'sirens': case 'unit': case 'arrest': case 'mount': { if (e.type === 'floored') hud.current?.quiet(e.who); if (e.who === 'YOU' && e.type !== 'mount') { fell.current = performance.now(); setToast(null); } if (e.scene) break; /* the scene says it */ if (e.type === 'floored' && e.by === 'YOU') { clearTimeout(takeT.current); setTake({ ...credits(e, L.cfg.units !== 'mph'), small: true, k: Date.now() }); takeT.current = setTimeout(() => { setTake((q) => q && { ...q, off: true }); takeT.current = setTimeout(() => setTake(null), 260); }, 1500); break; } const m = fightNews(e, { bike: eng()?.state().hp }); if (m) say(...m); break; }
      case 'overtake': if (L.cfg.mode === 'roam' || L.cfg.mode === 'brawl' /* the number itself says it, there it goes to and fro */ || raceOf(L.cfg)?.kind === 'duel') break; /* the line across the top says it */ say(`${NTH[e.pos]} place`, e.who ? `Past ${cap(e.who)}` : '', 'good', 1500); break;
      case 'overtaken': if (L.cfg.mode === 'roam' || L.cfg.mode === 'brawl' || raceOf(L.cfg)?.kind === 'duel') break; say(`${NTH[e.pos]} place`, e.who ? `${cap(e.who)} got by` : '', '', 1500); break;
      case 'mistake': say(STORY.mistake.replace('{who}', cap(e.who)), 'Go now', 'good', 1500); break;
      case 'drift-end': if (L.cfg.mode !== 'brawl' && e.t > 1.4 && !eng()?.state().chain) say(`${e.t.toFixed(1)} s drift`, '', '', 1100); break;
      case 'nearmiss': break;
      case 'wheelie': if (e.t > 0.8) { const was = getBestBy(isReal(L.cfg) ? 'rl:wheelie:real' : 'rl:wheelie') || 0, best = e.t > was; if (best) setBestBy(isReal(L.cfg) ? 'rl:wheelie:real' : 'rl:wheelie', Math.round(e.t * 10) / 10); say(`Wheelie ${e.t.toFixed(1)} s`, best && was ? 'Your best yet' : was ? `Best ${was.toFixed(1)} s` : '', best ? 'good' : '', 1500); } break;
      case 'wheelie-far': say('Too far back', coarse() ? 'Touch Brake' : 'Touch the brake', 'slow', 1000); break;
      case 'lap': say(e.final ? 'Final lap' : `Lap ${e.lap}`, clock(e.t), '', 2400); break;
      case 'split': { if (e.last) break; const b = getBestBy(keyFor('lap', L.cfg)); if (b?.splits && L.cfg.mode !== 'zen' && L.cfg.mode !== 'free') { const d = e.t - b.splits[e.i]; say(delta(d), cap(e.name), d < 0 ? 'good' : 'slow', 1700); } break; }
      case 'complete': case 'over': setHow(-1); settle(e); if (e.reason === 'finish') { const R = raceOf(L.cfg), D = e.duel; say(D ? (e.pos === 1 ? 'You won' : `${cap(D.who)} won`) : racy(e.mode) ? `${NTH[e.pos]} place` : 'Finish', e.value && R ? figure(R.kind, e.value, L.cfg.units !== 'mph') : clock(e.time), `flag ${e.pos === 1 || !D ? 'good' : 'slow'}`, 2400); } break;
      case 'outro': setToast(null); if (e.kind === 'busted' && arrest.current) { setNab(arrest.current); live.current.nab = arrest.current; if (!e.free) setPhase('end'); break; } setPhase('end'); clearTimeout(shownT.current); shownT.current = setTimeout(() => setShown(true), e.kind === 'win' || L.cfg.mode === 'zen' ? 2200 : 700); break; // the sun comes up in silence first
      case 'pad-start': if (L.coat) { dressed1('close'); break; } if (L.nab) nabKey(true); else if (L.panel) drop(); else if (L.phase === 'race') togglePause(); else begin(); break;
      case 'pad-up': if (L.world && L.phase === 'garage') { walk1(-1); break; } if (L.coat) { dressed1('up'); break; } if (L.paused && !L.panel) step(-1); break;
      case 'pad-b': if (L.coat) { dressed1('close'); break; } if (L.panel) drop(); else if (L.paused) togglePause(false); break;
      case 'pad-a': if (L.coat) { dressed1('close'); break; } if (L.nab) { nabKey(true); break; } if (L.paused && !L.panel) { step(0); break; } if (L.panel) break; skip(); if (L.world && L.phase === 'garage' && document.activeElement?.closest?.('.rlv-col, .rlv-slit, .rlv-sw')) { document.activeElement.click(); break; } if (L.phase === 'garage' || (L.phase === 'end' && L.shown)) begin(); break;
      case 'pad-lb': case 'pad-rb': if (L.coat) { dressed1(e.type === 'pad-rb' ? 'next' : 'back'); break; } if (L.world && L.phase === 'garage') { change(e.type === 'pad-rb' ? 1 : -1); break; } if ((L.phase === 'garage' && !L.panel) || L.panel === 'garage') { update({ wrap: nextWrap(L.cfg.wrap || '', e.type === 'pad-rb' ? 1 : -1, L.unlocks) }); eng()?.uiSound('ui'); } break; // the bumpers walk along the liveries
      case 'pad-cam': if (L.phase === 'garage' && !L.panel && !L.coat) { live.current.throwIt(); break; } if (L.nab) nabKey(false); else if (L.phase === 'race' && !L.paused) nextCam(); break;
      case 'chain-lost': if (L.cfg.mode !== 'brawl' && e.pts > 200) say(e.links ? 'Chain lost' : 'Drift lost', `${Math.round(e.pts).toLocaleString('en-US')} points gone`, 'slow', 1200); break;
      case 'shift': if (L.cfg.gears === 'manual' && e.up && e.grade === 'perfect') say('Perfect shift', '', 'good', 650); break;
      case 'recover': say(ROAM.recover, '', '', 1200); break;
      case 'chain': if (L.cfg.mode !== 'brawl' /* nobody counts points in a fight */ && e.pts && (e.mult > 1 || !e.links)) say(`+${Math.round(e.pts).toLocaleString('en-US')}`, `${e.links ? 'Chain' : 'Drift'} ×${e.mult}`, 'good', 1300); break;
      default:
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [say, settle, reward, diary]);

  // ---------------------------------------------------------------- learn by doing: one line at a time, gone the moment you do it
  const fell = useRef(-1e9), lies = useRef(false), told1 = useRef(false), told2 = useRef(false), lesson = useRef({ i: -1, t: 0, last: 0 });
  const onTick = useCallback((t) => {
    if (!!t.pad !== live.current.pads) { live.current.pads = !!t.pad; setPads(!!t.pad); }
    rootRef.current?.classList.toggle('rl--hid', t.police?.house?.phase === 'held'); rootRef.current?.classList.toggle('rl--seat', t.cam === 'cockpit'); rootRef.current?.classList.toggle('rl--led', !!t.police?.house); if (touch) face.tick(performance.now(), tune0.current); hud.current?.tick(t); dials.current?.tick(t); pad.current?.tick(t); ask.current?.tick(t); chart.current?.tick(t); ticked.current = t; if (t.count > 0 && gauge.current) { const g = gauge.current, v = Math.min(1, t.revs || 0); g.style.setProperty('--rev', v.toFixed(3)); g.classList.toggle('in', v >= LAUNCH.perfect[0] && v <= LAUNCH.perfect[1]); }
    { const down = !!t.brawl?.run; if (down && !lies.current && performance.now() - fell.current > 250) { clearTimeout(toastT.current); setToast(null); } lies.current = down; } /* off the bike: whatever was still being said is over, unless it says who did it */
    if (t.calm > 0.98 && !told1.current && t.time > 8 && !(t.brawl && (t.brawl.foe || t.brawl.run || t.brawl.draw)) /* not in the middle of a fight */) { told1.current = true; if (!getBestBy('rl:slowed')) { setBestBy('rl:slowed', 1); say(t.pad ? PAD.slow(live.current.cfg.gears === 'manual' || live.current.cfg.mode === 'brawl') : touch ? 'Hold Slow to slow time' : 'Hold V to slow time', 'Clean and close driving fills it', 'good', 3200); } }
    if (!told2.current && (t.drift > 0.25 || (t.time > 14 && t.kmh > 70 && live.current.how < 0 && !t.duel && !t.police?.house && !CARS[live.current.cfg.car]?.bike))) { told2.current = true; if (!getBestBy('rl:slide')) { setBestBy('rl:slide', 1); if (!(t.drift > 0.25)) say(SLIDE.text, SLIDE[t.pad ? 'pad' : touch ? 'touch' : 'keys'], '', 3600); } } // the tyres hold until you ask: said once, and not to somebody who has found out
    if (firstFight.current === 1 && t.brawl && t.time > 3.4) { firstFight.current = 2; setFightHint(true); } else if (firstFight.current === 2 && t.time > 16) { firstFight.current = 0; setFightHint(false); } // once, and gone with the first blow that lands
    if (live.current.duel && !t.duel) setDuel(null); if (t.roam && diary.note(t)) reward();
    const { how: i, phase: p, duel: D } = live.current, L = lesson.current; if (D || t.police?.house) { L.last = performance.now(); L.born = L.last; return; } /* one thing at a time */ if (p !== 'race' || i < 0) { L.i = -1; return; }
    const now = performance.now(); if (L.i !== i) { L.i = i; L.t = 0; L.born = now; } const dt = Math.min(0.1, (now - (L.last || now)) / 1000); L.last = now;
    const I = eng()?.sim.input; if (!I) return; const id = HOW[i].id, on = id === 'steer' ? I.left || I.right || Math.abs(I.axis) > 0.3 : id === 'brake' ? I.down || I.brake > 0.3 : id === 'drift' ? t.drift > 0.25 : t.boosting;
    if (on) L.t += dt; if (L.t > (id === 'steer' ? 0.6 : 0.2) || now - L.born > 15000) { const n = i + 1; if (n >= HOW.length) { setHow(-1); setBestBy('rl:learned', 1); if (t.pad) say(...PAD.bye, '', 3600); else if (!coarse()) say('Tab changes the view', 'N skips to the next track', '', 3600); } else setHow(n); live.current.how = n >= HOW.length ? -1 : n; }
  }, [diary, reward, say, touch, face]);

  // ---------------------------------------------------------------- where you sit, and what is on the radio
  // ---- just playing records: the deck over the garage (pages/Play.jsx), with the same player. Meanwhile nothing is drawn behind it, and the garage is as it was afterwards
  const records = useCallback((on, last) => {
    const g = eng(), c = live.current.cfg; if (on) { setMore(false); setBench(false); setCoat(false); front.tracks = !!g?.radio?.playing(); g?.sound?.musicStop(); return; }
    if (g?.isPaused()) g.resume(); if (c.music && c.radio === 'synth' && (last === 'beat' || front.tracks)) g?.tune('play'); /* our own tracks go on: they had stopped for the deck, or take over from its beat */ if (front.keyed) requestAnimationFrame(() => sideBtn.current?.focus({ preventScroll: true })); /* opened with a hand, no button holds the keys: Enter goes on meaning Drive */
  }, [front]);
  useEffect(() => { if (side && ready && stocked && !laying) eng()?.pause(); }, [side, ready, stocked, laying]); // not before the streets are in: they go on coming behind the deck
  useEffect(() => front.join({ update, records, picked: () => setNoYT(0), gone: () => { setNoYT(performance.now()); if (live.current.phase === 'race') say('YouTube is not answering', live.current.world ? 'M asks it again' : 'Our own tracks play instead', '', 3200); } }), [front, say, update, records]);
  useEffect(() => { front.set({ cfg: kept }); }, [front, kept]); useEffect(() => { front.set({ ready, off }); }, [front, ready, off]);
  useEffect(() => { if (!songs) return undefined; const hear = () => setSong((was) => { const name = songs.song().name, state = songs.state(); return was && was.name === name && was.state === state ? was : { name, state }; }); hear(); return songs.on(hear); }, [songs]);
  useEffect(() => { front.use(cfg); }, [front, songs, cfg.radio, cfg.radioLink, cfg.artist]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { songs?.volume(cfg.volume); }, [songs, cfg.volume]);
  // In the other world its songs play, always, unless they were paused in there. The page may open in it, or the browser may want a hand on the page first: it is asked at once, and again with every touch until it is heard
  useEffect(() => {
    if (!songs || !world || !cfg.music || side) return undefined; let last = -1e9; const ask = () => { if (songs.wanted() || performance.now() - last < 1500) return; last = performance.now(); setNoYT(0); songs.play(); };
    const hand = (e) => { if (e.isTrusted === false || ['KeyM', 'KeyN'].includes(e.code) || e.target?.closest?.('.rlv-slit, .rl-tube, .rlv-sw')) return; ask(); };
    const t = setTimeout(ask, 400); for (const e of ['pointerup', 'keydown']) window.addEventListener(e, hand); return () => { clearTimeout(t); for (const e of ['pointerup', 'keydown']) window.removeEventListener(e, hand); };
  }, [songs, world, cfg.music, side]);
  useEffect(() => { if (!songs) return; if (!yt || !cfg.music) { if (songs.wanted()) songs.pause(); } else if (live.current.phase === 'race' && !songs.wanted()) songs.play(); }, [songs, yt, cfg.music]);
  const dressed1 = (w) => window.dispatchEvent(new CustomEvent('rl-custom', { detail: w })); // the pad, while Customise is open
  const fixUp = useCallback(() => { const bike = !!CARS[live.current.cfg.car]?.bike; if (eng()?.fix()) say(bike ? 'Bike as new' : 'Car as new', '', 'good', 900); }, [say]);
  const artist = useCallback((d = 1) => { if (live.current.world) return; const s = live.current.songs, id = nextList(live.current.yt ? s?.list().id : '', d); front.pick(id); say(nameOf(id), '', '', 1100); }, [front, say]); // the radio, on to the next artist or playlist
  const nextCam = useCallback(() => { const c = eng()?.cycleCam(); if (!c) return; update({ cam: c }); say(VIEWS[c], '', '', 900); }, [say, update]);
  const setRadio = useCallback((patch, quiet) => { const c = live.current.cfg; if (quiet && c.track === patch.track) return; if (patch.radio && onYT(c)) patch = { music: true }; /* they only fill in */ update(patch); }, [update]);
  // ---------------------------------------------------------------- flow
  /** free drive: what you did and where you are, written down. Hands back the place, because the settings only have it after the next draw */
  const keep = useCallback(() => {
    if (live.current.world || /[?&]light=/.test(window.location.hash)) return null; // where you were is a thing of the ordinary garage
    const g = eng(), { cfg: c, phase: p } = live.current; if (!g || c.mode !== 'roam' || p !== 'race') return; const S = g.state(); if (!S.roam) return;
    diary.save(S, g.mapId()); const start = { map: g.mapId(), s: ((S.d % main.L) + main.L) % main.L, flip: !!main.twin }; setKept((q) => { const next = { ...q, map: start.map, start }; setRaceConfig(next); return next; }); return start;
  }, [diary]);
  const early = useRef(false), again = useRef(null), arrest = useRef(null), origin = useRef(null); // the place on the road where you stopped at a race's gate: free drive goes on from there
  const begin = useCallback((patch, atGate) => {
    ahead.current = null; arrest.current = null; hud.current?.fresh(); // the last arrest and the last word of the race before are over
    tilt.take(); tilt.straight(); // first of all: an iPhone listens only while the tap is still going on
    if (live.current.phase === 'garage' && (live.current.acting || live.current.flying?.())) { early.current = live.current.swapped; return; } // the switch is still in the air: no race starts between two worlds. Whoever pressed START in the new one gets it as soon as it stands
    const g = eng(); if (!g) { if (patch && patch.mode) update(patch); if (live.current.off) game.current?.wake(); /* it had stopped: Drive means try again */ setWant(true); return; } const c = { ...live.current.cfg, ...(patch && patch.mode ? patch : {}) }; if (patch && patch.mode) update(patch); if (patch && patch.mode && !atGate) origin.current = null;
    if (live.current.phase === 'garage' && (mapOf(c.map) !== mapOf(g.mapId()) || g.stocking(true))) { setWant(true); return; } // the road is still being laid, or a car on it is still being painted: it starts by itself in a moment
    setNoYT((t) => (t && performance.now() - t > 3e4 ? 0 : t)); setPanel(null); live.current.panel = null; setDuel(null); if (c.mode === 'roam') { c.marks = diary.open(isReal(c)); if (c.start && c.start.map !== mapOf(c.map)) c.start = null; }
    const fresh = live.current.phase === 'garage' || atGate; setIntro(null); live.current.intro = false; // the grid is shown once, not every time you try again
    clearTimeout(shownT.current); setNab(null); live.current.nab = null; setFinal(null); setHome1(null); setShown(false); setMore(false); setToast(null); setPaused(false); setHow(-1); setCount(0);
    const R = raceOf(c), way = R && !R.full ? R : null; g.configure(told(c, touch, live.current.yt, song)); if (live.current.yt && c.music && !songs.wanted()) songs.play();
    const gh = MODES[c.mode]?.ghost && !(way && way.kind !== 'circuit' && c.mode === 'race') ? getBestBy(keyFor('ghost2', c)) : null; g.setGhost(gh ? gh.rec : null);
    g.setView('chase'); g.setMode('play'); g.restart(); grip(); setPhase('race'); live.current.phase = 'race'; const show = fresh && c.mode === 'race' && g.openGrid(), comes = fresh && !show && g.enter(); live.current.intro = show || comes; if (show || comes) setIntro({ i: show ? 0 : 1 }); /* comes: two of the bikes have an entrance of their own, whatever is driven */
    if (stale) setBestBy('rl:figures', 1);
    if (c.mode === 'roam') { if (getBestBy('rl:learned')) say(ROAM.start[0], ROAM.start[1], '', 2200); else setHow(0); } // no countdown here, so the first lesson starts at once
    if (way && c.mode === 'race' && !show) say(way.kind === 'duel' ? `Against ${cap(foeOf(beaten(way)).name)}` : way.name, way.kind === 'duel' ? `${DUEL.ways[foeOf(beaten(way)).id]}. ${fill(DUEL.length, { km: routeArt(way).km, ends: way.ends })}` : GOAL[way.kind].replace('{n}', way.laps), '', 3600);
    firstFight.current = c.mode === 'brawl' && !getBestBy('rl:fought') ? 1 : 0; setFightHint(false);
    if (c.mode === 'brawl' && !show) { const own = rideIn('brawl', c.car, getBestBy('rl:bike')), stays = own !== c.car ? CARS[c.car]?.name : left; if (own !== c.car) update({ car: own }); setLeft(''); say(way ? way.name : 'Street fight', stays ? `Bikes only. ${stays} stays in the garage, you ride ${CARS[own].name}` : isLast(c) ? 'Only you and him' : c.fight ? 'The first three go on' : 'Seven bikes, no manners', '', 3400); }
    if (c.mode === 'trial') say(way && !way.loop ? way.name : 'Flying lap', gh ? 'The clock starts at the line. Your ghost is on it' : 'The clock starts at the line', '', 2200);
    document.activeElement?.blur?.(); if (rootRef.current) rootRef.current.scrollTop = 0; // a button below the edge of a low window had pulled the whole page up with it
  }, [say, touch, update, diary, songs, song, grip, left]);
  useEffect(() => { if (other.acting || !early.current) return; early.current = false; begin(); }, [other.acting, begin]);
  useEffect(() => { if (!ready || !want || laying) return undefined; const go = () => { const g = eng(); if (!g || mapOf(live.current.cfg.map) !== mapOf(g.mapId()) || g.stocking(true)) { lamps.current?.wait(); return false; } if (lamps.current && !lamps.current.over()) return false; /* a round of the lights goes to its end, four seconds at most */ setWant(false); begin(); if (broke.current) { broke.current = false; again.current?.(); } return true; }; if (go()) return undefined; const t = setInterval(() => { if (go()) clearInterval(t); }, 25); return () => clearInterval(t); }, [ready, want, laying, stocked, begin]);
  /** the car on the map of everything. In a tunnel between two maps: how far along it */
  const where = () => { const g = eng(), S = g.state(), w = S.pi ? g.ways()[S.pi - 1] : null; let link = null; if (w?.link) { const P = w.path.twin || w.path, bs = w.path.twin ? P.L - S.bs : S.bs, out = w.link.dir === 'out', a = bs - P.mouth; if (out ? a > 0 : a < 0) link = { road: w.link.road, u: out ? Math.min(0.5, a / (P.L - P.mouth) / 2) : 0.5 * Math.max(0, bs / P.mouth) }; if (link && !out) link.u = 0.5 - link.u; if (link) link.back = out === !!w.path.twin; } return { map: g.mapId(), pi: S.pi, s: S.pi ? S.bs : S.d, x: S.x, link }; };
  /** no to whoever is waiting, or the card about the last race put away */
  const refuse = useCallback(() => { eng()?.sim.duel.decline(); }, []);
  const garage = useCallback(() => { const g = eng(); if (!g) return; keep(); if (ahead.current) { update(streetPatch(live.current.cfg, ahead.current)); ahead.current = null; } setPanel(null); setDuel(null); live.current.panel = null; origin.current = null; clearTimeout(shownT.current); setNab(null); live.current.nab = null; setFinal(null); setHome1(null); setShown(false); setToast(null); setPaused(false); setMore(false); setHow(-1); setCount(0); setIntro(null); live.current.intro = false; g.setMode('attract'); g.restart(); g.setView('showroom'); setPhase('garage'); }, [keep]);
  /** the season: the next road, at once if it lies on this map, by way of the garage if another has to be laid first */
  const rideOn = useCallback((r) => { const patch = streetPatch(live.current.cfg, r); if (mapOf(eng()?.mapId()) === r.map) { begin({ mode: 'brawl', ...patch }); return; } ahead.current = r; garage(); setWant(true); }, [begin, garage, update]);
  /** back to the road where the race began */
  const driveOn = useCallback(() => { const st = origin.current; begin({ mode: 'roam', map: st.map, start: st }); }, [begin]);
  /** after an arrest: on from where they let you go, or, when it cost you a race, a free drive from that spot */
  const letGo = useCallback(() => {
    const g = eng(); if (!g) return; const n = live.current.nab; eng()?.uiSound('ui');
    if (n && !n.over) { g.endScene(); setNab(null); live.current.nab = null; document.activeElement?.blur?.(); return; }
    if (origin.current) { driveOn(); return; } const S = g.state(), map = g.mapId(); begin({ mode: 'roam', map, start: { map, s: ((S.d % main.L) + main.L) % main.L, flip: !!main.twin } });
  }, [begin, driveOn]);
  /** a key or a button during an arrest: first it skips to the numbers, then (go) it takes the first choice */
  const nabKey = (go) => { const n = live.current.nab, g = eng(); if (!n || !g) return; if (!n.stamped) { g.skipScene(); return; } if (go) document.querySelector('.rl-nab .rl-btn--go')?.click(); };
  const togglePause = useCallback((v) => { if (live.current.paused) tilt.take(); const g = eng(); if (!g || live.current.phase !== 'race' || live.current.nab) return; const n = typeof v === 'boolean' ? v : !live.current.paused; if (n) { g.pause(); keep(); } else { document.activeElement?.blur?.(); g.resume(); } Object.keys(g.input).forEach((k) => { g.input[k] = typeof g.input[k] === 'boolean' ? false : 0; }); if (!n) grip(); setPaused(n); setMore(false); live.current.paused = n; }, [keep, grip]); again.current = () => togglePause(true);
  /** out of the race and back to free drive, where you are */
  const leave = useCallback(() => { togglePause(false); eng()?.sim.duel.off('left'); }, [togglePause]);
  /** put whatever is open away and drive on */
  const drop = useCallback(() => { const g = eng(), was = live.current.panel; setPanel(null); live.current.panel = null; if (was === 'photo') { document.activeElement?.blur?.(); const back = live.current.from; live.current.from = ''; setFrom0(''); g?.resume(); if (back === 'Pause') togglePause(true); else if (!back) grip(); return; } if (!g || live.current.phase !== 'race') return; if (was === 'map') togglePause(false); else { document.activeElement?.blur?.(); g.setView('chase'); g.resume(); grip(); } }, [togglePause, grip]);
  /** a pad in a menu: the cross walks along the buttons, A presses (0) */
  const step = (d) => { const L = [...document.querySelectorAll('.rl-more :is(button, input), .rl-pause :is(button, a, input), .rlv-card button')].filter((b) => !b.disabled && b.offsetParent), i = L.indexOf(document.activeElement); if (d) L[i < 0 ? 0 : (i + d + L.length) % L.length]?.focus(); else (i < 0 ? mainBtn.current : L[i])?.click(); };
  /** the picture stops where it is, and the photo mode takes over. From the road, from a pause, from the garage or from the results, and it goes back to where it came from */
  useEffect(() => { if (phase !== 'race') return undefined; const t = setTimeout(() => fetchPhoto().catch(() => {}), paused ? 0 : 6000); return () => clearTimeout(t); }, [phase, paused]);
  const photo = useCallback(() => { const g = eng(), { phase: p, panel: o, paused: z, nab: n, shown: s, shut } = live.current; if (!g || o || n || (p === 'garage' && (shut || live.current.world)) || (p === 'end' && !s)) return; const back = p === 'garage' ? 'Garage' : p === 'end' ? 'Results' : z ? 'Pause' : ''; live.current.from = back; setFrom0(back); g.pause(); setPaused(false); setMore(false); setBench(false); setToast(null); live.current.paused = false; setPanel('photo'); live.current.panel = 'photo'; }, []);
  const toggleMap = useCallback(() => { const { panel: p, phase: f, final: end } = live.current; if (p === 'map') { drop(); return; } if (p || end) return; if (f === 'race') togglePause(true); setPanel('map'); live.current.panel = 'map'; }, [drop, togglePause]);
  const goTo = useCallback((p) => { const st = startOf(p); eng()?.uiSound('ui'); if (live.current.phase === 'race') begin({ mode: 'roam', map: st.map, start: st }); else { update({ map: st.map, start: st }); setPanel(null); live.current.panel = null; } }, [begin, update]);

  /** one pair of ears for the keys, never taken off: the press that starts the music draws the page anew in the middle of itself, and a listener that is changed meanwhile never hears that press */
  const hands = useRef({ down() {}, up() {} });
  useEffect(() => { const down = (e) => hands.current.down(e), up = (e) => hands.current.up(e); window.addEventListener('keydown', down); window.addEventListener('keyup', up); return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); }; }, []);
  /** any key, tap or button while the shutter is down: open it */
  const skip = () => { const g = eng(); if (live.current.paused || live.current.panel) return; /* a tap in a menu, or a finger on the photograph, is not for the road */ if (live.current.nab) { nabKey(false); return; } if (live.current.intro) { g?.skipGrid(); return; } if (g?.state()?.house) g.sim.den.skip(); };
  useEffect(() => {
    const back = held({ ring: setAnew, full: () => { if (live.current.phase === 'race') begin(); }, tap: () => {
      const g = eng(), S = g?.sim?.S, i = input(); if (!S || live.current.phase !== 'race' || live.current.paused) return; const slow = !S.down && S.count <= 0 && (Math.abs(S.B.V) < 8 || S.wrong > 0); if (slow && i) { i.reset = true; release(i, 'reset'); } say(slow ? ROAM.recover : 'Hold R to restart', slow ? 'Hold R to restart' : '', '', 1500);
    } });
    const down = (e) => {
      const { phase: p, paused: z } = live.current, tag = e.target?.tagName; if (tag === 'INPUT' && e.target.type === 'text') return; keys.down(e);
      if (live.current.nab) { const btn = tag === 'BUTTON' || tag === 'A', shut = !live.current.nab.stamped; if (e.repeat) { e.preventDefault(); return; } if (shut) { if (!e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); nabKey(false); } } else if (e.code === 'KeyR' || (e.code === 'Enter' && !btn)) nabKey(true); else if (e.code === 'Escape') garage(); else if (KEYS[e.code] && !(btn && e.code === 'Space')) e.preventDefault(); return; }
      if (live.current.panel) { if (e.code === 'Escape' || (e.code === 'KeyM' && live.current.panel === 'map') || (e.code === 'KeyP' && !e.repeat && live.current.panel === 'photo')) { e.preventDefault(); drop(); } return; }
      if (p === 'race' && !z && !e.repeat && e.code !== 'Escape' && e.code !== 'KeyP') skip();
      if (p === 'race' && !z) {
        if (e.code === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); if (!e.repeat) nextCam(); return; } // in menus Tab stays Tab
        const fist = live.current.cfg.mode === 'brawl' && FISTS[e.code]; if (fist) { const i = input(); if (i && !e.repeat) { i[fist] = true; release(i, fist); } e.preventDefault(); return; }
        if (KEYS[e.code]) { const i = input(); if (i) i[KEYS[e.code]] = true; e.preventDefault(); return; }
        if (e.code === 'KeyC' && !e.repeat) nextCam();
        if (e.code === 'KeyH') { if (!e.repeat) fixUp(); return; }
        if (e.code === 'KeyG' && live.current.duel) { if (!e.repeat) refuse(); return; }
      }
      if (e.repeat) return;
      if (e.code === 'Escape' && p === 'race') togglePause();
      else if (e.code === 'KeyP') photo();
      else if (e.code === 'KeyR' && p === 'race' && live.current.cfg.mode === 'roam') { const i = input(), S = eng()?.sim?.S; if (i && !z && S && (Math.abs(S.B.V) < 8 || S.wrong > 0)) { i.reset = true; release(i, 'reset'); } } // nothing to restart here: it puts you back on the road when you are stuck, and does not stop you dead when you are not
      else if (e.code === 'KeyR' && p === 'race' && !z) back.down(); // nobody loses a race to one wrong key: a tap helps whoever is stuck, and only holding it starts again
      else if (e.code === 'KeyR' && (p === 'race' || p === 'end')) begin();
      else if (e.code === 'KeyM' && !e.shiftKey && live.current.cfg.mode === 'roam' && p !== 'end') toggleMap();
      else if (live.current.world && !live.current.yt && (e.code === 'KeyM' || e.code === 'KeyN')) { setNoYT(0); update({ music: true }); live.current.songs?.play(); } // nothing else plays in that world: it is asked again
      else if (live.current.yt && (e.code === 'KeyM' || e.code === 'KeyN')) { const s = live.current.songs; if (e.code === 'KeyN') { update({ music: true }); s.next(e.shiftKey ? -1 : 1); } else if (s.wanted()) { s.pause(); update({ music: false }); } else { update({ music: true }); s.play(); } }
      else if (e.code === 'KeyM') { const c = live.current.cfg, playing = !!c.music && eng()?.radio?.playing(); update(playing ? { music: false } : { music: true }); if (!playing) eng()?.tune('play'); }
      else if (e.code === 'KeyN') { const c = live.current.cfg; if (!c.music) update({ music: true }); eng()?.tune(!eng()?.radio?.playing() ? 'play' : e.shiftKey ? 'prev' : 'next'); }
      else if (e.code === 'KeyL' && p === 'garage' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) live.current.throwIt();
      else if (e.code === 'KeyJ') artist(e.shiftKey ? -1 : 1);
      else if (e.code === 'KeyB') update({ sound: !live.current.cfg.sound });
      else if (e.code === 'Enter' && tag !== 'BUTTON' && tag !== 'A' && tag !== 'INPUT') { if (p === 'garage' || p === 'end') begin(); else if (z) togglePause(false); }
    };
    const up = (e) => { keys.up(e); if (e.code === 'KeyR') back.up(); if (KEYS[e.code]) release(input(), KEYS[e.code]); };
    const away = () => { back.drop(); if (live.current.phase === 'race' && !live.current.paused && !live.current.final && !live.current.panel) togglePause(true); };
    const vis = () => { if (document.hidden) away(); };
    // a click on the song's picture is not leaving: the keys come straight back to the car
    const left = () => { keys.clear(); setTimeout(() => { const f = document.activeElement; if (f?.tagName === 'IFRAME' && f.closest('.rl-tube') && document.hasFocus()) { f.blur(); window.focus(); Object.keys(input() || {}).forEach((k) => { const i = input(); i[k] = typeof i[k] === 'boolean' ? false : 0; }); } else away(); }, 0); };
    hands.current = { down, up }; window.addEventListener('blur', left); document.addEventListener('visibilitychange', vis);
    return () => { back.drop(); window.removeEventListener('blur', left); document.removeEventListener('visibilitychange', vis); clearTimeout(toastT.current); clearTimeout(shownT.current); };
  }, [begin, artist, input, fixUp, nextCam, togglePause, update, drop, toggleMap, refuse, garage, photo]);
  const pickRace = useCallback((r, go) => { const patch = { map: r.map, route: r.id, ...(live.current.cfg.map === r.map ? {} : { start: null }) }; eng()?.uiSound('ui'); if (go) begin({ mode: live.current.cfg.mode === 'trial' ? 'trial' : 'race', ...patch }); else { update(patch); setPanel(null); live.current.panel = null; } }, [begin, update]);
  useEffect(() => { if (shown || paused) mainBtn.current?.focus({ preventScroll: true }); }, [shown, paused]);

  const roam = cfg.mode === 'roam', hold = useMemo(() => holder(input), [input]), from = roam ? pickOf(cfg.start) : null, start = from ? placeOn(from.map, from.s) : placeOn(cfg.map, art(cfg.map).home);
  const over = WRAPS.find((w) => w.id === cfg.wrap); // the livery over the paint, if there is one
  const street = cfg.mode === 'brawl' ? streetOf(cfg) : null, car = garageOf(cfg)[cfg.car], race = raceOf(cfg), way = race && !race.full ? race : null, bestLap = getBestBy(keyFor('lap', cfg)) || null, loop = art(cfg.map), flat = plan(cfg.map), cuts = loop.CUTS.filter((c) => !c.back), metric = cfg.units !== 'mph';
  const ofSplit = (i) => { const a = final.splitsOf; return a[i] - (i ? a[i - 1] : 0); }, ofPrev = (i) => { const a = final.prev.splits; return a[i] - (i ? a[i - 1] : 0); };

  const options = (
    <>
      {phase === 'garage' && <Seg label="Stats" value={isReal(cfg) ? 'real' : 'balanced'} options={[['balanced', 'BALANCED'], ['real', 'REAL']]} onChange={(v) => update({ stats: v })} />}
      <Seg label="Rivals" value={cfg.difficulty} options={Object.entries(DIFFICULTY).map(([k, d]) => [k, d.name])} onChange={(v) => update({ difficulty: v })} />
      <Seg label="Sky" value={engineCfg.time} options={Object.entries(TIMES).map(([k, d]) => [k, d.name])} onChange={(v) => update({ time: v, ownSky: true })} />
      <Seg label="Weather" value={engineCfg.weather} options={Object.entries(WEATHER).map(([k, d]) => [k, d.name])} onChange={(v) => update({ weather: v, ownSky: true })} />
      <Seg label="Graphics" value={cfg.quality} options={Object.entries(QUALITY).map(([k, d]) => [k, d.name])} onChange={(v) => update({ quality: v })} />{plainName(eng()?.card || '') && <p className="rl-note">Drawn by {plainName(eng().card)}.{advice(eng().card, navigator.userAgent) === 'small' ? ` ${SAYS.small[1]} ${WAY.join('. ')}.` : ''}</p>}
      {hasGears && <Seg label="Gears" value={cfg.gears || 'auto'} options={[['auto', 'AUTOMATIC'], ['manual', 'MANUAL']]} onChange={(v) => update({ gears: v })} />}
      <Seg label="View" value={cfg.cam || 'chase'} options={[['chase', 'CHASE'], ['cockpit', 'SEAT'], ['bonnet', 'BONNET'], ['far', 'FAR']]} onChange={(v) => { update({ cam: v }); eng()?.setCam(v); }} />
      <Seg label="Speed in" value={cfg.units || 'kmh'} options={[['kmh', 'KM/H'], ['mph', 'MPH']]} onChange={(v) => update({ units: v })} />
      <Seg label="Radio" value={cfg.music ? cfg.radio || 'synth' : 'off'} options={[['songs', 'SONGS'], ['synth', 'OUR OWN'], ['link', 'YOUR LINK'], ['off', 'OFF']]} onChange={(v) => { if (v === 'songs' || v === 'link') setNoYT(0); update(v === 'off' ? { music: false } : { music: true, radio: v }); }} />
      {cfg.music && cfg.radio === 'songs' && [['Playlist', PLAYLISTS], ['Artist', ARTISTS]].map(([t, l]) => <Seg key={t} label={t} value={choiceOf(cfg, ARTISTS[0].id)} options={l.map((a) => [a.id, a.name.toUpperCase()])} onChange={(v) => front.pick(v)} />)}
      {cfg.music && cfg.radio === 'songs' && <Seg label="Shuffle" value={!!cfg.shuffle} options={[[true, 'ON'], [false, 'OFF']]} onChange={front.shuffle} />}
      {cfg.music && cfg.radio === 'link' && <input type="text" className="rl-link" defaultValue={cfg.radioLink || ''} placeholder="Paste a YouTube link" aria-label="YouTube link" onChange={(e) => { if (parseYT(e.target.value.trim())) update({ radioLink: e.target.value.trim() }); }} />}
      <label className="rl-range"><span>Volume</span><input type="range" min="0" max="1" step="0.05" value={cfg.volume} onChange={(e) => update({ volume: +e.target.value })} /></label>
      <div className="rl-switches">
        {touch && <TiltSwitch tilt={tilt} checked={cfg.tilt} note />}
        <Switch label="Steering help" checked={cfg.assist == null ? touch : cfg.assist} onChange={(v) => update({ assist: v })} />
        <p className="rl-note">On: a light second hand follows the lane, catches slides and eases the engine when the back wheels spin. You still steer and brake. Off: nobody steers but you.</p>
        <Switch label="Traction control" checked={cfg.tc !== false} onChange={(v) => update({ tc: v })} />
        <p className="rl-note">{HOLDS} have it, as the real ones do: the back steps out a little, then the engine waits. To slide, ask for it: {touch ? 'turn and tap Drift' : 'turn and tap the handbrake, or turn and stab the brake with the gas still down'}. The drift coupe also slides on the gas alone. Off: every car does.</p>
        <Switch label="Automatic throttle" checked={cfg.auto == null ? touch : cfg.auto} onChange={(v) => update({ auto: v })} />
        <Switch label="Police" checked={cfg.police} onChange={(v) => update({ police: v })} />
        <Switch label="Camera shake and flashes" checked={cfg.effects !== 'reduced'} onChange={(v) => update({ effects: v ? 'full' : 'reduced' })} />
        <Seg label="Takedown scene" value={cfg.scenes !== false && cfg.effects !== 'reduced'} options={[[true, 'Rare'], [false, 'Off']]} onChange={(v) => update(v ? { scenes: true, effects: 'full' } : { scenes: false })} />
        <p className="rl-note">Street Fight. Rare: once in a race at the most, another camera shows a takedown that matters: the one that puts you in front, the last rival still riding, or the one who hates you most. It takes a second and a bit, your bike is held on its line meanwhile, and any key or tap ends it. Off, and always while camera shake and flashes are off: the camera never leaves you.</p>
        <Switch label="Motion blur" checked={cfg.blur !== false} onChange={(v) => update({ blur: v })} />
        <p className="rl-note">On: the road and the walls beside you streak at speed. Your car, whoever keeps up with you and the road ahead stay sharp. Phones, LOW graphics and slower cards only streak the edges of the picture. Off: no blur at any speed.</p>
        <Switch label="Drawn effects" checked={cfg.inked === true} onChange={(v) => update({ inked: v })} />
        <p className="rl-note">Off: smoke, flames and crashes look real. On: they are drawn by hand, like in an animated film.</p>
        <Switch label="Sound" checked={cfg.sound} onChange={(v) => update({ sound: v })} />
      </div>
    </>
  );

  const carsRow = (
    <div className="rl-cars" role="radiogroup" aria-label="Vehicle">
      {Object.entries(CARS).filter(([, c]) => cfg.mode !== 'brawl' || c.bike /* two wheels only */).map(([k, c]) => <button key={k} type="button" role="radio" aria-checked={cfg.car === k} title={c.kind} onClick={() => { if (c.bike) setBestBy('rl:bike', k); update({ car: k, three: false, ...(cfg.mode === 'brawl' && !c.bike ? { mode: 'race' } : {}) }); eng()?.uiSound('ui'); }}><b>{c.name}</b></button>)}
    </div>
  );
  const second = (i) => (CARS[cfg.car].paint === i && CARS[cfg.car].second) || coatOf(cfg, i).stripe; // the other half of the swatch: some vehicles have a colour of their own there
  const dress = () => { setMore(false); setBench(false); setCoat(true); if (fresh) { setFresh(false); setBestBy('rl:custom', 1); } }, disc = <i style={{ '--a': coatOf(cfg).body, '--b': second(paintNo(cfg)) }} aria-hidden="true" />;
  const coatBtn = <button type="button" className={`rl-coat ${fresh ? 'fresh' : ''}`} aria-expanded={coat} onClick={dress}>{disc}<span>{((n) => n[0].toUpperCase() + n.slice(1).toLowerCase())((over || coatOf(cfg)).name)}{fresh && <em>New</em>}</span><b>Customise</b></button>; // phones: it shares a row
  const dressBtn = <button type="button" className={`rl-cubtn ${fresh ? 'fresh' : ''}`} aria-expanded={coat} onClick={dress}>{disc}<b>Customise{fresh && <em>New</em>}</b><span>Paint, livery, {car.bike ? 'helmet, lamps' : 'wheels, rear, plate'}, background, stats</span></button>;
  const mapsRow = (
    <div className="rl-maps" role="radiogroup" aria-label="Map">
      {Object.entries(MAPS).map(([k, m]) => <button key={k} type="button" role="radio" aria-checked={mapOf(cfg.map) === k} title={m.blurb} onClick={() => { if (mapOf(cfg.map) !== k) { update({ map: k, start: null, route: k }); eng()?.uiSound('ui'); } }}><CircuitMap id={k} /><span><b>{m.name.replace(' Loop', '')}</b><i lang="ja">{m.jp}</i></span></button>)}
    </div>
  );

  return (
    <main className={`rl rl--${phase} ${roam ? 'rl--roam' : ''} ${panel ? 'rl--panel' : ''} ${panel === 'photo' ? 'rl--photo' : ''} ${intro ? 'rl--intro' : ''} ${street ? 'rl--season' : ''} ${paused ? 'rl--paused' : ''} ${final ? 'rl--over' : ''} ${touch ? 'rl--touch' : ''} ${count > 0 && !duel ? 'rl--grid' : ''} ${duel ? `rl--duel rl--duel-${duel.phase}` : phase === 'race' && way?.kind === 'duel' ? 'rl--duel rl--duel-race' : ''} ${cfg.effects === 'reduced' ? 'rl--calm' : ''} ${cfg.mode === 'brawl' ? 'rl--brawl' : ''} ${lit ? 'rl--line' : ''} ${outs >= 0 ? 'rl--comes' : ''} ${home1 && !home1.word ? 'rl--out' : ''} ${other.name} ${nab ? 'rl--nabbed' : ''} ${take && !take.off && !take.small ? 'rl--take' : ''}`} style={world ? { '--sig': (kept.line.white || outs >= 0 ? WHITE : COLOURS[kept.line.colour]).hex } : undefined} ref={rootRef} onPointerDown={skip}>
      <GameCanvas ref={game} mode="attract" view="showroom" frame={() => lensFor(window.innerWidth, window.innerHeight)} config={engineCfg} autoPause={false} label="REDLINE, a night racing game" onReady={() => setReady(true)} onState={(s) => { const o = s === 'lost' || s === 'failed'; setOff(o); if (o) { setWant(false); broke.current = false; } }} onStep={(v) => { bar.current?.style.setProperty('--p', v); lamps.current?.step(v); front.step(v); }} onTick={onTick} onEvent={onEvent} />

      {phase === 'race' && lit && home1?.word && home1.e && !paused && <WorldOut e={placed(home1.e, home1.e.way?.me || cfg.light)} clock={clock} onLobby={garage} />}
      {phase === 'race' && lit && !home1 && !intro && <WorldHud ref={dials} metric={metric} state={raceNow} touch={touch} pad={pads} song={yt && cfg.music ? songs?.song()?.name : ''} known={getBestBy('light.hints')} onKnown={(k) => setBestBy('light.hints', { ...getBestBy('light.hints'), [k]: 1 })} />}
      {phase === 'race' && !lit && <Hud ref={hud} touch={touch} metric={metric} map={mapOf(cfg.map)} race={way} duel={duel && duel.phase !== 'offer' ? duel.route : null} roam={roam} hold={hold} brawl={cfg.mode === 'brawl'} pad={pads} onFix={fixUp} />}
      {phase === 'race' && roam && !paused && !panel && !final && duel?.phase === 'offer' && <Offer ref={ask} key={duel.id} duel={duel} touch={touch} pad={pads} hold={hold} onNo={refuse} />}
      {phase === 'race' && roam && !paused && !panel && !final && duel?.result && <Verdict duel={duel} touch={touch} pad={pads} hold={hold} onNo={refuse} />}
      {phase === 'race' && !lit && <Dials ref={dials} touch={touch} metric={metric} gears={cfg.gears === 'manual' && cfg.mode !== 'brawl'} />}
      {phase === 'race' && touch && !paused && !final && !panel && <Touch ref={pad} input={input} tilt={tilt} fists={cfg.mode === 'brawl'} bike={!!CARS[cfg.car]?.bike && cfg.mode !== 'brawl' && !lit} words={lit ? [mapOf(cfg.map) === 'field' ? 'Snap' : 'Slide', 'Burn'] : undefined} gears={cfg.gears === 'manual' && cfg.mode !== 'brawl' && !pads} />}
      {phase === 'race' && !final && <button type="button" className="rl-pausebtn" aria-label="Pause" onPointerDown={(e) => e.stopPropagation()} onClick={() => togglePause()}><i /><i /></button>}
      {phase === 'race' && !final && touch && !paused && !panel && <button type="button" className="rl-viewbtn" aria-label="Change the view" onPointerDown={(e) => e.stopPropagation()} onClick={nextCam}><svg viewBox="0 0 24 24"><path d="M3 8h4l2-3h6l2 3h4v11H3z" /><circle cx="12" cy="13" r="3.6" /></svg></button>}
      {phase === 'race' && roam && touch && !final && !panel && !paused && <button type="button" className="rl-mapbtn" aria-label="Open the map" onClick={toggleMap} />}
      {lit && (phase !== 'race' || paused) && !(phase === 'end' && !shown) && <WorldSongs songs={songs} on={!!cfg.music} gone={!yt} onPlay={() => { setNoYT(0); update({ music: true }); }} onPause={() => { songs.pause(); update({ music: false }); }} />}
      {yt && !lit && <SongPanel songs={songs} on={cfg.music} mode={paused ? 'pause' : phase} touch={touch} link={cfg.radio === 'link' ? cfg.radioLink : ''} hush={(phase === 'end' && !shown) || more || bench || !!panel} onPlay={() => update({ music: true })} onPause={() => { songs.pause(); update({ music: false }); }} onLink={front.tune} onArtist={() => artist()} muteKey={cfg.mode !== 'roam'} />}
      {ready && !yt && !lit && <Radio eng={eng} on={cfg.music} mode={paused ? 'pause' : phase} touch={touch} onSet={setRadio} muteKey={cfg.mode !== 'roam'} hush={(phase === 'end' && !shown) || more || bench || !!panel} />}
      {phase === 'race' && count !== 0 && !lit && <div className={`rl-count ${count < 0 ? 'go' : ''}`} role="status"><i className="on" /><i className={count < 3 ? 'on' : ''} /><i className={count < 2 ? 'on' : ''} /><b>{count < 0 ? 'Go' : duel ? `Beside ${cap(duel.who)}, to the line` : `Rev with ${pads ? PAD.rev : touch ? 'Nitro' : '↑'}, be in the green at Go`}</b>{count > 0 && !duel && <u ref={gauge} style={{ '--a': LAUNCH.perfect[0], '--b': LAUNCH.perfect[1] }} />}</div>}
      {phase === 'race' && intro && !paused && !lit && <Intro key={intro.i} e={intro} race={open(race) && inTrio(cfg) ? { ...race, name: TRIO.name } : race} way={way} car={car} />}
      {phase === 'race' && intro && !paused && !lit && <small className="rl-skip">{pads ? PAD.skip : touch ? 'Tap to skip' : 'Any key skips'}</small>}
      {anew && phase === 'race' && <div className="rl-again" role="status"><kbd>R</kbd><b>Keep holding to restart</b><i style={{ animationDuration: `${AGAIN}ms` }} /></div>}
      {take && phase === 'race' && !panel && <div className={`rl-take ${take.off ? 'off' : ''} ${take.bad ? 'bad' : ''} ${take.small ? 'small' : ''}`} key={take.k} role="status">{!take.small && <><i /><i /></>}<p><b>{take.name}</b><span>{take.why}</span>{take.gain && <em>{take.gain}</em>}</p></div>}
      {toast && !anew && phase === 'race' && !lit && <div className={`rl-toast ${toast.tone} ${how >= 0 ? 'low' : ''}`} key={toast.k} role="status"><b>{toast.text}</b>{toast.sub && <span>{toast.sub}</span>}</div>}
      {phase === 'race' && how >= 0 && !paused && !duel && !lit && <div className="rl-how" key={how}><div className="rl-how__dots">{HOW.map((_, i) => <i key={i} className={i < how ? 'done' : i === how ? 'on' : ''} />)}</div>{touch && !pads ? <b>{(tilt.on && HOW[how].tilt) || HOW[how].touch}</b> : <><kbd>{HOW[how][pads ? 'pad' : 'keys']}</kbd><b>{HOW[how].text}</b></>}</div>}

      {phase === 'race' && fightHint && !paused && !final && <div className="rl-how rl-how--fight">{(pads || !touch) && <span><kbd>{pads ? PAD.left : 'Q'}</kbd><kbd>{pads ? PAD.right : 'E'}</kbd></span>}<b>{touch && !pads ? FIGHT.first.touch : FIGHT.first.keys}</b></div>}

      <div className={`rl-still ${ready ? 'gone' : ''}`} style={stillFor(mapOf(cfg.map))} aria-hidden="true" />
      {!off && (!ready || laying || want) && <div className={`rl-load ${ready ? 'on' : ''}`} ref={bar} role="status" aria-label="Loading"><i /></div>}
      <Wait ref={lamps} on={!world && phase === 'garage' && !off && (!ready || want)} here={phase === 'garage' && !off} hush={wait || side || !!panel || more || bench || coat} touch={touch} word={!ready ? '' : laying ? MORE.laying : MORE.paint} />
      {phase === 'garage' && (
        <div className="rl-garage in">
          <header className="rl-top"><Link to="/arcade" aria-label="Back to arcade"><span className="rl-long">‹ Back to arcade</span><span className="rl-short">‹ Arcade</span></Link><Link to="/">Portfolio</Link><WorldSwitch on={other.on} fresh={!kept.line?.used} busy={!ready || laying || want} onThrow={other.throwIt} onTouch={() => eng()?.wakeSound()} /></header>
          <News here={ready && !laying && !want && !side && !panel && !more && !bench && !coat} card={eng()?.card} quiet={() => !/playing|loading/.test(songs?.state() || '')} />
          {world ? <WorldLobby l={kept.line} stage={other.stage} comes={outs} first={!!getBestBy(WON)?.seen} busy={want} all={looksAll} onSet={(p) => { update({ line: { ...kept.line, ...p } }); eng()?.uiSound('pick', p); }} onStart={() => { eng()?.uiSound('start'); if (want && ready) eng()?.stocking(true, true); else begin(); }} /> : <><section className="rl-panel">
            <h1>REDLINE</h1>
            <p className={`rl-story${stale ? ' rl-stale' : ''}`}>{stale ? STORY.stale : roam ? ROAM.title : STORY.title}</p>
            {carsRow}
            <div className="rl-about">
              <p><b>{car.kind}<i>{isReal(cfg) && <em className="real">Real: </em>}{car.papers[0]} PS, {car.papers[1].toLocaleString('en-GB')} kg</i></b>{car.blurb}</p>
              <dl>{Object.entries(car.stats).map(([k, v]) => <div key={k}><dt>{k.toLowerCase()}</dt><dd style={{ '--v': v }} /><span>{{ SPEED: `${Math.round(car.papers[3] * (metric ? 1 : 0.6214))} ${metric ? 'km/h' : 'mph'}`, LAUNCH: `${car.papers[2].toFixed(1)} s`, GRIP: `${car.papers[4].toFixed(2)} g` }[k]}</span></div>)}</dl>
            </div>
            <p className="rl-line"><b>{car.kind}</b> {isReal(cfg) && <em className="real">Real: </em>}{[`${car.papers[0]} PS`, `${car.papers[1].toLocaleString('en-GB')} kg`, `${car.papers[2].toFixed(1)} s`, `${Math.round(car.papers[3] * (metric ? 1 : 0.6214))} ${metric ? 'km/h' : 'mph'}`, `${car.papers[4].toFixed(2)} g`].map((t) => <i key={t}>{t}</i>)}</p>
            {dressBtn}
            {cfg.mode === 'brawl' ? <Season cfg={cfg} eng={eng} coat={coatBtn} onPick={(patch) => { update(patch); eng()?.uiSound('ui'); }} turned={() => { setBook((n) => n + 1); eng()?.uiSound('ui'); }}>{mapsRow}</Season> : mapsRow}
            <Seg wide label="Mode" value={cfg.mode} options={Object.entries(MODES).filter(([, m]) => !m.hidden).map(([k, m]) => [k, m.name])} onChange={(v) => { const own = rideIn(v, cfg.car, getBestBy('rl:bike')), swap = own !== cfg.car; setLeft(swap ? car.name : ''); update({ mode: v, ...(swap ? { car: own } : null), ...(v === 'brawl' ? streetPatch(cfg) : null) }); }} />
            {!street && <div className="rl-pair">{coatBtn}
            {roam ? <button type="button" className="rl-from" onClick={toggleMap}><span>Start at</span><b>{district(start.name)}</b><em>Pick on the map</em></button> : race && !isLast(cfg) ? <button type="button" className="rl-from" onClick={() => { setMore(false); setBench(false); setPanel('races'); live.current.panel = 'races'; }}><span>{cfg.mode === 'trial' ? 'Drive' : 'Race'}</span><b>{race.name}</b><em>Pick a race</em></button> : <p className="rl-mode">{isLast(cfg) ? 'Nothing to pay, nothing to lose. First through the flag.' : cfg.mode === 'brawl' ? left ? `Two wheels only: ${left} stays here, you ride ${car.name}.` : 'Seven motorbikes, one lap, fists out. No money in it, and nothing to lose.' : MODES[cfg.mode].blurb}</p>}</div>}
            <div className="rl-go"><button type="button" className="rl-btn rl-btn--go" onClick={() => (want && ready ? eng()?.stocking(true, true) : begin())} aria-busy={want}>{want ? 'Starting' : cfg.mode === 'brawl' ? 'Ride' : 'Drive'}</button><button type="button" className="rl-btn" aria-expanded={more} onClick={() => { setBench(false); setMore((m) => !m); }}>More</button>{hasBench && <button type="button" className="rl-btn" aria-expanded={bench} onClick={() => { setMore(false); setBench((m) => !m); }}>Tune</button>}<button type="button" ref={sideBtn} className="rl-btn rl-go__side" aria-label="Records" title="Records" onClick={(e) => { front.keyed = !e.detail; if (e.detail) e.currentTarget.blur(); front.records(true); }} disabled={want || !songs || front.deckless}><svg viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zM12 4.4a7.6 7.6 0 0 1 7.6 7.6h-1.8A5.8 5.8 0 0 0 12 6.2zM12 8.6a3.4 3.4 0 1 1 0 6.8 3.4 3.4 0 0 1 0-6.8z" /><circle cx="12" cy="12" r="1.1" /></svg><span>Records</span></button><button type="button" className="rl-btn rl-go__photo" onClick={photo} disabled={!ready || laying || want}>Photo</button></div>
          </section>
          <aside className="rl-loop">
            <svg className="rl-map rl-plan" style={{ '--s': flat.k.toFixed(4) }} viewBox={`0 0 ${flat.W} ${flat.H}`} role="img" aria-label={`Map of the ${loop.name}`}>
              <g transform={flat.move}>{way ? <RouteLines route={way} k={1} /> : <><Loop {...loop} />{roam ? <g className="rl-pin" transform={`translate(${start.x.toFixed(0)} ${start.z.toFixed(0)}) rotate(${(start.h * 57.2958 + (from?.flip ? 180 : 0)).toFixed(0)}) scale(.62)`}><circle r="70" /><path d="M0 -150L62 -60H-62Z" /></g> : <path className="rl-map__start" d={loop.START} />}</>}</g>
              {!way && flat.NAMES.map(([t, x, y]) => <text key={t} x={x} y={y}>{t}</text>)}
            </svg>
            {way ? <p><b>{way.name}</b><span>{street ? street.line.replace(/\.$/, '') : about(way)}</span><span>{street ? standing(street) : isLast(cfg) ? lastLine() : bestOf(way, cfg, metric) || 'Not raced yet'}</span>{way.map === 'tokyo' && <small className="rl-credit">{credit}</small>}</p> : <p><b>{loop.name}</b><span>{loop.km} km{cuts.length ? `, ${['', 'one shortcut', 'two shortcuts', 'three shortcuts', 'four shortcuts', 'five shortcuts', 'six shortcuts'][cuts.length] || 'many shortcuts'}` : ', no shortcuts'}</span><span>{roam ? ((g) => `${g.n} of ${g.of} roads driven`)(goals(diary.get()).find((g) => g.id === 'roads')) : bestLap ? `Your best ${clock(bestLap.t)}` : 'No lap set yet'}</span>{mapOf(cfg.map) === 'tokyo' && <small className="rl-credit">{credit}</small>}</p>}
          </aside></>}
        </div>
      )}

      {lit && paused && phase === 'race' && !panel && <WorldPause main={mainBtn} onGo={() => togglePause(false)} onAgain={() => begin()} onLobby={garage}>{touch && <div className="rl-switches"><TiltSwitch tilt={tilt} checked={cfg.tilt} /></div>}</WorldPause>}
      {paused && phase === 'race' && !panel && !lit && (
        <div className="rl-pause" role="dialog" aria-modal="true" aria-label="Paused">
          <section>
            <h2>Paused</h2>
            {touch && cfg.mode !== 'trial' && cfg.mode !== 'brawl' && !way && ticked.current && <p className="rl-pause__files"><svg viewBox="0 0 24 20" aria-hidden="true"><path d="M1 2h8l2 3h12v14H1z" /></svg>{ticked.current.files} of 10 case files</p>}
            <div className="rl-pause__btns">
              <button ref={mainBtn} type="button" className="rl-btn rl-btn--go" onClick={() => togglePause(false)}>Keep driving</button>
              {roam ? <button type="button" className="rl-btn" onClick={toggleMap}>Map</button> : <button type="button" className="rl-btn" onClick={() => begin()}>Restart</button>}
              {duel && (duel.phase === 'line' || duel.phase === 'race') && <button type="button" className="rl-btn" onClick={leave}>{DUEL.leave}</button>}
              {roam && <button type="button" className="rl-btn" onClick={() => { togglePause(false); eng()?.park(); }}>Park here</button>}
              {origin.current && !roam && <button type="button" className="rl-btn" onClick={driveOn}>Free drive</button>}
              {cfg.mode !== 'brawl' && <button type="button" className="rl-btn" onClick={() => { togglePause(false); fixUp(); }}>{CARS[cfg.car]?.bike ? 'Fix the bike' : 'Fix the car'}</button>}
              <button type="button" className="rl-btn" onClick={photo}>Photo</button>
              <button type="button" className="rl-btn" onClick={garage}>Garage</button>
              {touch && <button type="button" className="rl-btn rl-pause__view" onClick={() => { togglePause(false); nextCam(); }}>Change view</button>}
              <button type="button" className="rl-btn" aria-expanded={more} onClick={() => setMore((m) => !m)}>More</button>
              <Link className="rl-btn" to="/arcade">Back to arcade</Link>
            </div>
            {touch && <div className="rl-switches"><TiltSwitch tilt={tilt} checked={cfg.tilt} /></div>}
            {touch && cfg.mode === 'brawl' && <ul className="rl-pause__fight">{FIGHT.touch.map((q) => <li key={q}>{q}</li>)}</ul>}
            {!touch && <dl className="rl-keys">{(pads ? PAD.help(cfg, !!CARS[cfg.car]?.bike) : [['↑ ↓ ← →', cfg.mode === 'brawl' ? 'Ride (or WASD)' : 'Drive (or WASD)'], ...(cfg.mode === 'brawl' ? FIGHT.help : []), ['Space', 'Handbrake: turn and tap to drift'], ['Shift', 'Nitrous'], ...(CARS[cfg.car]?.bike ? [['Z', 'Hold for a wheelie. Let go or brake to come down']] : []), ...(cfg.mode === 'trial' ? [] : [['V', 'Slow time, while the meter lasts']]), ...(cfg.mode === 'brawl' ? [] : cfg.gears === 'manual' ? [['E and Q', 'Gear up, gear down']] : []), ['Tab', 'Change the view (or C)'], ['P', 'Take a photo'], ['T', 'Back on the road'], ...(cfg.mode === 'brawl' ? [] : [['H', CARS[cfg.car]?.bike ? 'Fix the bike' : 'Fix the car']]), ...(roam ? [['F', 'Say yes: race, garage, photo'], ['G', 'Say no to a race'], ['M', 'Map']] : [['R', 'Hold to restart. A tap helps if you are stuck'], ['M', 'Music on or off']]), ['N', 'Next track'], ['J', 'Next artist or playlist'], ['B', 'Sound on or off']]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
          </section>
          {(duel || way) && <aside className="rl-pause__map"><p><b>{(duel ? duel.route : way).name}</b><span>{about(duel ? duel.route : way)}</span></p><DuelMap ref={(c) => { chart.current = c; if (c && ticked.current) c.tick(ticked.current); }} route={duel ? duel.route : way} whole /></aside>}
        </div>
      )}

      {more && (phase === 'garage' || paused) && <section className="rl-more" aria-label="More options"><header><h2>More</h2><button type="button" className="rl-x" aria-label="Close" onClick={() => setMore(false)}>×</button></header>{phase === 'garage' && <div className="rl-more__go"><button type="button" className="rl-btn" onClick={photo} disabled={!ready || laying || want}>Take a photo</button><Link className="rl-btn" to="/">Portfolio</Link></div>}{options}<small className="rl-credit">Tokyo: {credit}</small></section>}

      {bench && phase === 'garage' && <section className="rl-more" aria-label="Tune the car"><header><h2>Tune</h2><button type="button" className="rl-x" aria-label="Close" onClick={() => setBench(false)}>×</button></header>{hasGears && <Seg label="Gears" value={cfg.gears || 'auto'} options={[['auto', 'AUTOMATIC'], ['manual', 'MANUAL']]} onChange={(v) => update({ gears: v })} />}<Tune tune={cfg.tune} onChange={(tune) => update({ tune })} /></section>}
      {panel === 'map' && <WorldMap duel={phase === 'race' && duel ? duel.route : null} diary={diary} files={getBestBy('rl:files') || []} metric={metric} pick={phase === 'garage' ? from || { map: mapOf(cfg.map), s: art(cfg.map).home, flip: false } : null} you={phase === 'race' ? where() : null} go={phase === 'garage' ? 'Start here' : 'Go there'} onGo={goTo} onRace={(id, map) => begin({ mode: 'race', map, route: id })} onClose={drop} />}
      {panel === 'races' && phase === 'garage' && race && <RaceMenu cfg={cfg} metric={metric} eng={eng} onRivals={(p) => { update(p); eng()?.uiSound('ui'); }} onGo={(r) => pickRace(r, true)} onClose={(r) => pickRace(r, false)} />}
      {panel === 'photo' && <PhotoRoom game={game} garage={phase === 'garage'} end={phase === 'end'} back={from0 === 'Pause' || from0 === 'Results' ? 'Back' : from0} touch={touch} calm={cfg.effects === 'reduced'} onClose={drop} />}
      {panel === 'garage' && phase === 'race' && (
        <section className="rl-stop" role="dialog" aria-modal="true" aria-label="Garage">
          <h2>Garage</h2><p>{car.blurb}</p>
          {carsRow}{dressBtn}
          <button type="button" className="rl-btn rl-btn--go" onClick={drop} autoFocus>Drive on</button>
        </section>
      )}

      {coat && (phase === 'garage' || panel === 'garage') && <Customise cfg={{ ...cfg, weather: engineCfg.weather, time: engineCfg.time }} unlocks={unlocks} metric={metric} eng={eng} update={update} onTab={setSide1} onClose={() => setCoat(false)} driving={phase === 'race'} sound={() => eng()?.uiSound('ui')} circuit={(k) => <CircuitMap id={k} />} />}

      {nab && <BustedCard b={nab} touch={touch} pad={pads} main={nab.over ? { text: NAB.again, do: () => begin() } : { text: NAB.drive, do: letGo }}
        others={nab.over ? [{ text: NAB.free, do: letGo }, { text: NAB.garage, do: garage }, { text: NAB.more, do: () => { setNab(null); live.current.nab = null; setShown(true); } }] : [{ text: NAB.garage, do: garage }]} />}

      {lit && phase === 'end' && final && shown && <WorldEnd main={mainBtn} e={placed(final, raceNow()?.light?.me.id || cfg.light)} mine={raceNow()?.light?.me.id || cfg.light} clock={clock} onAgain={() => begin()} onLobby={garage} />}
      {phase === 'end' && final && shown && !lit && (
        <div className={`rl-end ${final.bill ? 'rl-end--season' : ''}`} role="dialog" aria-label="Results">
          <section>
            <header className={`rl-end__head ${final.k}`}><h2>{final.title}</h2><p>{final.line}</p></header>
            {final.bill && <Bill b={final.bill} />}
            {final.news.length > 0 && <p className="rl-news">Unlocked: {final.news.join(' and ')}</p>}
            {final.duel && <RouteMap route={final.way} className="rl-end__map" />}
            {final.duel ? (
              <div className="rl-figs">
                <div><span>You</span><b>{final.duel.late || final.reason !== 'finish' ? '-' : clock(final.time)}</b></div>
                {final.his > 0 && final.reason === 'finish' && <div><span>{cap(final.duel.who)}</span><b>{clock(final.his)}</b></div>}
                <div><span>Top speed</span><b>{figure('speed', final.top * 3.6, metric)}</b></div>
              </div>
            ) : final.way && !final.way.loop ? (
              <div className="rl-figs">
                {final.value > 0 && <div><span>{final.way.kind === 'speed' ? 'Top speed' : 'Drift points'}{final.rec?.best ? <em>new record</em> : ''}</span><b>{figure(final.way.kind, final.value, metric)}</b></div>}
                {final.time > 0 && final.reason === 'finish' && <div><span>Time{!final.value && (final.rec ? final.rec.best : final.isBest) ? <em>new record</em> : ''}</span><b>{clock(final.time)}</b></div>}
                {(final.rec?.old || (final.mode === 'trial' && final.prev?.t)) > 0 && <div><span>{(final.rec ? final.rec.best : final.isBest) ? 'Old record' : 'Record'}</span><b>{final.value > 0 ? figure(final.way.kind, final.rec.old, metric) : clock(final.rec?.old || final.prev.t)}</b></div>}
                {final.way.kind !== 'speed' && <div><span>Top speed</span><b>{figure('speed', final.top * 3.6, metric)}</b></div>}
              </div>
            ) : final.best > 0 || racy(final.mode) ? (
              <div className="rl-figs">
                {racy(final.mode) && final.reason === 'finish' && <div><span>Time</span><b>{clock(final.time)}</b></div>}
                {final.best > 0 && <div><span>Best lap{final.isBest ? <em>new record</em> : ''}</span><b>{clock(final.best)}</b></div>}
                {final.best > 0 && final.prev && <div><span>{final.isBest ? 'Old record' : 'Record'}</span><b>{clock(final.prev.t)}</b></div>}
                {(!final.best || !final.prev) && <div><span>Top speed</span><b>{Math.round(final.top * 3.6 * (metric ? 1 : 0.6214))}<i>{metric ? 'km/h' : 'mph'}</i></b></div>}
              </div>
            ) : <div className="rl-figs"><div><span>Driven</span><b>{(final.dist / 1000).toFixed(1)}<i>km</i></b></div><div><span>Top speed</span><b>{Math.round(final.top * 3.6 * (metric ? 1 : 0.6214))}<i>{metric ? 'km/h' : 'mph'}</i></b></div></div>}
            {((drift, chase) => (drift || chase) && <><div className="rl-figs rl-figs--more">
              {drift && final.way?.kind !== 'drift' && <div><span>Chain points</span><b>{num(final.score)}</b></div>}{drift && final.score > final.chainBest * 1.01 && <div><span>Best chain</span><b>{num(final.chainBest)}</b></div>}{drift && cfg.gears === 'manual' && <div><span>Perfect shifts</span><b>{final.perfects}</b></div>}
              {chase && <div><span>{chase.label}</span><b>{chase.value}</b></div>}{chase && <div><span>Best chase</span><b>{num(chase.best)}</b></div>}
            </div>{chase?.note && <p className="rl-kept">{chase.note}</p>}</>)(final.chainBest > 0 && final.mode !== 'zen', chaseFigure(final))}
            {final.lands != null && <div className="rl-figs rl-figs--more"><div><span>Blows landed</span><b>{final.lands} of {final.swings}</b></div>{!final.bill && <div><span>Knock downs</span><b>{final.downs}</b></div>}<div><span>Falls</span><b>{final.falls}</b></div></div>}
            {final.slow && <p className="rl-kept">{ENDS.slowed}</p>}
            {final.splitsOf && !final.value && !final.bill && (
              <ol className="rl-splits">{(final.plan?.sectors || loop.SECTORS).map((s, i) => { const d = final.prev?.splits ? ofSplit(i) - ofPrev(i) : null; return <li key={s.name}><span>{cap(s.name)}</span><b>{ofSplit(i).toFixed(2)}</b>{d != null && <em className={d < 0 ? 'up' : 'down'}>{delta(d)}</em>}</li>; })}</ol>
            )}
            {racy(final.mode) && final.reason === 'finish' && !final.duel && <ol className="rl-table">{final.standings.map((s, i) => <li key={s.name} className={s.you ? 'you' : ''}><i>{i + 1}</i><span>{s.you ? 'You' : cap(s.name)}</span><b>{s.value != null ? figure(final.way.kind, s.value, metric) : s.home ? (i ? `+${(s.home - final.standings[0].home).toFixed(1)}` : clock(s.home, 1)) : 'on the road'}</b></li>)}</ol>}
            {final.mode !== 'trial' && !final.way && (
              <div className="rl-opened">
                <h3>{final.found.length ? `${final.found.length} case ${final.found.length === 1 ? 'file' : 'files'} found. Open one:` : 'No case files this time. Look for the yellow folders.'}</h3>
                {final.found.length > 0 && <ul>{final.found.map((i) => projects[i] && <li key={i}><Link to={`/p/${projects[i].slug}`}>{projects[i].title}</Link></li>)}</ul>}
              </div>
            )}
            <div className="rl-end__btns">
              <button ref={mainBtn} type="button" className="rl-btn rl-btn--go" onClick={() => (final.bill?.passed && final.bill.next ? rideOn(final.bill.next) : begin())}>{final.bill?.passed && final.bill.next ? `Next: ${final.bill.next.name}` : final.duel && final.pos === 1 && final.reason === 'finish' ? `Next: ${cap(foeOf(beaten(final.way)).name)}` : final.duel ? DUEL.again : racy(final.mode) ? 'Race again' : 'Go again'}</button>
              {final.bill?.passed && final.bill.next && <button type="button" className="rl-btn" onClick={() => begin()}>Race again</button>}
              {origin.current ? <button type="button" className="rl-btn" onClick={driveOn}>Free drive</button> : race && final.mode !== 'brawl' && <button type="button" className="rl-btn" onClick={() => { garage(); setPanel('races'); live.current.panel = 'races'; }}>Pick a race</button>}
              <button type="button" className="rl-btn" onClick={garage}>Garage</button>
              <button type="button" className="rl-btn" onClick={photo}>Photo</button>
              {final.mode !== 'trial' && final.best > 0 && (!final.way || final.way.loop) ? <button type="button" className="rl-btn rl-again" onClick={() => begin({ mode: 'trial' })}>Beat that lap</button> : null}
              <Link className="rl-btn" to="/arcade">Back to arcade</Link>
            </div>
          </section>
        </div>
      )}

    </main>
  );
}
