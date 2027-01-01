// REDLINE simulation: the race itself. Pure logic, fixed step, seeded: no rendering, no DOM. Metres and seconds.
// Everything on the road has d = distance driven from the start line (it keeps counting over the laps; s = wrap(d)) and
// x = metres right of the centre line. The player can also be on a shortcut: pi = 1 or 2, with bs = distance along it.
import { CARS, DIFFICULTY, WEATHER, MODES, RIVALS, BRAWLERS, rideIn, LAUNCH, NITROUS, SHIFT, CHAIN, SLOW, tuned, worked } from './config.js';
import { stepBody, freshBody, gripAt, stopAt, pullAt, wheelFor, gearTop, gearsOf, setTravel, nudge, DT, WHEELIE } from './physics.js';
import { box, boxOf, boxBack, bodyBox, bodyBack, strike, overlap, wall, glance, RUB, shaken, scrape, skid, jar, settle as land, edgeSlope, stepped, way, across, along, behind, heading, FACE, GRAB, jam } from './hits.js';
import { createPolice, UNITS } from './police.js';
import { garageOf, carOf, isReal, unitFor } from './real.js';
import { createRoam } from './roam.js';
import { createDuel } from './duel.js';
import { createRacers, rideOf } from './racers.js';
import { createBrawl } from './brawl.js';
import { createFoot, ON_FOOT } from './foot.js';
import { createPatrol } from './patrol.js';
import { createDen } from './safehouse.js';
import { HOLD } from './track/build.js';
import { onKerb } from './track/kerbs.js';
import {
  main, paths, ways, corners, sample, wrap, mainS, inTunnel, districtAt, lineAt, LAP_LENGTH as L, speedProfile, profileSteps,
  FILE_SPOTS, BLOCKS, SECTORS, WALL, curvature, rise, DISTRICTS, ATTRACT, HOME, mapId, flipped, lapOf, useMap, openLinks, isOpen, MAPS,
} from './track/circuit.js';
import { raced, planOf, MARKS } from './track/routes.js';
import { fieldOf } from './field.js';
import { foesOf, steel } from './last.js';
import { lookOf, sizeOf } from './road.js';
import { LIGHT, RIDE, REST } from './light.js';
import { createLight } from './light-race.js';
import { HOLD as PACK } from './pack.js';

export const STEP = DT;
export let TOTAL_FILES = 10; // set from the map each time a run is set up
// The track names above are live: after useMap() they are the new map's, and reset() starts afresh on it.
export const MAX = 70; // the cruise dial on Night Shift is a fraction of this (252 km/h)
const GRID = [-12, -21, -30, -39];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const wrapA = (a) => (a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a);

export function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// the fastest speed at every point of the racing line, for one car on one map
const PROFILES = new WeakMap(); let pending = null; // pending: one that is being worked out in slices (learn, below)
const setOf = () => { let set = PROFILES.get(main); if (!set) PROFILES.set(main, (set = {})); return set; }, profileKey = (car) => `${car.name}|${car.grip}|${car.brake}|${car.mass}|${car.gearing}|${car.top}`;
const asks = (car) => { const m = car.bike ? 0.88 : 0.94; return { lat: car.grip * m, aero: (car.aero || 0) * m, brake: (v) => stopAt(car, v) * 0.88, pull: (v) => pullAt(car, v), top: car.top }; };
function profile(car) { const set = setOf(); return (set[profileKey(car)] ||= speedProfile(asks(car))); }
/** the same car on a wet road: less grip, longer braking, and the engine it always had. Flat out on a straight the rain costs nothing, in the bends and before them it does */
const DAMP = new WeakMap(), damp = (car) => { let c = DAMP.get(car); if (!c) DAMP.set(car, (c = { ...car, grip: car.grip * WEATHER.rain.grip, aero: (car.aero || 0) * WEATHER.rain.grip, brake: car.brake * WEATHER.rain.brake })); return c; };
/** the same for cars that will be asked about soon, so many milliseconds at a time: the first patrol of the night must not hold up a picture. True when all are known */
function learn(cars, ms) {
  const set = setOf(), t0 = performance.now();
  for (const car of cars) { const k = profileKey(car); if (set[k]) continue; if (pending?.k !== k || pending.set !== set) pending = { k, set, work: profileSteps(asks(car)) }; for (;;) { const r = pending.work.next(); if (r.done) { set[k] = r.value; pending = null; break; } if (performance.now() - t0 >= ms) return false; } if (performance.now() - t0 >= ms) return false; }
  return true;
}
/** races are run in one class: the others turn up in their own cars, brought to the power, the tyres and the brakes of yours. Real figures lie minutes a lap apart */
const inClass = (of, you) => ({ ...you, w: of.w, l: of.l, power: of.power, wide: of.wide, cd: 0 });
const LANES4 = [-0.75, -0.25, 0.25, 0.75];
export const SIZES = { truck: sizeOf('lorry'), bus: sizeOf('bus'), van: sizeOf('box'), sedan: sizeOf('saloon'), hatch: sizeOf('hybrid'), cab: sizeOf('cab') }; // width, length and weight, as they are drawn

