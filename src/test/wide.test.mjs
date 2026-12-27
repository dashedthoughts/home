// Too fast into a bend at Suzuka: it costs you, and you are back in it. And no wall keeps a car. Run: node test/wide.test.mjs (VERBOSE=1 for the numbers)
import assert from 'node:assert/strict';
import { createSim, STEP } from '../src/game/sim.js';
import { gearTop, gearsOf } from '../src/game/physics.js';
import * as T from '../src/game/track/circuit.js';
import { driver, KEYS } from './hands.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), P = {}, say = (...a) => process.env.VERBOSE && console.log('   ', ...a); let n = 0; const check = (name, f) => { f(); n++; console.log(`ok ${name}`); };
T.useMap('suzuka'); const L = T.LAP_LENGTH;
const start = (car, s, V, x) => { const sim = createSim({ mode: 'play', seed: 1, config: { map: 'suzuka', mode: 'trial', car, assist: false, police: false }, onEvent() {} }), S = sim.S, B = S.B; Object.assign(S, { count: 0, roll: false, raceT: 5, cars: [], nextT: 1e12, d: s, x }); Object.assign(B, { V, phi: 0, beta: 0, r: 0, throttle: 1, temp: 0.7, gear: 1 }); while (B.gear < gearsOf(S.car) && gearTop(S.car, B.gear) < V * 1.05) B.gear++; return sim; };
const lineOf = (sim) => { const p = sim.profile(sim.S.car); return (d) => p[Math.floor((T.wrap(d) / L) * p.length) % p.length]; };
/** through one bend on the arrow keys, turned up this much too fast (0 = not). On the grass: foot down, and the wheel over until the nose points at the road. Seconds to well past it, and seconds on the grass */
function bend(car, c, over, x0, pace = 0.93) {
  const sim = start(car, c.s - 260, 1, 0), S = sim.S, B = S.B, i = sim.input, at = lineOf(sim), prof = Float64Array.from(sim.profile(S.car)), end = c.end + 420, turn = c.s + (c.end - c.s) * 0.25, up = clamp(c.s - Math.max(0, ...T.corners.map((q) => q.end).filter((e) => e < c.s - 2)), 60, 260);
  let slow = 1e9; for (let d = c.s; d < c.end; d++) slow = Math.min(slow, at(d));
  if (over) for (let d = c.s - up; d < turn; d += 0.5) { const j = Math.floor((T.wrap(d) / L) * prof.length) % prof.length; prof[j] = Math.max(prof[j], Math.sqrt((slow * (1 + over)) ** 2 + 28 * Math.max(0, c.s - d))); }
  B.V = at(S.d) * 0.9; B.gear = 1; while (B.gear < gearsOf(S.car) && gearTop(S.car, B.gear) < B.V * 1.05) B.gear++; S.x = T.lineAt(S.d) + x0; const go = driver({ ...KEYS, pace }), seen = { profile: () => prof }; let t = 0, off = 0;
  for (; t < 40 && S.d < end; t += STEP) {
    go(i, S, seen);
    if (over && S.d > c.s && S.d < c.end && S.off <= 0.3) { const h = B.phi * c.dir; i.left = i.right = false; if (h < 0.12) i[c.dir > 0 ? 'right' : 'left'] = true; else if (h > 0.3) i[c.dir > 0 ? 'left' : 'right'] = true; if (!(S.d < turn && i.down)) { i.up = true; i.down = false; } } // they hold the wheel into the bend and the gas down
    if (over && S.off > 0.3 && S.d > c.s) { off += STEP; T.sample(T.main, T.wrap(S.d), P); const side = Math.sign(S.x), q = -B.phi * side, want = clamp(0.14 + (Math.abs(S.x) - (side > 0 ? P.wr : P.wl)) * 0.035, 0.14, 0.42), k = q < want - 0.05 ? -side : q > want + 0.09 ? side : 0; i.up = true; i.down = false; i.left = k < 0; i.right = k > 0; }
    sim.step(STEP);
  }
  return { t, off };
}

