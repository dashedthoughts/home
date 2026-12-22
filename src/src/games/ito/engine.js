// ITO engine: binds the pure simulation to WebGL, the camera, input, audio and the comic post pass.
//   createIto(canvas, { reduced, settings, onEvent, onHud, ghosts }) -> engine
import * as THREE from 'three';
import { createSim, STEP, MODE, whaleAt } from './sim/index.js';
import { createBot, botStep } from './sim/bot.js';
import { perfectWindow } from './sim/physics.js';
import { newCam, stepCam, sweep } from './sim/camera.js';
import { roofBelow, segmentClear } from './sim/city.js';
import { createCityView } from './render/city.js';
import { createHero } from './render/hero.js';
import { createCast } from './render/cast.js';
import { createFx } from './render/fx.js';
import { createPost } from './render/post.js';
import { skyMaterial, shared, setHour } from './render/materials.js';
import { createAudio } from './audio.js';

export const QUALITY = {
  low: { name: 'LOW', pixels: 0.42e6, dot: 5, hatch: 0, traffic: 0.5 },
  balanced: { name: 'BALANCED', pixels: 0.85e6, dot: 6, hatch: 1, traffic: 1 },
  high: { name: 'HIGH', pixels: 1.3e6, dot: 6.5, hatch: 1, traffic: 1 },
};
export const isPhone = () => typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 820;
export const resolveQuality = (q) => (QUALITY[q] ? q : isPhone() ? 'low' : 'balanced');

const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export const FREE_HOURS = ['dusk', 'night', 'late', 'dawn', 'sunset'];

export function webglOk() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; }
}

