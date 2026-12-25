// ITO 糸: one night, eight deliveries, two grapple lines over a printed-comic Tokyo.
import { useCallback, useEffect, useRef, useState } from 'react';
import { MISSIONS, medalFor, better } from './sim/missions.js';
import { STORY } from './story.js';
import { loadFonts } from './render/fonts.js';
import { Loading } from '../../components/GameFrame.jsx';
import GameBar from '../../components/GameBar.jsx';
import TurnHint from '../../components/TurnHint.jsx';
import { useAwake } from '../../lib/awake.js';
import { on as isFull, subscribe as onFull } from '../../lib/fullscreen.js';

const engine = () => import('./engine.js'); engine().catch(() => {}); // on its way as soon as this file is here

const KEY = 'nc2:ito3';
const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };
const DEFAULT_SETTINGS = { quality: 'auto', sens: 1, invertY: false, assist: true, sound: true, music: true };
const fmt = (t) => { if (t == null || !isFinite(t)) return '0:00.0'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(1).padStart(4, '0')}`; };
// a mission's score in words: time, heat, glass or the gap to the drone
export const score = (m, v) => (m.kind === 'heat' ? `${v}% hot` : m.kind === 'glass' ? `${v}% whole` : m.kind === 'race' ? `${v >= 0 ? '+' : ''}${v.toFixed(1)} s` : fmt(v));
const touchDevice = () => typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window);
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOUR = { dusk: 'Dusk', night: 'Night', late: 'Small hours', dawn: 'Dawn', sunset: 'Sunset' };

let making = null; // the engine that is being put together: all of them share their light, so one at a time
export default function Ito({ onExit }) {
  const canvasRef = useRef(null), engineRef = useRef(null), hudRef = useRef(null);
  const [screen, setScreen] = useState('loading'); // loading | title | jobs | play | results | nogl
  const [paused, setPaused] = useState(false);
  const [panel, setPanel] = useState(null); // null | 'settings' | 'album'
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...load(KEY, {}).settings }));
  const [best, setBest] = useState(() => load(KEY, {}).best || {});
  const [album, setAlbum] = useState(() => load(KEY, {}).album || {});
  const [result, setResult] = useState(null);
  const [tut, setTut] = useState(-1);
  const [mode, setMode] = useState(null); // { kind: 'run', n } | { kind: 'free' }
  const [photo, setPhoto] = useState(null); // null | { shot }
  const [touch] = useState(touchDevice);
  const [lostGl, setLostGl] = useState(false);
  const [toast, setToast] = useState(null);
  const [radio, setRadio] = useState(null);
  const cutSaid = useRef(false), toastT = useRef(0), later = useRef([]);
  const say = useCallback((text, who = STORY.who) => { setRadio({ text, who, key: Math.random(), at: performance.now() }); engineRef.current?.sfx('radio'); }, []);
  const soon = (f, ms) => { later.current.push(setTimeout(f, ms)); };
  const pop = (text) => { setToast(text); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(null), 1900); };
  const screenRef = useRef(screen); screenRef.current = screen;
  const pausedRef = useRef(paused); pausedRef.current = paused;
  const persist = useCallback((patch) => { save(KEY, { ...load(KEY, {}), ...patch }); }, []);
  const done = MISSIONS.filter((m) => best[m.id] != null).length;

  // ---------- engine lifecycle ----------
  useEffect(() => {
    let disposed = false, eng = null;
    (async () => {
      const fonts = loadFonts(), { createIto } = await engine();
      if (disposed) return;
      await fonts;
      if (disposed || !canvasRef.current) return;
      const saved = load(KEY, {}), b = saved.best || {};
      await making; if (disposed) return; // left and come back while the last one was still being made
      let failed = null; const made = createIto(canvasRef.current, { reduced: reducedMotion(), settings: { ...DEFAULT_SETTINGS, ...saved.settings }, ghosts: ghosts(), coach: b.first == null, finished: b.dawn != null, onEvent: (e) => onEventRef.current(e), onHud: (d) => hudRef.current && hudRef.current(d) });
      making = made.then((e) => { if (disposed) e.dispose(); else eng = e; }, (err) => { failed = err; }); await making;
      if (disposed) return;
      if (failed) { console.warn('ITO: WebGL setup failed', failed); setScreen('nogl'); return; }
      if (saved.cranes) { const c = eng.S.cranes; saved.cranes.split('').forEach((x, i) => { if (x === '1' && i < c.length) c[i] = 1; }); eng.S.craneCount = [...c].filter(Boolean).length; }
      await eng.ready; if (disposed) return;
      engineRef.current = eng;
      setScreen('title');
      window.__game = {
        id: 'ito', engine: eng, sim: eng.sim,
        get input() { return eng.sim.input; },
        state: () => ({ ...eng.state(), screen: screenRef.current, ui: { paused: pausedRef.current } }),
        advance: (sec) => eng.advance(sec),
        reset: () => { eng.begin('title'); setScreen('title'); setPaused(false); },
        startRun: (n) => startRun(n), startFree: () => startFree(),
        bot: (on) => eng.bot(on), look: (y, p) => eng.look(y, p), pause: (on = true) => doPause(on), stats: () => eng.stats(),
      };
    })();
    const L = later.current;
    return () => {
      disposed = true; L.forEach(clearTimeout); clearTimeout(toastT.current);
      if (eng) eng.dispose();
      engineRef.current = null;
      if (window.__game && window.__game.id === 'ito') delete window.__game;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- flows ----------
  const quiet = () => { later.current.forEach(clearTimeout); later.current.length = 0; setRadio(null); };
  const enter = (m) => { setMode(m); setScreen('play'); setPaused(false); setPanel(null); setResult(null); setPhoto(null); quiet(); engineRef.current.audioStart(); };
  const startRun = useCallback((n) => {
    const e = engineRef.current; if (!e) return;
    const b = load(KEY, {}).best || {};
    e.setGhosts(ghosts()); e.setStory({ coach: b.first == null, finished: b.dawn != null });
    e.begin('run', n); enter({ kind: 'run', n }); setTut(n === 0 && b.first == null ? 0 : -1);
    soon(() => say(STORY.jobs[MISSIONS[n].id].start), 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [say]);
  const startFree = useCallback((morning = false) => {
    const e = engineRef.current; if (!e) return;
    e.setStory({ coach: false, finished: morning || (load(KEY, {}).best || {}).dawn != null });
    if (morning) e.begin('free', 'dawn'); else e.begin('free');
    enter({ kind: 'free' }); setTut(-1);
    const L = morning ? STORY.morning : STORY.free;
    soon(() => say(L[0]), morning ? 1200 : 700); soon(() => say(L[1]), 14000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [say]);
  const toMenu = useCallback((to = 'title') => { const e = engineRef.current; if (!e) return; e.begin('title'); setMode(null); setScreen(to); setPaused(false); setPanel(null); setPhoto(null); setResult(null); quiet(); }, []);
  const doPause = useCallback((on) => {
    const e = engineRef.current; if (!e || screenRef.current !== 'play') return;
    e.pause(on); setPaused(on); if (!on) { setPanel(null); e.audioStart(); } // a phone call takes the sound away until the next touch
    e.sfx(on ? 'uiback' : 'ui');
  }, []);
  const play = useCallback(() => {
    engineRef.current?.audioStart(); engineRef.current?.sfx('ui');
    if ((load(KEY, {}).best || {}).first == null) startRun(0); else setScreen('jobs'); // first time: straight into the air
  }, [startRun]);
  const setCam = useCallback((on) => { const e = engineRef.current; if (!e) return; e.photo(on); setPhoto(on ? { shot: null } : null); if (on && document.pointerLockElement == null) e.sfx('ui'); }, []);
  const shoot = useCallback(() => {
    const e = engineRef.current; if (!e) return;
    const shot = e.snap(); setPhoto({ shot });
    if (document.pointerLockElement) document.exitPointerLock?.();
    if (shot.sight) setAlbum((a) => { if (!a[shot.sight]) { say(STORY.photo[shot.sight]); } const n = { ...a, [shot.sight]: 1 }; persist({ album: n }); return n; });
  }, [persist, say]);

  // ---------- engine events ----------
  const onEventRef = useRef(() => {});
  onEventRef.current = (ev) => {
    const e = engineRef.current;
    switch (ev.type) {
      case 'escape':
        if (ev.hidden) { if (!photo && !result && !pausedRef.current) doPause(true); break; } // gone to a call or another page: it waits
        if (photo) { setCam(false); break; }
        if (result) break;
        if (panel) { setPanel(null); break; }
        if (screenRef.current === 'play') doPause(!pausedRef.current); else if (screenRef.current === 'jobs') setScreen('title');
        break;
      case 'menu': { // keys and pad on any menu: move the light, press it
        const root = canvasRef.current?.parentElement; if (!root) break;
        if (ev.back) { if (screenRef.current === 'jobs') setScreen('title'); else if (panel) setPanel(null); else if (pausedRef.current) doPause(false); break; }
        const list = [...root.querySelectorAll('button:not([disabled]), a[href]')].filter((b) => b.offsetParent && !b.closest('.ito-hud') && !b.classList.contains('ito-pausebtn')), i = list.indexOf(document.activeElement);
        if (ev.ok) (i >= 0 ? list[i] : root.querySelector('[data-next="1"] .ito-tag') || root.querySelector('.ito-btn--go') || list[0])?.click();
        else if (list.length) list[i < 0 ? 0 : (i + ev.d + list.length) % list.length].focus();
        break;
      }
      case 'cut': if (!cutSaid.current) { cutSaid.current = true; say(STORY.cut); soon(() => say(STORY.jobs.drone.late), 6000); } break;
      case 'go': if (touch && radio) { const k = radio.key; soon(() => setRadio((v) => (v && v.key === k ? null : v)), Math.max(0, (tut >= 0 ? 1200 : 3800) - (performance.now() - radio.at))); } break; // on a phone the lesson needs the room, and after it the first knot does
      case 'tut': setTut(ev.step); if (ev.step >= 4) soon(() => setTut(-1), 1500); break;
      case 'restart': quiet(); setResult(null); if (screenRef.current === 'results') setScreen('play'); setTut(mode && mode.kind === 'run' && mode.n === 0 && best.first == null ? 0 : -1); break;
      case 'photo': setCam(ev.on); break;
      case 'shutter': if (photo && !photo.shot) shoot(); else if (photo) setPhoto({ shot: null }); break;
      case 'hour': pop(HOUR[ev.hour]); break;
      case 'district': if (screenRef.current === 'play' && mode && mode.kind === 'free' && e) { const D = ['Neon Row', 'The Towers', 'Trackside', 'Old Quarter', 'Garden Side']; pop(D[ev.d]); } break;
      case 'ring': { if (!mode || mode.kind !== 'run') break; const mid = STORY.jobs[MISSIONS[mode.n].id].mid; if (ev.i + 1 === mid[0]) say(mid[1]); break; }
      case 'fell': pop('Back on the roof of the train'); break;
      case 'finish': {
        const n = ev.idx, m = MISSIONS[n], prev = best[m.id], isBest = better(m, ev.v, prev);
        if (isBest) { const nb = { ...best, [m.id]: ev.v }; setBest(nb); persist({ best: nb }); save(`${KEY}:g${n}`, e.S.ghostRec.slice()); e.setGhosts(ghosts()); }
        if (m.id === 'first') e.setStory({ coach: false });
        setResult({ n, v: ev.v, t: ev.t, top: ev.top, chain: ev.chain, isBest, prev, medal: ev.medal });
        setRadio(null); setTut(-1);
        if (document.pointerLockElement) document.exitPointerLock?.();
        break;
      }
      case 'results': setScreen('results'); break;
      case 'crane': {
        persist({ cranes: Array.from(e.S.cranes).join('') });
        pop(`Paper crane ${ev.count} of ${ev.total}`);
        if (STORY.cranes[ev.count]) say(STORY.cranes[ev.count]);
        break;
      }
      case 'contextlost': setLostGl(true); break;
      default:
    }
  };

  // losing pointer lock in flight (Esc in the browser) pauses
  useEffect(() => {
    const onLock = () => { if (!document.pointerLockElement && screenRef.current === 'play' && !pausedRef.current && !engineRef.current?.S.run?.done && !photoRef.current) doPause(true); };
    document.addEventListener('pointerlockchange', onLock);
    return () => document.removeEventListener('pointerlockchange', onLock);
  }, [doPause]);
  const photoRef = useRef(photo); photoRef.current = photo;
  // so does losing the window, or leaving full screen
  useEffect(() => {
    const hold = () => { if (screenRef.current === 'play' && !pausedRef.current && !photoRef.current && !engineRef.current?.S.run?.done) doPause(true); };
    const un = onFull(() => { if (!isFull()) hold(); });
    window.addEventListener('blur', hold);
    return () => { un(); window.removeEventListener('blur', hold); };
  }, [doPause]);

  const updateSettings = (patch) => { const s = { ...settings, ...patch }; setSettings(s); persist({ settings: s }); engineRef.current?.setSettings(patch); engineRef.current?.sfx('ui'); };
  const playing = screen === 'play', live = playing && !paused && !result && !photo;
  const nextJob = MISSIONS.findIndex((m) => best[m.id] == null);
  useAwake(playing && !paused && !result);
  const bar = <GameBar sound={settings.sound} onSound={(on) => updateSettings({ sound: on })} onExit={onExit} />;
  // one message at a time on a phone, all in one place: Hana first, then a short note, then the lesson
  const hana = radio && playing && !paused && !result && (!photo || (photo.shot && photo.shot.sight)), note = toast && live && !(touch && hana), lesson = live && tut >= 0 && !(touch && (hana || note));

  return (
    <div className={`ito ${live ? 'ito--playing' : ''} ${touch ? 'ito--touch' : ''} ${hana || note || lesson ? 'ito--told' : ''}`}>
      <canvas ref={canvasRef} className="ito__canvas" aria-label="ITO game view" tabIndex={0} />
      {screen === 'loading' && <Loading />}
      {screen === 'nogl' && <Card title="WebGL 2 is off"><p>ITO needs WebGL 2. Try another browser, or turn hardware acceleration on.</p><button type="button" className="ito-btn" onClick={onExit}>Back to the arcade</button></Card>}
      {lostGl && <Card title="Graphics reset"><p>The graphics card dropped the scene. Reload to carry on.</p><button type="button" className="ito-btn ito-btn--go" onClick={() => window.location.reload()}>Reload</button><button type="button" className="ito-btn" onClick={onExit}>Arcade</button></Card>}
      {screen === 'title' && !panel && (
        <div className="ito-title">
          <div className="ito-title__card">
            <div className="ito-logo" aria-hidden="true"><span className="ito-logo__kanji">糸</span><span className="ito-logo__latin">ITO</span></div>
            <h1 className="sr-only">ITO</h1>
            <p className="ito-title__premise">{STORY.premise}</p>
            <TurnHint />
            <nav className="ito-title__menu">
              <button type="button" className="ito-btn ito-btn--go" autoFocus onClick={play}>{done ? `Deliveries ${done}/8` : 'Start the first delivery'}</button>
              <div className="ito-row"><button type="button" className="ito-btn" onClick={() => startFree()}>Free roam</button><button type="button" className="ito-btn" onClick={() => setPanel('settings')}>Settings</button></div>
              {bar}
            </nav>
          </div>
        </div>
      )}
      {screen === 'jobs' && !panel && <Jobs best={best} next={nextJob} onRun={startRun} onBack={() => setScreen('title')} />}
      {playing && !photo && !result && <Hud register={(fn) => { hudRef.current = fn; }} mode={mode} touch={touch} album={album} onPhoto={() => setCam(true)} onHour={() => engineRef.current?.nextHour()} hidden={paused} told={!!(hana || note || lesson)} />}
      {lesson && <Coach step={tut} touch={touch} />}
      {live && touch && <TouchControls engine={engineRef} />}
      {live && <button type="button" className="ito-pausebtn" onClick={() => doPause(true)} aria-label="Pause"><i /><i /></button>}
      {note && <div className="ito-toast" role="status">{toast}</div>}
      {hana && <Dispatch key={radio.key} who={radio.who} text={radio.text} low={!!photo} onClose={() => setRadio(null)} />}
      {photo && <Viewfinder photo={photo} touch={touch} engine={engineRef} onShoot={shoot} onAgain={() => setPhoto({ shot: null })} onClose={() => setCam(false)} />}
      {paused && !panel && (
        <Card title="Paused" label="Paused">
          <button type="button" className="ito-btn ito-btn--go" autoFocus onClick={() => doPause(false)}>Resume</button>
          <div className="ito-row"><button type="button" className="ito-btn ito-btn--wide" onClick={() => { doPause(false); engineRef.current?.restart(); }}>Start again</button><button type="button" className="ito-btn" onClick={() => setPanel('settings')}>Settings</button><button type="button" className="ito-btn" onClick={() => toMenu(mode && mode.kind === 'run' ? 'jobs' : 'title')}>{mode && mode.kind === 'run' ? 'Deliveries' : 'Title'}</button></div>
          {!touch && <dl className="ito-keys">{[['Space', 'swing (hold, let go)'], ['Shift', 'dash'], ['E', 'zip to a ledge'], ['C', 'dive'], ['WASD', 'steer'], ['R', 'start again']].map(([k, v]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{v}</dd></div>)}</dl>}
          {bar}
        </Card>
      )}
      {panel === 'settings' && <Settings touch={touch} settings={settings} onChange={updateSettings} onClose={() => setPanel(null)} />}
      {screen === 'results' && result && <Results r={result} touch={touch} onNext={() => startRun((result.n + 1) % 8)} onRetry={() => engineRef.current?.restart()} onMenu={() => toMenu('jobs')} onFree={() => startFree(true)} onExit={onExit} />}
    </div>
  );
}
const ghosts = () => MISSIONS.map((_, n) => load(`${KEY}:g${n}`, null));

function Card({ title, label, className = '', children }) {
  return <div className="ito__center ito__scrim"><div className={`ito-panel ${className}`} role="dialog" aria-modal="true" aria-label={label || title}><h2>{title}</h2>{children}</div></div>;
}

// Hana on the radio: one small plate, never over the courier; leaves by itself, tap to dismiss
function Dispatch({ text, who, onClose, low }) {
  useEffect(() => { const t = setTimeout(onClose, Math.max(4500, text.length * 68)); return () => clearTimeout(t); }, [text, onClose]);
  return <button type="button" className={`ito-radio ${low ? 'ito-radio--low' : ''}`} onClick={onClose} aria-label={`${who}: ${text} Tap to dismiss`}><b aria-hidden="true">花</b><span aria-live="polite">{text}</span></button>;
}

function Medal({ m, big }) { return <i className={`ito-medal ito-medal--${m || 'none'} ${big ? 'ito-medal--big' : ''}`} aria-label={m || 'no medal yet'} />; }

// eight parcel tags on one thread
function Jobs({ best, next, onRun, onBack }) {
  const pick = next < 0 ? 7 : next;
  return (
    <div className="ito__center ito__scrim ito__scrim--deep">
      <div className="ito-jobs" role="dialog" aria-label="Choose a delivery">
        <header><h2>Tonight’s deliveries</h2><button type="button" className="ito-btn ito-btn--quiet" onClick={onBack}>Back</button></header>
        <ol>
          {MISSIONS.map((m, n) => {
            const v = best[m.id], md = v != null ? medalFor(m, { v }) : null;
            return (
              <li key={m.id} data-next={n === pick ? '1' : '0'} data-done={v != null ? '1' : '0'}>
                <button type="button" className={`ito-tag ito-tag--${m.hour}`} onClick={() => onRun(n)} autoFocus={n === pick}>
                  <span className="ito-tag__top"><b>{n + 1}</b><em>{m.jp}</em></span>
                  <strong>{m.name}</strong>
                  <span className="ito-tag__line">{STORY.jobs[m.id].card}</span>
                  <span className="ito-tag__foot">{v != null ? <><Medal m={md} />{score(m, v)}</> : <span>{m.item}</span>}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

function Hud({ register, mode, touch, album, onPhoto, onHour, hidden, told }) {
  const r = { time: useRef(null), ring: useRef(null), bar: useRef(null), barT: useRef(null), mark: useRef(null), markD: useRef(null), cut: useRef(null), cutD: useRef(null), dash: useRef(null), chain: useRef(null), cranes: useRef(null), noline: useRef(null), speed: useRef(null), root: useRef(null) };
  const m = mode && mode.kind === 'run' ? MISSIONS[mode.n] : null;
  const box = useRef({ W: 0, H: 0 }); // the edges of the glass, read again when it changes
  useEffect(() => {
    register((d) => {
      const glass = (r.mark.current || r.cut.current)?.parentElement, W = glass ? glass.clientWidth : 0, H = glass ? glass.clientHeight : 0; // asked before anything is written, so the page is not laid out twice a picture
      const flag = (e, k, v) => { if (e.dataset[k] !== v) e.dataset[k] = v; };
      const set = (e, t) => { if (e.current && e.current.textContent !== t) e.current.textContent = t; };
      if (d.t != null) set(r.time, fmt(d.t));
      if (d.rings) set(r.ring, `${d.ring}/${d.rings}`);
      if (r.speed.current) r.speed.current.style.setProperty('--f', String(Math.min(1, d.speed / 54)));
      if (r.dash.current) { const k = r.dash.current.children; for (let i = 0; i < k.length; i++) k[i].style.setProperty('--f', String(Math.max(0, Math.min(1, d.dash - i)))); }
      if (r.chain.current) { set(r.chain, d.chain >= 3 ? `${d.chain}` : ''); flag(r.chain.current.parentElement, 'on', d.chain >= 3 ? '1' : '0'); }
      if (r.bar.current) {
        const v = d.kind === 'heat' ? d.heat / 100 : d.kind === 'glass' ? d.hp / 100 : d.kind === 'race' ? Math.max(0, Math.min(1, 0.5 - d.lead / 160)) : d.kind === 'seek' ? Math.max(0.04, Math.min(1, 1 - (d.near - 6) / 130)) : 0;
        r.bar.current.style.setProperty('--f', v.toFixed(3)); flag(r.bar.current, 'low', (d.kind === 'heat' || d.kind === 'glass') && v < 0.35 ? '1' : '0');
        set(r.barT, d.kind === 'heat' ? `${Math.round(d.heat)}% hot` : d.kind === 'glass' ? `${Math.round(d.hp)}% whole` : d.kind === 'race' ? (d.lead < 0 ? 'You lead' : 'It leads') : d.kind === 'seek' ? (d.near < 14 ? 'Right here' : d.near < 40 ? 'Very close' : d.near < 90 ? 'Closer' : 'Far') : '');
      }
      if (r.cranes.current) set(r.cranes, `${d.cranes}/${d.totalCranes}`);
      if (r.noline.current) flag(r.noline.current, 'on', d.noLine ? '1' : '0');
      const pin = (k, kd, d) => {
        if (!k) return;
        if (!d || d.dist == null) k.style.display = 'none';
        else {
          k.style.display = '';
          const host = k.parentElement, b = box.current;
          if (b.W !== W || b.H !== H) { const s = getComputedStyle(host); Object.assign(b, { W, H, l: parseFloat(s.paddingLeft) + 26, r: parseFloat(s.paddingRight) + 26, b: parseFloat(s.paddingBottom) }); }
          // on a phone an arrow keeps out of the thumbs' way and under whatever is being said
          const side = touch && W > H, tall = touch && W < 760 && !side, far = side && !d.on, told = touch && host.dataset.told === '1';
          const L = b.l + (far ? 104 : 0), R = W - b.r - (far ? 178 : 0), T = tall && told ? 226 : side && told ? 112 : 96, Bt = side ? H * 0.54 : H - (touch ? b.b + 216 : 60);
          let X = (d.sx * 0.5 + 0.5) * W, Y = (-d.sy * 0.5 + 0.5) * H;
          if (d.on) Y -= Math.min(0.28 * H, (d.rr || 0) * 0.5 * H) + 20;
          if (!d.on || X < L || X > R || Y < T || Y > Bt) {
            const cx = W / 2, cy = (T + Bt) / 2; let ux = X - cx, uy = Y - cy; if (!d.on) { ux = Math.cos(d.ang); uy = -Math.sin(d.ang); }
            const kx = ux > 0 ? (R - cx) / ux : ux < 0 ? (L - cx) / ux : 1e9, ky = uy > 0 ? (Bt - cy) / uy : uy < 0 ? (T - cy) / uy : 1e9, q = Math.min(kx, ky);
            if (!d.on || q < 1) { X = cx + ux * q; Y = cy + uy * q; }
          }
          k.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px)`; flag(k, 'off', d.on ? '0' : '1'); k.style.setProperty('--a', `${-d.ang}rad`);
          set(kd, `${Math.round(d.dist)} m`);
        }
      };
      pin(r.mark.current, r.markD, d); pin(r.cut.current, r.cutD, d.cut);
    });
    return () => register(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const bar = m && ['heat', 'glass', 'race', 'seek'].includes(m.kind);
  return (
    <div className="ito-hud" style={hidden ? { visibility: 'hidden' } : undefined} data-told={told ? '1' : '0'} ref={r.root}>
      {m && (
        <div className="ito-hud__job" aria-hidden="true">
          <span className="ito-hud__name">{m.name}</span>
          {bar ? <span className={`ito-hud__bar ito-hud__bar--${m.kind}`} ref={r.bar}><i /><b ref={r.barT} /></span> : <span className="ito-hud__time" ref={r.time}>0:00.0</span>}
          <span className="ito-hud__knots"><i /><b ref={r.ring} /></span>
        </div>
      )}
      {!m && (
        <div className="ito-hud__free">
          <span className="ito-hud__knots ito-hud__knots--crane" aria-label="Paper cranes found"><i /><b ref={r.cranes} /></span>
          <button type="button" onClick={onPhoto}><i className="ito-ic ito-ic--cam" />{Object.keys(album).length}/8 {!touch && <kbd>F</kbd>}<span className="sr-only">Take a photograph</span></button>
          <button type="button" onClick={onHour}><i className="ito-ic ito-ic--sun" />{!touch && <kbd>T</kbd>}<span className="sr-only">Change the time of day</span></button>
        </div>
      )}
      <div className="ito-hud__self" aria-hidden="true"><span className="ito-hud__speed" ref={r.speed}><i /></span><span className="ito-hud__dash" ref={r.dash}><i /><i /><i /></span></div>
      <div className="ito-hud__chain" data-on="0" aria-hidden="true"><b ref={r.chain} /><span>in a row</span></div>
      {m && <div className="ito-hud__mark" ref={r.mark} style={{ display: 'none' }} aria-hidden="true"><i /><span ref={r.markD} /></div>}
      {m && m.cut && <div className="ito-hud__mark ito-hud__mark--cut" ref={r.cut} style={{ display: 'none' }} aria-hidden="true"><i /><span ref={r.cutD} /></div>}
      <div className="ito-hud__noline" ref={r.noline} data-on="0" aria-hidden="true">Nothing to hold. Steer to a wall.</div>
    </div>
  );
}

