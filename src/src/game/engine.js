// REDLINE engine: binds the simulation, the WebGL world, post-processing, audio and input.
//   createRedline(canvas, { mode: 'attract' | 'play', view, config, lite, reducedMotion, onTick, onEvent })
import * as THREE from 'three';
import { createSim, STEP } from './sim.js';
import { createWorld } from './render/world.js';
import { createPost } from './render/post.js';
import { createAudio } from './audio.js';
import { wrap } from './track/circuit.js';
import { DEFAULT_CONFIG, QUALITY, MODES, resolveQuality, isPhone } from './config.js';

let audioSingleton = null;
export const getAudio = () => (audioSingleton ||= createAudio());

export function webglAvailable() {
  try { return !!(window.WebGL2RenderingContext && document.createElement('canvas').getContext('webgl2')); } catch { return false; }
}
// The first thing anybody sees gets a sharp picture: a full pixel for every point on a laptop, and it climbs from there if the machine is quick.
const HERO = isPhone() ? { ...QUALITY.low, pixels: 0.95e6, samples: 4, bloom: 0.3, reach: 620 } : { ...QUALITY.balanced, pixels: 1.6e6, bloom: 0.35, mirror: 0.35, reach: 800 };
const HERO_LIGHT = { ...QUALITY.low, pixels: 0.42e6, bloom: 0.3, reach: 620 }; // what a machine that cannot hold it gets instead
const SHARP = 2.6; // times the pixel budget a quick machine may climb to

