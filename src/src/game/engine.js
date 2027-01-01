// REDLINE engine: binds the simulation, the WebGL world, post-processing, audio and input.
//   createRedline(canvas, { mode: 'attract' | 'play', view, config, lite, reducedMotion, onTick, onEvent })
import { dance } from './eq.js';
import * as THREE from 'three';
import { createSim, STEP } from './sim.js';
import { createPace } from './pace.js';
import { createGovernor, createSecondLook } from './govern.js';
import { createWorld } from './render/world.js';
import { shapes } from './render/vehicles.js';
import { ask, leave, slices, waited } from './render/shop.js';
import { seats } from './render/seats.js';
import { createPlace } from './render/place.js';
import { createPost } from './render/post.js';
import { tint } from './render/grade.js';
import { createLadder, LADDER } from './render/ladder.js';
import { keep as keepPrices, known } from './render/prices.js';
import { U } from './render/lib.js';
import { createWarm, sendEarly } from './render/warm.js';
import { OPEN, opens } from './render/open.js';
import { createPalette } from './render/palette.js';
import { hold as holdShaders, letGo as letShaders } from './render/hold.js';
import { raced, planOf } from './track/routes.js';
import { createAudio } from './audio.js';
import { dockOf } from './render/dock.js';
import { wrap, sample, paths, useMap, sketch, map, mapOf, mapId, ways, HOME, SCENE } from './track/circuit.js';
import { policeHud } from './police.js';
import { reading, createCues, earshot, KNOCK } from './fight-hud.js';
import { sag, createTakes, solid, TAKE } from './takedown.js';
import { CAPTAIN } from './radio.js';
import { CUES, SKIP, STAMP, report } from './busted.js';
import { kindOf } from './card.js';
import { createPoliceAudio, listen } from './police-audio.js';
import { createHearing } from './motor/hearing.js';
import { createPassing } from './passing.js';
import { DEFAULT_CONFIG, QUALITY, LEAST, MODES, resolveQuality, isPhone } from './config.js';
import * as CONFIG from './config.js';
import { who, lasts } from './opening.js';
import { rim, shutter, streak } from './render/lens.js';
import { enters } from './entry.js';
import { arrive as heardOf } from './arrive.js';
import { gearsOf } from './physics.js';
import { stick, steady } from './hands.js';
import { lightOf, settingsFor, LIGHTS, RIDERS, FIRST, RIDE } from './light.js';
import { HIT, wayEnds } from './render/field/switch.js';
import { AIR, humOf, rideOf, cityOf, createLightCues } from './light-audio.js';
import { createTurn, TAPS, HIT_ALONE } from './turn-audio.js';
import { until } from './render/field/ends.js';
import { OUT } from './light.js';
import { ROW, comesOn } from './render/field/row.js';
import { createWayOut, arrivesOn } from './way-out.js';

/** #/play?light=tokyo (and &rider=red, one of the six): the page goes straight into that race of light. For trying it out: nothing on the page leads there, and nothing of it is kept */
export function askedFor(address = globalThis.location?.hash || '') { const q = new URLSearchParams(address.split('?')[1] || ''), id = q.get('light'), r = LIGHTS.find((l) => l.map === id); return r ? { id: r.id, map: r.map, rider: q.get('rider') === FIRST.id || RIDERS.some((c) => c.id === q.get('rider')) ? q.get('rider') : null, hard: q.get('hard') === '1' || (q.get('open') === '1' ? false : 'glitch') } : null; }
/** the same address once that race is over: what asked for it is gone, what opens everything stays */
export function askedOut(address) { const [at, rest = ''] = address.split('?'), q = new URLSearchParams(rest); if (!q.has('light')) return address; for (const k of ['light', 'rider', 'hard']) q.delete(k); if (q.get('open') === '1') q.delete('open'); return at + (`${q}` ? `?${q}` : ''); }

/** the ride home of a race of light looks like a free drive and is none: the gates, garages, zones and cameras of the city have nothing to say on it, and nothing of it is written down */
export const DUMB = new Set(['race-found', 'zone', 'camera', 'out', 'gate', 'garage', 'casefile', 'arrive', 'duel-offer', 'duel-on', 'duel-off', 'duel-home', 'duel-end']);
const RODE = 5.2, STOOD = 1.1, GONE = 0.8 /* his last life: he is not built again, the street is empty for so long */; // a race of light is over: seconds a winner rides on, seconds a loser stands before the numbers come
let audioSingleton = null;
export const getAudio = () => (audioSingleton ||= createAudio());

export const CAMS = ['chase', 'cockpit', 'bonnet', 'far'];
export function webglAvailable() {
  try { return !!(window.WebGL2RenderingContext && document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' })); } catch { return false; }
}
// The first thing anybody sees gets a sharp picture: a full pixel for every point on a laptop, and it climbs from there if the machine is quick.
const HERO = isPhone() ? { ...QUALITY.low, pixels: 0.95e6, samples: 4, bloom: 0.3, reach: 620 } : { ...QUALITY.balanced, pixels: 1.6e6, bloom: 0.35, mirror: 0.35, reach: 800 };
const LETTERS = [['900 60px "Noto Sans JP"', '居酒屋酒祭珈琲'], ['700 34px "Noto Sans JP"', '東京鈴鹿凧湾狐'], ['700 60px Rajdhani', 'A']];
const HERO_LIGHT = { ...QUALITY.low, pixels: 0.42e6, bloom: 0.3, reach: 620 }; // what a machine that cannot hold it gets instead
const SHARP = 3.0, SHARP_HERO = 1.4; // times the pixel budget a quick machine may climb to. Behind the words on the home page there is less to gain
const EVERY = { hero: 1000 / 30, watch: 1000 / 60 }; // a backdrop is drawn 30 times a second, a drive nobody steers 60, whatever the screen can do

const nextFrame = () => new Promise((r) => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r, 0); }); }), pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
const mark = (n) => performance.mark?.(`redline ${n}`); // for whoever measures the start
const breathe = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
/**
 * The same, and the page stays alive meanwhile. The city is laid a slice at a time, the shaders are built side by side, and the promise is kept
 * when the first picture can be drawn without a wait. onStep(0..1) hears how far it is; alive() false = nobody is waiting any more
.
 * Two ways to be a lighter guest (a page with other work to do): opts.gentle = one short slice of work per frame of the screen instead of one
 * after another, opts.when = a promise: the city is laid, but the graphics card is not touched before it is kept
 */
export async function openRedline(canvas, opts = {}, { onStep = () => {}, alive = () => true, rest = null } = {}) { // rest: the pause between two slices, for a page that comes first
  const lite = !!opts.lite, goes = lite ? null : askedFor(), cfg = { ...DEFAULT_CONFIG, ...(opts.config || {}), ...(goes && { map: goes.map }) }, slice = opts.gentle ? 8 : lite ? 7 : 14, turn = opts.gentle ? nextFrame : breathe; await turn();
  const garage = opts.view === 'showroom' && !lite, lean = !!opts.lean, grade = lean ? 'low' : cfg.quality; // garage: the card is asked only for what stands in its first picture. lean: the card has let go of the picture before (lost.js)
  let renderer = opts.when ? null : createRenderer(canvas), early = renderer && !garage && sendEarly(renderer), palette = renderer && createPalette(renderer, cfg.map, garage), lastly = 0; // no WebGL: it says so here, before any work is done
  for (const [f, t] of LETTERS) document.fonts?.load?.(f, t).catch(() => {}); // asked for before the first sign is painted, or every sheet of signs is painted and handed over twice
  const drives = !lite && !opts.watch; if (drives) seats(); // the cabins, fetched meanwhile (seats.js)
  const mine = CONFIG.CARS[cfg.car] ? cfg.car : 'wedge'; ask('car', mine, 1, false); // made next door while the city is laid (shop.js)
  useMap(cfg.map); const place = createPlace(mapId, lite, grade), quit = () => { place.free(); if (renderer) letGo(renderer); return null; }; let n = 0;
  while (!place.some(slice, garage)) { if (!alive()) return quit(); palette?.next(); onStep(0.7 * (1 - Math.exp(-(n += 1) / (lite ? 90 : 60)))); if (early && performance.now() - lastly > 90) { early(place.root); lastly = performance.now(); } await (place.idle ? pause(4) : (rest || turn)()); }
  mark('laid'); if (opts.when) await opts.when; if (!alive()) return quit();
  renderer ||= createRenderer(canvas); if (!garage) (early || sendEarly(renderer))(place.root); onStep(0.72); await turn();
  for (const car = slices(shapes(mine, 1)); !car(slice);) { await (waited() ? pause(4) : turn()); if (!alive()) return quit(); } // your car, a panel at a time: the world finds it ready
  if (drives) await Promise.race([seats(), pause(4000)]); if (!alive()) return quit(); // the seat: here long since, unless the line is slow. Then it comes later
  const g = createRedline(canvas, { ...opts, place, renderer, palette }); onStep(0.8); await turn();
  if (!(await g.prepare({ alive, turn, onStep: (v) => onStep(0.8 + 0.2 * v) }))) { g.destroy(); return null; }
  g.open(); mark('open'); onStep(1); return g;
}

/** the graphics card, asked for by its strong side. Colour and tone are the last pass's work */
function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, depth: true });
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false;
  renderer.debug.checkShaderErrors = /^(localhost|127\.0\.0\.1)$/.test(location.hostname); // asking costs a wait for every shader: only where it is worked on
  return renderer;
}
/** and given back at once, not when the browser gets round to it: the next page wants the card for itself */
const letGo = (renderer) => { renderer.dispose(); renderer.forceContextLoss(); };
const cardName = (gl) => { try { const x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { return ''; } };
/** has the card done what it was given? The page can ask that without waiting, so work is handed over no faster than it is taken */
function createFence(gl) { let f = null; return { set() { if (f) gl.deleteSync(f); f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }, passed() { if (!f) return true; if (gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED) return false; gl.deleteSync(f); f = null; return true; } }; }
/** how long the card itself works on a picture. Asked a few frames later, so nobody waits for the answer */
function createClock(gl) {
  const x = gl.getExtension('EXT_disjoint_timer_query_webgl2'), free = [], busy = []; let on = null; if (!x) return { off: true, begin() {}, end() {}, read: () => null };
  const names = new Map(); let name = null;
  return {
    /** what the last answer belongs to: the name begin() was given */
    get name() { return name; },
    begin(what = null) { if (busy.length > 3) return; on = free.pop() || gl.createQuery(); names.set(on, what); gl.beginQuery(x.TIME_ELAPSED_EXT, on); },
    end() { if (on) { gl.endQuery(x.TIME_ELAPSED_EXT); busy.push(on); on = null; } },
    read() { if (!busy.length || !gl.getQueryParameter(busy[0], gl.QUERY_RESULT_AVAILABLE)) return null; const q = busy.shift(), t = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; free.push(q); name = names.get(q); return gl.getParameter(x.GPU_DISJOINT_EXT) || !(t > 0) ? null : t; },
  };
}

/** where everything stands, worked out for what can be seen. What is hidden is left alone, and remembers that it is owed */
function settlePlaces(o, moved = false) {
  if (!o.visible) { if (moved) o.matrixWorldNeedsUpdate = true; return; }
  if (o.matrixAutoUpdate) o.updateMatrix(); const all = moved || o.matrixWorldNeedsUpdate, c = o.children;
  if (all) { if (o.matrixWorldAutoUpdate) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); } o.matrixWorldNeedsUpdate = false; }
  for (let i = 0; i < c.length; i++) settlePlaces(c[i], all);
}

