// NEON KUMITE (組手) · a 1-on-1 versus fighter. Four original fighters, three Tokyo stages, CPU or two players on one keyboard.
import { useEffect, useRef, useState, useCallback } from 'react';
import { B } from './sim.js';
import { FIGHTERS, ROSTER, MOVE_ORDER, INPUT_OF, STAT_NAMES, advantage } from './data.js';
import { LEVELS } from './ai.js';
import { STAGES, STAGE_IDS, createStage, drawBack, drawFloor, drawBox } from './stages.js';
import { STORY, PREMISE, bant } from './story.js';
import { createAudio } from './audio.js';
import { createInput, DEFAULT_KEYS, ACTIONS, ACTION_LABEL, keyName } from './input.js';
import { placeOf } from './place.js';
import { backing, mixc, quiet } from './cards.js'; import { still, street } from './portrait.js';
import { drawFigure, sideColor, makeCloth, stepCloth, clothLocal, FACES, load as loadFigure, whenReady, painted, coming } from './figure.js';
import { stillPose } from './anim.js';
import { frame, drawPortrait, stands, drawStanding } from './portraits/index.js';
import { solve } from './skel.js';
import { LOOKS } from './looks.js';
import { PLACES, fetched } from './place.js';
import { createEngine } from './engine.js';
import { makeEdges } from '../edges.js';
import GameBar from '../../components/GameBar.jsx';
import TurnHint from '../../components/TurnHint.jsx';
import { useAwake } from '../../lib/awake.js';
import { on as isFull, subscribe as onFull } from '../../lib/fullscreen.js';

const LS = 'nc2:kumite:';
function load(k, d) { try { const v = localStorage.getItem(LS + k); return v ? { ...d, ...JSON.parse(v) } : d; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
const DEF_SETTINGS = { level: 2, music: true, sfx: 0.8, fx: 'full', shake: true, touch: 'auto', card: true, muted: false };
const MOVE_NOTE = {
  L5: 'Fast poke. Chains into Heavy.', H5: 'Big normal. Cancels into specials.', L2: 'Low. Crouch-block it.', H2: 'Crouching heavy.', Lj: 'Jump-in. Stand-block it.', Hj: 'Jump-in. Stand-block it.',
  TH: 'Beats block. Press LT+HV as they grab to break free. Hold away to throw backwards.', EX: 'Costs half the meter.', SU: 'Costs a full meter. Invincible start.',
};
const totalDmg = (m) => { const G = m.seq || m.grab; const extra = G && G.hits ? G.hits.reduce((a, h) => a + h[1], 0) : 0; const n = m.proj ? m.proj.hits || 1 : m.seq ? 1 : m.hits || 1; return Math.round((m.proj ? m.proj.dmg : m.dmg) * n + extra); };
const HEIGHT = { high: 'High', mid: 'Mid', low: 'Low', over: 'Overhead', throw: 'Throw' };

// ---------------------------------------------------------------- portraits
// the hand drawn fighters (portraits/) in front of the arcade (portrait.js). crop: 'bust' down to the chest, 'full' head to foot; the roster cards show the head alone (Still)
const CARD = { rin: 1.12, ganji: 1.04, suzu: 1.02, sayo: 1.08 }; // each fills the card to the same line
// the painted figures arrive a moment after the page: draw again when one is here
function useFigure(id) { const [n, set] = useState(0); useEffect(() => { loadFigure(id); return whenReady((k) => { if (k === id) set((v) => v + 1); }); }, [id]); return n; }
// the painted place too: nothing is drawn in front of the wrong street
function usePlace(id) { const [, set] = useState(0); useEffect(() => { let on = true; const a = placeOf(id); if (a && !a.ready) a.all.then(() => { if (on) set((v) => v + 1); }); return () => { on = false; }; }, [id]); const a = placeOf(id); return !a || a.ready || !!a.failed; }
// the fighter as fought with, standing for a picture. False while the drawing is still on its way
function stand(g, id, pose, k, x, y, opt = {}) { if (!painted(id)) { loadFigure(id); return false; } const { p, H: hands, F } = stillPose(id, pose), J = solve(id, p), cl = makeCloth(id); for (let i = 0; i < 90; i++) stepCloth(cl, J, 0, 0, 1, 1, -0.05); g.save(); g.setTransform(k, 0, 0, -k, x, y); drawFigure(g, J, { hands, face: FACES[F] || FACES.idle, cloth: clothLocal(cl, 0, 0, 1, 1), px: k, ...opt }); g.restore(); return true; }
function Portrait({ id, size = 160, flip = false, dim = false, alt = false, crop = 'bust', ratio = 1.25, bare = false }) {
  const ref = useRef(null), here = useFigure(id), full = crop === 'full' ? here : 0;
  useEffect(() => {
    const c = ref.current; if (!c) return; const W = size, H = size * ratio;
    const b = c.getBoundingClientRect(), dpr = Math.min(4, Math.min(2, window.devicePixelRatio || 1) * Math.max(1, b.width / W, b.height / H)); c.width = W * dpr; c.height = H * dpr; // as many points as the place it stands in
    still(c, id, (g) => {
      if (crop === 'full') { const u = Math.min(c.width / 150, c.height / 226) * CARD[id]; if (stand(g, id, 'card', u, c.width * 0.5, c.height * 0.97, { alt, key: [0.5, 0.8], rim: '#ffb070', rimDir: [0.8, 0.5] }) || coming(id)) return; const s = Math.min(c.width / 1000, c.height / 1320); g.translate((c.width - 1000 * s) / 2, (c.height - 1320 * s) / 2); g.scale(s, s); drawStanding(g, id, alt); return; } // the sheet is 1000 by 1320
      frame(g, id, c.width, c.height, bare ? (ratio > 0.75 ? { head: 0.34, eye: 0.44 } : { head: 0.43, eye: 0.42 }) : ratio < 0.7 ? { head: 0.5, eye: 0.42 } : { head: 0.42, wide: 0.46, eye: 0.38 }); drawPortrait(g, id, alt); // head, neck and shoulders
    }, { flip, bare, full: crop === 'full', dim });
  }, [id, size, flip, dim, alt, crop, ratio, bare, full]);
  return <canvas ref={ref} className="nk-portrait" style={{ width: size, height: size * ratio }} aria-hidden="true" />;
}
// the picture on a roster card: the head, as large as the place it stands in
function Still({ id }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current; if (!c) return; let was = '';
    const draw = () => { const w = c.offsetWidth, h = c.offsetHeight; if (w < 8 || h < 8) return; const k = Math.max(1.5, Math.min(2.5, window.devicePixelRatio || 1)), now = Math.round(w * k) + 'x' + Math.round(h * k); if (now === was) return; was = now; c.width = Math.round(w * k); c.height = Math.round(h * k); still(c, id, (g) => { frame(g, id, c.width, c.height, { head: 0.56, wide: 0.5, eye: 0.48 }); drawPortrait(g, id, false); }); };
    draw(); if (typeof ResizeObserver === 'undefined') return; let t = 0; const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(draw, 120); }); ro.observe(c); return () => { clearTimeout(t); ro.disconnect(); };
  }, [id]);
  return <canvas ref={ref} className="nk-portrait" aria-hidden="true" />;
}
function Backing({ id, side }) { const ref = useRef(null); useEffect(() => { const c = ref.current; if (!c) return; c.width = 720; c.height = 720; const g = c.getContext('2d'); if (side < 0) { g.translate(720, 0); g.scale(-1, 1); } street(g, 720, 720, id); }, [id, side]); return <canvas ref={ref} className="nk-backing" aria-hidden="true" />; }
// the big card beside the roster: the whole fighter, who they are in one line, and four honest bars
function Big({ id, label, portrait, phone, flip = false, dim = false, alt = false }) {
  useFigure(id); // whoever is looked at here is about to fight: fetch the painted figure now
  const c = FIGHTERS[id]; const col = sideColor(id, alt) || c.color;
  return (
    <section className={'nk-big' + (dim ? ' is-dim' : '') + (flip ? ' is-flip' : '')} style={{ '--c': quiet(col) }}>
      <Portrait key={id} id={id} crop={portrait ? 'bust' : 'full'} size={phone ? 360 : portrait ? 150 : 330} ratio={phone ? 0.6 : portrait ? 1 : 1.32} flip={flip} alt={alt} />
      <div className="nk-big__txt"><small>{label}</small><h3>{c.name} <span className="nk-jp">{c.jp}</span></h3><p>{c.bio}</p>
        <dl>{STAT_NAMES.map((n, i) => <div key={n}><dt>{n}</dt><dd aria-label={`${c.stats[i]} of 5`}>{[1, 2, 3, 4, 5].map((k) => <i key={k} className={k <= c.stats[i] ? 'is-on' : ''} />)}</dd></div>)}</dl></div>
    </section>
  );
}
function StageThumb({ id }) {
  const ref = useRef(null), set = usePlace(id);
  useEffect(() => {
    const c = ref.current; if (!c) return; const w = 220, h = 124; const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = w * dpr; c.height = h * dpr;
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!set) { g.fillStyle = '#120e16'; g.fillRect(0, 0, w, h); return; }
    try { const st = createStage(id, 0.5 * dpr, { thumb: 1 }); const cam = { x: 550, scale: 0.42, W: w, H: h, gy: h * 0.84, t: 3 }; drawBack(g, st, cam); drawFloor(g, st, cam); } catch (e) { g.fillStyle = '#222'; g.fillRect(0, 0, w, h); }
  }, [id, set]);
  return <canvas ref={ref} className="nk-stagethumb" aria-hidden="true" />;
}

