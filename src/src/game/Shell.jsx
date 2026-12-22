import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import GameCanvas from '../components/GameCanvas.jsx';
import { projects } from '../data/content.js';
import { CARS, LIVERIES, GLOWS, TIMES, WEATHER, DIFFICULTY, MODES, QUALITY } from './config.js';
import { FILE_SPOTS, SECTORS } from './track/circuit.js';
import { LOOP, CUTS, VIEW, PARTS, spot } from './map.js';
import { STORY, ENDS, HOW } from './story.js';
import { addDecrypted, getRaceConfig, setRaceConfig, getBestBy, setBestBy } from '../lib/store.js';
import { useTitle } from '../lib/title.js';

const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'hand', ShiftLeft: 'boost', ShiftRight: 'boost', KeyX: 'boost', KeyE: 'boost',
};
const NTH = ['', '1st', '2nd', '3rd', '4th'];
const clock = (t, d = 2) => { if (!t) return '-:--.--'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(d).padStart(d ? 3 + d : 2, '0')}`; };
const cap = (n) => n.toLowerCase().replace(/(^| )\w/g, (c) => c.toUpperCase());
const delta = (d) => `${d < 0 ? '-' : '+'}${Math.abs(d).toFixed(2)}`;
const coarse = () => typeof window !== 'undefined' && (navigator.maxTouchPoints > 0) && !!window.matchMedia?.('(pointer: coarse)').matches;

// ---------------------------------------------------------------- radio: the built-in synth, two mixes, or any YouTube link
const STATIONS = { dracula: { v: 'xnP7qKxwzjg', list: 'RDxnP7qKxwzjg', name: 'Dracula Mix' }, nightcall: { v: 'MV_3Dpw-BRY', list: 'RDMV_3Dpw-BRY', name: 'Nightcall Mix' } };
const parseYT = (s) => { const l = String(s).match(/[?&]list=([\w-]+)/), v = String(s).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || String(s).match(/^([\w-]{11})$/); return l ? { list: l[1], v: v ? v[1] : undefined } : v ? { v: v[1] } : null; };
const ytSrc = (r) => (r.list ? `https://www.youtube-nocookie.com/embed/${r.v ? `${r.v}?list=${r.list}&` : `videoseries?list=${r.list}&`}autoplay=1&rel=0` : `https://www.youtube-nocookie.com/embed/${r.v}?autoplay=1&loop=1&playlist=${r.v}&rel=0`);
const radioOf = (c) => (!c.music || c.radio === 'synth' ? null : STATIONS[c.radio || 'dracula'] || (c.radioLink ? { ...parseYT(c.radioLink), name: 'Your mix' } : null));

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
function CircuitMap({ names, children, className = '' }) {
  return (
    <svg className={`rl-map ${className}`} viewBox={VIEW} role="img" aria-label="Map of the Kite Bay Loop">
      <path className="rl-map__case" d={LOOP} />
      {CUTS.map((c) => <path key={c.id} className="rl-map__cut" d={c.d} />)}
      {names ? PARTS.map((p, i) => <path key={i} className="rl-map__part" d={p.d} style={{ stroke: p.color }} />) : <path className="rl-map__line" d={LOOP} />}
      {children}
    </svg>
  );
}
const LABELS = [['skyway', 'Skyway', 930, 0, 'middle'], ['lantern', 'Lantern Row', 1270, 470, 'end'], ['tunnel', 'Underline', 800, 740, 'middle'], ['docks', 'The Docks', 143, 1230, 'middle'], ['bridge', 'Kite Bridge', -140, 520, 'start'], ['coil', 'The Coil', -120, -270, 'start']];

