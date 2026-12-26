// NEON KUMITE · engine glue: owns the sim, the CPUs, the renderer, audio and input. No React in here.
import { makeEase } from './ease.js';
import { createMatch, step, summary, B, isActionable, resetPositions, moveOf, specialOut } from './sim.js';
import { FIGHTERS, ROSTER } from './data.js';
import { createAI, aiInput } from './ai.js';
import { createRenderer } from './render.js';
import { STAGE_IDS } from './stages.js';
import { coming, load, whenReady } from './figure.js';
import { placeOf } from './place.js';

const DT = 1 / 60;
export function createEngine(canvas, audio, input, hooks = {}) {
  const R = createRenderer(canvas);
  const E = {
    R, S: null, cfg: null, ais: [null, null], acc: 0, paused: false, manual: false, running: false, frames: 0, ease: makeEase(), fine: 1, owed: 0,
    training: { dummy: 'stand', refill: true, meter: true, boxes: false, dmg: 0, combo: 0, comboDmg: 0, adv: null, startup: null, track: null, hitT: -999 },
    seed: 1,
  };
  // the drawings of this fight are on their way: nobody fights in front of the wrong street or against somebody you cannot see. Twelve seconds at most, then the plain drawings stand in
  E.waiting = () => { const c = E.cfg; if (!c || E.shown) return false; const a = placeOf(c.stage), left = performance.now() - E.t0 < 12000; const w = left && ([c.p1, c.p2].some(coming) || !!(a && !a.ready && !a.failed)); if (!w) { E.shown = true; E.poke(); } return w; };
  // ---------- the lesson: five small goals against a partner who plays along. Pure bookkeeping on top of the sim.
  const LESSON = [
    { id: 'move', need: 1 }, { id: 'combo', need: 1 }, { id: 'special', need: 1 }, { id: 'block', need: 2 }, { id: 'super', need: 1 },
  ];
  function lessonStep(S) {
    const L = E.lesson; if (!L || L.over) return; const [a, d] = S.f, id = LESSON[L.i].id; L.t++;
    if (L.pause > 0) { L.pause--; if (!L.pause) { L.i++; L.n = 0; L.t = 0; if (L.i >= LESSON.length) { L.over = true; L.i = LESSON.length - 1; hooks.onLesson && hooks.onLesson({ ...L }); return; } L.x = null; if (Math.abs(a.x - d.x) > 260 || a.x < 120 || a.x > 980) { resetPositions(S); a.x = 480; d.x = 600; R.reset(); } hooks.onLesson && hooks.onLesson({ ...L }); } return; }
    S.meterRefill = id === 'super'; if (id === 'super') a.meter = 1000; else a.meter = Math.min(a.meter, 480); let ok = 0;
    if (id === 'move') { if (L.x == null) L.x = a.x; L.walk = (L.walk || 0) + Math.abs(a.x - L.x); L.x = a.x; if (L.walk > 150) ok = 1; }
    if (id === 'combo' && d.combo.hits >= 3) ok = 1;
    if (id === 'special' && specialOut(a)) ok = 1;
    for (const e of S.events) { if (id === 'block' && e.t === 'block' && e.p === 1) ok = 1; if (id === 'super' && e.t === 'super' && e.p === 0) ok = 1; }
    if (ok) { L.n++; if (L.n >= LESSON[L.i].need) { L.pause = id === 'super' ? 210 : 46; L.done = L.i + 1; if (audio) audio.ui('good'); } hooks.onLesson && hooks.onLesson({ ...L }); }
  }
  function lessonPartner(S) { // stands still, except in the blocking step, where he walks up and throws the same slow punch
    const L = E.lesson, d = S.f[1], a = S.f[0]; if (!L || L.pause > 0 || LESSON[L.i].id !== 'block') return 0; const dist = Math.abs(a.x - d.x), f = a.x < d.x ? B.L : B.R; if (dist > 118) return f; return L.t % 84 < 2 ? B.HP : 0;
  }
  E.start = (cfg) => {
    E.cfg = { level: 2, stage: 'viaduct', cpu: [false, true], mode: 'versus', ...cfg };
    const c = E.cfg;
    if (c.stage === 'random') c.stage = STAGE_IDS[Math.floor(Math.random() * STAGE_IDS.length)];
    E.S = createMatch({ p1: c.p1, p2: c.p2, stage: c.stage, training: c.mode === 'training' || c.mode === 'lesson' });
    E.lesson = c.mode === 'lesson' ? { i: 0, n: 0, t: 0, pause: 0, done: 0, over: false } : null; if (E.lesson) { E.S.f[0].x = 470; E.S.f[1].x = 620; E.S.refill = true; E.S.meterRefill = false; }
    if (c.mode === 'training') { E.S.refill = E.training.refill; E.S.meterRefill = E.training.meter; }
    if (input && input.begin) input.begin();
    E.seed = (E.seed * 31 + 7) % 100000;
    E.ais = [c.cpu[0] ? createAI(c.levels ? c.levels[0] : c.level, E.seed + 1) : null, c.cpu[1] || c.mode === 'training' ? createAI(c.levels ? c.levels[1] : c.level, E.seed + 2) : null];
    E.t0 = performance.now(); E.shown = false; load(c.p1); load(c.p2);
    R.reset(); R.setStage(c.stage); R.box = c.mode === 'arcade' ? { who: c.p1, last: !!c.rival } : null; R.training = c.mode === 'training' ? E.training : null; R.hitboxes = c.mode === 'training' && E.training.boxes;
    E.acc = 0; E.paused = false; E.running = true; E.done = false;
    if (audio && c.mode !== 'attract') audio.music(['viaduct', 'alley', 'roof'].indexOf(c.stage), false);
    E.draw(0, true);
  };
  E.stepOnce = () => {
    const S = E.S; if (!S) return;
    const c = E.cfg;
    const ins = [0, 0];
    for (let i = 0; i < 2; i++) {
      if (E.ais[i] && (i === 0 ? c.cpu[0] : c.cpu[1])) ins[i] = aiInput(E.ais[i], S, i);
      else if (i === 0 || (c.mode !== 'training' && c.mode !== 'lesson' && !c.cpu[1])) ins[i] = input.bits(i);
    }
    if (c.mode === 'training') ins[1] = dummyInput(S); if (c.mode === 'lesson') ins[1] = lessonPartner(S);
    step(S, ins[0], ins[1]);
    R.onEvents(S, S.events, c.mode === 'attract' ? null : audio);
    R.tick(S);
    if (c.mode === 'training') trackTraining(S);
    if (E.lesson) lessonStep(S);
    E.frames++;
    if (S.phase === 'match' && !E.done) { E.done = true; hooks.onMatchEnd && hooks.onMatchEnd(S.result, S); }
  };
  function dummyInput(S) {
    const d = S.f[1], a = S.f[0], T = E.training;
    switch (T.dummy) {
      case 'crouch': return B.D;
      case 'jump': return B.U;
      case 'cpu': return aiInput(E.ais[1], S, 1);
      case 'block': {
        if (S.frame - T.hitT > 50) return 0;
        const back = a.x > d.x ? B.L : B.R; const m = moveOf(a);
        if (m && m.h === 'over') return back;
        if (m && m.h === 'low') return back | B.D;
        return back | (d.crouchBlk ? B.D : 0);
      }
      default: return 0;
    }
  }
  function trackTraining(S) {
    const T = E.training; const [a, d] = S.f;
    for (const e of S.events) {
      if ((e.t === 'hit' || e.t === 'block') && e.p === 0) { T.track = { a: null, d: null }; T.hitT = S.frame; if (e.t === 'hit') T.dmg = e.dmg; }
    }
    if (a.st === 'atk' && a.mf === 0) { const m = moveOf(a); T.startup = m && m.ac ? m.st + 1 : null; }
    if (d.combo.hits) { T.combo = d.combo.hits; T.comboDmg = d.combo.dmg; }
    if (T.track) {
      if (T.track.a == null && (isActionable(a) || a.st === 'land' && a.sf >= a.landRec)) T.track.a = S.frame;
      if (T.track.d == null && isActionable(d)) T.track.d = S.frame;
      if (T.track.a != null && T.track.d != null) { T.adv = T.track.d - T.track.a; T.track = null; }
      else if (S.frame - T.hitT > 240) T.track = null;
    }
    S.refill = T.refill; S.meterRefill = T.meter;
  }
  // a picture is drawn again when something in it has changed. E.poke(): something outside the fight has (a menu, a setting, a better drawing); the camera and the bars then have a moment to come to rest
  let poked = 0; E.poke = () => { poked = performance.now(); }; const off = whenReady(E.poke); E.close = off; E.covered = false; // covered: a full page lies over the canvas
  const same = () => performance.now() - poked > 900 && R.stage && !(R.stage.art && !R.stage.art.ready) && R.fr.every((f) => f.stamp && f.stamp.still && f.stamp.still());
  E.frame = (dt) => {
    if (!E.S || (E.covered && !E.manual)) return; if (!E.manual && E.waiting()) { E.draw(dt); return; }
    let n = 0; dt += E.owed; E.owed = 0;
    if (E.running && !E.paused && !E.manual) {
      E.acc += Math.min(dt, 0.1);
      while (E.acc >= DT && n < 6) { E.stepOnce(); E.acc -= DT; n++; }
      if (!n) { E.owed = dt; E.acc -= Math.min(dt, 0.1); return; } // on a quick screen: nobody has moved since the last picture, so it stands
    } else if (dt < DT * 0.9) { E.owed = dt; return; } else if (E.running && E.paused && !E.manual && same()) return;
    E.draw(dt);
    // pictures that come too slowly, whoever is to blame: give up one thing at a time (ease.js)
    if (!E.manual && E.ease.tick(dt, E.cfg.mode === 'attract' || E.S.phase !== 'fight')) { const Z = E.ease, f = E.fine; E.fine = Z.fine; R.dry = Z.dry; R.calm = Z.calm; const low = Z.lite || !!E.plain; if (low !== R.lowFx) { R.lowFx = low; R.stage = null; } if (f !== E.fine && E.refit) E.refit(); }
  };
  E.draw = (dt, snap) => {
    if (!E.S) return; if (E.waiting()) { const g = canvas.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0a1018'; g.fillRect(0, 0, canvas.width, canvas.height); g.restore(); return; }
    const c = E.cfg;
    const tags = c.mode === 'training' ? ['P1', 'DUMMY'] : c.mode === 'lesson' ? ['YOU', 'PARTNER'] : [c.cpu[0] ? 'CPU' : 'P1', c.cpu[1] ? (c.rival ? 'RIVAL' : 'CPU') : 'P2'];
    R.draw(E.S, dt, { noHud: c.mode === 'attract', tags, snap });
  };
  E.advance = (sec) => {
    E.manual = true; const n = Math.round(sec * 60);
    for (let i = 0; i < n; i++) E.stepOnce();
    E.draw(n / 60);
  };
  E.reset = () => { if (E.cfg) E.start(E.cfg); };
  E.resetPositions = () => { if (E.S) { resetPositions(E.S); R.reset(); E.poke(); } };
  E.summary = () => (E.S ? summary(E.S) : null);
  return E;
}
