// KAZE (風): an ink-wash samurai journey. Host component: loop, menus, touch controls and the test hook.
import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { createSim, step, DT, blankInput, setDifficulty } from './sim.js';
import { botInput, makeBot } from './bot.js';
import { Renderer, JP } from './render.js';
import { Input, keyName, ACTIONS } from './input.js';
import { makeStore, DEFAULT_KEYS } from './save.js';
import { Audio } from './audio.js';
import { groundH } from './data.js';
import { makePace } from '../pace.js';
import { makeEdges } from '../edges.js';
import GameBar from '../../components/GameBar.jsx';
import TurnHint from '../../components/TurnHint.jsx';
import { useAwake } from '../../lib/awake.js';
import { on as isFull, subscribe as onFull } from '../../lib/fullscreen.js';
import { makeGovern } from '../govern.js';
import { CHAPTERS, HAIKU, DIFF, CHARMS, storyOf } from './data.js';

const ACTION_LABEL = { left: 'Move left', right: 'Move right', up: 'Jump', down: 'Crouch', run: 'Walk (hold)', dodge: 'Dodge roll', slash: 'Quick cut', heavy: 'Heavy cut', parry: 'Parry / guard', focus: 'Focus (standoff)', interact: 'Bow, sit, take', wind: 'Call the wind', heal: 'Heal (uses resolve)', swap: 'Change weapon' };