export function createSim(opts = {}) {
  const emit = opts.onEvent || (() => {});
  let mode = opts.mode || 'attract';
  let cfg = { mode: 'race', car: 'wedge', difficulty: 'street', weather: 'clear', assist: false, police: true, ...(opts.config || {}) }; const saddle = () => { const car = rideIn(cfg.mode, cfg.car, cfg.bike); if (car !== cfg.car) cfg = { ...cfg, car }; }; saddle();
  // the raw controls. axis is analogue (pad, touch drag); hand = handbrake; shiftUp, shiftDown and reset act once per press
  const input = { left: false, right: false, up: false, down: false, hand: false, boost: false, axis: 0, throttle: 0, brake: 0, auto: false, shiftUp: false, shiftDown: false, reset: false, slow: false, punchL: false, punchR: false, wheel: false };
  const S = {};
  const inp = { steer: 0, throttle: 0, brake: 0, hand: false, boost: false, wheel: false, gup: false, gdn: false, analog: false };
  const env = { grip: 1, brake: 1, k: 0, x: 0, cam: 0, slope: 0, az: 0, wet: false, kerb: false, draft: 0, boost: 0, canBoost: true, assist: 0, help: 0, manual: false, top: 1, locked: false };
  const ev = {};
  const P = {}, Q = {};
  const KS = {};
  let rnd = Math.random;
  let ghost = null;
  const home = !!opts.home; // the autopilot behind the home page: starts at the map's HOME and holds its speed there for a while

  const rules = () => MODES[cfg.mode] || MODES.race;
  const diff = () => DIFFICULTY[cfg.difficulty] || DIFFICULTY.street;

  // ------------------------------------------------------------------ setup
  function driver(o) {
    return { d: 0, x: 0, V: 0, vx: 0, yaw: 0, yawR: 0, roll: 0, tx: 0, think: 0, boost: 0, boostCd: 6 + rnd() * 6, wide: 0, press: 0, defend: 0, side: 0, brake: false, hit: 0, w: 1.95, l: 4.5, mass: 1.25, kind: 'rival', beta: 0, tow: 0, ...o };
  }

  /** what a rival's machine can do: your class on Balanced, its own true figures on Real. A street fight stays in one class on both, or nobody would ever be beside you */
  const rivalSpec = (car) => (isReal(cfg) ? { ...garageOf(cfg)[car], cd: 0 } : inClass(CARS[car], CARS[cfg.car] || CARS.wedge));
  function reset(seed) {
    rnd = seed != null ? mulberry(seed) : Math.random;
    TOTAL_FILES = FILE_SPOTS.length;
    const R = rules(), play = mode === 'play', roam = play && !!R.roam, race = play && !roam ? raced(cfg.mode, mapId, cfg.route) : null, lit = !!race?.light; // lit: the race of light (light.js). One machine for all six, and rules of its own (light-race.js)
    const car = lit ? LIGHT : tuned(worked(carOf(cfg), R.brawl ? cfg.fight?.kit?.tune : 0), cfg.tune), way = race && !race.full ? race : null, plan = way && planOf(way), T0 = plan && !way.loop ? plan.from : 0, solo = way?.field === 1;
    openLinks(roam); useMap(mapId, roam ? !!cfg.start?.flip : !!way?.back, way);
    const rivals = play && R.rivals && !solo, duel = way?.kind === 'duel' && rivals, len = plan ? (way.loop ? L : plan.len) : L, laps = way ? (R.laps ? ((way.loop || lit) && !R.rolling ? way.laps : 1) : 0) : R.laps, foes = rivals && !R.brawl && !lit ? fieldOf(cfg, race) : [], grid = duel ? -12 : lit ? -37 : R.brawl ? -40 : GRID[foes.length]; // foes: who, and in what (field.js). one against one starts side by side
    Object.assign(S, {
      time: 0, heldT: -9, raceT: 0, count: play && !R.rolling && !roam ? 3.4 : 0, lastCount: 9, revs: 0.16, launch: '', roll: play && !!R.rolling, held: false, // roll = already moving, the clock starts at the line
      mode: cfg.mode, laps, lap: 1, lapT: 0, bestLap: 0, lapTimes: [], splits: [], allSplits: [], sector: 0,
      // the race you are in: where its line is (from), how long one lap of it is, and where it ends (0 = nowhere). route = null on a full lap and in free drive
      route: way, from: T0, len, end: laps ? T0 + laps * len : 0, sectors: plan ? plan.sectors.map((q) => ({ ...q, s: (q.s / plan.len) * len })) : SECTORS, goal: null, duel: null, shutBehind: way && !way.loop && !lit && !R.rolling ? 78 : 0, light: null,
      pi: 0, bs: 0, d: play ? T0 + (rivals ? grid : R.rolling ? -100 : -12) : home ? HOME.s : (seed != null ? 40 : ATTRACT[Math.floor(rnd() * ATTRACT.length)]), x: rivals ? (duel ? 2 : foes.length % 2 || R.brawl || lit ? 2.6 : -2.6) : 0,
      B: freshBody(car), car, boost: play ? NITROUS.start : 0, draft: 0, hp: 1, best: 0, over: false, overT: 0, reason: '', done: false, doneT: 0,
      found: [], files: 0, nearMisses: 0, wheelBest: 0, tipping: false, looped: 0, driftBest: 0, driftTotal: 0, idle: 0, score: 0, chainBest: 0, chain: { live: false, pts: 0, mult: 1, t: 0, gap: 0, swaps: 0, links: 0, word: '' }, perfects: 0, calm: play ? SLOW.start : 0, calmOn: false, calmLet: true, deep: 0, slowed: false, slowLaps: [], towT: 0, airT: 0, top: 0, dist: 0, hits: 0,
      cars: [], through: [], run: null, rivals: [], patrol: [], foot: null, posts: [], snapped: [], chaseCd: play ? 18 : 0,
      blocks: BLOCKS.map((b) => ({ ...b, gone: 0, vs: 0, vx: 0 })),
      pos: 1, field: 1, uid: 1, nextT: 0, wallT: 0, steelT: 0, wall: 0, pin: 0, daze: 0, offT: 0, offOf: 0, again: 0, againV: 0, vWas: 0, downV: 0, jam: 0, jamT: 0, jamSide: 0, jamHit: 0, down: 0, downSide: 0, downR: 0, dam: null, damT: -9, damOf: null, damSide: 0, tryT: 0, blowT: -9, beatT: -9, rubs: null, tipR: 0, tipP: 0, tipRv: 0, tipPv: 0, kerb: false, off: 0, sand: false, wide: false, wideV: 0, grassT: 0, handT: 9, home: 0, backT: 0, backV: 0, shake: 0, flash: 0, slow: 0, safe: 0, scene: null, ghost: 0,
      roam, next: null, wet: false, tunnel: false, district: 'skyway', corner: null, fork: null, brakeLight: false,
      ghostAt: null, rec: [], recs: [], recT: 0, speed: 0, z: 0, auto: null, hurtT: 0, posT: -9, pressT: 0, wrong: 0, stuck: 0, gWas: 0, resetWas: false, wetNow: false,
      record: ghost ? ghost.length / 40 : 0, // seconds of the lap to beat, 0 = none yet
    });
    if (rivals) {
      const side = duel ? 2 : 2.6; S.rivals = foes.map((q) => ({ ...RIVALS[q.i], car: q.car, idx: q.i })).map((r, i) => driver({ ...r, d: T0 + (duel ? -12 : GRID[i]), x: i % 2 ? side : -side, tx: i % 2 ? side : -side, spec: rivalSpec(r.car), w: CARS[r.car].w, l: CARS[r.car].l, mass: CARS[r.car].mass }));
      if (lit) { S.light = neon.start(way); S.rivals = neon.field().map(driver); neon.ready(); }
      S.field = 1 + S.rivals.length; S.pos = duel ? 1 : S.field;
    }
    if (solo && R.rivals) { S.goal = { kind: way.kind, value: 0, marks: RIVALS.map((r, i) => ({ name: r.name, v: way.kind === 'speed' ? Math.round(way.marks[i] * (0.5 + 0.5 * MARKS[cfg.difficulty])) : Math.round((way.marks[i] * MARKS[cfg.difficulty] ** 2) / 100) * 100 })) }; S.field = 4; S.pos = 4; }
    if (!play) { S.auto = driver({ d: S.d, V: home ? HOME.V : Math.min(34, lineSpeed(profile(car), S.d) * 0.94), spec: car, w: car.w, l: car.l }); S.B.V = S.auto.V; }
    if (S.roll) { S.B.V = 50; S.B.gear = 1; while (gearTop(car, S.B.gear) < 52) S.B.gear++; S.B.rpm = 50 / gearTop(car, S.B.gear); }
    if (roam) { S.d = cfg.start?.s ?? HOME.s; sample(main, S.d, P); S.x = -P.bl * 0.5; }
    if (R.brawl && rivals) { S.rivals = foesOf(cfg).map((r, i) => { const c = CARS[r.car], x = i % 2 ? 2.6 : -2.6; return driver({ ...r, idx: i, d: T0 - 12 - 4.5 * i, x, tx: x, spec: inClass(c, carOf(cfg)), w: c.w, l: c.l, mass: c.mass }); }); S.field = S.pos = 1 + S.rivals.length; }
    S.nextT = S.d + (roam ? 60 : play ? 260 : 120);
    police.reset(); wander.reset(); if (duel) head.menu(way); minds.reset(duel); den.reset(); fight.reset(!!R.brawl && rivals); if (cfg.fight?.last) steel(S.rivals[0]); patrol.reset();
    settle();
  }

  /** where the player is on the main lap, 0..L */
  const lapS = () => wrap(S.d);
  const near = (m) => m + L * Math.round((S.d - m) / L); // the same place on the lap you are on
  const speedS = () => S.B.V * Math.cos(S.B.phi);

  function settle() {
    if (S.pi) sample(paths[S.pi], S.bs, P); else sample(main, lapS(), P);
    S.district = districtAt(paths[S.pi], S.pi ? S.bs : S.d);
    S.tunnel = inTunnel(S.pi, S.pi ? S.bs : S.d);
    S.speed = S.B.V;
  }

  // ------------------------------------------------------------------ traffic: ordinary cars, one lane each, never side by side
  function spawnTraffic() {
    const R = rules(), t = mode === 'play' ? R.traffic * diff().traffic * (S.route?.traffic ?? 1) : 0; // the autopilot has the road to itself: it cannot be hit, so it must never meet anything
    if (!t || S.done) return;
    if (S.roam) { wander.traffic(t); return; }
    while (S.nextT < S.d + 720) {
      const s = wrap(S.nextT), dist = DISTRICTS[districtAt(main, s)];
      const base = dist.gap || 150;
      const at = S.nextT;
      S.nextT += (base * (0.7 + rnd() * 0.8)) / t;
      if (mode === 'play' && S.end && at > S.end - 60) continue;     // the run to the flag stays clear
      if (!dist.gap) continue;
      const slow = dist.slow, r = rnd(), kind = r < 0.16 && !slow ? 'truck' : r < 0.42 ? 'van' : r < 0.72 ? 'sedan' : 'hatch';
      const any = LANES4[(rnd() * (slow || kind === 'truck' ? 2 : 4)) | 0], f = dist.lanes === 2 ? -0.5 : any; // everybody keeps left: in a street the right-hand half is not theirs, on the expressway it is for passing. A mountain road has one lane each way
      const V = (slow ? 15 : 23) + rnd() * 7 + (slow ? 0 : f * 3) - (kind === 'truck' ? 3 : 0);
      if (S.cars.some((c) => Math.abs(c.d - at) < 24)) continue;
      sample(main, s, Q);
      addCar(at, f, kind, V);
      if (R.brawl && (slow || dist.lanes === 2) && rnd() < 0.55 && (sample(main, wrap(at + 40), Q), true)) addCar(at + 40, dist.lanes === 2 ? 0.5 : LANES4[2 + ((rnd() * 2) | 0)], rnd() < 0.3 ? 'van' : 'sedan', 14 + rnd() * 5, -1); // a street fight is on an open road: in the streets and on the mountain the other half of it comes towards you
    }
  }
  /** f = where across the road, -1..1. In free drive a car also has dir: -1 comes towards you, and its V is negative. pi: on that link road, at metres along it (S.through; everybody else is on the lap, S.cars) */
  function addCar(at, f, kind, V, dir, pi = 0) {
    if (dir) sample(paths[pi], at, Q); const look = lookOf(kind, S.uid), [w, l, mass] = sizeOf(look) || SIZES[kind];
    (pi ? S.through : S.cars).push({ id: S.uid++, d: pi ? near(mainS(pi, at)) : at, ...(pi ? { pi, bs: at } : {}), f, x: f * (f < 0 ? Q.bl : Q.br), V: V * (dir || 1), cruise: V, ...(dir ? { dir } : {}), vx: 0, yaw: 0, yawR: 0, kind, look, paint: (rnd() * 6) | 0, hit: 0, brake: false, passed: false, w, l, mass });
  }
  function stepTraffic(dt) {
    const lie = S.brawl ? foot.lying() : NONE; drive(S.cars, dt, lie.length ? others.concat(lie) : others); // in a street fight they brake for whoever lies on the road, too
    if (S.cars.length && (S.time * 4 | 0) !== ((S.time - dt) * 4 | 0)) S.cars = S.cars.filter((c) => c.d > S.d - (S.roam ? 320 : 110) && c.d < S.d + 1100);
    if (!S.through.length) return;
    inWay.length = 0; for (const c of S.through) inWay.push(c); for (const k of S.cops) if (k.pi) inWay.push(k); if (S.pi) inWay.push(me());
    drive(S.through, dt, inWay);
    S.through = S.through.filter((c) => {
      const b = ways[c.pi - 1]; if (c.pi !== S.pi && Math.abs(c.d - S.d) > 300) return false; if (c.hit ? c.bs >= 0 && c.bs <= b.path.L : c.bs > 12 && c.bs < b.path.L - 12) return true;
      const up = c.bs < 99, m = up ? b.s0 : b.s1; if (m === m && Math.abs(near(m) - S.d) < 400) { c.d = near(m) + (up ? c.bs : c.bs - b.path.L); c.x += up ? b.o0 : b.o1; delete c.pi; delete c.bs; S.cars.push(c); }
      return false; // the end of the link: out onto the lap with everybody else, or on into the tunnel past the last bend you can see
    });
  }
  const at = (o) => (o.pi ? o.bs : o.d), NONE = [];
  /** a wreck that has come to rest, until somebody moves it again: it costs nothing to leave alone */
  const atRest = (c) => c.V * c.V + c.vx * c.vx < 0.0016 && Math.abs(c.yawR) < 0.03;
  /** somebody who has been knocked: no hands, no feet, four tyres dragging it to a stop wherever it was thrown (hits.js, skid) */
  function loose(c, dt, q, hold = 0.85) {
    if (atRest(c)) { c.V = c.vx = c.yawR = 0; return; }
    const b = boxOf(c, boxD), h0 = b.h; skid(b, dt, q.k, hold, Math.hypot(b.vs, b.vx) > 3 ? 0.75 : 0.3); c.V = b.vs; c.vx = b.vx; c.yawR = b.r; c.yaw = wrapA(c.yaw + b.h - h0); c.x += b.vx * dt;
  }
  /** a car against the walls of the road it is on. Rivals and traffic hear about it the way you do */
  function fenced(c) {
    c.pin = 0; const p = paths[c.pi || 0], h = heading(c), far = c.l / 2 * Math.abs(Math.sin(h)) + c.w / 2 * Math.abs(Math.cos(h)) + 0.2; sample(p, at(c), Q); const R = Q.wr + Q.gr + FACE, L_ = Q.wl + Q.gl + FACE; if (c.x + far < R && c.x - far > -L_) return false;
    const b = boxOf(c, boxD), side = c.x > (R - L_) / 2 ? 1 : -1, s0 = b.s, vs = b.vs, vx = b.vx, u = wall(b, side, side > 0 ? R : L_, edgeSlope(c.pi || 0, at(c), side)); if (u === null) return false;
    const far0 = b.x - c.x; if (Math.abs(far0) > 0.3 && stepped(c.pi || 0, b.s, side, 6)) { if (c.eased === S.time) return false; c.eased = S.time; b.x = c.x + Math.sign(far0) * ASIDE(0) * 4 * STEP; } // the wall that begins behind a post moves it over, it does not throw it across
    boxBack(c, b, s0); c.pin = side; if (u > 3) { jar(c, b.h, b.vs - vs, b.vx - vx, b.m); struck(c, Math.hypot(b.vs - vs, b.vx - vx)); if (u > 4 && Math.abs(c.d - S.d) < 90) emit({ type: 'clash', ...spot(b, way), sev: clamp(u / 20, 0, 1), pi: c.pi || 0, s: b.s, mat: stuff(c.pi || 0, b.s) }); }
    return true;
  }
  /** knocked into the mouth of a side road it slides on down that road. The wall between the two does not go through it */
  function astray(c, s0, s1) {
    for (let i = 0; i < ways.length; i++) {
      if (!isOpen[i]) continue; const b = ways[i], on = s0 < b.s0 && s1 >= b.s0 && s1 - s0 < 99, back = s0 > b.s1 && s1 <= b.s1 && s0 - s1 < 99;
      if ((on || back) && (c.x - (b.side > 0 ? Q.br + 0.6 : -(Q.bl + 0.6))) * b.side > 0) { c.pi = i + 1; c.bs = on ? s1 - b.s0 : b.path.L - (b.s1 - s1); c.x -= on ? b.o0 : b.o1; S.cars = S.cars.filter((q) => q !== c); S.through.push(c); return; }
    }
  }
  const STOP = { truck: 5, van: 6.5 }, BEND = { truck: 3.9, van: 5 }; // how hard they brake (a car 8), and how hard they like to go round a bend (a car 5.9)
  /** what this driver can see coming: a bend, taken at a sensible pace. Looked at a few times a second, as far ahead as it takes to slow down */
  function bend(c, D, v, stop) {
    const a = BEND[c.kind] || 5.9, p = paths[c.pi || 0], s = at(c); let cap = 99;
    for (let g = 0, far = (v * v) / (stop * 1.3) + 12; g < far; g += 8) { const k = Math.abs(curvature(p, s + g * D)); if (k > 0.002) cap = Math.min(cap, behind(Math.sqrt(a / k), g - 4, stop * 0.65)); }
    return cap;
  }
  /** everybody ordinary on one road. all = whatever may be in their way there */
  function drive(cars, dt, all) {
    for (const c of cars) {
      const D = c.dir || 1, path = paths[c.pi || 0], stop = STOP[c.kind] || 8; let want = c.cruise, v = c.V * D; // v = forwards for this car, whichever way that is
      sample(path, at(c), Q); let lane = c.f * (c.f < 0 ? Q.bl : Q.br);
      if (c.hit > 0) { c.hit += dt; want = 0; } // knocked: hazards on, rolls to a stop
      else {
        c.vx = c.yawR = 0;
        if (c.halt) want = c.halt > 1 ? 0 : 8; // a closed road: into the outer lane, then stop
        if (c.aside) { want = 0; lane = Math.sign(c.f || -1) * ((c.f < 0 ? Q.bl : Q.br) - c.w / 2 - 0.1); } // two cars are racing here (duel.js): up against the edge until they are by
        if ((c.bendT = (c.bendT || 0) - dt) <= 0) { c.bendT = 0.15; c.bend = bend(c, D, v, stop); }
        want = Math.min(want, c.bend);
        // somebody parked at the edge: round them, if there is room beside you to do it
        if (!c.pi) for (const o of S.posts) { const g = (o.d - c.d) * D, half = (across(o) + c.w) / 2 + 0.45; if (g > -7 && g < 90 && Math.abs(o.x - lane) < half) { const to = o.x - Math.sign(o.x) * half; if (!all.some((q) => q !== c && q !== o && Math.abs(at(q) - at(c)) < (q.l + c.l) / 2 + 3 && Math.abs(q.x - to) < (across(q) + c.w) / 2 + 0.2)) lane = to; } }
        // it can stop for whatever is ahead of it, you included, at any speed it does
        const far = 12 + v * 0.5 + (v * v) / (stop * 1.3);
        for (const o of all) {
          const g = (at(o) - at(c)) * D; if (o === c || g <= 0 || g > far + 6) continue;
          const half = (across(o) + c.w) / 2 + 0.2; if (Math.abs(o.x - c.x) > half && Math.abs(o.x - lane) > half) continue;
          want = Math.min(want, behind(o.V * D, g - (along(o) + c.l) / 2 - 2.5 - v * 0.35, stop * 0.65));
        }
      }
      c.brake = want < v - 0.6;
      if (c.hit) loose(c, dt, Q);
      else { v = Math.max(0, v + clamp(want - v, -stop * dt, 4 * dt)); c.V = v * D; const go = Math.min(2, v * 0.5) * dt; c.x += clamp(lane - c.x, -go, go); /* a car that stands does not move sideways */ }
      if (c.pi) { c.bs += c.V * dt; c.d = near(mainS(c.pi, c.bs)); } else { const s0 = wrap(c.d); c.d += c.V * dt; if (c.hit && c.V) astray(c, s0, wrap(c.d)); }
      if (!c.hit) c.pin = 0; else if (c.V || c.vx || c.yawR) fenced(c);
    }
  }

  // ------------------------------------------------------------------ the other drivers
  const boxA = box(), boxB = box(), boxC = box(), boxD = box();
  const others = []; // everybody on the lap itself. Somebody in a side road is not in anybody's way there
  function gather() {
    others.length = 0;
    for (const c of S.cars) others.push(c);
    for (const r of S.rivals) if (!r.brawl?.down && !r.gone) others.push(r); // somebody lying on the road is not one more thing to crash into
    for (const r of S.patrol) if (!r.brawl.down) others.push(r);
    for (const k of S.cops) if (!k.pi) others.push(k);
    for (const k of S.posts) others.push(k);
    if (!S.pi && mode === 'play') others.push(me());
  }
  const wetAt = (d) => S.wetNow && !S.light && !inTunnel(0, d), limits = (car, d) => profile(wetAt(d) ? damp(car) : car); // the fastest there is for this car, on the road as it is at d
  const wetHere = { grip: 1 }, roadK = (d, x) => { const k = curvature(main, wrap(d)); return k / Math.max(0.5, 1 - x * k); };
  const inWay = [], me = () => { ME.d = S.d; ME.bs = S.bs; ME.pi = S.pi; ME.x = S.x; ME.V = S.B.V * Math.cos(S.B.phi); ME.w = S.car.w; ME.l = S.car.l; ME.yaw = S.B.phi + S.B.beta; return ME; };
  const ME = { me: true, d: 0, x: 0, V: 0, w: 2, l: 4.5 };

  function lineSpeed(prof, d) { const f = (wrap(d) / L) * prof.length, i = f | 0, n = prof.length; return lerp(prof[i % n], prof[(i + 1) % n], f - i); }

  function nextCorner(s) { // the next corner on the lap from s
    let best = null, bd = 1e9;
    for (const c of corners) { let g = c.s - s; if (g < 0) g += L; if (g < bd) { bd = g; best = c; } }
    return [best, bd];
  }

  /** knocked out of its hands: it slides like any car until the driver has it again, and if it is left the wrong way round it has to be turned first */
  function spun(R, dt) {
    const hd = (R.dir || 1) < 0 ? Math.PI : 0, lean = () => Math.atan2(R.vx, R.dir < 0 ? Math.min(-8, R.V) : Math.max(8, R.V)) + (R.beta || 0); let h = heading(R);
    if (R.loose > 0.05 || Math.hypot(R.V, R.vx) > 14 && Math.abs(wrapA(h - hd)) > 0.7) {
      R.loose = Math.max(0.04, R.loose - dt); const b = boxOf(R, boxD); skid(b, dt, Q.k, 0.8, 0.12); R.V = b.vs; R.vx = b.vx; R.yawR = b.r; h = b.h; R.brake = true;
    } else {
      const off = wrapA(h - hd), a = Math.abs(off); if (a < 0.12) { R.loose = 0; R.yaw = wrapA(off - lean() + hd); R.yawR = 0; return false; }
      const turn = Math.sign(-off) * Math.min(a / dt, Math.min(2.4, 0.5 + a * 2.6)), slow = clamp(1 - a, 0.15, 1) * 20; R.yawR = turn; h += turn * dt; const v = R.V * (R.dir || 1); R.V = (R.dir || 1) * (v + clamp(slow - v, -9 * dt, 6 * dt)); R.vx -= clamp(R.vx, -8 * dt, 8 * dt); R.brake = false;
    }
    R.x += R.vx * dt; R.d += (R.V / Math.max(0.5, 1 - R.x * Q.k)) * dt; R.tx = R.x; R.think = 0; R.yaw = wrapA(h - lean()); R.roll *= Math.exp(-dt * 5); fenced(R); return true;
  }
  /** away from the line they are as quick as the papers of the car say, a breath slower than a perfect start of yours */
  const getaway = (c) => { if (!c.go) { let v = 0, t = 0; while (v < 27.8 && t < 12) { v += Math.max(0.4, pullAt(c, v)) * 0.02; t += 0.02; } c.go = c.papers ? clamp(t / (c.papers[2] * 0.92), 1, 1.5) : 1; } return c.go; };
  const GETOFF = 3; // seconds after the lights in which that counts
  /** one computer driver: follows the racing line at `pace`, passes, defends, makes the odd mistake */
  function stepDriver(R, dt, pace, cap = 999) {
    sample(main, R.d, Q); R.nose = (R.nose || 0) * Math.exp(-dt * 7); if (R.loose > 0 && spun(R, dt)) return;
    const spec = R.spec || CARS.wedge, W = (Q.bl - (R === S.auto ? 1.9 : 1.35)) * (S.light ? neon.room(R) : 1), hunts = S.light ? neon.hunted(R) : null, prof = S.light ? neon.snap.limits(R, limits(spec, R.d), cfg.difficulty === 'chill') : limits(spec, R.d);
    const line = clamp(lineAt(R.d + R.V * 0.3), -W, W);
    let base = line;
    if (R.aim) base = clamp(R.aim.x, -W, W); else if (R.defend > 0) { R.defend -= dt; base = R.side * W * 0.72; } else if (R.plan) base = R.plan.side * W * (R.plan.how === 'dive' ? 0.8 : 0.62); else if (R.lit != null && Math.abs(Q.k) < 0.0095) base = R.lit * W; if (hunts !== null) base = clamp(hunts, -W, W); // covering a bend, or on his way past somebody
    const jam = R.brawl && S.count <= 0 ? (R.jam = R.V < 4 ? (R.jam || 0) + dt : Math.max(0, (R.jam || 0) - dt * 2)) > 0.8 : false, lanes = jam ? 41 : 5; // a motorbike does not wait in a jam: it looks for the gap and threads through
    R.think -= dt;
    if (R.think <= 0) {
      R.think = 0.1;
      // look at six places to be: the line and five lanes. Pay for leaving the line, for moving, and for whatever is in the way
      let best = base, cost = 1e9;
      const bend = Math.abs(Q.k) * 60;
      for (let i = -1; i < lanes; i++) {
        const c = i < 0 ? base : jam ? (-1 + i / 20) * W : (-0.9 + i * 0.45) * W;
        let v = Math.abs(c - base) * (0.35 + bend * 0.4) + Math.abs(c - R.x) * 0.22 + Math.abs(c - R.tx) * 0.12 + (S.light ? neon.dear(R, c) : 0);
        for (const o of others) {
          if (o === R) continue;
          const g = o.d - R.d, half = (across(o) + R.w) / 2, near = (along(o) + R.l) / 2;
          if (g > -near - 1 && g < near + 1) { // side by side: do not move into it
            if ((o.x - R.x) * (o.x - c) <= 0 || Math.abs(o.x - c) < half + (jam ? 0.04 : R.aim && R.brawl?.mark === (o.me ? 'YOU' : o.id) ? 0.1 : 0.35)) v += 40; // whom he wants to strike he goes nearer to
          } else if (g > 0) {
            const reach = near + 9 + Math.max(0, R.V - o.V) * 2.3;
            if (g < reach && Math.abs(o.x - c) < half + (jam ? 0.12 : 0.45)) v += 5 + 16 * (1 - g / reach);
          }
        }
        if (v < cost) { cost = v; best = c; }
      }
      R.tx = best; R.own = best === base && !(R.defend > 0) && !R.aim && !(S.light && (R.lit != null || hunts !== null || ((S.light.hard || S.light.glitch) && Math.abs(lineAt(R.d)) > W))); // own = on the racing line, not in a lane of its choosing
      R.blocked = cost > 30;
      // the quick line is the quick line because it is the widest one. In any other lane the bends are tighter, and have to be taken slower
      R.lane = 999; const at = R.own ? R.x : best; if (!R.own || Math.abs(R.x - line) > 1.5) { const g0 = R.G || spec.grip, b = stopAt(spec) * 0.75; for (let g = 0, far = (R.V * R.V) / (2 * b) + 16; g < far; g += 9) { const k = Math.abs(roadK(R.d + g, at)) - 0.004 * Math.max(0, 1 - Math.abs(at - line) / 1.5); if (k > 0.002) R.lane = Math.min(R.lane, behind(Math.sqrt((g0 * (R.aim ? 1 : 0.9 + 0.12 * (R.far || 0))) / k), g - 6, b)); } }
    }
    // speed: the line's own limit, slower when off it, slower behind something it cannot get round
    const cut = lineSpeed(prof, R.d + 25) < lineSpeed(prof, R.d) - 0.6; let want = lineSpeed(prof, R.d + R.V * (cut ? 0.06 - (R.late || 0) : 0.06)) * (pace - (cut ? 0 : (R.late || 0) * 0.06)); // the late braker pays for it on the way out, the early one is on the power sooner
    want *= 1 - Math.min(0.05, Math.abs(R.x - line) * 0.008) * Math.min(1, Math.abs(Q.k) * 60);
    if (R.wide > 0) { R.wide -= dt; want *= 0.88; }
    if (R.boost > 0) { R.boost -= dt; let k = 0; for (let t = -0.5; t < 2.6; t += 0.5) k = Math.max(k, Math.abs(sample(main, wrap(R.d + R.V * t), KS).k)); want = Math.min(want, lineSpeed(prof, R.d + 30)) + (spec.ride?.over ?? NITROUS.top) * clamp(1 - (k * R.V * R.V) / 7, 0, 1); } // nitrous is for the straights: in a bend the tyres have nothing left to spend it on
    want = Math.min(want, cap, R.square ? 999 : (R.lane ?? 999) * (S.light ? 1.12 * Math.sqrt(R.holds || 1) : 1), S.light ? spec.top * PACK.top : 999);
    if (R.chase || (R.aim && Math.abs(R.d - S.d) < 50)) want = Math.max(want, Math.min(cap, S.B.V * Math.cos(S.B.phi) + (R.chase ? 16 : 11), lineSpeed(prof, R.d + 8) * 1.12)); // at your elbow he takes the bend as you take it (brawl.js)
    let tow = 0; R.held = false;
    for (const o of others) {
      if (o === R || (o.brawl && R.brawl)) continue;
      const g = o.d - R.d - (along(o) + R.l) / 2, half = (across(o) + R.w) / 2, close = R.V - o.V;
      if (g > 2 && g < 30 && R.V > 28 && Math.abs(o.x - R.x) < 1.6) tow = 1;
      if (g < -1 || g > 4 + Math.max(0, close) * 5 || Math.abs(o.x - R.x) > half + (jam ? -0.05 : 0.1) || (jam && g > 1.2)) continue;
      // in its way. Going round is better than braking, if there is a lane to go to and the time to get there
      const out = !R.blocked && Math.abs(R.tx - o.x) > half ? (half + 0.2 - Math.abs(o.x - R.x)) / 5 + 0.35 : 99;
      if (close < 0.5 ? g < 3 : g < close * out) { const was = want; want = Math.min(want, behind(o.V - 0.5, g - 2.5, stopAt(spec) * 0.8)); if (want < was && (o.me || S.rivals.includes(o))) R.held = true; } // held up by one of the four of you. Traffic is in everybody's way, and he makes up for it as you do
    }
    R.tow += clamp(tow - R.tow, -dt, dt);
    if (R.hit > 0) { R.hit -= dt; want *= 0.72; }
    wetHere.grip = wetAt(R.d) ? WEATHER.rain.grip : 1;
    // the same tyres you have: what the bend takes, moving across the road takes too, and braking only gets what is left. Ask for more and it runs wide
    const G = (R.G = gripAt(spec, R.V, wetHere) * (R.aim || R.chase ? 1.25 : (S.light && R.holds) || 1)), road = (R.V * R.V * Q.k) / Math.max(0.5, 1 - R.x * Q.k) - 9.8 * Q.cam;
    const vm = Math.min(7.5, 0.7 + R.V * 0.13), own = lineAt(R.d); let asks = R.own ? clamp(((lineAt(R.d + 5) - lineAt(R.d - 5)) / 10) * R.V + (own - R.x) * 1.6, -vm - 2, vm + 2) : R.aim && Math.abs(R.tx - R.aim.x) < 1 ? clamp(R.aim.v + (R.tx - R.x) * 2.4, -vm - 2, vm + 2) : clamp((R.tx - R.x) * 1.5, -vm, vm);
    if (S.light?.hard || S.light?.glitch) { const to = R.own ? own : R.tx, free = neon.way(R, to); if (free !== to) asks = clamp((free - R.x) * 3, -vm - 2, vm + 2); } // a wall that cuts is in between
    const wv = S.raceT < GETOFF && !S.roam ? clamp(asks, -R.V * 0.25, R.V * 0.25) : asks; // away from the grid it goes where its wheels roll: a car that hardly moves cannot cross the road
    const tyres = clamp(road + clamp((wv - R.vx) * 9, -20, 20), -G, G), left = Math.sqrt(Math.max(0.04, 1 - (tyres / G) ** 2)); if (Math.abs(road) > G) want = Math.min(want, R.V - 2);
    const a = want - R.V;
    if (globalThis.DBG && R === S.rivals[0]) globalThis.DBG(R, { want, road, G, tyres, left, x: R.x, line, base, tx: R.tx, vx: R.vx, wv, prof: lineSpeed(prof, R.d) });
    R.brake = a < -1.2;
    R.V = Math.max(0, R.V + clamp(a, -stopAt(spec) * 1.1 * Math.max(0.3, left) * dt, Math.max(0.4, pullAt(spec, R.V) * (R.V < 30 && R !== S.auto ? getaway(spec) : 1) + (R.boost > 0 ? (spec.ride?.surge ?? NITROUS.shove) * 0.9 : 0) + (2 + (R.far || 0)) * R.tow + (R.aim || R.chase ? 5 : R.shove || (R.far || 0))) * dt));
    const latA = Q.k * R.V * R.V; R.vx += (tyres - road) * Math.min(1, R.V / 6) * dt + (R.V < 6 ? clamp(wv - R.vx, -8 * dt, 8 * dt) : 0);
    R.x += R.vx * dt;
    const edge = Q.bl + 0.3 - across(R) / 2; if (Math.abs(R.x) > edge) { R.x = Math.sign(R.x) * Math.max(edge, Math.abs(R.x) - 5 * dt); /* thrown wide of the lanes: he steers back in, he is not put back */ if (R.vx * R.x > 0) { R.V -= Math.min(R.V, 9 * dt); R.vx *= Math.exp(-dt * 22); } } // two wheels over the kerb: it costs him, it does not stop him in one step
    // tight bends are taken with the tail out, wider in the coupe; everywhere else the nose just points a little in
    const loose = Math.abs(Q.k) > 0.012 && R.V > 16 ? 0.12 + 0.2 * clamp((spec.wide || 0) - 0.15, 0, 0.8) : 0.035;
    R.beta += (clamp(latA / 24, -1, 1) * loose - R.beta) * (1 - Math.exp(-dt * 4));
    R.yaw += R.yawR * dt; R.yawR += (-26 * R.yaw - 8 * R.yawR) * dt;
    R.roll += (-clamp(latA / 26, -1.2, 1.2) * 0.05 - R.roll) * (1 - Math.exp(-dt * 6));
    R.d += (R.V / Math.max(0.5, 1 - R.x * Q.k)) * dt;
  }

  /** the other drivers' heads (racers.js): the level of the race, their plans, their mistakes. kind = 1 in your very first race, 0 after a few */
  const minds = createRacers({ S, emit: (e) => { if (!(S.brawl && e.type === 'mistake')) emit(e); } /* in a fight nobody cares who braked too late */, rnd: () => rnd(), limits, lineSpeed, difficulty: () => cfg.difficulty, kind: () => 1 - (cfg.raced ?? 9) / 4, known: () => cfg.form || 0, soft: () => (MAPS[mapId]?.rivals || 1) * (S.route?.pace || 1) });
  const crew = []; // everybody who can strike or be struck: the riders, and the police on their bikes
  /** the rules of a street fight (brawl.js). push = sideways, m/s: a shove you can hold */
  const fight = createBrawl({ S, emit, rnd: () => rnd(), fill, others: () => others, fighters: () => { crew.length = 0; for (const r of S.rivals) crew.push(r); for (const r of S.patrol) crew.push(r); return crew; }, difficulty: () => cfg.difficulty, cfg: () => cfg, speed: (R) => (R ? lineSpeed(limits(R.spec || S.car, R.d), R.d) : lineSpeed(limits(S.car, S.d), S.d)), fall: (side) => fall(side), push(v) { const B = S.B; setTravel(B, B.V * Math.cos(B.phi), B.V * Math.sin(B.phi) + v); B.leanR += v * 0.4; } });
  function stepRivals(dt) {
    if (S.hp > 0 && S.hp < 0.5 && !S.brawl && mends() && !S.over && !S.done && S.time - (S.hurtT || 0) > 3) S.hp = Math.min(0.5, S.hp + dt * 0.05); // keep it clean for a while and the car comes back
    if (S.rivals.length && !S.done && !S.over) { minds.watch(dt); if (S.light) neon.watch(dt); }
    for (const R of S.rivals) {
      if (S.count > 0) { R.V = R.vx = 0; R.tx = R.x; R.think = 0; R.brake = false; continue; } // before the lights they stand where they were put: the clutch is in, and nothing rolls or turns
      if (S.light && neon.away(R, dt)) continue;
      let pace = S.done || S.over ? R.level || 0.9 : minds.think(R, dt, S.end - R.d); if (S.light) { if (!S.done && !S.over) pace = neon.pack.ride(R, S.rivals.indexOf(R), dt); else R.shove = 0, R.holds = 1, R.lit = null; if (neon.snap.rival(R, dt, cfg.difficulty === 'chill')) continue; }
      if (S.done || S.over) pace *= 0.82;
      if (S.brawl && R.brawl.down) foot.rival(R, dt); else stepDriver(R, dt, S.brawl && !S.done && !S.over ? fight.pace(R, pace) : pace, S.brawl ? fight.cap(R) : S.light ? neon.cap(R) : 999);
      if (S.brawl && !R.brawl.down && S.time - R.brawl.back < AGAIN.walk && !R.brake) R.V += clamp(Math.min(R.brawl.backV, fight.cap(R)) - R.V, 0, AGAIN.push * dt); // back on his bike he gets the push you get
      if (S.brawl && !R.brawl.down && !R.brake) R.V += clamp(fight.cap(R) - R.V, 0, fight.eager(R) * dt);
      if (S.brawl && S.count <= 0 && !S.done && !S.over) { R.stuck = !R.brawl.down && R.V < 3 ? (R.stuck || 0) + dt : 0; if (R.stuck > 1.2) { if (R.stuck - dt <= 1.2 || S.time > R.outT || Math.abs(R.out - R.x) < 0.03) { R.out = R.x + gap(R.d, R.x, 5); R.outT = S.time + 2; } /* he makes up his mind once: asked anew at every step, it may be left and right by turns, and he stands there */ const go = R.out - R.x, v = 2.4 * dt; const beside = go && S.cars.some((c) => c.V < 4 && c.d - R.d > -1 && c.d - R.d < (along(c) + R.l) / 2 + 0.15 && (c.x - R.x) * go > 0 && Math.abs(c.x - R.x) < Math.abs(go) + 1); /* its flank is in the way: a step back first */ if (beside) { R.d -= 2.2 * dt; R.V = Math.min(R.V, 0); } else R.x += clamp(go, -v, v); R.tx = R.x; } } // he stands behind something that stands: a foot down on either side, and out from behind it he walks
      if (S.end && R.d >= S.end && !R.home) R.home = S.raceT || 0.001;
    }
    if (S.duel && !S.done && !S.over && head.watch()) { S.pos = 2; end('finish'); } // he has been home for a while, and nobody waits all night
  }

  // ------------------------------------------------------------------ police: all of it lives in police.js
  const patrolled = () => mode === 'play' && !!rules().police && cfg.police !== false && !rules().brawl && S.route?.police !== false && mapId !== 'suzuka'; // a race circuit is no business of the police. To a street fight they come on motorbikes (patrol.js), and the cars stay away
  const police = createPolice({ unit: (role) => unitFor(UNITS[role], cfg),
    S, input, emit, rnd: () => rnd(), rules, cfg: () => cfg, profile, lineSpeed, fill, jolt, contact, struck, end, released, weather: () => WEATHER[cfg.weather] || WEATHER.clear,
    taken: (d) => !head.free(d), // a head to head has that stretch to itself (duel.js): nobody parks there
    awake: patrolled, on: () => patrolled() && !S.done && !S.over && S.count <= 0 && !head.on(), // they leave a race between two people alone
  });

  const loosed = (R, dt) => { sample(main, R.d, Q); return spun(R, dt); };
  // one against one, from the menu or on the road: duel.js
  const head = createDuel({ S, emit, rnd: () => rnd(), input, stepDriver, driver, spun: loosed, minds: () => minds, ride: (id) => { const car = rideOf(id, cfg.car); return { car, spec: rivalSpec(car) }; }, laneSpeed: (d) => lineSpeed(profile(CARS.wedge), d), fill, hidden: (d) => wander.round(d), place(d, x, V) { still(V); S.d = d; S.x = x; const B = S.B; while (B.gear < gearsOf(S.car) && gearTop(S.car, B.gear) < V + 2) B.gear++; B.rpm = V / gearTop(S.car, B.gear); S.wrong = S.stuck = 0; S.safe = 1; lose(); settle(); } });
  // street fight only: off the bike and back to it (foot.js), and the police on two wheels (patrol.js)
  const foot = createFoot({ S, emit, rnd: () => rnd(), gap: (d, x, pi) => (pi ? gapIn(x) : gap(d, x)), fighters: () => (crew.length = 0, crew.push(...S.rivals, ...S.patrol), crew) });
  const patrol = createPatrol({ S, emit, rnd: () => rnd(), foot, fight: () => fight, minds: () => minds, stepDriver, driver, others: () => others, cfg: () => cfg, end, spec: () => inClass(CARS.bike, carOf(cfg)),
    on: () => mode === 'play' && !!S.brawl && !!rules().police && cfg.police !== false && S.route?.police !== false && mapId !== 'suzuka' });
  // what there is to do in free drive, and who else is about: roam.js
  const wander = createRoam({ S, emit, sizes: SIZES, rnd: () => rnd(), input, cfg: () => cfg, addCar, raise: (v) => police.raise(v), duel: head, spun: loosed, laneSpeed: (d) => lineSpeed(profile(CARS.wedge), d), fill, take(i) { S.found.push(i); S.files++; } });
  const den = createDen({ S, input, emit, police, fill, near: (m) => near(m), still: (V) => still(V), bank: () => bank() }); // safe houses

  /** the race of light: light-race.js */
  const neon = createLight({ S, emit, fill, end: (why) => end(why), cfg: () => cfg, still: (V) => still(V), speed: (car, d, f) => lineSpeed(f(limits(car, d)), d), settleAt: (gap) => { S.x = clamp(S.x, gap - P.wl - (P.gl || 0), P.wr + (P.gr || 0) - gap); } });

  // ------------------------------------------------------------------ contact: two boxes, turned the way they really stand, sharing momentum (hits.js)
  const mends = () => S.hp >= 0.15 || cfg.difficulty !== 'redline'; // on HARD a car that is nearly gone stays that way: there a wreck is a real ending
  /** the driver asks for a whole car, now. Not in a street fight, where the blows are the game, and not once it is over */
  function fix() { if (mode !== 'play' || cfg.mode === 'brawl' || S.over || S.done || S.foot) return false; S.hp = 1; S.hurtT = 0; return true; }
  function hurt(amount) {
    if (!rules().damage || mode !== 'play' || S.over || S.done || S.light) return 0;
    if (S.foot || S.scene) return 0; /* he is off, and has paid for that already (foot.js). Or a takedown is being shown */ if (S.safe > 0) amount *= 0.25;
    const a = amount * S.car.tough * diff().damage;
    S.hurtT = S.time;
    S.hp = Math.max(0, S.hp - a);
    if (S.hp <= 0) end('wreck');
    return a;
  }
  function jolt(k) { if (cfg.effects !== 'reduced') { S.shake = Math.max(S.shake, k); } }

  const TURNED = 0.7, AGAIN = { t: 1.6, walk: 2.5, share: 0.75, push: 11 }; // what traffic may turn you, rad/s · after a crash with your foot down: seconds of help (walk = after he has picked the bike up and starts from nothing), up to how much of the speed you had, m/s²
  /** you, as a box on the road, and what the knock did to you. Where you are changes too */
  const PUNCH = 1.3, PLOUGH = 2.2, light = (m) => 3 * (1 - Math.exp(-m / 3)); // an arcade racer: against traffic and patrol cars you weigh more than you do, so they fly and you drive on. Ordinary cars go for less still: a family car takes a fifth of your speed, a lorry a third
  function meBox() { const A = bodyBox(S.B, boxA, S.pi ? S.bs : S.d, S.x, S.car.l, S.car.w); A.pin = S.pin; return A; }
  function meBack(A, s0) { if (S.pi) S.bs += A.s - s0; else S.d += A.s - s0; S.x = A.x; bodyBack(S.B, A); }
  /** where two skins touched, in metres along and across the road from the middle of the car they are counted from, and which way the knock came */
  const spot = (A, w) => ({ ds: w.cs, x: A.x + w.cx, ns: w.ns, nx: w.nx, cs: w.cs, cx: w.cx, h: A.h, slip: w.slip });
  /** what the edge of the road is made of here: it sounds and sparks like it */
  const stuff = (pi, s) => (DISTRICTS[districtAt(paths[pi], s)]?.wall === 'street' && mapId === 'tokyo' && !inTunnel(pi, s) ? 'rail' : 'stone');
  /** a change of speed of dv m/s in one blow, from the direction n. What it costs, what it shakes, and for a truly bad one the clock slows for a moment */
  function blow(A, dv, dvs, dvx, w, off = dv > (dv < 0.28 * S.vWas && S.time - S.heldT < 1 ? 18 : DOWN)) { // off = does it throw a rider
    const full = cfg.effects !== 'reduced'; if (!S.down && full) jar(S, A.h, dvs, dvx, S.car.mass); if (S.car.bike) { if (!S.down) S.tipR = S.tipRv = 0; if (off && !S.down && S.count <= 0 && !S.over && !(S.brawl && S.safe > 0)) fall(-Math.sign(w.nx * (Math.abs(w.nx) > 0.2)) || (S.x > 0 ? -1 : 1)); }
    const sev = clamp(dv / 24, 0, 1); S.daze = Math.max(S.daze, clamp((dv - 6) * 0.022, 0, 0.32)); // an arcade racer: you are back in it at once
    if (full) { S.B.pRate += clamp((dvs * Math.cos(A.h) + dvx * Math.sin(A.h)) * 0.07, -1.1, 1.1); S.B.rRate += clamp(-(dvx * Math.cos(A.h) - dvs * Math.sin(A.h)) * 0.09, -1, 1); S.B.hRate += clamp(dv * 0.03, 0, 0.5); }
    jolt(0.03 + 0.3 * sev + 0.2 * clamp((dv - 20) / 18, 0, 1)); if (dv > 20 && full && S.time - S.beatT > 8) { S.beatT = S.time; S.slow = Math.max(S.slow || 0, 0.05 + 0.07 * sev); }
    if (dv > 3 && !S.down) { S.againV = Math.max(S.again > 0 ? S.againV : 0, S.vWas * AGAIN.share); S.again = AGAIN.t; }
    if (dv < 8 && S.time - S.blowT < 1.3) return 0; /* the last knocks of a crash belong to it: you pay once */ if (dv > 8) S.blowT = S.time;
    return dv > 5 ? hurt(0.004 * (dv - 4) + 0.00009 * dv * dv) : 0; // bent metal is energy, and that goes with the square
  }

  /** a motorbike that hits something hard does not ride away from it: the front digs in, the back comes up, and it goes down on its side and slides until the road has stopped it */
  const DOWN = 15; // m/s in one blow. A long flat scrape takes a fifth as much again, as long as somebody is holding the bars
  /** a barrier throws a rider only when he meets it square and fast: into = m/s into it, a = at what angle, radians. Below that it is a scrape (hits.js, glance), whatever the speed */
  const SQUARE = { from: 0.66, full: 1.05, into: 17 }, thrown = (into, a) => into * ease01((a - SQUARE.from) / (SQUARE.full - SQUARE.from)) > SQUARE.into;
  function fall(side) { if (S.light) { neon.shatter(side); return; } S.down = 1e-4; S.downV = S.vWas || 0; S.again = 0; S.downSide = side; S.downR = -Math.sign(wrapA(S.B.phi + S.B.beta) || side) * 1.3; S.B.wob = S.B.lean = S.B.leanR = S.B.wheelie = S.B.up = S.B.upR = 0; S.jam = S.tryT = 0; if (S.brawl) { S.brawl.falls++; off(side); return; } emit({ type: 'down' }); }
  let headed = 1; // which way along the road you were going before anything hit you: a car can send the bike back in the same step
  /** the same in a street fight: rider and bike part company, and the bike has a share less to give */
  function off(side) {
    const was = Math.max(S.downV, Math.abs(S.B.V)), cost = foot.price(was) * (cfg.difficulty === 'chill' ? 0.6 : cfg.difficulty === 'redline' ? 0.95 : 0.75); foot.fall(null, side, was, headed); S.hp = Math.max(0, S.hp - cost); if (S.hp < 0.005) S.hp = 0; S.hurtT = S.time; emit({ type: 'down', cost, foot: true }); if (S.hp <= 0) end('wreck');
  }
  /** what stands before a bike when it is picked up: how far he has to wheel it to the side, metres, so that he does not ride straight into it again */
  function gap(d, x0, most = 2.3) {
    sample(main, wrap(d), Q); const shut = (x) => S.cars.some((c) => { const g = c.d - d; return g > -2 && g < (c.V < -4 ? 40 : 24) && c.V < 8 && Math.abs(c.x - x) < across(c) / 2 + 0.75; });
    for (let a = 0; a < most; a += 0.15) for (const n of x0 > 0 ? [-1, 1] : [1, -1]) { const x = x0 + n * a; if ((a && (x > Q.br - 0.7 || x < 0.7 - Q.bl)) || shut(x)) continue; return n * a; } return 0;
  }
  /** the same on a side road, where steel stands against the walls: whoever fell in front of a container used to get on with his front wheel against it */
  function gapIn(x0) {
    sample(paths[S.pi], S.bs, Q); const shut = (x) => S.blocks.some((k) => k.p === S.pi && !k.soft && !k.gone && k.s - S.bs > -k.l / 2 && k.s - S.bs < 24 && Math.abs(k.x - x) < k.w / 2 + 0.6) || S.cars.some((c) => c.pi === S.pi && c.bs - S.bs > -2 && c.bs - S.bs < 24 && c.V < 8 && Math.abs(c.x - x) < across(c) / 2 + 0.75);
    for (let a = 0; a < 4; a += 0.15) for (const n of x0 > 0 ? [-1, 1] : [1, -1]) { const x = x0 + n * a; if ((a && (x > Q.wr - 0.7 || x < 0.7 - Q.wl)) || shut(x)) continue; return n * a; } return 0;
  }
  /** something slow right before the front wheel: no time to be pushed */
  const blocked = () => S.cars.some((c) => { const g = c.d - S.d - (c.l + S.car.l) / 2; return g > -1 && g < 3 + 0.9 * Math.max(0, S.B.V - c.V) && Math.abs(c.x - S.x) < across(c) / 2 + 0.5; });
  function afoot(dt) {
    const B = S.B, f = S.foot, t = (S.down += dt), V = Math.abs(B.V), k = f.phase === 'mount' ? 1 - ease01(f.t / (ON_FOOT.mount * 0.7)) : 1;
    if (S.looped) { B.wheelie = S.looped * (1 - ease01((t - 0.1) / 0.45)); if (t > 0.6) S.looped = B.wheelie = 0; } // over the back: it comes down on its side from up there
    S.tipRv = S.tipPv = 0; S.tipP = (S.looped ? 0 : -0.42) * Math.sin(Math.PI * clamp(t / 0.46, 0, 1)); S.tipR = S.downSide * foot.LIE * ease01((t - 0.16) / 0.3) * k; S.wrong = S.stuck = S.tryT = 0;
    const stop = foot.drag(f, { pi: S.pi, s: S.pi ? S.bs : S.d }, B.V * Math.cos(B.phi)); B.V -= Math.sign(B.V) * Math.min(V, stop * dt);
    if (V > 0.6) { B.phi = wrapA(B.phi - P.k * B.V * Math.cos(B.phi) * dt); B.beta = wrapA(B.beta + S.downR * dt); if (V > 4) { const x = S.x * S.downSide, to = (S.downSide > 0 ? P.br + P.gr : P.bl + P.gl) - 1, vx = clamp((to - x) * 0.9, -1, 3.2) * S.downSide, c = B.V * Math.cos(B.phi), s = B.V * Math.sin(B.phi); if (!S.pi) { const n = s + (vx - s) * Math.min(1, dt * 2.5); B.beta = wrapA(B.beta + Math.atan2(s, c) - Math.atan2(n, c)); setTravel(B, c, n); } } } // straight on where the road bends, and over to the side he went down on
    S.downR *= Math.exp(-dt * 1.4); B.throttle = B.brake = B.lat = B.long = B.lean = B.leanR = B.r = B.drift = 0; B.rpm += (0.15 - B.rpm) * dt * 3; B.wf = B.wr = B.V;
    if (t > 0.2 && V > 2) S.rubs = { t: S.time, ds: 0, x: S.downSide * 0.5, v: V, mat: 'road' };
    if (f.phase === 'mount') { const h = wrapA(B.phi + B.beta) * Math.exp(-dt * 8); B.V = 0; B.phi = 0; B.beta = h; S.x += foot.aside(f, S.d, S.x, dt); }
    if (!foot.step(null, dt, S.over || S.done ? null : { steer: inp.steer, gas: inp.throttle, brake: inp.brake })) return;
    const v = clamp(S.downV * 0.15, ...ON_FOOT.off); still(v); B.gear = 1; while (B.gear < gearsOf(S.car) && gearTop(S.car, B.gear) < v + 2) B.gear++; S.foot = null; S.down = S.tipR = S.tipP = 0; S.safe = Math.max(S.safe, 2.5); S.again = AGAIN.walk; S.againV = clamp(S.downV * 0.85, 24, 54); emit({ type: 'up', foot: true }); // off at a walking pace, and then with a push: with the throttle open he is back in the race in two or three seconds
  }
  const ease01 = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  function fallen(dt) {
    if (S.foot) { afoot(dt); return; } if (S.light) { neon.broken(dt); return; }
    const B = S.B, t = (S.down += dt), ease = (a, b) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, V = Math.abs(B.V);
    if (S.looped) { B.wheelie = S.looped * (1 - ease(0.1, 0.55)); if (t > 0.6) S.looped = B.wheelie = 0; } // over the back: it comes down on its side from up there
    S.tipRv = S.tipPv = 0; S.tipP = (S.looped ? 0 : -0.42) * Math.sin(Math.PI * clamp(t / 0.46, 0, 1)); S.tipR = S.downSide * 1.38 * ease(0.16, 0.46);
    B.V -= Math.sign(B.V) * Math.min(V, 8.5 * dt); if (V > 0.6) B.beta = wrapA(B.beta + S.downR * dt); S.downR *= Math.exp(-dt * 1.4); B.throttle = B.brake = B.lat = B.long = B.lean = B.leanR = B.r = B.drift = 0; B.rpm += (0.15 - B.rpm) * dt * 3; B.wf = B.wr = B.V;
    if (t > 0.2 && t < 1.1 && V > 2) S.rubs = { t: S.time, ds: 0, x: S.downSide * 0.5, v: V, mat: 'road' };
    if (t < 1.15) return; // up again, in one go, pointing down the road
    const back = S.roam && Math.cos(B.phi + B.beta) < 0; still(Math.max(3, Math.min(17, S.downV * 0.5))); if (back) B.phi = Math.PI; S.down = S.tipR = S.tipP = 0; S.safe = Math.max(S.safe, 1.2); emit({ type: 'up' });
  }

  /** two wheels are thin: what only catches the corner of a car's tail is knocked aside and goes by, wobbling and a little slower. ov = how much of the two is in line */
  const GRAZE = 0.62; // metres
  function graze(o, dt) {
    const mine = S.pi ? S.bs : S.d, half = (across(o) + S.car.w) / 2, n = Math.sign(S.x - o.x) || 1, ov = half - Math.abs(S.x - o.x), V = S.B.V * Math.cos(S.B.phi), g = (at(o) - mine) * Math.sign(V), len = (along(o) + S.car.l) / 2, close = Math.abs(V - o.V);
    if (S.by === o && S.time - S.byT < 0.6 && ov > -0.1 && Math.abs(g) < len + 1) { if (dt && ov > 0) { S.x += n * Math.min(ov, 7 * dt); S.rubs = { t: S.time, ds: 0, x: -n * S.car.w / 2, v: close, mat: 'car' }; } return true; }
    if (!dt || ov <= 0 || ov > GRAZE || close < 6 || (V - o.V) * Math.sign(V) < 0 || g > len + close * dt || g < len - 1.5 || (n > 0 ? P.wr + (P.gr || 0) - o.x : o.x + P.wl + (P.gl || 0)) < half + S.car.w / 2 + 0.2) return false;
    const B = S.B, dv = Math.min(8, Math.abs(B.V) * (0.05 + 0.2 * ov)), ds = Math.sign(V) * S.car.l * 0.4, cost = blow(boxA, dv, -Math.sign(V) * dv, 0, { ns: Math.sign(V), nx: -n * 0.6 }); S.by = o; S.byT = S.time;
    B.V -= Math.sign(B.V) * dv; B.wob = Math.max(B.wob, 0.45); B.leanR += n * 1.2; if (B.V * Math.sin(B.phi) * n < 0) setTravel(B, B.V * Math.cos(B.phi), 0); o.lastHit = S.time; lose();
    emit({ type: 'hit', sev: 0.25, side: true, hard: false, cost, ds, x: S.x - n * S.car.w / 2, ns: Math.sign(V), nx: -n * 0.6, cs: ds, cx: -n * S.car.w / 2, h: B.phi + B.beta, slip: close, s: mine, pi: S.pi, dvs: -Math.sign(V) * dv, dvx: 0, dv, mat: 'car', who: o.name || o.kind, of: o.id, idx: o.idx, bs: -Math.sign(V) * o.l / 2, bx: n * o.w / 2, bh: heading(o), u: close, m: o.mass || 1, cop: o.kind === 'cop' }); return true;
  }
  /** you and somebody else. dt = the step to look back over, 0 = only as they stand */
  function contact(o, dt = 0) {
    if (S.light) return 0; // it has a contact of its own (light-race.js, apart)
    if (S.ghost > 0 && !S.down) return 0; // a takedown is being shown
    if (o.brawl && o.near) { // a police rider turning round beside you: nobody is knocked over at foot pace, and riding off from him you only lean past. Come at him from afar and it is a crash like any other
      const g = Math.abs((S.pi ? S.bs : S.d) - o.d), dx = o.x - S.x; if (S.down || S.safe > 0 || Math.abs(S.B.V) < 16) o.by0 = S.time;
      if (S.time - (o.by0 ?? -9) < 1.2) { const ov = (o.w + S.car.w) / 2 + 0.1 - Math.abs(dx); if (dt && !S.down && ov > 0 && g < 2) o.x += Math.min(ov, 2.2 * dt) * (dx < 0 ? -1 : 1); return 0; }
    }
    if (S.brawl && o.brawl && !S.down && !S.pi && Math.abs(S.B.V * Math.cos(S.B.phi) - o.V) < 6 && Math.abs(S.B.V * Math.sin(S.B.phi) - o.vx) < 4) { // elbow to elbow is where a fight happens: knees and bars lean on each other there, and nobody is thrown about by it. A real ram is a crash like any other
      const dx = o.x - S.x, n = dx < 0 ? -1 : 1, ov = (o.w + S.car.w) / 2 + 0.06 - Math.abs(dx); if (ov > 0 && Math.abs(S.d - o.d) < (o.l + S.car.l) / 2) { if (dt) { const m = Math.min(ov, 2.6 * dt); o.x += n * m * 0.9; S.x -= n * m * 0.1; o.vx += (S.B.V * Math.sin(S.B.phi) - o.vx) * Math.min(1, dt * 6); if (ov > 0.1) S.rubs = { t: S.time, ds: 0, x: n * S.car.w / 2, v: 4, mat: 'car' }; } return 0; }
    }
    if (S.car.bike && !S.down && !S.over && graze(o, dt)) return 0;
    const A = meBox(), b = boxOf(o, boxB); const folk = !S.car.bike && o.kind !== 'rival' && o.kind !== 'cop'; if (folk) { A.m *= PLOUGH; b.m = light(b.m); } else if (!S.car.bike && o.kind === 'cop') A.m *= PUNCH; const sa = A.s, sb = b.s, vs = A.vs, vx = A.vx, ws = b.vs, wx = b.vx, r0 = S.B.r, hit = strike(A, b, dt); if (hit === null) return 0;
    const side = Math.abs(way.nx) > Math.abs(way.ns), at = spot(A, way); meBack(A, sa); boxBack(o, b, sb); moved = true;
    if (hit > 0 || Math.abs(way.slip) > 3) S.rubs = { t: S.time, ds: at.ds, x: at.x - S.x, v: Math.abs(way.slip), mat: 'car' };
    if (Math.abs(o.V) < 4 && at.ds * Math.cos(S.B.phi + S.B.beta) > 0 && Math.abs(o.x - S.x) < (across(o) + S.car.w) / 2 + 0.6) { S.dam = o; S.damT = S.time; } // it stands in front of you: you will have to go round it
    if (dt && o.hit && !side && at.ds * S.B.V > 0 && S.B.V > 4) { const n = Math.sign(o.x - S.x + 1e-3) * (Math.abs(o.x) > (P.wr + P.wl) / 2 - 2.5 ? Math.sign(-o.x * (o.x - S.x) || 1) : 1); o.vx += n * 5 * dt; o.yawR += n * 1.6 * dt; } // nothing stays balanced on the nose of a car: it works its way off to one side
    if (hit < 0.02) return 0;
    const dvs = A.vs - vs, dvx = A.vx - vx, dv = Math.hypot(dvs, dvx); if (dv < 4) S.B.r = r0 + (S.B.r - r0) * (0.45 + 0.137 * dv); /* a nudge is something a driver holds, a blow is not */ if (folk) S.B.r = clamp(S.B.r, r0 - TURNED, r0 + TURNED); // and one of these moves you over, it does not turn you round
    const it = Math.hypot(b.vs - ws, b.vx - wx), hard = dv > 4 || it > 7; if (it > 2) jar(o, b.h, b.vs - ws, b.vx - wx, b.m); fold(o, b.h, b.hl, way.bs, way.bx, hit); struck(o, it);
    if (hit > 1.2 && (S.time - (o.lastHit || -9) > 0.4 || dv > 6)) {
      o.lastHit = S.time; const sev = clamp((dv + it) / 34, 0.06, 1), cost = blow(A, dv, dvs, dvx, way);
      if (hard) { S.hits++; lose(); S.safe = Math.max(S.safe, 1.2); }
      emit({ type: 'hit', sev, side, hard, cost, ...at, s: sa, pi: S.pi, dvs, dvx, dv, mat: 'car', who: o.name || o.kind, of: o.id, idx: o.idx, bs: way.bs, bx: way.bx, bh: b.h, u: hit, m: b.m, cop: o.kind === 'cop' });
    }
    return hit;
  }
  /** an end of a car in the traffic that was run into stays folded in. u = how fast they closed, lo = where on it: o.dent is + for the tail, - for the nose, up to 1 */
  function fold(o, h, hl, s, x, u) { const lo = s * Math.cos(h) + x * Math.sin(h), k = clamp((u - 5) / 30, 0, 1); if (k > Math.abs(o.dent || 0) && Math.abs(lo) > hl * 0.7) o.dent = lo < 0 ? k : -k; }
  /** thrown dv m/s by somebody: ordinary people stop where they come to rest, another racer has a slide to catch */
  function struck(o, dv) {
    if (o.kind === 'cop') { if (dv > 6) o.daze = Math.max(o.daze || 0, clamp((dv - 5) * 0.06, 0, o.pi ? 0.35 : 0.7)); /* in a tunnel there is nowhere to be thrown to */ return; }
    if (o.kind === 'rival') { if (dv > 1.5) o.hit = Math.max(o.hit, 0.5); if (dv > 3.5 || Math.abs(o.yawR) > 0.9) o.loose = Math.max(o.loose || 0, clamp(0.25 + dv * 0.05, 0.3, 1.3)); }
    else if (dv > 2.2 || Math.abs(o.yawR) > 0.35) o.hit ||= 0.001;
  }
  /** any two others (police.js looks after its own) */
  function between(a, b, dt = 0) {
    if (S.light) return; // light-race.js, apart
    const g = at(a) - at(b), far = (a.l + b.l) / 2 + 2.5; if (g > far || g < -far) return;
    if ((a.brawl && a.near) || (b.brawl && b.near)) return; // a police rider turning round at walking pace looks out for himself (patrol.js)
    if (a.brawl && b.brawl) { const dx = a.x - b.x, ov = (a.w + b.w) / 2 + 0.1 - Math.abs(dx); if (dt && ov > 0 && Math.abs(g) < (a.l + b.l) / 2) { const m = Math.min(ov / 2, 2.2 * dt) * (dx < 0 ? -1 : 1); a.x += m; b.x -= m; } return; } // in a street fight they lean past each other: a heap of six is nobody's fun
    const p = boxOf(a, boxA), q = boxOf(b, boxC), sa = p.s, sb = q.s, v0 = p.vs, v1 = p.vx, w0 = q.vs, w1 = q.vx, u = strike(p, q, dt); if (u === null) return; boxBack(a, p, sa); boxBack(b, q, sb); moved = true; if (u < 0.5) return;
    const da = Math.hypot(p.vs - v0, p.vx - v1), db = Math.hypot(q.vs - w0, q.vx - w1); struck(a, da); struck(b, db); fold(a, p.h, p.hl, way.cs, way.cx, u); fold(b, q.h, q.hl, way.bs, way.bx, u); if (da > 2) jar(a, p.h, p.vs - v0, p.vx - v1, p.m); if (db > 2) jar(b, q.h, q.vs - w0, q.vx - w1, q.m);
    if (u > 3 && Math.abs(sa - (a.pi ? S.bs : S.d)) < 90 && (a.pi || 0) === S.pi) emit({ type: 'clash', ...spot(p, way), sev: clamp((da + db) / 34, 0.05, 1), pi: a.pi || 0, s: sa, mat: 'car' });
  }
  let moved = false; const pile = []; let turnN = 0;
  /**
   * The last word of a step: nobody is left standing in anybody else or in a wall, however many are piled up. The road is one long line, so everybody is put in order
   * along it and only looks at whoever is next to him, and after the first look round only those who were moved by it look again (stir = the last round somebody was moved in)
   */
  function untangle() {
    const mine = S.pi ? S.bs : S.d; pile.length = 0; for (const l of S.pi ? [S.through, S.cops] : [others]) for (const o of l) if (!o.me && (o.pi || 0) === S.pi && Math.abs(at(o) - mine) < 160) { let k = pile.length; const q = at(o); while (k > 0 && at(pile[k - 1]) > q) { pile[k] = pile[k - 1]; k--; } pile[k] = o; }
    let mark = ++turnN, meToo = true; for (const o of pile) o.stir = o.hit && o.kind !== 'cop' && atRest(o) && o.stir !== mark - 1 ? 0 : mark; // whoever lies still is only asked by somebody who does not
    for (let n = 0; n < 24; n++) {
      const next = ++turnN; let any = false, again = false; jam.on = n > 7; jam.far = n > 13 ? 0.7 : 0.15; const stirred = (o) => { if (o) o.stir = next; else again = true; any = true; };
      for (const o of pile) if (o.stir >= mark && (o.kind === 'cop' ? police.fence(o) : (o.hit || o.loose) && fenced(o))) { stirred(o); }
      if (meToo) { moved = false; walls(0); if (moved) stirred(null); }
      for (let i = 0; i < pile.length; i++) {
        const o = pile[i], u = at(o); if ((meToo || o.stir >= mark) && Math.abs(u - mine) < 14) { moved = false; contact(o); if (moved) { stirred(o); stirred(null); } }
        for (let j = i + 1; j < pile.length; j++) { const p = pile[j]; if (at(p) - u > o.l / 2 + 7.5) break; if (o.stir < mark && p.stir < mark) continue; moved = false; between(o, p); if (moved) { stirred(o); stirred(p); } }
      }
      mark = next; meToo = again; if (!any) break;
    }
    jam.on = false; turnN++;
  }

  // ------------------------------------------------------------------ walls: they take the part of your speed that goes into them, and rub off some of the rest (hits.js)
  const AWAY = 0.09; // radians
  /** on the grass of a circuit the wall comes in at one metre in four: along the wall is then not along the road. How much it turns in, radians */
  const closing = (side) => (S.off && !S.pi ? Math.max(0, -Math.atan(edgeSlope(0, lapS(), side)) * (Math.cos(S.B.phi) < 0 ? -1 : 1)) : 0);
  function walls(dt) {
    if (!dt && S.clipT > 0) return; const B = S.B, path = paths[S.pi];
    if (S.pi) sample(path, S.bs, P); else sample(main, lapS(), P);
    if (dt) { S.wallT = Math.max(0, S.wallT - dt); S.steelT = Math.max(0, S.steelT - dt); S.wall = 0; } S.pin = 0;
    if (S.scene) { const m = S.car.w / 2 + 0.2, to = clamp(S.x, m - P.wl - P.gl, P.wr + P.gr - m); if (to !== S.x) { if (B.V * Math.sin(B.phi) * (S.x - to) > 0) setTravel(B, B.V * Math.cos(B.phi), 0); S.x = to; } } // a takedown is being shown: beside the barrier, not in it
    const R = P.wr + P.gr + FACE, L_ = P.wl + P.gl + FACE, side = S.x > (R - L_) / 2 ? 1 : -1, A = meBox(), sa = A.s, x0 = S.x, vs = A.vs, vx = A.vx, mat = stuff(S.pi, sa), into = wall(A, side, side > 0 ? R : L_, S.clipT > 0 ? 0 : edgeSlope(S.pi, sa, side), GRAB[mat] * 0.24); // yours slides along it: a touch costs speed, not the race
    if (into !== null) {
      const at = spot(A, way); if (S.clipT > 0) { const to = A.x; A.x = side > 0 ? Math.max(to, x0 - ASIDE(Math.abs(B.V)) * STEP) : Math.min(to, x0 + ASIDE(Math.abs(B.V)) * STEP); if (A.x !== to) S.clipT = Math.max(S.clipT, 0.05); /* until it is clear of it */ } // the wall that begins behind a post takes over as gently as the post did
      if (Math.abs(A.x - x0) > 1e-3) moved = true; const two = S.car.bike && !S.down, a = two ? glance(A, vs, vx, S.light ? RIDE.rub : RUB) : 0; /* on two wheels: turned along it */ meBack(A, sa); shaken(B, side, into, two, !!S.light); if (S.light) B.skim = 0.6; S.wall = S.pin = side; if (into > 1.5) { S.offT = 0.7; S.offOf = -side; } S.rubs = { t: S.time, ds: at.ds, x: at.x - S.x, v: Math.abs(way.slip), mat };
      const dvs = A.vs - vs, dvx = A.vx - vx, dv = Math.hypot(dvs, dvx);
      if (into > 2 && (S.wallT <= 0 || dv > 5)) {
        if (dv > 3) lose(); if (into > 8) S.hits++; const brush = two && a < RUB.easy, seen = brush ? Math.max(dv, into * 0.45) : dv /* a scrape throws sparks by how hard he leans in, not by what it costs him */, lost = Math.hypot(vs, vx) - Math.hypot(A.vs, A.vx) /* turned along it he has lost only this */, cost = two ? blow(A, brush ? Math.min(lost, 4) : lost, dvs, dvx, way, thrown(into, a) || (!!S.brawl && fight.walled(side, into))) : blow(A, dv, dvs, dvx, way), sev = clamp(seen / 20, 0.03, 1); if (brush) jolt(0.03 + 0.008 * seen);
        emit({ type: 'wall', side, sev, cost, ...at, s: sa, pi: S.pi, dvs, dvx, dv: seen, mat }); S.wallT = 0.25;
      }
    }
    if (dt && S.offT > 0) { // thrown off a wall you run along it for a moment, and not straight across the road into the one opposite
      S.offT -= dt; const n = S.offOf, c = Math.cos(B.phi), away = Math.atan2(Math.sin(B.phi) * n, Math.abs(c)) - AWAY - closing(-n); if (away > 0 && B.V > 8 && !inp.hand && !(S.light && inp.steer * n > 0.1) /* there, whoever steers off it gets what he steers */) { B.phi = wrapA(B.phi - Math.sign(c || 1) * n * away * Math.min(1, dt * 9)); if (B.r * n > 0) B.r *= 1 - Math.min(1, dt * 7); }
    }
    if (!dt) return; scrape(B, dt, inp.throttle > 0.3); stuckTo(dt); offWall(dt); trying(dt);
    S.kerb = !S.pi && onKerb(lapS(), S.x, P);
    verge(dt);
  }

  /**
   * Nose in a wall or in somebody's flank with the foot down. The front tyres drag it round until it points down the road, just off whatever it was in, and
   * the back wheels are kept from spinning it up again on the way. Once it has begun it holds on until the car is really rolling again. S.jam = for how long
   */
  function stuckTo(dt) {
    const B = S.B, h = wrapA(B.phi + B.beta), touch = S.wall || S.time - (S.rubs?.t ?? -9) < 0.15, V = Math.abs(B.V), gas = inp.throttle > 0.3 && !(inp.brake > 0.5);
    if ((S.raceT < 0.5 && !S.roam) || S.count > 0 || S.over || S.down || !gas) { S.jam = 0; return; }
    let to = 0, off = Math.abs(h), g = 1; if (S.roam && (Math.abs(inp.steer) > 0.3 && off > 0.9 ? Math.sign(inp.steer) !== -Math.sign(h) : off > 1.8)) { g = -1; to = Math.sign(h || 1) * Math.PI; } // free to go either way: whichever you are steering for
    const side = S.wall || (touch ? Math.sign(S.rubs?.x || 0) : S.jamSide || 0), along = B.V * Math.cos(B.phi) * g; if (touch) S.jamSide = side;
    to -= g * side * (0.07 + (side ? closing(side) : 0)); const gap = V < 5 && S.time - S.damT < 0.4 ? round(g) : 0; if (gap) to += gap * (0.85 + 0.6 * clamp((S.jam - 0.35) / 0.35, 0, 1)); // still behind it after a while: it rolls on ahead of the nose as fast as it is pushed. Out from behind it, then, nearly square across
    let turn = wrapA(to - h); if (side && Math.abs(turn) > 2.6) turn = Math.abs(turn) * -side; // backwards along a wall: round by the open side
    off = Math.abs(turn); const steep = (touch || (V < 25 && S.time - (S.rubs?.t ?? -9) < 0.9)) && off > 0.45 && side * Math.sin(h) > 0.4 && V < 45, slow = V < 5 && (touch || (off > 0.6 && S.time - (S.rubs?.t ?? -9) < 0.6)) && off > 0.1;
    if (!(S.jam > 0)) { if (!steep && !slow) return; S.jam = 1e-4; S.jamT = 0; S.jamHit = slow ? Math.max(0, S.daze * 20) : 0; /* a real crash is a stop first */ }
    if (touch) S.jamT = 0; else S.jamT += dt; if ((along > 6 && off < 0.1) || S.jamT > 0.7 || (along > 9 && !steep)) { S.jam = 0; return; }
    S.jam += dt; const wait = 0.05 + 0.14 * Math.min(1, S.jamHit / 14); if (S.jam < wait) return; const w = Math.sign(turn) * Math.min(off / dt, 5.4 * Math.min(1, (S.jam - wait) * 8) * Math.min(1, 0.4 + off * 2)) * (S.time - S.damT < 0.4 && S.dam === POST ? 0.45 : 1); // round a post it goes a hand's width at a time
    if (B.V < 0) B.V = Math.min(0, B.V + 16 * dt); /* thrown round past square: the brakes take what is left of it before the gas does */
    B.clutch = B.spin = 0; if (S.car.bike) { B.lean *= 1 - 5 * dt; B.wob = Math.min(B.wob, 0.15); } else B.r = 0;
    if (V > 5 && Math.abs(B.beta) > 0.1 && Math.sign(w) !== Math.sign(B.beta)) B.beta = wrapA(B.beta + w * dt); // still sliding: the nose comes round to the way it is going
    else { const q = B.beta * Math.min(1, dt * 9); B.beta -= q; B.phi = wrapA(B.phi + q + w * dt); }
  }
  /** rolling slowly along a wall, on a circuit or in a street, with the nose a hand's width into it, the engine only pays for the scraping. Foot down and not steering into it, the nose comes off the wall by itself. In a street that is for somebody who is driving: hands off for a second of wall, and it stops (B.idle, hits.js) */
  function offWall(dt) {
    const B = S.B, side = S.wall || Math.sign(S.rubs?.x || 0); if (S.pi || (!S.off && (B.idle || 0) > 1) || S.jam > 0 || S.down || !(inp.throttle > 0.3) || !(B.V > 0 && B.V < 18) || S.time - (S.rubs?.t ?? -9) > 0.15 || inp.steer * side > 0.3) return;
    const nose = side * wrapA(B.phi + B.beta) + closing(side) + 0.07; if (nose > 0 && nose < 1) B.beta = wrapA(B.beta - side * Math.min(nose, 0.9 * dt));
  }
  /** which side of the thing in front of you there is room on, -1 or +1 as the wheel turns (0 = nowhere). It keeps to its choice while it is the same thing */
  const POST = { post: 0 };
  function round(g) {
    const o = S.dam; if (o.post) return o.post; const half = across(o) / 2, l = o.x - half + P.wl + (P.gl || 0), r = P.wr + (P.gr || 0) - o.x - half, need = S.car.w + 0.4; if (Math.max(l, r) < need) return 0;
    if (S.damOf !== o || (S.damSide < 0 ? l : r) < need) { S.damOf = o; const L = l < need ? 1e9 : S.x - o.x + half + S.car.w / 2, R = r < need ? 1e9 : o.x + half + S.car.w / 2 - S.x; S.damSide = L < R ? -1 : 1; } // the way round that is shorter from here
    return S.damSide * g;
  }
  /** is it getting anywhere? S.tryT = seconds of pedal at walking pace with something in the way. The driver is told how to get out of it, and soon after that put back on the road (recover) */
  function trying(dt) {
    const V = Math.abs(S.B.V), t = S.time - (S.rubs?.t ?? -9), use = inp.throttle > 0.3 || inp.brake > 0.3;
    if (V > 5 || t > 1.6 || S.over) S.tryT = Math.max(0, S.tryT - dt * (V > 9 ? 4 : 1)); else if (use && S.count <= 0) S.tryT += dt;
  }
  /**
   * Grass and gravel beyond the kerb (only a circuit has any): less grip, and it drags at you, gravel most. Running wide costs a second or two and not a race:
   * with your foot down and the nose brought back towards the road it lets you roll, up to VERGE.pace of what this bit of road is driven at (VERGE.least m/s in a hairpin). S.wide = you ran off the
   * outside of a bend, or off a straight. Whoever cuts across the inside of one gets none of it, so the grass is never the short way
   */
  const VERGE = { pace: 0.58, least: 22, grass: 29, sand: 25, kick: 0.54, cut: 3, run: 0.7 };
  function verge(dt) {
    const B = S.B, side = S.x > 0 ? 1 : -1, r = side > 0, out = (r ? S.x - P.wr : -S.x - P.wl) + 0.2, path = paths[S.pi], was = S.off;
    S.off = path.GL ? clamp(out / 1.5, 0, 1) : 0; S.sand = false; S.home = 0;
    if (!S.off) {
      if (was && S.wide && S.grassT > 0.6 && inp.throttle > 0.5 && S.handT < 1.5) { S.backT = 0.9; S.backV = VERGE.kick * Math.min(S.wideV, lineSpeed(profile(S.car), S.d)); } // on the road again: a short shove out of the bend, far below what the bend driven well would have given
      if (path.GL) S.grassT = 0; return;
    }
    if (!was) { const k = (g) => side * curvature(path, wrap(S.d + g)), back = Math.min(k(0), k(-25)); S.wide = back < -0.002 || Math.max(k(0), k(20), k(40)) < 0.002; S.wideV = Math.abs(B.V); S.grassT = 0; }
    S.grassT += dt; S.sand = (r ? path.SR : path.SL)[Math.min(path.n, Math.round(lapS() / path.ds))] > 0.5;
    if (S.wide && inp.throttle > 0.5 && S.handT < 1.5 /* only for somebody who is driving */) S.home = clamp(-side * Math.sin(B.phi + B.beta) / 0.12, 0, 1);
    if (S.home > 0 && !S.car.bike && B.beta * side < -0.1 && B.V > 0) { // sideways on the grass with the nose at the road: the wheels dig in, it goes where it points and does not crab along beside the road, and it is not thrown right round
      const q = S.home * S.off * (B.beta + side * 0.1) * Math.min(1, dt * 2.2); B.phi = wrapA(B.phi + q); B.beta -= q; if (B.beta * side < -0.45 && B.r * side < 0) B.r *= 1 - Math.min(1, dt * 5);
    }
    const line = lineSpeed(profile(S.car), S.d), least = S.sand ? 18 : 16, low = least + S.home * Math.max(0, Math.min(S.sand ? VERGE.sand : VERGE.grass, Math.max(VERGE.least, VERGE.pace * line)) - least), back = S.again > 0 && inp.throttle > 0.5 ? 0.3 : 1 - 0.5 * S.home * clamp(4 - 5 * B.V / line, 0, 1);
    const fast = 1 + (Math.max(side * curvature(path, wrap(S.d)), side * curvature(path, wrap(S.d + 15))) > 0.004 ? VERGE.cut : VERGE.run) * clamp(B.V / line * 4 - 2.8, 0, 1); // at the speed of the road it takes hold hardest, most of all over the inside of a bend: that is the short way, and it costs more than it saves
    if (B.V > low) B.V = Math.max(low, B.V - S.off * back * fast * (S.sand ? 7 + 0.2 * B.V : 3 + 0.13 * B.V) * dt); // off the barrier behind it with your foot down it lets you out: you have paid already
  }

  /** where the post stands that parts the lap from the way off it: metres from the middle */
  const noseOf = (b) => (b.side > 0 ? P.br + 0.6 : -(P.bl + 0.6));
  /** the yellow post at every split. At any pace it snaps off at the foot and costs a little speed, and the car is eased off to one side of what stands behind it, a hand's width at a time. At a walk it holds.
   *  S.snapped = the ones lying down: { at = metres along the lap the usual way round, t = when, V, n }. They stand again once you are well away */
  const SNAP = { from: 4, cost: 0.12, most: 6, back: 20 };
  function noses(dt) {
    const B = S.B, dir = B.V * Math.cos(B.phi) < 0 ? -1 : 1; S.clipT = Math.max(0, (S.clipT || 0) - dt); if (S.snapped.length && S.time - S.snapped[0].t > SNAP.back && Math.abs(wrap(S.snapped[0].at - lapOf(S.d) + L / 2) - L / 2) > 250) S.snapped.shift();
    for (let i = 0; i < ways.length; i++) {
      if (!isOpen[i] || (dir < 0 && !S.roam)) continue; const b = ways[i], g = dir * (wrap((dir > 0 ? b.s0 : b.s1) - S.d + L / 2) - L / 2); if (!(g >= 0 && g < 6)) continue; // a way that only leaves, or only joins, has no other end (NaN)
      const mid = noseOf(b), A = meBox(), sa = A.s; Object.assign(boxB, { s: S.d + dir * (g + 0.9), x: mid, h: 0, hl: 0.3, hw: 0.35, vs: 0, vx: 0, r: 0, m: Infinity, k: 0 }); if (!overlap(A, boxB)) continue; const at0 = lapOf(dir > 0 ? b.s0 : b.s1); if (!(S.clipT > 0) && S.snapped.some((q) => Math.abs(q.at - at0) < 1)) continue;
      const n = mid < S.x ? -1 : 1, half = A.hw * Math.abs(Math.cos(A.h)) + A.hl * Math.abs(Math.sin(A.h)), dx = Math.abs(mid - S.x), V = Math.abs(B.V); // n = which side of you it is on
      if (dx < S.car.w * 0.3 && V < SNAP.from && !(S.clipT > 0)) {
        const vs = A.vs, vx = A.vx, into = strike(A, boxB, 0, GRAB.rail, true) || 0, at = spot(A, way), s1 = S.d, x1 = S.x; meBack(A, sa); if (V < 6) { S.d = s1 + clamp(S.d - s1, -0.04, 0.04); S.x = x1 + clamp(S.x - x1, -0.04, 0.04); } S.rubs = { t: S.time, ds: at.ds, x: at.x - S.x, v: 0, mat: 'rail' }; if (V < 5) { S.dam = POST; S.damT = S.time; POST.post = -b.side * dir; } // standing against it with the foot down: round it on the side of the road you are on
        if (into > 1.6 && S.steelT <= 0) { S.steelT = S.wallT = 0.3; const dvs = A.vs - vs, dvx = A.vx - vx, dv = Math.hypot(dvs, dvx), cost = blow(A, dv, dvs, dvx, way); if (into > 3) lose(); if (dv > 7) S.hits++; emit({ type: 'wall', side: n, sev: clamp(dv / 20, 0.1, 1), cost, ...at, s: sa, pi: 0, dvs, dvx, dv, mat: 'rail' }); }
        continue;
      }
      const deep = half + 0.35 - dx; if (deep <= 0) continue;
      if (S.clipT <= 0) { // the first touch: it breaks
        const k = clamp(deep / (half * 0.4 + 0.35), 0.2, 1), dv = Math.min(SNAP.most, SNAP.cost * k * V); B.V -= Math.sign(B.V) * dv;
        if (V >= SNAP.from) { S.snapped.push({ at: at0, t: S.time, V: B.V * (flipped ? -1 : 1), n: n * (flipped ? -1 : 1) }); lose(); nudge(B, n * dir * Math.min(0.8, V * 0.02) * k); const cost = blow(A, dv, -dir * dv, -n * dv * 0.4, way); emit({ type: 'wall', side: n, sev: clamp(dv / 10, 0.15, 1), cost, ds: dir * A.hl * 0.9, x: S.x + n * Math.min(A.hw, dx), ns: dir, nx: n * 0.4, slip: V, s: sa, pi: 0, dvs: -dir * dv, dvx: -n * dv * 0.4, dv, mat: 'rail', post: true }); }
      }
      S.clipT = 0.35; S.x -= n * Math.min(deep, ASIDE(V) * dt); if (B.V * Math.sin(B.phi) * n > 0) setTravel(B, B.V * Math.cos(B.phi), 0);
    }
  }
  const ASIDE = (V) => clamp(1 + V * 0.14, 1.5, 7); // m/s sideways while the post goes by: slow enough to see, quick enough to be clear of it

  // ------------------------------------------------------------------ the end of a run
  function end(reason) {
    if (S.over || S.done) return;
    S.reason = reason; if (S.goal) { if (S.chain.live) bank(); aim(); } const chase = reason === 'busted' ? null : police.flag(reason);
    if (reason === 'wreck' || reason === 'busted') { S.over = true; S.B.drift = 0; } else { bank(); S.done = true; }
    const r = {
      type: S.over ? 'over' : 'complete', reason, mode: cfg.mode, pos: S.pos, field: S.field, time: S.raceT, laps: S.lapTimes.slice(), bestLap: S.lapTimes.length ? Math.min(...S.lapTimes) : 0,
      splits: S.allSplits.map((a) => a.slice()), files: S.files, found: S.found.slice(), bounty: Math.round(S.bank), bestChase: S.bestChase, chase, top: S.top, dist: S.dist, drift: S.driftBest, nearMisses: S.nearMisses, hits: S.hits, escaped: S.escaped,
      standings: standings(), route: S.route?.id || '', value: S.goal ? S.goal.value : 0, duel: S.duel ? { who: S.duel.who, rid: S.duel.rid, late: S.duel.late, gap: S.duel.gap, foe: cfg.foe || 0 } : null, rec: bestRec(), car: cfg.car, score: Math.round(S.score), chainBest: Math.round(S.chainBest), perfects: S.perfects, slowed: S.slowLaps.slice(), ...(S.brawl ? { score: 0, chainBest: 0, /* the points of a drive are nothing in a fight: here it is blows and falls */ downs: S.brawl.downs, ...fight.tally(), hp: S.hp /* what the season pays and what it bills (season.js) */ } : {}),
    };
    if (S.roam && S.duel) S.duel = null;
    emit(r);
  }
  /** the path of the quickest lap of this run without slow time in it: next time it is your ghost */
  function bestRec() { let b = -1; S.lapTimes.forEach((t, i) => { if (!S.slowLaps[i] && (b < 0 || t < S.lapTimes[b])) b = i; }); return b < 0 ? null : S.recs[b] || null; }
  /** everyone still on the road when you cross the line gets the time their pace points to, so the table always says by how much */
  function standings() {
    if (S.goal) return [...S.goal.marks.map((m) => ({ name: m.name, value: m.v })), { name: 'YOU', you: true, value: S.goal.value, home: S.reason === 'finish' ? S.raceT : 0 }].sort((a, b) => b.value - a.value);
    const len = S.end - S.from, home = (r) => r.home || (S.reason === 'finish' && len > 0 && r.d - S.from > len * 0.5 ? (S.raceT * len) / Math.min(r.d - S.from, len - 0.5) : 0);
    const rows = S.rivals.map((r) => ({ name: r.name, d: r.d, home: home(r) }));
    rows.push({ name: 'YOU', you: true, d: S.d, home: S.reason === 'finish' && !S.duel?.late ? S.raceT : 0 });
    return rows.sort((a, b) => (a.home && b.home ? a.home - b.home : b.d - a.d));
  }

  // ------------------------------------------------------------------ the demo driver behind the home page and Night Shift
  function stepAttract(dt) {
    const A = S.auto, full = Math.max(12, MAX * (cfg.cruise || 0.86)), cap = home ? Math.min(full, HOME.V + Math.max(0, S.time - HOME.hold) * 6) : full;
    gather();
    stepDriver(A, dt, 0.8, cap);
    const B = S.B;
    const a = (A.V - B.V) / dt;
    B.long += (clamp(a, -20, 12) - B.long) * (1 - Math.exp(-dt * 5));
    S.d = A.d; S.x = A.x; B.V = A.V; B.phi = Math.atan2(A.vx, Math.max(8, A.V)); B.beta = A.beta * 0.5;
    sample(main, S.d, P);
    B.r = 0; B.drift = 0; B.lat = P.k * A.V * A.V; if (B.car.bike) B.lean += (Math.atan(B.lat / 11.2) - B.lean) * (1 - Math.exp(-dt * 6)); B.steer = clamp(P.k * 26 + A.vx * 0.05, -1, 1);
    B.roll = A.roll; B.pitch += (clamp(B.long / 14, -1, 1) * 0.03 - B.pitch) * dt * 5;
    B.throttle = A.brake ? 0 : 0.6; B.brake = A.brake ? 0.6 : 0;
    B.rpm = 0.4 + 0.4 * (A.V / 80); B.gear = clamp(1 + (A.V / 14 | 0), 1, 6);
    S.brakeLight = A.brake; S.boost = 0.4 + 0.4 * (A.V / 80);
    S.wetNow = !!(WEATHER[cfg.weather] || WEATHER.clear).rain; S.wet = S.wetNow && !S.tunnel;
    stepTraffic(dt); spawnTraffic();
    settle();
  }

  // ------------------------------------------------------------------ the street layer
  /** nitrous into the tank. The bar is always 0 to 1; a bigger tank takes more to fill */
  const clean = () => S.B.rub < 0.25; // nothing is earned with a door on the wall
  function fill(a) { S.boost = Math.min(1, S.boost + a / S.car.tank); }
  function jump(how) {
    const B = S.B, top = how === 'perfect'; S.launch = how;
    B.kick = Math.max(B.kick, top ? 0.45 : 0.2); fill(top ? 0.25 : 0.1); B.V = Math.max(B.V, top ? 2.6 : 1.2); B.bog = B.spin = 0;
  }
  function chain(dt, racing) {
    const B = S.B, C = S.chain;
    if (B.drift && racing && (C.live || S.time - B.driftT - S.blowT > 1.8)) { // thrown sideways by a blow is not a drift: a slide that begins there earns nothing, however long it lasts
      if (!C.live) begun();
      C.word = 'drift'; if (ev.swap || (ev.drift && C.t > 0.3 && B.drift !== C.dir)) C.swaps++;
      C.dir = B.drift; C.gap = 0; C.t += dt;
      C.pts += CHAIN.rate * Math.min(1, Math.abs(B.beta)) * (B.V / 10) * dt * 2;
      climb();
    } else if (C.live) { C.gap += dt; if (C.gap > (C.links ? CHAIN.hold : CHAIN.grace) || !racing) bank(); }
    if (C.live && C.links && !mixed()) { bank(); if (S.zone) S.zone.base = S.score; } // in at a drift spot: what you bring with you is put away first
    // a slipstream held, and a crest that takes the weight off the wheels: each counts once it is really there
    S.towT = S.draft > 0.4 && racing ? S.towT + dt : 0; if (S.towT > CHAIN.held && mixed()) { if (S.towT - dt <= CHAIN.held) link('tow', CHAIN.tow); else if (C.live) { C.pts += CHAIN.tow * dt; C.gap = 0; } }
    S.airT = racing && B.load < CHAIN.light && B.V > 25 ? S.airT + dt : 0; if (S.airT > 0.12 && S.airT - dt <= 0.12) link('crest', CHAIN.crest);
  }
  function begun() { Object.assign(S.chain, { live: true, pts: 0, mult: 1, t: 0, swaps: 0, gap: 0, links: 0, word: '' }); }
  function climb() { const C = S.chain, m = Math.min(CHAIN.max, 1 + Math.floor(C.t / CHAIN.step) + C.swaps * CHAIN.swap); if (m > C.mult) { C.mult = m; emit({ type: 'chain-up', mult: m }); } }
  /** in a drift race and at a drift spot only the slide counts */
  const mixed = () => S.goal?.kind !== 'drift' && !S.zone;
  /** one more thing done well: the first starts a chain, every one after that lifts it */
  function link(word, pts) {
    const C = S.chain; if (!mixed() || S.over || S.done || !clean()) return false;
    if (C.live) C.swaps++; else begun(); C.links++; C.word = word; C.pts += pts; C.gap = 0; climb(); return true;
  }
  /** the slow key: a small meter of its own, spent in seconds of yours and not of the road */
  function slowTime(dt, racing) {
    const B = S.B, may = racing && !S.down && !S.house && cfg.mode !== 'trial', was = S.calmOn; if (!input.slow) S.calmLet = true;
    S.calmOn = may && !!input.slow && S.calm > 0 && (was || (S.calmLet && S.calm > SLOW.least)); if (S.calmOn) S.calmLet = false;
    if (S.calmOn !== was) emit({ type: S.calmOn ? 'slow-on' : 'slow-off' });
    S.deep = clamp(S.deep + (S.calmOn ? 9 : -5) * dt, 0, 1);
    if (S.calmOn) { S.slowed = true; S.calm = Math.max(0, S.calm - dt / (SLOW.rate * SLOW.lasts)); }
    else if (may && B.V > SLOW.from && clean()) S.calm = Math.min(1, S.calm + dt * (SLOW.clean + (B.drift ? SLOW.slide : 0) + (S.draft > 0.4 ? SLOW.tow : 0)));
  }
  /** straightened up, or nothing new for a while: the points are yours, one close pass alone too */
  function bank() {
    const C = S.chain; if (!C.live) return;
    C.live = false; const total = Math.round(C.pts * C.mult);
    if (total >= CHAIN.min || C.links) { S.score += total; S.chainBest = Math.max(S.chainBest, total); fill((C.links ? CHAIN.tip : CHAIN.gift) * C.mult); emit({ type: 'chain', pts: total, mult: C.mult, t: C.t, links: C.links }); }
    C.pts = 0; C.mult = 1; C.t = 0;
  }
  /** hit something: they are gone */
  function lose() {
    const C = S.chain; S.B.drift = 0; if (!C.live) return;
    C.live = false; const total = Math.round(C.pts * C.mult); if (total >= CHAIN.min) emit({ type: 'chain-lost', pts: total, links: C.links });
    C.pts = 0; C.mult = 1; C.t = 0;
  }
  /** never back on the road behind the car that was in your way: the clearest lane, and whoever stands in it is gone. That goes for police too, once they have let you go */
  const inTheWay = (g) => g > -7 && g < 34;
  function clearWay() {
    const L = -P.bl + 2.2, R = P.br - 2.2, near = [...S.cars, ...(S.heat ? [] : S.cops.filter((k) => !k.pi)), ...S.posts].filter((c) => inTheWay(c.d - S.d)), gap = (c, x) => Math.abs(c.x - x) - across(c) / 2, room = (x) => Math.min(9, ...near.map((c) => gap(c, x))); let best = S.x, most = room(S.x) + 0.8;
    for (let k = -4; k <= 4; k++) { const x = L + ((k + 4) / 8) * (R - L), r = room(x) - Math.abs(x - S.x) * 0.05; if (r > most) { most = r; best = x; } }
    S.x = best; if (room(best) >= 1.6) return; const stay = (c) => !near.includes(c) || gap(c, best) >= 1.6; S.cars = S.cars.filter(stay); S.cops = S.cops.filter(stay);
  }
  /** in a side road: beside whatever is parked there, on the side with more room. A wreck in the way there is gone, as it is on the lap */
  function gapBy() {
    for (const k of S.blocks) if (!k.soft && k.p === S.pi && !k.gone && k.s - S.bs > -6 && k.s - S.bs < 40 && Math.abs(k.x - S.x) < (k.w + S.car.w) / 2 + 0.3) { const l = P.wl + k.x - k.w / 2, r = P.wr - k.x - k.w / 2; S.x = r > l ? k.x + k.w / 2 + r / 2 : k.x - k.w / 2 - l / 2; }
    const stay = (c) => c.pi !== S.pi || !inTheWay(c.bs - S.bs) || Math.abs(c.x - S.x) - across(c) / 2 >= 1.6; if (!police.crowd()) S.through = S.through.filter(stay); if (!S.heat) S.cops = S.cops.filter(stay);
  }
  const still = (V) => Object.assign(S.B, { V, phi: 0, beta: 0, r: 0, steer: 0, lat: 0, long: 0, lean: 0, leanR: 0, loadX: 0, loadY: 0, spin: 0, clutch: 0, drift: 0, gear: 1, rev: false });
  /** the police have let you go: your car stands along the road with an open lane in front of it */
  function released() { still(0); if (S.pi) gapBy(); else { S.x = clamp(S.x, -P.bl + 2.2, P.br - 2.2); clearWay(); } S.wrong = S.stuck = 0; S.safe = 1.5; }
  /** facing the wrong way, or nose into a wall and going nowhere, for three seconds (or asked): set back on the road, pointing along it */
  function recover(dt, racing) {
    const B = S.B, ask = input.reset && !S.resetWas; S.resetWas = input.reset;
    if (S.down) return; const free = S.roam && !head.on(); S.wrong = racing && !free && Math.cos(B.phi + B.beta) < -0.17 ? S.wrong + dt : 0;
    S.stuck = racing && S.raceT > 2 && inp.throttle > 0.5 && Math.abs(B.V) < 1.5 ? S.stuck + dt : 0;
    if (!racing || !(ask || S.wrong > 3 || S.tryT > (S.roam ? 2.9 : 2.3) || S.stuck > (S.wall || S.time - (S.rubs?.t ?? -9) < 0.2 ? 1.5 : 2.5))) return;
    const held = police.crowd(); if (held && Math.abs(B.V) > 6 && Math.cos(B.phi + B.beta) > 0.5) return; // nothing wrong with the car: no
    const V = free ? 0 : held ? 1.5 : 9; still(V);
    S.x = free ? (S.pi ? 0 : -P.bl * 0.5) : clamp(S.x, -P.bl + 2.2, P.br - 2.2); if (S.pi) gapBy(); else if (!held) clearWay(); S.wrong = S.stuck = S.tryT = S.jam = 0; if (!held) S.safe = 1.5; lose(); emit({ type: 'recover' });
  }
  /** a bike on its side stays on the lap, out of the mouths of the side roads */
  function held(dt) {
    if (S.pi) return; const B = S.B; sample(main, lapS(), P); const r = P.br + P.gr - 0.6, l = P.bl + P.gl - 0.6, out = S.x > r ? S.x - r : S.x < -l ? S.x + l : 0; if (Math.abs(out) < 0.35) return; // at the barrier the barrier does it
    S.clipT = 0.35; S.x -= Math.sign(out) * Math.min(Math.abs(out), ASIDE(Math.abs(B.V)) * dt); if (B.V * Math.sin(B.phi) * out > 0) setTravel(B, B.V * Math.cos(B.phi), 0);
  }
  /** nobody stands in you */
  const clear = () => ![S.cars, S.rivals, S.patrol].some((l) => l.some((o) => Math.abs(o.d - S.d) < (o.l + S.car.l) / 2 + 0.4 && Math.abs(o.x - S.x) < (across(o) + S.car.w) / 2 + 0.15));
  /** a sensible speed for this bit of road */
  const cruise = () => (S.pi ? (ways[S.pi - 1].link ? 44 : 22) : Math.min(lineSpeed(profile(S.car), S.d + S.B.V * 0.35) * 0.8, P.bl < 5.5 ? Math.sqrt((S.car.grip * 0.82) / Math.max(1e-4, Math.abs(P.k))) : 99)); // no wide line to take on a mountain road, so the bend itself is the limit
  /** free drive: the middle of the lane you are nearest to, or where you are if you are heading for a way off */
  const lane = () => { const b = S.x < 0 ? P.bl : P.br, f = S.x / b, F = S.fork, mid = F ? F.side * (b + 0.6) : 99; if (F && F.dist < 90 && Math.abs(S.x - mid) < 2.4) return mid + (S.x > mid ? 2.4 : -2.4); /* never straight at the post of a split */ return Math.abs(f) > 1 ? S.x : Math.sign(f || -1) * (Math.abs(f) > 0.5 ? 0.75 : 0.25) * b; };
  /** where a careful pair of hands would hold the wheel now: along the lane, and into a slide */
  const HANDSOFF = 0.33; // what is left of the light assist when nobody steers: next to nothing on a mountain road
  function hands() {
    const B = S.B, V = Math.max(4, B.V), w = P.bl - (S.scene ? S.car.w / 2 + 0.35 : 2.4) /* while a takedown is shown it is your own line that is held, beside the barrier too */, line = S.pi ? 0 : S.light && S.done && !S.light.won ? REST.x : S.scene ? clamp(S.scene.x, -w, w) : S.roam && !head.on() ? lane() : clamp(lineAt(S.d + V * 0.5) * 0.7, -w, w) * (P.bl < 5.5 ? 0.35 : 1); // on a mountain road it stays near the middle
    let aim = line;
    if (!S.pi && env.assist === 1) for (const o of S.cars) { const g = o.d - S.d; if (g > -3 && g < 14 + Math.max(0, V - o.V) * 2.4 && Math.abs(o.x - aim) < (S.scene ? (o.w + S.car.w) / 2 + 0.3 : 2.9) && !S.roam) { const by = o.x > 0 ? -1 : 1, on = S.scene ? S.x - o.x : 0; aim = clamp(o.x + (Math.abs(on) > 0.5 ? Math.sign(on) : by) * 3.4, -w, w); } } // the chauffeur goes round people. In a scene only round one who is on that very line, and on the side you are on: never across him
    // it looks as far ahead as the car takes to answer: a tenth of a second on four wheels, a third on two
    const lag = S.car.bike && !S.light ? 0.36 : 0.2, k = S.pi ? sample(paths[S.pi], S.bs + V * lag, Q).k : sample(main, S.d + V * lag, Q).k;
    const soon = B.phi + (B.lat / V - P.k * V) * lag * 0.8, phi = clamp((aim - S.x) * 0.045, -0.3, 0.3), f = (k * V * V + (phi - soon) * V * (S.car.bike && !S.light ? 2.8 : 4)) / gripAt(S.car, V, env);
    const slip = S.car.bike ? 0 : Math.sign(B.beta) * Math.max(0, Math.abs(B.beta) - 0.12);
    return clamp(wheelFor(S.car, f) - slip * 2.2, -1, 1);
  }

  /** somebody g metres ahead of you on your own road: their wake (what it is worth is returned), a knock, a close pass */
  function meet(o, g, dt, racing) {
    if (S.light) { neon.meet(o, g, dt, racing); return 0; }
    const B = S.B; let wake = 0;
    if (g > 5 && g < 44 && Math.abs(o.x - S.x) < 1.7 && B.V > 28 && o.V > 14) wake = 1 - (g - 5) / 60;
    if (Math.abs(g) < 13 && o.kind !== 'cop') contact(o, dt);
    if (racing && o.kind !== 'cop' && !o.hit && !o.passed && g < 0 && g > -6 && B.V - o.V > 12) {
      o.passed = true;
      if (Math.abs(o.x - S.x) - (o.w + S.car.w) / 2 < 0.95 && S.time - (o.lastHit || -9) > 1) { S.nearMisses++; fill(S.car.bike ? 0.16 : 0.1); if (cfg.mode !== 'trial') S.calm = Math.min(1, S.calm + SLOW.pass); if (!link('close', CHAIN.pass) && S.chain.live) { S.chain.pts += CHAIN.pass; S.chain.gap = 0; } emit({ type: 'nearmiss', side: Math.sign(o.x - S.x) }); }
    }
    return wake;
  }

  // ------------------------------------------------------------------ step
  function step(dt) {
    S.time += dt;
    if (S.flash > 0) S.flash -= dt;
    if (S.slow > 0) S.slow = Math.max(0, S.slow - dt); // the engine runs the clock slower while this lasts
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * (0.6 + S.shake * 2));
    if (S.safe > 0) S.safe -= dt;
    if (S.scene) { S.safe = Math.max(S.safe, 1); S.ghost = 1.5; } else if (S.ghost > 0 && ((S.ghost -= dt) <= 0 || clear())) S.ghost = 0; // the scene of a takedown (takedown.js): nobody can touch you, and after it not until you are clear of everybody
    if (S.hp < 1 && mends() && !S.over && S.time - (S.hurtT || 0) > 3) S.hp = Math.min(1, S.hp + dt * (S.brawl ? 0.004 : 0.03)); // clean driving mends it. In a street fight slowly: a fall and a bit over a minute, and it is the falls that count
    if (mode !== 'play') { stepAttract(dt); return; }

    const B = S.B, R = rules(), W = WEATHER[cfg.weather] || WEATHER.clear;
    S.wetNow = !!W.rain;
    S.tunnel = inTunnel(S.pi, S.pi ? S.bs : S.d);
    S.wet = S.wetNow && !S.tunnel;

    // ---- controls
    inp.steer = clamp((input.right ? 1 : 0) - (input.left ? 1 : 0) + input.axis, -1, 1);
    const auto = input.auto;
    inp.brake = Math.max(input.down ? 1 : 0, input.brake);
    inp.throttle = Math.max(input.up ? 1 : 0, input.throttle, auto && inp.brake < 0.3 ? 1 : 0);
    inp.hand = input.hand; inp.boost = input.boost; inp.wheel = !!S.car.bike && !!input.wheel && !S.light; inp.analog = Math.abs(input.axis) > 0.01;
    const gear = input.shiftUp ? 1 : input.shiftDown ? -1 : 0;
    inp.gup = gear > 0 && S.gWas <= 0; inp.gdn = gear < 0 && S.gWas >= 0; S.gWas = gear;

    // ---- the lights: be on the throttle as the last one goes out and you get the jump
    if (S.count > 0) {
      const press = input.up || input.throttle > 0.5 || input.boost, foot = Math.max(input.up || input.boost ? 1 : 0, input.throttle);
      S.pressT = press ? (S.pressT || 0) + dt : 0; // how long the pedal has been down
      S.count -= dt;
      const n = Math.ceil(S.count);
      if (n !== S.lastCount && n >= 1 && n <= 3) emit({ type: 'count', n });
      S.lastCount = n;
      // the clutch is in: the pedal only moves the needle. Where it is when the lights go out is the start you get
      B.throttle = inp.throttle;
      S.revs = press ? S.revs + (1.05 * Math.max(0.5, foot) - S.revs) * LAUNCH.climb * dt : Math.max(0.16, S.revs - LAUNCH.fall * dt);
      B.rpm = Math.min(1, S.revs); // a steady needle, at the limiter too
      if (S.count <= 0) {
        const r = S.revs, inside = (w) => r >= w[0] && r <= w[1];
        S.held = press;
        const green = press && S.pressT <= LAUNCH.early && r < LAUNCH.perfect[0], fault = !press || green ? '' : r > LAUNCH.good[1] ? 'spin' : r < LAUNCH.good[0] ? 'bog' : '';
        if (press && !fault) jump(green || inside(LAUNCH.perfect) ? 'perfect' : 'good');
        if (S.light) ; /* a motor on glued tyres: nothing to spin and nothing to stall */ else if (fault === 'spin') B.spin = 1; else if (fault === 'bog') B.bog = 1;
        emit({ type: 'go', launch: S.launch, fault, rpm: r });
      }
    } else if (!R.rolling && !S.launch && !S.held && S.raceT < LAUNCH.late[1] && (input.up || input.throttle > 0.5 || input.boost)) { // a beat late still counts: that is what 'as the lights turn green' means to a hand
      S.held = true; jump(S.raceT < LAUNCH.late[0] ? 'perfect' : 'good');
      emit({ type: 'launch', launch: S.launch });
    }
    const racing = S.count <= 0 && !S.over && !S.done && !(S.nick > 0), timed = racing && !S.roll; // racing = you may drive, timed = the clock runs
    if (timed) { S.raceT += dt; S.lapT += dt; }
    if (S.over) S.overT += dt;
    if (S.done) S.doneT += dt;

    if (!racing) {
      inp.steer = 0; inp.hand = false; inp.boost = false; inp.wheel = false;
      if (S.count > 0) { inp.throttle = 0; inp.brake = 0; }
      else if (S.done && S.light) neon.after(inp, B.V, cruise());
      else if (S.done) { const v = cruise(); inp.throttle = B.V < Math.min(34, v) ? 0.4 : 0; inp.brake = B.V > Math.min(46, v + 3) ? 0.45 : 0; }
      else { inp.throttle = 0; inp.brake = S.nick > 0 || S.reason === 'busted' ? (S.B.V > 1 ? 1 : 0.45) : 0.55; }
    }

    // ---- the scene of a takedown: your line is held for you, and your speed. With the throttle open you go on as you would have, and brake for a bend as you would have, so nobody wins or loses a metre by it
    if (S.scene && racing && !S.down) { const top = cruise() * 1.17; inp.throttle = B.V > top ? 0 : inp.throttle > 0.5 ? 1 : clamp(0.35 + (S.scene.V - B.V) * 0.4, 0, 1); inp.brake = clamp((B.V - top - 1) / 5, 0, 0.72); /* as a rider brakes for it, not in a panic */ inp.steer = 0; inp.hand = inp.boost = inp.wheel = false; }

    // ---- in at the door of a safe house: the car is driven for you, and only the rest of the road goes on
    if (S.house) { if (!racing) S.house = null; else if (den.step(dt)) { gather(); stepTraffic(dt); spawnTraffic(); police.step(dt); settle(); if (((S.time * 15) | 0) !== (((S.time - dt) * 15) | 0)) signs(); return; } }

    // ---- the car
    env.grip = W.grip < 1 && !S.wet ? 1 : W.grip; env.brake = S.wet ? W.brake : 1;
    if (S.pi && !ways[S.pi - 1].link) { env.grip *= 1.5; if (clean()) fill(dt * 0.1); } // rough old tarmac off the main road: it bites, and it fills the tank
    if (S.kerb) env.grip *= 0.98;
    if (S.off) env.grip *= 1 - (S.wide && inp.steer * S.x < 0 ? 0.24 : 0.35) * S.off * (S.again > 0 ? 0 : S.sand ? clamp((B.V - 12) / 25, 0.3, 1) : 1); // slow in the gravel, or just off a barrier, the tyres dig in and turn you back to the road
    env.k = P.k; env.x = S.x; env.cam = P.cam; env.slope = P.g; env.az = B.V * B.V * Math.cos(B.phi) ** 2 * rise(paths[S.pi], S.pi ? S.bs : lapS()); env.wet = S.wet; env.kerb = S.kerb; env.draft = S.draft; env.boost = S.boost; env.canBoost = racing; env.locked = !racing; env.manual = cfg.gears === 'manual' && racing; if (S.light) { env.grip = env.brake = 1; env.wet = false; S.daze = 0; } // glued to the road
    if (S.light) { env.snap = neon.hands(inp, dt, racing, !!input.auto || !!cfg.assist); S.spentHand = !!input.hand && (S.spentHand || !!S.light.turn); if (S.spentHand) inp.hand = false; } // a right angle at full speed (snap.js). The press that turned it is used up: held on behind the corner it is no hand brake
    // Off is off: with no assist nothing here touches the wheel. On, it is a hand worth less than half the lock that follows the lane and catches slides.
    // Zen, and the roll-out after the flag, get a whole chauffeur.
    // It helps a driver, it is not one: two seconds without a touch of the wheel in the bends and it fades to a third, back the moment you steer.
    S.handT = Math.abs(inp.steer) > 0.05 ? 0 : S.handT + dt; if (Math.abs(inp.steer) > 0.05) S.idle = 0; else if (racing && Math.abs(P.k) > 0.004) S.idle += dt;
    env.rail = B.touch > 0 && B.V < 18; // crawling along a wall: the back is let go so that the nose can come off it (sit, physics.js). At speed a wall is a wall
    env.assist = !racing || R.assist || S.scene ? 1 : cfg.assist ? 0.4 * clamp(1 - (S.idle - 2) / 1.5, HANDSOFF * (P.bl < 5.5 ? 0.3 : 1), 1) : 0;
    env.help = env.assist ? hands() : 0;
    if (S.roam && racing) { const top = head.limit(); if (B.V > top) { inp.throttle = 0; inp.boost = false; inp.brake = Math.max(inp.brake, clamp((B.V - top - 1) / 6, 0, 0.75)); } } // rolling up to a start line beside somebody: the pedals wait for him, the wheel is yours
    if (S.light && racing && cfg.assist && !(S.light.slab?.far < 260) && !S.light.turn && B.V > cruise() * 1.15) { inp.throttle = 0; inp.boost = false; inp.brake = Math.max(inp.brake, 0.7); } // steering help brakes for you as well in there
    if (racing && R.assist && B.V > cruise() + 1) { inp.throttle = 0; inp.brake = Math.max(inp.brake, 0.6); }
    if (S.daze > 0) { env.grip *= 1 - 0.55 * Math.min(1, S.daze * 2.5); S.daze = Math.max(0, S.daze - dt); } // knocked: for a moment the tyres are still skipping, and hands cannot do much
    env.tc = cfg.tc !== false; env.top = R.assist && cfg.mode === 'zen' ? 0.78 : 1; police.tyres(env);
    ev.drift = false; ev.driftEnd = 0; ev.shift = 0; ev.grade = ''; ev.purge = false; ev.clutch = false; ev.swap = false; ev.wheelUp = ev.wheelOver = false; ev.wheelDown = 0; ev.wheelHard = 0;
    B.hands = input.left || input.right || Math.abs(input.axis || 0) > 0.05 ? 1 : 0; if (B.hands) S.heldT = S.time; // the driver's own: what the light assist does is not steering
    S.vWas = Math.abs(B.V); if (S.brawl && !S.down) { const v = B.V * Math.cos(B.phi); if (Math.abs(v) > 6) headed = Math.sign(v); else if (S.again <= 0) headed = 1; }
    if (S.down) fallen(dt); else if (S.count <= 0) stepBody(B, inp, env, dt, ev);
    if (S.again > 0) { // a crash costs a second and not ten: foot down and pointing somewhere, you are pushed most of the way back to the speed you had. Never past it, so no crash ever pays
      S.again -= dt; if (racing && !S.down && inp.throttle > 0.5 && inp.brake < 0.1 && B.V > 1 && Math.abs(B.beta) < 0.5 && !(S.brawl && blocked())) B.V += clamp(S.againV - B.V, 0, AGAIN.push * dt);
    }
    if (S.backT > 0) { S.backT -= dt; if (racing && !S.off && inp.throttle > 0.5 && inp.brake < 0.1 && B.V > 1 && Math.abs(B.beta) < 0.5) B.V += clamp(S.backV - B.V, 0, 7 * dt); } // back from the grass (verge)
    S.brakeLight = inp.brake > 0.2; S.hand = inp.hand;
    if (B.boosting && !S.light?.turn /* a right angle holds the speed you have: nothing is burned for nothing */) S.boost = Math.max(0, S.boost - (dt * NITROUS.burn) / S.car.tank);
    else if (S.light && racing && !S.down && !B.boosting) fill(dt * (S.car.ride.cell + S.car.ride.regen * B.brake * Math.min(1, B.V / 40))); // the cell fills by itself, and quicker while you brake
    if (B.drift) { if (clean()) fill(dt * 0.28 * Math.min(1.3, B.slip / 0.45) * (B.V / 42) * S.car.charge); S.driftBest = Math.max(S.driftBest, B.driftT); S.driftTotal += dt; }
    else if (S.car.bike && !S.light && Math.abs(B.lean) > 0.72 && B.V > 20 && clean()) fill(dt * 0.1);   // a bike does not drift: a knee on the road is what fills its tank
    if (ev.shift) {
      if (ev.grade === 'perfect') { fill(SHIFT.sip); S.perfects++; }
      { const v = Math.abs(B.V), up = ev.shift > 0, cut = S.car.cut || SHIFT.normal; emit({ type: 'shift', up, grade: ev.grade, gear: B.gear, cut: B.shift, usual: up ? cut : Math.min(0.12, cut * 0.6), was: v / gearTop(S.car, Math.max(1, B.gear - ev.shift)), now: v / gearTop(S.car, B.gear), load: B.throttle }); } // the last five are for the sound of it
    }
    if (ev.purge) emit({ type: 'purge' });
    if (ev.clutch) emit({ type: 'clutch' });
    if (ev.drift) emit({ type: 'drift', dir: B.drift });
    if (ev.driftEnd > 0.7) emit({ type: 'drift-end', t: ev.driftEnd, kick: clamp(ev.driftEnd / 2.4, 0.3, 1) });
    if (S.car.bike && (B.up || ev.wheelHard)) { // on the back wheel: it pays by the second, and a little more the longer it is held
      if (B.up && B.wheelie > WHEELIE.counts && racing && clean()) fill(dt * (0.1 + 0.025 * Math.min(4, B.upT)));
      if (B.up && B.wheelie > WHEELIE.back && !S.tipping) { S.tipping = true; emit({ type: 'wheelie-far' }); } else if (B.wheelie < WHEELIE.back - 0.08) S.tipping = false;
      if (ev.wheelOver) { emit({ type: 'wheelie-over', t: B.upT }); S.looped = B.wheelie; fall(Math.sign(B.lean) || 1); B.up = B.upR = 0; B.wheelie = S.looped; }
      else if (ev.wheelHard) { S.tipping = false; const best = ev.wheelDown > S.wheelBest; if (best) S.wheelBest = ev.wheelDown; emit({ type: 'wheelie', t: ev.wheelDown, hard: ev.wheelHard, best }); }
    }
    if (!S.light) { chain(dt, racing); slowTime(dt, racing); }
    recover(dt, racing);

    // ---- move along the road
    const c = Math.cos(B.phi) * B.V / Math.max(0.35, 1 - S.x * P.k);
    S.x += B.V * Math.sin(B.phi) * dt;
    const d0 = S.d;
    if (S.pi) {
      const b = ways[S.pi - 1]; S.bs += c * dt; if (S.foot && (S.bs < 1 || S.bs > b.path.L - 1.5)) { S.bs = clamp(S.bs, 1, b.path.L - 1.5); B.V = 0; } // a bike on its side stays in the road it is in
      if (S.bs >= b.path.L && b.s1 === b.s1) { // a shortcut pays: out you come with a shove and a fuller tank
        S.d = near(b.s1) + (S.bs - b.path.L); S.x += b.o1; S.pi = 0; S.bs = 0; if (!b.link) { B.kick = 0.7; fill(0.35); } emit({ type: 'rejoin', name: b.name, link: b.link });
      } else if (S.bs < 0 && b.s0 === b.s0) { S.d = near(b.s0) + S.bs; S.x += b.o0; S.pi = 0; S.bs = 0; } // backed out of it
      else S.d = near(mainS(S.pi, S.bs));
    } else {
      S.d += c * dt; noses(dt);
      const s0 = wrap(d0), s1 = wrap(S.d);
      for (let i = 0; i < ways.length; i++) {
        if (!isOpen[i]) continue; if (S.foot) break; /* a bike on its side goes down no side road */ const b = ways[i], on = s0 < b.s0 && s1 >= b.s0 && s1 - s0 < 99, back = S.roam && s0 > b.s1 && s1 <= b.s1 && s0 - s1 < 99; // drove in at its start, or backed in at its end
        if (on || back) {
          if ((S.x - noseOf(b)) * b.side > 0) { S.pi = i + 1; S.bs = on ? s1 - b.s0 : b.path.L - (b.s1 - s1); S.x -= on ? b.o0 : b.o1; emit({ type: 'fork', name: b.name, i: S.pi, link: b.link }); break; }
        }
      }
    }
    if (S.foot) held(dt); const moved = S.d - d0;
    if (S.roam) { tube(); if (Math.cos(B.phi + B.beta) < -0.3 && !head.on()) turnRound(); }
    if (S.shutBehind && !S.pi && S.d < S.from - S.shutBehind) { S.d = S.from - S.shutBehind; B.V *= 0.5; } // the road behind the start is shut: there is a barrier across it
    if (S.roll && S.d >= S.from) { S.roll = false; emit({ type: 'go', launch: '', rolling: true }); }
    if (racing) S.dist += Math.max(0, B.V * dt);
    S.top = Math.max(S.top, B.V);
    if (!S.light || !neon.moved(dt)) walls(dt);

    // ---- everyone else
    gather();
    stepTraffic(dt); spawnTraffic();
    if (S.brawl) fight.step(dt, racing && !S.over && !S.done, input);
    if (S.rivals.length && !S.roam) stepRivals(dt);
    if (S.brawl) patrol.step(dt, racing && !S.over && !S.done);
    if (S.roam) { const act = !!input.act && !S.actWas; S.actWas = !!input.act; wander.step(dt, racing); if (racing) den.look(act && !S.prompt && !S.meet && !S.sprint); }
    police.step(dt);
    if (S.over && S.reason === 'busted') return;

    // ---- wake, contact, close passes
    let wake = 0;
    if (!S.pi) {
      for (const o of others) if (!o.me) wake = Math.max(wake, meet(o, o.d - S.d, dt, racing));
    } else for (const o of S.through) if (o.pi === S.pi) wake = Math.max(wake, meet(o, o.bs - S.bs, dt, racing));
    if (S.light) { const w = neon.follow(dt, racing); S.draft = clamp(S.draft + dt * (w ? 1.5 * w : -1.4), 0, w || 1); }
    // rivals and cruisers also lean on each other and on traffic, wherever you happen to be
    for (let i = 0; i < others.length; i++) for (let j = i + 1; j < others.length; j++) { const a = others[i], b = others[j]; if (!a.me && !b.me && a.kind !== 'cop' && b.kind !== 'cop') between(a, b, dt); }
    for (let i = 0; i < S.through.length; i++) for (let j = i + 1; j < S.through.length; j++) if (S.through[i].pi === S.through[j].pi) between(S.through[i], S.through[j], dt);
    untangle(); for (const l of [S.cars, S.through, S.rivals, S.patrol, S.cops]) for (const o of l) land(o, dt); if (!S.down && land(S, dt)) { S.B.hRate -= 0.5; jolt(0.12); emit({ type: 'land' }); }
    if (S.light) ; else if (wake > 0 && racing) { S.draft = Math.min(1, S.draft + dt * 1.5 * wake); fill(dt * 0.12); } else S.draft = Math.max(0, S.draft - dt * 1.4);

    // ---- things in the shortcuts
    for (const k of S.blocks) {
      if (k.gone > 0) { k.gone += dt; continue; }
      if (k.p !== S.pi) continue;
      const g = k.s - S.bs, dx = k.x - S.x; if (Math.abs(g) > (k.l + S.car.l) / 2 + 2) continue;
      const A = meBox(), b = boxB, s0 = A.s; Object.assign(b, { s: k.s, x: k.x, h: 0, hl: k.l / 2, hw: k.w / 2, vs: 0, vx: 0, r: 0, m: Infinity, k: 0 }); if (!overlap(A, b, dt)) continue;
      if (k.soft) { k.gone = 0.001; k.vs = B.V; k.vx = Math.sign(dx || 1); B.V *= 0.9; nudge(B, -Math.sign(dx || 1) * 0.8); jolt(0.22); emit({ type: 'smash', kind: k.kind, x: k.x, s: k.s, p: k.p }); continue; }
      // steel. Down its side you slide along it. Into its face you stop at the face, and so you do where there is no room to be pushed past it
      const n = Math.sign(dx) || 1, room = k.x - n * (k.w / 2 + A.hw + 0.02), face = Math.abs(way.ns) > Math.abs(way.nx) || (n > 0 ? room < -(P.wl + FACE - A.hw) : room > P.wr + FACE - A.hw);
      const vs = A.vs, vx = A.vx, at = spot(A, way), into = strike(A, b, dt, GRAB.car, face) || 0; meBack(A, s0); if (face && Math.abs(B.V) < 5) { S.dam = k; S.damT = S.time; } // against it with the foot down: the nose comes round to the side there is room on, as it does behind a car
      S.rubs = { t: S.time, ds: at.ds, x: at.x - S.x, v: Math.abs(way.slip), mat: 'car' };
      if (into > 1.6 && (face ? S.steelT <= 0 : S.wallT <= 0)) { // its own clock for the face: a brush along the wall a moment before must not make the crash free
        if (face) S.steelT = 0.3;
        const dvs = A.vs - vs, dvx = A.vx - vx, dv = Math.hypot(dvs, dvx), cost = blow(A, dv, dvs, dvx, way); if (dv > 3) lose(); if (dv > 7) S.hits++; S.wallT = 0.3;
        emit({ type: 'wall', side: n, sev: clamp(dv / 20, 0.05, 1), cost, ...at, s: s0, pi: S.pi, dvs, dvx, dv, mat: 'car' });
      }
    }

    // ---- case files
    if (racing && R.files && !S.route) for (let i = 0; i < TOTAL_FILES; i++) {
      const f = FILE_SPOTS[i];
      if (f.p !== S.pi || S.found.includes(i)) continue;
      const g = f.p ? f.s - S.bs : wrap(f.s - S.d + L / 2) - L / 2;
      if (Math.abs(g) < 3.2 && Math.abs(f.x - S.x) < 1.25 + S.car.w / 2) {
        S.found.push(i); S.files++;
        S.hp = Math.min(1, S.hp + 0.14); fill(0.2);
        emit({ type: 'casefile', n: S.files, idx: i });
        if (S.files === TOTAL_FILES && !S.laps && !S.roam) end('files'); // free drive goes on until you stop
      }
    }

    // ---- laps, splits, position
    if (timed && moved > 0 && !S.roam) {
      const s = S.d - S.from - (S.lap - 1) * S.len, SP = S.sectors;
      while (S.sector < SP.length && s >= SP[S.sector].s) {
        S.splits.push(S.lapT);
        const last = S.sector === SP.length - 1;
        emit({ type: 'split', i: S.sector, lap: S.lap, t: S.lapT, name: SP[S.sector].name, last });
        S.sector++;
        if (last) {
          S.lapTimes.push(S.lapT); S.slowLaps.push(S.slowed); S.slowed = S.calmOn; S.allSplits.push(S.splits); S.splits = []; S.sector = 0; S.recs.push(S.rec); S.rec = []; S.recT = 0;
          if (S.laps && S.lap >= S.laps) { rank(); end('finish'); break; }
          S.lap++; S.lapT = 0; emit({ type: 'lap', lap: S.lap, t: S.lapTimes[S.lapTimes.length - 1], final: S.lap === S.laps });
          break;
        }
      }
    }
    if (S.rivals.length && !S.done && !S.over) rank();
    if (S.goal && timed && !S.done) aim();

    // ---- your ghost
    if (R.ghost && timed && !S.done) {
      S.recT -= dt;
      if (S.recT <= 0) { S.recT += 0.1; S.rec.push(S.pi, Math.round((S.pi ? S.bs : S.d - (S.lap - 1) * S.len) * 10) / 10, Math.round(S.x * 100) / 100, Math.round((B.phi + B.beta) * 100) / 100); }
    }
    if (S.foot) foot.sync();
    settle();
    if (((S.time * 15) | 0) !== (((S.time - dt) * 15) | 0)) signs();
  }

  /** a race against marks: what you have so far, and how many of them that beats */
  function aim() { const G = S.goal; G.value = G.kind === 'speed' ? Math.round((S.best = Math.max(S.best || 0, S.B.V)) * 3.6) : Math.round(S.score); let p = 1; for (const m of G.marks) if (m.v >= G.value) p++; S.pos = p; }
  function rank() {
    let p = 1;
    for (const r of S.rivals) if (r.d > S.d) p++;
    if (p !== S.pos && S.raceT > 3) {
      const up = p < S.pos;
      if (S.time - (S.posT || -9) > 1.2) { const o = S.rivals.filter((r) => Math.abs(r.d - S.d) < 12)[0]; emit({ type: up ? 'overtake' : 'overtaken', pos: p, who: o ? o.name : '' }); S.posT = S.time; }
    }
    S.pos = p;
  }

  // what is coming: the next corner with the speed it wants, and the next fork
  function signs() {
    const s = lapS(), V = S.B.V;
    S.corner = null; S.fork = null;
    if (S.pi) return;
    const reach = Math.max(90, V * 2.6 + (V * V) / (2 * stopAt(S.car))); // real brakes need real warning, and a driver a second more than that to look up
    for (const c of corners) {
      let g = c.s - s; if (g < -L / 2) g += L;
      if (g < reach && s < c.mid && g > -40) {
        const can = Math.sqrt(gripAt(S.car, 25, env) * c.R * 1.12);
        S.corner = { name: c.name, call: !!c.call, dir: c.dir, level: c.level, dist: Math.max(0, g), can, brake: V > can * 1.04 && g < ((V * V - can * can) / (2 * stopAt(S.car) * 0.9)) + V * 0.6 };
        break;
      }
    }
    for (let i = 0; i < ways.length; i++) { const b = ways[i]; if (!isOpen[i]) continue; let g = b.s0 - s; if (g < -L / 2) g += L; if (g > 0 && g < (b.link ? 420 : 230) && !(S.fork && S.fork.dist < g)) S.fork = { name: b.name, dist: g, in: b.side * S.x > (b.side > 0 ? P.br : P.bl) * 0.6, side: b.side, link: b.link || null }; }
  }

  // ------------------------------------------------------------------ free drive: both ways along every road, and from one map to the next
  const turned = (o) => { o.d = -o.d; o.x = -o.x; if (o.pi) o.bs = paths[o.pi].L - o.bs; };
  /**
   * You have turned to face the other way. Nothing moves: the map is swapped for the same map counted from its other end (reverseMap), and
   * everything that lives on the road gets its new numbers. From here on the road runs forwards again, for everybody who has to think about it
   */
  function turnRound() {
    const B = S.B; useMap(mapId, !flipped);
    turned(S); B.phi = wrapA(B.phi + Math.PI);
    for (const c of [...S.cars, ...S.through]) { turned(c); c.f = -c.f; c.dir = -(c.dir || 1); c.V = -c.V; c.vx = -c.vx; c.passed = false; }
    S.blocks.forEach((b, i) => { b.s = BLOCKS[i].s; b.x = BLOCKS[i].x; b.vs = -b.vs; b.vx = -b.vx; });
    police.turn(); wander.turn(turned); S.nextT = S.d + 330; S.wall = -S.wall; S.corner = S.fork = null; S.turns = (S.turns || 0) + 1;
    if (S.pi) sample(paths[S.pi], S.bs, P); else sample(main, lapS(), P);
  }
  /** in the tunnel between two maps: ask for the next one, and go round and round the same straight until it is there */
  function tube() {
    const b = S.pi ? ways[S.pi - 1] : null, t = b && b.link && b.path.tube; if (!t) { S.next = null; return; }
    const away = !(b.s1 === b.s1); let u = S.bs - t[0]; // away = the road leads out of this map
    const go = away && u > HOLD.to ? HOLD.from - HOLD.to : !away && u < HOLD.from - 30 ? HOLD.to - HOLD.from : 0; u += go;
    S.next = away && u > -420 ? { to: b.link.to, name: b.name, road: b.link.road, here: u >= HOLD.from && u <= HOLD.to } : null;
    if (!go) return; S.bs += go; S.d = near(mainS(S.pi, S.bs)); for (const k of [...S.cops, ...S.through]) if (k.pi === S.pi) { k.bs += go; k.d += go; } emit({ type: 'hold', by: go });
  }
  /**
   * Onto the next map, in the middle of the tunnel, when its road is ready to be drawn: S.next.here says when. The tunnel is the same tunnel
   * over there, so only the numbers change. Returns where that spot was and is, { from, to }, so that a camera can be carried across
   */
  function cross() {
    if (!S.next || !S.next.here) return null;
    const pi = S.pi, T0 = paths[pi].tube[0], u = S.bs - T0, left = mapId, from = sample(paths[pi], S.bs, {}), with_ = S.cops.filter((k) => k.pi === pi && !k.out);
    wander.leave(); useMap(S.next.to, flipped);
    const i = ways.findIndex((b) => b.link && b.link.to === left && !(b.s0 === b.s0)), t0 = ways[i].path.tube[0], move = (o, v) => { o.pi = i + 1; o.bs = t0 + v; o.d = mainS(o.pi, o.bs); };
    const cars = S.through.filter((c) => c.pi === pi && c.bs > T0 + 12);
    for (const k of [...with_, ...cars]) move(k, k.bs - T0); move(S, u);
    S.cars = []; S.through = cars; S.rivals = []; S.snapped = []; S.blocks = BLOCKS.map((b) => ({ ...b, gone: 0, vs: 0, vx: 0 })); S.nextT = S.d + 330; S.next = null; S.corner = S.fork = null; TOTAL_FILES = FILE_SPOTS.length;
    police.arrive(with_); wander.arrive(); sample(paths[S.pi], S.bs, P); settle(); emit({ type: 'arrive', map: mapId, from: left });
    return { from, to: sample(paths[S.pi], S.bs, {}) };
  }

  // ------------------------------------------------------------------ the ghost
  function ghostPose(t, o) {
    if (!ghost) return null;
    const n = ghost.length / 4, f = t / 0.1, i = Math.floor(f);
    if (i >= n - 1 || t < 0) return null;
    const a = i * 4, b = a + 4, u = f - i;
    if (ghost[a] !== ghost[b]) { o.pi = ghost[a]; o.s = ghost[a + 1]; o.x = ghost[a + 2]; o.h = ghost[a + 3]; return o; }
    o.pi = ghost[a]; o.s = lerp(ghost[a + 1], ghost[b + 1], u); o.x = lerp(ghost[a + 2], ghost[b + 2], u); o.h = lerp(ghost[a + 3], ghost[b + 3], u);
    return o;
  }

  reset(opts.seed);
  return {
    S, input, step, reset, fix, ghostPose, profile, way: (x) => neon.way(null, x), standings, police, den, cross, roam: wander, duel: head, minds,
    /** what every car on the road can do on this lap, worked out before anybody asks */
    learn: (ms) => { const all = [S.car, carOf(cfg) /* the racers drive in its class */, CARS.wedge, ...S.rivals.map((r) => r.spec).filter(Boolean), ...Object.values(UNITS).map((u) => unitFor(u, cfg))], cars = (WEATHER[cfg.weather] || WEATHER.clear).rain ? [...all, ...all.slice(0, -Object.values(UNITS).length).map(damp)] : all;
      if (!learn(cars, ms)) return false; if (!rules().roam) return true;
      // and the other way round the same roads, which free drive changes to in the very picture in which you turn: the map counted from its far end, and what every car can do there, were worked out in that picture and it stood still
      const back = flipped; useMap(mapId, !back); try { return learn(cars, ms); } finally { useMap(mapId, back); } },
    /** off he comes, to that side: only in a street fight (the checks use it, and whoever makes the rules) */
    tumble(side = 1) { if (S.brawl && !S.down && S.count <= 0 && !S.over) { S.vWas = Math.abs(S.B.V); fall(side); } }, patrol,
    /** end a free run where you are */
    park() { if (S.count <= 0) end('park'); },
    setGhost(g) { ghost = g && g.length > 40 ? g : null; S.record = ghost ? ghost.length / 40 : 0; },
    hasGhost: () => !!ghost,
    get mode() { return mode; },
    setMode(m) { mode = m; },
    configure(c) {
      const carChanged = (c.car && c.car !== cfg.car) || (c.tune && c.tune !== cfg.tune) || (c.stats && c.stats !== cfg.stats);
      cfg = { ...cfg, ...c }; saddle();
      if (carChanged && !S.light) { S.car = tuned(carOf(cfg), cfg.tune); S.B.car = S.car; if (S.auto) { S.auto.spec = S.car; S.auto.w = S.car.w; S.auto.l = S.car.l; } }
    },
    get config() { return cfg; },
  };
}
