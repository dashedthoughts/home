// MACHI (街): a voxel world-builder sandbox. A block of Tokyo at night, yours to walk and rebuild.
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Game } from './game.js';
import { breathe } from '../pace.js';
import { sleepingBlock } from './core/sleep.js';
import { BLOCKS, PALETTE_ORDER } from './core/blocks.js';
import { KANA } from './core/glyphs.js';
import { TEMPLATES } from './core/starters.js';
import { REQUESTS, RESIDENTS } from './core/requests.js';
import { stampThumb, worldThumb } from './thumbs.js';
import { portrait, portraitAhead } from './render/portraits.js';
import { postcard } from './postcard.js';
import GameBar from '../../components/GameBar.jsx';
import TurnHint from '../../components/TurnHint.jsx';
import { useAwake } from '../../lib/awake.js';

// ---------- block swatches: tiny isometric cubes drawn once on a canvas ----------
const swatchCache = new Map();
function swatch(id) {
  if (swatchCache.has(id)) return swatchCache.get(id);
  const b = BLOCKS[id]; if (!b || typeof document === 'undefined') return '';
  const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d');
  const n = parseInt(b.color.slice(1), 16), R = (n >> 16) & 255, G = (n >> 8) & 255, B = n & 255;
  const sh = (k) => `rgb(${Math.min(255, R * k) | 0},${Math.min(255, G * k) | 0},${Math.min(255, B * k) | 0})`;
  const glow = b.em > 0;
  if (glow) { x.shadowColor = b.color; x.shadowBlur = 12; }
  const half = b.shape === 'slab' ? 0.5 : 1, thin = b.shape === 'post' ? 0.35 : b.shape === 'lantern' ? 0.7 : 1;
  const cx = 24, top = 8 + (1 - half) * 14, s = 15 * thin, h = 20 * half;
  if (b.shape === 'cross') {
    x.strokeStyle = sh(1); x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 5; i++) { x.moveTo(24, 40); x.lineTo(12 + i * 6, 12 + (i % 2) * 6); } x.stroke();
    x.fillStyle = sh(1.2); for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(12 + i * 6, 12 + (i % 2) * 6, 3, 0, 7); x.fill(); }
  } else if (b.shape === 'curtain') {
    x.fillStyle = sh(1); for (let i = 0; i < 3; i++) x.fillRect(10 + i * 10, 10, 8, 26); x.fillStyle = sh(0.6); x.fillRect(8, 8, 32, 4);
  } else {
    x.globalAlpha = b.pass === 'glass' || b.pass === 'water' ? 0.7 : 1;
    x.fillStyle = glow ? sh(1.15) : sh(1.12); x.beginPath(); x.moveTo(cx, top); x.lineTo(cx + s * 1.15, top + s * 0.6); x.lineTo(cx, top + s * 1.2); x.lineTo(cx - s * 1.15, top + s * 0.6); x.closePath(); x.fill();
    x.shadowBlur = 0;
    x.fillStyle = glow ? sh(0.95) : sh(0.82); x.beginPath(); x.moveTo(cx - s * 1.15, top + s * 0.6); x.lineTo(cx, top + s * 1.2); x.lineTo(cx, top + s * 1.2 + h); x.lineTo(cx - s * 1.15, top + s * 0.6 + h); x.closePath(); x.fill();
    x.fillStyle = glow ? sh(0.8) : sh(0.62); x.beginPath(); x.moveTo(cx + s * 1.15, top + s * 0.6); x.lineTo(cx, top + s * 1.2); x.lineTo(cx, top + s * 1.2 + h); x.lineTo(cx + s * 1.15, top + s * 0.6 + h); x.closePath(); x.fill();
    if (b.shape.startsWith('stair')) { x.fillStyle = sh(1.12); x.fillRect(cx - 4, top - 6, 8, 6); }
  }
  const url = c.toDataURL(); swatchCache.set(id, url); return url;
}

