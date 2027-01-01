// The other three (racers.js): on your level, inside what the car can do, each with a way of driving of his own, and nobody helped along where you can see it.
//   node test/racers.test.mjs   (VERBOSE=1 for the numbers)
import assert from 'node:assert/strict';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createSim, STEP } from '../src/game/sim.js';
import { CARS, RIVALS, NITROUS } from '../src/game/config.js';
import { gripAt, stopAt, pullAt } from '../src/game/physics.js';
import { MANNERS, LEVELS, rideOf, classOf } from '../src/game/racers.js';
import { driver } from './hands.mjs';
import * as T from '../src/game/track/circuit.js';

let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
const asked = (name) => !process.env.ONLY || name.includes(process.env.ONLY), check = (name, f) => { if (!isMainThread || !asked(name)) return; /* a thread only drives its own nights, below */ try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', (e.stack || e.message).split('\n').slice(0, 4).join('\n    ')); } };
const HANDS = { good: () => driver({ pace: 0.96 }), average: () => driver({ digital: true, delay: 0.1, pace: 0.9 }), sloppy: () => driver({ digital: true, delay: 0.2, pace: 0.8 }) };
/** one race: how many seconds ahead of the best of them you are home (behind: less than 0) */
function race(map, route, hands, o = {}) {
  T.useMap(map); let end = null; const ev = []; const sim = createSim({ mode: 'play', seed: o.seed || 1, config: { mode: 'race', map, route, car: o.car || 'wedge', difficulty: o.difficulty || 'street', police: false, foe: o.foe || 0, form: o.form || 0, raced: o.raced ?? 9, weather: o.weather || 'clear' }, onEvent: (e) => { ev.push(e.type); if (e.type === 'over' || e.type === 'complete') end = e; } }), go = HANDS[hands](), S = sim.S;
  for (let t = 0; t < 300 && !end; t += STEP) { go(sim.input, S, sim); sim.step(STEP); o.each?.(S); } assert.equal(end?.reason, 'finish', `${map} ${route} ${hands}`);
  const all = sim.standings(), me = all.find((r) => r.you).home, best = Math.min(...all.filter((r) => !r.you).map((r) => r.home)); say(map, route, o.car || 'wedge', hands, o.difficulty || '', `${(best - me).toFixed(1)} s`, `P${end.pos}`); return { lead: best - me, best, me, S, ev, form: sim.minds.form };
}

/** the same race dry and in the rain, on the same night: what the rain costs the best of them, and what it costs you, in seconds */
const RAIN = 'rain slows everybody alike: nobody reads a wet road as a slow driver', NIGHTS = [0, 1, 2].map((k) => Array.from({ length: 5 }, (_, i) => i * 3 + k + 1)), mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const cost = (seed) => { const [w, d] = ['rain', 'clear'].map((weather) => race('tokyo', 'wrong-way-home', 'average', { difficulty: 'redline', weather, seed })); return { them: w.best - d.best, you: w.me - d.me }; };
if (!isMainThread) parentPort.postMessage(workerData.map(cost));
// fifteen nights on three threads beside the other checks, judged at the end
const wet = isMainThread && asked(RAIN) ? Promise.all(NIGHTS.map((l) => new Promise((ok) => { const w = new Worker(new URL(import.meta.url), { workerData: l }); w.once('message', ok); w.once('error', (e) => ok(e)); w.once('exit', () => ok(new Error('a night never came home'))); }))) : [];

/** the middle one of three nights: one alone swings by a second or two, whoever drives */
const night3 = (f) => [1, 2, 3].map(f).sort((a, b) => a - b)[1];

check('three characters, and no two of them alike', () => {
  assert.deepEqual(Object.keys(MANNERS).sort(), RIVALS.map((r) => r.id).sort()); const { otto: o, mira: m, kurogane: k } = MANNERS;
  assert.equal(new Set([o.how, m.how, k.how]).size, 3); assert.ok(o.late < m.late && m.late < k.late, 'who brakes when'); assert.ok(o.guard === 0 && k.guard > m.guard, 'who shuts the door'); assert.ok(m.shot > k.shot && k.shot > o.shot, 'who empties the bottle');
  for (const L of Object.values(LEVELS)) assert.ok(L.floor < L.even && L.even < L.roof && L.roof <= 1);
});
check('everybody turns up in a car of the class of yours, and in three different ones', () => {
  for (const car of Object.keys(CARS)) { const cars = RIVALS.map((r) => rideOf(r.id, car)); assert.equal(new Set(cars).size, 3, `${car}: ${cars}`); for (const c of cars) assert.ok(CARS[c]); assert.ok(cars.some((c) => classOf(c) === classOf(car)) || car === 'bike', car); }
  for (const car of ['skadi', 'vespera']) { T.useMap('kite'); const { S } = createSim({ mode: 'play', seed: 1, config: { mode: 'race', map: 'kite', car } }); for (const R of S.rivals) { assert.equal(R.car, rideOf(R.id, car)); for (const k of ['grip', 'brake', 'kw', 'mass', 'top']) assert.equal(R.spec[k], CARS[car][k], `${R.name}: ${k}`); } }
});
check('they never brake, pull or go faster than the car they are in, and the bottle runs dry', () => {
  const was = new Map(); let shots = 0; race('suzuka', 'far-half', 'average', { each(S) { if (S.count > 0) return; for (const R of S.rivals) { const v = was.get(R); was.set(R, R.V); if (v == null || R.hit > 0 || R.loose > 0 || [S, ...S.rivals].some((o) => o !== R && Math.abs(o.d - R.d) < 8)) continue; /* leaning on somebody is not braking */ const a = (R.V - v) / STEP, c = R.spec; assert.ok(a > -stopAt(c, v) * 1.12 - 0.5, `${R.name} brakes at ${a.toFixed(1)}`); assert.ok(a < pullAt(c, v) * (v < 30 ? 1.5 : 1) + NITROUS.shove + 2.6, `${R.name} pulls ${a.toFixed(1)} at ${v.toFixed(0)}`); assert.ok(R.V < c.top + NITROUS.top + 0.1); assert.ok(R.tank >= -0.01 && R.tank <= 1); if (R.boost > 0) shots++; } } });
  assert.ok(shots > 60, 'nobody touched the nitrous'); void gripAt;
});
check('no hand you can see: what they give and take changes by about a percent a second at the most, and not at all at the end', () => {
  const was = new Map(); race('suzuka', 'far-half', 'sloppy', { each(S) { if (S.count > 0) return; for (const R of S.rivals) { const v = was.get(R); was.set(R, R.level + R.trim); if (v == null || S.raceT < 1) continue; const d = Math.abs(R.level + R.trim - v) / STEP; assert.ok(d < 0.015 /* was 0.0095: the owner asked for closer races (1 January) */, `${R.name}: ${(d * 100).toFixed(2)} percent a second`); if (S.end - R.d < 250) assert.equal(d, 0); } } });
});
check('a clean drive wins narrowly, an average one is in the fight to the end, a sloppy one loses by seconds, in a slow, a middle and the fastest car', () => {
  for (const [map, route, car] of [['pass', 'hill-climb', 'wedge'], ['kite', 'lantern-dive', 'vespera'], ['pass', 'hill-climb', 'skadi']]) {
    const [g, a, s] = ['good', 'average', 'sloppy'].map((hands) => night3((seed) => race(map, route, hands, { car, seed }).lead)); assert.ok(g > -1 && g < 7, `${map} ${car}: good ${g.toFixed(1)}`); assert.ok(a > -7 && a < 4, `${map} ${car}: average ${a.toFixed(1)}`); assert.ok(s > -13 && s < 0, `${map} ${car}: sloppy ${s.toFixed(1)}`); assert.ok(g > a - 0.5 && a > s - 0.5);
  }
});
check('one against one: Otto first and kindest, Kurogane last and hardest, all of it within a few seconds', () => {
  const at = [0, 2].map((foe) => race('pass', 'downhill-duel', 'average', { foe, form: 0.89 }).lead); assert.ok(at[0] > at[1], `${at}`); for (const q of at) assert.ok(Math.abs(q) < 4, `${q}`);
});
const nights = await wet;
check(RAIN, () => { // the wet road takes the same share from all of you, so a race in the rain is as close as the same race in the dry
  for (const q of nights) if (q instanceof Error) throw q; const all = nights.flat(), them = mid(all.map((q) => q.them)), you = mid(all.map((q) => q.you)), gap = mid(all.map((q) => q.them - q.you)); say(`the rain costs them ${them.toFixed(1)} s, you ${you.toFixed(1)} s, night by night ${gap.toFixed(2)} s apart`);
  assert.equal(all.length, 15); assert.ok(you > 3, `rain costs you ${you}`); assert.ok(Math.abs(gap) < 1.5, `rain favours ${gap > 0 ? 'you' : 'them'} by ${Math.abs(gap).toFixed(2)} s`); assert.ok(them > you * 0.8, `rain costs them ${them.toFixed(1)} s and you ${you.toFixed(1)} s`);
});
if (isMainThread) console.log(failed ? `racers: ${failed} FAILED, ${n} ok` : `racers: ${n} checks ok`); if (isMainThread) process.exit(failed ? 1 : 0);