const SHARP = 2.75e6; // pixels: the drawings hold no more than this shows, and a big screen would only pay for them
class Engine {
  constructor(cv, onUi, onExit) {
    this.cv = cv; this.onUi = onUi; this.onExit = onExit;
    this.store = makeStore(); this.settings = this.store.settings(); this.progress = this.store.progress(); this.haiku = this.store.haiku();
    this.input = new Input(); if (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) this.input.mode = 'touch'; /* a phone, until a key or a pad says otherwise */ this.input.setMap(this.settings.keys);
    this.r = new Renderer(cv); this.audio = new Audio();
    this.screen = 'title'; this.manual = false; this.botOn = false; this.bot = makeBot({ secrets: true });
    this.I = blankInput(); this.acc = 0; this.last = 0; this.sig = '';
    this.mq = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    this.titleSim = createSim({ seed: 7, chapter: Math.min(this.progress.chapter || 0, 4) }); this.s = this.titleSim;
    this.input.onEsc = () => this.togglePause();
    this.input.live = () => (this.screen !== 'play' || this.s.phase === 'fin' ? 0 : this.s.phase === 'haiku' ? 1 : 2);
  }
  reduced() { return this.settings.reduced == null ? !!(this.mq && this.mq.matches) : !!this.settings.reduced; }
  newRun(o = {}) {
    const P = this.progress, diff = o.difficulty || this.settings.difficulty || 'blade';
    const ch = o.chapter ?? 0, cp = o.checkpoint ?? 0;
    this.s = createSim({ seed: (o.seed ?? (Date.now() & 0xffff)) | 0, difficulty: diff, chapter: ch, checkpoint: cp, resMax: o.fresh ? 3 : P.resMax, charms: o.fresh ? [] : P.charms, hidden: o.fresh ? [] : P.hidden, arms: o.fresh ? [] : P.arms, arm: o.fresh ? 'sword' : o.arm || P.arm, prologue: ch === 0 && cp === 0 && !o.noPrologue });
    this.acc = 0; this.r.reset(); this.input.settle(); this.screen = 'play'; this.lastSaved = ''; this.saveProgress();
    this.newDiff = null; this.finSaved = false; this.keep = false; this.cineI = null; this.holdT = 0; this.thaw = null; this.wetT = 0; this.gov && this.gov.pause(performance.now());
    this.audio.resume(); this.audio.start(); this.emit(true);
  }
  toTitle(ch) { this.r.reset(); this.input.settle(); this.screen = 'title'; this.titleSim = createSim({ seed: 7, chapter: ch }); this.audio.resume(); this.emit(true); }
  saveProgress() {
    const s = this.s; if (s === this.titleSim) return;
    const P = this.progress; const key = s.ch + ':' + s.cp + ':' + s.resMax + ':' + s.charms.join() + s.hidden.join() + s.arms.join() + s.p.arm + s.diff;
    if (key === this.lastSaved) return; this.lastSaved = key;
    Object.assign(P, { chapter: s.ch, checkpoint: s.cp, maxChapter: Math.max(P.maxChapter || 0, s.ch), resMax: s.resMax, charms: s.charms.slice(), hidden: s.hidden.slice(), arms: s.arms.slice(), arm: s.p.arm, difficulty: s.diff });
    this.store.saveProgress(P);
  }
  togglePause() {
    // a man facing another with his hand on the hilt has not let go because the phone rang: the hold waits for him
    if (this.screen === 'play') { const so = this.s.so; this.keep = !!(so && (so.st === 'hold' || so.st === 'strike') && this.s.prev.focus); this.screen = 'pause'; this.input.settle(); this.audio.suspend(); }
    else if (this.screen === 'pause') { this.screen = 'play'; this.input.settle(); this.audio.resume(); }
    else if (['settings', 'controls', 'scroll', 'chapters'].includes(this.screen) && this.prevScreen) this.screen = this.prevScreen;
    this.emit(true);
  }
  go(screen) { if (['settings', 'controls', 'scroll', 'chapters'].includes(screen)) this.prevScreen = this.screen; this.screen = screen; this.emit(true); }
  // the menus by pad: up and down (or the stick) choose, left and right move a slider, A presses, B goes back
  menuPad() {
    this.input.pollPad(); const T = this.input.tap, root = this.root; if (!root || !Object.keys(T).length) return;
    const haiku = this.screen === 'play' && this.s.phase === 'haiku', box = root.querySelector('.kz-veil, .kz-title, .kz-haiku'); if (!box) return; root.dataset.pad = '1';
    const L = [...box.querySelectorAll('button:not([disabled]), input')], a = document.activeElement, i = L.indexOf(a), go = (d) => { const n = L[i < 0 ? 0 : (i + d + L.length) % L.length]; if (n) n.focus({ focusVisible: true }); };
    if (T.up) go(-1); else if (T.down) go(1);
    else if (T.left || T.right) { const d = T.right ? 1 : -1; if (i >= 0 && a.type === 'range') { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(a, +a.value + d * 0.05); a.dispatchEvent(new Event('input', { bubbles: true })); } else go(d); }
    else if (T.ok) { if (i >= 0) a.click(); else go(0); } else if (T.back && !haiku) { if (this.input.capture) this.input.capture('Escape'); else if (this.screen !== 'title' && this.screen !== 'play') this.togglePause(); }
  }
  tick(now) {
    const dt = Math.min(0.1, this.last ? (now - this.last) / 1000 : 0.016); this.last = now;
    if (this.frozen) return;
    this.sharpen(now);
    if (!this.manual && (this.screen !== 'play' || this.s.phase === 'haiku' || this.s.phase === 'fin')) this.menuPad();
    const s = this.s;
    if (this.screen === 'title' || this.screen === 'chapters' || this.screen === 'scroll' || (this.screen === 'settings' && this.prevScreen === 'title') || (this.screen === 'controls' && this.prevScreen === 'title')) {
      this.acc += dt; while (this.acc >= DT) { step(this.titleSim, blankInput()); this.acc -= DT; } this.titleSim.cues.length = 0;
      this.s = this.titleSim; this.draw(dt, 'title'); return;
    }
    if (this.screen === 'play' && !this.manual && this.r.cine.active) { // the scene plays; the fight holds its breath
      const I = this.input.snapshot(this.I), pv = this.cineI || (this.cineI = Object.assign({}, I)); const C = this.r.cine, o = C.on, id = o.kind + o.boss, seen = this.cineSeen || (this.cineSeen = new Set());
      for (const k in I) if (I[k] && !pv[k] && k !== 'choose') { if (o.kind === 'open') { if (o.t > 0.6) C.skip(); } else if (o.kind === 'kill') { if (o.t > 0.6 && !/^(slash|heavy|parry|guard|focus)$/.test(k)) C.skip(); } /* he who walks on wants to walk on; he who only cuts again is still in the fight */ else if (seen.has(id) && o.kind === 'shift' ? o.t > 0.5 : k === 'confirm' && o.t > 1.2) C.skip(); else C.ask(); }
      if (this.holdT && now - this.holdT > 600 && o.t > 1.2 && o.kind !== 'kill') { this.holdT = 0; C.skip(); }
      if (o.t > 3) seen.add(id); Object.assign(pv, I); Object.assign(s.prev, I); this.acc = 0; // (a key still down when it ends is not a new press)
    } else if (this.screen === 'play' && !this.manual && this.r.waiting(s).length) { // his drawing has not come yet: nobody fights a man he cannot see
      this.wetT = (this.wetT || 0) + dt; this.acc = 0; this.input.pollPad(); this.input.latch = {};
    } else if (this.screen === 'play' && !this.manual) {
      this.cineI = null; this.wetT = 0;
      if (this.r.hitstop > 0) { if (!this.thaw || this.thaw.t > 0) this.thaw = { t: 0, big: 0 }; if (!this.botOn) this.input.hold(this.s.prev); } else this.acc += this.pace(dt); let n = 0; // a blow that lands stops time for both men, just where they are; what is pressed meanwhile is kept
      while (this.acc >= DT && n < 6) { this.stepOnce(); this.acc -= DT; n++; }
      if (n === 6) this.acc = 0;
    }
    this.draw(dt, 'play');
  }
  // how much of this picture's time goes by. After a blow has stopped it, time does not jump on, it gets going again: in a twentieth of a second,
  // and a little slower after a parry or the last man (told in seconds, so it is the same on every screen)
  pace(dt) {
    const Z = this.thaw; if (!Z) return dt; const T = Z.big ? 0.1 : 0.05, k0 = Z.big ? 0.2 : 0.4, a = Math.min(Z.t, T), b = Math.min(Z.t + dt, T); Z.t += dt; if (Z.t >= T) this.thaw = null;
    if (this.reduced()) return dt; return dt - (1 - k0) * ((b - a) - (b * b - a * a) / (2 * T));
  }
  // fewer points when the machine cannot keep up, and all of them again when it can (govern.js). The size changes only when nothing is going on
  sharpen(now) {
    const G = this.gov; if (!G || this.manual) return; const s = this.s, r = this.r, play = this.screen === 'play', still = !play || (!r.cine.on && r.hitstop <= 0 && (s.phase === 'play' || s.phase === 'haiku')), calm = still && (!play || (!s.arena && Math.abs(r.cam.vx) < 60));
    if (G.frame(now, { down: still && !s.foes.some((f) => f.st === 'wind' || f.st === 'act'), up: calm }) && this.fit) this.fit();
  }
  foot(x) { if (Math.abs(x - this.footX) < 40) return; this.footX = x; const s = this.s; if (this.screen === 'play') this.audio.cue({ k: 'step', x, run: Math.abs(s.p.vx) > 200 }, s); }
  stepOnce() {
    const s = this.s; const I = this.botOn ? botInput(s, this.bot) : this.input.snapshot(this.I);
    if (!this.botOn && this.input.mode === 'touch' && this.touchCtx) this.applyTouchContext(I);
    if (this.keep) { const so = s.so; if (I.focus || !so || (so.st !== 'hold' && so.st !== 'strike')) this.keep = false; else I.focus = true; }
    // any fresh press may dismiss a story plate once it has been readable
    if (!this.botOn) { const pv = s.prev; for (const k in I) if (I[k] && !pv[k] && k !== 'choose') { this.r.plateInput = true; break; } }
    step(s, I);
    this.handleCues(s);
  }
  applyTouchContext(I) {
    const s = this.s; if (!this.input.touch.ctx) return;
    if (s.phase === 'standoff') I.focus = true; else if (s.near) I.interact = true; else I.wind = true;
  }
  handleCues(s) {
    for (const c of s.cues) {
      if (c.heard) continue; c.heard = true; // (the list is emptied when a frame is drawn: on a slow machine several steps share one frame, and each sound was made for each of them)
      if (c.k !== 'step') this.audio.cue(c, s); else if (s.p.st === 'move' && !(Math.abs(c.x - this.footX) < 135)) this.foot(c.x); // (his steps are heard when a drawn foot comes down; this one only when no drawing told of it)
      if (c.k === 'parry' || c.k === 'reflect' || (c.k === 'kill' && !s.foes.some((f) => f.st !== 'dead'))) this.thaw = { t: 0, big: 1 };
      if (c.k === 'haiku') { this.haiku.push({ ch: c.ch, jp: HAIKU[c.ch].jp, lines: c.lines, when: Date.now() }); this.store.saveHaiku(this.haiku); }
      if (this.newDiff && (c.k === 'checkpoint' || c.k === 'chapter' || c.k === 'respawn')) { setDifficulty(s, this.newDiff, c.k !== 'checkpoint'); this.newDiff = null; }
      if (c.k === 'checkpoint' || c.k === 'chapter' || c.k === 'secret' || c.k === 'charm' || c.k === 'gift' || c.k === 'swap') this.saveProgress();
    }
    if (s.phase === 'fin' && !this.finSaved) { this.finSaved = true; Object.assign(this.progress, { finished: true, lethal: true, chapter: 0, checkpoint: 0 }); this.store.saveProgress(this.progress); }
  }
  draw(dt, mode) {
    const s = this.s; this.audio.extGust = this.r.gustLevel || 0; this.audio.scene = this.r.cine.on ? this.r.cine.on.kind : ''; this.audio.update(s, dt, this.screen);
    this.r.frame(s, this.manual ? 1 : Math.min(1, this.acc / DT), dt, { mode, reduced: this.reduced(), labels: this.input.labels(), touch: this.input.mode === 'touch', skip: this.input.mode === 'touch' ? 'Hold to go on' : this.input.mode === 'pad' ? 'A to go on' : 'Enter to go on', manual: this.manual, wet: this.wetT || 0, lite: !!this.gov && this.gov.level > 0, fresh: !(this.progress.chapter > 0 || this.progress.checkpoint > 0), paused: mode === 'play' && this.screen !== 'play' });
    this.emit();
  }
  emit(force) {
    const s = this.s, hk = s.hk;
    const sig = [this.screen, s.phase, hk ? hk.step + ':' + hk.done : '', s.near ? s.near.kind : '', s.so ? s.so.st : '', this.input.mode, this.r.cine.active, s.ch, s.p.res, s.p.hp < s.p.hpMax, (s.phase === 'standoff' || (s.arena && s.arena.boss)) ? 'lb' : ''].join('|'); // [inkfx] duel letterbox flag for the touch layout
    if (sig !== this.sig || force) { this.sig = sig; this.onUi({ screen: this.screen, lb: s.phase === 'standoff' || !!(s.arena && s.arena.boss), phase: s.phase, hk: hk ? { step: hk.step, done: hk.done, picks: hk.picks.slice(), ch: hk.ch } : null, near: s.near ? s.near.kind : null, so: s.so ? s.so.st : null, mode: this.input.mode, cine: this.r.cine.active, ch: s.ch, res: s.p.res, canHeal: s.p.res > 0 && s.p.hp < s.p.hpMax, t: Date.now() }); }
  }
  setSettings(patch) { if (patch.difficulty) this.newDiff = patch.difficulty; Object.assign(this.settings, patch); this.store.saveSettings(this.settings); this.input.setMap(this.settings.keys); this.audio.setVolume(this.settings); this.emit(true); }
}