// why the boost is filling, in one word. Each word stays long enough to read
function why(t, w) {
  const now = performance.now(), n = t.nearMisses || 0; if (w.nm == null || n < w.nm) w.nm = n; if (n > w.nm) { w.nm = n; w.close = now + 800; }
  const next = t.over || t.done ? '' : now < (w.close || 0) ? 'Close pass' : t.draft > 0.4 ? 'Slipstream' : t.drift > 0 ? 'Drift' : t.pi ? 'Shortcut' : '';
  if (next !== w.word && (now > (w.hold || 0) || next === 'Close pass')) { w.word = next; w.hold = now + 600; }
  return w.word || '';
}
// ---------------------------------------------------------------- HUD: written to directly, sixty numbers a second never touch React
const TURN = ['', 'M6 22V13C6 9 9 7 13 7H22M17 2l5 5-5 5', 'M6 22V12C6 8 9 6 13 6H22M17 1l5 5-5 5', 'M5 22V11C5 6 9 3 13 3S20 6 20 11V20M15 15l5 5 5-5'];
const Hud = forwardRef(function Hud({ touch, metric }, ref) {
  const el = useRef({}), r = (k) => (n) => { el.current[k] = n; }, was = useRef({});
  useImperativeHandle(ref, () => ({
    tick(t) {
      const e = el.current, w = was.current; if (!e.kmh) return;
      const put = (k, v) => { if (w[k] !== v && e[k]) { w[k] = v; e[k].textContent = v; } }, cls = (k, c, on) => { const q = k + c; if (w[q] !== on && e[k]) { w[q] = on; e[k].classList.toggle(c, on); } }, sty = (k, p, v) => { const q = k + p; if (w[q] !== v && e[k]) { w[q] = v; e[k].style.setProperty(p, v); } };
      put('kmh', String(metric ? t.kmh : Math.round(t.kmh * 0.6214))); put('gear', String(t.gear));
      sty('rpm', '--v', Math.min(1, t.rpm).toFixed(2)); sty('boost', '--v', t.boost.toFixed(3)); cls('boost', 'full', t.boost > 0.98); cls('boost', 'on', !!t.boosting); const word = why(t, w); put('boostW', word || 'Boost'); cls('boost', 'charging', !!word);
      const race = t.field > 1; cls('pos', 'hide', !race); if (race) { put('posN', String(t.pos)); put('posF', `/${t.field}`); }
      put('lap', t.laps > 1 ? `Lap ${Math.min(t.lap, t.laps)}/${t.laps}` : t.laps === 0 ? 'Free run' : t.mode === 'zen' ? 'Zen' : t.roll ? 'Rolling start' : 'Time trial'); put('time', t.time ? clock(t.time, 1) : '0:00.0');
      put('gap', race && t.ahead ? `${cap(t.ahead.name)} ${t.ahead.t < 9.9 ? `+${t.ahead.t.toFixed(1)}s` : 'far ahead'}` : race && t.behind ? `${cap(t.behind.name)} ${t.behind.t < 9.9 ? `-${t.behind.t.toFixed(1)}s` : 'far behind'}` : '');
      cls('hp', 'hide', !t.damage); sty('hp', '--v', t.hp.toFixed(2)); cls('hp', 'low', t.hp < 0.35); cls('files', 'hide', t.mode === 'trial'); put('filesN', `${t.files}/10`);
      // what is coming: one sign, the most urgent thing
      const c = t.corner, f = t.fork, sign = t.count > 0 || t.over || t.done ? '' : t.bust > 0.05 ? 'bust' : f && !(c && c.brake) ? 'fork' : c && (c.level > 1 || c.brake) ? 'turn' : '';
      cls('sign', 'show', !!sign); cls('sign', 'brake', sign === 'bust' || (sign === 'turn' && c.brake));
      if (sign === 'turn') { const d = TURN[c.level]; if (w.d !== d) { w.d = d; e.arrow.setAttribute('d', d); } sty('icon', '--flip', String(c.dir)); put('signT', c.brake ? 'Brake' : c.level === 3 ? 'Hairpin' : 'Tight turn'); put('signS', c.dist > 4 ? `${Math.round(c.dist / 5) * 5} m` : 'now'); }
      else if (sign === 'fork') { const d = 'M12 23V14L4 5M12 14L20 5M20 11V5H14'; if (w.d !== d) { w.d = d; e.arrow.setAttribute('d', d); } sty('icon', '--flip', '1'); put('signT', cap(f.name)); put('signS', f.in ? 'You are in' : 'Shortcut, keep right'); }
      else if (sign === 'bust') { put('signT', 'Move!'); put('signS', 'They are boxing you in'); const d = 'M12 3v11M12 19v2'; if (w.d !== d) { w.d = d; e.arrow.setAttribute('d', d); } }
      // the map
      const p = spot(t.pi, t.s, t.x); e.me.setAttribute('transform', `translate(${p[0].toFixed(0)} ${p[1].toFixed(0)}) rotate(${(p[2] * 57.2958).toFixed(0)})`);
      for (let i = 0; i < 3; i++) { const n = e[`r${i}`], k = t.rivals[i]; n.style.display = k ? '' : 'none'; if (k) { const q = spot(0, k.s, k.x); n.setAttribute('cx', q[0].toFixed(0)); n.setAttribute('cy', q[1].toFixed(0)); } }
      for (let i = 0; i < 2; i++) { const n = e[`c${i}`], k = t.cops[i]; n.style.display = k == null ? 'none' : ''; if (k != null) { const q = spot(0, k); n.setAttribute('cx', q[0].toFixed(0)); n.setAttribute('cy', q[1].toFixed(0)); } }
      if (w.nf !== t.files || w.md !== t.mode) { w.nf = t.files; w.md = t.mode; FILE_SPOTS.forEach((_, i) => { e[`f${i}`].style.display = t.mode === 'trial' || t.found.includes(i) ? 'none' : ''; }); }
    },
  }), [metric]);
  const fileAt = useMemo(() => FILE_SPOTS.map((f) => spot(f.p, f.s, f.x)), []);
  return (
    <div className={`rl-hud ${touch ? 'rl-hud--touch' : ''}`} aria-hidden="true">
      <div className="rl-tl">
        <div className="rl-pos" ref={r('pos')}><b ref={r('posN')}>4</b><span ref={r('posF')}>/4</span></div>
        <div className="rl-lap"><span ref={r('lap')} /><b ref={r('time')} /><small ref={r('gap')} /></div>
      </div>
      <div className="rl-sign" ref={r('sign')}><svg viewBox="0 0 25 25" ref={r('icon')}><path ref={r('arrow')} d={TURN[1]} /></svg><div><b ref={r('signT')} /><span ref={r('signS')} /></div></div>
      <div className="rl-tr">
        <CircuitMap>
          {fileAt.map((p, i) => <rect key={i} ref={r(`f${i}`)} className="rl-map__file" x={p[0] - 34} y={p[1] - 27} width="68" height="54" />)}
          {[0, 1, 2].map((i) => <circle key={i} ref={r(`r${i}`)} className="rl-map__rival" r="38" />)}
          {[0, 1].map((i) => <circle key={i} ref={r(`c${i}`)} className="rl-map__cop" r="42" />)}
          <path ref={r('me')} className="rl-map__me" d="M0 -84L58 66L0 34L-58 66Z" />
        </CircuitMap>
      </div>
      <div className="rl-bl">
        <div className="rl-files" ref={r('files')}><svg viewBox="0 0 24 20"><path d="M1 2h8l2 3h12v14H1z" /></svg><b ref={r('filesN')}>0/10</b><span>files</span></div>
        <div className="rl-hp" ref={r('hp')}><span>Car</span><i /></div>
      </div>
      <div className="rl-br">
        <div className="rl-speed"><b ref={r('kmh')}>0</b><span>{metric ? 'km/h' : 'mph'}</span><em ref={r('gear')}>1</em></div>
        <div className="rl-rpm" ref={r('rpm')}><i /></div>
        {!touch && <div className="rl-boost" ref={r('boost')}><span ref={r('boostW')}>Boost</span><i /></div>}
      </div>
    </div>
  );
});