export function createIto(canvas, opts = {}) {
  const onEvent = opts.onEvent || (() => {});
  const onHud = opts.onHud || (() => {});
  const reduced = !!opts.reduced;
  let settings = { quality: 'auto', sens: 1, invertY: false, assist: true, sound: true, music: true, ...(opts.settings || {}) };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.info.autoReset = false;
  renderer.autoClear = true;
  let lost = false;
  const onLost = (e) => { e.preventDefault(); lost = true; onEvent({ type: 'contextlost' }); };
  canvas.addEventListener('webglcontextlost', onLost);

  const sim = createSim();
  const S = sim.S;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(66, 1, 0.3, 3000);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), skyMaterial());
  sky.frustumCulled = false; sky.renderOrder = -1;
  scene.add(sky);
  let qName = resolveQuality(settings.quality);
  setHour('dusk');
  const lean = qName === 'low';
  const cityView = createCityView(sim.city, scene, { trafficScale: QUALITY[qName].traffic, lean });
  const cast = createCast(scene, sim);
  const hero = createHero(scene);
  const ghost = createHero(scene, { ghost: true, geometry: hero.geometry });
  ghost.setVisible(false);
  const fx = createFx(scene, sim, { reduced, lean });
  const post = createPost(renderer);
  if (reduced) { post.uniforms.uMis.value = 0; post.uniforms.uBoil.value = 0; shared.uFlicker.value = 0; }
  const audio = createAudio();
  audio.setSound(settings.sound); audio.setMusic(settings.music);

  // ---------- resolution + governor ----------
  let scale = 1, lagT = 0, fastT = 0, ema = 16;
  function pixelRatio() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    const fit = Math.sqrt(QUALITY[qName].pixels / (w * h));
    return Math.max(0.4, Math.min(window.devicePixelRatio || 1, 2, fit)) * scale;
  }
  function resize() {
    if (canvas.clientWidth < 1 || canvas.clientHeight < 1) return; // collapsed (route exit): keep the last size
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const pr = pixelRatio();
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    const W = Math.max(1, Math.floor(w * pr)), H = Math.max(1, Math.floor(h * pr));
    post.setSize(W, H);
    shared.uRes.value.set(W, H);
    shared.uDot.value = Math.max(3.5, (QUALITY[qName].dot * H) / 900);
    post.uniforms.uHatch.value = QUALITY[qName].hatch;
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // ---------- input ----------
  const keys = new Set();
  const latch = { swing: false, dash: false, zip: false }; // a tap shorter than one step still counts
  const inp = { mouseL: false, lockLook: false, dragLook: false, lastLook: -9, stickX: 0, stickY: 0, touch: { swing: false, dash: false, zip: false, dive: false } };
  const cam = Object.assign(newCam(), { shake: 0, kick: 0 });
  const look = (dx, dy, k = 0.0024) => {
    cam.yaw -= dx * k * settings.sens;
    cam.pitch -= dy * k * settings.sens * (settings.invertY ? -1 : 1);
    cam.pitch = Math.max(-1.25, Math.min(0.95, cam.pitch));
    inp.lastLook = clock;
  };
  const KEYMAP = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Space: 1, ShiftLeft: 1, ShiftRight: 1, KeyE: 1, KeyC: 1, ControlLeft: 1, ControlRight: 1, KeyQ: 1 };
  function onKey(e) {
    if (e.repeat && KEYMAP[e.code]) { e.preventDefault(); return; }
    if (photo && e.type === 'keydown') { if (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) onEvent({ type: 'shutter' }); return; } if (e.code === 'Escape') { onEvent({ type: 'photo', on: false }); return; } }
    if (e.type === 'keydown') {
      if (phase === 'free' && !paused && e.code === 'KeyF') { onEvent({ type: 'photo', on: true }); e.preventDefault(); return; }
      if (phase === 'free' && !paused && e.code === 'KeyT') { nextHour(); e.preventDefault(); return; }
      if (KEYMAP[e.code]) { keys.add(e.code); e.preventDefault(); audioKick(); if (e.code === 'Space') latch.swing = true; if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') latch.dash = true; if (e.code === 'KeyE' || e.code === 'KeyQ') latch.zip = true; }
      if (e.code === 'KeyR' && (phase === 'run' || phase === 'free') && !paused) { restart(); e.preventDefault(); }
      if (e.code === 'Escape' || e.code === 'KeyP') onEvent({ type: 'escape' });
    } else keys.delete(e.code);
  }
  function onMouseDown(e) {
    if (phase === 'title' || paused) return;
    audioKick();
    if (photo) { if (e.button === 0) onEvent({ type: 'shutter' }); else onEvent({ type: 'photo', on: false }); return; }
    if (e.button === 0) { inp.mouseL = true; latch.swing = true; }
    if (e.button === 2) { inp.dragLook = true; e.preventDefault(); }
    if (e.button === 0 && !isPhone() && document.pointerLockElement !== canvas && canvas.requestPointerLock && opts.pointerLock !== false) {
      try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* not allowed */ }
    }
  }
  function onMouseUp(e) { if (e.button === 0) inp.mouseL = false; if (e.button === 2) inp.dragLook = false; }
  function onMouseMove(e) {
    if (paused || phase === 'title') return;
    if (document.pointerLockElement === canvas) look(e.movementX, e.movementY);
    else if (inp.dragLook) look(e.movementX, e.movementY, 0.004);
  }
  const onCtx = (e) => e.preventDefault();
  function onBlur() { keys.clear(); inp.mouseL = false; inp.dragLook = false; }
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('contextmenu', onCtx);
  window.addEventListener('blur', onBlur);
  function audioKick() { if (!audio.started) audio.start(); }

  const pad = { swing: false, dash: false, zip: false, dive: false, mx: 0, my: 0, start: false, back: false };
  function pollPad(dt) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : null;
    let p = null;
    if (pads) for (let k = 0; k < pads.length; k++) if (pads[k] && pads[k].connected) { p = pads[k]; break; }
    if (!p) { pad.swing = pad.dash = pad.zip = pad.dive = false; pad.mx = pad.my = 0; return; }
    const dz = (v) => (Math.abs(v) > 0.15 ? v : 0);
    pad.mx = dz(p.axes[0] || 0); pad.my = -dz(p.axes[1] || 0);
    const rx = dz(p.axes[2] || 0), ry = dz(p.axes[3] || 0);
    if (rx || ry) look(rx * 900 * dt, ry * 700 * dt);
    const b = (i) => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.4));
    pad.swing = b(0) || b(7) || b(5);
    pad.dash = b(2) || b(4);
    pad.zip = b(3);
    pad.dive = b(1) || b(6);
    const start = b(9), back = b(8);
    if (start && !pad.start) onEvent({ type: 'escape' });
    if (back && !pad.back && (phase === 'run' || phase === 'free')) restart();
    pad.start = start; pad.back = back;
    if (pad.swing || pad.dash) audioKick();
  }

  function composeInput() {
    const I = sim.input;
    let mx = 0, my = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) my += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) my -= 1;
    mx += pad.mx + inp.stickX; my += pad.my + inp.stickY;
    I.mx = Math.max(-1, Math.min(1, mx)); I.my = Math.max(-1, Math.min(1, my));
    I.swing = keys.has('Space') || inp.mouseL || pad.swing || inp.touch.swing || latch.swing;
    I.dash = keys.has('ShiftLeft') || keys.has('ShiftRight') || pad.dash || inp.touch.dash || latch.dash;
    I.zip = keys.has('KeyE') || keys.has('KeyQ') || pad.zip || inp.touch.zip || latch.zip;
    latch.swing = latch.dash = latch.zip = false;
    I.dive = keys.has('KeyC') || keys.has('ControlLeft') || keys.has('ControlRight') || pad.dive || inp.touch.dive;
    I.yaw = cam.yaw; I.pitch = cam.pitch + 0.12;
    I.zipCone = 0.9;
  }

  // ---------- phases ----------
  let phase = 'title'; // title | run | free | outro | results
  let paused = false, botOn = false, slowT = 0, clock = 0, acc = 0, introT = 0, outroT = 0, photo = false, photoFov = 60, hourName = 'dusk', dawnK = 0, freeHour = 0;
  const bot = createBot();
  let ghostFrames = null, runIdx = 0;
  const tut = { on: false, step: 0, t: 0, good: 0 }; // the first delivery teaches by nudging, never by stopping you
  function setLight(name) { hourName = name; dawnK = 0; setHour(name); }
  function nextHour() { freeHour = (freeHour + 1) % FREE_HOURS.length; setLight(FREE_HOURS[freeHour]); onEvent({ type: 'hour', hour: FREE_HOURS[freeHour] }); }

  function begin(p, n) {
    phase = p; paused = false; photo = false; slowT = 0; acc = 0; outroT = 0;
    keys.clear(); inp.mouseL = false;
    fx.detach();
    cast.dawn(!!opts.finished);
    if (p === 'run') { runIdx = n; sim.startRun(n); ghostFrames = (opts.ghosts && opts.ghosts[n]) || null; setLight(sim.runs[n].hour); tut.on = !!opts.coach && n === 0; tut.step = 0; tut.t = 0; tut.good = 0; }
    else { ghostFrames = null; tut.on = false; if (p === 'free') { sim.startFree(FREE_AT); setLight(FREE_HOURS[freeHour]); } else { sim.startFree(TITLE.at); setLight('dusk'); } }
    const pl = S.pl;
    if (p === 'title') { pl.zBox = pl.roof; }
    cam.yaw = wrap(pl.yaw + Math.PI); cam.pitch = p === 'run' ? sim.runs[n].start.pitch : -0.12; cam.init = false; cam.len = undefined; cam.kick = 0; cam.roll = 0;
    inp.lastLook = clock; // hold that framing for a moment before the assist takes over
    introT = p === 'run' && !reduced ? 1.7 : 0;
    sim.input.yaw = cam.yaw;
    hero.reset(); ghost.reset();
    Object.assign(bot, createBot());
    botOn = false;
    S.events.length = 0;
  }
  // the title and free roam share a view: a roof edge in the open, the tower ahead, air on both sides
  const FREE_AT = (() => {
    const L = sim.city.landmark; let best = null, bs = -1e9;
    for (const r of sim.city.roofs) {
      const w = Math.min(r.x1 - r.x0, r.z1 - r.z0), cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, D = Math.hypot(cx - L.x, cz - L.z);
      if (w < 9 || r.y < 34 || r.y > 95 || D < 110 || D > 330) continue;
      const dx = (L.x - cx) / D, dz = (L.z - cz) / D, q = Math.min(((r.x1 - r.x0) / 2 - 1) / Math.abs(dx || 1e-3), ((r.z1 - r.z0) / 2 - 1) / Math.abs(dz || 1e-3)), x = cx + dx * q, z = cz + dz * q, y = r.y + 0.6;
      let s = -Math.abs(D - 190) * 0.05 - Math.abs(r.y - 58) * 0.2;
      for (const [a, len, k] of [[0, 120, 0.5], [0.45, 90, 0.35], [-0.45, 90, 0.35], [1.3, 24, 0.5], [-1.3, 24, 0.5], [2.2, 10, 1.5], [-2.2, 10, 1.5], [3.1, 10, 1.5]]) { const c = Math.cos(a), n = Math.sin(a); s += sweep(sim.city, x, y + 1.2, z, dx * c + dz * n, 0, dz * c - dx * n, len, 0.4) * k; }
      if (s > bs) { bs = s; best = { x, y, z, box: r.box, yaw: Math.atan2(-dx, -dz) }; }
    }
    return best || sim.runs[1].start;
  })();
  const TITLE = { at: FREE_AT, L: sim.city.landmark };
  function restart() {
    if (phase === 'run' || phase === 'outro') begin('run', runIdx); else if (phase === 'free') begin('free');
    onEvent({ type: 'restart' });
  }

  // ---------- events -> feel ----------
  function handle(e) {
    const pl = S.pl;
    switch (e.type) {
      case 'attach': audio.sfx('fire'); setTimeout(() => audio.sfx('catch'), 90); fx.attach(pl.lx, pl.ly, pl.lz); break;
      case 'release':
        fx.detach();
        if (e.perfect) { fx.sticker('perfect', pl.x, pl.y + 1.6, pl.z, 0.9); fx.burst('knot', pl.x, pl.y, pl.z, 8, 6, pl.vx * 0.6, pl.vy * 0.6, pl.vz * 0.6); cam.kick = reduced ? 0 : 7; }
        audio.sfx(e.perfect ? 'perfect' : 'release', Math.min(1, e.speed / 40));
        if (tut.on && tut.step === 1 && e.lineT > 0.35) tutNext(); else if (tut.on && tut.step === 2 && e.rising && ++tut.good >= 2) tutNext();
        break;
      case 'dash': fx.detach(); fx.sticker('byun', pl.x, pl.y + 1.2, pl.z, 0.8); audio.sfx('dash'); cam.kick = reduced ? 0 : 6; if (tut.on && tut.step === 3) tutNext(); break;
      case 'zip': fx.attach(pl.zx, pl.zy, pl.zz); audio.sfx('zip'); break;
      case 'perch': case 'sling': fx.detach(); fx.burst('dust', pl.x, pl.y - 0.5, pl.z, 6, 4); break;
      case 'land': if (e.hard) { fx.sticker('don', pl.x, pl.y + 1.2, pl.z, 0.95); cam.shake = reduced ? 0 : 0.22; } fx.burst('dust', pl.x, pl.y - 0.5, pl.z, e.hard ? 16 : 7, 3 + Math.min(8, e.fall * 0.35)); audio.sfx('land', e.hard ? 1 : 0.5); fx.detach(); break;
      case 'wall': fx.detach(); fx.burst('dust', pl.x - pl.wnx * 0.5, pl.y - 0.4, pl.z - pl.wnz * 0.5, 7, 4); audio.sfx('wall'); break;
      case 'kick': case 'vault': case 'jump': case 'hop': audio.sfx('kick'); fx.burst('dust', pl.x, pl.y - 0.5, pl.z, 5, 3); break;
      case 'swoop': cam.kick = reduced ? 0 : 5; audio.sfx('release', 0.6); break;
      case 'close': audio.sfx('close'); break;
      case 'ring': if (e.clean || e.last) fx.burst(e.last ? 'win' : 'knot', pl.x, pl.y, pl.z, e.last ? 60 : 16, e.last ? 13 : 8, pl.vx * 0.7, pl.vy * 0.5, pl.vz * 0.7); audio.sfx(e.last ? 'finish' : 'ring', e.i); if (e.clean && !reduced) cam.kick = Math.max(cam.kick, 3); break;
      case 'grab': fx.sticker('zaza', pl.x, pl.y + 1.4, pl.z, 0.8); break;
      case 'kitten': fx.sticker('ding', pl.x, pl.y + 1.8, pl.z, 0.8); break;
      case 'bell': audio.sfx('bell', Math.max(0, 1 - e.near / 90)); break;
      case 'crack': fx.burst('crack', pl.x, pl.y, pl.z, 14, 7); audio.sfx('crack'); break;
      case 'spill': fx.burst('soup', pl.x, pl.y, pl.z, 14, 6); break;
      case 'crane': audio.sfx('crane'); fx.sticker('crane', pl.x, pl.y + 1.8, pl.z, 0.8); fx.burst('win', pl.x, pl.y, pl.z, 20, 8); break;
      case 'style': if (e.chain >= 3 && !(e.chain % 3)) audio.sfx('chain', e.chain); break;
      case 'finish': fx.clear(); phase = 'outro'; outroT = 0; slowT = reduced ? 0 : 0.55; tut.on = false; if (S.run.kind === 'climb') cast.dawn(true); break;
      default:
    }
    onEvent(e);
  }
  function tutNext() { tut.step++; onEvent({ type: 'tut', step: tut.step }); if (tut.step >= 4) tut.on = false; }

  // ---------- camera ----------
  const lookAt = new THREE.Vector3(), camO = { assist: true, manual: 9, target: null, aspect: 1.7, reduced, dtOk: true };
  const hand = { on: false, k: 0, s: 1, d: 4, f: 60, p: new THREE.Vector3(), q: new THREE.Quaternion(), t: new THREE.Quaternion() };
  function updateCamera(dt, hx, hy, hz) {
    const pl = S.pl, L = sim.city.landmark;
    if (phase === 'title') { // low and close, drifting a little
      const w = camera.aspect < 1 ? 1 : 0, a = Math.atan2(L.x - hx, L.z - hz), d = 4.6 + w * 3.2, o = Math.sin(clock * 0.13) * (reduced ? 0 : 0.12);
      const px = hx - Math.sin(a + 0.55 + o) * d, pz = hz - Math.cos(a + 0.55 + o) * d, py = hy + 0.55 + Math.sin(clock * 0.17) * 0.15;
      camera.position.set(px, py, pz);
      const rx = Math.cos(a), rz = -Math.sin(a); // frame right of the menu on wide screens, above it on tall ones
      lookAt.set(hx + Math.sin(a) * 6 + rx * (w ? 2.7 : 4.4), hy + (w ? -2.4 : 1.2), hz + Math.cos(a) * 6 + rz * (w ? 2.7 : 4.4));
      camera.lookAt(lookAt);
      if (Math.abs(camera.fov - 52) > 0.05) { camera.fov = 52; camera.updateProjectionMatrix(); }
      return;
    }
    camO.assist = settings.assist && !botOn; camO.manual = clock - inp.lastLook; camO.aspect = camera.aspect;
    camO.target = S.run && !S.run.done && phase === 'run' ? sim.target() : null;
    if (botOn) cam.yaw += wrap(sim.input.yaw - cam.yaw) * Math.min(1, dt * 5);
    const at = (phase === 'outro' || phase === 'results') && S.run ? sim.runs[S.run.idx].rings.at(-1) : null;
    if (at && at.person && pl.mode === MODE.GROUND && Math.hypot(at.x - hx, at.z - hz) < 5) { // the handover: both of them, side on, clear of the card
      const mx = (hx + at.x) / 2, mz = (hz + at.z) / 2, dl = Math.hypot(at.x - hx, at.z - hz) || 1, ux = (at.x - hx) / dl, uz = (at.z - hz) / dl, wide = camera.aspect > 1, D = wide ? 4.6 : 6.4;
      if (!hand.on) { let bestF = -1; for (const sg of [1, -1]) { const rx = uz * sg, rz = -ux * sg, f = sweep(sim.city, mx, hy + 0.9, mz, rx * 0.96 - ux * 0.28, 0.08, rz * 0.96 - uz * 0.28, D, 0.4); if (f > bestF + 0.3) { bestF = f; hand.s = sg; hand.d = f; } } hand.on = true; hand.k = 0; hand.p.copy(camera.position); hand.q.copy(camera.quaternion); hand.f = camera.fov; }
      hand.k = Math.min(1, hand.k + dt / (reduced ? 0.01 : 1.1)); const e = hand.k * hand.k * (3 - 2 * hand.k), sg = hand.s, bx = uz * sg * 0.96 - ux * 0.28, bz = -ux * sg * 0.96 - uz * 0.28, px = mx + bx * hand.d, pz = mz + bz * hand.d;
      camera.position.set(px, hy + 1.05, pz); const rx = bz, rz = -bx; // screen right
      lookAt.set(mx - rx * (wide ? 1.7 : 0), hy + (wide ? 0.75 : -1.5), mz - rz * (wide ? 1.7 : 0)); camera.lookAt(lookAt);
      camera.position.lerpVectors(hand.p, camera.position, e); hand.t.copy(camera.quaternion); camera.quaternion.slerpQuaternions(hand.q, hand.t, e);
      camera.fov = hand.f + (50 - hand.f) * e; camera.updateProjectionMatrix(); cam.near = false; return;
    }
    hand.on = false;
    if (phase === 'outro' || phase === 'results') { cam.yaw += dt * (reduced ? 0.05 : 0.22); cam.pitch += (-0.1 - cam.pitch) * Math.min(1, dt); camO.manual = 0; }
    const yaw0 = cam.yaw, pit0 = cam.pitch;
    if (introT > 0) { // come round from the front
      introT = Math.max(0, introT - dt); const k = introT / 1.7, e = k * k * (3 - 2 * k);
      cam.yaw = yaw0 + e * 2.5; cam.pitch = pit0 * (1 - e) - 0.02 * e; camO.manual = 0;
      if (S.run && S.run.started) introT = Math.min(introT, 0.6);
    }
    stepCam(sim.city, cam, pl, hx, hy, hz, dt, camO);
    if (camO.manual === 0 && phase === 'run') { cam.yaw = yaw0; cam.pitch = pit0; }
    let sx = 0, sy = 0;
    if (cam.shake > 0) { cam.shake -= dt; const a = cam.shake * 0.7; sx = Math.sin(clock * 83) * a; sy = Math.sin(clock * 97 + 1) * a; }
    camera.position.set(cam.x + sx, cam.y + sy, cam.z);
    const lift = camera.aspect < 1 ? -1.0 * (1 - camera.aspect) - 0.15 : 0.12;
    lookAt.set(camera.position.x + cam.fx * 6, camera.position.y + cam.fy * 6 + lift, camera.position.z + cam.fz * 6);
    camera.lookAt(lookAt);
    camera.rotateZ(cam.roll);
    const fov = photo ? photoFov : cam.fov;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }

  // ---------- one fixed step ----------
  function simStep() {
    if (phase === 'title') { idleInput(); }
    else if (phase === 'outro' || phase === 'results') { // walk the last metres to whoever is waiting
      idleInput(); const q = S.run && sim.runs[S.run.idx].rings.at(-1), pl = S.pl;
      if (q && q.person) { const dx = q.x - pl.x, dz = q.z - pl.z, d = Math.hypot(dx, dz); if (d > 1.9) { const I = sim.input; I.yaw = Math.atan2(-dx, -dz); I.my = d > 5 ? 1 : 0.45; if (pl.mode === MODE.AIR && d > 3) I.my = 1; } else if (pl.mode === MODE.GROUND) { pl.vx *= 0.8; pl.vz *= 0.8; pl.zBox = -1; const k = Math.min(1, STEP * 5), w = d > 0.3 ? 1 / d : 0; if (d < 1.5 && w) { pl.x += (q.x - dx * w * 1.7 - pl.x) * k; pl.z += (q.z - dz * w * 1.7 - pl.z) * k; } pl.yaw += wrap(Math.atan2(dx, dz) - pl.yaw) * k; } }
    } else if (botOn) { if (S.run) botStep(bot, sim, sim.input, STEP); } else composeInput();
    sim.step();
    for (let k = 0; k < S.events.length; k++) handle(S.events[k]);
    S.events.length = 0;
    if (tut.on) { tut.t += STEP; if (tut.step === 0 && S.pl.mode === MODE.SWING && S.pl.lineT > 0.45) tutNext(); }
    if (phase === 'outro') { outroT += STEP; if (outroT > 1.5) { phase = 'results'; onEvent({ type: 'results' }); } }
  }
  function idleInput() { Object.assign(sim.input, { mx: 0, my: 0, swing: false, dash: false, zip: false, dive: false, yaw: cam.yaw, pitch: 0 }); }

  // ---------- render one frame ----------
  const handPos = new THREE.Vector3(), aimPos = new THREE.Vector3(), zipPos = new THREE.Vector3(), lineAnchor = new THREE.Vector3(), route = [];
  const gp = { mode: 0, vx: 0, vy: 0, vz: 0, yaw: 0, ax: 0, ay: 0, az: 0, L: 30, x: 0, y: 0, z: 0, hand: 1, side: 1, rollT: 0, landT: 9, dashT: 9, releaseT: 9, kickT: 9, vaultT: 9, dive: false, pull: 0, flip: 0, gait: 0, impact: 0, wnx: 0, wnz: 1, zx: 0, zy: 0, zz: 0, zBox: -1, roof: -2 };
  let hudT = 0, rainNow = 0;
  function draw(dt, alpha, camDone = false) {
    const pl = S.pl;
    const x = pl.px + (pl.x - pl.px) * alpha, y = pl.py + (pl.y - pl.py) * alpha, z = pl.pz + (pl.z - pl.pz) * alpha;
    const t = S.t;
    shared.uTime.value = t;
    // weather and light: the storm wears itself out as you climb, and the sun comes up
    const run = S.run, r = run ? sim.runs[run.idx] : null;
    let rain = 0;
    if (r && r.rain && phase !== 'title') { const want = run.done ? 1 : Math.max(0, Math.min(1, (run.next / (r.rings.length - 1) - 0.62) / 0.38)); dawnK += (want - dawnK) * Math.min(1, dt * 0.5); setHour('storm', 'dawn', dawnK); rain = Math.max(0, 1 - dawnK * 1.7); }
    rainNow = rain;
    if (!camDone) updateCamera(dt, x, y, z);
    shared.uCamPos.value.copy(camera.position);
    pl.given = !!(S.run && S.run.done && hand.on && hand.k > 0.35);
    hero.update(pl, x, y, z, t, dt);
    hero.setVisible(!(cam.near && phase !== 'title') && !photo);
    hero.handWorld(pl.mode === MODE.ZIP ? 1 : pl.hand, handPos);
    // ghost of the best run
    let gOn = false;
    if (ghostFrames && phase === 'run' && run && run.started) {
      const f = run.t * 10, i = Math.floor(f), k = f - i, G = ghostFrames, m = G.length / 5;
      if (i + 1 < m) {
        const a = i * 5, b = a + 5;
        gp.x = (G[a] + (G[b] - G[a]) * k) / 10; gp.y = (G[a + 1] + (G[b + 1] - G[a + 1]) * k) / 10; gp.z = (G[a + 2] + (G[b + 2] - G[a + 2]) * k) / 10;
        gp.mode = G[a + 4]; gp.vx = G[b] - G[a]; gp.vy = G[b + 1] - G[a + 1]; gp.vz = G[b + 2] - G[a + 2]; gp.yaw = G[a + 3] / 100; gp.gait += Math.hypot(gp.vx, gp.vz) * dt;
        gp.ax = gp.zx = gp.x + gp.vx * 0.4; gp.ay = gp.zy = gp.y + 30; gp.az = gp.zz = gp.z + gp.vz * 0.4;
        gOn = Math.hypot(gp.x - x, gp.y - y, gp.z - z) > 3;
        if (gOn) ghost.update(gp, gp.x, gp.y, gp.z, t, dt);
      }
    }
    ghost.setVisible(gOn);
    cast.update({ run: phase === 'title' ? null : run, r, t, x, y, z, given: pl.given });
    // reticles (only while you could use them)
    const playing = (phase === 'run' || phase === 'free') && !photo;
    const A = sim.city.anchors, PR = sim.city.perches;
    const showAim = playing && pl.aim >= 0 && pl.mode !== MODE.SWING && pl.mode !== MODE.ZIP;
    if (showAim) aimPos.set(A[pl.aim * 4], A[pl.aim * 4 + 1], A[pl.aim * 4 + 2]);
    const showZip = playing && pl.zipAim >= 0 && pl.mode !== MODE.ZIP && phase === 'free';
    if (showZip) zipPos.set(PR[pl.zipAim * 4], PR[pl.zipAim * 4 + 1] + 1.2, PR[pl.zipAim * 4 + 2]);
    if (pl.mode === MODE.SWING) lineAnchor.set(pl.lx, pl.ly, pl.lz); else if (pl.mode === MODE.ZIP) lineAnchor.set(pl.zx, pl.zy, pl.zz);
    route.length = 0;
    if (run && !run.done && phase === 'run') {
      const q = sim.target();
      if (run.kind === 'seek') { if (q) { q.loose = q.found = true; route.push(q); } }
      else if (run.kind === 'balloon') { /* the carp is its own marker */ }
      else if (q) { route.push(q); for (let k = 1; k < 4 && !q.dynamic; k++) { const w = r.rings[run.next + k]; if (!w || w.dynamic) break; route.push(w); } q.loose = !!q.dynamic; }
    }
    const sp = Math.hypot(pl.vx, pl.vy, pl.vz), cueOn = playing && perfectWindow(pl);
    fx.update({ cue: !reduced && cueOn, cueStatic: reduced && cueOn, camera, dt, t, pl, handPos, aimPos: showAim ? aimPos : null, zipPos: showZip ? zipPos : null, route: route.length ? route : null, cranesHidden: phase === 'free' ? S.cranes : true, roofY: roofBelow(sim.city, x, z, y), speed: sp, hx: x, hy: y, hz: z, rain, wind: S.wind, lineAnchor: pl.mode === MODE.SWING || pl.mode === MODE.ZIP ? lineAnchor : null });
    cityView.update(t);
    post.uniforms.uTime.value = t;
    post.uniforms.uFrame.value = Math.floor(clock * 12);
    post.uniforms.uSpeed.value = reduced || photo ? 0 : Math.max(0, Math.min(1, (sp - 36) / 26));
    renderer.info.reset();
    post.render(scene, camera);
    // HUD at ~30 Hz
    hudT -= dt;
    if (hudT <= 0) { hudT = 1 / 30; onHud(hudData(sp)); }
  }
  const proj = new THREE.Vector3(), hud = {};
  function hudData(sp) {
    const pl = S.pl, d = hud, run = S.run;
    d.phase = phase; d.speed = sp; d.dash = pl.dash; d.chain = S.style.chain; d.cranes = S.craneCount; d.totalCranes = sim.cranes.length; d.tut = tut.on ? tut.step : -1; d.zipGoal = pl.zipAim === -2;
    d.noLine = (phase === 'run' || phase === 'free') && pl.mode === MODE.AIR && pl.aim < 0 && pl.airT > 0.6 && pl.y > 6; d.dist = null; d.kind = null; d.t = null;
    if (run) {
      d.kind = run.kind; d.t = run.t; d.ring = run.next; d.rings = run.total; d.started = run.started; d.heat = run.heat; d.hp = run.hp; d.lead = run.rival ? run.rival.lead : 0; d.near = run.near;
      const q = !run.done && phase === 'run' ? sim.target() : null;
      if (q) {
        d.dist = Math.hypot(q.x - pl.x, q.y - pl.y, q.z - pl.z); d.person = !!q.person;
        proj.set(q.x, q.y, q.z).project(camera);
        const behind = proj.z > 1; let sx = proj.x, sy = proj.y; if (behind) { sx = -sx; sy = -sy; }
        d.on = !behind && Math.abs(sx) < 0.92 && Math.abs(sy) < 0.88; d.sx = sx; d.sy = sy;
        d.rr = 5 / Math.max(1, d.dist * Math.tan((camera.fov * Math.PI) / 360)); d.ang = Math.atan2(sy, sx);
      }
    }
    return d;
  }

  // ---------- photographs ----------
  function sightInFrame() { // which thing worth keeping is in the middle of the frame, near enough and not behind a wall?
    let best = null, bd = 0.62;
    for (const s of sim.sights) {
      const pts = s.any === 'jib' ? sim.city.jibs.map((j) => ({ x: j.x, y: j.y, z: j.z })) : s.any === 'chimney' ? sim.city.boxes.filter((b) => b.kind === 10).map((b) => ({ x: (b.x0 + b.x1) / 2, y: b.y1 - 4, z: (b.z0 + b.z1) / 2 })) : s.moving === 'train' ? sim.city.dyn.map((b) => ({ x: (b.x0 + b.x1) / 2, y: b.y1, z: Math.max(b.z0, Math.min(b.z1, camera.position.z)) })) : s.moving === 'whale' ? [whaleAt(S.t, {})] : [s];
      for (const p of pts) {
        const d = Math.hypot(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z); if (d > s.r) continue;
        proj.set(p.x, p.y, p.z).project(camera); if (proj.z > 1) continue; const e = Math.hypot(proj.x, proj.y); if (e > bd) continue;
        const k = Math.max(0, 1 - 9 / d); // stop short of the thing itself
        if (!segmentClear(sim.city, camera.position.x, camera.position.y, camera.position.z, camera.position.x + (p.x - camera.position.x) * k, camera.position.y + (p.y - camera.position.y) * k, camera.position.z + (p.z - camera.position.z) * k, 0.05)) continue;
        best = s; bd = e;
      }
    }
    return best;
  }
  function snap() {
    draw(0, 1);
    const w = renderer.domElement.width, h = renderer.domElement.height, c = document.createElement('canvas'), W = 1200, H = Math.round((W * 2) / 3);
    c.width = W + 80; c.height = H + 170;
    const g = c.getContext('2d'); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, c.width, c.height);
    const k = Math.max(W / w, H / h); g.save(); g.beginPath(); g.rect(40, 40, W, H); g.clip(); g.drawImage(renderer.domElement, 40 + (W - w * k) / 2, 40 + (H - h * k) / 2, w * k, h * k); g.restore();
    const s = sightInFrame();
    g.fillStyle = '#2a1a3a'; g.font = '700 40px "Rajdhani", sans-serif'; g.fillText(s ? s.name : 'Somewhere over the roofs', 44, H + 112);
    g.fillStyle = '#e8263f'; g.font = '900 54px "Noto Sans JP", sans-serif'; g.textAlign = 'right'; g.fillText('糸', W + 36, H + 118);
    audio.sfx('shutter');
    return { url: c.toDataURL('image/jpeg', 0.9), sight: s ? s.id : null, name: s ? s.name : null };
  }

  // ---------- loop ----------
  let raf = 0, last = 0, running = false;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (lost || !canvas.clientWidth || !canvas.clientHeight) return;
    const real = Math.min(0.1, Math.max(0, (now - last) / 1000 || 0));
    last = now;
    clock += real;
    // governor: watch the real frame time, scale resolution in steps
    ema += (real * 1000 - ema) * 0.05;
    if (settings.quality === 'auto') {
      if (ema > 22) { lagT += real; fastT = 0; } else if (ema < 14) { fastT += real; lagT = 0; } else { lagT = Math.max(0, lagT - real); fastT = Math.max(0, fastT - real); }
      if (lagT > 2 && scale > 0.55) { scale = Math.max(0.55, scale * 0.85); lagT = 0; resize(); }
      if (fastT > 6 && scale < 1) { scale = Math.min(1, scale * 1.1); fastT = 0; resize(); }
    }
    pollPad(real);
    const slow = photo ? 0.05 : slowT > 0 ? 0.3 : 1;
    if (slowT > 0 && !paused) slowT -= real;
    if (!paused) {
      acc += real * slow;
      let n = 0;
      while (acc >= STEP && n < 12) { simStep(); acc -= STEP; n++; }
      if (n === 12) acc = 0;
    }
    audio.update(Math.hypot(S.pl.vx, S.pl.vy, S.pl.vz), S.pl.mode === MODE.SWING ? Math.min(1, Math.hypot(S.pl.vx, S.pl.vy, S.pl.vz) / 45) : 0, !paused && phase !== 'title', real, paused ? 0 : rainNow);
    draw(paused ? 0 : real * (photo ? 0.05 : slow), Math.min(1, acc / STEP));
  }
  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function onVis() { if (document.hidden) { if ((phase === 'run' || phase === 'free') && !paused) onEvent({ type: 'escape', hidden: true }); audio.suspend(); } else audio.resume(); }
  document.addEventListener('visibilitychange', onVis);

  begin('title');
  start();

  const engine = {
    sim, S, camera, renderer, scene,
    get phase() { return phase; },
    get paused() { return paused; },
    begin, restart,
    pause(on) {
      paused = on;
      keys.clear(); inp.mouseL = false;
      if (on && document.pointerLockElement === canvas) document.exitPointerLock?.();
    },
    setSettings(s) {
      const q0 = qName;
      settings = { ...settings, ...s };
      audio.setSound(settings.sound); audio.setMusic(settings.music);
      qName = resolveQuality(settings.quality);
      if (q0 !== qName || s.quality) { scale = 1; resize(); }
    },
    get settings() { return settings; },
    audioStart: audioKick,
    sfx: (k) => audio.sfx(k),
    touch: {
      stick(x, y) { inp.stickX = x; inp.stickY = y; },
      look(dx, dy) { look(dx, dy, 0.005); },
      button(name, down) { inp.touch[name] = down; if (down) { audioKick(); if (name in latch) latch[name] = true; } },
    },
    tutorial: tut,
    setGhosts(g) { opts.ghosts = g; },
    setStory(o) { Object.assign(opts, o); }, // { coach, finished }
    nextHour,
    get hour() { return hourName; },
    photo(on) { photo = !!on && phase === 'free'; photoFov = 52; keys.clear(); inp.mouseL = false; },
    zoom(k) { photoFov = Math.max(18, Math.min(75, photoFov + k)); },
    snap,
    // ---- test hook ----
    advance(sec) {
      const n = Math.round(sec / STEP);
      for (let k = 0; k < n; k++) { if (!paused) simStep(); clock += STEP; const pl = S.pl; updateCamera(STEP, pl.x, pl.y, pl.z); hero.update(pl, pl.x, pl.y, pl.z, S.t, STEP); }
      acc = 0;
      draw(STEP, 1, true);
      return engine.state();
    },
    bot(on) { botOn = !!on; Object.assign(bot, createBot()); },
    look: (yaw, pitch) => { cam.yaw = yaw; if (pitch !== undefined) cam.pitch = pitch; inp.lastLook = clock; },
    state() {
      const pl = S.pl;
      return { phase, paused, t: S.t, mode: ['air', 'swing', 'wall', 'ground', 'zip'][pl.mode], pos: [pl.x, pl.y, pl.z], vel: [pl.vx, pl.vy, pl.vz], speed: Math.hypot(pl.vx, pl.vy, pl.vz), aim: pl.aim, zipAim: pl.zipAim, dash: pl.dash, run: S.run ? { idx: S.run.idx, t: S.run.t, next: S.run.next, done: S.run.done, rings: S.run.total, v: S.run.v } : null, chain: S.style.chain, cranes: S.craneCount, tut: tut.step, quality: qName, scale, fps: Math.round(1000 / ema) };
    },
    stats() { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, pixels: Math.round(post.rt.width * post.rt.height) }; },
    dispose() {
      stop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey);
      canvas.removeEventListener('mousedown', onMouseDown); window.removeEventListener('mouseup', onMouseUp); window.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('contextmenu', onCtx); window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('webglcontextlost', onLost);
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      fx.dispose(); cast.dispose(); ghost.dispose(); hero.dispose(); cityView.dispose(); post.dispose();
      sky.geometry.dispose(); sky.material.dispose();
      audio.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
    },
  };
  return engine;
}
