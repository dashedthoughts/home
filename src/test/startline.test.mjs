// The start line: before the lights everybody stands. The pedal moves the needle and nothing else: no wheel turns, nobody slides, nobody turns his nose, and nothing goes back
// and forth. Then the tail goes down once and they are away along their wheels. Run: node test/startline.test.mjs
import assert from 'node:assert/strict';
import { createSim, STEP } from '../src/game/sim.js';
import { squat } from '../src/game/render/squat.js';

let n = 0; const check = (name, f) => { f(); n++; console.log(`ok ${name}`); };
const PLACES = [['race', 'tokyo', 'wedge'], ['race', 'suzuka', 'ryusei'], ['race', 'pass', 'skadi'], ['race', 'kite', 'tenrai'], ['brawl', 'tokyo', 'veleno'], ['brawl', 'pass', 'kurenai']];
const HANDS = { up: () => false, held: () => true, tapped: (t) => t % 0.5 < 0.2 };
const grid = ([mode, map, car], seed = 5) => createSim({ mode: 'play', seed, config: { map, mode, car, police: false } });
const nose = (r) => Math.atan2(r.vx, Math.max(8, r.V)) + r.beta + r.yaw + (r.nose || 0); // as world.js, yawOf

check('until the lights go out you and everybody else stand still, whatever the pedal does', () => {
  for (const place of PLACES) for (const [how, foot] of Object.entries(HANDS)) {
    const sim = grid(place), { S } = sim, B = S.B, you = () => [S.d, S.x, B.phi, B.beta, B.V, B.pitch, B.roll, B.heave, B.bump, B.wf, B.wr, B.delta, B.wheelie, B.lean, S.shake], them = () => S.rivals.map((r) => [r.d, r.x, nose(r), r.V, r.roll]);
    const a = you(), b = them(); assert.ok(b.length >= 3 && S.count > 3); let top = 0;
    for (let t = 0; S.count > STEP * 1.5; t += STEP) {
      sim.input.up = foot(t); sim.step(STEP); top = Math.max(top, S.revs);
      you().forEach((q, i) => assert.equal(q, a[i], `${place} ${how}: yours moved, ${i}`)); them().forEach((r, k) => r.forEach((q, i) => assert.ok(Math.abs(q - b[k][i]) < 1e-9, `${place} ${how}: ${S.rivals[k].name} moved, ${i}: ${q - b[k][i]}`)));
    }
    assert.ok(how === 'up' ? top < 0.2 : top > 0.4, 'the needle does move');
  }
});
check('away from it they go where their wheels roll: nobody crosses the road before he drives', () => {
  for (const place of PLACES) { const sim = grid(place), { S } = sim; sim.input.up = true; while (S.count > 0) sim.step(STEP);
    for (let t = 0; t < 1.5; t += STEP) { sim.step(STEP); for (const r of S.rivals) if (!r.hit && !r.loose) assert.ok(Math.abs(r.vx) <= 0.25 * r.V + 0.35, `${place} ${r.name} ${r.vx} at ${r.V}`); }
    for (let t = 0; t < 3; t += STEP) sim.step(STEP); assert.ok(S.rivals.some((r) => r.V > 20), `${place} and they do get away`); }
});
check('the tail goes down once, and comes up again without rocking', () => {
  for (const hz of [30, 60, 144]) { const v = {}, P = []; let V = 0; for (let t = 0; t < 4; t += 1 / hz) { V += (t < 2 ? 9 : 0) / hz; P.push(squat(v, V, 1 / hz)); }
    const top = Math.max(...P), i = P.indexOf(top); assert.ok(top > 0.015 && top < 0.033, `${top}`); assert.ok(P.slice(1, i).every((p, k) => p >= P[k] - 1e-9), 'up in one move'); const back = P.slice(Math.ceil(2.1 * hz)); assert.ok(back.every((p, k) => !k || p <= back[k - 1] + 1e-9), 'and back in one'); assert.ok(Math.min(...back) > -1e-4 && back.at(-1) < 1e-4); }
  const v = {}; for (let i = 0; i < 100; i++) assert.equal(squat(v, 0, 1 / 60), 0); // standing, level
  for (let i = 0; i < 60; i++) squat(v, 40 - i * 0.2, 1 / 60); assert.ok(squat(v, 28, 1 / 60) < -0.015); squat(v, 0, 1 / 60); assert.ok(Math.abs(squat(v, 0, 1 / 60)) < 0.03, 'a blow does not throw it');
});
console.log(`${n} checks`);