const COACH = [
  { key: 'Hold Space', touch: 'Hold SWING', text: 'throws a line' },
  { key: 'Let go', touch: 'Let go', text: 'when you are rising' },
  { key: 'Again', touch: 'Again', text: 'hold on the way down, let go on the way up' },
  { key: 'Shift', touch: 'DASH', text: 'when you want more' },
  { key: 'Good', touch: 'Good', text: 'now follow the thread' },
];
function Coach({ step, touch }) {
  const s = COACH[Math.min(step, 4)];
  return <div className={`ito-coach ${step >= 4 ? 'is-done' : ''}`} role="status" aria-live="polite" key={step}><b>{touch ? s.touch : s.key}</b><span>{s.text}</span></div>;
}

function Viewfinder({ photo, touch, engine, onShoot, onAgain, onClose }) {
  const drag = useRef(null);
  const E = () => engine.current;
  if (photo.shot) {
    return (
      <div className="ito__center ito__scrim"><div className="ito-shot" role="dialog" aria-label="Your photograph">
        <img src={photo.shot.url} alt={photo.shot.name ? `Your photograph of ${photo.shot.name}` : 'Your photograph of the city'} />
        <div className="ito-row"><a className="ito-btn ito-btn--go" href={photo.shot.url} download={`ito-${photo.shot.sight || 'roofs'}.jpg`}>Save picture</a><button type="button" className="ito-btn" autoFocus onClick={onAgain}>Another</button><button type="button" className="ito-btn ito-btn--quiet" onClick={onClose}>Keep flying</button></div>
      </div></div>
    );
  }
  return (
    <div className="ito-view" onPointerDown={(e) => { if (e.target === e.currentTarget) { drag.current = [e.clientX, e.clientY]; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone */ } } }} onPointerMove={(e) => { if (drag.current) { E()?.touch.look(e.clientX - drag.current[0], e.clientY - drag.current[1]); drag.current = [e.clientX, e.clientY]; } }} onPointerUp={() => { drag.current = null; }} onWheel={(e) => E()?.zoom(e.deltaY * 0.03)}>
      <i className="ito-view__frame" aria-hidden="true" />
      <p>{touch ? 'Drag to look around' : 'Drag to look, scroll to zoom'}</p>
      <div className="ito-view__row">
        <button type="button" className="ito-btn" aria-label="Zoom out" onClick={() => E()?.zoom(8)}>−</button>
        <button type="button" className="ito-shutter" autoFocus aria-label="Take the photograph" onClick={onShoot} />
        <button type="button" className="ito-btn" aria-label="Zoom in" onClick={() => E()?.zoom(-8)}>+</button>
      </div>
      <button type="button" className="ito-btn ito-btn--quiet ito-view__x" onClick={onClose}>Close</button>
    </div>
  );
}