// ---------------------------------------------------------------- touch: a thumb anywhere on the left steers, three buttons on the right
const Touch = forwardRef(function Touch({ input }, ref) {
  const btn = useRef(null), word = useRef(null), was = useRef({});
  // the tank is a ring round the button that spends it, and the word under it says what is filling it
  useImperativeHandle(ref, () => ({ tick(t) { const b = btn.current, w = was.current; if (!b) return; const v = t.boost.toFixed(2); if (w.v !== v) { w.v = v; b.style.setProperty('--v', v); b.classList.toggle('full', t.boost > 0.98); } const s = why(t, w); if (w.s !== s) { w.s = s; word.current.textContent = s; } } }), []);
  const [st, setSt] = useState(null), id = useRef(null), x0 = useRef(0);
  const hold = (k) => ({ onPointerDown: (e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); const i = input(); if (i) i[k] = true; }, onPointerUp: () => { const i = input(); if (i) i[k] = false; }, onPointerCancel: () => { const i = input(); if (i) i[k] = false; }, onContextMenu: (e) => e.preventDefault() });
  const move = (e) => { if (e.pointerId !== id.current) return; const R = 58; let d = e.clientX - x0.current; if (Math.abs(d) > R) { x0.current += d - Math.sign(d) * R; d = Math.sign(d) * R; } const v = d / R, i = input(); if (i) i.axis = Math.sign(v) * Math.max(0, Math.abs(v) - 0.06) / 0.94; setSt((s) => s && { ...s, x: x0.current, d }); };
  const up = (e) => { if (e.pointerId !== id.current) return; id.current = null; const i = input(); if (i) i.axis = 0; setSt(null); };
  return (
    <div className="rl-touch">
      <div className="rl-touch__zone" onPointerDown={(e) => { e.preventDefault(); if (id.current != null) return; id.current = e.pointerId; e.currentTarget.setPointerCapture?.(e.pointerId); x0.current = e.clientX; setSt({ x: e.clientX, y: e.clientY, d: 0 }); }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className="rl-stick" style={st ? { left: st.x, top: st.y, opacity: 1 } : undefined}><i style={{ transform: `translateX(${st ? st.d : 0}px)` }} /></div>
      </div>
      <button type="button" className="rl-tb rl-tb--drift" {...hold('hand')}>Drift</button>
      <button type="button" className="rl-tb rl-tb--brake" {...hold('down')}>Brake</button>
      <button ref={btn} type="button" className="rl-tb rl-tb--boost" {...hold('boost')}>Boost<small ref={word} /></button>
    </div>
  );
});