// ---------- icons ----------
const P = {
  place: 'M12 4v16M4 12h16', remove: 'M5 12h14', paint: 'M4 20l6-6M14 4l6 6-8 8-6-6z', pick: 'M15 4l5 5-9 9H6v-5z M13 6l5 5',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8', line: 'M5 19L19 5', select: 'M4 4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 8V4', stamp: 'M8 4h8v6l3 3v3H5v-3l3-3z M5 20h14',
  undo: 'M9 7L4 12l5 5 M4 12h11a5 5 0 010 10h-3', redo: 'M15 7l5 5-5 5 M20 12H9a5 5 0 000 10h3', mx: 'M12 3v18 M8 7l-4 5 4 5 M16 7l4 5-4 5', mz: 'M3 12h18 M7 8l5-4 5 4 M7 16l5 4 5-4',
  grid: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z', moon: 'M20 14A8 8 0 1110 4a6 6 0 0010 10z', rain: 'M7 15a5 5 0 115-8 4 4 0 116 5H7z M8 19l-1 2 M12 19l-1 2 M16 19l-1 2',
  photo: 'M4 7h4l2-3h4l2 3h4v12H4z M12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7z', help: 'M9 9a3 3 0 116 0c0 2-3 2-3 5 M12 18v.5', menu: 'M4 7h16M4 12h16M4 17h16', close: 'M6 6l12 12M18 6L6 18',
  turn: 'M19 12a7 7 0 11-2.5-5.4 M17 2v5h-5', more: 'M5 12h.01M12 12h.01M19 12h.01', snow: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9', back: 'M15 5l-7 7 7 7',
  walk: 'M13 4a2 2 0 100 4 2 2 0 000-4z M11 21l2-6-3-3 1-4 4 3h3 M8 13l-2 8', build: 'M4 20h16 M6 20V10l6-5 6 5v10 M10 20v-5h4v5', save: 'M5 4h11l3 3v13H5z M8 4v5h7V4 M8 20v-6h8v6',
};
const Icon = ({ n, s = 20 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;
const TOOL_META = { place: ['Build', 'P'], remove: ['Remove', 'X'], stamp: ['Pieces', 'T'], paint: ['Paint', 'C'], pick: ['Pick', 'I'], box: ['Fill box', 'B'], line: ['Wall', 'L'], select: ['Select', 'M'] };
const EXTRA_TOOLS = ['paint', 'box', 'line', 'pick', 'select'];
const NEONS = [['neonpink', 'Pink'], ['neoncyan', 'Cyan'], ['neonred', 'Red'], ['neonamber', 'Amber'], ['neongreen', 'Green'], ['neonblue', 'Violet']];
const fmtHour = (h) => { const H = Math.floor(h), M = Math.floor((h - H) * 60); return `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`; };

// is a speech card on screen?
const asking = (g, ui) => !!(g && ui && !ui.intro && !ui.photo && !ui.panel && !ui.show && (ui.reqDone || (g.request && g.req.open && ui.doing !== g.request.id && g.life.asker)));

export default function Machi({ onExit }) {
  const stage = useRef(null), canvas = useRef(null), gref = useRef(null);
  const [, force] = useReducer((n) => n + 1, 0);
  const [err, setErr] = useState(null);
  useEffect(() => {
    let g = null, un = null, gone = false;
    (async () => { // the block first, then the machine that shows it: two shorter stretches, and the page can draw in between
      await breathe(); if (gone) return; sleepingBlock();
      await breathe(); if (gone) return;
      let q = null;
      try { q = new Game(canvas.current, stage.current, { onExit }); for (const _ of q.build()) { await breathe(); if (gone) { q.renderer.dispose(); return; } } } catch (e) { setErr(e && e.message ? e.message : 'WebGL is not available'); return; }
      gref.current = g = q;
      un = g.subscribe(force);
      force();
    })();
    return () => { gone = true; if (g) { un(); g.dispose(); } gref.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const g = gref.current;
  const ui = g ? g.ui : null;
  useAwake(!!ui && !g.held);
  const who = g && g.request ? g.request.who : null; // the face of whoever asks next is drawn ahead of time, not in the moment it is shown
  useEffect(() => { if (!who) return undefined; const t = setTimeout(portraitAhead, 700, who); return () => clearTimeout(t); }, [who]);
  return (
    <div className={`machi ${ui && ui.dragging ? 'is-dragging' : ''} ${asking(g, ui) ? 'is-asking' : ''} ${ui && ui.intro ? 'is-intro' : ''} ${ui && ui.show && !ui.photo ? 'is-show' : ''} ${ui && ui.show && ui.show.cut ? 'is-cut' : ''} ${ui && ui.tool === 'stamp' ? 'has-tray' : ''} ${ui && ui.panel ? 'has-panel' : ''} ${ui ? `is-${ui.mode}` : ''} ${ui && ui.photo ? 'is-photo' : ''} ${g && g.touch ? 'is-touch' : ''}`} ref={stage}>
      <canvas className="machi__gl" ref={canvas} aria-label="MACHI voxel town. Build mode: click to place, right-click to remove, drag to orbit." tabIndex={0} />
      {err && <div className="m-error"><b>MACHI needs WebGL</b><p>{err}</p><button type="button" className="m-btn" onClick={onExit}>Back to the arcade</button></div>}
      {g && <Hud g={g} ui={ui} onExit={onExit} />}
    </div>
  );
}

function Hud({ g, ui, onExit }) {
  const walk = ui.mode === 'walk';
  if (ui.photo) return <PhotoPanel g={g} ui={ui} />;
  if (ui.intro) return (
    <div className="m-intro" onPointerDown={() => g.skipIntro()}>
      <h1 className="m-intro__t"><span lang="ja">街</span>MACHI</h1>
      <p>The block has gone quiet.</p><p>One evening, twelve small favours. Let us wake it up.</p>
      <button type="button" className="m-intro__skip" onClick={() => g.skipIntro()}>{g.touch ? 'Tap' : 'Click'} to begin</button>
      <button type="button" className="m-intro__out" onPointerDown={(e) => e.stopPropagation()} onClick={onExit}>Back to the arcade</button>
      <TurnHint />
    </div>
  );
  return (
    <>
      <header className="m-top">
        <div className="m-brand"><h1 className="sr-only">MACHI</h1><span lang="ja" aria-hidden="true">街</span><b aria-hidden="true">MACHI</b></div>
        <div className="m-seg" role="group" aria-label="Mode">
          <button type="button" className={!walk ? 'on' : ''} aria-pressed={!walk} aria-label="Build" onClick={() => g.setMode('build')}><Icon n="build" s={18} /><span>Build</span></button>
          <button type="button" className={walk ? 'on' : ''} aria-pressed={walk} aria-label="Walk" onClick={() => g.setMode('walk')}><Icon n="walk" s={18} /><span>Walk</span></button>
        </div>
      </header>
      <nav className="m-actions" aria-label="Scene">
        <button type="button" className={`m-icon ${ui.panel === 'time' ? 'on' : ''}`} title="Time and weather" aria-label="Time and weather" onClick={() => g.set({ panel: ui.panel === 'time' ? null : 'time' })}><Icon n={ui.snow ? 'snow' : ui.rain ? 'rain' : 'moon'} /><span className="m-icon__txt">{fmtHour(ui.hour)}</span></button>
        <button type="button" className="m-icon" title="Take a postcard (O)" aria-label="Take a postcard" onClick={() => g.set({ photo: true, panel: null, fov: 45 })}><Icon n="photo" /></button>
        <button type="button" className={`m-icon ${ui.panel === 'menu' || ui.panel === 'help' || ui.panel === 'new' ? 'on' : ''}`} title="Menu (Esc)" aria-label="Menu" onClick={() => g.set({ panel: ui.panel ? null : 'menu' })}><Icon n="menu" /></button>
      </nav>
      <div className="m-pin" ref={(el) => { g.pinEl = el; }}><button type="button" aria-label="Someone wants to talk" onClick={() => g.requestAction('open')}>!</button></div>
      {!walk && <ToolRail g={g} ui={ui} />}
      {!walk && !asking(g, ui) && !ui.show && !(ui.tool === 'box' && g.request && ui.doing === g.request.id) && <ContextBar g={g} ui={ui} />}
      {(!walk || !g.touch) && !asking(g, ui) && !ui.show && (walk || (ui.tool !== 'stamp' && !(ui.tool === 'remove' && g.request && ui.doing === g.request.id))) && <Hotbar g={g} ui={ui} />}
      {!walk && ui.pad && !asking(g, ui) && <div className="m-cross" aria-hidden="true" />}
      {walk && <WalkHud g={g} ui={ui} />}
      {!ui.panel && <Favour g={g} ui={ui} />}
      {ui.toast && <div className={`m-toast ${ui.toast.action ? 'm-toast--act' : ''}`} role="status">{ui.toast.msg}{ui.toast.action && <button type="button" className="m-toast__btn" onClick={() => (ui.toast.action === 'undo' ? g.undo() : g.redo())}>{ui.toast.action === 'undo' ? 'Undo' : 'Redo'}</button>}</div>}
      {ui.panel === 'palette' && <Palette g={g} ui={ui} />}
      {ui.panel === 'help' && <Help g={g} />}
      {ui.panel === 'menu' && <Menu g={g} ui={ui} onExit={onExit} />}
      {ui.panel === 'new' && <NewBlock g={g} ui={ui} />}
      {ui.panel === 'time' && <TimePanel g={g} ui={ui} />}
    </>
  );
}

function Tool({ g, ui, t, onPick }) {
  return (
    <button type="button" className={`m-tool ${ui.tool === t ? 'on' : ''}`} aria-pressed={ui.tool === t} title={`${TOOL_META[t][0]} (${TOOL_META[t][1]})`} onClick={() => { g.setTool(t); if (onPick) onPick(); }}>
      <Icon n={t} s={24} /><span>{TOOL_META[t][0]}</span>
    </button>
  );
}
function ToolRail({ g, ui }) {
  const more = !!ui.more, extra = EXTRA_TOOLS.includes(ui.tool);
  const mirror = (k) => { const v = !ui[k]; g.editor[k] = v; g.set({ [k]: v }); };
  return (
    <aside className="m-tools" aria-label="Tools">
      <Tool g={g} ui={ui} t="place" /><Tool g={g} ui={ui} t="stamp" /><Tool g={g} ui={ui} t="remove" />
      <button type="button" className="m-tool" disabled={!ui.canUndo} title="Undo (Ctrl+Z)" onClick={() => g.undo()}><Icon n="undo" s={24} /><span>Undo</span></button>
      <button type="button" className={`m-tool ${extra ? 'on' : ''}`} aria-expanded={more} title="More tools" onClick={() => g.set({ more: !more })}><Icon n={extra ? ui.tool : 'more'} s={24} /><span>{extra ? TOOL_META[ui.tool][0] : 'More'}</span></button>
      {more && (
        <div className="m-more" role="group" aria-label="More tools">
          {EXTRA_TOOLS.map((t) => <Tool key={t} g={g} ui={ui} t={t} onPick={() => g.set({ more: false })} />)}
          <button type="button" className="m-tool" disabled={!ui.canRedo} title="Redo (Ctrl+Shift+Z)" onClick={() => g.redo()}><Icon n="redo" s={24} /><span>Redo</span></button>
          <button type="button" className={`m-tool ${ui.mirrorX ? 'on' : ''}`} aria-pressed={ui.mirrorX} title="Mirror left and right (Shift+X)" onClick={() => mirror('mirrorX')}><Icon n="mx" s={24} /><span>Mirror X</span></button>
          <button type="button" className={`m-tool ${ui.mirrorZ ? 'on' : ''}`} aria-pressed={ui.mirrorZ} title="Mirror front and back (Shift+Z)" onClick={() => mirror('mirrorZ')}><Icon n="mz" s={24} /><span>Mirror Z</span></button>
        </div>
      )}
    </aside>
  );
}

// twelve little lanterns, lit as the evening goes on
function Lanterns({ n, fresh }) { return <span className="m-lan" role="img" aria-label={`${n} of ${REQUESTS.length} favours done`}>{REQUESTS.map((r, i) => <i key={r.id} className={`${i < n ? 'on' : ''} ${fresh && i === n - 1 ? 'new' : ''}`} />)}</span>; }

// the favour is done: a word of thanks, then what it woke. A click moves it on
function ShowLine({ g, ui }) {
  const s = ui.show, R = RESIDENTS[s.who];
  return s.k ? (
    <button type="button" key="news" className="m-line m-line--news" aria-live="polite" onClick={() => g.nudge()}><p>{s.text}</p><Lanterns n={s.n} fresh /></button>
  ) : (
    <button type="button" key="thanks" className="m-line" aria-live="polite" onClick={() => g.nudge()}><img src={portrait(s.who)} alt="" /><p><b>{R.name}</b>{s.text}</p></button>
  );
}

function Favour({ g, ui }) {
  if (ui.show) return <ShowLine g={g} ui={ui} />;
  const done = ui.reqDone;
  if (done) {
    const R = RESIDENTS[done.who];
    return (
      <section className="m-say m-say--fin" aria-live="polite">
        <img className="m-say__face" src={portrait(done.who)} alt="" />
        <div className="m-say__body">
          <small><b>{R.name}</b><Lanterns n={done.n} /></small>
          <p>All twelve lanterns, and every window on the street. That was you.</p>
          <div className="m-say__btns">
              <button type="button" className="m-cta" onClick={() => { g.requestAction('next'); g.set({ photo: true, fov: 45 }); }}>Take a postcard</button>
              <button type="button" className="m-alt" onClick={() => { g.requestAction('next'); if (ui.mode === 'walk') g.setMode('build'); }}>Keep building</button>
          </div>
        </div>
      </section>
    );
  }
  const r = g.request; if (!r || !g.life.asker || ui.intro) return null;
  const R = RESIDENTS[r.who], n = Math.min(r.need, ui.reqProgress || 0);
  if (ui.doing === r.id) return (
    <section className="m-job" aria-label="Favour in hand">
      <img src={portrait(r.who)} alt="" />
      <div><b>{r.title}</b><span>{r.how[g.touch ? 1 : 0]}</span></div>
      {!r.photo && !r.walk && <i className="m-job__n" role="progressbar" aria-valuemin={0} aria-valuemax={r.need} aria-valuenow={n}><u style={{ width: `${n / r.need * 100}%` }} /><span>{n}/{r.need}</span></i>}
      {!r.walk && <button type="button" className="m-job__b" onClick={() => g.requestAction('do')} aria-label="Show me where">Show me</button>}
    </section>
  );
  if (!g.req.open) return <button type="button" className="m-chipreq" onClick={() => g.requestAction('open')}><img src={portrait(r.who)} alt="" /><span><b>{R.name}</b> has a favour to ask</span></button>;
  if (ui.mode === 'walk' && g.touch) return null;
  return (
    <section className="m-say" aria-label={`${R.name} asks`} aria-live="polite">
      <img className="m-say__face" src={portrait(r.who)} alt="" />
      <div className="m-say__body">
        <small><b>{R.name}</b><span>{R.job}</span><Lanterns n={g.req.done.length} /></small>
        <p>{r.text}</p>
        <div className="m-say__btns">
          <button type="button" className="m-cta" onClick={() => g.requestAction('do')}>{r.walk ? 'Walk with them' : r.photo ? 'Get the camera' : 'Happy to'}</button>
          <button type="button" className="m-alt" onClick={() => g.requestAction('later')}>Just build</button>
        </div>
      </div>
    </section>
  );
}

function ContextBar({ g, ui }) {
  const t = ui.tool;
  if (['box', 'line'].includes(t)) return (
    <div className="m-ctx" role="toolbar" aria-label={`${TOOL_META[t][0]} options`}>
      <div className="m-seg m-seg--sm">
        <button type="button" className={ui.boxMode === 'fill' ? 'on' : ''} onClick={() => g.set({ boxMode: 'fill' })}>Fill</button>
        <button type="button" className={ui.boxMode === 'clear' ? 'on' : ''} onClick={() => g.set({ boxMode: 'clear' })}>Clear</button>
      </div>
      <span className="m-ctx__lbl">Height</span>
      <button type="button" className="m-mini" aria-label="Lower" onClick={() => g.set({ boxH: Math.max(t === 'line' ? 0 : -30, ui.boxH - 1) })}>-</button>
      <b className="m-ctx__val">{ui.boxH >= 0 ? ui.boxH + 1 : ui.boxH}</b>
      <button type="button" className="m-mini" aria-label="Raise" onClick={() => g.set({ boxH: Math.min(40, ui.boxH + 1) })}>+</button>
      <span className="m-ctx__hint">{g.touch ? (g.pendingCorner ? 'Tap the second corner' : 'Tap two corners') : 'Drag on the ground'}</span>
    </div>
  );
  if (t === 'select') return (
    <div className="m-ctx" role="toolbar" aria-label="Selection">
      {ui.selection ? (<>
        <button type="button" className="m-btn m-btn--sm" onClick={() => g.copySelection()}>Copy</button>
        <button type="button" className="m-btn m-btn--sm" onClick={() => g.fillSelection()}>Fill</button>
        <button type="button" className="m-btn m-btn--sm" onClick={() => g.clearSelection()}>Clear</button>
        <button type="button" className="m-btn m-btn--sm m-btn--ghost" onClick={() => { g.set({ selection: null }); g.renderer.setGhost(null); }}>Cancel</button>
      </>) : <span className="m-ctx__hint">{g.touch ? 'Tap two corners to select' : 'Drag across the scene to select'}</span>}
    </div>
  );
  if (t === 'stamp' && g.request && ui.doing === g.request.id && !ui.tray && ui.stamp && ui.stamp.name === g.request.stamp) return (
    <div className="m-held" role="toolbar" aria-label="Piece in hand">
      <img src={stampThumb(ui.stamp)} alt="" draggable="false" /><b>{ui.stamp.name}</b>
      <button type="button" className="m-held__t" title="Turn the piece (R)" onClick={() => { g.audio.click(); g.set({ stampRot: (ui.stampRot + 1) % 4 }); }}><Icon n="turn" s={18} />Turn</button>
      <button type="button" onClick={() => { g.audio.click(); g.set({ tray: true }); }}>Other pieces</button>
    </div>
  );
  if (t === 'stamp') return <StampBar g={g} ui={ui} />;
  return null;
}

// the tray of ready-made pieces, with a picture of each
function StampBar({ g, ui }) {
  const groups = useMemo(() => [...new Set(g.stamps.map((s) => s.group))], [g]);
  const [tab, setTab] = useState(ui.stamp && ui.stamp.letter ? 'Signs' : (ui.stamp && ui.stamp.group) || 'Street');
  useEffect(() => { if (ui.stamp && ui.stamp.group) setTab(ui.stamp.group); }, [ui.stamp]);
  const [txt, setTxt] = useState('');
  const [neon, setNeon] = useState('neonpink');
  const pickLetter = (ch, col = neon) => { setTxt(ch); g.letter(ch, col); };
  return (
    <div className="m-tray" role="toolbar" aria-label="Pieces">
      <div className="m-tray__tabs">
        <div className="m-tray__names" role="tablist">{[...groups, 'Signs'].map((k) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={(e) => { setTab(k); const b = e.currentTarget, n = b.parentElement; n.scrollLeft = b.offsetLeft - n.offsetLeft - (n.clientWidth - b.offsetWidth) / 2; }}>{k}</button>)}</div>
        <button type="button" className="m-turn" title="Turn the piece (R)" onClick={() => { g.audio.click(); g.set({ stampRot: (ui.stampRot + 1) % 4 }); }}><Icon n="turn" s={18} />Turn</button>
      </div>
      {tab !== 'Signs' ? (
        <div className="m-tray__row">
          {g.stamps.filter((s) => s.group === tab).map((s) => <button key={s.name} type="button" className={`m-piece ${ui.stamp === s ? 'on' : ''}`} aria-pressed={ui.stamp === s} onClick={() => { g.audio.click(); g.setStamp(s); }}><img src={stampThumb(s)} alt="" draggable="false" /><span>{s.name}</span></button>)}
          {g.clipboard && <button type="button" className={`m-piece ${ui.stamp === g.clipboard ? 'on' : ''}`} onClick={() => g.setStamp(g.clipboard)}><img src={stampThumb(g.clipboard)} alt="" /><span>Your copy</span></button>}
        </div>
      ) : (
        <div className="m-letters">
          <input id="m-letter" className="m-input" value={txt} maxLength={2} placeholder="A to Z, 0 to 9" aria-label="Sign letter" onChange={(e) => { const ch = e.target.value.slice(-1).toUpperCase(); if (/[A-Z0-9!]/.test(ch)) pickLetter(ch); else setTxt(''); }} />
          <div className="m-neons" role="group" aria-label="Neon colour">{NEONS.map(([k, n]) => <button key={k} type="button" aria-label={n} title={n} className={neon === k ? 'on' : ''} style={{ '--c': BLOCKS.find((b) => b.key === k).color }} onClick={() => { setNeon(k); if (txt) g.letter(txt, k); }} />)}</div>
          <div className="m-kana" aria-label="Katakana">{KANA.map((k) => <button key={k} type="button" lang="ja" className={`m-kana__k ${txt === k ? 'on' : ''}`} onClick={() => pickLetter(k)}>{k}</button>)}</div>
        </div>
      )}
    </div>
  );
}

function Hotbar({ g, ui }) {
  return (
    <div className="m-hotbar" role="toolbar" aria-label="Hotbar">
      {ui.hotbar.map((id, i) => (
        <button key={i} type="button" className={`m-slot ${ui.slot === i ? 'on' : ''}`} aria-pressed={ui.slot === i} title={`${BLOCKS[id].name} (${i + 1})`} aria-label={`${BLOCKS[id].name}, slot ${i + 1}`}
          onClick={() => { g.audio.click(); g._ownColour = true; g.set({ slot: i, ...(['remove', 'pick', 'select', 'stamp'].includes(ui.tool) ? { tool: 'place' } : {}) }); }}>
          <img src={swatch(id)} alt="" draggable="false" /><i>{i + 1}</i>
        </button>
      ))}
      <button type="button" className="m-slot m-slot--all" title="All blocks (E)" aria-label="All blocks" onClick={() => g.set({ panel: 'palette' })}><Icon n="grid" s={22} /></button>
      <span className="m-hotbar__name">{BLOCKS[ui.hotbar[ui.slot]].name}</span>
    </div>
  );
}

function Palette({ g, ui }) {
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const out = new Map();
    for (const id of PALETTE_ORDER) { const b = BLOCKS[id]; if (q && !(`${b.name} ${b.group} ${b.key}`.toLowerCase().includes(q.toLowerCase()))) continue; if (!out.has(b.group)) out.set(b.group, []); out.get(b.group).push(b); }
    return [...out.entries()];
  }, [q]);
  const choose = (id) => { const hb = ui.hotbar.slice(); const ex = hb.indexOf(id); if (ex >= 0) g.set({ slot: ex }); else { hb[ui.slot] = id; try { localStorage.setItem('nc2:machi:hotbar', JSON.stringify(hb)); } catch { /* storage blocked */ } g.set({ hotbar: hb }); } if (g.touch) g.set({ panel: null }); };
  return (
    <section className="m-panel m-palette" aria-label="All blocks">
      <div className="m-panel__head">
        <input className="m-input m-search" autoFocus={!g.touch} placeholder="Search blocks" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search blocks"
          onKeyDown={(e) => { if (e.key === 'Escape' || ((e.key === 'e' || e.key === 'E') && !q)) { e.preventDefault(); e.stopPropagation(); g.closePanel(); } }} />
        <span className="m-panel__note">Picks go into slot {ui.slot + 1}</span>
        <button type="button" className="m-icon" aria-label="Close" onClick={() => g.closePanel()}><Icon n="close" /></button>
      </div>
      <div className="m-palette__body">
        {groups.map(([grp, bs]) => (
          <div key={grp} className="m-palette__grp"><h3>{grp}</h3>
            <div className="m-palette__grid">{bs.map((b) => <button key={b.id} type="button" className={`m-pal ${ui.hotbar[ui.slot] === b.id ? 'on' : ''}`} onClick={() => choose(b.id)} title={b.name}><img src={swatch(b.id)} alt="" /><span>{b.name}</span></button>)}</div>
          </div>
        ))}
        {!groups.length && <p className="m-panel__note">No block matches that.</p>}
      </div>
    </section>
  );
}

function TimePanel({ g, ui }) {
  return (
    <section className="m-panel m-pop" aria-label="Time and weather">
      <label className="m-row"><span>Time <b>{fmtHour(ui.hour)}</b></span>
        <input type="range" min="0" max="23.99" step="0.05" value={ui.hour} onChange={(e) => g.set({ hour: +e.target.value, drift: false, cycle: false })} aria-label="Time of day" /></label>
      <div className="m-row m-row--btns">
        {[['Dawn', 5.6], ['Noon', 12.5], ['Dusk', 18.4], ['Blue hour', 19.0], ['Night', 22]].map(([n, h]) => <button key={n} type="button" className="m-chip" onClick={() => g.set({ hour: h, drift: false, cycle: false })}>{n}</button>)}
      </div>
      <label className="m-check"><input type="checkbox" checked={ui.cycle} onChange={(e) => g.set({ cycle: e.target.checked, drift: false })} /> Day and night cycle</label>
      <div className="m-seg m-seg--sm m-seg--w" role="group" aria-label="Weather">
        {[['Clear', false, false], ['Rain', true, false], ['Snow', false, true]].map(([n, rain, snow]) => <button key={n} type="button" className={ui.rain === rain && ui.snow === snow ? 'on' : ''} aria-pressed={ui.rain === rain && ui.snow === snow} onClick={() => g.set({ rain, snow })}>{n}</button>)}
      </div>
      <label className="m-check"><input type="checkbox" checked={!!g.settings.music} disabled={!g.settings.sound} onChange={(e) => g.saveSettings({ music: e.target.checked })} /> Lo-fi music</label>
    </section>
  );
}

function Help({ g }) {
  const rows = g.ui.pad ? [
    ['Left stick', 'Slide the town, or walk'], ['Right stick', 'Turn the camera'], ['Triggers', 'Zoom. When walking: remove and place'], ['A', 'Use the tool on the dot, or press a button. Jump when walking'], ['X', 'Remove'], ['B', 'Undo, or go back'],
    ['Y', 'Blocks or pieces'], ['LB, RB', 'Next block or piece'], ['Up', 'Turn the piece'], ['Down', 'Show me the favour'], ['Back', 'Walk or build'], ['Press right stick', 'Postcard'], ['Start', 'Menu'],
  ] : g.touch ? [
    ['Tap a face', 'Use the tool (place by default)'], ['Long-press', 'Remove a block'], ['One-finger drag', 'Orbit'], ['Two fingers', 'Pan and pinch to zoom'],
    ['Fill box, Wall, Select', 'Tap two corners'], ['Walk', 'Left stick moves, drag right side to look'], ['Jump twice', 'Fly on or off'],
  ] : [
    ['Click', 'Use the tool (place by default)'], ['Right-click', 'Remove a block'], ['Middle-click', 'Pick the block under the cursor'], ['Left-drag', 'Orbit'], ['Right or Shift-drag', 'Pan'], ['Wheel', 'Zoom'],
    ['WASD / arrows', 'Move and turn the camera'], ['1 to 9, Alt+wheel', 'Choose a block'], ['E', 'All blocks'], ['P T X', 'Build, Pieces, Remove'], ['C B L I M', 'Paint, Fill box, Wall, Pick, Select'],
    ['Wheel while dragging', 'Box or wall height'], ['F', 'Box: fill or clear'], ['R', 'Rotate stamp'], ['Shift+X / Shift+Z', 'Mirror'], ['Ctrl+Z, Ctrl+Shift+Z', 'Undo, redo'], ['Ctrl+C, Ctrl+V, Delete', 'Copy, paste, clear a selection'],
    ['Tab', 'Walk or build'], ['Walk: WASD, Space, Shift', 'Move, jump, sprint. Jump twice to fly, C to go down'], ['Walk: left / right click', 'Place / remove at the crosshair'], ['O', 'Photo mode'], ['Esc', 'Menu'],
  ];
  return (
    <section className="m-panel m-help" role="dialog" aria-label="Controls">
      <div className="m-panel__head"><h2>Controls</h2><button type="button" className="m-icon" aria-label="Close" onClick={() => g.closePanel()}><Icon n="close" /></button></div>
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <p className="m-panel__note">Your town saves itself in this browser. Signs, shops and street names here are invented.</p>
    </section>
  );
}

function Menu({ g, ui, onExit }) {
  const [names, setNames] = useState({});
  const s = g.settings;
  const fileRef = useRef(null);
  const exportFile = () => { const blob = new Blob([g.exportJSON()], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'machi-town.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const importFile = (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; if (f.size > 4 * 1024 * 1024) { g.toast('File too large (4 MB max)'); return; } const r = new FileReader(); r.onload = () => { g.importJSON(String(r.result)); g.set({ panel: null }); }; r.readAsText(f); e.target.value = ''; };
  return (
    <section className="m-panel m-menu" role="dialog" aria-label="Menu">
      <div className="m-panel__head"><h2>Menu</h2><button type="button" className="m-icon" aria-label="Close" onClick={() => g.closePanel()}><Icon n="close" /></button></div>
      <div className="m-menu__body">
      <TurnHint />
      <div>
      <h3>Saves</h3>
      <ul className="m-slots">
        {g.slots().map((sl) => (
          <li key={sl.i}>
            <input className="m-input" aria-label={`Name for slot ${sl.i}`} placeholder={`Slot ${sl.i}`} value={names[sl.i] ?? (sl.empty ? '' : sl.name)} onChange={(e) => setNames({ ...names, [sl.i]: e.target.value })} />
            <button type="button" className="m-btn m-btn--sm" onClick={() => g.saveSlot(sl.i, names[sl.i] || (sl.empty ? `Slot ${sl.i}` : sl.name))}>Save</button>
            <button type="button" className="m-btn m-btn--sm" disabled={sl.empty} onClick={() => { g.loadSlot(sl.i); g.set({ panel: null }); }}>Load</button>
          </li>
        ))}
      </ul>
      <div className="m-row m-row--btns">
        <button type="button" className="m-btn m-btn--sm" onClick={exportFile}>Export file</button>
        <button type="button" className="m-btn m-btn--sm" onClick={() => fileRef.current && fileRef.current.click()}>Import file</button>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={importFile} />
      </div>
      <div className="m-row m-row--btns">
        <button type="button" className="m-btn m-btn--signal" onClick={() => g.set({ panel: 'new' })}>Start another block</button>
        <button type="button" className="m-btn" onClick={() => g.set({ panel: 'help' })}>Controls</button>
      </div>
      </div>
      <div>
      <h3>Settings</h3>
      <div className="m-row"><span>Quality</span>
        <div className="m-seg m-seg--sm">{['auto', 'low', 'balanced', 'high'].map((q) => <button key={q} type="button" className={s.quality === q ? 'on' : ''} onClick={() => g.saveSettings({ quality: q })}>{q === 'auto' ? `Auto (${ui.quality})` : q[0].toUpperCase() + q.slice(1)}</button>)}</div>
      </div>
      <label className="m-check"><input type="checkbox" checked={!g.req.off} onChange={(e) => g.requestAction(e.target.checked ? 'on' : 'off')} /> Favours for the neighbours ({g.req.done.length} of {REQUESTS.length} done)</label>
      <label className="m-check"><input type="checkbox" checked={!!s.music} disabled={!s.sound} onChange={(e) => g.saveSettings({ music: e.target.checked })} /> Lo-fi music</label>
      <label className="m-check"><input type="checkbox" checked={s.invertY} onChange={(e) => g.saveSettings({ invertY: e.target.checked })} /> Invert look</label>
      <label className="m-check"><input type="checkbox" checked={s.tilt} onChange={(e) => g.saveSettings({ tilt: e.target.checked })} /> Miniature focus in build view</label>
      <label className="m-row"><span>Look sensitivity</span><input type="range" min="0.3" max="2.5" step="0.05" value={s.sens} onChange={(e) => g.saveSettings({ sens: +e.target.value })} aria-label="Look sensitivity" /></label>
      </div>
      </div>
      <GameBar sound={!!s.sound} onSound={(on) => g.saveSettings({ sound: on })} onExit={onExit && (() => { g.autosave(); onExit(); })} />
    </section>
  );
}

// pick a block to start from, with a miniature of each
function NewBlock({ g, ui }) {
  const [thumbs, setThumbs] = useState({}), [sure, setSure] = useState(null);
  useEffect(() => {
    let live = true; const keys = Object.keys(TEMPLATES);
    const next = (i) => { if (!live || i >= keys.length) return; const k = keys[i]; let url = ''; try { url = worldThumb(k, TEMPLATES[k].make(7), { tokyo: '#e8935f', bloom: '#7a3f78', park: '#f2b8a0', district: '#a44a86', empty: '#8fb0cc' }[k]); } catch { /* skip the picture */ } setThumbs((t) => ({ ...t, [k]: url })); setTimeout(() => next(i + 1), 30); };
    const id = setTimeout(() => next(0), 60);
    return () => { live = false; clearTimeout(id); };
  }, []);
  return (
    <section className="m-panel m-new" role="dialog" aria-label="Start another block">
      <div className="m-panel__head"><h2>Start another block</h2><button type="button" className="m-icon" aria-label="Close" onClick={() => g.closePanel()}><Icon n="close" /></button></div>
      <p className="m-panel__note">This clears the town you have now. Save it to a slot in the menu if you want it back.</p>
      <div className="m-new__grid">
        {Object.entries(TEMPLATES).map(([k, t]) => (
          <button key={k} type="button" className={`m-new__c ${sure === k ? 'on' : ''}`} onClick={() => { if (sure === k) { g.set({ panel: null }); g.newWorld(k); } else setSure(k); }}>
            <span className="m-new__pic">{thumbs[k] ? <img src={thumbs[k]} alt="" /> : null}</span>
            <b>{t.name}</b><small>{sure === k ? 'Press again to start' : t.note}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

function WalkHud({ g, ui }) {
  const stickRef = useRef(null);
  const [knob, setKnob] = useState([0, 0]);
  const stickDown = (e) => {
    const el = stickRef.current; if (!el) return; el.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    const mv = (ev) => { let x = (ev.clientX - cx) / R, y = (ev.clientY - cy) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } g.stick = { x, y }; setKnob([x * R * 0.6, y * R * 0.6]); };
    const up = () => { g.stick = null; setKnob([0, 0]); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); mv(e);
  };
  const lookDown = (e) => { g.lookId = e.pointerId; g._touchDown(e, e.clientX, e.clientY); };
  const hb = ui.hotbar, id = hb[ui.slot];
  return (
    <>
      <div className="m-cross" aria-hidden="true" />
      {!g.touch && !ui.pad && !ui.locked && !ui.panel && <button type="button" className="m-lockhint" onClick={() => g.requestLock()}>Click to look around<small>WASD to move · Space to jump · Tab to build</small></button>}
      {g.touch && (<>
        <div className="m-look" onPointerDown={lookDown} />
        <div className="m-stick" ref={stickRef} onPointerDown={stickDown} aria-label="Move"><i style={{ transform: `translate(${knob[0]}px, ${knob[1]}px)` }} /></div>
        <div className="m-wbtns">
          <button type="button" className="m-wbtn" aria-label="Remove block" onPointerDown={(e) => { e.preventDefault(); g.applyTool('remove', g.pick()); }}><Icon n="remove" /></button>
          <button type="button" className="m-wbtn m-wbtn--place" aria-label="Place block" onPointerDown={(e) => { e.preventDefault(); g.applyTool('place', g.pick()); }}><Icon n="place" /></button>
          <button type="button" className="m-wbtn m-wbtn--jump" aria-label="Jump (twice to fly)" onPointerDown={(e) => { e.preventDefault(); g._jumpPressed = true; g.touchJump = true; }} onPointerUp={() => { g.touchJump = false; }} onPointerCancel={() => { g.touchJump = false; }}>Jump</button>
        </div>
        <button type="button" className="m-wblock" aria-label={`Block: ${BLOCKS[id].name}. Tap for next`} onClick={() => g.set({ slot: (ui.slot + 1) % hb.length })}><img src={swatch(id)} alt="" /><span>{BLOCKS[id].name}</span></button>
      </>)}
    </>
  );
}

// the camera: a clean frame, one big shutter, and a postcard to keep
function PhotoPanel({ g, ui }) {
  const [more, setMore] = useState(false), [card, setCard] = useState(null), [flash, setFlash] = useState(0);
  const [, tick] = useReducer((n) => n + 1, 0);
  const r = g.request, forTrain = r && r.photo && !ui.reqDone;
  useEffect(() => { if (!forTrain) return undefined; const id = setInterval(tick, 250); return () => clearInterval(id); }, [forTrain]);
  const wait = forTrain ? Math.ceil(g.trainIn()) : 0;
  useEffect(() => { if (matchMedia('(max-width: 760px) and (orientation: portrait)').matches && ui.fov === 45) g.set({ fov: 75 }); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- upright the frame is only a band across the screen: a wider lens fills it as well
  const shoot = () => {
    if (card) return;
    g.audio.click(); g.audio.click(); setFlash((n) => n + 1);
    const [w, h] = g.renderer.size, zoom = w < h ? h / (w / 1392 * 812) : 1; // upright: what stands in the frame, not a much wider picture
    const shot = g.renderer.print(1392, 812, { zoom, tilt: ui.tilt, focus: 0.55, bloom: 0.8, vignette: 0.4, fog: ui.mode === 'walk' ? 0.0042 : 0.0026 });
    const t = TEMPLATES[ui.template];
    const c = postcard(shot, { hour: fmtHour(ui.hour), place: ui.template === 'tokyo' ? 'The block' : t ? t.name : 'The block', n: g.req.done.length, weather: ui.snow ? 'snow' : ui.rain ? 'rain' : '' });
    setCard(c.toDataURL('image/jpeg', 0.92)); g.onPhoto();
  };
  const save = () => { const a = document.createElement('a'); a.href = card; a.download = `machi-postcard-${fmtHour(ui.hour).replace(':', '')}.jpg`; a.click(); };
  const leave = () => { setCard(null); g.set({ photo: false }); };
  useEffect(() => { const k = (e) => { if ((e.code === 'Space' || e.code === 'Enter') && !card && !(e.target && e.target.tagName === 'BUTTON')) { e.preventDefault(); shoot(); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });
  if (card) return (
    <section className="m-card" role="dialog" aria-label="Your postcard">
      <img src={card} alt="Your postcard of the block" />
      <div className="m-card__b">
        <button type="button" className="m-cta" onClick={save}>Save the postcard</button>
        <button type="button" className="m-alt" onClick={() => setCard(null)}>Take another</button>
        <button type="button" className="m-alt" onClick={leave}>Done</button>
      </div>
    </section>
  );
  return (
    <>
      <div className="m-frame" aria-hidden="true"><i /><i /><i /><i /></div>
      {flash > 0 && <div key={flash} className="m-flash" />}
      {forTrain && <div className={`m-wait ${wait ? '' : 'now'}`} role="status">{wait ? `Train in ${wait}` : 'Now!'}</div>}
      <section className="m-photo" aria-label="Camera">
        {more && (
          <div className="m-photo__s">
            <label className="m-row"><span>Time <b>{fmtHour(ui.hour)}</b></span><input type="range" min="0" max="23.99" step="0.05" value={ui.hour} onChange={(e) => g.set({ hour: +e.target.value, drift: false, cycle: false })} aria-label="Time of day" /></label>
            <label className="m-row"><span>Lens <b>{ui.fov}°</b></span><input type="range" min="20" max="100" step="1" value={ui.fov} onChange={(e) => g.set({ fov: +e.target.value })} aria-label="Field of view" /></label>
            <label className="m-row"><span>Miniature</span><input type="range" min="0" max="1" step="0.05" value={ui.tilt} onChange={(e) => g.set({ tilt: +e.target.value })} aria-label="Tilt-shift strength" /></label>
          </div>
        )}
        <div className="m-photo__b">
          <button type="button" className="m-pbtn" onClick={leave}><Icon n="back" />Back</button>
          <button type="button" className="m-shutter" aria-label="Take the picture" onClick={shoot}><i /></button>
          <button type="button" className="m-pbtn" aria-expanded={more} onClick={() => setMore(!more)}><Icon n="moon" />Look</button>
        </div>
      </section>
    </>
  );
}
