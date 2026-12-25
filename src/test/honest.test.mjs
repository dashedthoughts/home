// You have to drive it. Nobody laps or wins by leaning on walls, in any vehicle, dry or wet, with the light assist or without it; and a lorry parked in a
// shortcut stops you where you met it, once. Run: node test/honest.test.mjs [tokyo|kite|suzuka|pass]  (VERBOSE=1 for the numbers)
import assert from 'node:assert/strict';
import { createSim, STEP } from '../src/game/sim.js';
import { CARS } from '../src/game/config.js';
import * as T from '../src/game/track/circuit.js';
import { driver } from './hands.mjs';

const only = process.env.ONLY; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a), MAPS = process.argv[2] ? process.argv[2].split(',') : ['tokyo', 'kite', 'suzuka', 'pass'], KEYS = Object.keys(CARS);
let n = 0, failed = 0; const check = (name, f) => { if (only && !name.includes(only)) return; try { f(); n++; console.log(`ok ${name}`); } catch (e) { failed++; console.log(`FAILED ${name}\n    ${e.message}`); } };
const STEEL = ['tokyo', 'kite']; // the maps with a lorry or a container standing in a shortcut
const flat = (sim) => { sim.input.up = sim.input.boost = true; };

/** a time trial until the first lap is in, or max seconds */
function lapOf(map, car, weather, hands, max) { const sim = createSim({ mode: 'play', seed: 1, config: { map, mode: 'trial', car, weather, assist: false } }); let t = 0; for (; t < max && !sim.S.lapTimes.length; t += STEP) { hands(sim); sim.step(STEP); } return [sim.S.lapTimes[0] || Infinity, sim.S.d / T.LAP_LENGTH]; }

check('flat out with nobody steering, no vehicle gets round in one and nine tenths the time of a tidy lap, dry or wet', () => {
  for (const map of MAPS) { T.useMap(map); for (const car of KEYS) for (const weather of ['clear', 'rain']) { const go = driver({ brave: true } /* the quickest there is, in the wet too: the lap this limit was set against */), [tidy] = lapOf(map, car, weather, (s) => go(s.input, s.S, s), 420); assert.ok(tidy < 420, `${map} ${car} ${weather}: the tidy lap never came in`); const [none, far] = lapOf(map, car, weather, flat, tidy * 1.9); say(map, weather, car, `tidy ${tidy.toFixed(1)} s; no steering: ${(far * 100).toFixed(0)}% of a lap in twice that`); assert.equal(none, Infinity, `${map} ${car} ${weather}: ${none} against ${tidy}`); } }
});

check('flat out with nobody steering, no vehicle beats anyone home on Easy, dry or wet, with the light assist or without it', () => {
  for (const map of MAPS) { T.useMap(map); for (const car of KEYS) for (const [weather, assist] of [['clear', true], ['rain', true], ['clear', false]]) { let end = null; const sim = createSim({ mode: 'play', seed: 1, config: { map, mode: 'race', car, weather, difficulty: 'chill', assist }, onEvent(e) { if (e.type === 'over' || e.type === 'complete') end = e; } }); let t = 0; for (; t < 900 && !end && !sim.S.rivals.every((r) => r.home); t += STEP) { flat(sim); sim.step(STEP); }
    say(map, weather, car, assist ? 'light assist' : 'no assist', end ? `${end.reason} P${end.pos}` : `everyone else home after ${t.toFixed(0)} s, ${(sim.S.d / T.LAP_LENGTH).toFixed(2)} laps done`); assert.ok(!end || end.reason !== 'finish' || end.pos === 4, `${map} ${car} ${weather}: P${end?.pos}`); } }
});

check('straight into a parked lorry or container, dry or wet: every vehicle stops at its face, is not thrown sideways, and pays once', () => {
  let runs = 0; for (const map of MAPS) { if (!STEEL.includes(map)) continue; T.useMap(map); for (const car of KEYS) for (const weather of ['clear', 'rain']) for (const V of [15, 30, 45]) for (const off of [0, 0.35, -0.35]) {
    const list = createSim({ mode: 'play', seed: 1, config: { map, mode: 'trial', car, weather, assist: false } }).S.blocks.filter((k) => !k.soft && k.p);
    for (let j = 0; j < list.length; j++) { const ev = []; let end = false; const sim = createSim({ mode: 'play', seed: 1, config: { map, mode: 'race', difficulty: 'street', police: false, car, weather, assist: false }, onEvent: (e) => { if (e.type === 'wall') ev.push(e); if (e.type === 'over') end = true; } }), S = sim.S, k = S.blocks.filter((q) => !q.soft && q.p)[j];
      S.count = 0; S.roll = false; S.cars = []; S.rivals.length = 0; S.nextT = 1e12; S.blocks = [k]; S.pi = k.p; S.bs = k.s - k.l / 2 - S.car.l / 2 - 5; if (S.bs < 3) continue; S.x = k.x + off * k.w; S.B.V = V; S.B.phi = S.B.beta = S.B.r = 0; S.B.gear = 3;
      let was = S.x, jump = 0, slow = 99, through = false; for (let t = 0; t < 0.9 && !end; t += STEP) { sim.input.up = true; sim.step(STEP); if (S.pi !== k.p) break; jump = Math.max(jump, Math.abs(S.x - was)); was = S.x; slow = Math.min(slow, S.B.V); if (S.bs > k.s) through = true; }
      const hit = ev.filter((e) => e.cost > 0).length, name = `${map} ${k.kind} at ${k.s.toFixed(0)}, ${car} ${weather} ${V} m/s off ${off}`; runs++; assert.ok(ev.length > 0, `${name}: never met it`); assert.ok(jump < 0.3, `${name}: ${jump.toFixed(2)} m sideways in one step`); assert.ok(slow < 3, `${name}: still doing ${slow.toFixed(1)}`); assert.ok(!through, `${name}: through it`); assert.equal(hit, 1, `${name}: charged ${hit} times`); } } }
  say(runs, 'runs into parked steel'); if (MAPS.some((m) => STEEL.includes(m))) assert.ok(runs > 60, `${runs}`);
});
console.log(`\nREDLINE honest: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); if (failed) process.exit(1);