// the name and Done stay put, only the rows between them scroll: whatever has the focus, it opens at the top
function Settings({ settings, touch, onChange, onClose }) {
  const tog = (k, label) => <div className="ito-set__row"><span id={`ito-${k}`}>{label}</span><button type="button" role="switch" aria-labelledby={`ito-${k}`} aria-checked={!!settings[k]} className="ito-switch" onClick={() => onChange({ [k]: !settings[k] })}><i /></button></div>;
  return (
    <Card title="Settings" className="ito-panel--set">
      <div className="ito-set">
      <div className="ito-set__row"><span>Picture</span><div className="ito-seg">{['auto', 'low', 'balanced', 'high'].map((q) => <button type="button" key={q} aria-pressed={settings.quality === q} onClick={() => onChange({ quality: q })}>{q === 'balanced' ? 'mid' : q}</button>)}</div></div>
      <label className="ito-set__row"><span>Look speed</span><input type="range" min="0.3" max="2.5" step="0.1" value={settings.sens} onChange={(e) => onChange({ sens: +e.target.value })} /></label>
      {tog('invertY', 'Invert up and down')}{tog('assist', 'Camera follows for me')}{tog('sound', 'Sound')}{tog('music', 'Music')}
      </div>
      <button type="button" className="ito-btn ito-btn--go" autoFocus={!touch} onClick={onClose}>Done</button>
    </Card>
  );
}