export function createRedline(canvas, opts = {}) {
  const onTick = opts.onTick || (() => {}), onEvent = opts.onEvent || (() => {});
  const lite = !!opts.lite, reduced = !!opts.reducedMotion;
  let cfg = { ...DEFAULT_CONFIG, ...(opts.config || {}) };
  if (reduced) cfg.effects = 'reduced';

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, depth: true });
  let lost = false; // if the GPU driver resets, tell the shell so it can rebuild instead of leaving a dead black canvas
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; onEvent({ type: 'context-lost' }); });
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the final pass does both
  renderer.info.autoReset = false;
  // a real graphics card starts at full sharpness; anything else starts modest and climbs if it has time to spare
  const strong = (() => { try { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return /RTX|GTX 1[06-9]|RX [5-9]\d{3}|Arc.*A[57]|Apple M\d/i.test(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); } catch { return false; } })();

  const audio = lite ? null : getAudio();
  const sim = createSim({ mode: opts.mode || 'attract', config: cfg, onEvent: handle });
  const world = createWorld(renderer, cfg, { lite });

  // ---- resolution: device ratio capped by a pixel budget, then nudged to hold the frame rate
  let effective = resolveQuality(cfg.quality), scale = strong && !isPhone() && (lite || cfg.quality === 'auto') ? Math.sqrt(SHARP) : 1, ceil = Infinity;
  let hero = HERO;
  const q = () => (lite ? hero : QUALITY[effective]);
  const pixelRatio = () => { const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight); return Math.max(0.45, Math.min(window.devicePixelRatio || 1, Math.sqrt(q().pixels / (w * h)) * scale)); };
  const makePost = () => createPost(renderer, world.scene, world.camera, { samples: q().samples, bloom: q().bloom });
  renderer.setPixelRatio(pixelRatio());
  world.applyQuality(q());
  let post = makePost();
  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight), pr = pixelRatio();
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.setSize(w, h); world.resize(w, h); world.sizeMirror(w * pr, h * pr);
  }
  const ro = new ResizeObserver(() => { resize(); if (!running || paused) draw(0); });
  try { world.precompile(); } catch { /* best effort */ }
  resize();
  function rebuild() { post.dispose(); renderer.setPixelRatio(pixelRatio()); world.applyQuality(q()); post = makePost(); resize(); }

  // ---- what happens on the road: sound and sparks first, then the page hears about it
  function handle(e) {
    const S = sim?.S;
    switch (e.type) {
      case 'casefile': world.burst('file', 0, { S }); audio?.sfx('file'); rumble(0.3, 120); break;
      case 'nearmiss': audio?.sfx('nearmiss'); break;
      case 'hit': world.burst('hit', 0, { ...e, S }); audio?.sfx('crash', e.sev); rumble(e.sev, 90 + 200 * e.sev); break;
      case 'wall': world.burst('wall', 0, { ...e, S }); audio?.sfx('crash', e.sev * 0.8); rumble(e.sev, 80 + 160 * e.sev); break;
      case 'smash': world.burst('smash', 0, { S }); audio?.sfx('wood'); rumble(0.5, 120); break;
      case 'shift': audio?.sfx(e.up ? 'shift' : 'pop'); break;
      case 'drift-end': if (e.kick) audio?.sfx('slip'); break;
      case 'police': audio?.sfx('glitch'); break;
      case 'escaped': case 'overtake': audio?.sfx('split'); break;
      case 'split': audio?.sfx('split'); break;
      case 'count': audio?.sfx('count'); break;
      case 'go': audio?.sfx('go'); break;
      case 'over': audio?.sfx('over'); startOutro(e); break;
      case 'complete': audio?.sfx(e.reason === 'finish' && e.pos > 1 && e.mode === 'race' ? 'split' : 'win'); startOutro(e); break;
      default:
    }
    onEvent(e);
  }

  // ---- the closing shot: the run rolls on for a moment, a quick fade, then the car where it ended up
  let outro = null;
  function startOutro(e) {
    const kind = e.reason === 'wreck' ? 'wreck' : e.reason === 'busted' ? 'busted' : e.reason === 'finish' && e.mode === 'race' ? (e.pos === 1 ? 'win' : 'lose') : 'dawn';
    outro = { kind, t: 0, cut: kind === 'wreck' ? 1.15 : kind === 'busted' ? 0.7 : 1.7, done: false };
  }
  function stepOutro(dt) {
    if (!outro) { post.lens.uFade.value = Math.max(0, post.lens.uFade.value - dt * 4); return; }
    outro.t += dt; const { t, cut } = outro;
    post.lens.uFade.value = t < cut ? Math.max(0, 1 - (cut - t) / 0.28) : Math.max(0, 1 - (t - cut) / 0.45);
    if (!outro.done && t >= cut) { outro.done = true; world.setOutro(outro.kind); audio?.quiet(); onEvent({ type: 'outro', kind: outro.kind }); }
  }

  // ---- gamepad: stick steers, right trigger goes, left trigger brakes, A boost, X or B handbrake, Y camera
  const padWas = {};
  let pad = null;
  function pollPad() {
    const list = navigator.getGamepads ? navigator.getGamepads() : null; let p = null;
    if (list) for (let k = 0; k < list.length; k++) if (list[k] && list[k].connected) { p = list[k]; break; }
    pad = p; if (!p) return null;
    const v = (i) => (p.buttons[i] ? Math.max(p.buttons[i].value, p.buttons[i].pressed ? 1 : 0) : 0), hit = (i, n) => { const on = v(i) > 0.5, was = padWas[i]; padWas[i] = on; if (on && !was) onEvent({ type: n }); };
    hit(9, 'pad-start'); hit(3, 'pad-cam'); hit(0, 'pad-a');
    let ax = p.axes[0] || 0; ax = Math.abs(ax) < 0.1 ? 0 : (ax - Math.sign(ax) * 0.1) / 0.9; ax = Math.sign(ax) * Math.pow(Math.abs(ax), 1.35);
    return { axis: ax + (v(15) > 0.5 ? 1 : 0) - (v(14) > 0.5 ? 1 : 0), throttle: v(7), brake: v(6), boost: v(0) > 0.5 || v(5) > 0.5, hand: v(2) > 0.5 || v(1) > 0.5 };
  }
  function rumble(k, ms) { try { if (cfg.effects !== 'reduced') pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: k * 0.7 }); } catch { /* no motor */ } }

  // ---- input the page writes to
  const input = { left: false, right: false, up: false, down: false, hand: false, boost: false, axis: 0, throttle: 0, brake: 0 };
  function feed() {
    const p = pollPad(), I = sim.input;
    I.left = input.left; I.right = input.right; I.up = input.up; I.down = input.down;
    I.hand = input.hand || !!p?.hand; I.boost = input.boost || !!p?.boost;
    I.axis = (p ? p.axis : 0) + input.axis; I.throttle = Math.max(input.throttle, p ? p.throttle : 0); I.brake = Math.max(input.brake, p ? p.brake : 0);
    I.auto = !p && (cfg.auto == null ? isPhone() || !!opts.touch : !!cfg.auto);
  }

  // ---- loop
  let raf = 0, running = false, paused = false, last = 0, acc = 0, tick = 0, frameAvg = 16, slowFor = 0, fastFor = 0, lastScale = 0;
  const fx = { full: cfg.effects !== 'reduced', view: opts.view || 'chase', cam: 'chase', orbit: null, frame: null };

  function draw(dt) {
    renderer.info.reset(); fx.full = cfg.effects !== 'reduced';
    world.update(sim, dt, fx);
    const S = sim.S, L = post.lens, sp = Math.min(1.1, Math.abs(S.speed) / 80), live = fx.view !== 'showroom' && !world.outro();
    L.uSpeed.value = fx.full && live && !lite ? Math.max(0, sp - 0.35) * 1.3 : 0;
    L.uBoost.value += ((live && fx.full && S.B.boosting ? 1 : 0) - L.uBoost.value) * Math.min(1, dt * 7);
    L.uExp.value = 1.15 + (cfg.weather === 'rain' ? -0.06 : 0);
    world.renderMirror();
    post.render(dt || 0.016);
  }
  function sound() {
    if (!audio || sim.mode !== 'play') return;
    const S = sim.S, B = S.B; if (world.outro() || fx.view === 'showroom') return;
    let near = 1e9; for (const c of S.cops) near = Math.min(near, Math.abs(c.d - S.d));
    audio.drive({ rpm: B.rpm, load: S.over || S.done ? 0.1 : B.throttle, V: Math.abs(B.V), slide: Math.min(1, (B.drift ? 0.5 + B.slip * 0.6 : 0) + B.under * 0.35 + (B.brake > 0.9 && B.V > 20 ? 0.25 : 0)), boost: B.boosting, shift: B.shift > 0, wall: S.wall && B.V > 5, siren: S.cops.length && !S.over ? Math.max(0.15, 1 - near / 140) : 0, bike: !!S.car.bike });
    audio.tunnel(S.tunnel);
  }
  function advanceSim(dt) { if (fx.view === 'showroom' || world.outro()) { acc = 0; return; } acc += dt; while (acc >= STEP) { sim.step(STEP); acc -= STEP; } }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const raw = Math.max(0.001, Math.min(0.1, (now - last) / 1000 || 0.016)); last = now;
    if (paused || lost) return;
    if (sim.mode === 'play') feed();
    const dt = Math.min(raw, 0.05);
    advanceSim(dt); stepOutro(dt); sound();
    tick++;
    if (lite) { hold += dt; if (tick % 2 === 0) { draw(hold); hold = 0; } } else draw(dt); // the hero backdrop only needs 30
    govern(raw, now);
    if (tick % 3 === 0) emitTick();
  }
  let hold = 0;
  function govern(raw, now) {
    frameAvg += (raw * 1000 - frameAvg) * 0.03;
    if (frameAvg > 21) { slowFor += raw; fastFor = 0; } else if (frameAvg < 17.6) { fastFor += raw; slowFor = 0; } else slowFor = fastFor = 0;
    if (now - lastScale < 4000) return;
    const top = Math.min(ceil, lite || cfg.quality === 'auto' ? Math.sqrt(isPhone() ? 1.6 : SHARP) : 1), sharp = renderer.getPixelRatio() >= (window.devicePixelRatio || 1) * 0.99;
    if (slowFor > 2 && scale > 0.7) { scale = Math.max(0.7, scale - 0.15); ceil = Math.max(1, scale); slowFor = 0; lastScale = now; resize(); } // it could not hold that: do not try it again
    else if (slowFor > 3 && lite && hero !== HERO_LIGHT) { hero = HERO_LIGHT; scale = ceil = 1; slowFor = 0; lastScale = now; rebuild(); }
    else if (slowFor > 3 && cfg.quality === 'auto' && effective !== 'low' && !lite) { effective = 'low'; scale = ceil = 1; slowFor = 0; lastScale = now; rebuild(); onEvent({ type: 'quality-auto', to: 'low' }); }
    else if (fastFor > (scale < 1 ? 9 : 4) && scale < top && !sharp) { scale = Math.min(top, scale + 0.2); fastFor = 0; lastScale = now; resize(); }
  }

  const T = {}, near = [];
  function emitTick() {
    const S = sim.S, B = S.B;
    near.length = 0; for (const r of S.rivals) near.push({ id: r.id, s: wrap(r.d), x: r.x });
    let ahead = null, behind = null; for (const r of S.rivals) { const g = r.d - S.d; if (g > 0 && (!ahead || g < ahead.g)) ahead = { name: r.name, g }; if (g <= 0 && (!behind || g > behind.g)) behind = { name: r.name, g }; }
    const pace = Math.max(12, B.V);
    Object.assign(T, {
      kmh: Math.round(Math.abs(B.V) * 3.6), heat: Math.round(Math.min(100, S.boost * 100)), gear: B.V < -0.3 ? 'R' : B.gear, rpm: B.rpm, boost: S.boost, boosting: B.boosting, drift: B.drift ? B.driftT : 0, draft: S.draft,
      hp: S.hp, damage: !!(MODES[S.mode] || {}).damage, count: S.count, over: S.over, done: S.done, time: S.raceT, lapT: S.lapT, lap: S.lap, laps: S.laps, pos: S.pos, field: S.field, sector: S.sector,
      nearMisses: S.nearMisses, roll: S.roll, files: S.files, found: S.found, pi: S.pi, s: S.pi ? S.bs : wrap(S.d), x: S.x, district: S.district, tunnel: S.tunnel, wet: S.wet, corner: S.corner, fork: S.fork,
      rivals: near, cops: S.cops.map((c) => wrap(c.d)), bust: S.bust, ahead: ahead && { name: ahead.name, t: ahead.g / pace }, behind: behind && { name: behind.name, t: -behind.g / pace }, cam: fx.cam, top: S.top, mode: S.mode,
    });
    onTick({ ...T });
  }

  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  // reduced motion on the home page and in the garage: no loop, one settled frame
  const stillNow = () => reduced && sim.mode === 'attract';
  function still() {
    if (fx.view !== 'showroom') for (let i = 0; i < 60; i++) sim.step(STEP);
    const was = fx.orbit; if (fx.view === 'showroom' && was == null) fx.orbit = 0.6;
    fx.full = false; for (let i = 0; i < 30; i++) world.update(sim, 0.05, fx); draw(0); fx.orbit = was; emitTick();
  }
  const clearInput = () => Object.keys(input).forEach((k) => { input[k] = typeof input[k] === 'boolean' ? false : 0; });
  const music = () => cfg.music && cfg.radio === 'synth';

  const api = {
    input,
    start() { if (!stillNow()) start(); },
    pause() { paused = true; audio?.quiet(); },
    resume() { paused = false; last = performance.now(); if (!stillNow() && !running) start(); },
    isPaused: () => paused,
    restart(seed) {
      clearInput(); outro = null; world.setOutro(null); post.lens.uFade.value = 0; acc = 0;
      sim.reset(typeof seed === 'number' ? seed : undefined); world.snap(); paused = false;
      if (stillNow()) { running = false; cancelAnimationFrame(raf); still(); return; }
      if (!running) start(); emitTick();
    },
    cycleCam() { const o = ['chase', 'far', 'bumper']; fx.cam = o[(o.indexOf(fx.cam) + 1) % o.length]; world.snap(); return fx.cam; },
    orbit(a) { fx.orbit = a; if (stillNow() && !running) still(); },
    /** where the car sits in the showroom and closing shots: -0.5..0.5 of the screen, and how close */
    frame(f) { fx.frame = f; if (!running || paused) draw(0); },
    setView(v) { fx.view = v; world.snap(); if (stillNow() && !running) still(); },
    setMode(m) {
      sim.setMode(m);
      if (m === 'play' && audio) { audio.unlock(); audio.configure({ sound: cfg.sound, music: music(), volume: cfg.volume }); if (music()) audio.musicStart(); }
      if (m !== 'play') audio?.quiet();
    },
    configure(next) {
      const pq = cfg.quality; cfg = { ...cfg, ...next }; if (reduced) cfg.effects = 'reduced';
      sim.configure(cfg); world.applyConfig(cfg);
      if (audio) { audio.configure({ sound: cfg.sound, music: music(), volume: cfg.volume }); if (sim.mode === 'play') (music() ? audio.musicStart() : audio.musicStop()); }
      if (pq !== cfg.quality) { effective = resolveQuality(cfg.quality); scale = 1; ceil = Infinity; rebuild(); }
      if (stillNow() && !running) still(); else if (!running || paused) draw(0);
    },
    park() { sim.park(); },
    setGhost(g) { sim.setGhost(g); },
    /** test hook: run the game forward by `sec` seconds, then draw one frame */
    advance(sec, dtDraw = 1 / 30) {
      feed(); let left = sec;
      while (left > 1e-6) { const d = Math.min(dtDraw, left); advanceSim(d); stepOutro(d); world.update(sim, d, fx); left -= d; }
      draw(1e-4); emitTick();
    },
    uiSound(n) { audio?.unlock(); audio?.sfx(n); },
    state: () => sim.S, get sim() { return sim; }, get scene() { return world.scene; }, get camera() { return world.camera; }, get world() { return world; }, fx,
    quality: () => effective,
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs?.length, pixelRatio: +renderer.getPixelRatio().toFixed(2), size: [canvas.width, canvas.height] }),
    get lens() { return post.lens; }, get mode() { return sim.mode; },
    destroy() { running = false; cancelAnimationFrame(raf); ro.disconnect(); audio?.quiet(); audio?.musicStop(); post.dispose(); world.dispose(); renderer.dispose(); },
  };
  ro.observe(canvas);
  if (stillNow()) still();
  return api;
}
