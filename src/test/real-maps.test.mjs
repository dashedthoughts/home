// On the Real stats every car and every bike gets round every map, with rivals, and is neither stuck nor lost.
//   node test/real-maps.test.mjs [map]
import assert from 'node:assert/strict';
import * as T from '../src/game/track/circuit.js';
import { CARS } from '../src/game/config.js';
import { REAL } from '../src/game/real.js';
import { createSim, STEP } from '../src/game/sim.js';
import { driver } from './hands.mjs';

let failed = 0; const times = {};
for (const map of process.argv[2] ? [process.argv[2]] : ['kite', 'tokyo', 'suzuka', 'pass']) for (const car of Object.keys(CARS)) {
  T.useMap(map); let end = null; const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'race', laps: 1, map, car, stats: 'real', police: false }, onEvent: (e) => { if (e.type === 'over' || e.type === 'complete') end = e; } }), S = sim.S, me = driver(); let t = 0; for (; t < 600 && !end; t += STEP) { me(sim.input, S, sim); sim.step(STEP); }
  try { assert.equal(end?.reason, 'finish', `${car} on ${map}: ${end?.reason || `still on the way after ${t.toFixed(0)} s, ${(S.d - S.from).toFixed(0)} of ${S.end - S.from} m`}`); if (REAL[car] !== CARS[car]) for (const r of S.rivals) assert.equal(r.spec.kw, REAL[r.car].kw, `${r.id} drives on other figures`); (times[map] ||= []).push(`${car} ${end.time.toFixed(0)}`); } catch (e) { failed++; console.log('FAILED', e.message); }
}
for (const m in times) console.log('ok', m, times[m].join(', ')); process.exitCode = failed ? 1 : 0;