function Results({ r, touch, onNext, onRetry, onMenu, onFree, onExit }) {
  const m = MISSIONS[r.n], j = STORY.jobs[m.id], last = r.n === 7;
  const goal = r.medal === 'gold' ? null : r.medal === 'silver' ? 'gold' : r.medal === 'bronze' ? 'silver' : 'bronze';
  return (
    <div className="ito-res" role="dialog" aria-label="Delivered">
      <div className="ito-res__card">
        <p className="ito-res__said"><q>{j.thanks}</q><cite>{j.who}</cite></p>
        <div className="ito-res__line"><Medal m={r.medal} big /><strong>{score(m, r.v)}</strong><span>{r.isBest && r.prev != null ? 'New best' : r.isBest ? 'First time' : `Best ${score(m, r.prev)}`}{goal && <><br />{STORY.medal[goal]} at {score(m, m.medals[goal])}</>}</span></div>
        <p className="ito-res__hana"><b aria-hidden="true">花</b>{j.end}</p>
        <div className="ito-row">
          {last ? <button type="button" className="ito-btn ito-btn--go" autoFocus onClick={onFree}>Fly in the morning</button> : <button type="button" className="ito-btn ito-btn--go" autoFocus onClick={onNext}>Next delivery</button>}
          <button type="button" className="ito-btn" onClick={onRetry}>Again{!touch && <kbd>R</kbd>}</button><button type="button" className="ito-btn ito-btn--quiet" onClick={onMenu}>All deliveries</button><button type="button" className="ito-btn ito-btn--quiet" onClick={onExit}>Back to the arcade</button>
        </div>
      </div>
    </div>
  );
}