// ---------------------------------------------------------------- touch controls
function TouchPad({ input, onPause, portrait, id, face }) {
  const dpad = useRef(null); const btns = useRef({});
  const [dirShown, setDirShown] = useState(0);
  const [held, setHeld] = useState({});
  useEffect(() => () => { input.touch = 0; }, [input]);
  const dirFrom = (e) => {
    const r = dpad.current.getBoundingClientRect(); const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(x, y); if (d < r.width * 0.14) return 0;
    const a = Math.atan2(y, x); const oct = Math.round(a / (Math.PI / 4)); // -4..4
    const map = { 0: B.R, 1: B.R | B.D, 2: B.D, 3: B.D | B.L, 4: B.L, '-4': B.L, '-3': B.U | B.L, '-2': B.U, '-1': B.U | B.R };
    return map[oct] || 0;
  };
  const setDir = (b) => { input.touch = (input.touch & ~15) | b; setDirShown(b); };
  const onD = (e) => { e.preventDefault(); dpad.current.setPointerCapture(e.pointerId); setDir(dirFrom(e)); };
  const onM = (e) => { if (e.buttons || e.pointerType === 'touch') setDir(dirFrom(e)); };
  const onU = () => setDir(0);
  const press = (bits, k) => (e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); input.touch |= bits; setHeld((h) => ({ ...h, [k]: 1 })); };
  const release = (bits, k) => () => { input.touch &= ~bits; setHeld((h) => ({ ...h, [k]: 0 })); };
  const f = face ? face() : 1; const toward = f > 0 ? B.R : B.L, away = f > 0 ? B.L : B.R; const mv = FIGHTERS[id] && FIGHTERS[id].moves; const sk = !mv ? null : dirShown & B.D ? 'dS' : dirShown & toward ? 'fS' : dirShown & away ? 'bS' : 'S';
  const B3 = [['LT', B.LP, 'LIGHT', 'L'], ['HV', B.HP, 'HEAVY', 'H'], ['SP', B.SP, mv && mv[sk] ? mv[sk].name : 'SPECIAL', 'S']]; // the special button names the move the pad is asking for
  const small = [['THROW', B.LP | B.HP], ['EX', B.SP | B.HP], ['SUPER', B.LP | B.HP | B.SP]];
  return (
    <div className={'nk-touch' + (portrait ? ' is-portrait' : '')}>
      <div ref={dpad} className="nk-dpad" onPointerDown={onD} onPointerMove={onM} onPointerUp={onU} onPointerCancel={onU} role="group" aria-label="Movement pad">
        <span className={'nk-dpad__knob' + (dirShown ? ' is-on' : '')} style={{ transform: `translate(${dirShown & B.R ? 60 : dirShown & B.L ? -60 : 0}%, ${dirShown & B.D ? 60 : dirShown & B.U ? -60 : 0}%)` }} />
        <i className="nk-dpad__u" /><i className="nk-dpad__d" /><i className="nk-dpad__l" /><i className="nk-dpad__r" />
      </div>
      <div className="nk-btns">
        <div className="nk-btns__small">{small.map(([k, b]) => <button key={k} type="button" className={'nk-tb nk-tb--s' + (held[k] ? ' is-on' : '')} onPointerDown={press(b, k)} onPointerUp={release(b, k)} onPointerCancel={release(b, k)}>{k}</button>)}</div>
        <div className="nk-btns__big">{B3.map(([k, b, l, c]) => <button key={k} type="button" aria-label={l} className={'nk-tb nk-tb--' + c + (held[k] ? ' is-on' : '')} onPointerDown={press(b, k)} onPointerUp={release(b, k)} onPointerCancel={release(b, k)}><b>{k}</b><small>{l}</small></button>)}</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- move list
function MoveList({ id, onClose, onPick, keys, touch }) {
  // inputs in the player's own words: their keys on a keyboard, the button names on a touch screen
  const w = touch ? { LT: 'Light', HV: 'Heavy', SP: 'Special' } : { LT: keyName(keys[0].light[0]), HV: keyName(keys[0].heavy[0]), SP: keyName(keys[0].special[0]) };
  const say = (t) => t.replace(/LT|HV|SP/g, (k) => w[k]).replace(/^f\+/, '→ ').replace(/^b\+/, '← ').replace(/^d\+/, '↓ ');
  const ch = FIGHTERS[id];
  const [frames, setFrames] = useState(false);
  return (
    <div className="nk-panel nk-moves" role="dialog" aria-label={`${ch.name} move list`}>
      <header className="nk-panel__head">
        <div><b style={{ color: ch.color }}>{ch.name}</b> <span className="nk-jp">{ch.jp}</span> <em>{ch.style}</em></div>
        <div className="nk-tabs">{ROSTER.map((r) => <button key={r} type="button" className={r === id ? 'is-on' : ''} onClick={() => onPick(r)} autoFocus={r === id}>{FIGHTERS[r].name}</button>)}<button type="button" onClick={onClose} data-back>Back</button></div>
      </header>
      <p className="nk-help">Tap {w.LT} again and again up close for an easy combo.{id === 'ganji' ? '' : ' With a full meter it ends in the super.'} Arrows are drawn for facing right: → is toward them, ← is away.</p>
      <button type="button" className="nk-framesbtn" onClick={() => setFrames(!frames)} aria-pressed={frames}>{frames ? 'Hide frame data' : 'Show frame data'}</button>
      <div className={'nk-movetable' + (frames ? ' show-frames' : '')} role="table">
        <div className="nk-mrow nk-mrow--h" role="row"><span>Move</span><span>Input</span><span>Dmg</span><span>Frames</span><span>Hits</span><span>On block</span></div>
        {MOVE_ORDER.filter((k) => ch.moves[k]).map((k) => {
          const m = ch.moves[k]; const adv = advantage(m, false);
          const props = [m.inv && m.inv.some((v) => v[2] === 'a' || v[2] === 's') ? 'invincible start' : null, m.inv && m.inv.some((v) => v[2] === 'air') ? 'anti-air' : null, m.inv && m.inv.some((v) => v[2] === 'p') ? 'passes projectiles' : null, m.armor ? 'armour' : null, m.proj ? 'projectile' : null, m.grab && !m.grab.tech ? 'command grab' : null, m.kd === 2 ? 'launches' : m.kd === 1 ? 'knockdown' : null, m.parry ? 'counter stance' : null, m.tp ? 'teleport' : null, m.hits > 1 ? `${m.hits} hits` : null].filter(Boolean);
          return (
            <div className="nk-mrow" role="row" key={k}>
              <span><b>{m.name}</b><small>{(MOVE_NOTE[k] && say(MOVE_NOTE[k])) || props.join(', ')}</small></span>
              <span className="nk-kbd" data-k="Input">{say(INPUT_OF[k])}</span>
              <span data-k="Dmg">{totalDmg(m) || '-'}</span>
              <span className="nk-mono" data-k="Frames">{m.ac ? `${m.st + 1} / ${m.ac} / ${m.rc}` : `${m.st} / - / ${m.rc}`}</span>
              <span data-k="Hits">{m.ac || m.proj || m.grab ? HEIGHT[m.proj ? m.proj.h : m.h] : '-'}</span>
              <span className="nk-mono" data-k="On block">{adv == null ? '-' : (adv > 0 ? '+' : '') + adv}</span>
            </div>
          );
        })}
      </div>
      <p className="nk-help">Frames: startup (the hit frame) / active / recovery.</p>
      <div className="nk-row"><button type="button" className="nk-btn" onClick={onClose}>Back</button></div>
    </div>
  );
}

// ---------------------------------------------------------------- the move card: always on screen in one-player fights, lights up what you just did
function MoveCard({ id, keys, engine }) {
  const ref = useRef(null); const k = (a) => keyName(keys[0][a][0]); const m = FIGHTERS[id].moves; const L = k('light'), H = k('heavy'), P = k('special');
  const rows = [['combo', `${L} ${L} ${L}`, 'Easy combo'], ['H', H, 'Heavy'], ['S', P, m.S.name], ['fS', '→ ' + P, m.fS.name], ...(m.dS ? [['dS', '↓ ' + P, m.dS.name]] : []), ['bS', '← ' + P, m.bS.name], ['TH', `${L}+${H}`, 'Throw'], ['SU', `${L}+${H}+${P}`, 'Super']];
  useEffect(() => {
    let raf = 0, last = ''; const els = {}; ref.current.querySelectorAll('[data-m]').forEach((e) => { els[e.dataset.m] = e; });
    const loop = () => { raf = requestAnimationFrame(loop); const S = engine.current && engine.current.S; if (!S) return; const f = S.f[0]; const mv = f.st === 'atk' || f.st === 'grab' ? f.mv || (f.grab && f.grab.mv) : null; const on = !mv ? '' : /^L/.test(mv) ? 'combo' : /^H/.test(mv) ? 'H' : mv === 'EX' ? '' : mv; const now = on + (f.meter >= 1000 ? '*' : '') + (f.face > 0 ? '>' : '<'); if (now === last) return; last = now; for (const q in els) els[q].classList.toggle('is-on', q === on); if (els.SU) els.SU.classList.toggle('is-ready', f.meter >= 1000);
      const t = f.face > 0; if (els.fS) els.fS.firstChild.textContent = (t ? '→ ' : '← ') + P; if (els.bS) els.bS.firstChild.textContent = (t ? '← ' : '→ ') + P; };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [id, engine, P]);
  return <div ref={ref} className="nk-mcard" style={{ '--c': quiet(FIGHTERS[id].color) }} aria-hidden="true">{rows.map(([q, key, n]) => <span key={q} data-m={q}><kbd>{key}</kbd><small>{n}</small></span>)}</div>;
}
// ---------------------------------------------------------------- the lesson prompt
function Lesson({ st, id, keys, coarse, onSkip, onGo }) {
  const k = (a) => (coarse ? { light: 'LIGHT', heavy: 'HEAVY', special: 'SPECIAL' }[a] : keyName(keys[0][a][0])); const m = FIGHTERS[id].moves;
  const T = [
    ['Walk', coarse ? 'Slide the pad left and right.' : `${k('left')} and ${k('right')} walk. ${k('up')} jumps, ${k('down')} ducks.`],
    ['Easy combo', `Walk up close and tap ${k('light')} again and again. It turns into a combo by itself.`],
    ['Special move', `Press ${k('special')} for ${m.S.name}. Hold a direction with it for a different one.`],
    ['Block', coarse ? 'Hold the pad away from them. Block two punches.' : 'Hold the key that points away from them. Block two punches.'],
    ['Super', coarse ? 'Your meter is full. Tap SUPER.' : `Your meter is full. Press ${k('light')}, ${k('heavy')} and ${k('special')} together.`],
  ];
  if (st.over) return <div className="nk-lesson is-over is-top" data-menu role="dialog" aria-label="Lesson complete"><b>YOU ARE READY</b><p>Fill the meter by fighting. Block when you are not sure.</p><button type="button" className="nk-btn nk-btn--big" autoFocus onClick={onGo}>Fight</button></div>;
  const [h, p] = T[st.i]; const good = st.pause > 0;
  return <div className={'nk-lesson' + (good ? ' is-good' : '')} aria-live="polite"><div className="nk-lesson__dots">{T.map((_, i) => <i key={i} className={i < st.done ? 'is-done' : i === st.i ? 'is-now' : ''} />)}</div><b>{good ? 'NICE' : h.toUpperCase()}</b><p>{p}{st.i === 3 && !good ? ` ${st.n} of 2` : ''}</p><button type="button" className="nk-lesson__skip" onClick={onSkip}>Skip</button></div>;
}
const ARCADE_STAGES = ['viaduct', 'alley', 'viaduct', 'roof']; // the roof is kept for the last fight
// ---------------------------------------------------------------- the ending picture: the fighter, the place and the box
function EndingArt({ id }) {
  const stage = { rin: 'viaduct', ganji: 'alley', suzu: 'roof', sayo: 'roof' }[id]; const ref = useRef(null), here = useFigure(id), set = usePlace(stage);
  useEffect(() => {
    const c = ref.current; if (!c) return; const W = 640, H = 360, d = Math.min(2, window.devicePixelRatio || 1); c.width = W * d; c.height = H * d; const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    if (!set) { g.fillStyle = '#120e16'; g.fillRect(0, 0, W, H); return; }
    try {
      const s = { rin: 1.68, ganji: 1.47, suzu: 1.64, sayo: 1.74 }[id], gy = H * 0.97, st = createStage(stage, s * d, {}); const cam = { x: id === 'sayo' ? 640 : 500, scale: s, W, H, gy, gyOff: 0, t: 3 }; if (id === 'ganji' || id === 'rin') st.people.forEach((p, i) => { p.pose = id === 'ganji' && i % 2 ? 1 : 0; }); else st.people = []; drawBack(g, st, cam); drawFloor(g, st, cam); { const q = g.createLinearGradient(0, H * 0.5, 0, H); q.addColorStop(0, 'rgba(10,7,16,0)'); q.addColorStop(1, 'rgba(10,7,16,0.5)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
      if (!painted(id) && stands(id) && !coming(id)) { const k = (H * 0.8) / 1180; g.save(); g.translate(W * 0.34 - 500 * k, gy + 4 - 1250 * k); g.scale(k, k); drawStanding(g, id, false); g.restore(); drawBox(g, W * 0.62, gy + 6, s, id !== 'rin', quiet(FIGHTERS[id].color)); return; }
      const { p, H: hands, F } = stillPose(id, 'ending'); const J = solve(id, p), cl = makeCloth(id); for (let i = 0; i < 90; i++) stepCloth(cl, J, 0, 0, 1, 1, st.wind * 0.6); const S = s * FIGHTERS[id].scale * 1.0, X = W * 0.4; g.fillStyle = 'rgba(10,3,24,0.45)'; g.beginPath(); g.ellipse(X, gy + 2, 62 * s, 9 * s, 0, 0, 7); g.fill();
      const L = document.createElement('canvas'); L.width = c.width; L.height = c.height; const q = L.getContext('2d'); q.setTransform(d * S, 0, 0, -d * S, d * X, d * gy); drawFigure(q, J, { hands, face: FACES[F] || FACES.idle, cloth: clothLocal(cl, 0, 0, 1, 1), rim: st.rim, key: st.key, rimDir: st.light && st.light.rimDir, amb: st.amb, lit: st.lit, bounce: st.bounce, tone: st.tone, px: S, lw: 1.6 }); g.drawImage(L, 0, 0, W, H);
      drawBox(g, W * 0.62, gy + 6, s, id !== 'rin', quiet(FIGHTERS[id].color));
    } catch (e) { /* the words still stand on their own */ }
  }, [id, here, set, stage]);
  return <canvas ref={ref} className="nk-endart" aria-hidden="true" />;
}

// ---------------------------------------------------------------- settings
function Settings({ settings, setSettings, keys, setKeys, onClose, input, touch }) {
  const [wait, setWait] = useState(null);
  useEffect(() => {
    if (!wait) return undefined;
    const h = (e) => {
      e.preventDefault(); e.stopPropagation();
      if (e.code !== 'Escape') {
        const k = JSON.parse(JSON.stringify(keys));
        for (const p of [0, 1]) for (const a of ACTIONS) k[p][a] = k[p][a].filter((c) => c !== e.code); // a key does one job
        k[wait.p][wait.a] = [e.code, ...k[wait.p][wait.a].slice(0, 1)];
        setKeys(k);
      }
      setWait(null);
    };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, [wait, keys, setKeys]);
  const set = (o) => setSettings({ ...settings, ...o }), music = settings.music && !settings.muted, sfx = settings.muted ? 0 : settings.sfx;
  const hear = (o) => set(settings.muted ? { music: false, sfx: 0, ...o, muted: false } : o); // muted by the button on the title: the one that is touched here comes back
  return (
    <div className="nk-panel nk-settings" role="dialog" aria-label="Settings">
      <header className="nk-panel__head"><b>SETTINGS</b></header>
      <div className="nk-set">
        <div className="nk-setrow" role="group" aria-label="CPU level">CPU level<span className="nk-seg">{[1, 2, 3].map((l) => <button key={l} type="button" autoFocus={l === settings.level} className={settings.level === l ? 'is-on' : ''} onClick={() => set({ level: l })}>{LEVELS[l].name}</button>)}</span></div>
        <div className="nk-setrow" role="group" aria-label="Music">Music<span className="nk-seg">{[true, false].map((v) => <button key={String(v)} type="button" className={music === v ? 'is-on' : ''} onClick={() => hear({ music: v })}>{v ? 'ON' : 'OFF'}</button>)}</span></div>
        <div className="nk-setrow" role="group" aria-label="Sound">Sound<span className="nk-seg">{[0, 0.4, 0.8, 1].map((v) => <button key={v} type="button" className={sfx === v ? 'is-on' : ''} onClick={() => hear({ sfx: v })}>{v === 0 ? 'OFF' : Math.round(v * 100) + '%'}</button>)}</span></div>
        <div className="nk-setrow" role="group" aria-label="Effects">Effects<span className="nk-seg">{['full', 'lite'].map((v) => <button key={v} type="button" className={settings.fx === v ? 'is-on' : ''} onClick={() => set({ fx: v })}>{v.toUpperCase()}</button>)}</span></div>
        <div className="nk-setrow" role="group" aria-label="Shake and flashes">Shake and flashes<span className="nk-seg">{[true, false].map((v) => <button key={String(v)} type="button" className={settings.shake === v ? 'is-on' : ''} onClick={() => set({ shake: v })}>{v ? 'ON' : 'OFF'}</button>)}</span></div>
        {!touch && <div className="nk-setrow" role="group" aria-label="Move card in fights">Move card in fights<span className="nk-seg">{[true, false].map((v) => <button key={String(v)} type="button" className={settings.card !== false === v ? 'is-on' : ''} onClick={() => set({ card: v })}>{v ? 'SHOW' : 'HIDE'}</button>)}</span></div>}
        <div className="nk-setrow" role="group" aria-label="Touch controls">Touch controls<span className="nk-seg">{['auto', 'on', 'off'].map((v) => <button key={v} type="button" className={settings.touch === v ? 'is-on' : ''} onClick={() => set({ touch: v })}>{v.toUpperCase()}</button>)}</span></div>
      </div>
      {!touch && <div className="nk-keys">
        {[0, 1].map((p) => (
          <div key={p} className="nk-keys__col">
            <b>{p ? 'PLAYER 2' : 'PLAYER 1'} KEYS</b>
            {ACTIONS.map((a) => (
              <div className="nk-keyrow" key={a}>
                <span>{ACTION_LABEL[a]}</span>
                <button type="button" className={'nk-key' + (wait && wait.p === p && wait.a === a ? ' is-wait' : '')} onClick={() => setWait({ p, a })}>
                  {wait && wait.p === p && wait.a === a ? 'press a key' : keys[p][a].map(keyName).join(' / ')}
                </button>
              </div>
            ))}
          </div>
        ))}
      </div>}
      {touch && <p className="nk-help">On a touch screen: the pad on the left moves, LIGHT / HEAVY / SPECIAL attack, and THROW, EX and SUPER press the button combinations for you.</p>}
      {!touch && <p className="nk-help">Gamepads use the standard layout: X light, Y heavy, B special, A or LB throw, RB EX, triggers super, Start pauses.</p>}
      <div className="nk-row">{!touch && <button type="button" className="nk-btn nk-btn--ghost" onClick={() => setKeys(JSON.parse(JSON.stringify(DEFAULT_KEYS)))}>Reset keys</button>}<button type="button" className="nk-btn" onClick={onClose}>Done</button></div>
    </div>
  );
}

// Result banner: in 1P modes it speaks to the player (YOU WIN / YOU LOSE); colour follows the winner's side palette.
function resultLine(r, screen) {
  if (screen === 'ending') return { title: 'ARCADE CLEAR', sub: `${FIGHTERS[r.ids[0]].name} · the end of the night`, color: FIGHTERS[r.ids[0]].color };
  if (r.winner < 0) return { title: 'DRAW', sub: 'Nobody walks away', color: '#a29fb8' };
  const id = r.ids[r.winner]; const col = (r.mirror && r.winner === 1 && sideColor(id, true)) || FIGHTERS[id].color;
  const onePlayer = r.cpu && !r.cpu[0] && r.cpu[1];
  if (onePlayer) return r.winner === 0 ? { title: 'YOU WIN', sub: `${FIGHTERS[id].name} wins`, color: col } : { title: 'YOU LOSE', sub: `CPU ${FIGHTERS[id].name} wins`, color: col, lose: true };
  return { title: `${FIGHTERS[id].name} WINS`, sub: `Player ${r.winner + 1}`, color: col };
}

const lostOnePlayer = (r) => r && r.cpu && !r.cpu[0] && r.cpu[1] && r.winner === 1;

// ---------------------------------------------------------------- the game
export default function NeonKumite({ onExit }) {
  const rootRef = useRef(null), canvasRef = useRef(null);
  const eng = useRef(null), audio = useRef(null), input = useRef(null);
  const [screen, setScreen] = useState('title');
  const [overlay, setOverlay] = useState(null); // 'settings' | 'moves' | null
  const [paused, setPaused] = useState(false);
  const [mode, setMode] = useState('arcade');
  const [pick, setPick] = useState({ step: 0, p1: 'rin', p2: 'ganji', cursor: 0, level: 2, stage: 'random' });
  const [result, setResult] = useState(null);
  const [arcade, setArcade] = useState(null);
  const [settings, setSettingsS] = useState(() => load('settings', DEF_SETTINGS));
  const [keys, setKeysS] = useState(() => { try { const v = JSON.parse(localStorage.getItem(LS + 'keys') || 'null'); return v && v.length === 2 ? v : JSON.parse(JSON.stringify(DEFAULT_KEYS)); } catch (e) { return JSON.parse(JSON.stringify(DEFAULT_KEYS)); } });
  const [progress, setProgress] = useState(() => load('arcade', { cleared: {}, best: 0 }));
  const [movesId, setMovesId] = useState('rin');
  const [portrait, setPortrait] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const [phone, setPhone] = useState(false); // held upright, narrow
  const [pad, setPad] = useState(false);
  const [trainOpt, setTrainOpt] = useState({ dummy: 'stand', refill: true, meter: true, boxes: false });
  const [vs, setVs] = useState(null);
  const [card, setCard] = useState(null); // arcade story card
  const [tip, setTip] = useState(false); // one-time offer of the lesson before the first fight
  const [lesson, setLesson] = useState(null);
  useAwake(screen === 'fight' && !paused);
  // two can play where there is a keyboard, a mouse or a pad beside the glass
  useEffect(() => { const see = () => setPad([...(navigator.getGamepads?.() || [])].some((g) => g && g.connected)); see(); window.addEventListener('gamepadconnected', see); window.addEventListener('gamepaddisconnected', see); return () => { window.removeEventListener('gamepadconnected', see); window.removeEventListener('gamepaddisconnected', see); }; }, []);
  const two = pad || !coarse || window.matchMedia('(any-pointer: fine)').matches;
  const ui = useRef({}); ui.current = { ...ui.current, screen, overlay, paused, mode, pick, arcade, settings, progress, tip, lesson };

  const setSettings = (s) => { setSettingsS(s); save('settings', s); };
  const setKeys = (k) => { setKeysS(k); try { localStorage.setItem(LS + 'keys', JSON.stringify(k)); } catch (e) { /* blocked */ } };
  useEffect(() => { if (input.current) input.current.keys = keys; }, [keys]);
  useEffect(() => {
    const E = eng.current; if (!E) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    E.R.reduced = reduced || !settings.shake; E.plain = settings.fx === 'lite'; E.R.lowFx = E.plain || E.ease.lite; E.R.stage = null;
    const hear = settings.music && !settings.muted; if (audio.current) { audio.current.set({ sfx: settings.muted ? 0 : settings.sfx, music: hear }); if (hear) audio.current.music(ui.current.screen === 'fight' && E.cfg ? Math.max(0, STAGE_IDS.indexOf(E.cfg.stage)) : 0, ui.current.screen !== 'fight'); }
  }, [settings]);

  // ---------- mount: canvas, engine, loop, listeners
  useEffect(() => {
    const canvas = canvasRef.current, root = rootRef.current;
    audio.current = createAudio(); input.current = createInput(); input.current.keys = keys;
    const E = createEngine(canvas, audio.current, input.current, { onMatchEnd: (res, S) => matchEnd(res, S), onLesson: (l) => { if (l.over) markSeen(); setLesson(l); } });
    eng.current = E;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    E.R.reduced = reduced || !settings.shake; E.R.lowFx = settings.fx === 'lite';
    setCoarse(window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false);
    const edges = makeEdges(root);
    const resize = () => { const r = root.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return; const dpr = Math.min(2, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(3.7e6 / (r.width * r.height)))) * E.fine; E.R.resize(Math.max(1, r.width), Math.max(1, r.height), dpr); E.R.edge = edges.read(); setPortrait(r.height > r.width * 1.05); setPhone(r.height > r.width && r.width <= 760); E.draw(0, true); };
    E.refit = resize; const ro = new ResizeObserver(resize); ro.observe(root); ro.observe(edges.el, { box: 'border-box' }); resize();
    attract();
    // fonts: rebuild the stage layers once the display fonts are in
    if (document.fonts && document.fonts.load) Promise.all(['900 40px "Noto Sans JP"', '400 40px Bangers', '700 20px Rajdhani', '400 20px NEMESYS'].map((f) => document.fonts.load(f, 'やきとり居酒屋新橋高架下雨の横丁屋上組手 K.O. FIGHT 0123456789').catch(() => null))).then(() => { if (eng.current) eng.current.R.stage = null; }).catch(() => {});
    let raf = 0, last = performance.now(), live = true;
    const loop = (t) => {
      if (!live) return;
      const dt = Math.max(0, Math.min(0.1, (t - last) / 1000)); last = t;
      const u = ui.current;
      const humans = !E.cfg ? [0] : E.cfg.mode === 'training' || E.cfg.mode === 'lesson' ? [0] : [0, 1].filter((i) => !E.cfg.cpu[i]);
      input.current.pollPads(humans.length ? humans : [0]);
      if (input.current.start.some(Boolean) && !E.startHeld && u.screen === 'fight') { if (u.tip && !u.paused) startLesson(u.tip, u.tipCfg); else togglePause(); }
      E.startHeld = input.current.start.some(Boolean);
      padMenus(u);
      raf = requestAnimationFrame(loop);
      try { E.frame(dt); } catch (err) { if (!E.errLogged) { E.errLogged = 1; console.warn('kumite frame', err); } }
    };
    raf = requestAnimationFrame(loop);
    const kd = (e) => {
      const u = ui.current;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (!audio.current.ready) audio.current.unlock();
      if (u.screen === 'fight' && !u.overlay && !u.paused && (input.current.claims(e.code) || e.code === 'Space')) e.preventDefault();
      // first-fight tip is modal: the confirm keys (J, Space, Enter) and Esc dismiss it; the fight stays frozen until then
      if (u.screen === 'fight' && u.tip && !u.paused && !u.overlay) { if (['Escape', 'KeyP'].includes(e.code)) { e.preventDefault(); dismissTip(); } else menuKeys(e, u); return; }
      if (e.code === 'Escape' || e.code === 'KeyP') { if (u.overlay) { setOverlay(null); return; } if (u.screen === 'fight') { togglePause(); return; } }
      if (!e.repeat) input.current.onKey(e, true);
      if (u.screen !== 'fight' || u.paused || u.overlay || (u.lesson && u.lesson.over)) menuKeys(e, u);
    };
    const ku = (e) => input.current.onKey(e, false);
    const blur = () => input.current.clear();
    const vis = () => { if (document.hidden) { input.current.clear(); if (ui.current.screen === 'fight' && !ui.current.paused) togglePause(true); audio.current.suspend(); } else audio.current.resume(); };
    const offFull = onFull(() => { if (!isFull() && ui.current.screen === 'fight' && !ui.current.paused) togglePause(true); }); // out of full screen is out of the fight for a moment
    const gesture = () => { audio.current.unlock(); };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur); document.addEventListener('visibilitychange', vis);
    root.addEventListener('pointerdown', gesture);
    // test hook
    window.__game = {
      id: 'kumite',
      state: () => ({ screen: ui.current.screen, paused: ui.current.paused, overlay: ui.current.overlay, mode: E.cfg ? E.cfg.mode : null, ...(E.summary() || {}), training: E.cfg && E.cfg.mode === 'training' ? { ...E.training, track: undefined } : null, lowFx: E.R.lowFx }),
      advance: (sec) => E.advance(sec),
      realtime: () => { E.manual = false; },
      input: { set: (p, bits) => { input.current.override[p] = bits; }, clear: () => { input.current.override = [null, null]; }, B },
      reset: () => E.reset(),
      startMatch: (o = {}) => {
        const cfg = { p1: o.p1 || 'rin', p2: o.p2 || 'ganji', cpu: [!!o.cpu1, o.cpu2 !== false], level: o.level || 2, stage: o.stage || 'viaduct', mode: o.mode || 'versus', rival: !!o.rival };
        setLesson(null); setTip(false); setOverlay(null); setPaused(false); setMode(cfg.mode); setScreen('fight'); E.start(cfg); E.manual = o.manual !== false; return true;
      },
      pause: () => { if (!ui.current.paused) togglePause(); }, resume: () => { if (ui.current.paused) togglePause(); },
      setScreen: (s) => setScreen(s), overlay: (o) => setOverlay(o),
      show: (s, r) => { setResult({ winner: 0, wins: [2, 1], cpu: [false, true], mode: 'arcade', quote: FIGHTERS[r.ids[0]].quote[0], ...r }); setScreen(s); },
      lesson: (id = 'rin') => { startLesson(id); eng.current.manual = true; return true; },
      training: (o) => { Object.assign(E.training, o); setTrainOpt((t) => ({ ...t, ...o })); if (o.boxes != null) E.R.hitboxes = o.boxes; },
      sim: () => E.S, renderer: E.R,
    };
    return () => {
      live = false; cancelAnimationFrame(raf); ro.disconnect();
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', vis);
      root.removeEventListener('pointerdown', gesture); offFull(); edges.remove();
      audio.current.close();
      if (window.__game && window.__game.id === 'kumite') delete window.__game;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- flows
  function attract() {
    const E = eng.current; const some = ROSTER.filter((id) => LOOKS[id] && LOOKS[id].mats), who = some.length > 1 ? some : ROSTER, pl = Object.keys(PLACES).filter((k) => k === ARCADE_STAGES[0] || fetched(k)); /* the title shows the painted people in the painted streets, but never fetches a street the first fight does not need */ const a = who[Math.floor(Math.random() * who.length)]; let b = who[Math.floor(Math.random() * who.length)]; if (b === a) b = who[(who.indexOf(a) + 1) % who.length];
    E.start({ p1: a, p2: b, cpu: [true, true], level: 3, stage: pl[Math.floor(Math.random() * pl.length)], mode: 'attract' });
    if (audio.current) audio.current.music(0, true);
  }
  const togglePause = useCallback((force) => {
    const E = eng.current; if (!E) return;
    const p = force === true ? true : !ui.current.paused;
    E.paused = p || !!ui.current.tip; setPaused(p); setOverlay(null); input.current.clear();
    if (audio.current) audio.current.ui(p ? 'back' : 'ok');
  }, []);
  function seenLesson() { try { return localStorage.getItem(LS + 'tutorial') === '1'; } catch (e) { return true; /* storage blocked */ } }
  function markSeen() { try { localStorage.setItem(LS + 'tutorial', '1'); } catch (e) { /* storage blocked */ } }
  // the lesson: pend is the fight to go to afterwards (none when it was opened from the menu)
  function startLesson(id, pend) { const E = eng.current; ui.current.pend = pend || null; ui.current.tip = false; setTip(false); setMode('lesson'); setLesson({ i: 0, n: 0, pause: 0, done: 0, over: false }); setPaused(false); setOverlay(null); setScreen('fight'); E.manual = false; E.start({ p1: id, p2: id === 'ganji' ? 'rin' : 'ganji', cpu: [false, false], stage: 'viaduct', mode: 'lesson' }); E.S.phase = 'fight'; if (audio.current) audio.current.ui('ok'); }
  function endLesson() { const pend = ui.current.pend; markSeen(); setLesson(null); ui.current.pend = null; if (pend) { setMode(pend.mode === 'versus' ? 'versus' : pend.mode); setScreen('fight'); eng.current.start(pend); if (audio.current) audio.current.ui('ok'); } else openMode('arcade'); }
  function dismissTip() {
    markSeen();
    ui.current.tip = false; setTip(false); input.current.clear();
    if (eng.current && !ui.current.paused) eng.current.paused = false;
    if (audio.current) audio.current.ui('ok');
  }
  function matchEnd(res, S) {
    const u = ui.current; const E = eng.current;
    if (E.cfg.mode === 'attract') { setTimeout(() => { if (ui.current.screen !== 'fight') attract(); }, 1500); return; }
    setTimeout(() => {
      const w = res.winner; const human0 = !E.cfg.cpu[0];
      const r = { winner: w, ids: [S.f[0].id, S.f[1].id], wins: res.wins, mode: E.cfg.mode, cpu: [...E.cfg.cpu], mirror: S.f[0].id === S.f[1].id, quote: w === 0 && u.mode === 'arcade' && STORY.after[S.f[0].id + '>' + S.f[1].id] ? STORY.after[S.f[0].id + '>' + S.f[1].id] : w >= 0 ? FIGHTERS[S.f[w].id].quote[S.frame % 3] : 'Nobody walks away from this one.' };
      if (u.mode === 'arcade' && u.arcade) {
        if (w === 0) {
          const a = { ...u.arcade, idx: u.arcade.idx + 1 };
          if (a.idx >= a.ladder.length) {
            const pg = ui.current.progress; const pr = { ...pg, cleared: { ...pg.cleared, [a.p1]: Math.max(pg.cleared[a.p1] || 0, a.level) }, best: Math.max(pg.best || 0, a.level) };
            setProgress(pr); save('arcade', pr); setArcade(a); setResult({ ...r, clear: true }); setScreen('ending'); return;
          }
          setArcade(a); setResult({ ...r, next: true }); setScreen('result'); return;
        }
        setResult({ ...r, lost: true }); setScreen('result'); return;
      }
      setResult(r); setScreen('result');
    }, 1400);
    if (audio.current && E.cfg.mode !== 'attract') audio.current.music(0, true);
  }
  function startFight(cfg) {
    const E = eng.current;
    setVs({ p1: cfg.p1, p2: cfg.p2, rival: cfg.rival, stage: cfg.stage, round: cfg.round, banter: cfg.banter, rivalLine: cfg.rivalLine });
    setScreen('vs'); E.manual = false;
    if (audio.current) audio.current.ui('ok');
    clearTimeout(ui.current.vsT);
    const go = () => {
      clearTimeout(ui.current.vsT); ui.current.vsGo = null;
      setScreen('fight'); setPaused(false); setTip(false); ui.current.tip = false; E.start(cfg);
      // first fight ever with a human on P1: one short prompt that teaches block and one special
      if (!seenLesson() && cfg.mode !== 'training' && !cfg.cpu[0] && cfg.cpu[1]) { E.paused = true; setTip(cfg.p1); ui.current.tipCfg = cfg; }
    };
    ui.current.vsGo = go;
    ui.current.vsT = setTimeout(go, cfg.mode === 'training' ? 10 : cfg.banter ? 4200 : 1500);
  }
  function arcadeFight(a) { startFight(arcadeCfg(a)); }
  function arcadeCfg(a) {
    const opp = a.ladder[a.idx]; const rival = a.idx === a.ladder.length - 1;
    return { p1: a.p1, p2: opp, cpu: [false, true], level: rival ? Math.min(4, a.level + 1) : a.idx === 0 ? Math.max(1, a.level - 1) : a.level, // the first fight is always a friendly one
      stage: ARCADE_STAGES[a.idx], mode: 'arcade', rival, round: `FIGHT ${a.idx + 1} OF ${a.ladder.length}`, banter: bant(a.p1, opp), rivalLine: rival ? STORY.rival[a.p1] : null };
  }
  function openStory(id, level) {
    const last = id === 'rin' ? 'suzu' : 'rin', first = ROSTER.filter((r) => r !== id && r !== last); if (Math.random() < 0.5) first.reverse(); // whoever has the best claim to the box comes third, then a double on the roof
    setArcade({ p1: id, ladder: [...first, last, id], idx: 0, level }); setCard({ kind: 'intro', id, fresh: !seenLesson() }); setScreen('story');
  }
  function choose(id) {
    const p = ui.current.pick; const m = ui.current.mode;
    if (audio.current) audio.current.ui('ok');
    if (m === 'arcade') {
      openStory(id, p.level); return;
    }
    if (p.step === 0) { setPick({ ...p, p1: id, step: 1 }); return; }
    setPick({ ...p, p2: id, step: 2 }); setScreen('stage');
  }
  function previewStage(id) { // the fight behind the menu moves to the stage in focus, once the focus has rested on it
    clearTimeout(ui.current.stT); ui.current.stT = setTimeout(() => { const E = eng.current; if (E && E.S && ui.current.screen === 'stage' && E.cfg.mode === 'attract' && E.S.stage !== id) { E.S.stage = id; E.R.setStage(id); } }, 160);
  }
  function goStage(stage) {
    const p = ui.current.pick; const m = ui.current.mode;
    const cfg = { p1: p.p1, p2: p.p2, stage, level: p.level, mode: m === 'versus2' ? 'versus' : m, cpu: [false, m === 'versus'] };
    if (m === 'training') { cfg.cpu = [false, false]; Object.assign(eng.current.training, trainOpt); }
    startFight(cfg);
  }
  function openMode(m, pickFirst) {
    if (audio.current) { audio.current.unlock(); audio.current.ui('ok'); }
    if (m === 'arcade' && !pickFirst && !seenLesson()) { setLesson(null); setMode(m); setPick({ step: 0, p1: 'rin', p2: ui.current.pick.p2, level: settings.level, stage: 'random' }); openStory('rin', settings.level); return; } // a first visit: two presses to the first fight, the choice of fighter and the lesson are on the card
    setLesson(null); setMode(m === 'lesson' ? 'arcade' : m); setPick({ step: 0, p1: ui.current.pick.p1, p2: ui.current.pick.p2, level: settings.level, stage: 'random' }); setScreen('select');
  }
  function backToTitle() { setLesson(null); ui.current.pend = null; ui.current.tip = false; setTip(false); setOverlay(null); setPaused(false); setResult(null); setScreen('title'); attract(); }
  function rematch() { const E = eng.current; const c = { ...E.cfg }; if (c.mode === 'lesson') { startLesson(c.p1, ui.current.pend); return; } if (ui.current.mode === 'arcade' && ui.current.arcade) { arcadeFight(ui.current.arcade); return; } startFight(c); }

  // ---------- keyboard and pad menu navigation
  function menuKeys(e, u) {
    const nav = { ArrowUp: -1, KeyW: -1, ArrowLeft: -1, KeyA: -1, ArrowDown: 1, KeyS: 1, ArrowRight: 1, KeyD: 1 };
    const scope = rootRef.current && (rootRef.current.querySelector('[data-menu].is-top') || rootRef.current.querySelector('[data-menu]'));
    if (!scope) return;
    const items = [...scope.querySelectorAll('button:not([disabled])')];
    if (!items.length) return;
    const i = items.indexOf(document.activeElement);
    if (nav[e.code] != null) { e.preventDefault(); const n = items[(i + nav[e.code] + items.length) % items.length] || items[0]; n.focus(); if (audio.current) audio.current.ui('move'); }
    else if (e.code === 'KeyJ' || e.code === 'Enter' || e.code === 'Space') { if (i >= 0 && e.code === 'KeyJ') { e.preventDefault(); items[i].click(); } else if (i < 0) { e.preventDefault(); items[0].focus(); } }
    else if (e.code === 'KeyK' || e.code === 'Backspace') { const back = scope.querySelector('[data-back]') || scope.querySelector('.gamebar__out'); if (back) { e.preventDefault(); if (u.screen === 'title' && !u.overlay) { if (document.activeElement !== back) { back.focus(); if (audio.current) audio.current.ui('move'); } } else back.click(); } }
  }
  function padMenus(u) {
    const I = input.current; const b = I.padBits[0] | I.padBits[1]; const prev = I.padMenuPrev || 0; I.padMenuPrev = b;
    if (u.screen === 'fight' && !u.paused && !u.overlay && !u.tip && !(u.lesson && u.lesson.over)) return;
    const pr = b & ~prev; if (!pr) return;
    const fake = (code) => menuKeys({ code, preventDefault() {} }, u);
    if (pr & (B.U | B.L)) fake('ArrowUp'); if (pr & (B.D | B.R)) fake('ArrowDown');
    if (pr & B.LP) { const a = document.activeElement; if (a && a.tagName === 'BUTTON') a.click(); else fake('Enter'); }
    if (pr & B.SP) fake('KeyK');
  }

  // ---------- render
  const showTouch = screen === 'fight' && !paused && !overlay && (settings.touch === 'on' || (settings.touch === 'auto' && coarse)) && mode !== 'attract' && !tip;
  if (eng.current) eng.current.R.touch = (settings.touch === 'on' || (settings.touch === 'auto' && coarse)) && mode !== 'attract';
  if (eng.current) eng.current.R.empty = screen === 'stage';
  if (eng.current) eng.current.R.bare = coarse && (screen !== 'fight' || paused || !!overlay); // a phone has no room for the bars behind a menu
  const bar = <GameBar sound={!settings.muted && (settings.music || settings.sfx > 0)} onSound={(on) => setSettings(!on ? { ...settings, muted: true } : settings.music || settings.sfx > 0 ? { ...settings, muted: false } : { ...settings, muted: false, music: true, sfx: 0.8 })} onExit={onExit} />;
  const E = eng.current;
  const ladder = arcade ? arcade.ladder : [];
  const p1ch = FIGHTERS[pick.p1];
  const cur = FIGHTERS[(screen === 'select' && pick.step === 1 ? pick.p2 : pick.p1)] || p1ch;
  return (
    <div ref={rootRef} className={'nk' + (portrait ? ' nk--portrait' : '') + (screen === 'fight' ? ' nk--fight' : '')}>
      <canvas ref={canvasRef} className="nk-canvas" aria-label="NEON KUMITE play field" />
      {screen !== 'fight' && <div className={'nk-dim' + (screen === 'title' ? ' nk-dim--light' : screen === 'stage' ? ' nk-dim--stage' : '')} />}

      {screen === 'title' && !overlay && (
        <div className="nk-title is-top" data-menu>
          <div className="nk-logo"><span className="nk-logo__jp">組手</span><h1>NEON KUMITE</h1><p>{PREMISE}</p></div>
          <nav className="nk-menu" aria-label="Main menu">
            <button type="button" className="nk-btn nk-btn--big" onClick={() => openMode('arcade')} autoFocus>Arcade</button>
            <button type="button" className="nk-btn" onClick={() => openMode('versus')}>Versus CPU</button>
            {two && <button type="button" className="nk-btn" onClick={() => openMode('versus2')}>Versus 2P</button>}
            <button type="button" className="nk-btn" onClick={() => startLesson(pick.p1)}>Learn to fight</button>
            <button type="button" className="nk-btn" onClick={() => openMode('training')}>Training</button>
            <button type="button" className="nk-btn nk-btn--ghost" onClick={() => { setMovesId(pick.p1); setOverlay('moves'); }}>Move list</button>
            <button type="button" className="nk-btn nk-btn--ghost" onClick={() => setOverlay('settings')}>Settings</button>
          </nav>
          {bar}
          <TurnHint />
          {!coarse && <p className="nk-keyhint">Move with W A S D. Fight with J, K and L. Esc pauses.</p>}
        </div>
      )}

      {screen === 'select' && !overlay && (
        <div className="nk-select is-top" data-menu>
          <header className="nk-select__head">
            <button type="button" className="nk-btn nk-btn--ghost nk-btn--sm" data-back onClick={() => (pick.step === 1 ? setPick({ ...pick, step: 0 }) : backToTitle())}>Back</button>
            <h2>{mode === 'arcade' ? 'CHOOSE YOUR FIGHTER' : pick.step === 0 ? (mode === 'versus2' ? 'PLAYER 1 · CHOOSE' : 'CHOOSE YOUR FIGHTER') : mode === 'versus2' ? 'PLAYER 2 · CHOOSE' : mode === 'training' ? 'CHOOSE THE DUMMY' : 'CHOOSE THE CPU OPPONENT'}</h2>
            {(mode === 'arcade' || mode === 'versus') && <span className="nk-seg">{[1, 2, 3].map((l) => <button key={l} type="button" className={pick.level === l ? 'is-on' : ''} onClick={() => setPick({ ...pick, level: l })}>{LEVELS[l].name}</button>)}</span>}
          </header>
          <div className={'nk-pick' + (pick.step === 1 ? ' is-two' : '')}>
            <Big id={pick.p1} label={mode === 'versus2' || pick.step === 1 ? 'PLAYER 1' : 'YOU'} portrait={portrait} phone={phone} dim={pick.step === 1} />
            <div className="nk-cards">
              {ROSTER.map((id) => {
                const c = FIGHTERS[id]; const chosen = pick.step === 1 && pick.p1 === id;
                return (
                  <button key={id} type="button" className={'nk-card' + (chosen ? ' is-p1' : '') + (id === cur.id ? ' is-cur' : '')} style={{ '--c': quiet(c.color) }} onClick={() => choose(id)} onMouseEnter={(e) => e.currentTarget.focus({ preventScroll: true })} onFocus={() => setPick((p) => ({ ...p, [p.step === 1 ? 'p2' : 'p1']: id }))} autoFocus={id === (pick.step === 1 ? pick.p2 : pick.p1)}>
                    <Still id={id} />
                    <span className="nk-card__name">{c.name}</span>
                    <span className="nk-card__style">{c.style}{progress.cleared[id] ? ' · CLEARED' : ''}</span>
                    {chosen && <span className="nk-card__tag">P1</span>}
                  </button>
                );
              })}
            </div>
            {pick.step === 1 && <Big id={pick.p2} label={mode === 'versus2' ? 'PLAYER 2' : mode === 'training' ? 'DUMMY' : 'CPU'} portrait={portrait} phone={phone} flip alt={pick.p1 === pick.p2} />}
          </div>
        </div>
      )}

      {screen === 'stage' && !overlay && (
        <div className="nk-select is-top" data-menu>
          <header className="nk-select__head">
            <button type="button" className="nk-btn nk-btn--ghost nk-btn--sm" data-back onClick={() => { setPick({ ...pick, step: 1 }); setScreen('select'); }}>Back</button>
            <h2>CHOOSE A STAGE</h2>
          </header>
          <div className="nk-stages">
            {STAGE_IDS.map((id, i) => (
              <button key={id} type="button" className="nk-stage" onClick={() => goStage(id)} onFocus={() => previewStage(id)} onPointerEnter={() => previewStage(id)} autoFocus={i === 0}>
                <StageThumb id={id} /><b>{STAGES[id].name}</b><span className="nk-jp">{STAGES[id].jp}</span><span className="nk-stage__fact">{STAGES[id].fact}</span>
              </button>
            ))}
            <button type="button" className="nk-stage nk-stage--rand" onClick={() => goStage('random')}><span className="nk-rand">?</span><b>RANDOM</b><span className="nk-jp">ランダム</span><span className="nk-stage__fact">Somewhere in Minato, after midnight.</span></button>
          </div>
          {mode === 'training' && (
            <p className="nk-help">Training: infinite time, health refills when a combo ends. Pause for dummy modes, hitboxes and meter.</p>
          )}
        </div>
      )}

      {screen === 'vs' && vs && (
        <div className={'nk-vs' + (vs.banter ? ' has-talk' : '')} aria-live="polite" onClick={() => ui.current.vsGo && ui.current.vsGo()}>
          {vs.rivalLine && <p className="nk-vs__rival">{vs.rivalLine}</p>}
          {vs.banter && <p className="nk-vs__say nk-vs__say--l" style={{ '--c': quiet(FIGHTERS[vs.p1].color) }}>{vs.banter[0]}</p>}
          {vs.banter && <p className="nk-vs__say nk-vs__say--r" style={{ '--c': quiet(FIGHTERS[vs.p2].color) }}>{vs.banter[1]}</p>}
          <div className="nk-vs__side nk-vs__l" style={{ '--c': quiet(FIGHTERS[vs.p1].color) }}><Backing id={vs.p1} side={1} /><Portrait id={vs.p1} size={portrait ? 300 : 640} ratio={portrait ? 0.8 : 0.72} bare /><b>{FIGHTERS[vs.p1].name}</b></div>
          <div className="nk-vs__side nk-vs__r" style={{ '--c': quiet(sideColor(vs.p2, vs.p1 === vs.p2) || FIGHTERS[vs.p2].color) }}><Backing id={vs.p2} side={-1} /><Portrait id={vs.p2} size={portrait ? 300 : 640} ratio={portrait ? 0.8 : 0.72} flip bare alt={vs.p1 === vs.p2} /><b>{FIGHTERS[vs.p2].name}</b></div>
          <div className="nk-vs__mid"><span>VS</span>{vs.round && <small>{vs.round}</small>}<small>{STAGES[vs.stage] ? STAGES[vs.stage].name : ''}</small></div>
        </div>
      )}

      {screen === 'story' && card && !overlay && (
        <div className="nk-result nk-story is-top" data-menu>
          <div className="nk-result__card" style={{ '--c': quiet(FIGHTERS[card.id].color) }}>
            <Portrait id={card.id} size={portrait ? 150 : 260} />
            <div>
              <h2>{FIGHTERS[card.id].name}</h2>
              <p className="nk-result__sub">Shimbashi, 1:20 in the morning</p>
              {STORY.intro[card.id].map((l, k) => <p className="nk-story__line" key={k}>{l}</p>)}
              {card.fresh && !coarse && <p className="nk-story__keys">Move with W A S D. Fight with J, K and L.</p>}
            </div>
          </div>
          <nav className="nk-menu nk-menu--row"><button type="button" className="nk-btn nk-btn--big" autoFocus onClick={() => { markSeen(); setCard(null); arcadeFight(arcade); }}>Fight</button>{card.fresh && <button type="button" className="nk-btn" onClick={() => { setCard(null); startLesson(card.id, arcadeCfg(arcade)); }}>Learn to fight first</button>}{card.fresh && <button type="button" className="nk-btn" onClick={() => { setCard(null); openMode('arcade', true); }}>Choose another fighter</button>}<button type="button" className="nk-btn nk-btn--ghost" data-back onClick={backToTitle}>Main menu</button></nav>
        </div>
      )}
      {screen === 'fight' && tip && !paused && !overlay && (
        <div className="nk-tip is-top" data-menu role="dialog" aria-label="How to fight">
          <b>FIRST TIME HERE?</b>
          <p>A quick lesson takes about thirty seconds. {coarse ? '' : 'You will use W A S D to move and J, K, L to fight.'}</p>
          <div className="nk-row"><button type="button" className="nk-btn nk-btn--big" autoFocus onClick={() => startLesson(tip, ui.current.tipCfg)}>Show me</button><button type="button" className="nk-btn" data-back onClick={dismissTip}>Just fight</button></div>
        </div>
      )}
      {(screen === 'result' || screen === 'ending') && result && !overlay && (
        <div className="nk-result is-top" data-menu>
          <div className={'nk-result__card' + (screen === 'ending' ? ' is-ending' : '') + (resultLine(result, screen).lose ? ' is-lose' : '')} style={{ '--c': quiet(resultLine(result, screen).color) }}>
            {screen === 'ending' ? <EndingArt id={result.ids[0]} /> : result.winner >= 0 && <Portrait id={result.ids[result.winner]} size={portrait ? 170 : 280} ratio={1.1} alt={result.mirror && result.winner === 1} />}
            <div>
              <h2>{resultLine(result, screen).title}</h2>
              <p className="nk-result__sub">{resultLine(result, screen).sub}</p>
              {screen === 'ending' ? STORY.ending[result.ids[0]].map((l, k) => <p className="nk-story__line" key={k}>{l}</p>) : <p className="nk-quote">“{result.quote}”</p>}
              {screen !== 'ending' && <p className="nk-score"><b>{result.wins[0]}</b><span> : </span><b>{result.wins[1]}</b><small>{result.cpu && result.cpu[0] ? ' CPU · CPU' : result.cpu && result.cpu[1] ? ' YOU · CPU' : ' P1 · P2'}</small>{result.mode === 'arcade' && arcade ? ` · fight ${Math.min(arcade.idx + (result.next ? 0 : 1), ladder.length)} of ${ladder.length}` : ''}</p>}
            </div>
          </div>
          <nav className="nk-menu nk-menu--row">
            {result.next && <button type="button" className="nk-btn nk-btn--big" autoFocus onClick={() => arcadeFight(arcade)}>Next fight</button>}
            {result.lost && <button type="button" className="nk-btn nk-btn--big" autoFocus onClick={() => arcadeFight(arcade)}>Continue</button>}
            {lostOnePlayer(result) && (eng.current && eng.current.cfg && eng.current.cfg.level > 1) && <button type="button" className="nk-btn" onClick={() => { if (result.mode === 'arcade' && arcade) { const a = { ...arcade, level: 1 }; setArcade(a); arcadeFight(a); } else startFight({ ...eng.current.cfg, level: 1 }); }}>Try on EASY</button>}
            {!result.next && !result.lost && screen !== 'ending' && <button type="button" className="nk-btn nk-btn--big" autoFocus onClick={rematch}>Rematch</button>}
            {screen === 'ending' && <button type="button" className="nk-btn nk-btn--big" autoFocus onClick={() => openMode('arcade')}>Play again</button>}
            <button type="button" className="nk-btn" onClick={() => openMode(mode, true)}>Character select</button>
            <button type="button" className="nk-btn nk-btn--ghost" data-back onClick={backToTitle}>Main menu</button>
            <button type="button" className="nk-btn nk-btn--ghost" onClick={onExit}>Back to the arcade</button>
          </nav>
        </div>
      )}

      {screen === 'fight' && paused && !overlay && (
        <div className="nk-pause is-top" data-menu role="dialog" aria-label="Paused">
          <h2>PAUSED</h2>
          <nav className="nk-menu">
            <button type="button" className="nk-btn nk-btn--big" autoFocus onClick={() => togglePause()} data-back>Resume</button>
            <button type="button" className="nk-btn" onClick={() => { setMovesId(E && E.S ? E.S.f[0].id : 'rin'); setOverlay('moves'); }}>Move list</button>
            {mode === 'training' && <button type="button" className="nk-btn" onClick={() => setOverlay('train')}>Training options</button>}
            <button type="button" className="nk-btn" onClick={() => setOverlay('settings')}>Settings</button>
            <button type="button" className="nk-btn" onClick={() => { E.paused = false; setPaused(false); rematch(); }}>Restart</button>
            <button type="button" className="nk-btn nk-btn--ghost" onClick={() => openMode(mode === 'versus' && E && E.cfg && !E.cfg.cpu[1] ? 'versus2' : mode, true)}>Character select</button>
          </nav>
          {bar}
        </div>
      )}

      {overlay === 'train' && (
        <div className="nk-panel nk-train is-top" data-menu role="dialog" aria-label="Training options">
          <header className="nk-panel__head"><b>TRAINING</b></header>
          <div className="nk-set">
            <div className="nk-setrow" role="group" aria-label="Dummy">Dummy<span className="nk-seg">{[['stand', 'STAND'], ['crouch', 'CROUCH'], ['jump', 'JUMP'], ['block', 'BLOCK AFTER 1ST HIT'], ['cpu', 'CPU']].map(([v, l]) => <button key={v} type="button" className={trainOpt.dummy === v ? 'is-on' : ''} onClick={() => { const o = { ...trainOpt, dummy: v }; setTrainOpt(o); Object.assign(E.training, o); }}>{l}</button>)}</span></div>
            <div className="nk-setrow" role="group" aria-label="Hitboxes">Hitboxes<span className="nk-seg">{[true, false].map((v) => <button key={String(v)} type="button" className={trainOpt.boxes === v ? 'is-on' : ''} onClick={() => { const o = { ...trainOpt, boxes: v }; setTrainOpt(o); E.training.boxes = v; E.R.hitboxes = v; }}>{v ? 'SHOW' : 'HIDE'}</button>)}</span></div>
            <div className="nk-setrow" role="group" aria-label="Meter refill">Meter refill<span className="nk-seg">{[true, false].map((v) => <button key={String(v)} type="button" className={trainOpt.meter === v ? 'is-on' : ''} onClick={() => { const o = { ...trainOpt, meter: v }; setTrainOpt(o); E.training.meter = v; }}>{v ? 'ON' : 'OFF'}</button>)}</span></div>
            <div className="nk-setrow" role="group" aria-label="Health refill">Health refill<span className="nk-seg">{[true, false].map((v) => <button key={String(v)} type="button" className={trainOpt.refill === v ? 'is-on' : ''} onClick={() => { const o = { ...trainOpt, refill: v }; setTrainOpt(o); E.training.refill = v; }}>{v ? 'ON' : 'OFF'}</button>)}</span></div>
          </div>
          <div className="nk-row"><button type="button" className="nk-btn nk-btn--ghost" onClick={() => E.resetPositions()}>Reset positions</button><button type="button" className="nk-btn" autoFocus data-back onClick={() => setOverlay(null)}>Done</button></div>
        </div>
      )}
      {overlay === 'moves' && <div className="nk-ovl is-top" data-menu><MoveList id={movesId} keys={keys} touch={coarse} onPick={setMovesId} onClose={() => setOverlay(null)} /></div>}
      {overlay === 'settings' && <div className="nk-ovl is-top" data-menu><Settings touch={coarse} settings={settings} setSettings={setSettings} keys={keys} setKeys={setKeys} input={input.current} onClose={() => setOverlay(null)} /></div>}

      {showTouch && <TouchPad input={input.current} portrait={portrait} onPause={() => togglePause()} id={E && E.S ? E.S.f[0].id : 'rin'} face={() => (E && E.S ? E.S.f[0].face : 1)} />}
      {screen === 'fight' && !paused && !overlay && !tip && !showTouch && !portrait && settings.card !== false && E && E.S && E.cfg && !E.cfg.cpu[0] && (E.cfg.cpu[1] || E.cfg.mode === 'training' || E.cfg.mode === 'lesson') && <MoveCard id={E.S.f[0].id} keys={keys} engine={eng} />}
      {screen === 'fight' && lesson && !paused && !overlay && E && E.S && <Lesson st={lesson} id={E.S.f[0].id} keys={keys} coarse={showTouch} onSkip={endLesson} onGo={endLesson} />}
      {screen === 'fight' && !paused && !overlay && !(tip && coarse) && <button type="button" className="nk-pausebtn" onClick={() => togglePause()} aria-label="Pause">II</button>}
    </div>
  );
}