export function createRedline(canvas, opts = {}) {
  const onTick = opts.onTick || (() => {}), onEvent = opts.onEvent || (() => {});
  const lite = !!opts.lite, reduced = !!opts.reducedMotion;
  let goes = lite ? null : askedFor(), ours = null, wished = null; // goes: the race of light the address asks for. Once: back in the garage it is over, and the page has its own settings again (ours, as it gave them last). wished: the map the page thinks it is on
  /** a race of light has a machine, a sky and a road of its own, whatever else is picked. The settings themselves know nothing of it */
  const settled = (c) => { if (goes) { ours = c; wished = c.map; c = { ...c, ...settingsFor(goes.id, goes.rider, goes.hard) }; } return lightOf(c) ? { ...c, ...settingsFor(c.route, c.light, c.hard) } : c; };
  let cfg = settled({ ...DEFAULT_CONFIG, ...(opts.config || {}) });
  if (reduced) cfg.effects = 'reduced';

  const renderer = opts.renderer || createRenderer(canvas);
  let lost = false, gone = false; // if the GPU driver resets, tell the shell so it can rebuild instead of leaving a dead black canvas
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; if (!gone) onEvent({ type: 'context-lost' }); });
  // a real graphics card starts at full sharpness, the small one in a laptop a little under a pixel for every point: both are measured, and find their own level within a second
  const named = cardName(renderer.getContext()), card = kindOf(named), clock = createClock(renderer.getContext()), fence = createFence(renderer.getContext());

  const audio = lite ? null : getAudio(), radio = audio && createPoliceAudio(() => audio.bus());
  useMap(cfg.map); // before anything is measured or built: sim and world both read the map in use
  const pace = createPace(STEP);
  const sim = createSim({ mode: opts.mode || 'attract', home: lite, config: cfg, onEvent: handle });
  let world = createWorld(renderer, cfg, { lite, watch: !!opts.watch, place: opts.place }), shut = !!opts.place; // shut: nothing is drawn until the shaders are there
  if (opts.view !== 'showroom') world.all(); // no menu to make the other cars behind: all of them now, before the shaders are counted

  // ---- resolution: device ratio capped by a pixel budget, then nudged to hold the frame rate
  let lean = !!opts.lean; const graded = () => (lean ? 'low' : resolveQuality(cfg.quality)); // lean: the card has let go of the picture once already. LOW and the plain shaders, until somebody asks for more by hand
  let least = false, effective = graded(); const self = () => lite || cfg.quality === 'auto', first = () => (!self() || isPhone() ? 1 : card === 'strong' ? Math.sqrt(lite ? SHARP_HERO : SHARP) : card === 'small' ? 0.9 : 1), limits = () => ({ top: self() ? Math.sqrt(isPhone() ? 1.6 : lite ? SHARP_HERO : SHARP) : 1, scale: first(), budget: lite ? 10 : 13, keep: !lite && cfg.quality === 'high', strong: card === 'strong', canLow: lite ? +(self() && hero !== HERO_LIGHT) : effective !== 'low' ? (self() ? 2 : 0) : +!least }); // the home page is a backdrop: it leaves the card time for the page itself
  let hero = HERO; const ladder = createLadder({ strong: card === 'strong', phone: isPhone(), lite, quality: effective }), G = createGovernor({ ...limits(), ladder }), second = createSecondLook(), fell = () => !lite && self() && effective === 'low' && graded() !== 'low';
  /** AUTO had gone down to LOW and the card has had time to spare ever since: up again */
  const climb = () => { if (!fell() || !second.take()) return; least = false; effective = graded(); G.reset(limits()); ladder.reset({ quality: effective, now: true }); rebuild(); };
  const q = () => (lite ? hero : least ? LEAST : QUALITY[effective]);
  const page = { w: 1, h: 1 }, measure = () => { page.w = Math.max(1, canvas.clientWidth); page.h = Math.max(1, canvas.clientHeight); }; measure(); // asked only when it changes: the browser lays the whole page out to answer
  const plain = () => Math.sqrt(q().pixels / (page.w * page.h)), pixelRatio = () => Math.max(0.45, Math.min(window.devicePixelRatio || 1, plain() * G.scale));
  if (!lite && ladder.top) ladder.know(known(cardName(renderer.getContext()), page.w * page.h * pixelRatio() ** 2)); // measured here before, on the speed page
  const makePost = () => { dockOf(renderer).like(q().samples); return createPost(renderer, world.scene, world.camera, { samples: q().samples, bloom: q().bloom, cabin: () => world.cabin, rungs: ladder.top > 0, air: !lite && !isPhone() && !ladder.top, makes: !lite, movers: world.movers }); };
  const behind = () => [...post.effects(), ...(ladder.top ? [...world.sun.materials(), ...world.env.materials()] : [])], passes = (all) => [...post.materials(), ...(all ? behind() : [])]; // what hangs on no object, for warm.js. all: those of the effects too, when they are there already
  renderer.setPixelRatio(pixelRatio());
  world.applyQuality(q());
  let post = makePost();
  function resize() {
    measure(); const { w, h } = page, pr = pixelRatio();
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.setSize(w, h); world.resize(w, h); world.sizeMirror(w * pr, h * pr);
  }
  const ro = new ResizeObserver(() => { if (!canvas.clientWidth || !canvas.clientHeight) return; /* its page has just gone: a picture of no size cannot be drawn */ resize(); if (!running || paused || stands || laying) draw(0); }); // a new size empties the canvas: a picture that stands while the road is being laid is made again
  resize();
  const warm = createWarm(renderer, world.scene, world.camera); let stocked = false, turns = 0, picked = false, drag = 0, stands = false, looked = false, handed = 0, sown = 0, opened = 0, held = 0, extras = [], shelf = false, hurried = 0, ahead = 0, grown = 0, spent = 8; // grown: when the last of the city stood. spent: milliseconds of the last picture. hurried: when Drive was pressed. ahead: how far along the first stretch of the drive somebody has looked, see peek. stocked: every shader there is has been built. held: a map has changed under the car, and the picture waits for it
  /** before the first picture: its shaders side by side, its drawings and its houses piece by piece. Says false when nobody wants it any more */
  async function prepare({ alive = () => true, turn = breathe, onStep: tell = () => {} } = {}) {
    move(0); move(0); /* the second time the city knows where the lens is */ warm.pieces(lite ? 1048576 : 1.6e7); /* nothing moves behind the still picture, so the pieces may be big. On the home page other things move */ aim();
    const garage = opts.view === 'showroom' && !lite, mine = new Set(), t0 = performance.now(); let there = false, done = false, at = 0, sent = 0; // there: its drawings are across. at: when its shaders were. sent: a card that is busy with shaders takes its time to answer, but it can be handed more meanwhile
    // It does not open without the passes, your car, and what lies flat or all round it: the road, the ground, the water, the sky. For everything else something plain can stand in (plain.js)
    if (garage) { world.player().root.traverse((o) => mine.add(o)); for (const q of world.place.hideInMirror) q.traverse((o) => mine.add(o)); }
    warm.first([...passes(), ...(q().mirror ? [world.wipe] : [])], (o) => !garage || mine.has(o) || !!o.userData.road || (!o.frustumCulled && (o.material.depthTest !== false || o.renderOrder < -8 /* the sky */) && o.material.blending === THREE.NormalBlending));
    for (;;) {
      if (!alive()) return false; warm.settle(blind ? 1 : Infinity); warm.some(OPEN.hands); const t = performance.now() - t0; done = warm.part() === 1; if (done && !at) { mark('shaders'); at = t; each = t / Math.max(1, renderer.info.programs?.length || 1); }
      if (garage && t > OPEN.plain && !done) warm.standins(); if (opens({ t, there, done, at, passes: warm.passes(), core: warm.core(), garage })) break; tell(0.85 * warm.part() + (there ? 0.1 : 0));
      if (there) await pause(blind ? 0 : 8); else if (fence.passed() || performance.now() - sent > 40) { there = lite ? warm.ship(2.4e7, 30, true) : warm.drawings(80); fence.set(); sent = performance.now(); await turn(); } else await pause(4);
    }
    if (!there) { warm.pieces(Infinity); if (lite) warm.ship(Infinity, Infinity, true); else warm.drawings(Infinity); } if (!done) { warm.standins(); warm.standIn(true); } warm.pieces(); warm.also([...(q().mirror ? [] : [world.wipe]), ...post.seats()]); warm.effects(behind()); tell(1); return alive(); // out of patience: the rest at once, so that the first picture has no holes
  }
  // ---- the rich shaders, behind the picture (rich.js, warm.js lift). The effects stand at nought until what draws them is there, and then they fade in: first what is laid over the picture, then the sun and the relief
  const OVER = ['ao', 'rays', 'blur', 'beam'], UNDER = ['relief', 'shadow', 'night', 'skin', 'sky'], blind = !renderer.extensions.has('KHR_parallel_shader_compile'); let risen = 0, each = 999, fresh = 0; // fresh: until when a map counts as new. each: ms that a plain one took. risen: 0, 1 = the passes are rich, 2 = everything. blind: this browser cannot say whether a shader is ready, so asking for one is a wait: never in a drive, and only where the plain ones came quickly
  const hold = () => { if (ladder.top) ladder.hold(risen > 1 ? null : risen ? [...UNDER, 'rays'] : [...OVER, ...UNDER]); }; hold(); ladder.step(9); // at once: nobody has seen them yet, and a pass that is drawn before its shader is there stops the picture
  /** once a picture. all: now, whatever it takes, for whoever takes a picture by hand. True when there is nothing more to come */
  function rise(all = false) {
    if (lite || isPhone()) return true; /* they have one make of everything */ if (!all && (shut || laying || held || (menu() && hurried && running) || (blind && (sim.mode === 'play' || each > 60)))) return false;
    const n = warm.lift(all ? Infinity : menu() ? (warm.brisk < 150 ? 4 : 2) : warm.brisk < 400 ? 2 : 1, all ? Infinity : menu() ? 3 : 1.5, !ladder.top || (!stocked && !all)), was = risen; // before everything a drive may want has been asked for, only the last passes
   
    if (risen > 1 && warm.counts().poor && performance.now() < fresh) { risen = 1; hold(); } // another map has shaders of its own: the sun and the relief go, and come back when all of it has them
    else if (n > risen) { risen = ladder.top ? n : 0; hold(); if (was < 1 && risen) post.prime(); if (risen > 1) { mark('rich'); onEvent({ type: 'rich' }); } } return ladder.top ? risen > 1 && n > 1 : n > 0;
  }
  // ---- the drive that is about to start. Behind the garage somebody has already driven its first stretch: what the lens sees there is made ready first
  const AHEAD = [0, 30, 70, 120, 180, 260, 350, 'back'], START = {}; // back: what stands behind the grid, for the opening of a race
  /** where it starts: the place on the lap */
  function startOf() { if (MODES[cfg.mode]?.roam) return cfg.start?.s ?? HOME.s; const r = raced(cfg.mode, mapId, cfg.route), w = r && !r.full ? r : null, p = w && planOf(w); return p && !w.loop ? p.from : -12; }
  /** near things before far ones: near to the car, or in the garage to where the drive will start */
  function aim() { const S = sim.S, menu = fx.view === 'showroom' && !lite; const far = menu ? 0 : Math.abs(S.B?.V || 0) * 2.6; /* what is wanted in two and a half seconds */ if (S.pi && !menu) { warm.at(world.camera.position.x, world.camera.position.z, 0, 0, true, far); return; } sample(paths[0], menu ? startOf() : S.d, START); const k = !menu && S.B.V < -1 ? -1 : 1; warm.at(START.x, START.z, Math.sin(START.h) * k, -Math.cos(START.h) * k, !menu, far); }
  function peek() {
    const back = AHEAD[ahead] === 'back'; if (back && !MODES[cfg.mode]?.rivals) { ahead++; return; }
    const S = sim.S, was = { d: S.d, x: S.x, pi: S.pi, tunnel: S.tunnel }, v = fx.view, seat = fx.cam; let see = null; Object.assign(S, { d: startOf() + (back ? 0 : AHEAD[ahead]), x: 0, pi: 0, tunnel: false }); fx.view = 'chase'; fx.peek = true; if (back) { fx.back = true; fx.cam = 'chase'; } world.recut();
    try { world.update(sim, 0, fx); world.scene.updateMatrixWorld(); see = warm.view(); } finally { Object.assign(S, was); fx.view = v; fx.cam = seat; fx.back = fx.peek = false; world.recut(); world.update(sim, 0, fx); }
    warm.wish(see, ahead++ > 0);
  }
  /** behind every picture, a little: the start of the drive first, then the other cars, the shaders of everything that may still come, and the rest of the city.
   *  bytes and milliseconds a frame: a drive has little to spare, the garage more, and whoever has pressed Drive wants it now */
  const GIVE = { film: [6e5, 2], drive: [4.5e5, 2], grid: [1.6e6, 4], menu: [3.2e6, 5], sixty: [5e6, 8], hurry: [1.2e7, 12] };
  /** the same amount goes over in a second whatever the screen: a picture that stands for seven milliseconds takes less than half of what one of sixteen does, and has less than half the time for it, and one of thirty-three takes twice as much, or a slow machine would drive into streets that are not there. While you wait on the grid nothing rushes by, so it may be more */
  const share = [0, 0], gives = () => { if (lite) return GIVE.film; const g = sim.S.count > 0 ? GIVE.grid : GIVE.drive, k = Math.max(0.4, Math.min(2, frameAvg / 16)), quick = card === 'strong' && frameAvg < 12; share[0] = g[0] * k * (quick ? 2.5 : 1); share[1] = g[1] * k * (quick ? 1.4 : 1); return share; }; // quick: a strong card that has its pictures done in time takes more, so that the streets are there before you are. The milliseconds still end it, and nothing goes over before the card has done the last lot (fence)
  let otherwise = false, learnt = 0; // when this map and car were last gone through (sim.js, learn)
  /** the cars nobody has picked are made, or there is no garage to pick them in: the one of the race of light (its lobby) has one machine */
  const shelved = () => shelf || !!world.light?.stage?.root.visible;
  function stock() {
    if (change && !hurried) return; // two seconds that belong to the picture alone (lobby)
    const menu = fx.view === 'showroom' && !lite, rush = menu && hurried; if (menu) warm.some(OPEN.hands); /* it may have opened before the first picture had all of its shaders: those come before everything else */ if (!lite && learnt >= 0) { if (sim.learn(rush ? 12 : menu ? 4 : 1)) learnt = -1; }
    const [bytes, ms] = rush ? GIVE.hurry : menu ? (frameAvg > 14 && frameAvg < 19 ? GIVE.sixty : GIVE.menu) : gives();
    const left = Math.max(4, Math.min(10, 15 - spent)); // what the picture leaves over
    if (menu && !rush && (picked || world.place.made) && !world.other(left, !!(fx.wins?.[0] && fx.wins?.[1]))) return;
    if (menu && !rush && !shelved() && (picked || stocked === 'all')) { shelf = world.spare(left); return; } // the cars nobody has picked yet. Most people take the one that stands there and press Drive, so the road comes first; whoever has picked one will want to see the others
    if (stocked === 'all' && !warm.owes()) { if (menu && !world.wreck(left)) return; if (menu && readyOther(Math.min(left, 6))) return; if (!lite && !coming) sketch(menu ? left : 1.2); return; } // the roads of the other maps, so that no tunnel has to wait for them
    // whoever comes onto the scene later is handed over as well, before he is near
    if (extras.length && (rush || (otherwise = !otherwise))) { if (extras[0](rush ? 12 : left)) extras.shift(); if (!rush) return; } // every other picture: in between the city goes on
    if (!world.place.made && laying && !rush) return; // it is about to be given back
    if (!world.place.made) { streets(rush, left); if (!world.place.made) return; grown = performance.now(); mark('grown'); } // the streets, while somebody chooses a car
    if (menu && ahead < AHEAD.length) { peek(); if (!rush) return; }
    const all = warm.more(false, rush ? 8 : 3), long = rush ? Math.max(ms, Math.min(120, raw * 600)) : ms; // a slow machine draws less and hands over more
    if (all && !extras.length && !stocked) { stocked = true; onEvent({ type: 'stocked' }); }
    if (!(turns++ % 8)) aim(); if (!fence.passed() && !(rush && performance.now() - handed > 40)) return; handed = performance.now(); /* a card that is busy with a picture can be handed more meanwhile, when somebody is waiting for it */ warm.pieces(rush ? 1048576 : menu ? undefined : 131072); const across = warm.ship(bytes, long, false, looked); looked = false; /* what the picture itself has handed over counts, once */ if (across && stocked) { if (stocked !== 'all') { stocked = 'all'; opts.palette?.let(); if (!SCENE?.field) letShaders(); } } else if (!across) fence.set();
  }
  /** the garage, before the drive */
  const menu = () => fx.view === 'showroom' && !lite && sim.mode !== 'play';
  /** On a machine whose card is slow the page has nothing to do between two pictures. That time is used: slices of work, one after another, until the next picture is due.
   *  Where pictures come on time there is no such gap, and all the work stays inside the frame. Once somebody has pressed Drive there is no more picture of the garage on a slow machine: the last one stands, and card and page both work for the road */
  const waits = () => { if (!hurried || !menu()) { stands = false; return false; } if (!stands && drag > 1) stands = true; if (stands) { stock(); fill(); } return stands; };
  let filling = false;
  function fill() {
    if (filling) return; filling = true; const c = new MessageChannel(), end = () => { filling = false; c.port1.close(); }, on = (late) => { if (late) setTimeout(() => c.port2.postMessage(0), late); else c.port2.postMessage(0); };
    c.port1.onmessage = () => { if (gone || !running || paused || lost || laying || held || !menu() || world.coming() || change || (stocked === 'all' && shelved())) { end(); return; } const over = performance.now() - last; if (!stands && over < (hurried ? 20 : 40)) { on(5); return; } /* a picture that is only a little late is left alone */ stock(); on(0); }; on(0);
  }
  /** the streets, a slice. Their shaders are asked for and their drawings go over while the walls are still being built: page and card work side by side */
  let sheets = false;
  function streets(rush, left) {
    world.place.some(rush ? 22 : sheets ? left - 2.5 : left); if (performance.now() - sown > 120) { sown = performance.now(); warm.early(world.place.rest, rush ? 8 : 2); sheets = true; } warm.settle(2);
    if (!sheets || world.place.made || !(fence.passed() || (rush && performance.now() - handed > 40))) return; handed = performance.now(); warm.pieces(rush ? 1048576 : undefined); sheets = !warm.pictures([world.place.root], rush ? 1.2e7 : 3.2e6, rush ? 12 : 2.5); fence.set();
  }
  /** is the start of the drive ready, and has every shader been asked for? After a second of waiting a plain wall will do for one whose shader is still being built (plain.js), and what has not even been asked for by then comes on the way */
  function ready() { if (!world.place.made) return false; if (stocked === 'all') return true; if (ahead < AHEAD.length || extras.length) return false; const t = performance.now() - hurried; if (warm.counts().rest && t < 2500) return false; if (warm.have(false)) return true; if (t < 1000) return false; warm.standIn(true); return warm.have(true); }
  /** another city, from the menu: lay the new road, build on it, give the old one back to the graphics card, and start the drive afresh */
  function changeMap(laid, from) {
    const keep = roomy && fx.view === 'showroom' && (from === 'field' || mapOf(cfg.map) === 'field') && world.place.half; shade = false; // the two of the switch, and no others
    learnt = 0; useMap(cfg.map); if (SCENE?.field && !lite) holdShaders(renderer); outro = null; noTake(); pace.clear(); coming?.drop(); coming = null;
    sim.setGhost(null); sim.reset(); world.applyConfig(cfg); { const old = world.move(laid, keep, other?.place); letOther(); if (old) other = { id: from, q: cfg.quality, place: old, work: null, fit: from === 'field' /* the city lost its safe houses and gates to the one that is in use now: they are made again behind the picture */ }; } fresh = performance.now() + 12000;
    world.snap(); stocked = false; ahead = 0; held = performance.now() + (laid ? 3000 : 8000); // one laid beside the old one is across already, but not yet let into the picture: a frame or two
  }

  // ---- free drive: the next map is built while you are in the tunnel that leads to it. The road goes round until it is there (sim.js, tube)
  let coming = null, idle = 0; const work = { on: false, worst: 0, all: [], swap: 0 };
  function pass(dt) {
    const N = sim.S.roam ? sim.S.next : null;
    if (!N) { if (coming && (idle += dt) > 6) { coming.drop(); coming = null; } return; } // turned back
    idle = 0; if (coming && coming.id !== N.to) { coming.drop(); coming = null; }
    if (!coming) { coming = world.prepare(N.to); handle({ type: 'heading', to: N.to, name: N.name, road: N.road }); }
    warm.pieces(131072); const t = performance.now(), ready = coming(N.here ? 7 : 4, work.on ? (ms, k, what) => work.all.push([+ms.toFixed(1), k, what]) : null, N.here ? 1.4e6 : 7e5);
    if (ready && N.here) { const c = coming, at = sim.cross(); if (at) { coming = null; pace.clear(); c.into(at.from, at.to); fresh = performance.now() + 12000; cfg.map = mapId; learnt = 0; whereIs(sim.S, HERE); /* the numbers jump, the car does not: nobody was set down, so the picture need not wait */ work.swap = performance.now() - t; } }
    work.worst = Math.max(work.worst, performance.now() - t);
  }
  function rebuild() { const old = post; renderer.setPixelRatio(pixelRatio()); world.applyQuality(q()); post = makePost(); resize(); for (const k of ['uSpeed', 'uStreak', 'uBoost', 'uFade', 'uExp', 'uFlash', 'uLens', 'uT']) post.lens[k].value = old.lens[k].value; warm.keep([...passes(risen > 1), ...post.seats()]); warm.effects(risen > 1 ? [] : behind()); old.dispose(); if (risen > 1 && !(ladder.top ? warm.richly() > 1 : warm.richly())) risen = 0; hold(); if (risen) post.prime(); else ladder.step(9); } // the new passes first: they take over the shaders of the old ones

  // ---- what happens on the road: sound and sparks first, then the page hears about it
  function handle(e, now = false) { // now = it has waited for the end of the step (falls)
    const S = sim?.S; if (S?.brawl && !now && comesOff(e)) return; audio?.clean(!!S?.light); if (S?.light) { audio?.light(e); if (e.type === 'snap') rumble(e.how === 'caught' ? 0.8 : 0.45, e.how === 'caught' ? 220 : 80); else if (e.type === 'clash') { rumble(0.35 + 0.6 * e.k, 90 + 130 * e.k); if (cfg.effects !== 'reduced') S.shake = Math.max(S.shake || 0, 0.12 + 0.4 * e.k); } }
    switch (e.type) {
      case 'heading': radio?.cue('heat'); break;
      case 'casefile': world.burst('file', 0, { S }); audio?.sfx('file'); rumble(0.3, 120); break;
      case 'blow': { world.burst('blow', 0, { ...e, S }); const mine = e.by === 'YOU' || e.on === 'YOU', k = mine ? 1 : 0.55 * earshot(S, e.id); if (mine) { heldTill = performance.now() + 60; rumble(e.on === 'YOU' ? 0.8 : 0.5, 110); } if (k > 0.04) audio?.sfx(e.guard ? 'fist' : KNOCK[e.kind] || 'fist', (e.guard ? 0.38 : e.hard ? 0.95 : 0.65) * k); break; }
      case 'floored': case 'fell': { const you = e.who === 'YOU', k = you ? 1 : earshot(S, e.id) ** 1.6; if (k > 0.02) audio?.sfx('fall', k, e.into); if (!you && k > 0.04) audio?.sfx('slide', 0.5 * k); if (you || e.by === 'YOU') rumble(you ? 1 : 0.9, you ? 380 : 220); if (!e.scene) { if (k > 0.1) world.burst('fall', k, { ...e, S }); if (you) heldTill = fellAt = Math.max(heldTill, performance.now() + 170); if (!you && e.by === 'YOU') { heldTill = 0; downAt = performance.now(); } } break; }
      case 'snatch': if (e.by === 'YOU' || e.from === 'YOU') { audio?.sfx('snatch', e.by === 'YOU' ? 1 : 0.6); rumble(0.4, 90); } break;
      case 'broke': if (e.by === 'YOU' || !e.by) { audio?.sfx('broke', 1, e.weapon); rumble(0.6, 140); } break;
      case 'bowled': { const k = e.who === 'YOU' ? 1 : earshot(S, e.id); if (k > 0.04) audio?.sfx('fall', 0.8 * k, 'traffic'); if (e.who === 'YOU') rumble(0.8, 220); break; } // a car has taken him off his feet
      case 'boxed': rumble(0.35, 140); break;
      case 'mount': if (e.who === 'YOU') { audio?.sfx('mount'); rumble(0.4, 120); } break;
      case 'sirens': radio?.cue('heat'); rumble(0.25, 260); break; // far behind you, and coming
      case 'unit': if (!e.told) audio?.sfx('siren'); rumble(0.3, 160); break;
      case 'arrest': audio?.sfx('siren'); audio?.sfx('mount'); rumble(0.8, 260); break;
      case 'wheelie': world.burst('chirp', 0, { S, hard: e.hard }); audio?.sfx('chirp', e.hard); rumble(0.25 + 0.3 * e.hard, 110); break;
      case 'wheelie-far': audio?.sfx('nearmiss'); rumble(0.6, 260); break;
      case 'nearmiss': world.burst('near', e.side, { S }); audio?.sfx('nearmiss'); break;
      case 'hit': world.burst('hit', 0, { ...e, S }); if (!(S.light && S.down)) audio?.sfx('crash', e.dv / 24, e.m > 2.5 ? 'heavy' : e.mat); rumble(e.sev, 90 + 200 * e.sev); break;
      case 'wall': world.burst('wall', 0, { ...e, S }); if (!(S.light && S.down)) /* it breaks like glass, not like tin (light-audio.js) */ audio?.sfx('crash', e.dv / 24, e.mat); rumble(e.sev, 80 + 160 * e.sev); break;
      case 'clash': world.burst('clash', 0, { ...e, S }); { const g = Math.abs(e.s - (S.pi ? S.bs : S.d)); if (g < 90) audio?.sfx('crash', e.sev * 0.8 * (1 - g / 100), e.mat); } break;
      case 'down': case 'land': audio?.sfx('thump'); rumble(0.4, 90); break;
      case 'smash': world.burst('smash', 0, { S }); audio?.sfx('wood'); rumble(0.5, 120); break;
      case 'shift': audio?.shift(e, fx.pace ?? 1, e.up && e.grade === 'perfect' && cfg.gears === 'manual'); break;
      case 'chain-lost': if (S.brawl) break; // a fight shows no points, so it rings no bells for them
      case 'purge': case 'clutch': case 'slow-on': case 'slow-off': audio?.sfx(e.type); break;
      case 'chain-up': if (!S.brawl) audio?.sfx('chain-up', e.mult); break;
      case 'chain': if (!S.brawl && e.pts && (e.mult > 1 || !e.links)) audio?.sfx('split'); break;
      case 'drift-end': if (e.kick) audio?.sfx('slip'); break;
      case 'police': radio?.cue('heat'); break;
      case 'heat': if (e.level > 1) radio?.cue('heat'); break;
      case 'radio': radio?.radio(e.text, e.dur, e.who); break;
      case 'unseen': case 'found': case 'spiked': case 'safe-in': case 'safe-shut': case 'safe-open': radio?.cue(e.type); break;
      case 'unit-wall': case 'unit-hit': world.burst('police', 0, { ...e, S }); if (Math.abs((S.cops.find((u) => u.id === e.id)?.d ?? 1e9) - S.d) < 60) audio?.sfx('crash', e.sev * 0.5, e.mat); break;
      case 'takedown': world.burst('police', 0, { ...e, S }); if (e.mine) { radio?.cue('takedown'); audio?.sfx('crash', 1, 'car'); rumble(1, 320); } break;
      case 'nabbed': e.captain = S.cops.some((u) => u.name === CAPTAIN && !u.out && !u.leave && u.pi === S.pi && Math.hypot(u.x - S.x, S.pi ? u.bs - S.bs : u.d - S.d) < 40); e.report = report(e, S.den, S.bank); e.who = S.radio?.who || 'Control'; e.text = S.radio?.text || ''; nabbed = e; if (!e.over && sim.mode === 'play') startOutro({ reason: 'busted', free: true }); break;
      case 'released': case 'duel-again': post.lens.uFade.value = 1; world.recut(); break; // a blink, and the road is yours again
      case 'breakout': audio?.sfx('slip'); break;
      case 'escaped': case 'overtake': if (!S.brawl) audio?.sfx('split'); break;
      case 'split': audio?.sfx('split'); break;
      case 'duel-offer': case 'duel-on': audio?.sfx('split'); break;
      case 'duel-home': audio?.sfx('pop'); break;
      case 'duel-end': audio?.sfx(e.won ? 'win' : 'split'); rumble(e.won ? 0.6 : 0.2, 200); break;
      case 'count': audio?.sfx('count'); break;
      case 'go': audio?.sfx('go'); break;
      case 'over': audio?.sfx('over'); startOutro(e); break;
      case 'complete': if (S.light) e.light = lightOf(cfg); audio?.sfx(e.reason === 'out' || (e.reason === 'finish' && e.pos > 1 && (e.mode === 'race' || e.mode === 'brawl')) ? 'split' : 'win'); startOutro(e); break;
      default:
    }
    world.light?.on(e, S); if (!(through && DUMB.has(e.type))) onEvent(e);
  }

  // ---- STREET FIGHT: somebody comes off. What the rules say about one fall comes in several events of one step, so it is put together first and told once. A solid one gets a scene (takedown.js)
  const takes = createTakes(), off = []; let slip = null, met = null, sat = ''; // off = who is on the road since the last picture. slip = your own fall, met = what you ran into. sat = the view you had before the scene, if it was one from the seat
  /** true: this one waits for the end of the step */
  function comesOff(e) {
    if (e.type === 'floored') { off.push(e); return true; }
    if (e.type === 'down' && e.foot) slip = { type: 'fell', who: 'YOU', side: sim.S.downSide, into: null, cost: e.cost, V: sim.S.downV }; else if (e.type === 'hit' || e.type === 'wall') met = e.type === 'hit' && e.mat === 'car' ? 'traffic' : 'wall'; else if (e.type === 'wheelie-over') met = 'loop'; return false;
  }
  function falls() {
    if (slip) { const e = off.find((q) => q.who === 'YOU'); if (e) Object.assign(e, { cost: slip.cost, V: slip.V }); else off.push({ ...slip, into: met }); }
    if (off.length) { const S = sim.S; for (const e of off.splice(0)) {
      const you = e.who === 'YOU', R = you ? null : S.rivals.find((r) => r.id === e.id) || (S.patrol || []).find((r) => r.id === e.id); if (you) e.wreck = S.over && S.reason === 'wreck'; else if (R && e.by === 'YOU') { e.cop = !!R.cop; e.place = !R.cop && R.d > S.d ? S.pos - 1 : 0; }
      const T = takes.begin(S, cfg, e.wreck ? { type: 'wreck', side: S.downSide } : e, R, you ? S.foot : R?.brawl.foot, sim.input); e.scene = !!T;
      if (T) { T.told = e; if (!you) S.scene = { x: S.x, V: S.B.V }; else if (outro) outro.cut = TAKE.end + 0.18; } if (e.wreck || solid(e, R || {})) audio?.sfx('takedown', T ? 1 : 0.6); handle(e, true);
    } }
    slip = met = null;
  }
  /** the scene goes on: the other camera, and back again. Before the race moves on */
  function scene(dt) { const T = takes.on; if (!T) { takes.step(dt); return; } turn(T, takes.step(dt, sim.input)); if (T.free) sim.S.scene = null; if (sim.S.scene) sim.input.punchL = sim.input.punchR = false; /* the fists wait too */ }
  function turn(T, what) {
    if (what === 'cut') { if (fx.cam === 'cockpit' || fx.cam === 'bonnet') { sat = fx.cam; fx.cam = 'chase'; } fx.scene = { T, takes }; world.burst('fall', 1, { ...T.told, S: sim.S }); onEvent({ ...T.told, type: 'scene', on: true }); }
    if (what === 'left' || what === 'end') { sim.S.scene = null; if (!T.wreck) sim.S.safe = Math.max(sim.S.safe || 0, TAKE.back); /* it is his again, and for a moment nobody can touch him */ if (T.cut && !T.shut) { T.shut = true; onEvent({ type: 'scene', on: false }); } if (T.wreck) { if (outro) outro.t = Math.max(outro.t, outro.cut - 0.3); return; } if (sat) { fx.cam = sat; sat = ''; fx.scene = null; world.recut(); } if (what === 'end') fx.scene = null; } // into the seat there is no way through the air: a cut there, a cut back
  }
  /** a tap ends it as a key does */
  const endTake = () => { const T = takes.on; if (T && T.t > TAKE.deaf && !T.left) turn(T, takes.skip()); };
  /** nothing of it is left: a new race, another view, the closing shot */
  const noTake = () => { const T = takes.on; if (T?.cut && !T.shut) onEvent({ type: 'scene', on: false }); takes.reset(); off.length = 0; slip = met = null; fx.scene = null; if (sim.S) sim.S.scene = null; if (sat) { fx.cam = sat; sat = ''; } };

  // ---- the closing shot: the run rolls on for a moment, a quick fade, then the car where it ended up
  let flag = -1, outro = null, nabbed = null; // nabbed = the arrest it is about
  function startOutro(e) {
    const kind = e.reason === 'wreck' ? 'wreck' : e.reason === 'busted' ? 'busted' : e.reason === 'finish' && (e.mode === 'race' || e.mode === 'brawl') ? (e.pos === 1 ? 'win' : 'lose') : e.reason === 'out' ? 'lose' : 'dawn', line = e.reason === 'finish' && !e.duel?.late && !sim.S.light && cfg.effects !== 'reduced'; // over the line: time slows, and the lens walks round to the side of the car
    flag = line ? 0 : -1;
    outro = { kind, t: 0, cut: kind === 'wreck' ? 1.15 : kind === 'busted' ? 0.7 : line ? 2.5 : 1.7, done: false, free: !!e.free, cue: 0 };
    if (sim.S.light) outro.cut = kind === 'win' ? RODE : e.reason === 'out' ? GONE : until(sim.S) + STOOD; // the light comes back into the city while you ride on, or the door shuts and you stand before it
  }
  function stepOutro(dt, wall = 0) {
    { const G = world.races?.group; if (G && G.visible === !!through) G.visible = !through; } // home through the gate: no frames of other races over the street
    if (!outro) { dark1 = shade && post.lens.uFade.value >= 1; post.lens.uFade.value = shade ? 1 : Math.max(0, post.lens.uFade.value - dt * (fx.view === 'showroom' ? 2.8 : 4)); return; }
    const way = sim.S.light?.out; outro.t += dt; if (way?.white >= 1) outro.white = (outro.white || 0) + Math.max(dt, wall) /* counted from full white, not from the flag: whoever is slow, or has a slow machine, still has to get there. And the white lasts no longer there than anywhere else */;
    const t = way ? outro.white || 0 : outro.t, cut = way ? OUT.most /* Tokyo is not there after all: then it is written in the white */ : outro.cut; if (flag >= 0) flag += dt;
    post.lens.uFade.value = sim.S.light ? 0 : t < cut ? Math.max(0, 1 - (cut - t) / 0.28) : Math.max(0, 1 - (t - cut) / 0.45);
    if (!outro.done && t >= cut && sim.S.light?.won && !way && !lite) { wayOut.homeward(); return; }
    if (!outro.done && t >= cut) { outro.done = true; if (fx.scene) noTake(); if (!sim.S.light) world.setOutro(outro.kind); /* the race of light has no other place to go to: the card comes up over the ride itself */ audio?.quiet(); radio?.quiet(); onEvent({ type: 'outro', kind: outro.kind, free: outro.free }); }
    if (outro.done && outro.kind === 'busted') { // the arrest: cut on sound (busted.js says when), and black between the pictures if nothing may move
      const s = world.outroTime(); post.lens.uFade.value = Math.max(post.lens.uFade.value, world.outroBlack());
      for (; outro.cue < CUES.length && s >= CUES[outro.cue][0]; outro.cue++) { const [at, name] = CUES[outro.cue]; if (name === 'bust-stamp') onEvent({ type: 'stamp' }); if (name === 'hush') { onEvent({ type: 'hush' }); continue; } if (s - at > 0.6) continue; if (name !== 'line') radio?.cue(name); else if (nabbed && world.arrest?.plan?.officer) { radio?.radio(nabbed.report.officer, 2.6, nabbed.captain ? CAPTAIN : nabbed.who); onEvent({ type: 'officer', who: nabbed.captain ? CAPTAIN : nabbed.who, text: nabbed.report.officer }); } }
    }
  }
  /** a key during the arrest: straight to the numbers. True if there was something to skip */
  function skipScene() { if (!outro || outro.kind !== 'busted') return false; const s = world.outroTime(); if (!outro.done || s < SKIP || s >= STAMP) return false; world.skipOutro(STAMP); return true; }
  /** they let you go, in a free drive: a blink, and the road is yours */
  function endScene() { if (!outro || !outro.free) return; outro = null; world.setOutro(null); post.lens.uFade.value = 1; sim.S.nick = Math.min(sim.S.nick || 0.001, 0.001); sim.S.radio = null; }

  // ---- gamepad: stick steers, right trigger goes, left trigger brakes, A boost, X or B handbrake, Y camera, View the map, a press on the right stick (or up) says yes, down says no to a race and otherwise takes a photo, on the left stick puts you back in your lane. Bumpers change gear. In automatic RB is boost and LB slows time; with your own gears B does that
  const padWas = {};
  let pad = null;
  function pollPad() {
    const list = navigator.getGamepads ? navigator.getGamepads() : null; let p = null;
    if (list) for (let k = 0; k < list.length; k++) if (list[k] && list[k].connected) { p = list[k]; break; }
    pad = p; if (!p) return null;
    const v = (i) => (p.buttons[i] ? Math.max(p.buttons[i].value, p.buttons[i].pressed ? 1 : 0) : 0), hit = (i, n) => { const on = v(i) > 0.5, was = padWas[i]; padWas[i] = on; if (on && !was) onEvent({ type: n }); };
    hit(9, 'pad-start'); hit(8, 'pad-map'); hit(3, 'pad-cam'); hit(0, 'pad-a'); hit(4, 'pad-lb'); hit(5, 'pad-rb'); hit(13, 'pad-no'); hit(12, 'pad-up'); hit(1, 'pad-b');
    if (MODES[cfg.mode]?.brawl) return { axis: stick(p.axes[0] || 0) + (v(15) > 0.5 ? 1 : 0) - (v(14) > 0.5 ? 1 : 0), throttle: v(7), brake: v(6), boost: v(0) > 0.5, hand: v(2) > 0.5, slow: v(1) > 0.5, punchL: v(4) > 0.5, punchR: v(5) > 0.5, reset: v(10) > 0.5, wheel: (p.axes[1] || 0) > 0.7 || (p.axes[3] || 0) > 0.6 }; // the shoulders of the pad are your fists here
    return { axis: stick(p.axes[0] || 0) + (v(15) > 0.5 ? 1 : 0) - (v(14) > 0.5 ? 1 : 0), throttle: v(7), brake: v(6), boost: v(0) > 0.5 || (cfg.gears !== 'manual' && v(5) > 0.5), hand: v(2) > 0.5 || (cfg.gears !== 'manual' && v(1) > 0.5), shiftUp: v(5) > 0.5, shiftDown: v(4) > 0.5, slow: v(cfg.gears === 'manual' ? 1 : 4) > 0.5, act: v(11) > 0.5 || v(12) > 0.5, reset: v(10) > 0.5, wheel: (p.axes[1] || 0) > 0.7 || (p.axes[3] || 0) > 0.6 }; // wheel: a stick pulled back
  }
  function rumble(k, ms) { try { if (cfg.effects !== 'reduced') pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: k * 0.7 }); } catch { /* no motor */ } }

  // ---- input the page writes to
  const input = { left: false, right: false, up: false, down: false, hand: false, boost: false, axis: 0, throttle: 0, brake: 0, shiftUp: false, shiftDown: false, reset: false, act: false, slow: false, punchL: false, punchR: false, wheel: false };
  let padT = -1, keyT = 0; // when each was last used: the hints name the buttons of the one in your hands
  function feed() {
    const p = pollPad(), I = sim.input; if (p && (Math.abs(p.axis) > 0.3 || p.throttle > 0.3 || p.brake > 0.3 || p.boost || p.hand || p.slow || p.act || p.shiftUp || p.shiftDown)) padT = performance.now(); else if (input.left || input.right || input.up || input.down || input.hand || input.boost || input.axis) keyT = performance.now();
    if ((opening || (world.entering() && fx.view !== 'showroom')) && p) { const on = p.throttle > 0.5 || p.boost; const w = opening || rest; if (on && w.idle) { w.idle = false; shut3(); } else if (!on) w.idle = true; } // the trigger skips it too, once it has been let go
    I.left = input.left; I.right = input.right; I.up = input.up; I.down = input.down;
    I.shiftUp = input.shiftUp || !!p?.shiftUp; I.shiftDown = input.shiftDown || !!p?.shiftDown; I.reset = input.reset || !!p?.reset; I.act = !through && (input.act || !!p?.act); const bike = !!sim.S.car.bike; I.slow = input.slow || !!p?.slow || (input.wheel && !bike); I.wheel = bike && (input.wheel || !!p?.wheel); /* in a car this key is a second one for slow time */
    { const F = !!MODES[cfg.mode]?.brawl; I.punchL = F && (input.punchL || !!p?.punchL); I.punchR = F && (input.punchR || !!p?.punchR); }
    I.hand = input.hand || !!p?.hand; I.boost = input.boost || !!p?.boost;
    I.axis = steady((p ? p.axis : 0) + input.axis, sim.S.B.V); I.throttle = Math.max(input.throttle, p ? p.throttle : 0); I.brake = Math.max(input.brake, p ? p.brake : 0);
    I.auto = !p && (cfg.auto == null ? isPhone() || !!opts.touch : !!cfg.auto);
  }

  // ---- loop
  let raf = 0, running = false, paused = false, stood = 0, last = 0, tick = 0, frameAvg = 16, drew = 0, raw = 0.016, whole = 0; /* seconds since the last picture by the clock on the wall */ const HERE = { x: 0, z: 0 };
  let heldTill = 0, fellAt = -1e9, downAt = -1e9; // downAt: you put somebody down, and the clock sags (takedown.js). // a blow that lands holds the picture for a moment. A fall too, and then the clock takes a third of a second to run again: long enough to see who it was
  let lensCam = ''; audio?.radio.set(cfg.track);
  const fx = { full: cfg.effects !== 'reduced', view: opts.view || 'chase', cam: !lite && CAMS.includes(cfg.cam) ? cfg.cam : 'chase', orbit: null, frame: opts.frame?.() || null, photo: null, pin: null }; // opts.frame: the lens of the very first picture, so that it lies on the still before it

  /** the scene as it is between two steps of the game (pace.js) */
  let since = 0, pinned = null; // since: seconds of the drive since the last picture, for the shutter
  function move(dt) { since += dt; pace.show(sim.S); try { world.update(sim, dt, fx); } finally { pace.back(sim.S); } }
  function draw(dt) {
    if (shut) return; if (dark) { dark.draw(); return; }
    renderer.info.reset(); fx.full = cfg.effects !== 'reduced';
    move(dt); looked = true; if (running) warm.look(3, sim.mode === 'play' && raw < 0.04 ? 6e5 : 2.4e6); else warm.look(Infinity); if (!running && warm.counts().waiting) { clearTimeout(again); again = setTimeout(() => { if (!gone && !running) draw(0); }, 60); } // a still picture is taken again when the rest is there
    settlePlaces(world.scene); clock.begin(weighing); rungs(dt);
    const S = sim.S, L = post.lens, sp = Math.min(1.45, Math.abs(S.speed) / 76), live = fx.view !== 'showroom' && !world.outro();
    const burn = !!(live && fx.full && S.B.boosting && !lite); if (burn && !lit && fired > 1) fired = 0; lit = burn; fired += dt; const punch = burn ? Math.max(0, 1 - fired / 0.7) : 0; // the moment the nitrous lights: the edges of the picture rush, and settle
    L.uSpeed.value = fx.full && live && !lite ? rim(S.speed) + (sp > 0.4 ? 0.7 * punch + 0.35 * (S.deep || 0) : 0) : 0; L.uStreak.value = fx.full && live && !lite && !world.seated() ? streak(S.speed) : 0; /* only where the edges are being drawn that way already: it costs nothing more */
    L.uRun.value = cfg.blur === false ? 0 : 1; L.uBoost.value += ((live && fx.full && S.B.boosting ? 1 + punch : 0) - L.uBoost.value) * Math.min(1, dt * (punch ? 16 : 7));
    L.uT.value = (L.uT.value + dt) % 900; L.uLens.value += ((cfg.weather === 'rain' && !lite && !S.tunnel && !(S.house && S.house.floor > 0.9) && !world.outro() && fx.view !== 'showroom' ? (world.seated() ? (S.car.bike ? 1.5 : 0) : 0.8) : 0) - L.uLens.value) * Math.min(1, lensCam === fx.cam && dt ? dt * 1.5 : 1); lensCam = fx.cam;
    L.uExp.value = (1.15 + (cfg.weather === 'rain' ? -0.06 : 0)) * (world.light?.bright ?? 1) * (fx.open ?? 1);
    tint(L, cfg.time, cfg.weather === 'rain', fx.view === 'showroom' || fx.grade === false ? 0 : ladder.on('relief'));
    post.seat.enabled = world.seated(); world.renderSun(ladder.on('shadow'), ladder.top > 0); world.renderSky(ladder.on('sky')); world.renderMirror(); world.renderRear();
    if (smear) world.stir(); post.render({ on: ladder.on, dt: since, cut: world.cuts(), smear: smear ? 1 : 0, open: (1 + 0.35 * L.uBoost.value) * (weighing ? 1 : shutter(sim.S.speed)), feign: weighing ? 1 : 0 }); /* nitrous: the shutter stays open longer */ since = 0; clock.end();
  }
  /** how much of each effect there is in this picture. smear: how much of the motion blur, none where nothing drives, or where somebody has asked for less movement */
  let smear = 0; const told = () => { U.uFxFog.value = ladder.on('fog'); U.uFxCoat.value = ladder.on('coat'); U.uFxRelief.value = ladder.on('relief'); U.uFxSun.value = ladder.on('shadow'); U.uFxSkin.value = ladder.on('skin'); U.uFxSky.value = ladder.on('sky'); U.uFxNight.value = world.dark ? ladder.on('night') : 0; };
  function rungs(dt) {
    if (fx.pin != null && fx.pin !== '') rise(true); /* held by hand: the whole picture, whatever it takes */ if (fx.pin !== pinned) ladder.pin((pinned = fx.pin)); ladder.step(running && !paused ? dt : 1);
    told();
    smear = fx.full && cfg.blur !== false && fx.view !== 'showroom' && !world.outro() && !opening && !world.entering() && !lite && since > 0 ? ladder.on('blur') : 0; fx.smears = smear;
  }
  let lit = false, fired = 9, burning = false;
  let again = 0, dark = null; // dark: the photo mode, while it is open (render/photo.js). It draws then, and nobody else
  const at = {}; const whereIs = (u, p) => { sample(paths[u.pi], u.pi ? u.bs : u.d, at); p.x = at.x + Math.cos(at.h) * u.x; p.z = at.z + Math.sin(at.h) * u.x; };
  const hearing = createHearing(), passing = createPassing(), goesBy = (what, side, k, v) => sim.S.light || audio.by(what, side, k, v), cues = createCues(), cuesOfLight = createLightCues(); let odd = false, came1 = null;
  function sound(dt = 1 / 60) {
    audio?.clean(sim.mode === 'play' ? !!sim.S.light : !!cfg.line?.on); if (!audio || sim.mode !== 'play') return;
    const S = sim.S, B = S.B; if (world.outro() || fx.view === 'showroom') return;
    const L = listen(S, world.camera, whereIs); radio.update(S.over ? [] : L.units, L.heli, 1 / 60, S.tunnel);
    if (S.brawl) for (const [name, k, what] of cues.step(S, dt)) audio.sfx(name, k, what); if (S.light) for (const e of cuesOfLight(S)) audio.light(e); { const c = wayOut?.city ?? null; if (c >= 0 && c !== null && !(came1 >= 0 && came1 !== null)) audio.light({ type: 'city' }); came1 = c; }
    if (B.boosting !== burning) { burning = B.boosting; if (S.light && (burning || (S.boost < 0.02 && !S.down))) audio.light({ type: burning ? 'boost' : 'dry' }); if (burning) audio.sfx('stage'); else if (S.boost < 0.02 && !S.over) audio.sfx('spent'); }
    const by = passing(S, paths, SCENE, goesBy); audio.drive({ loud: by.loud, tone: by.tone, hush: by.hush, side: by.side, roof: S.tunnel, wet: S.wet ? 1 : 0, deep: Math.max(S.deep || 0, Math.min(1, 1.2 * (1 - takes.rate()))), rpm: S.count > 0 ? S.revs : B.rpm, load: S.over || S.done ? 0.1 : S.count > 0 ? S.revs : B.throttle, V: Math.abs(B.V), slide: S.light ? 0 : Math.min(1, (B.drift ? 0.5 + B.slip * 0.6 : 0) + B.under * 0.15 + (B.sing || 0) ** 1.5 * 0.28 + (B.spin || 0) * 0.5 + (B.brake > 0.9 && B.V > 20 ? 0.25 : 0)), boost: S.light && B.boosting ? 0.1 + 0.9 * S.boost : B.boosting, shift: B.shift > 0, rub: S.rubs && !S.light && S.time - S.rubs.t < 0.05 && S.rubs.v > 2 ? Math.min(1, S.rubs.v / 32) : 0, mat: S.rubs?.mat, siren: 0, foot: S.over || S.done ? 0.1 : S.count > 0 ? (S.pressT > 0 ? 0.75 : 0) : S.held && S.raceT < 0.3 ? Math.max(0.75, B.throttle) : B.throttle, limit: S.count > 0 ? S.revs > 0.985 : B.limT > 0 && B.gear < gearsOf(S.car) && !B.boosting /* with nothing above it, or pushed past it, the car still pulls: no stutter */, gear: B.gear, spool: S.car.lag ? B.spool || 0 : -1, brake: B.brake, seat: world.seated(), bike: !!S.car.bike, voice: S.light ? 'light' : cfg.car, open: S.car.open && cfg.weather !== 'rain' ? (world.seated() ? 1 : 0.45) : 0, hum: humOf(S), ride: S.light ? rideOf(S) : wayOut?.city == null ? 1 : cityOf(wayOut.city), air: S.light ? AIR : 1 });
    if ((odd = !odd) || dt > 0.03 || S.over) audio.others(hearing(S, world.camera, whereIs)); /* every second picture is enough for them */ audio.tunnel(S.tunnel); audio.feel(Math.min(1, Math.abs(B.V) / 105), !!B.boosting && !S.over, false); dash();
  }
  // the radio's name and its bars for the screen in the car
  const bandsOut = new Float32Array(24), radioInfo = { name: '', state: 'off', levels: bandsOut };
  function dash() {
    const R = audio?.radio; if (!R) return; // the home page has no sound
    const yt = cfg.radio === 'songs' ? cfg.song : null; // one of YouTube's: it cannot be measured, so its bars keep a beat of their own (eq.js)
    radioInfo.state = !cfg.music ? 'off' : yt ? (yt.state === 'playing' || yt.state === 'loading' ? yt.state : 'waiting') : !music() ? 'off' : R.playing() ? 'playing' : 'waiting';
    radioInfo.name = yt ? yt.name : R.tracks[R.index()].name;
    if (radioInfo.state !== 'playing') bandsOut.fill(0); else if (fx.cam === 'cockpit') { if (yt) dance(bandsOut, performance.now() / 1000); else R.levels(bandsOut); }
    world.setRadio(radioInfo);
  }
  const LINE = (t) => (t < 0 ? 1 : 0.3 + 0.7 * Math.min(1, Math.max(0, (t - 1.25) / 0.6)));
  const rate = (S) => (fx.pace = Math.min(performance.now() < heldTill && cfg.effects !== 'reduced' ? 0.03 : 1, 1 - 0.7 * Math.min(1, Math.max(0, S.slow || 0) / 0.09), 1 - (1 - CONFIG.SLOW.rate) * (S.deep || 0), LINE(flag), takes.rate(), S.light?.out && cfg.effects !== 'reduced' ? S.light.out.rate : 1, S.light ? RIDE.calm[S.light.hard ? 1 : 0] : 1, S.light ? (S.light.hard ? RIDE.calm[1] : RIDE.calm[0]) : 1, S.brawl && cfg.effects !== 'reduced' ? sag((performance.now() - downAt) / 1000) : 1, S.brawl && cfg.effects !== 'reduced' ? Math.min(1, 0.38 + 0.62 * Math.max(0, performance.now() - fellAt) / 380) : 1)); // a truly bad one: time holds its breath, and lets go again. deep: the slow key
  // ---- the opening of a race (opening.js): the clock waits while the lens goes over the grid
  let opening = null; const shut3 = () => { if (!opening && fx.view !== 'showroom' && world.leave()) { hush(); onEvent({ type: 'intro', i: -1 }); return true; } if (!opening) return false; opening = fx.sweep = null; world.recut(); onEvent({ type: 'intro', i: -1 }); return true; };
  function sweep(dt) { if (opening.light) { const O = opening, was = O.t; O.t += dt; for (const i of comesOn(was, O.t, O.foes.length)) audio?.light({ type: 'lit', i, first: i <= 0, side: i > 0 ? -Math.sign(O.foes[i].x) * 0.5 : 0 }); if (O.t >= ROW.all || performance.now() - (O.at ??= performance.now()) > ROW.all * 1600) shut3(); return; } const n = sim.S.rivals.length, late = performance.now() - (opening.at ??= performance.now()) > lasts(n) * 1400, i = late ? -1 : who(opening.t, n); /* a slow machine cuts it short: it is never longer than it was meant to be by much */ if (i < 0) { shut3(); return; } if (i > n && opening.i <= n && world.enter('drive', sim.S)) { opening = fx.sweep = null; shown = true; onEvent({ type: 'intro', i, n, id: '', name: '', car: '' }); return; } /* one of the two that come in a way of their own: that takes the place of the last part */ if (i !== opening.i) { opening.i = i; const r = i > 0 && i <= n ? opening.foes[i - 1] : null; onEvent({ type: 'intro', i, n, id: r?.id || '', name: r?.name || '', car: r?.car || '' }); } opening.t += dt; }
  // ---- the entrances of VEKTOR and KURENAI (entry.js, render/entrance.js): in the garage when one of them is picked, and before a drive. Any key and any tap ends them, and goes on to do what it does
  const rest = { idle: false }, hush = () => { mute?.(); mute = null; }; let heard1 = false, unheard = false, shown = false, mute = null; // mute: shuts its sound. shown: it is on, and the page has been told
  function entrances() {
    if ((!heard1 || unheard) && world.coming()) { heard1 = true; unheard = false; mute = cfg.sound && !paused ? heardOf(audio?.bus(), cfg.car, world.entrance.E.t) : null; } else if (heard1 && !world.entering()) { heard1 = false; mute = null; world.entered(); }
    if (shown && !world.entering()) { shown = false; if (fx.view !== 'showroom') onEvent({ type: 'intro', i: -1 }); } // however it ended: its name does not stay on the picture
  }
  const arrive = () => { hush(); rest.idle = heard1 = false; return (shown = !!(!lite && !(sim.S.light && fx.view !== 'showroom') && cfg.effects !== 'reduced' && !reduced && enters(cfg.car) && running && world.enter(fx.view === 'showroom' ? 'garage' : 'drive', sim.S))); };
  let greeted = false, touched = false; const nudge = (e) => { touched = true; if (e.type === 'pointerdown') endTake(); if (!e.repeat && fx.view === 'showroom' && world.leave()) hush(); };
  if (!lite) for (const k of ['pointerdown', 'keydown']) window.addEventListener(k, nudge, true);
  function advanceSim(dt) { fx.flag = flag < 0 ? 0 : Math.min(1, flag / 2.2); if (opening && fx.view !== 'showroom') { pace.hold(); sweep(dt); return; } if (world.entering()) { pace.hold(); return; } if (fx.view === 'showroom' || world.outro()) { pace.hold(); return; } scene(dt); pace.run(sim, dt, rate); falls(); }

  let change = null; // the change in the garage, while it runs (lobby, below)
  /** THE OTHER PLACE of the garage (the switch): the city behind the ordinary lobby, the field behind the race of light. The one you do not look at is kept, or laid while you stand in the other: so the switch is one cut in the black, and nothing has to be laid in the race for the ride home.
   *  { id, q: the quality it was made for, place, work: what is still to be done, fit: all of it is done }. Not on a phone and not where memory is short: there the picture stays black until the city stands (shade), and then all of it comes up at once */
  let other = null, shade = false, dark1 = false; const roomy = !lite && !isPhone() && (globalThis.navigator?.deviceMemory ?? 8) >= 8, letOther = () => { other?.place.free(Infinity, world.place); other = null; };
  const hasOther = (id) => !!other && other.id === mapOf(id) && other.q === cfg.quality;
  /** begun already: go on with that */ const takeOther = (id) => { const P = hasOther(id) ? other.place : null; if (P) other = null; return P; };
  /** a slice of it, in the lobby of the race of light, when everything else has been done. True = something was done */
  function readyOther(ms) {
    if (!roomy || laying || !SCENE?.field || !world.place.made || !lightOf(cfg)) return false; if (other && !hasOther('tokyo')) letOther(); if (other?.fit) return false;
    other ||= { id: 'tokyo', q: cfg.quality, place: createPlace('tokyo', lite, lean ? 'low' : cfg.quality), work: null, fit: false }; other.work ||= world.beside(other.place, true); if (other.work(ms, null, 1.2e6)) { other.fit = true; other.work = null; } return true;
  }
  let laying = null, aimed = ''; // another map, being laid from the menu
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (weighing) { last = now; return; }
    if (paused || lost) { last = now; if (paused && !dark && sim.mode === 'play') pollPad(); /* the pad is the only hand some players have: it has to open the menu it closed */ return; }
    const every = lite ? EVERY.hero : sim.mode === 'attract' ? EVERY.watch : 0; if (every && now - drew < every - 3) return; // the drive moves on only when a picture is drawn
    whole = Math.min(0.5, (now - last) / 1000 || 0); raw = Math.max(0.001, Math.min(0.1, (now - last) / 1000 || 0.016)); last = now; if (!stands) drag = raw > 0.05 ? drag + 1 : 0; if (sim.mode === 'play') { const x = HERE.x, z = HERE.z; whereIs(sim.S, HERE); if (!held && Math.hypot(HERE.x - x, HERE.z - z) > 150) { held = now + 8000; world.recut(); } } // set down somewhere else: the old picture stands until that place is there. Seldom more than a few frames, but a slow machine that is let go early starts its race in a street with holes in it
    if (held) { const b = warm.sent(); move(0); warm.wish(warm.view()); aim(); const there = warm.ship(1.6e7, 40, true) && warm.have() &&  (warm.round(260) || (warm.ship(1.6e7, 40), warm.round(260))); warm.settle(); if (!there && now < held) return; held = 0; warm.standIn(true); if (warm.sent() > b) return; } // the old picture stands until the new city can be drawn
    if (laying && !laying.waits && (shade ? dark1 : frameAvg > 34)) return; /* black already: all the time goes into the city */ if (waits()) return; // a slow machine lays the next map first and draws afterwards
    if (sim.mode === 'play') feed(); else if (!lite && fx.view === 'showroom') pollPad();
    const dt = Math.min(raw, world.entering() ? 0.1 : 0.05); // an entrance is as long as it is, on a slow machine too
    if (change) { const full = cfg.effects !== 'reduced', c = change, end = Math.max(HIT, wayEnds(c.way)); c.t = full ? c.t + raw * 1000 : end; world.light?.change(c.t, c.way, full); if (audio) for (const e of c.turn.step(c.t, !!audio.bus())) audio.light(e); if (!c.hit && c.t >= end) { c.hit = true; handle({ type: 'lobby', way: c.way, hit: true }); } }
    if (!greeted) { greeted = true; if (!touched && menu() && !lightOf(cfg)) arrive(); } /* the garage opens: the bike you left there comes in once, unless you are already busy */ advanceSim(dt); entrances(); pass(dt); stepOutro(dt, whole); wayOut?.step(sim.S, dt, isPhone(), cfg.effects === 'reduced', whole); if (wayOut) fx.open = wayOut.open; sound(dt);
    frameAvg += (raw * 1000 - frameAvg) * 0.03; tick++; if (lite) turnBack();
    govern(now, raw); const t0 = performance.now(); draw(dt); spent = performance.now() - t0; drew = now; // a new size comes before the picture: it empties the canvas
    if (!world.coming()) { stock(); rise(); if (menu() && !change && !(stocked === 'all' && shelved())) fill(); } // two and a half seconds that belong to the picture alone: whatever is made behind it waits
    if (tick % 3 === 0) emitTick();
  }
  /** the home page's drive: a fade at the end of its stretch, and off again from the start */
  function turnBack() { if (!HOME.to || cfg.map !== 'tokyo') return; const left = HOME.to - sim.S.d, V = Math.max(10, sim.S.B.V); if (left < 0) { pace.clear(); sim.reset(); world.snap(); post.lens.uFade.value = 1; } else if (left < V * 0.35) post.lens.uFade.value = Math.max(post.lens.uFade.value, 1 - left / (V * 0.35)); }
  let gaveUp = false, slowFor = 0; /** the floor under LOW: nothing is built for it, so nothing stops */ const sink = () => { least = true; world.applyQuality(q()); post.air(false); resize(); };
  function govern(now, raw) {
    if (lite && !gaveUp) { slowFor = raw > 0.09 ? slowFor + raw : 0; if (slowFor > 8) { gaveUp = true; onEvent({ type: 'cannot' }); } } // the still picture serves this machine better
    let ms = clock.read(); if (ms !== null) ms += ladder.owed; /* the size is chosen for the picture with all of it */ if (ladder.pinned) return; /* held by hand, for a picture: nothing is learned from it */ G.menu = fx.view === 'showroom'; if (fell()) second.hear(ms, raw, G.scale); const r = G.frame(now, lite ? (now - drew) / 2 : now - drew, ms, (window.devicePixelRatio || 1) / plain()); if (!r || (ms === null && !stocked)) return; if (r.rung != null) return; /* an effect more or less: the size stays */ if (r.low && !lite && effective === 'low') sink(); else if (r.low) { if (lite) hero = HERO_LIGHT; else { effective = 'low'; ladder.reset({ quality: 'low', now: true }); } rebuild(); if (!lite) onEvent({ type: 'quality-auto', to: 'low' }); } else resize();
  }

  /** What each rung costs this card at the size it draws now: { base, fog, coat ... , all }, milliseconds, each beside the picture without it; base is the plain picture, all everything together.
   *  One picture is drawn again and again while the drive waits, so nothing but the rung makes the difference; the smear is told that the lens comes on at 215 km/h (feign, post.js). Up the ladder and down again,
   *  a few times over, for a card that warms up or slows down in between would otherwise lay that at the door of whatever came last. Each beat of the screen is filled with as many pictures as go into it: a strong card
   *  that has one small picture to draw dozes, and its clock then tells of several times what the picture takes it awake. Works in a pause as well. go(): is somebody still waiting for it? What comes out is kept for the ladder.
   *  null where the browser does not lend the card's clock, on LOW and on phones, and when it takes too long */
  let weighing = null;
  async function costs(pictures = 24, go = () => true) {
    for (let t = performance.now(); ladder.top && risen < 2 && !gone && go() && performance.now() - t < 15000;) await pause(100); // the rich shaders first
    if (gone || shut || dark || lost || weighing || laying || held || !ladder.top || clock.off) return null; const was = fx.pin, N = LADDER.length, heard = Array.from({ length: N + 1 }, () => []), each = 6, t0 = performance.now(); let any = false, fill = 1, beatT = t0;
    const beat = () => new Promise((r) => requestAnimationFrame(r)), one = async (n, keep) => { fx.pin = n; weighing = keep ? `${n}` : 'no'; for (let i = 0; i < fill; i++) { since = 1 / 60; draw(0); } await beat(); const t = performance.now(), gap = t - beatT; beatT = t; if (gap < 24 && fill < 4) fill++; else if (gap > 34 && fill > 1) fill--; for (let ms = clock.read(); ms !== null; ms = clock.read()) { any = true; if (clock.name && clock.name !== 'no') heard[+clock.name].push(ms); } return !(gone || lost || dark || !go() || (!any && performance.now() - t0 > 4000) || performance.now() - t0 > 24000); };
    try {
      audio?.quiet(); for (let i = 0; i < 20; i++) if (!(await one(N, false))) return null; // awake first: a card at rest runs slowly
      for (let i = 0, up = true; i < Math.max(1, Math.ceil(pictures / each)); i++, up = !up) { if (i && performance.now() - t0 > 12000) break; /* a slow one: what it has said so far will do */ for (let k = 0; k <= N; k++) for (let j = 0; j < each + 2; j++) if (!(await one(up ? k : N - k, j > 1))) return null; } // the first two of a rung may still have something to set up
      for (let i = 0; i < 4; i++) await one(0, false); const mid = heard.map((l) => l.sort((a, b) => a - b)[l.length >> 1]); if (mid.some((v) => v === undefined)) return null;
      const out = { base: +mid[0].toFixed(2) }; LADDER.forEach((r, i) => { out[r.id] = +(mid[i + 1] - mid[i]).toFixed(2); }); out.all = +mid[N].toFixed(2); ladder.know(out); keepPrices(cardName(renderer.getContext()), canvas.width * canvas.height, Object.fromEntries(LADDER.map((r) => [r.id, out[r.id]]))); return out;
    } finally { weighing = null; fx.pin = was; since = 0; last = performance.now(); if (!gone && !dark && (!running || paused)) draw(0); }
  }

  // the shift light: climbs through the last of the revs and reaches 1 where a change is perfect
  const { SHIFT = { from: 0.9 } } = { ...CONFIG }, shiftWindow = (B) => (B.gear >= gearsOf(B.car) || B.shift > 0 || B.V < 1 ? 0 : Math.max(0, Math.min(1, (B.rpm - SHIFT.from + 0.2) / 0.2)));
  const T = {}, near = [], P0 = {}, P1 = {}, FOOT = { pi: 0 };
  /** on foot: where your bike lies, seen from where the lens stands. way = which way it is from you, 0 = up the screen, radians, + to the right · bikeAt = the spot on the glass, when it is on it */
  function wayBack(S, b) {
    const F = S.foot, e = world.camera.matrixWorld.elements; if (!Number.isFinite(F?.d) || !Number.isFinite(F?.x)) return; whereIs(Object.assign(FOOT, { d: F.d, x: F.x }), P0); whereIs(Object.assign(FOOT, { d: F.bd ?? S.d, x: F.bx ?? S.x }), P1);
    const dx = P1.x - P0.x, dz = P1.z - P0.z; b.way = Math.atan2(dx * e[0] + dz * e[2], -(dx * e[8] + dz * e[10])); const q = world.player().root.position.clone(); q.y += 1.1; q.project(world.camera); if (q.z < 1 && Math.abs(q.x) < 0.96 && Math.abs(q.y) < 0.9) b.bikeAt = [(q.x + 1) / 2, (1 - q.y) / 2];
  }
  function emitTick() {
    const S = sim.S, B = S.B;
    near.length = 0; for (const r of S.rivals) near.push({ id: r.id, s: wrap(r.d), x: r.x });
    let ahead = null, behind = null; for (const r of S.rivals) { const g = r.d - S.d; if (g > 0 && (!ahead || g < ahead.g)) ahead = { name: r.name, g }; if (g <= 0 && (!behind || g > behind.g)) behind = { name: r.name, g }; }
    const pace = Math.max(12, B.V);
    Object.assign(T, {
      kmh: Math.round(Math.abs(B.V) * 3.6), heat: Math.round(Math.min(100, S.boost * 100)), gear: B.V < -0.3 ? 'R' : B.gear, rpm: B.rpm, boost: S.boost, boosting: B.boosting, drift: B.drift ? B.driftT : 0, draft: S.draft,
      hp: S.hp, dented: world.dented, damage: !!(MODES[S.mode] || {}).damage, count: S.count, over: S.over, done: S.done, time: S.raceT, lapT: S.lapT, lap: S.lap, laps: S.laps, pos: S.pos, field: S.field, sector: S.sector,
      nearMisses: S.nearMisses, wheelie: B.up && B.wheelie > 0.35 ? B.upT : 0, tipping: !!S.tipping, roll: S.roll, files: S.files, found: S.found, pi: S.pi, s: S.pi ? S.bs : wrap(S.d), x: S.x, district: S.district, tunnel: S.tunnel, wet: S.wet, corner: S.corner, fork: S.fork,
      rivals: near, police: policeHud(S, sim.police), bust: S.bust, ahead: ahead && { name: ahead.name, t: ahead.g / pace }, behind: behind && { name: behind.name, t: -behind.g / pace }, cam: fx.cam, top: S.top, mode: S.mode,
      chain: S.chain.live ? { pts: Math.round(S.chain.pts), mult: S.chain.mult, held: S.chain.gap } : null, score: S.score, temp: B.temp, revs: S.count > 0 ? S.revs : 0, roam: S.roam, map: mapId, next: S.next, prompt: S.prompt, zone: S.zone, run: S.run, onto: !S.next && S.pi && ways[S.pi - 1].link ? map.place.name : '', manual: cfg.gears === 'manual', wrong: S.wrong, stuck: S.tryT > 1.3,
      goal: S.goal, duel: S.duel, left: S.end && !S.route?.loop ? Math.max(0, S.end - S.d) : 0, route: S.route?.id || '',
    });
    // what the dials want, whether or not the car model of the day measures it
    Object.assign(T, { nos: B.nos ?? S.boost, nosOn: B.nosOn ?? B.boosting, tyre: B.tyre ?? B.temp, draft: B.draft ?? S.draft, shiftWin: B.shiftWin ?? shiftWindow(B), chain: S.chain && S.chain.live ? { pts: Math.round(S.chain.score ?? S.chain.pts ?? 0), mult: S.chain.mult || 1, left: Math.max(0, 1 - (S.chain.gap || 0) / (S.chain.links ? CONFIG.CHAIN.hold : CONFIG.CHAIN.grace)), word: S.chain.word } : null, calm: S.mode === 'trial' ? null : S.calm, calmOn: S.calmOn });
    T.pad = !!pad && padT > keyT; T.brawl = MODES[S.mode]?.brawl ? reading(S) : null; if (T.brawl) { T.brawl.marks = world.marks(S); if (T.brawl.run) wayBack(S, T.brawl); }
    onTick({ ...T });
  }

  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  // reduced motion on the home page and in the garage: no loop, one settled frame
  // ---- home first in the other world: on into the real Tokyo, in one ride (way-out.js)
  let through = 0, came = null; const unlay = () => { laying?.place.free(); laying = null; };
  const wayOut = lite ? null : createWayOut({ scene: world.scene, get camera() { return world.camera; }, player: () => world.player(),
    lay(next) { if (laying || through || outro?.done) return; const fit = hasOther(next.map) && other.fit, work = hasOther(next.map) ? other.work : null; laying = { id: mapOf(next.map), next, place: takeOther(next.map) || createPlace(mapOf(next.map), lite, lean ? 'low' : cfg.quality), waits: true, work, there: fit }; if (!fit) lay(laying); }, ready: () => !!laying?.there && !outro?.done, drop() { if (laying?.waits) unlay(); },
    cross(next) { came = { ...cfg }; if (laying) laying.waits = false; through = 1; const same = mapOf(cfg.map) === mapOf(next.map); api.configure(next); if (same) { outro = null; pace.clear(); sim.reset(); world.snap(true); } /* the race in Tokyo: the city stands already */ const B = sim.S.B; B.V = B.wf = B.wr = OUT.to.V; onEvent({ type: 'through', word: false }); }, there: () => !held && world.place.made && warm.have(), hold() { held = performance.now() + 3000; },
    lens(f) { if (fx.photo === f) return; fx.photo = f; world.recut(); }, after(f) { fx.after = f; }, said: () => onEvent({ type: 'through', word: true }) });

  const stillNow = () => reduced && sim.mode === 'attract';
  /** the lobby of the race of light without a loop: what stands far back under its cloth is made in small pieces after the settled frame, and then that frame is drawn once more */
  let sewing = 0, sewn = ''; const sew = () => { if (sewing || !world.light?.stage?.root.visible) return; sewing = setTimeout(() => { sewing = 0; if (gone || !stillNow()) return; const w = fx.wins || []; if (!world.other(8, !!(w[0] && w[1]))) sew(); else if (sewn !== (sewn = `${cfg.car}${w}`)) still(); }, 30); };
  function still() {
    if (fx.view !== 'showroom') for (let i = 0; i < 60; i++) sim.step(STEP);
    const was = fx.orbit; if (fx.view === 'showroom' && was == null) fx.orbit = 0.6;
    fx.full = false; for (let i = 0; i < 30; i++) world.update(sim, 0.05, fx); draw(0); fx.orbit = was; emitTick(); sew();
  }
  const clearInput = () => Object.keys(input).forEach((k) => { input[k] = typeof input[k] === 'boolean' ? false : 0; });
  const music = () => cfg.music && (!cfg.radio || cfg.radio === 'synth');

  async function lay(L) { // the same work as in a tunnel (place.js, spread): shaders side by side, drawings in strips, every house once where nobody sees it
    const under = () => L.waits && !sim.S.done, work = L.work || world.beside(L.place, L.waits); let t = performance.now(); // under: it is laid while he rides, and nothing may be felt of it
    // how much of a picture's time it may take: a small share of it, so a machine that draws slowly is not still laying when he rides home. In the full white nothing can be seen to stand still: there the city goes first
    const share = () => { const f = Math.min(400, frameAvg || 16), white = L.waits && sim.S.light?.out?.white >= 1; return shade ? [24, 1.6e7] : white ? [Math.max(30, f * 1.2), 1.6e7] : under() ? [Math.max(4, f * 0.2), 1.2e6 * Math.max(1, f / 20)] : [Math.max(9, f * 0.4), 4e6 * Math.max(1, f / 20)]; };
    for (let k = share(); !work(k[0], null, k[1]); k = share()) { await (shade || performance.now() - t < 5 ? pause(shade ? 0 : 8) : breathe()); if (laying !== L || gone) return; t = performance.now(); }
    if (laying === L) { L.there = true; if (!L.waits) api.configure(L.next); }
  }

  /** no patience at all, for the test hooks: every car, every shader asked for, every wall across */
  function everything() { world.place.now(); while (extras.length) if (extras[0](Infinity)) extras.shift(); ahead = AHEAD.length; warm.look(Infinity); warm.more(true); warm.ship(Infinity, Infinity); rise(true); }

  /** the photo mode looks where the drive never did: the city round its camera is handed over as well. True when the picture has to be taken again */
  function fetch(ms) {
    const p = world.camera.position, b = warm.sent(), w = warm.counts().waiting, r = risen; if (stocked) rise(ms > 100); if (risen !== r) { ladder.step(1); told(); } if (!world.place.made) { world.place.some(ms); return true; } warm.at(p.x, p.z); warm.more(false, 3);
    if (!warm.round(1200)) warm.ship(ms > 100 ? Infinity : 4e6, ms); return warm.sent() !== b || warm.counts().waiting !== w || risen !== r;
  }

  let hushed = false;
  const api = {
    input, card: named,
    prepare, open() { shut = false; opened = performance.now(); world.snap(); if (opts.view === 'showroom') extras = world.stock(); if (stillNow()) { still(); (async () => { while (!gone && api.stocking(true)) await pause(30); if (!gone && !running) draw(0); for (let i = 0; i < 900 && !gone && !running && !rise(); i++) { stock(); await pause(30); } if (!gone && !running) draw(0); })(); } else if (opts.view !== 'showroom') warm.standIn(true); },
    /** is something still missing that a drive would want? hurry: somebody has pressed Drive and is waiting. Nobody waits longer than six seconds for a shader, but a street with holes in it is not a street: its walls are waited for, on a slow machine a little longer. Whoever presses again (skip) does not wait at all */
    stocking(hurry, skip) { const now = performance.now(); if (skip && world.place.made) hurried = grown = now - 20000; else if (hurry && !hurried) hurried = now; if (!running || paused) { stock(); tick++; } if (ready()) return false; return !world.place.made || now - Math.max(hurried || opened, grown) < (warm.have(true) ? 6000 : 20000); },
    start() { if (!stillNow()) start(); if (goes && !goes.gone) { goes.gone = true; setTimeout(() => { if (!gone) onEvent({ type: 'pad-start' }); }, 300); } }, // the address asks for a race: as if somebody had pressed Drive
    /** straight into a race of light, from wherever you are: id 'light-tokyo' or 'light-field', rider = one of the six or nothing. Nothing of it is kept. Returns S.light */
    light(id = 'light-tokyo', rider = null, hard = false) { api.lobby(0); api.configure(settingsFor(id, rider, hard)); api.setView('chase'); api.setMode('play'); api.restart(); return sim.S.light; },
    /** the change in the garage: way 1 into the race of light, -1 out of it, 2 = the first machine comes out (reveal.js), 0 = put away. From here on the picture is told the time every frame (render/field/switch.js), and at HIT, 2000 ms, onEvent hears { type: 'lobby', way, hit: true }. on = false in the event that opens it */
    lobby(way) { if (!way) { if (change) world.light?.change(null, 0, fx.full); change = null; return; } change = { way, t: 0, hit: false, turn: createTurn(way) }; if (way === 1) world.soon?.(); api.wakeSound(); handle({ type: 'lobby', way, hit: false }); },
    /** how far the change is, ms, and null when there is none. hurry: a press goes straight to its end */
    get changing() { return change ? change.t : null; }, hurry() { if (change && change.t > 200) change.t = Math.max(change.t, wayEnds(change.way)); },
    pause() { hush(); if (!paused) stood = performance.now(); paused = true; audio?.quiet(); radio?.quiet(); audio?.feel(0, false, true); },
    resume() { api.develop(null); paused = false; if (opening?.at && stood) opening.at += performance.now() - stood; if (stood) world.waited(performance.now() - stood); stood = 0; /* the grid waited too */ if (!mute) unheard = heard1; /* an entrance goes on, and so does its sound */ last = performance.now(); if (!stillNow() && !running) start(); },
    isPaused: () => paused,
    restart(seed) {
      if (laying?.waits) unlay(); wayOut?.stop(); clearInput(); hush(); shown = false; flag = -1; opening = fx.sweep = null; outro = null; nabbed = null; noTake(); world.setOutro(null); post.lens.uFade.value = 0; pace.clear();
      sim.reset(typeof seed === 'number' ? seed : undefined); learnt = 0; world.snap(); paused = false;
      if (stillNow()) { running = false; cancelAnimationFrame(raf); still(); return; }
      if (!running) start(); emitTick();
    },
    /** whole again, on the move (sim.js, fix) */
    fix() { if (!sim.fix()) return false; world.mend(); audio?.sfx('fixed'); rumble(0.3, 90); return true; },
    cycleCam() { if (fx.scene) noTake(); fx.cam = CAMS[(CAMS.indexOf(fx.cam) + 1) % CAMS.length]; world.recut(); return fx.cam; },
    setCam(c) { if (CAMS.includes(c)) { if (fx.scene) noTake(); fx.cam = c; world.recut(); } },
    orbit(a) { fx.orbit = a; if (stillNow() && !running) still(); },
    /** where the car sits in the showroom and closing shots: -0.5..0.5 of the screen, and how close */
    frame(f) { fx.frame = f; if (!running || paused) draw(0); },
    /** photo mode: everything stands still as it is and d.draw() makes the pictures, until null gives back the drive to the very frame. The music plays on */
    develop(d) {
      if (d && dark) api.develop(null); if (d) { world.sharpen(Infinity); /* a photograph is of the near form */ api.pause(); audio?.feel(0.35, false, false); clearInput(); if (world.leave()) { move(1e-7); entrances(); } /* it was on its way in: it stands on its mark, and the lens is set up from there */ world.hold(true); wayOut?.shot(true); dark = d; return; } if (!dark) return;
      const was = dark; dark = null; was.close(); fx.photo = null; world.hold(false); wayOut?.shot(false); for (let i = 0; i < 17; i++) padWas[i] = true; resize(); draw(1e-7); // a button still down is not a new press
    },
    /** for the pictures on the livery buttons (render/portrait.js): your car as it stands there. null while the renderer is gone */
    get booth() { return gone || lost ? null : { renderer, v: world.player(), full: !lite }; },
    /** what the photo mode works with */
    get darkroom() { return { renderer, canvas, fx, sim, world, warm, bloom: post.bloom, sight: post.sight, small: post.small, rungs: post.rungs, on: ladder.on, cfg: () => cfg, still(dt) { move(dt); if (fx.photo && world.outro()) { const c = world.camera; fx.photo(c); c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld(); } /* the closing shot has a lens of its own */ settlePlaces(world.scene); }, fetch, pixelRatio, samples: q().samples, bus: () => audio?.bus() }; },
    setView(v) { if (v === 'showroom') { if (laying?.waits) unlay(); if (through) api.configure(came); if (goes?.gone && fx.view !== v) { const own = ours, far = mapOf(own.map) !== mapOf(cfg.map); goes = null; globalThis.history?.replaceState?.(globalThis.history.state, '', askedOut(globalThis.location.hash)); api.configure(far ? { ...own, map: cfg.map, mode: 'roam', route: null, start: null } : own); if (far) api.configure(own, true); } } wayOut?.stop(); hush(); if (takes.on) noTake(); if (v === 'showroom') { climb(); audio?.quiet(); radio?.quiet(); } fx.view = v; world.snap(v !== 'showroom'); if (stillNow() && !running) still(); },
    setMode(m) {
      sim.setMode(m); hurried = 0; if (m === 'play' && !(SCENE?.field && lightOf(cfg))) letOther(); if (m === 'play') climb(); if (m === 'play' && self() && card === 'strong') { const s = G.scale; G.reset({ scale: Math.max(s, 1) }); if (ladder.level < ladder.top) ladder.reset(); if (G.scale !== s) resize(); } /* what the card said while it dozed in the garage does not hold for the road */ if (m === 'play') { world.sharpen(Infinity); warm.standIn(true); if (stocked !== 'all') held = performance.now() + 8000; } // nobody drives off in the far form of his car, or into a street of which only the lamps are there: see frame()
      if (m === 'play' && audio) { audio.unlock(); audio.configure({ sound: cfg.sound, music: music(), volume: cfg.volume }); if (music()) audio.musicStart(); }
      if (m !== 'play') { audio?.quiet(); radio?.quiet(); audio?.feel(0.35, false, false); }
    },
    /** soon: another map may take its time. It is laid beside the one you look at and changes places with it when it is ready */
    configure(next, soon = false) {
      if (!soon || lightOf({ ...cfg, ...next })) shade = false;
      through = through === 1 ? 2 : 0; /* 1 = this very call takes him across (wayOut) */ if (!through) wayOut?.stop(); if ((goes && !through) || lightOf({ ...cfg, ...next })) next = settled({ ...cfg, ...next }); const was = cfg.car; if (next.car && next.car !== cfg.car) picked = true; if (world.entering() && (next.effects === 'reduced' || (next.map && mapOf(next.map) !== mapOf(cfg.map)))) { const drive = fx.view !== 'showroom'; world.leave(); hush(); if (drive) onEvent({ type: 'intro', i: -1 }); }
      const to = mapOf(next.map || cfg.map); let laid = null; if (to !== mapOf(cfg.map) && hasOther(to) && other.place.half && (!next.quality || next.quality === cfg.quality)) { laid = other.place; other = null; if (laying) { laying.place.free(Infinity, world.place, laid); laying = null; onEvent({ type: 'laying', on: false }); } soon = false; } /* it is there: they change places at once */
      if (soon && running && !shut && to !== mapOf(cfg.map)) { if (laying?.id === to) laying.next = next; else { laying?.place.free(); laying = { id: to, next, place: takeOther(to) || createPlace(to, lite, lean ? 'low' : cfg.quality) }; lay(laying); onEvent({ type: 'laying', on: true }); } return; }
      if (laying && !(laying.waits && !through && to === mapOf(cfg.map))) /* the city he will ride home into is being laid: another song or lens does not throw it away */ { if (laying.id === to) { laid = laying.place; if (!laid.half) laid.now(); } else laying.place.free(); laying = null; onEvent({ type: 'laying', on: false }); }
      const pq = cfg.quality, pm = mapOf(cfg.map); cfg = { ...cfg, ...next }; if (reduced) cfg.effects = 'reduced';
      learnt = 0; sim.configure(cfg); if (mapOf(cfg.map) !== pm) changeMap(laid, pm); else world.applyConfig(dark ? dark.dress(cfg) : cfg); if (fx.view === 'showroom' && stocked !== 'all') { const at = `${cfg.map} ${startOf()}`; if (at !== aimed) { aimed = at; ahead = 0; } }
      if (audio) { audio.configure({ sound: cfg.sound, music: music(), volume: cfg.volume }); if (sim.mode === 'play') (music() ? audio.musicStart() : audio.musicStop()); }
      if (pq !== cfg.quality) { letOther(); lean = least = false; effective = graded(); G.reset(limits()); ladder.reset({ quality: effective, now: true }); rebuild(); }
      if (next.car && next.car !== was && fx.view === 'showroom' && !paused) { world.leave(); if (!change && !lightOf(cfg)) arrive(); }
      if (stillNow() && !running) still(); else if (!running || paused) draw(0);
    },
    /** the same settings again, with another song, lens or sound in them, while he rides home: only that is taken over, the ride goes on */
    riding(next) { if (!through) { api.configure(next); return; } came = { ...came, ...next }; through = 1; api.configure({ ...next, ...arrivesOn(cfg.light), start: cfg.start }); },
    /** the machine has changed and its place has not come yet: black until it has. False when it is there already, so that both can change in one picture */
    waitFor(map, dark) { if (hasOther(map) && other.place.half) return false; shade = !!dark && running && !stillNow(); return true; }, get kept() { return other ? { id: other.id, half: other.place.half, fit: other.fit } : laying && { id: laying.id, half: laying.place.half, fit: !!laying.there, laying: true }; },
    park() { sim.park(); },
    /** the grid, looked over before the lights. False when there is nobody to show, or nothing may move */
    openGrid() { const S = sim.S; if (cfg.effects === 'reduced' || S.roam || !S.rivals.length || !(S.count > 0)) return false; opening = fx.sweep = { t: 0, i: -1, light: !!S.light, foes: [...S.rivals].sort((a, b) => b.d - a.d) }; return true; },
    skipGrid: () => shut3(),
    /** the bike comes in, if it is one of the two that do. False when nothing will move */
    enter: () => arrive(),
    setGhost(g) { sim.setGhost(g); },
    /** test hook: run the game forward by `sec` seconds, then draw one frame */
    /** test hook: how long each slice of building the next map took. work(true) starts counting */
    work(on) { if (on != null) { work.on = on; work.worst = work.swap = 0; work.all.length = 0; } return { ...work, building: !!coming, leaving: world.leaving() }; },
    advance(sec, dtDraw = 1 / 30, picture = true) { world.sharpen(Infinity); /* whoever steps the clock by hand is taking a picture: the near form */
      if (stocked !== 'all') everything(); held = 0; feed(); let left = sec;
      while (left > 1e-6) { const d = Math.min(dtDraw, left); advanceSim(d); entrances(); pass(d); stepOutro(d); wayOut?.step(sim.S, d, isPhone(), cfg.effects === 'reduced'); if (wayOut) fx.open = wayOut.open; move(d); left -= d; } dash();
      if (picture) draw(1e-4); emitTick();
    },
    /** the radio, and a way to work its buttons from a click (browsers only allow sound after one) */
    get radio() { return audio?.radio; }, skipScene, endScene,
    tune(cmd) { if (!audio) return; audio.unlock(); cfg = { ...cfg, music: true, radio: 'synth' }; audio.configure({ sound: cfg.sound, music: true, volume: cfg.volume }); if (cmd === 'next') audio.radio.next(); if (cmd === 'prev') audio.radio.prev(); audio.musicStart(); },
    uiSound(n, taken) { audio?.unlock(); if (TAPS[n]) audio?.light({ type: n, list: TAPS[n](taken) }); else audio?.sfx(n); },
    /** a finger is on the switch: the page may make sound from here on, and what it needs for that is made before the first picture of the change */
    wakeSound() { if (!audio) return; audio.unlock(); audio.configure({ sound: cfg.sound, music: music(), volume: cfg.volume }); }, struck() { api.wakeSound(); audio?.light(HIT_ALONE); },
    /** test hook: something happens on the road, by hand */
    cue: (e) => handle(e), takes,
    state: () => sim.S, get sound() { return audio; }, get sim() { return sim; }, get scene() { return world.scene; }, get camera() { return world.camera; }, get world() { return world; }, fx,
    quality: () => effective, sink,
    /** how much of each effect stands now, 0..1. By hand, for pictures and tests: fx.pin = 'all', 'none', 'shadow+ao', a number of rungs, or null (render/ladder.js) */
    effects: () => ladder.all(), ladder, costs,
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs?.length, card, clock: !clock.off, scale: +G.scale.toFixed(2), warm: warm.counts(), pixelRatio: +renderer.getPixelRatio().toFixed(2), size: [canvas.width, canvas.height] }),
    ways: () => ways, mapId: () => (goes && wished ? mapOf(wished) : mapId), get lens() { return post.lens; }, get mode() { return sim.mode; },
    /** the sound goes at once, the rest may take its time. Once only: by then another engine may have the radio */
    hush() { if (hushed) return; hushed = true; audio?.quiet(); radio?.quiet(); audio?.musicStop(); },
    destroy() { wayOut?.dispose(); for (const k of ['pointerdown', 'keydown']) window.removeEventListener(k, nudge, true); running = false; gone = true; clearTimeout(again); laying?.place.free(); laying = null; letOther(); cancelAnimationFrame(raf); ro.disconnect(); api.hush(); leave(); post.dispose(); world.dispose(); warm.dispose(); if (!lite) letShaders(); letGo(renderer); },
  };
  ro.observe(canvas);
  if (stillNow() && !shut) still();
  return api;
}
