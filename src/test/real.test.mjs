// Real figures (src/game/real.js): every machine does what its papers say, within 5 percent; it can be driven; and nothing is mixed up with Balanced.
//   node test/real.test.mjs
import assert from 'node:assert/strict';
import { measure } from './figures.test.mjs';
import { CARS, DEFAULT_CONFIG, keyOf, tuned } from '../src/game/config.js';
import { REAL, carOf, garageOf, unitFor } from '../src/game/real.js';
import { UNITS } from '../src/game/police.js';
import { createSim, STEP } from '../src/game/sim.js';
import { driver } from './hands.mjs';

let n = 0, failed = 0; const check = (name, f) => { try { const s = f(); n++; console.log('ok', name, s || ''); } catch (e) { failed++; console.log('FAILED', name, '\n   ', e.message); } };
const STOP = { wedge: 32.7, yoru: 35, vespera: 39, tenrai: 32.7, ryusei: 35, skadi: 30.5, aliseo: 30, bike: 38, veleno: 38, diva: 39, vektor: 39, kurenai: 40, ...(CARS.sturm ? { sturm: 31 } : {}) };

check('every machine does what its papers say, within 5 percent', () => {
  const bad = []; for (const [k, stop] of Object.entries(STOP)) { const c = REAL[k], m = measure(c), [ps, kg, s, kmh, g] = c.papers; assert.ok(c !== CARS[k], `${k} has no real figures`);
    for (const [w, have, want] of [['0-100', m.t100, s], ['top', m.top, kmh], ['g', m.g, g], ['100-0', m.stop, stop]]) if (Math.abs(have / want - 1) > 0.05) bad.push(`${k} ${w}: ${have?.toFixed(2)}, not ${want}`);
    if (Math.abs(c.mass * 1000 - kg - 80) > 25) bad.push(`${k} weighs ${c.mass}`); if (Math.abs(c.kw / 0.7355 - ps) > 8) bad.push(`${k}: ${(c.kw / 0.7355).toFixed(0)} PS`); if (!(c.eta >= 0.7 && c.eta <= 0.95)) bad.push(`${k} eta ${c.eta}`); }
  assert.deepEqual(bad, []);
});
check('Balanced is the default and is left as it was', () => { assert.equal(DEFAULT_CONFIG.stats, 'balanced'); for (const k in CARS) { assert.equal(carOf({ car: k }), CARS[k]); assert.equal(carOf({ car: k, stats: 'balanced' }), CARS[k]); assert.equal(garageOf({ stats: 'real' })[k], REAL[k]); } });
check('times, ghosts and results are kept apart', () => { for (const kind of ['lap', 'race', 'ghost']) for (const map of ['kite', 'tokyo']) for (const route of [null, 'r1']) { const c = { car: 'yoru', map, route }; assert.notEqual(keyOf(kind, c), keyOf(kind, { ...c, stats: 'real' })); assert.equal(keyOf(kind, c), keyOf(kind, { ...c, stats: 'balanced' })); } });
check('the police stay as far ahead of you as they were', () => { for (const u of Object.values(UNITS)) { assert.equal(unitFor(u, { car: 'yoru' }), u); for (const k in STOP) { const r = unitFor(u, { car: k, stats: 'real' }); assert.ok(Math.abs(r.top / u.top - REAL[k].papers[3] / CARS[k].papers[3]) < 1e-9); assert.ok(r.kw > 0 && r.grip > 0 && r.brake > 0); } } });
check('changing the setting changes the car you sit in, and back', () => { const sim = createSim({ mode: 'play', seed: 1, config: { map: 'kite', mode: 'race', car: 'tenrai' } }); assert.equal(sim.S.car.kw, tuned(CARS.tenrai).kw); sim.configure({ stats: 'real' }); assert.equal(sim.S.car.kw, tuned(REAL.tenrai).kw); sim.reset(1);
  for (const r of sim.S.rivals) assert.equal(r.spec.kw, REAL[r.car].kw, `${r.id} drives on other figures`); sim.configure({ stats: 'balanced' }); sim.reset(1); assert.equal(sim.S.car.kw, tuned(CARS.tenrai).kw); });
/** so many seconds of the game, driven by hands that know the car */
const drive = (cfg, secs) => { const sim = createSim({ mode: 'play', seed: 3, config: { map: 'kite', stats: 'real', ...cfg } }), S = sim.S, me = driver(); let t = 0; for (; t < secs && !S.over; t += STEP) { me(sim.input, S, sim); sim.step(STEP); if (!Number.isFinite(S.d) || !Number.isFinite(S.B.V)) throw new Error(`${cfg.car} is nowhere after ${t.toFixed(1)} s`); } return { S, t, way: S.d }; };
for (const [name, cars] of [['cars', ['wedge', 'yoru', 'vespera', 'tenrai', 'ryusei', 'skadi', 'aliseo', ...(CARS.sturm ? ['sturm'] : [])]], ['bikes', ['bike', 'veleno', 'diva', 'vektor', 'kurenai']]]) check(`all ${name} can be driven through a race, and nobody is lost`, () => cars.map((car) => { const { S, way } = drive({ car, mode: 'race', police: false }, 45); assert.ok(way > 1100, `${car} came ${way.toFixed(0)} m in 45 s`); for (const r of S.rivals) assert.ok(r.d > 900, `${car}: ${r.id} came ${r.d.toFixed(0)} m`); return `${car} ${way.toFixed(0)} m, others ${S.rivals.map((r) => r.d.toFixed(0)).join(' ')}`; }).join(' · '));
check('a chase works: they come, and they can keep up', () => { const { S } = (() => { const sim = createSim({ mode: 'play', seed: 5, config: { map: 'kite', mode: 'roam', car: 'vespera', stats: 'real', police: true } }), me = driver(); let near = 1e9; sim.police.raise(3); for (let t = 0; t < 40; t += STEP) { me(sim.input, sim.S, sim); sim.step(STEP); for (const u of sim.S.cops) near = Math.min(near, Math.abs(u.d - sim.S.d)); } return { S: { near } }; })(); assert.ok(S.near < 60, `nobody came nearer than ${S.near.toFixed(0)} m`); });
check('a street fight stays together, whatever you ride', () => ['vektor', 'veleno'].map((car) => { const { S } = drive({ car, mode: 'brawl', police: true }, 30); const far = S.rivals.map((r) => Math.abs(r.d - S.d)); assert.ok(Math.min(...far) < 120, `${car}: the nearest is ${Math.min(...far).toFixed(0)} m off`); return `${car} ${far.map((f) => f.toFixed(0)).join(' ')}`; }).join(' · '));
console.log(failed ? `${failed} FAILED` : `${n} passed`); process.exitCode = failed ? 1 : 0;