export default function Shell() {
  useTitle('REDLINE · Arcade · Anuraag Dash');
  const [cfg, setCfg] = useState(getRaceConfig);
  const [phase, setPhase] = useState('garage'); // garage | race | end
  const [paused, setPaused] = useState(false);
  const [more, setMore] = useState(false);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState(null);
  const [count, setCount] = useState(0);
  const [how, setHow] = useState(-1);
  const [final, setFinal] = useState(null);
  const [shown, setShown] = useState(false);
  const [radioOn, setRadioOn] = useState(false);
  const [unlocks, setUnlocks] = useState(() => getBestBy('rl:unlocks') || {});
  const [touch] = useState(coarse);
  const game = useRef(null), hud = useRef(null), pad = useRef(null), toastT = useRef(0), shownT = useRef(0), live = useRef({}), rootRef = useRef(null), mainBtn = useRef(null);
  live.current = { cfg, phase, paused, how, final, shown, unlocks };
  const eng = () => game.current?.engine;
  const input = useCallback(() => eng()?.input, []);

  const update = useCallback((patch) => setCfg((c) => { const next = { ...c, ...patch }; setRaceConfig(next); return next; }), []);
  const engineCfg = useMemo(() => ({ ...cfg, auto: cfg.auto == null && touch ? true : cfg.auto, assist: cfg.assist == null ? touch : cfg.assist, radio: cfg.radio || 'dracula' }), [cfg, touch]);
  useEffect(() => { if (ready) eng()?.configure(engineCfg); }, [engineCfg, ready]);

  // where the car sits beside the panels
  const compose = useCallback(() => {
    const g = eng(); if (!g) return; const w = window.innerWidth, h = window.innerHeight, tall = w / h < 0.9, { phase: p } = live.current;
    if (p === 'garage') g.frame(tall ? { x: 0, y: 0.24, zoom: 1.12 } : h < 480 ? { x: 0.27, y: 0.03, zoom: 1.5 } : { x: 0.18, y: 0.1, zoom: 1.24 });
    else g.frame(tall ? { x: 0, y: 0.27, zoom: 1.15 } : { x: -0.21, y: 0, zoom: 1.1 });
  }, []);
  useEffect(() => { compose(); window.addEventListener('resize', compose); return () => window.removeEventListener('resize', compose); }, [compose, phase, ready]);

  const say = useCallback((text, sub = '', tone = '', ms = 1900) => { clearTimeout(toastT.current); setToast({ text, sub, tone, k: Date.now() + Math.random() }); toastT.current = setTimeout(() => setToast(null), ms); }, []);

  // ---------------------------------------------------------------- the end of a run: what happened, what is new
  const settle = useCallback((e) => {
    const { cfg: c, unlocks: u } = live.current, news = [], key = `rl:lap:${c.car}`, prev = getBestBy(key) || null;
    let lapI = -1, best = 0; e.laps.forEach((t, i) => { if (!best || t < best) { best = t; lapI = i; } });
    const splits = lapI >= 0 ? e.splits[lapI] : null, counts = best && (e.mode === 'race' || e.mode === 'trial'), isBest = !!(counts && (!prev || best < prev.t));
    if (isBest) setBestBy(key, { t: best, splits });
    if (counts && e.rec) { const g = getBestBy(`rl:ghost2:${c.car}`) || null; if (!g || best < g.t) setBestBy(`rl:ghost2:${c.car}`, { t: best, rec: e.rec }); } // ghost2: rolling start, race laps too
    let raceBest = 0; if (e.mode === 'race' && e.reason === 'finish') { raceBest = getBestBy('rl:race') || 0; if (!raceBest || e.time < raceBest) setBestBy('rl:race', e.time); }
    const seen = new Set(getBestBy('rl:files') || []); e.found.forEach((i) => seen.add(i)); if (e.found.length) setBestBy('rl:files', [...seen]);
    const nu = { ...u }; if (e.reason === 'finish' && e.mode === 'race' && e.pos === 1 && !u.win) { nu.win = 1; news.push('GHOST paint'); } if (seen.size >= 5 && !u.files) { nu.files = 1; news.push('JADE paint'); }
    if (news.length) { setBestBy('rl:unlocks', nu); setUnlocks(nu); }
    const k = e.reason === 'wreck' ? 'wreck' : e.reason === 'busted' ? 'busted' : e.reason === 'files' ? 'files' : e.reason === 'park' ? 'park' : e.mode === 'zen' ? 'zen' : e.mode === 'trial' ? (isBest && prev ? 'trialBest' : 'trial') : e.pos === 1 ? 'win' : e.pos === e.field ? 'last' : 'podium';
    const other = e.standings.find((s) => s.home && !s.you), apart = other && e.time ? Math.max(0.1, Math.abs(e.time - other.home)) : 0, E = ENDS[k]; // the winner, or whoever came second to you
    const line = k === 'win' ? (apart && apart < 60 ? E.line : E.alone) : k === 'podium' && !(apart && apart < 3) ? E.far : E.files && e.found.length ? `${E.line} ${E.files}` : E.line;
    setFinal({ ...e, k, best, prev, isBest, splitsOf: splits, news, seen: seen.size, title: E.title.replace('{pos}', NTH[e.pos]), line: line.replace('{gap}', `${apart.toFixed(1)} s`).replace('{who}', other ? cap(other.name) : '') });
  }, []);

  const onEvent = useCallback((e) => {
    const L = live.current;
    switch (e.type) {
      case 'count': setCount(e.n); break;
      case 'go': setCount(-1); setTimeout(() => setCount((c) => (c < 0 ? 0 : c)), 700); if (e.launch) say(e.launch === 'perfect' ? 'Perfect start' : 'Good start', '', 'good'); if (!getBestBy('rl:learned')) setHow(0); break;
      case 'launch': say(e.launch === 'perfect' ? 'Perfect start' : 'Good start', '', 'good'); break;
      case 'casefile': { const p = projects[e.idx]; if (p) { addDecrypted(p.slug); say(p.title, e.n >= 10 ? STORY.fileLast : STORY.fileOpen.replace('{n}', e.n), 'file', 2400); } break; }
      case 'police': say(...STORY.police, 'bad', 2600); break;
      case 'escaped': say(...STORY.escaped, 'good'); break;
      case 'overtake': say(`${NTH[e.pos]} place`, e.who ? `Past ${cap(e.who)}` : '', 'good', 1500); break;
      case 'overtaken': say(`${NTH[e.pos]} place`, e.who ? `${cap(e.who)} got by` : '', '', 1500); break;
      case 'mistake': say(STORY.mistake.replace('{who}', cap(e.who)), 'Go now', 'good', 1500); break;
      case 'drift-end': if (e.t > 1.4) say(`${e.t.toFixed(1)} s drift`, '', '', 1100); break;
      case 'nearmiss': break;
      case 'lap': say(e.final ? 'Final lap' : `Lap ${e.lap}`, clock(e.t), '', 2400); break;
      case 'split': { if (e.last) break; const b = getBestBy(`rl:lap:${L.cfg.car}`); if (b?.splits && L.cfg.mode !== 'zen' && L.cfg.mode !== 'free') { const d = e.t - b.splits[e.i]; say(delta(d), cap(e.name), d < 0 ? 'good' : 'slow', 1700); } break; }
      case 'complete': case 'over': setHow(-1); settle(e); if (e.reason === 'finish') say(e.mode === 'race' ? `${NTH[e.pos]} place` : 'Finish', clock(e.time), 'good', 1600); break;
      case 'outro': setToast(null); setPhase('end'); clearTimeout(shownT.current); shownT.current = setTimeout(() => setShown(true), e.kind === 'win' || L.cfg.mode === 'zen' ? 2200 : 700); break; // the sun comes up in silence first
      case 'pad-start': if (L.phase === 'race') togglePause(); else begin(); break;
      case 'pad-a': if (L.phase === 'garage' || (L.phase === 'end' && L.shown)) begin(); break;
      case 'pad-cam': if (L.phase === 'race') eng()?.cycleCam(); break;
      default:
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [say, settle]);

  // ---------------------------------------------------------------- learn by doing: one line at a time, gone the moment you do it
  const lesson = useRef({ i: -1, t: 0, last: 0 });
  const onTick = useCallback((t) => {
    hud.current?.tick(t); pad.current?.tick(t);
    const { how: i, phase: p } = live.current, L = lesson.current; if (p !== 'race' || i < 0) { L.i = -1; return; }
    const now = performance.now(); if (L.i !== i) { L.i = i; L.t = 0; L.born = now; } const dt = Math.min(0.1, (now - (L.last || now)) / 1000); L.last = now;
    const I = eng()?.sim.input; if (!I) return; const id = HOW[i].id, on = id === 'steer' ? I.left || I.right || Math.abs(I.axis) > 0.3 : id === 'brake' ? I.down || I.brake > 0.3 : id === 'drift' ? t.drift > 0.25 : t.boosting;
    if (on) L.t += dt; if (L.t > (id === 'steer' ? 0.6 : 0.2) || now - L.born > 15000) { const n = i + 1; if (n >= HOW.length) { setHow(-1); setBestBy('rl:learned', 1); } else setHow(n); live.current.how = n >= HOW.length ? -1 : n; }
  }, []);

  // ---------------------------------------------------------------- flow
  const begin = useCallback((patch) => {
    const g = eng(); if (!g) return; const c = { ...live.current.cfg, ...(patch && patch.mode ? patch : {}) }; if (patch && patch.mode) update(patch);
    clearTimeout(shownT.current); setRadioOn(true); setFinal(null); setShown(false); setMore(false); setToast(null); setPaused(false); setHow(-1); setCount(0);
    g.configure({ ...c, auto: c.auto == null && touch ? true : c.auto, assist: c.assist == null ? touch : c.assist, radio: c.radio || 'dracula' });
    const gh = MODES[c.mode]?.ghost ? getBestBy(`rl:ghost2:${c.car}`) : null; g.setGhost(gh ? gh.rec : null);
    g.setView('chase'); g.setMode('play'); g.restart(); setPhase('race'); live.current.phase = 'race';
    if (c.mode === 'trial') say('Flying lap', gh ? 'The clock starts at the line. Your ghost is on it' : 'The clock starts at the line', '', 2200);
    document.activeElement?.blur?.();
  }, [say, touch, update]);
  const garage = useCallback(() => { const g = eng(); if (!g) return; clearTimeout(shownT.current); setFinal(null); setShown(false); setToast(null); setPaused(false); setMore(false); setHow(-1); setCount(0); g.setMode('attract'); g.restart(); g.setView('showroom'); setPhase('garage'); }, []);
  const togglePause = useCallback((v) => { const g = eng(); if (!g || live.current.phase !== 'race') return; const n = typeof v === 'boolean' ? v : !live.current.paused; if (n) g.pause(); else { document.activeElement?.blur?.(); g.resume(); } Object.keys(g.input).forEach((k) => { g.input[k] = typeof g.input[k] === 'boolean' ? false : 0; }); setPaused(n); setMore(false); live.current.paused = n; }, []);

  useEffect(() => {
    const down = (e) => {
      const { phase: p, paused: z } = live.current, tag = e.target?.tagName; if (tag === 'INPUT' && e.target.type === 'text') return;
      if (p === 'race' && !z) {
        if (KEYS[e.code]) { const i = input(); if (i) i[KEYS[e.code]] = true; e.preventDefault(); return; }
        if (e.code === 'KeyC' && !e.repeat) eng()?.cycleCam();
      }
      if (e.repeat) return;
      if ((e.code === 'Escape' || e.code === 'KeyP') && p === 'race') togglePause();
      else if (e.code === 'KeyR' && (p === 'race' || p === 'end')) begin();
      else if (e.code === 'KeyM') update({ sound: !live.current.cfg.sound });
      else if (e.code === 'Enter' && tag !== 'BUTTON' && tag !== 'A' && tag !== 'INPUT') { if (p === 'garage' || p === 'end') begin(); else if (z) togglePause(false); }
    };
    const up = (e) => { if (KEYS[e.code]) { const i = input(); if (i) i[KEYS[e.code]] = false; } };
    const away = () => { if (live.current.phase === 'race' && !live.current.paused && !live.current.final) togglePause(true); };
    const vis = () => { if (document.hidden) away(); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', away); document.addEventListener('visibilitychange', vis);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', away); document.removeEventListener('visibilitychange', vis); clearTimeout(toastT.current); clearTimeout(shownT.current); };
  }, [begin, input, togglePause, update]);
  useEffect(() => { if (shown || paused) mainBtn.current?.focus({ preventScroll: true }); }, [shown, paused]);

  const car = CARS[cfg.car], bestLap = getBestBy(`rl:lap:${cfg.car}`) || null, station = radioOn ? radioOf(cfg) : null, metric = cfg.units !== 'mph';
  const ofSplit = (i) => { const a = final.splitsOf; return a[i] - (i ? a[i - 1] : 0); }, ofPrev = (i) => { const a = final.prev.splits; return a[i] - (i ? a[i - 1] : 0); };

  const options = (
    <>
      <Seg label="Rivals" value={cfg.difficulty} options={Object.entries(DIFFICULTY).map(([k, d]) => [k, d.name])} onChange={(v) => update({ difficulty: v })} />
      <Seg label="Sky" value={cfg.time} options={Object.entries(TIMES).map(([k, d]) => [k, d.name])} onChange={(v) => update({ time: v })} />
      <Seg label="Weather" value={cfg.weather} options={Object.entries(WEATHER).map(([k, d]) => [k, d.name])} onChange={(v) => update({ weather: v })} />
      <Seg label="Underglow" value={cfg.glow} options={GLOWS.map((g, i) => [i, g.name])} onChange={(v) => update({ glow: v })} />
      <Seg label="Graphics" value={cfg.quality} options={Object.entries(QUALITY).map(([k, d]) => [k, d.name])} onChange={(v) => update({ quality: v })} />
      <Seg label="Speed in" value={cfg.units || 'kmh'} options={[['kmh', 'KM/H'], ['mph', 'MPH']]} onChange={(v) => update({ units: v })} />
      <Seg label="Radio" value={cfg.music ? cfg.radio || 'dracula' : 'off'} options={[['dracula', 'DRACULA'], ['nightcall', 'NIGHTCALL'], ['synth', 'SYNTH'], ['link', 'YOUR LINK'], ['off', 'OFF']]} onChange={(v) => update(v === 'off' ? { music: false } : { music: true, radio: v })} />
      {cfg.music && cfg.radio === 'link' && <input type="text" className="rl-link" defaultValue={cfg.radioLink || ''} placeholder="Paste a YouTube link" aria-label="YouTube link" onChange={(e) => { if (parseYT(e.target.value.trim())) update({ radioLink: e.target.value.trim() }); }} />}
      <label className="rl-range"><span>Volume</span><input type="range" min="0" max="1" step="0.05" value={cfg.volume} onChange={(e) => update({ volume: +e.target.value })} /></label>
      <div className="rl-switches">
        <Switch label="Steering help" checked={cfg.assist == null ? touch : cfg.assist} onChange={(v) => update({ assist: v })} />
        <Switch label="Automatic throttle" checked={cfg.auto == null ? touch : cfg.auto} onChange={(v) => update({ auto: v })} />
        <Switch label="Police" checked={cfg.police} onChange={(v) => update({ police: v })} />
        <Switch label="Camera shake and flashes" checked={cfg.effects !== 'reduced'} onChange={(v) => update({ effects: v ? 'full' : 'reduced' })} />
        <Switch label="Sound" checked={cfg.sound} onChange={(v) => update({ sound: v })} />
      </div>
    </>
  );

  return (
    <main className={`rl rl--${phase} ${paused ? 'rl--paused' : ''} ${touch ? 'rl--touch' : ''} ${count > 0 ? 'rl--grid' : ''}`} ref={rootRef}>
      <GameCanvas ref={game} mode="attract" view="showroom" config={engineCfg} autoPause={false} label="REDLINE, a night racing game" onReady={() => setReady(true)} onTick={onTick} onEvent={onEvent} />

      {phase === 'race' && <Hud ref={hud} touch={touch} metric={metric} />}
      {phase === 'race' && touch && !paused && !final && <Touch ref={pad} input={input} />}
      {phase === 'race' && !final && <button type="button" className="rl-pausebtn" aria-label="Pause" onClick={() => togglePause()}><i /><i /></button>}
      {phase === 'race' && count !== 0 && <div className={`rl-count ${count < 0 ? 'go' : ''}`} role="status"><i className="on" /><i className={count < 3 ? 'on' : ''} /><i className={count < 2 ? 'on' : ''} /><b>{count < 0 ? 'Go' : touch ? 'Hold Boost as the lights turn green' : 'Press ↑ as the lights turn green'}</b></div>}
      {toast && phase === 'race' && <div className={`rl-toast ${toast.tone} ${how >= 0 ? 'low' : ''}`} key={toast.k} role="status"><b>{toast.text}</b>{toast.sub && <span>{toast.sub}</span>}</div>}
      {phase === 'race' && how >= 0 && !paused && <div className="rl-how" key={how}><div className="rl-how__dots">{HOW.map((_, i) => <i key={i} className={i < how ? 'done' : i === how ? 'on' : ''} />)}</div>{touch ? <b>{HOW[how].touch}</b> : <><kbd>{HOW[how].keys}</kbd><b>{HOW[how].text}</b></>}</div>}

      {phase === 'garage' && (
        <div className={`rl-garage ${ready ? 'in' : ''}`}>
          <header className="rl-top"><Link to="/arcade">‹ Back to arcade</Link><Link to="/">Portfolio</Link></header>
          <section className="rl-panel">
            <h1>REDLINE</h1>
            <p className="rl-story">{STORY.title}</p>
            <div className="rl-cars" role="radiogroup" aria-label="Vehicle">
              {Object.entries(CARS).map(([k, c]) => <button key={k} type="button" role="radio" aria-checked={cfg.car === k} onClick={() => { update({ car: k }); eng()?.uiSound('ui'); }}><b>{c.name}</b><span>{c.kind}</span></button>)}
            </div>
            <div className="rl-about">
              <p>{car.blurb}</p>
              <dl>{Object.entries(car.stats).map(([k, v]) => <div key={k}><dt>{k.toLowerCase()}</dt><dd style={{ '--v': v }} /></div>)}</dl>
            </div>
            <div className="rl-paints" role="radiogroup" aria-label="Paint">
              {LIVERIES.map((l, i) => { const shut = l.lock && !unlocks[l.lock]; return <button key={l.name} type="button" role="radio" aria-checked={cfg.livery === i} aria-label={shut ? `${l.name}, locked. ${l.how}` : l.name} title={shut ? l.how : l.name} aria-disabled={shut || undefined} className={shut ? 'shut' : ''} style={{ '--a': l.body, '--b': l.stripe }} onClick={() => !shut && update({ livery: i })} />; })}
              <span>{LIVERIES[cfg.livery]?.name.toLowerCase()}</span>
            </div>
            <Seg wide label="Mode" value={cfg.mode} options={Object.entries(MODES).map(([k, m]) => [k, m.name])} onChange={(v) => update({ mode: v })} />
            <p className="rl-mode">{MODES[cfg.mode].blurb}</p>
            <div className="rl-go"><button type="button" className="rl-btn rl-btn--go" onClick={() => begin()} disabled={!ready}>{ready ? 'Drive' : 'Warming up'}</button><button type="button" className="rl-btn" aria-expanded={more} onClick={() => setMore((m) => !m)}>More</button><Link className="rl-btn" to="/arcade">Arcade</Link></div>
          </section>
          <aside className="rl-loop">
            <CircuitMap names>{LABELS.map(([id, t, x, y, a]) => <text key={id} x={x} y={y} textAnchor={a}>{t}</text>)}<path className="rl-map__start" d={`M${spot(0, 0, -34)[0]} ${spot(0, 0, -34)[1]}L${spot(0, 0, 34)[0]} ${spot(0, 0, 34)[1]}`} /></CircuitMap>
            <p><b>Kite Bay Loop</b><span>6 km, two shortcuts</span><span>{bestLap ? `Your best ${clock(bestLap.t)}` : 'No lap set yet'}</span></p>
          </aside>
        </div>
      )}

      {paused && phase === 'race' && (
        <div className="rl-pause" role="dialog" aria-modal="true" aria-label="Paused">
          <section>
            <h2>Paused</h2>
            <div className="rl-pause__btns">
              <button ref={mainBtn} type="button" className="rl-btn rl-btn--go" onClick={() => togglePause(false)}>Keep driving</button>
              <button type="button" className="rl-btn" onClick={() => begin()}>Restart</button>
              {cfg.mode === 'free' && <button type="button" className="rl-btn" onClick={() => { togglePause(false); eng()?.park(); }}>Park here</button>}
              <button type="button" className="rl-btn" onClick={garage}>Garage</button>
              <button type="button" className="rl-btn" aria-expanded={more} onClick={() => setMore((m) => !m)}>More</button>
              <Link className="rl-btn" to="/arcade">Back to arcade</Link>
            </div>
            {!touch && <dl className="rl-keys">{[['↑ ↓ ← →', 'Drive (or WASD)'], ['Space', 'Handbrake: turn and tap to drift'], ['Shift', 'Boost'], ['C', 'Camera'], ['R', 'Restart'], ['M', 'Mute']].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
          </section>
        </div>
      )}

      {more && (phase === 'garage' || paused) && <section className="rl-more" aria-label="More options"><header><h2>More</h2><button type="button" className="rl-x" aria-label="Close" onClick={() => setMore(false)}>×</button></header>{options}</section>}

      {phase === 'end' && final && shown && (
        <div className="rl-end" role="dialog" aria-label="Results">
          <section>
            <header className={`rl-end__head ${final.k}`}><h2>{final.title}</h2><p>{final.line}</p></header>
            {final.best > 0 || final.mode === 'race' ? (
              <div className="rl-figs">
                {final.mode === 'race' && final.reason === 'finish' && <div><span>Time</span><b>{clock(final.time)}</b></div>}
                {final.best > 0 && <div><span>Best lap{final.isBest ? <em>new record</em> : ''}</span><b>{clock(final.best)}</b></div>}
                {final.best > 0 && final.prev && <div><span>{final.isBest ? 'Old record' : 'Record'}</span><b>{clock(final.prev.t)}</b></div>}
                {(!final.best || !final.prev) && <div><span>Top speed</span><b>{Math.round(final.top * 3.6 * (metric ? 1 : 0.6214))}<i>{metric ? 'km/h' : 'mph'}</i></b></div>}
              </div>
            ) : <div className="rl-figs"><div><span>Driven</span><b>{(final.dist / 1000).toFixed(1)}<i>km</i></b></div><div><span>Top speed</span><b>{Math.round(final.top * 3.6 * (metric ? 1 : 0.6214))}<i>{metric ? 'km/h' : 'mph'}</i></b></div></div>}
            {final.splitsOf && (
              <ol className="rl-splits">{SECTORS.map((s, i) => { const d = final.prev?.splits ? ofSplit(i) - ofPrev(i) : null; return <li key={s.name}><span>{s.name.toLowerCase()}</span><b>{ofSplit(i).toFixed(2)}</b>{d != null && <em className={d < 0 ? 'up' : 'down'}>{delta(d)}</em>}</li>; })}</ol>
            )}
            {final.mode === 'race' && final.reason === 'finish' && <ol className="rl-table">{final.standings.map((s, i) => <li key={s.name} className={s.you ? 'you' : ''}><i>{i + 1}</i><span>{s.you ? 'You' : cap(s.name)}</span><b>{s.home ? (i ? `+${(s.home - final.standings[0].home).toFixed(1)}` : clock(s.home, 1)) : 'on the road'}</b></li>)}</ol>}
            {final.mode !== 'trial' && (
              <div className="rl-opened">
                <h3>{final.found.length ? `${final.found.length} case ${final.found.length === 1 ? 'file' : 'files'} found. Open one:` : 'No case files this time. Look for the yellow folders.'}</h3>
                {final.found.length > 0 && <ul>{final.found.map((i) => projects[i] && <li key={i}><Link to={`/p/${projects[i].slug}`}>{projects[i].title}</Link></li>)}</ul>}
              </div>
            )}
            {final.news.length > 0 && <p className="rl-news">Unlocked: {final.news.join(' and ')}</p>}
            <div className="rl-end__btns">
              <button ref={mainBtn} type="button" className="rl-btn rl-btn--go" onClick={() => begin()}>{final.mode === 'race' ? 'Race again' : 'Go again'}</button>
              <button type="button" className="rl-btn" onClick={garage}>Garage</button>
              {final.mode !== 'trial' && final.best > 0 ? <button type="button" className="rl-btn" onClick={() => begin({ mode: 'trial' })}>Beat that lap</button> : null}
              <Link className="rl-btn" to="/arcade">Back to arcade</Link>
            </div>
          </section>
        </div>
      )}

      {station && (station.v || station.list) && <div className={`rl-radio ${paused || (phase === 'garage' && more) ? 'show' : ''}`}><iframe src={ytSrc(station)} title={station.name} allow="autoplay; encrypted-media" /></div>}
    </main>
  );
}
