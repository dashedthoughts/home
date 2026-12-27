// The feeling of speed: the curves of render/lens.js, what goes by (passing.js) and that the dials tell the truth. Run: node test/rush.test.mjs
import assert from 'node:assert/strict';
import * as L from '../src/game/render/lens.js';
import { createPassing } from '../src/game/passing.js';
import { lampGap } from '../src/game/render/track3d.js';
import { createSim, STEP } from '../src/game/sim.js';
import * as T from '../src/game/track/circuit.js';

let n = 0; const check = (name, f) => { f(); n++; console.log(`ok ${name}`); }, at = (k) => k / 3.6, RISE = ['tremble', 'shutter', 'rim', 'streak', 'drift', 'wind', 'roar'];
check('nothing of it jumps, nothing ever falls as you go faster, and backwards counts as forwards', () => {
  for (const f of [...RISE, 'lines', 'seatFov']) { let was = L[f](0), most = 0; const all = L[f](at(420)) - was; for (let k = 1; k <= 450; k++) { const v = L[f](at(k)); assert.ok(Number.isFinite(v) && v >= was - 1e-12, `${f} at ${k}`); most = Math.max(most, v - was); was = v; } assert.ok(most < all * 0.12, `${f}: a step of ${(most / all).toFixed(2)} of the whole in one km/h`); assert.equal(L[f](at(-90)), L[f](at(90))); }
});
check('it is there where most of the driving is: a good part of the way from standing still to flat out is done by 200 km/h, and there is more to come', () => {
  for (const [f, by200] of [['tremble', 0.45], ['drift', 0.6], ['rim', 0.4], ['streak', 0.4], ['roar', 0.5], ['shutter', 0.6], ['wind', 0.25]]) { const a = L[f](0), b = L[f](at(400)) - a, k = (L[f](at(200)) - a) / b; assert.ok(k > by200 && k < 0.93, `${f}: ${k.toFixed(2)}`); assert.ok(L[f](at(100)) - a > b * 0.02, `${f} at 100`); }
  const o = L.behind(0), m = L.behind(at(170)), e = L.behind(L.FLAT); assert.ok((m.fov - o.fov) / (e.fov - o.fov) > 0.5 && (o.h - m.h) / (o.h - e.h) > 0.7);
});
check('the ground beside the car runs at least a tenth quicker through the picture than it did, from 100 to 300 km/h, and the car keeps its size', () => {
  const was = L.atHome, run = (l, V) => { const a = Math.atan((l.h - 1.1) / (l.dist + 12)) + (l.fov * Math.PI) / 360; return (V / l.h) * Math.sin(a) ** 2; }, wide = (l) => 1 / ((l.dist - 1.7) * Math.tan((l.fov * Math.PI) / 360));
  for (const k of [100, 150, 200, 300]) { const V = at(k), a = was(V), b = L.behind(V); assert.ok(run(b, V) > run(a, V) * 1.1, `${k}: ${(run(b, V) / run(a, V)).toFixed(3)}`); assert.ok(wide(b) >= wide(a), `${k}: ${wide(b) / wide(a)}`); }
});
check('the picture stays sharp and nobody gets sick: the lens nods by two lines at the most, a joint is over in a sixth of a second, brakes dip it by a degree', () => {
  const line = (75 * Math.PI) / 180 / 932; for (let k = 0; k <= 450; k += 10) for (const g of [0.5, 1, 1.2]) assert.ok(L.tremble(at(k), g) < 2.6 * line, `${k} ${g}: ${(L.tremble(at(k), g) / line).toFixed(2)} lines`);
  assert.equal(L.tremble(at(45)), 0); assert.ok(L.tremble(at(100)) > 0.3 * line); assert.ok(L.tremble(at(100), 1.2) > L.tremble(at(100), 0.55) * 2);
  for (let t = 0; t < 1; t += 0.002) assert.ok(Math.abs(L.knock(L.FLAT, t, 3)) < 0.006 && (t < 0.17 || L.knock(L.FLAT, t) === 0)); assert.equal(L.knock(2, 0), 0);
  assert.ok(L.dip(-60) >= -0.0175 && L.dip(-12) < -0.01 && L.dip(9) > 0 && L.dip(30) <= 0.006 && L.dip(0) === 0);
  for (const V of [0, 30, 60, L.FLAT]) { const f = L.behind(V).fov; assert.ok(f + L.thrown(f) <= 77.01 && L.thrown(f) >= 4); }
});
check('in town the paint keeps its edges, and the stones of the road never run together into nothing but lines', () => { assert.ok(L.shutter(at(50)) < 0.45 && L.shutter(at(100)) > 0.9 && L.shutter(at(300)) < 2.4); assert.ok(L.lines(L.FLAT) <= 0.7 && L.lines(L.FLAT, 1) < 0.4); });
check('what goes by is heard by how fast and how near it was: a hand away it is loud, across the street a breath, and at walking pace nothing', () => { assert.ok(L.whoosh(70, 0.3) > 2 * L.whoosh(70, 5)); assert.ok(L.whoosh(70, 1) > 2 * L.whoosh(30, 1)); assert.equal(L.whoosh(8, 0), 0); assert.ok(L.whoosh(200, -3) < 1.5); });
check('a lap of posts: every lamp cracks past once, on its own side, the nearer side louder, and in the tunnel there are none', () => {
  T.useMap('tokyo'); const sim = createSim({ mode: 'play', seed: 5, config: { map: 'tokyo', mode: 'trial', car: 'tenrai', police: false } }), S = sim.S, by = createPassing(), G = lampGap(T.main), got = []; Object.assign(S, { pi: 0, x: 3, count: 0, tunnel: false }); S.cars.length = S.rivals.length = 0; S.B.V = 55; S.district = T.main.D[100];
  for (S.d = 300; S.d < 300 + G * 6; S.d += 55 / 60) by(S, T.paths, T.SCENE, (...a) => got.push(a)); const l = got.filter((q) => q[0] === 'lamp' && q[1] < 0), r = got.filter((q) => q[0] === 'lamp' && q[1] > 0); assert.ok(Math.abs(l.length - 6) <= 1 && Math.abs(r.length - 6) <= 1, `${l.length} ${r.length}`); assert.ok(r[0][2] > l[0][2], 'you are on the right');
  assert.ok(Math.abs(got.filter((q) => q[0] === 'joint').length - (G * 6) / L.JOINT) <= 1); got.length = 0; S.tunnel = true; for (let i = 0; i < 300; i++) { S.d += 55 / 60; by(S, T.paths, T.SCENE, (...a) => got.push(a)); } assert.deepEqual(got.map((q) => q[0]), ['mouth']);
  S.tunnel = false; by(S, T.paths, T.SCENE, () => {}); got.length = 0; S.cars.push({ d: S.d + 30, x: S.x - 3, V: -20, pi: 0, kind: 'sedan' }, { d: S.d + 20, x: S.x + 3, V: 50, pi: 0, kind: 'sedan' }); for (let i = 0; i < 300; i++) { S.d += 55 / 60; for (const c of S.cars) c.d += c.V / 60; by(S, T.paths, T.SCENE, (...a) => got.push(a)); }
  const cars = got.filter((q) => q[0] === 'car'); assert.equal(cars.length, 1, JSON.stringify(cars)); assert.ok(cars[0][1] < 0 && Math.abs(cars[0][3] - 75) < 1, 'the one that came at you, on the left. The one you creep past makes no wind');
});
check('in a long bend the car sits calm in the picture with its nose a little into the bend, never out of it', () => { for (let v = 60; v <= 300; v += 20) for (const g of [0.4, 1, 1.8]) { const V = at(v), k = Math.min(0.017, (g * 9.8) / (V * V)), a = (L.noseIn(V, k) * 180) / Math.PI; assert.ok(a > 0 && a < 4, `${v} km/h at ${g} g: ${a.toFixed(2)} degrees`); } });
check('the shown speed is the true one: metres of road a second, on the straight', () => {
  const sim = createSim({ mode: 'play', seed: 5, config: { map: 'tokyo', mode: 'trial', car: 'wedge', police: false } }), S = sim.S; Object.assign(S, { count: 0, roll: false, cars: [], nextT: 1e12, raceT: 3, held: true, d: 300, x: 0 }); S.B.V = 50; S.B.gear = 4; sim.input.up = true; let way = 0, said = 0; const d0 = S.d; for (let t = 0; t < 2; t += STEP) { const d = S.d; sim.step(STEP); way += S.d - d; said += S.B.V * STEP; } assert.ok(S.d > d0 + 90 && Math.abs(way / said - 1) < 0.02, `${way} ${said}`);
});
console.log(`\nRUSH: ${n} checks passed`);