export default function Game({ onExit }) {
  const stage = useRef(null), cvRef = useRef(null), eng = useRef(null);
  const [ui, setUi] = useState({ screen: 'title', phase: 'play' });
  const [, force] = useState(0);
  useEffect(() => {
    const cv = cvRef.current, el = stage.current;
    const E = new Engine(cv, setUi, onExit); eng.current = E; E.root = el;
    E.input.attach(window);
    E.gov = makeGovern();
    const edges = makeEdges(el);
    const fit = () => { const r = el.getBoundingClientRect(), top = Math.min(2, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(SHARP / Math.max(1, r.width * r.height)))); E.r.edge = edges.read(); E.r.resize(r.width, r.height, E.gov.levels([top, 1.5, 1])); }; E.fit = fit;
    fit(); const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null; ro && (ro.observe(el), ro.observe(edges.el, { box: 'border-box' })); window.addEventListener('resize', fit);
    let raf = 0; const pace = makePace(), loop = (t) => { raf = requestAnimationFrame(loop); if (!pace(t)) return; try { E.tick(t); } catch (err) { if (!E.err) { E.err = err; console.warn('kaze frame error', err); } } };
    if (!(typeof location !== 'undefined' && /noloop/.test(location.search))) raf = requestAnimationFrame(loop);
    const vis = () => { if (!document.hidden) { if (E.hushed) { E.hushed = false; E.audio.resume(); } } else if (E.screen === 'play') E.togglePause(); else if (!E.audio.paused) { E.hushed = true; E.audio.suspend(); } }; // hidden, the title's wind stops too
    document.addEventListener('visibilitychange', vis);
    const offFull = onFull(() => { if (!isFull() && E.screen === 'play') E.togglePause(); }); // out of full screen is out of the fight for a moment
    const onTouch = (e) => { E.input.mode = 'touch'; E.emit(true); E.holdT = e.target && e.target.closest && e.target.closest('button') ? 0 : performance.now(); if (E.holdT && E.r.cine.on) E.r.cine.ask(); }, offTouch = () => { E.holdT = 0; };
    window.addEventListener('touchstart', onTouch, { passive: true }); window.addEventListener('touchend', offTouch); window.addEventListener('touchcancel', offTouch);
    // fonts used on the canvas (title cards, boss names, seal)
    try { document.fonts && document.fonts.load('700 40px "Noto Sans JP"', '竹の朝黄金棚田千鳥居雪峠暁城風割権六案山子大野門番静灯籠兵衛早瀬宗鉄'); } catch (e) { /* ignore */ }
    E.r.onFoot = (x) => E.foot(x);
    E.r.swapLabel = () => E.input.labels().swap;
    E.r.cine.beat = (b) => E.audio.cue({ k: 'cine', b, arm: E.s.p.arm }, E.s);
    window.__game = {
      id: 'kaze', state: () => E.s, input: E.input.script, engine: E,
      advance: (sec, o = {}) => { E.manual = true; const n = Math.round(sec / DT); for (let i = 0; i < n; i++) { E.stepOnce(); if (o.render) E.draw(DT, 'play'); } if (!o.render) E.draw(DT, E.screen === 'play' ? 'play' : 'title'); return E.s.phase; },
      cine: (kind, boss, t, o) => { const C = E.r.cine; E.manual = true; if (kind === 'kill') { const v = E.r.v; C.finish(Object.assign({ foe: boss, fall: 'die2', arm: 'sword', sure: 1, V: C.view(v.W, v.H) }, o)); } else { if (kind !== 'gift') C.warm(boss); C.start(kind, boss); } if (C.on) { C.on.t = t || 0; E.draw(0, 'play'); } },
      freeze: (on) => { E.frozen = !!on; },
      reset: () => { E.manual = false; E.newRun({ chapter: 0, checkpoint: 0, fresh: true }); },
      goto: (chapter, checkpoint = 0, o = {}) => { E.newRun(Object.assign({ chapter, checkpoint, noPrologue: true, seed: 1 }, o)); return E.s.phase; },
      bot: (on) => { E.botOn = !!on; E.bot = makeBot({ secrets: true }); },
      start: (o) => E.newRun(o || {}), pause: () => { if (E.screen === 'play') E.togglePause(); }, resume: () => { E.manual = false; if (E.screen === 'pause') E.togglePause(); },
      screen: () => E.screen, go: (sc) => E.go(sc), render: () => E.draw(0.016, E.screen === 'play' ? 'play' : 'title'),
    };
    return () => { cancelAnimationFrame(raf); ro && ro.disconnect(); window.removeEventListener('resize', fit); document.removeEventListener('visibilitychange', vis); offFull(); edges.remove(); window.removeEventListener('touchstart', onTouch); window.removeEventListener('touchend', offTouch); window.removeEventListener('touchcancel', offTouch); E.input.detach(); E.audio.dispose(); E.r.dispose(); if (window.__game && window.__game.engine === E) delete window.__game; };
  }, []);
  const E = eng.current;
  const act = useCallback((fn) => (e) => { e && e.preventDefault && e.preventDefault(); if (eng.current) { eng.current.audio.start(); fn(eng.current); force((x) => x + 1); } }, []);
  const S = ui.screen; useAwake(S === 'play');
  return (<Finger.Provider value={!!E && E.input.mode === 'touch'}>
    <div className={`kz kz--${S}`} ref={stage}>
      <canvas className="kz__cv" ref={cvRef} aria-label="KAZE, an ink-wash samurai journey" />
      {E && S === 'title' && <Title E={E} act={act} onExit={onExit} />}
      {E && S === 'chapters' && <Chapters E={E} act={act} />}
      {E && S === 'scroll' && <ScrollView E={E} act={act} />}
      {E && S === 'pause' && <Pause E={E} act={act} onExit={onExit} />}
      {E && S === 'settings' && <Settings E={E} act={act} />}
      {E && S === 'controls' && <Controls E={E} act={act} />}
      {E && S === 'play' && <PlayLayer E={E} ui={ui} act={act} onExit={onExit} />}
    </div></Finger.Provider>
  );
}

