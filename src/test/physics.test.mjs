// The car itself, and how it is drawn: one check for every fault two people with measuring scripts found. Run: node test/physics.test.mjs (VERBOSE=1 for the numbers)
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createSim, STEP } from '../src/game/sim.js';
import { freshBody, stepBody, gearTop, gearsOf, TOOTH } from '../src/game/physics.js';
import { CARS, LIVERIES } from '../src/game/config.js';
import { createPace } from '../src/game/pace.js';
import { tilt, stand } from '../src/game/render/stand.js';
import { createVehicle } from '../src/game/render/vehicles.js';
import * as T from '../src/game/track/circuit.js';
import { driver } from './hands.mjs';

const DEG = 180 / Math.PI, G = 9.8, KEYS = Object.keys(CARS), FOUR = KEYS.filter((k) => !CARS[k].bike), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
const check = (name, f) => { try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', e.message); } };
const env = (o = {}) => ({ grip: 1, brake: 1, k: 0, x: 0, cam: 0, slope: 0, draft: 0, boost: 0, canBoost: true, assist: 0, help: 0, top: 1, locked: false, ...o }), WET = { grip: 0.82, brake: 0.82, wet: true };
const rolling = (car, V) => { const b = freshBody(car); b.V = V; b.throttle = 0.4; while (b.gear < gearsOf(car) && V > gearTop(car, b.gear) * 0.95) b.gear++; return b; };
/** hands(t, b) for so many seconds; each(b, t) after every step */
function drive(b, secs, hands, e = env(), each) { for (let t = 0; t < secs; t += STEP) { stepBody(b, { steer: 0, throttle: 0, brake: 0, hand: false, boost: false, ...hands(t, b) }, typeof e === 'function' ? e(t, b) : e, STEP, {}); if (each?.(b, t) === false) break; } return b; }

check('a wet start is slower than a dry one, for everything on the road, and the driven wheels say so', () => { let lit = 0;
  for (const k of KEYS) { const to = (e, v) => { let at = 0, spin = 0; drive(freshBody(CARS[k]), 12, () => ({ throttle: 1 }), e, (b, t) => { spin = Math.max(spin, b.wr - b.V); if (b.V >= v) { at = t; return false; } }); return [at, spin]; };
    const [dry] = to(env(), 27.8), [wet, spin] = to(env(WET), 27.8); say(k, `0 to 100: dry ${dry.toFixed(2)}, wet ${wet.toFixed(2)}, wheels ${spin.toFixed(1)} m/s ahead of the road`); assert.ok(wet > dry + 0.01, `${k}: ${wet} wet, ${dry} dry`); if (spin > 1) lit++; }
  assert.ok(lit >= 3, 'hardly anybody spins a wheel in the wet');
});
check('brakes are strong but not magic: 200 to 0 in 65 to 95 metres, as arcade tyres have it, further in the rain', () => {
  for (const k of KEYS) { const stop = (e) => { let d = 0; drive(rolling(CARS[k], 55.6), 9, () => ({ brake: 1 }), e, (b) => { d += b.V * STEP; return b.V > 0.3; }); return d; }, a = stop(env()), w = stop(env(WET)); say(k, a.toFixed(0), 'm, wet', w.toFixed(0)); assert.ok(a > 65 && a < 95, `${k}: ${a}`); assert.ok(w > a * 1.12); }
});
check('a slide can be held: full gas and a steady hand on opposite lock keep a rear driven car between 15 and 50 degrees', () => {
  for (const k of FOUR.filter((q) => CARS[q].rwd === 1)) { let held = 0, opp = 0; const b = rolling(CARS[k], 24);
    drive(b, 5, (t, c) => (t < 0.35 ? { steer: 1, hand: true, throttle: 1 } : { steer: clamp((0.5 - c.beta) * 3 - (c.r - c.lat / Math.max(8, c.V)) * 0.35, -1, 1), analog: true, throttle: 1 }), env(), (c, t) => { if (t < 1) return; const a = c.beta * DEG; if (a > 15 && a < 50) { held += STEP; if (c.delta * c.beta < 0) opp += STEP; } });
    say(k, `held ${held.toFixed(1)} s of 4, ${(opp / held * 100).toFixed(0)}% of it on opposite lock, ${b.V.toFixed(0)} m/s left`); assert.ok(held >= 3, `${k}: ${held}`); assert.ok(opp > held * 0.5, `${k} is not on opposite lock`); assert.ok(b.V > 15); }
});
check('a slide is yours to end: letting go is slower than catching it, and steering further in never ends it sooner', () => {
  for (const k of FOUR) { const end = (steer) => { const b = rolling(CARS[k], 35); let at = 9, peak = 0; drive(b, 6, (t, c) => (t < 0.4 ? { steer: 1, hand: true } : { steer: steer(c), throttle: 0.3 }), env(), (c, t) => { peak = Math.max(peak, Math.abs(c.beta)); if (t > 0.5 && Math.abs(c.beta) < 10 / DEG) { at = t - 0.4; return false; } }); return [at, peak * DEG]; };
    const caught = end((c) => -clamp(c.beta * 2.5, -1, 1)), off = end(() => 0), into = end(() => 1); say(k, `caught ${caught[0].toFixed(2)} s, let go ${off[0].toFixed(2)}, steered in ${into[0].toFixed(2)} (peak ${into[1].toFixed(0)})`); assert.ok(off[0] > caught[0] * 1.15, `${k}: ${off[0]} let go, ${caught[0]} caught`); assert.ok(into[0] > off[0] + 0.03 && into[1] > off[1]); }
});
check('YORU 90 goes from one slide into the next: on keys alone, looking a tenth of a second late, five swings from side to side, each wider than 35 degrees and none of them a spin', () => {
  const swings = (car) => { const b = rolling(car, 32), past = [], out = []; let side = 1, since = 0, st = 1, gas = false, most = 0; /* no key but left, right and up, one decision every 60 ms, on what was to be seen 120 ms ago */
    for (let t = 0; t < 12; t += STEP) { past.push([b.beta, b.r - b.lat / Math.max(8, b.V), b.V]); const [beta, turn, V] = past[Math.max(0, past.length - 15)]; if (t > 1.6 && t - since > 2.4) { out.push(most); most = 0; side = -side; since = t; }
      const p = side * (beta + turn * 0.16) * DEG; if (Math.round(t / STEP) % 7 === 0) { st = t < 0.4 ? 1 : p < 36 ? side : p > 48 ? -side : 0; gas = t > 0.4 && p < 64 && V < 36; }
      stepBody(b, { steer: st, throttle: gas ? 1 : 0, brake: 0, hand: t < 0.35, boost: false }, env(), STEP, {}); most = Math.max(most, side * b.beta * DEG); assert.ok(Math.abs(b.beta) * DEG < 80, `gone round at ${t.toFixed(1)} s`); } return [...out, most]; };
  const y = swings(CARS.yoru), w = swings(CARS.wedge); say('yoru', y.map((a) => a.toFixed(0)).join(' '), ' wedge', w.map((a) => a.toFixed(0)).join(' ')); assert.ok(y.length >= 5 && y.every((a) => a > 35), y.map((a) => a.toFixed(0)).join(' ')); assert.ok(w.slice(1).every((a) => a < 20), 'the default car settles between bends instead');
});
check('full lock works at town speed: at 8, 12 and 16 m/s it pulls all but the last few hundredths of what any other angle does', () => {
  for (const k of FOUR) for (const v of [8, 12, 16]) { const pull = (steer) => { const b = rolling(CARS[k], v); let s = 0, m = 0; for (let t = 0; t < 1.6; t += STEP) { stepBody(b, { steer, throttle: 0.25, brake: 0, hand: false, boost: false }, env(), STEP, {}); b.V = v; if (t > 0.9) { s += Math.abs(b.lat); m++; } } return s / m; };
    let best = 0; for (let q = 0.1; q <= 1.001; q += 0.1) best = Math.max(best, pull(q)); const full = pull(1); say(k, v, `${(full / G).toFixed(2)} g, ${(full / best * 100).toFixed(0)}%`); assert.ok(full >= best * 0.95, `${k} at ${v}: ${(full / best * 100).toFixed(0)}%`); }
});
check('the road pushes up and drops away: the body sinks and rises, and the tyres have that much more or less to work with', () => {
  for (const k of FOUR) { const at = (az) => { const b = rolling(CARS[k], 45); let lat = 0; drive(b, 3, () => ({ steer: 1, throttle: 0.4 }), env({ az }), (c, t) => { c.V = 45; if (t > 2) lat = Math.max(lat, Math.abs(c.lat)); }); return [b.heave * 100, lat / G]; }, dip = at(0.6 * G), flat = at(0), crest = at(-0.6 * G);
    say(k, `heave ${dip[0].toFixed(1)} / ${flat[0].toFixed(1)} / ${crest[0].toFixed(1)} cm, ${dip[1].toFixed(2)} / ${flat[1].toFixed(2)} / ${crest[1].toFixed(2)} g sideways`); assert.ok(dip[0] < flat[0] - 2.5 && dip[0] > flat[0] - 7 && crest[0] > flat[0] + 2.5 && crest[0] < flat[0] + 7, `${k}: ${dip[0]} ${crest[0]}`); assert.ok(dip[1] > flat[1] * 1.08 && crest[1] < flat[1] * 0.92); }
  T.useMap('kite'); let most = 0, least = 0; const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'trial', car: 'tenrai' } }), go = driver(); for (let t = 0; t < 100; t += STEP) { go(sim.input, sim.S, sim); sim.step(STEP); most = Math.max(most, sim.S.B.heave); least = Math.min(least, sim.S.B.heave); } say('a lap of Kite', `${(least * 100).toFixed(1)} to ${(most * 100).toFixed(1)} cm`); assert.ok(most > 0.008 && least < -0.008, 'a lap never moves the springs');
});
check('a kerb is a row of teeth: it shakes faster the faster you go, and it has nothing to say on smooth road', () => {
  const beat = (v, kerb) => { const b = rolling(CARS.wedge, v); let up = 0, was = 0, hi = 0; drive(b, 1, () => ({ throttle: 0.3 }), env({ kerb }), (c) => { c.V = v; if (c.bump > 0 && was <= 0) up++; was = c.bump; hi = Math.max(hi, Math.abs(c.bump)); }); return [up, hi * 1000]; };
  const slow = beat(15, true), fast = beat(30, true), road = beat(30, false); say(`${slow[0]} beats at 15 m/s, ${fast[0]} at 30, ${fast[1].toFixed(1)} mm; road ${road[1].toFixed(1)} mm`); assert.ok(Math.abs(slow[0] - 15 / TOOTH) < 4 && Math.abs(fast[0] - 30 / TOOTH) < 6, `${slow[0]} ${fast[0]}`); assert.ok(fast[1] > 3 && fast[1] < 16 && road[1] < fast[1] / 2 && road[1] > 0.1);
});
check('the bike leans as far as the turn needs, no more and no less, and never past 60 degrees', () => {
  for (const v of [20, 40, 60]) for (const steer of [0.5, 1]) { const b = rolling(CARS.bike, v); let yaw = 0; drive(b, 3, () => ({ steer, throttle: 0.4 }), env(), (c) => { c.V = v; yaw = c.lat / v; }); const need = Math.atan((v * yaw) / G) * DEG, is = b.lean * DEG; say(v, 'm/s', `needs ${need.toFixed(0)}, drawn ${is.toFixed(0)}, ${(b.lat / G).toFixed(2)} g`); assert.ok(Math.abs(need - is) < 5, `${v} m/s: drawn ${is}, needs ${need}`); assert.ok(is <= 64); if (steer === 1) assert.ok(is > 48 && Math.abs(b.lat / G) < 2, 'an arcade tyre: a good g and three quarters'); }
});
check('the bike brakes like the cars it races: under 2 g, the back goes light, and braking hard leaned over stands it up', () => {
  const b = rolling(CARS.bike, 27.8); let hard = 0, tip = 0; drive(b, 1.2, () => ({ brake: 1 }), env(), (c, t) => { if (t > 0.3 && c.V > 4) hard = Math.max(hard, -c.long / G); tip = Math.min(tip, c.wheelie); }); say(`${hard.toFixed(2)} g, back wheel ${(-tip * DEG).toFixed(1)} degrees up`); assert.ok(hard > 1.5 && hard < 1.95, `${hard}`); assert.ok(tip < -0.005 && tip > -0.12);
  const turn = (brake) => { const q = rolling(CARS.bike, 40); drive(q, 1, () => ({ steer: 1, throttle: 0.3 })); drive(q, 0.45, () => ({ steer: 1, brake })); return q.lean * DEG; }; say('leaned and braking', turn(0).toFixed(0), turn(1).toFixed(0)); assert.ok(turn(1) < turn(0) - 8);
});
check('wheels go round as fast as they really do: the back ones alone when you light them up, the back ones not at all with the handbrake on', () => {
  const y = drive(freshBody(CARS.yoru), 0.5, () => ({ throttle: 1 }), env(WET)); assert.ok(y.wr > y.V + 1 && Math.abs(y.wf - y.V) < 0.5 && y.rubR > 0.2 && y.rubF < 0.1, `${y.wf} ${y.wr} ${y.V}`);
  const h = drive(rolling(CARS.yoru, 30), 0.4, () => ({ steer: 0.6, hand: true })); assert.ok(h.wr < 2 && h.wf > h.V * 0.7 && h.rubR > 0.5, `${h.wf} ${h.wr} ${h.V}`);
  for (const k of KEYS) { const c = drive(rolling(CARS[k], 30), 1, () => ({ throttle: 0.3 })); assert.ok(Math.abs(c.wf - c.V) < 0.6 && Math.abs(c.wr - c.V) < 0.6 && c.rubF < 0.05 && c.rubR < 0.05, `${k} rolls at ${c.V}, wheels at ${c.wf} and ${c.wr}`); }
  const up = freshBody(CARS.bike); let gap = 0, air = 0; drive(up, 1.6, () => ({ throttle: 1 }), env(), (c) => { if (c.wheelie > 0.06) { air += STEP; gap = Math.max(gap, c.V - c.wf); } }); assert.ok(air > 0.2 && gap > 1.5, `the front wheel keeps driving in the air: ${air} s, ${gap}`);
});