check('a bend taken too fast costs a second or two and not the race, in a tidy, a tail-happy and a very fast car', () => {
  const all = []; for (const car of ['wedge', 'yoru', 'skadi']) for (const name of ['Turn 1', 'Degner 2', 'Hairpin', 'Spoon', '130R', 'Last chicane']) {
    const c = T.corners.find((q) => q.name === name), good = Math.min(...[0.89, 0.95].flatMap((p) => [-0.6, 0.6].map((x) => bend(car, c, 0, x, p).t))); // driven well
    for (const over of [0.15, 0.3, 0.5]) for (const x of [-0.8, 0.8]) { const r = bend(car, c, over, x); if (r.off > 1.5) { all.push(r.t - good); say(car, name, over, `${(r.t - good).toFixed(1)} s, ${r.off.toFixed(1)} s on the grass`); } } }
  all.sort((a, b) => a - b); const mean = all.reduce((a, b) => a + b, 0) / all.length, p90 = all[Math.floor(all.length * 0.9)]; console.log(`     ${all.length} times off the road: ${mean.toFixed(2)} s on average, nine in ten under ${p90.toFixed(1)}, worst ${all.at(-1).toFixed(1)}`);
  assert.ok(all.length > 40, `${all.length} left the road`); assert.ok(mean > 0.8 && mean < 1.9, `${mean}`); assert.ok(p90 < 3, `${p90}`); assert.ok(all.at(-1) < 5, `${all.at(-1)}`);
});

check('nose into the wall anywhere on the lap, foot down: never beyond it, and rolling again within a few seconds, whatever the hands do', () => {
  let worst = 0, runs = 0; for (const car of ['wedge', 'yoru']) for (let j = 0; j < 20; j++) for (const side of [-1, 1]) for (const [V, a] of [[8, 1.4], [20, 1.2], [45, 0.6]]) for (const hands of ['none', 'in', 'back']) {
    const s = ((j + 0.5) / 20) * L; T.sample(T.main, s, P); const sim = start(car, s, V, side * ((side > 0 ? P.wr + P.gr : P.wl + P.gl) - 2.4)), S = sim.S, B = S.B, i = sim.input; B.phi = side * a; let t = 0, ok = 0, hit = false; runs++;
    for (; t < 7 && ok < 0.25; t += STEP) { const h = B.phi + B.beta, k = hands === 'none' ? 0 : hands === 'in' ? (t < 1.2 ? side : h > 0.1 ? -1 : h < -0.1 ? 1 : 0) : h * side > -0.25 && S.off > 0.3 ? -side : h > 0.3 ? -1 : h < -0.3 ? 1 : 0; i.up = true; i.left = k < 0; i.right = k > 0; sim.step(STEP); hit ||= !!S.wall; assert.ok(Number.isFinite(B.V + S.x + S.d)); T.sample(T.main, T.wrap(S.d), P); assert.ok(S.x < P.wr + P.gr && S.x > -P.wl - P.gl, `${car} at ${s.toFixed(0)}: beyond the wall`); ok = hit && B.V > 12 && Math.cos(h) > 0.9 ? ok + STEP : 0; }
    worst = Math.max(worst, t); assert.ok(t < 6, `${car} at ${s.toFixed(0)}, side ${side}, ${V} m/s, hands ${hands}: still at it`); }
  console.log(`     ${runs} times into the wall, rolling again after ${worst.toFixed(1)} s at the latest`);
});
check('a street has walls and no grass: rolling along one with the nose a hand into it, foot down, a short turn of the wheel is enough to get away', () => {
  T.useMap('tokyo'); const L2 = T.LAP_LENGTH; let runs = 0; for (const car of ['wedge', 'vespera', 'tenrai']) for (const [V, a] of [[8, 0.1], [15, 0.1], [8, 0.3]]) for (let j = 0; j < 10; j++) for (const side of [-1, 1]) {
    const s = ((j + 0.5) / 10) * L2; T.sample(T.main, s, P); const sim = createSim({ mode: 'play', seed: 1, config: { map: 'tokyo', mode: 'trial', car, assist: false, police: false }, onEvent() {} }), S = sim.S, B = S.B; Object.assign(S, { count: 0, roll: false, raceT: 5, cars: [], nextT: 1e12, d: s, x: side * ((side > 0 ? P.wr + P.gr : P.wl + P.gl) - 1.2) }); Object.assign(B, { V, phi: side * a, beta: 0, r: 0, throttle: 1, temp: 0.7, gear: 1 });
    let hit = -1, off = 0; for (let t = 0; t < 6 && off < 0.5; t += STEP) { if (S.wall && hit < 0) hit = t; const k = hit >= 0 && t - hit > 0.2 && (t - hit) % 1.5 < 0.5 ? -side : 0; Object.assign(sim.input, { up: true, left: k < 0, right: k > 0 }); sim.step(STEP); off = B.V > 13 && !S.wall ? off + STEP : 0; } runs++; assert.ok(off >= 0.5, `${car} at ${s.toFixed(0)}, side ${side}, ${V} m/s, nose ${a}: still on it at ${B.V.toFixed(1)} m/s after 6 s`); }
  console.log(`     ${runs} times along a wall`); T.useMap('suzuka');
});
console.log(`\nWIDE: ${n} checks passed`);