// a finger needs no focus: it would only scroll the panel and mark a word nobody chose. Keys and pads start on the first one
const Finger = createContext(false);
function Btn({ children, onClick, primary, autoFocus, ...rest }) { const finger = useContext(Finger); return <button type="button" className={`kz-btn${primary ? ' kz-btn--p' : ''}`} onClick={onClick} autoFocus={autoFocus && !finger} {...rest}>{children}</button>; }
function Panel({ children, foot, wide, title, jp }) { return <div className={`kz-panel${wide ? ' kz-panel--wide' : ''}`} role="dialog" aria-label={title}>{(title || jp) && <h2 className="kz-h"><span lang="ja">{jp}</span>{title}</h2>}{children && <div className="kz-body">{children}</div>}{foot}</div>; } // the title and the foot stay, what is between them scrolls

// A menu is a column of italic words; one short ink dash slides to the word under the pointer or the focus.
const Way = ({ E, onExit }) => <GameBar sound={!E.settings.muted} onSound={(on) => { E.audio.start(); E.setSettings({ muted: !on }); }} onExit={onExit} />;
function Menu({ children, label, className = '' }) {
  const ref = useRef(null), dash = useRef(null);
  const place = (el) => { const r = ref.current, d = dash.current; if (!r || !d || !el || !el.closest) return; const b = el.closest('button'); if (!b || b.disabled || !r.contains(b)) return; if (b.closest('.gamebar')) { d.style.opacity = '0'; return; } d.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop + b.offsetHeight / 2}px)`; d.style.opacity = '0.88'; };
  useEffect(() => { const r = ref.current; if (!r) return; const a = document.activeElement; place(a && r.contains(a) ? a : r.querySelector('button:not([disabled])')); });
  const key = (e) => { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; const bs = [...ref.current.querySelectorAll('button:not([disabled])')]; if (!bs.length) return; const i = bs.indexOf(document.activeElement); const n = bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1) + (i < 0 ? 1 : 0)) % bs.length]; e.preventDefault(); n.focus(); };
  const back = () => { const r = ref.current, a = document.activeElement; if (r && a && r.contains(a)) place(a); };
  return <nav ref={ref} className={`kz-menu ${className}`} aria-label={label} onFocus={(e) => place(e.target)} onPointerOver={(e) => { if (e.pointerType === 'mouse') place(e.target); }} onMouseLeave={back} onKeyDown={key}><span className="kz-dash" ref={dash} aria-hidden="true" />{children}</nav>;
}
// ink rings drawn around the ronin's feet on the title, placed from the renderer's camera
function Rings({ E }) {
  const ref = useRef(null);
  useEffect(() => { let raf = 0; const tick = () => { raf = requestAnimationFrame(tick); const el = ref.current, r = E.r, s = E.titleSim; if (!el || !r || !r.v || !s) return; const d = r.dpr || 1, x = r.worldToScreenX(s.p.x) / d, y = r.worldToScreenY(-groundH(s.ch, s.p.x)) / d, k = (r.v.k || 1) * (r.v.zoom || 1) / d;
    el.style.left = `${x - 90 * k}px`; el.style.top = `${y - 18 * k}px`; el.style.width = `${180 * k}px`; el.style.height = `${36 * k}px`; }; tick(); return () => cancelAnimationFrame(raf); }, [E]);
  return <svg className="kz-rings" ref={ref} viewBox="0 0 180 36" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="90" cy="18" rx="42" ry="7" strokeWidth="2" opacity="0.62" strokeDasharray="70 9 30 6 120 14" /><ellipse cx="90" cy="18" rx="64" ry="11" strokeWidth="1.4" opacity="0.42" strokeDasharray="110 16 60 10 140 20" /><ellipse cx="90" cy="18" rx="86" ry="16" strokeWidth="1" opacity="0.26" strokeDasharray="90 30 150 24 80 40" /></svg>;
}
function Title({ E, act, onExit }) {
  const P = E.progress, cont = P.chapter > 0 || P.checkpoint > 0;
  return (<>
    <Rings E={E} />
    <div className="kz-title">
      <div className="kz-title__brand"><h1 className="kz-title__name" aria-label="Kaze">KAZE<span className="kz-seal" lang="ja" aria-hidden="true">風</span></h1><p className="kz-title__tag">A ronin, the wind, and five duels on the road north.</p></div>
      <Menu label="KAZE menu">
        {cont ? <Btn primary autoFocus onClick={act((e) => e.newRun({ chapter: P.chapter, checkpoint: P.checkpoint }))} aria-label={`Continue: ${CHAPTERS[P.chapter].en}`}>Continue<small>{CHAPTERS[P.chapter].en}</small></Btn> : null}
        <Btn primary={!cont} autoFocus={!cont} onClick={act((e) => e.newRun({ chapter: 0, checkpoint: 0, fresh: !P.finished && !cont ? true : false }))}>{cont ? 'Begin again' : 'Begin'}</Btn>
        {(P.maxChapter > 0 || P.finished) && <Btn onClick={act((e) => e.go('chapters'))}>Chapters</Btn>}
        <Btn onClick={act((e) => e.go('scroll'))} aria-label={`Scroll of haiku${E.haiku.length ? `, ${E.haiku.length} kept` : ''}`}>Haiku{E.haiku.length ? <small>{E.haiku.length}</small> : null}</Btn>
        <Btn onClick={act((e) => e.go('settings'))} aria-label={`Settings, difficulty ${DIFF[E.settings.difficulty].name}`}>Settings</Btn>
        <Btn onClick={act((e) => e.go('controls'))}>Controls</Btn>
        <Way E={E} onExit={onExit} />
      </Menu>
      <TurnHint />
    </div>
  </>);
}
function Chapters({ E, act }) {
  const max = E.progress.finished ? 4 : E.progress.maxChapter;
  return (<div className="kz-veil"><Panel title="Chapters" jp="章" foot={<Menu label="Chapters" className="kz-menu--long">{CHAPTERS.map((c, i) => <Btn key={c.key} autoFocus={i === 0} disabled={i > max} onClick={act((e) => e.newRun({ chapter: i, checkpoint: 0, noPrologue: i > 0 }))}><span className="kz-chj" lang="ja">{c.jp}</span>{c.en}</Btn>)}<Btn onClick={act((e) => e.go('title'))}>Back</Btn></Menu>} /></div>);
}
function ScrollView({ E, act }) {
  const list = E.haiku.slice().reverse();
  return (<div className="kz-veil"><Panel wide title="Scroll of haiku" jp="句" foot={<Menu label="Scroll"><Btn autoFocus onClick={act((e) => e.go('title'))}>Back</Btn></Menu>}>
    {list.length ? <div className="kz-scroll">{list.map((h, i) => <figure key={i} className="kz-poem"><figcaption lang="ja">{h.jp}</figcaption>{h.lines.map((l, j) => <p key={j}>{l}</p>)}<small>{CHAPTERS[h.ch].en}</small></figure>)}</div> : <p className="kz-muted">Empty for now. There is one place to sit in every chapter; the wind knows where.</p>}
    {E.progress.charms.length > 0 && <p className="kz-muted">Charms: {E.progress.charms.map((c) => CHARMS[c].name).join(', ')}.</p>}</Panel></div>);
}
function Pause({ E, act, onExit }) {
  return (<div className="kz-veil"><Panel title="Paused" jp="休" foot={<Menu label="Paused" className="kz-menu--long"><Btn primary autoFocus onClick={act((e) => e.togglePause())}>Resume</Btn>
      <Btn onClick={act((e) => e.go('controls'))}>Controls</Btn><Btn onClick={act((e) => e.go('settings'))}>Settings</Btn>
      <Btn onClick={act((e) => { const s = e.s; e.newRun({ chapter: s.ch, checkpoint: s.cp, noPrologue: true, difficulty: e.newDiff || s.diff }); })}>Return to the last shrine</Btn>
      <Btn onClick={act((e) => e.toTitle(e.s.ch))}>Title screen</Btn>
      <Way E={E} onExit={onExit} /></Menu>} /></div>);
}
function Settings({ E, act }) {
  const st = E.settings, P = E.progress; const diffs = ['story', 'blade'].concat(P.lethal ? ['lethal'] : []);
  const slider = (k, label) => <label className="kz-row"><span>{label}</span><input type="range" min="0" max="1" step="0.05" value={st[k]} onChange={(e) => { E.setSettings({ [k]: +e.target.value }); }} /></label>;
  return (<div className="kz-veil"><Panel title="Settings" jp="設定" foot={<Menu label="Settings"><Btn autoFocus onClick={act((e) => e.go(e.prevScreen || 'title'))}>Back</Btn></Menu>}>
    <div className="kz-row kz-row--all"><span>Difficulty</span><div className="kz-seg">{diffs.map((d) => <button type="button" key={d} className={st.difficulty === d ? 'is-on' : ''} aria-pressed={st.difficulty === d} onClick={act((e) => e.setSettings({ difficulty: d }))}>{DIFF[d].name}</button>)}</div></div>
    <p className="kz-muted">{E.screen === 'settings' && E.prevScreen === 'pause' ? 'A new difficulty applies from the next chapter or shrine.' : 'Story widens every window. Lethal unlocks after the ending.'}</p>
    {slider('volume', 'Volume')}{slider('music', 'Music')}{slider('sfx', 'Effects')}
    <label className="kz-row"><span>Sound</span><input type="checkbox" checked={!st.muted} onChange={(e) => E.setSettings({ muted: !e.target.checked })} /></label>
    <label className="kz-row"><span>Reduced effects</span><input type="checkbox" checked={E.reduced()} onChange={(e) => E.setSettings({ reduced: e.target.checked })} /></label></Panel></div>);
}
// the same page for a thumb: what is on the glass and what it does
const HANDS = [
  ['Stick', 'Left and right to walk, up to jump.'], ['Cut', 'A quick cut. Tap again to go on.'], ['Heavy', 'Slow, and it breaks a guard.'], ['Parry', 'Tap on the white glint. Hold to guard.'],
  ['Dodge', 'A roll, for the dark glint.'], ['The red circle', 'Calls the wind. It turns into Bow, Sit, Take and Focus.'], ['Focus', 'Hold it, and let go when he draws.'], ['Heal', 'It appears when you are hurt.'],
];
function Controls({ E, act }) {
  const [wait, setWait] = useState(null), finger = useContext(Finger);
  const map = E.input.map;
  useEffect(() => () => { E.input.capture = null; }, []);
  const remap = (a) => { setWait(a); E.input.capture = (code) => { E.input.capture = null; setWait(null); if (code !== 'Escape') { const keys = Object.assign({}, E.settings.keys || {}, { [a]: [code, ...(DEFAULT_KEYS[a].slice(1))] }); E.setSettings({ keys }); } }; };
  const rows = ACTIONS.filter((a) => a !== 'down');
  const back = <Btn autoFocus onClick={act((e) => e.go(e.prevScreen || 'title'))}>Back</Btn>;
  if (finger) return (<div className="kz-veil"><Panel wide title="Controls" jp="操作" foot={<Menu label="Controls">{back}</Menu>}><dl className="kz-hands">{HANDS.map(([n, t]) => <div key={n}><dt>{n}</dt><dd>{t}</dd></div>)}</dl></Panel></div>);
  return (<div className="kz-veil"><Panel wide title="Controls" jp="操作" foot={<Menu label="Controls" className="kz-menu--row">{back}<Btn onClick={act((e) => e.setSettings({ keys: null }))}>Reset keys</Btn></Menu>}>
    <div className="kz-ctl">{rows.map((a) => <div className="kz-ctl__r" key={a}><span>{ACTION_LABEL[a]}</span><button type="button" className={`kz-key${wait === a ? ' is-wait' : ''}`} onClick={() => remap(a)} aria-label={`Change key for ${ACTION_LABEL[a]}`}>{wait === a ? 'Press a key' : keyName(map[a][0])}</button></div>)}</div>
    <p className="kz-muted">With a mouse: left button cuts, right button parries. Heavy while guarding spends one resolve for a counter that cannot fail. Pad: X cut, Y heavy, RB parry, B dodge, A jump and interact, LT focus, LB wind, Down heal, right stick press changes weapon.</p></Panel></div>);
}

function PlayLayer({ E, ui, act, onExit }) {
  const s = E.s;
  return (<>
    {ui.phase !== 'fin' && <button type="button" className={`kz-pausebtn${ui.cine || ui.phase === 'narr' || ui.phase === 'ending' || (ui.lb && ui.mode !== 'touch') ? ' kz-pausebtn--bar' : ''}`} onClick={act((e) => e.togglePause())} aria-label="Pause">II</button>}
    {ui.phase === 'haiku' && ui.hk && <HaikuPanel E={E} hk={ui.hk} act={act} />}
    {(ui.phase === 'narr' || ui.phase === 'ending') && <Story E={E} s={s} key={ui.phase + s.ch + (s.prologue ? 'p' : '')} />}
    {ui.phase === 'credits' && <Credits E={E} />}
    {ui.phase === 'fin' && <Fin E={E} act={act} onExit={onExit} />}
    {ui.mode === 'touch' && !ui.cine && (ui.phase === 'play' || ui.phase === 'standoff') && <Touch E={E} ui={ui} />}
  </>);
}
// the words under a painting: each line comes and goes by the sim's own clock, so a pause or a slow machine never splits them
function Story({ E, s }) {
  const [, tick] = useState(0); useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 120); return () => clearInterval(id); }, []);
  // nothing you are already pressing can skip the picture: Enter does, or a finger held on it, and it only says so once asked
  const [ask, setAsk] = useState(-9), hold = useRef(0), touch = E.input.mode === 'touch';
  useEffect(() => { const k = () => setAsk(performance.now()); window.addEventListener('keydown', k); return () => { window.removeEventListener('keydown', k); clearTimeout(hold.current); }; }, []);
  const S = storyOf(s), t = s.pt, on = t >= S.from, go = () => { E.input.script.confirm = true; setTimeout(() => { E.input.script.confirm = false; }, 120); };
  const down = (e) => { setAsk(performance.now()); clearTimeout(hold.current); if (e.pointerType === 'mouse') { if (s.pt > S.from + 1.2) go(); } else hold.current = setTimeout(go, 600); }, up = () => clearTimeout(hold.current);
  return (<div aria-live="polite" className={'kz-story' + (on ? ' is-on' : '')} onPointerDown={on ? down : undefined} onPointerUp={up} onPointerCancel={up}>
    {S.lines.map((l, i) => <p key={i} className={t >= l[1] && t < l[2] ? 'is-on' : ''} aria-hidden={!(t >= l[1] && t < l[2])}>{l[0]}</p>)}
    <small className={performance.now() - ask < 2200 ? 'is-on' : ''}>{touch ? 'Hold to go on' : E.input.mode === 'pad' ? 'A to go on' : 'Enter to go on'}</small>
  </div>);
}
function HaikuPanel({ E, hk, act }) {
  const finger = useContext(Finger);
  const H = HAIKU[hk.ch];
  const choose = (i) => act((e) => { e.input.script.choose = i + 1; setTimeout(() => { e.input.script.choose = 0; }, 120); });
  return (<div className="kz-haiku" role="dialog" aria-label="Compose a haiku">
    <h2 className="kz-h"><span lang="ja">{H.jp}</span>{H.en}</h2>
    <div className="kz-haiku__poem">{hk.picks.map((k, i) => <p key={i}>{H.lines[i][k]}</p>)}{!hk.done && <p className="kz-haiku__blank">…</p>}</div>
    {!hk.done ? <div className="kz-haiku__opts">{H.lines[hk.step].map((l, i) => <button type="button" key={i} className="kz-opt" onClick={choose(i)} autoFocus={i === 0 && !finger}><b>{i + 1}</b>{l}</button>)}</div>
      : <div className="kz-stack"><p className="kz-muted">Kept in your scroll.</p><Menu label="Rise"><Btn primary autoFocus onClick={act((e) => { e.input.script.confirm = true; setTimeout(() => { e.input.script.confirm = false; }, 120); })}>Rise</Btn></Menu></div>}
    {!hk.done && (E.input.mode === 'touch' ? <button type="button" className="kz-up" onClick={act((e) => { e.input.script.dodge = true; setTimeout(() => { e.input.script.dodge = false; }, 120); })}>Stand up</button> : <p className="kz-muted">Choose with 1, 2, 3. Dodge to stand up.</p>)}
  </div>);
}
function Credits({ E }) {
  const mine = E.haiku.slice(-5);
  return (<div className="kz-credits"><div className="kz-credits__roll">
    <h2><span lang="ja">風</span> KAZE</h2><p>A journey in ink, for the arcade of the city you just left.</p>
    <p>Every drawing, every note and every gust was made by code: no scans, no stock, no samples.</p>
    <p className="kz-muted">The run is built on measured human running from Fukuchi, Fukuchi and Duarte, 2017 (figshare 4543435, CC BY 4.0).</p>
    {mine.length > 0 && <><h3>Your haiku</h3>{mine.map((h, i) => <figure key={i} className="kz-poem"><figcaption lang="ja">{h.jp}</figcaption>{h.lines.map((l, j) => <p key={j}>{l}</p>)}</figure>)}</>}
    <h3>Thank you for walking</h3><p>The wind will be here when you come back.</p>
  </div></div>);
}
function Fin({ E, act, onExit }) {
  return (<div className="kz-veil"><Panel title="The road ends here" jp="終">
    <p className="kz-muted">Lethal is now open: tighter windows, two cuts and you fall.</p>
    <Menu label="The road ends"><Btn primary autoFocus onClick={act((e) => { e.setSettings({ difficulty: 'lethal' }); e.newRun({ chapter: 0, checkpoint: 0, difficulty: 'lethal', fresh: true }); })}>Walk it again on Lethal</Btn>
      <Btn onClick={act((e) => e.toTitle(4))}>Title screen</Btn><Way E={E} onExit={onExit} /></Menu></Panel></div>);
}

// Touch: a stick on the left, four buttons on the right, a context button above them.
function Touch({ E, ui }) {
  const stick = useRef(null), knob = useRef(null), pid = useRef(null);
  const T = E.input.touch;
  const facing = ui.phase === 'standoff'; useEffect(() => () => { for (const k in T) T[k] = false; }, [facing]); // the glass is taken away under the thumb: whatever it held is let go
  const move = (e) => {
    const r = stick.current.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2), m = Math.min(1, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
    const x = Math.cos(a) * m, y = Math.sin(a) * m;
    T.left = x < -0.3; T.right = x > 0.3; T.run = Math.abs(x) > 0.85; T.up = y < -0.7;
    if (knob.current) knob.current.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
  };
  const end = () => { pid.current = null; T.left = T.right = T.run = T.up = false; if (knob.current) knob.current.style.transform = ''; };
  const hold = (k) => ({ onPointerDown: (e) => { e.preventDefault(); e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); T[k] = true; E.input.mode = 'touch'; E.audio.start(); if (k === 'ctx') E.touchCtx = true; }, onPointerUp: () => { T[k] = false; }, onPointerCancel: () => { T[k] = false; }, onLostPointerCapture: () => { T[k] = false; }, onPointerLeave: () => { T[k] = false; } });
  const ctxLabel = ui.near === 'bow' ? 'Bow' : ui.near === 'sit' ? 'Sit' : ui.near === 'take' ? 'Take' : 'Wind';
  if (facing) return (<div className="kz-touch" key="facing"><div className="kz-pad"><button type="button" className="kz-tb kz-tb--ctx" {...hold('ctx')}>Focus</button></div></div>); // one cut, one button
  return (<div className="kz-touch" key="free">
    <div className="kz-stick" ref={stick} onPointerDown={(e) => { e.preventDefault(); pid.current = e.pointerId; e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => { if (pid.current === e.pointerId) move(e); }} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}><div className="kz-stick__knob" ref={knob} /></div>
    <button type="button" className={'kz-heal' + (ui.canHeal ? '' : ' is-off')} {...hold('heal')} aria-label="Heal" aria-hidden={!ui.canHeal}>Heal</button>
    <div className="kz-pad">
      {E.s && E.s.arms.length > 1 && ui.phase === 'play' && <button type="button" className="kz-tb kz-tb--swap" {...hold('swap')} aria-label="Change weapon">Change</button>}
      <button type="button" className="kz-tb kz-tb--ctx" {...hold('ctx')}>{ctxLabel}</button>
      <button type="button" className="kz-tb kz-tb--heavy" {...hold('heavy')}>Heavy</button>
      <button type="button" className="kz-tb kz-tb--slash" {...hold('slash')}>Cut</button>
      <button type="button" className="kz-tb kz-tb--parry" {...hold('parry')}>Parry</button>
      <button type="button" className="kz-tb kz-tb--dodge" {...hold('dodge')}>Dodge</button>
    </div>
  </div>);
}