// ---------------------------------------------------------------- drawn
/** where the lowest point of each tyre is, metres above the plane the thing was put down on */
function feet(v) { v.root.updateMatrixWorld(true); const inv = v.root.matrixWorld.clone().invert(); return v.wheels.map((w) => { const c = new THREE.Vector3().setFromMatrixPosition(w.hub.matrixWorld).applyMatrix4(inv); return { z: c.z, low: c.y - w.r, front: w.front }; }); }
check('the nitrous shoves everything on the road the same, and the bike does not outrun its own figures', () => {
  for (const k of KEYS) { const go = (boost) => { const b = rolling(CARS[k], 45); drive(b, 1.5, () => ({ throttle: 1, boost }), env({ boost: 1 })); return b.V; }, gain = (go(true) - go(false)) * 3.6; say(k, `+${gain.toFixed(0)} km/h in 1.5 s`); assert.ok(gain > 30 && gain < 46, `${k}: ${gain}`); }
  let t = 0; drive(freshBody(CARS.bike), 9, () => ({ throttle: 1 }), env(), (b) => { t += STEP; return b.V < 55.6; }); say('bike 0 to 200', t.toFixed(2)); assert.ok(t > 5.6 && t < 6.5, `${t}`);
});
check('a wheelie lifts the whole bike about the spot where the back tyre stands; the brakes sink the fork and leave the back alone', () => {
  const v = createVehicle('bike', LIVERIES[0]); v.root.position.set(0, 0, 0); v.root.rotation.set(0, 0, 0); const at = (p, tip) => { v.pose(p, 0, 0, 0, 0, 0, tip); return feet(v); }, still = at(0, 0), up = at(0, 0.15), down = at(-0.04, 0), stop = at(-0.04, -0.03), back = (f) => f.find((w) => !w.front), front = (f) => f.find((w) => w.front);
  say('standing', still.map((w) => (w.low * 100).toFixed(1)), 'up', up.map((w) => (w.low * 100).toFixed(1)), 'stoppie', stop.map((w) => (w.low * 100).toFixed(1))); for (const w of still) assert.ok(Math.abs(w.low) < 0.01);
  const base = Math.abs(front(still).z - back(still).z); assert.ok(Math.abs(back(up).low) < 0.012, `the back tyre is ${back(up).low} off the road`); assert.ok(Math.abs(front(up).low - base * Math.sin(0.15)) < 0.02 && front(up).low > 0.15);
  assert.ok(Math.abs(front(stop).low) < 0.012 && back(stop).low > 0.02); for (const w of down) assert.ok(Math.abs(w.low) < 0.01, 'the fork moves, the wheels do not');
  const eye = (p) => { v.pose(p, 0, 0, 0, 0, 0, 0); v.root.updateMatrixWorld(true); const b = v.body, f = front(still).z, q = back(still).z; return [f, q].map((z) => new THREE.Vector3(0, 0, z).applyMatrix4(b.matrixWorld).y * 100); }, dive = eye(-0.03); say('fork', dive.map((x) => x.toFixed(1))); assert.ok(dive[0] < -2.5 && dive[0] > -6 && Math.abs(dive[1]) < 0.3, `${dive}`);
});
check('front and back wheels turn by themselves', () => { const v = createVehicle('yoru', LIVERIES[0]); v.pose(0, 0, 0, 0, 0, 0); const a = v.wheels.map((w) => w.a); v.pose(0, 0, 0, 0, 0, 0.3); v.wheels.forEach((w, i) => assert.equal(Math.abs(w.a - a[i]) > 0.1, !w.front)); });
check('a car stands on a banked, climbing road with all four tyres, whichever way it points', () => {
  const plane = (o, x, z) => { const X = (x - o.x) * Math.cos(o.h) + (z - o.z) * Math.sin(o.h), s = (x - o.x) * Math.sin(o.h) - (z - o.z) * Math.cos(o.h); return o.y - Math.sin(o.cam) * X + o.g * s; }; let worst = 0;
  for (const cam of [-0.12, 0, 0.12]) for (const g of [-0.08, 0, 0.08]) for (let rel = -90; rel <= 90; rel += 15) { const o = { x: 40, y: 7, z: -90, h: 0.7, cam, g }, r = new THREE.Group(); stand(r, o, 3, rel / DEG); r.updateMatrixWorld(true);
    for (const x of [-0.85, 0.85]) for (const z of [-1.3, 1.3]) { const p = new THREE.Vector3(x, 0, z).applyMatrix4(r.matrixWorld); worst = Math.max(worst, Math.abs(p.y - plane(o, p.x, p.z))); } const t = tilt(g, cam, rel / DEG); assert.equal(r.userData.roll, t.roll); }
  say('worst corner', (worst * 1000).toFixed(1), 'mm'); assert.ok(worst < 0.01, `${worst} m off the road`);
});
check('every frame moves you as far as you drove: at 60, 144 and 240 Hz, over the line, and never a smear when you are put somewhere else', () => {
  T.useMap('suzuka'); for (const hz of [60, 75, 144, 240]) { const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'trial', car: 'wedge' } }), S = sim.S, pace = createPace(STEP); while (S.roll || S.count > 0) sim.step(STEP); S.d = T.LAP_LENGTH - 60; S.x = 0; pace.clear(); let was = null, worst = 0;
    for (let i = 0; i < hz * 3; i++) { S.B.V = 40; S.B.phi = S.B.beta = S.B.r = S.B.steer = 0; S.x = 0; sim.input.up = true; const real = [S.d, S.B.phi, S.lapT]; pace.run(sim, 1 / hz); const now = [S.d, S.x, S.B.heave, S.lapT]; pace.show(S); const d = S.d, k = T.curvature(T.main, S.d); pace.back(S); assert.deepEqual([S.d, S.x, S.B.heave, S.lapT], now, 'the game must get its own numbers back'); void real; void k;
      if (was !== null && i > 3) worst = Math.max(worst, Math.abs((((d - was + T.LAP_LENGTH * 1.5) % T.LAP_LENGTH) - T.LAP_LENGTH * 0.5) / (40 / hz) - 1)); was = d; }
    say(hz, 'Hz: worst frame', `${(worst * 100).toFixed(2)}%`); assert.ok(worst < 0.02, `${hz} Hz: a frame is ${(worst * 100).toFixed(1)}% out`);
    pace.run(sim, 1.5 * STEP); S.d += 300; pace.show(S); const put = S.d; pace.back(S); assert.equal(put, S.d, 'put back on the road: drawn there at once'); }
});
check('a street fight at 144 Hz: rivals, police riders and whoever is on foot move as evenly as the road, and the game gets its own numbers back', () => {
  T.useMap('tokyo'); const sim = createSim({ mode: 'play', seed: 3, config: { mode: 'brawl', map: 'tokyo', car: 'veleno', raced: 9, difficulty: 'street' } }), S = sim.S, pace = createPace(STEP), go = driver({ pace: 0.9 }); for (let i = 0; i < 6 / STEP; i++) { go(sim.input, S, sim); sim.step(STEP); }
  S.raceT = 60; S.d = Math.max(S.d, S.from + 500); sim.patrol.join(); for (let i = 0; i < 2 / STEP; i++) { go(sim.input, S, sim); sim.step(STEP); } assert.ok(S.patrol.length, 'no police rider');
  const even = (name, of, n, most) => { let was = null, lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { pace.run(sim, 1 / 144); const o = of(), real = o && JSON.stringify([o.d, o.x, o.y, o.h, o.bd, o.bx]); pace.show(S); const q = of(), v = q?.d; pace.back(S); if (o) assert.equal(JSON.stringify([o.d, o.x, o.y, o.h, o.bd, o.bx]), real); if (was != null && v != null && i > 4) { lo = Math.min(lo, v - was); hi = Math.max(hi, v - was); } was = v; } say(name, lo.toFixed(3), hi.toFixed(3)); assert.ok(hi - lo < most, `${name}: ${lo.toFixed(3)} to ${hi.toFixed(3)} m a picture`); };
  even('rival', () => S.rivals[0], 40, 0.13); even('police rider', () => S.patrol[0], 40, 0.13); sim.tumble(1); even('you, sliding', () => S.foot, 26, 0.13);
});
check('walls do not drive: a lap with nobody steering is at least a third slower than a tidy one, for everything, everywhere', () => {
  for (const map of ['tokyo', 'kite', 'suzuka']) { T.useMap(map); for (const car of KEYS) { const run = (hands, max) => { const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'trial', car } }); let t = 0; for (; t < max && !sim.S.lapTimes.length; t += STEP) { hands(sim); sim.step(STEP); } return sim.S.lapTimes[0] || Infinity; }, go = driver(), tidy = run((s) => go(s.input, s.S, s), 400), none = run((s) => { s.input.up = true; }, tidy * 1.35 + 6); say(map, car, tidy.toFixed(1), none === Infinity ? 'still out there at +35%' : none.toFixed(1)); assert.ok(tidy < 400); assert.ok(none >= tidy * 1.35, `${map} ${car}: ${none.toFixed(1)} against ${tidy.toFixed(1)}`); } }
});
console.log(`\nREDLINE physics: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); if (failed) process.exit(1);
