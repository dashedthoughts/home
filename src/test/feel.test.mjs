// The show round the driving: the opening over the grid, the green band of the start, the chain and slow time. Run: node test/feel.test.mjs
import assert from 'node:assert/strict';
import { createSim, STEP } from '../src/game/sim.js';
import { LAUNCH, SLOW, CHAIN } from '../src/game/config.js';
import { shot, who, lasts } from '../src/game/opening.js';
import * as T from '../src/game/track/circuit.js';

let n = 0; const check = (name, f) => { f(); n++; console.log(`ok ${name}`); };
const race = (config = {}, onEvent) => createSim({ mode: 'play', seed: 5, config: { map: 'kite', mode: 'race', car: 'tenrai', police: false, ...config }, onEvent });
const go = (sim, sec, hands = () => {}) => { for (let t = 0; t < sec; t += STEP) { hands(sim.input, sim.S); sim.step(STEP); } };
/** a car alone on the road, already moving */
const rolling = (config, V = 40, onEvent) => { const sim = race(config, onEvent); Object.assign(sim.S, { count: 0, roll: false, cars: [], nextT: 1e12, raceT: 3, held: true }); sim.S.rivals.length = 0; sim.S.B.V = V; sim.S.B.gear = 4; return sim; };

check('the opening shows everybody, keeps the lens on the road and outside every car, on every map', () => {
  for (const map of ['tokyo', 'kite', 'suzuka', 'pass']) {
    T.useMap(map); const { S } = race({ map }), foes = [...S.rivals].sort((a, b) => b.d - a.d), o = {}, P = {}, seen = new Set(); assert.equal(foes.length, 3);
    for (let t = 0; t < lasts(3); t += 0.02) { shot(t, foes, S, o); seen.add(who(t, 3)); T.sample(T.main, T.wrap(o.d), P); assert.ok(o.x > -P.wl + 0.4 && o.x < P.wr - 0.4 && o.y > 0.5 && o.y < 5.2, `${map} at ${t.toFixed(2)}: ${o.x} ${o.y}`); for (const c of [...foes, S]) assert.ok(Math.abs(o.x - c.x) > 1.2 || Math.abs(o.d - c.d) > 2.8, `${map} at ${t.toFixed(2)}: inside a car`); }
    assert.deepEqual([...seen], [0, 1, 2, 3, 4]); assert.equal(who(lasts(3), 3), -1); assert.ok(lasts(3) < 6.2);
  }
  T.useMap('kite');
});

check('the needle in the green as the lights go out is a perfect start, on the limiter it is wheelspin', () => {
  const start = (lead) => { let e = null; const sim = race({}, (q) => { if (q.type === 'go') e = q; }); go(sim, 3.6, (i, S) => { i.up = S.count <= lead; }); return e; };
  const good = start(0.42), late = start(3); assert.ok(good.rpm >= LAUNCH.perfect[0] && good.rpm <= LAUNCH.perfect[1], `revs ${good.rpm}`); assert.equal(good.launch, 'perfect'); assert.equal(late.fault, 'spin');
});

check('slow time lasts what it says, never starts from an empty meter, and the clock of a time trial does not know it', () => {
  const on = (sim, sec = 6) => { let t = 0; go(sim, sec, (i, S) => { i.slow = true; if (S.calmOn) t += STEP; }); return t; };
  const sim = rolling(); sim.S.calm = 1; const t = on(sim) / SLOW.rate; assert.ok(t > SLOW.lasts - 0.1 && t < SLOW.lasts + 0.1, `${t.toFixed(2)} s of yours`); assert.ok(sim.S.slowed && sim.S.deep < 0.01);
  const low = rolling(); low.S.calm = SLOW.least * 0.8; assert.equal(on(low, 1), 0); const trial = rolling({ mode: 'trial' }); trial.S.calm = 1; assert.equal(on(trial), 0); assert.ok(!trial.S.slowed);
});

check('two close passes make a chain that pays, a wall breaks it, and in a drift race only the slide counts', () => {
  const pass = (sim) => { const S = sim.S; S.cars.push({ id: S.uid++, d: S.d + 6, x: S.x + 2.45, f: 0.4, V: 12, cruise: 12, vx: 0, yaw: 0, yawR: 0, kind: 'sedan', paint: 0, hit: 0, brake: false, passed: false, w: 1.9, l: 4.9, mass: 1.1 }); go(sim, 0.8); };
  const ev = [], sim = rolling({}, 40, (e) => ev.push(e)); const boost = sim.S.boost; pass(sim); assert.ok(sim.S.chain.live && sim.S.chain.word === 'close', 'no chain'); pass(sim); assert.equal(sim.S.chain.mult, 2); go(sim, CHAIN.hold + 0.3);
  const paid = ev.find((e) => e.type === 'chain'); assert.ok(paid && paid.links === 2 && paid.pts === CHAIN.pass * 4, JSON.stringify(paid)); assert.ok(sim.S.boost > boost);
  const two = []; const bad = rolling({}, 40, (e) => two.push(e)); pass(bad); pass(bad); bad.S.B.phi = 0.5; go(bad, 1.6); assert.ok(two.some((e) => e.type === 'chain-lost') && !two.some((e) => e.type === 'chain'));
});
check('one close pass alone is paid too, quietly, and only the lap with slow time in it is no record', () => {
  const ev = [], sim = rolling({}, 40, (e) => ev.push(e)); sim.S.cars.push({ id: sim.S.uid++, d: sim.S.d + 6, x: sim.S.x + 2.45, f: 0.4, V: 12, cruise: 12, vx: 0, yaw: 0, yawR: 0, kind: 'sedan', paint: 0, hit: 0, brake: false, passed: false, w: 1.9, l: 4.9, mass: 1.1 }); go(sim, CHAIN.hold + 1);
  const paid = ev.find((e) => e.type === 'chain'); assert.ok(paid && paid.mult === 1 && paid.pts === CHAIN.pass && sim.S.score === CHAIN.pass, JSON.stringify(paid));
  const end = [], run = rolling({ laps: 2 }, 40, (e) => end.push(e)), S = run.S, lap = (t) => { S.d = S.from + S.lap * S.len - 1; S.x = 0; S.pi = 0; S.B.phi = 0; S.B.V = 40; S.sector = S.sectors.length - 1; S.splits = S.sectors.slice(0, -1).map((_, i) => i + 1); S.lapT = t; go(run, 0.1); };
  S.calm = 1; go(run, 0.1, (i) => { i.slow = true; }); run.input.slow = false; go(run, 0.1); lap(80); lap(90); const e = end.find((q) => q.type === 'complete');
  assert.deepEqual(e.slowed, [true, false]); assert.equal(e.laps.length, 2); assert.ok(e.splits.every((a) => a.length === S.sectors.length));
});
console.log(`\nFEEL: ${n} checks passed`);