function TouchControls({ engine }) {
  const stick = useRef(null), knob = useRef(null);
  const st = useRef({ id: null, x: 0, y: 0, lookId: null, lx: 0, ly: 0 });
  const E = () => engine.current;
  const root = useRef(null);
  useEffect(() => {
    const e = engine.current, letGo = () => {
      e?.touch.stick(0, 0); for (const k of ['swing', 'dash', 'zip', 'dive']) e?.touch.button(k, false);
      const s = st.current, n = knob.current; s.id = s.lookId = null; if (n) { n.dataset.on = '0'; n.removeAttribute('style'); }
      for (const b of root.current?.querySelectorAll('button') || []) b.dataset.on = '0';
    };
    window.addEventListener('resize', letGo); // the phone was turned: nothing is held any more, and the stick goes home
    return () => { window.removeEventListener('resize', letGo); letGo(); };
  }, [engine]);
  const grab = (e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } };
  const onStickDown = (e) => {
    const s = st.current; if (s.id !== null) return;
    s.id = e.pointerId; s.x = e.clientX; s.y = e.clientY; grab(e);
    const b = stick.current.getBoundingClientRect(); knob.current.style.left = `${e.clientX - b.left}px`; knob.current.style.top = `${e.clientY - b.top}px`; knob.current.dataset.on = '1';
  };
  const onStickMove = (e) => {
    const s = st.current; if (e.pointerId !== s.id) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y, R = 52, l = Math.hypot(dx, dy), k = l > R ? R / l : 1;
    E()?.touch.stick((dx * k) / R, (-dy * k) / R);
    knob.current.style.setProperty('--kx', `${dx * k}px`); knob.current.style.setProperty('--ky', `${dy * k}px`);
  };
  const onStickUp = (e) => { const s = st.current; if (e.pointerId !== s.id) return; s.id = null; E()?.touch.stick(0, 0); knob.current.dataset.on = '0'; knob.current.style.setProperty('--kx', '0px'); knob.current.style.setProperty('--ky', '0px'); };
  const onLookDown = (e) => { const s = st.current; if (s.lookId !== null) return; s.lookId = e.pointerId; s.lx = e.clientX; s.ly = e.clientY; grab(e); };
  const onLookMove = (e) => { const s = st.current; if (e.pointerId !== s.lookId) return; E()?.touch.look(e.clientX - s.lx, e.clientY - s.ly); s.lx = e.clientX; s.ly = e.clientY; };
  const onLookUp = (e) => { const s = st.current; if (e.pointerId === s.lookId) s.lookId = null; };
  const up = (name) => (e) => { e.currentTarget.dataset.on = '0'; E()?.touch.button(name, false); };
  const btn = (name) => ({ onPointerDown: (e) => { e.preventDefault(); grab(e); e.currentTarget.dataset.on = '1'; E()?.touch.button(name, true); }, onPointerUp: up(name), onPointerCancel: up(name), onContextMenu: (e) => e.preventDefault() });
  return (
    <div className="ito-touch" ref={root}>
      <div className="ito-touch__look" onPointerDown={onLookDown} onPointerMove={onLookMove} onPointerUp={onLookUp} onPointerCancel={onLookUp} />
      <div className="ito-touch__stick" ref={stick} onPointerDown={onStickDown} onPointerMove={onStickMove} onPointerUp={onStickUp} onPointerCancel={onStickUp}><i className="ito-touch__knob" ref={knob} data-on="0" /></div>
      <button type="button" className="ito-tbtn ito-tbtn--swing" {...btn('swing')}>SWING</button>
      <button type="button" className="ito-tbtn ito-tbtn--dash" {...btn('dash')}>DASH</button>
      <button type="button" className="ito-tbtn ito-tbtn--zip" {...btn('zip')}>ZIP</button>
      <button type="button" className="ito-tbtn ito-tbtn--dive" {...btn('dive')}>DIVE</button>
    </div>
  );
}
