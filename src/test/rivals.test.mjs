// Whom you race and in what (src/game/field.js): the rules, and races driven with them.   node test/rivals.test.mjs
import assert from 'node:assert/strict';
import { CARS, RIVALS, DEFAULT_CONFIG, LIVERIES, WRAPS, paintFor } from '../src/game/config.js';
import { fieldOf, ridesOf, against, trio, inTrio, TRIO, coatsOf, apart, FAR } from '../src/game/field.js';
import { rideOf } from '../src/game/racers.js';
import { raced } from '../src/game/track/routes.js';
import { createSim } from '../src/game/sim.js';
import { useMap } from '../src/game/track/circuit.js';

const check = (name, f) => { f(); console.log(`ok  ${name}`); };
const C = (p) => ({ ...DEFAULT_CONFIG, mode: 'race', map: 'tokyo', route: 'tokyo', ...p }), cars = (p) => fieldOf(C(p)).map((q) => q.car), ids = Object.keys(CARS);

check('nothing picked: the three of them, each in the car that belongs beside yours, as it always was', () => { for (const car of ids) { assert.deepEqual(cars({ car }), RIVALS.map((r) => rideOf(r.id, car))); assert.deepEqual(ridesOf(C({ car })), cars({ car })); } });
check('any car can be put against any other, in a race and one against one', () => {
  for (const car of ids) for (const k of against(car)) { assert.deepEqual(cars({ car, foeCount: 1, foeCars: [k] }), [k]); assert.deepEqual(cars({ car, foeCars: ['', k, ''] })[1], k); assert.deepEqual(cars({ car, route: 'bay-duel', duelCar: k, foe: 1 }), [k]); }
});
check('a car that is not there, or has other wheels, counts as not picked, and nonsense does no harm', () => {
  for (const bad of ['sturm-x', 'veleno', null, 7, '__proto__']) assert.deepEqual(cars({ car: 'wedge', foeCars: [bad, bad, bad], duelCar: bad }), cars({ car: 'wedge' }));
  assert.equal(cars({ car: 'wedge', foeCount: 9 }).length, 3); assert.equal(cars({ car: 'wedge', foeCount: 'x' }).length, 3); assert.deepEqual(cars({ car: 'veleno', foeCars: ['skadi'] }), cars({ car: 'veleno' }));
});
check('the race of three: one of a set for you, the other two against you, whoever is there of them', () => {
  assert.equal(trio().length, 3); for (const car of trio()) { const l = cars({ car, three: true }); assert.equal(l.length, 2); assert.deepEqual(new Set([car, ...l]), new Set(trio())); }
  const all = { sturm: 1, petrel: 1, tenrai: 1, aliseo: 1, skadi: 1 }; assert.deepEqual(trio(all), ['sturm', 'petrel', 'tenrai']); delete all.petrel; assert.deepEqual(trio(all), ['sturm', 'tenrai', 'aliseo']);
  const out = ids.find((k) => !trio().includes(k)); assert.equal(inTrio(C({ car: out, three: true })), false); assert.equal(cars({ car: out, three: true }).length, 3); assert.equal(cars({ car: trio()[0], three: true, route: 'bay-duel' }).length, 1);
  for (const t of [TRIO.name, TRIO.line]) assert.ok(!/[–—]/.test(t));
});
check('the same car as yours, or as another of them, never comes in a paint like it: apart at a hundred metres', () => {
  for (const car of ids) for (let livery = 0; livery < LIVERIES.length; livery++) for (const wrap of ['', ...WRAPS.map((w) => w.id)]) { const c = C({ car, livery, painted: true, wrap, foeCars: [car, car, car] }), all = [paintFor(c).seen, ...coatsOf(c).map((q) => q.body)]; for (let i = 0; i < 4; i++) for (let k = 0; k < i; k++) assert.ok(apart(all[i], all[k]) >= FAR, `${car} ${LIVERIES[livery].name} ${wrap}: ${all[k]} ${all[i]} ${apart(all[i], all[k]).toFixed(0)}`); }
  const plain = coatsOf(C({ car: 'skadi', foeCars: ['tenrai', 'yoru', 'wedge'] })); assert.deepEqual(plain.map((q) => q.body), RIVALS.map((r) => r.body), 'different cars keep their own colours');
});
const drive = (p, s = 25) => { const c = C({ police: false, ...p }); useMap(c.map); const sim = createSim({ mode: 'play', seed: 7, config: c }); for (let i = 0; i < s * 60; i++) sim.step(1 / 60); return sim; };
check('on the grid: as many as you asked for, you behind them, nobody inside anybody, and they drive', () => {
  for (const p of [{ car: 'skadi', foeCount: 1, foeCars: ['yoru'] }, { car: 'yoru', foeCount: 2, foeCars: ['skadi', 'skadi'] }, { car: 'tenrai', three: true }, { car: 'veleno', foeCars: ['vektor', '', 'kurenai'] }, { car: 'aliseo', route: 'bay-duel', duelCar: 'vespera' }]) {
    const A = drive(p, 0).S, want = fieldOf(C(p)); assert.deepEqual(A.rivals.map((r) => r.car), want.map((q) => q.car)); assert.equal(A.field, want.length + 1);
    for (const r of A.rivals) { assert.ok(p.route || r.d > A.d + 5, 'you start behind them'); for (const o of [...A.rivals, { d: A.d, x: A.x }]) if (o !== r) assert.ok(Math.abs(o.d - r.d) > 6 || Math.abs(o.x - r.x) > 2.2, 'room between them'); }
    const B = drive(p).S; assert.ok(B.rivals.every((r) => r.V > 15), `${want.map((q) => q.car)} are off`);
  }
});
