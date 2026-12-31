// What each place of VEKTOR FIELD asks of you, ridden on the rules of the whole game: the leap, the block, the ring (deeds.js), and that the picture stands where the rule means it (render/field).   node test/deeds.test.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
const { createSim, STEP } = await import('../src/game/sim.js'), T = await import('../src/game/track/circuit.js'), { settingsFor, LIGHT } = await import('../src/game/light.js'), { LEAP, BLOCK, RING, lifted } = await import('../src/game/deeds.js');
const { fieldPlan } = await import('../src/game/render/field/plan.js'), { DRESSED } = await import('../src/game/render/field/places.js');
let n = 0; const check = (what, f) => { const r = f(); n++; console.log(`ok  ${what}${r ? `: ${r}` : ''}`); }, near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, not ${b}`);
T.useMap('field');
/** on the grid of the field and off it, everybody else out of the way (far = metres ahead of you), and you at s with V m/s */
function at(s, V, { far = -900, lap = 0, x = 0, boost = 0.5 } = {}) {
  const events = [], sim = createSim({ mode: 'play', seed: 3, onEvent: (e) => events.push({ ...e }), config: { ...settingsFor('light-field'), assist: false } }), S = sim.S; while (S.count > 0 || S.raceT < 0.1) sim.step(STEP);
  Object.assign(S, { d: s + lap * T.LAP_LENGTH, x, boost }); S.rivals.forEach((r, i) => { r.d = S.d + far - 40 * i; }); S.B.V = V; S.B.phi = 0; events.length = 0; return { sim, S, events, of: (type) => events.filter((e) => e.type === type) };
}
const ride = (w, to, each) => { let k = 0; while (w.S.d < to && k++ < 240 * 40) { each?.(w.S, k * STEP); w.sim.step(STEP); } assert.ok(w.S.d >= to, `stuck at ${w.S.d}`); return k * STEP; };

check('the leap: over the hole in one drawn arc four metres high, no steering, and whoever burns over the edge is pushed where he lands', () => {
  const out = []; for (const burn of [true, false]) { const w = at(T.GAP.from - 60, 100, { x: 2 }), { S, sim } = w; let high = 0, was = 0, jump = 0, in0 = 0; sim.input.throttle = 1;
    ride(w, T.GAP.to - 0.6, () => { sim.input.up = true; sim.input.boost = burn && S.d < T.GAP.from + 1; sim.input.axis = S.light.leap ? 1 : 0; const h = lifted(S); jump = Math.max(jump, Math.abs(h - was)); was = h; high = Math.max(high, h); if (S.light.leap) in0 += STEP; });
    near(high, LEAP.high, 0.05, 'high'); assert.ok(jump < 0.16, `it leaves and lands without a step: ${jump}`); assert.ok(Math.abs(S.x - 2) < 0.6, `nobody steers up there: ${S.x}`); near(in0, 100 / S.B.V, 0.03, 'seconds'); const V = S.B.V; sim.input.axis = 0; ride(w, T.GAP.to + 1.5); const e = w.of('leapt'); assert.equal(e.length, 1); assert.equal(e[0].burn, burn); assert.equal(w.of('leap').length, 1);
    let t = 0; while (t < 0.4) { sim.input.up = true; sim.input.boost = false; sim.step(STEP); t += STEP; } out.push(S.B.V - V); assert.equal(S.down, 0); }
  assert.ok(out[0] - out[1] > 5, `pushed by ${out}`); return `${(out[0] * 3.6).toFixed(0)} km/h more after the burn, ${(out[1] * 3.6).toFixed(0)} without it`;
});
check('the leap, too slow: the deck lies under the wheels, it costs about a second, and nobody is stuck or falls. The others fly by the same rule', () => {
  for (const V of [12, 40, 65]) { const w = at(T.GAP.from - 2, V), { S, sim } = w; const t = ride(w, T.GAP.to + 1, () => { sim.input.up = S.B.V < V; assert.equal(lifted(S), 0); }); assert.ok(w.of('leap')[0].slow && w.of('leapt')[0].slow); assert.ok(t > 100 / V + 0.7 || V < 20, `${V}: ${t}`); assert.ok(t < 100 / V + 2.4, `${V}: ${t}`); assert.equal(S.down, 0); }
  const w = at(T.GAP.from - 500, 60, { far: 420 }), r = w.S.rivals[0]; r.V = 100; let high = 0; for (let k = 0; k < 240 * 5; k++) { w.sim.step(STEP); high = Math.max(high, lifted(w.S, r)); } near(high, LEAP.high, 0.1, 'a rival');
});
check('the block in the red town: it comes from the right in lap one and from the left in lap two, stands two and a half seconds before the first of the six, and whoever sleeps slides along it and loses a few parts in a hundred', () => {
  const Q = T.SCENE.block.s, sit = T.sample(T.main, Q, {}), out = []; assert.ok(Math.abs(sit.k) < 1e-6);
  for (const lap of [0, 1]) for (const how of ['close', 'sleeps', 'far']) { const w = at(Q - 330, 60, { lap }), { S } = w, side = lap ? -1 : 1, x = how === 'close' ? -side * (S.car.w / 2 + 0.5) : how === 'sleeps' ? side * 4 : -side * 4, L = T.LAP_LENGTH * lap; let stood = 0, tank = 0, V0 = 0, low = 99, hold = true;
    ride(w, L + Q + 30, () => { S.B.V = Math.max(S.B.V, how === 'sleeps' && !hold ? 0 : 60); if (S.d > L + Q - BLOCK.slant + BLOCK.ahead - 1) hold = false; if (hold) { S.x = x; S.B.phi = 0; } else if (how !== 'sleeps') { S.x = x; S.B.phi = 0; } if (S.light.block.k === 1 && S.d < L + Q) stood += STEP; const b = S.boost; V0 = V0 || S.B.V; low = Math.min(low, S.B.V); tank = Math.max(tank, S.boost - 0.5); void b; });
    const e = w.of('block').map((q) => q.how); assert.equal(w.of('block')[0].side, side); assert.deepEqual(e.slice(0, 2), ['glide', 'stands']); assert.ok(stood > 2.5, `stood ${stood} s`); assert.equal(S.down, 0, 'nobody falls'); assert.equal(w.of('shatter').length, 0);
    if (how === 'close') { assert.ok(e.includes('close') && !e.includes('slides'), e.join()); assert.ok(tank > BLOCK.pays - 0.02, `${tank}`); } if (how === 'sleeps') { assert.ok(e.includes('slides') && !e.includes('close'), e.join()); assert.ok(S.x * side < 0, `he comes out in the gap: ${S.x}`); assert.ok(low > 60 * 0.9 && low < 60 * 0.99, `${low}`); out.push(low / 60); } if (how === 'far') assert.deepEqual(e, ['glide', 'stands']); }
  const w = at(Q - 400, 55, { far: 60 }), side = 1; w.S.rivals.forEach((r) => { r.V = 55; }); let worst = -99; for (let k = 0; k < 240 * 12; k++) { w.S.x = -3; w.S.B.phi = 0; w.sim.step(STEP); for (const r of w.S.rivals) if (w.S.light.block.k === 1 && r.d > Q - 15 && r.d < Q + 15) worst = Math.max(worst, r.x * side + r.w / 2); } assert.ok(worst > -20 && worst < 0.2, `nobody rides through it: ${worst}`);
  return `${out.map((v) => `${((1 - v) * 100).toFixed(1)} %`).join(', ')} lost`;
});
check('the ring on the black floor: through it the tank fills, once, and it is dark for two seconds for everybody; past it nothing happens', () => {
  const Q = T.SCENE.ring; for (const [how, dx, pays] of [['in', 0, 1], ['rim', Q.r - RING.rim - 0.3, 1], ['past', Q.r + 1, 0]]) { const w = at(Q.s - 60, 60, { boost: 0 }), { S } = w; let took = 0; ride(w, Q.s + 20, () => { S.x = S.light.ring.x + (S.light.ring.x > 0 ? -dx : dx); S.B.phi = 0; const b = S.boost; took = Math.max(took, b); }); assert.equal(w.of('ring').length, pays, how); near(took, pays * RING.pays, 0.03, how); }
  const w = at(Q.s - 60, 60, { boost: 0 }), { S } = w, r = S.rivals[0]; r.d = Q.s - 30; r.V = 60; ride(w, Q.s + 20, () => { r.x = S.light.ring.x; S.x = S.light.ring.x; S.B.phi = 0; }); assert.deepEqual(w.of('ring').map((e) => e.idx), [0], 'he was first, and you came half a second later');
  let far = 0; for (let k = 0; k < 240 * 6; k++) { w.sim.step(STEP); far = Math.max(far, Math.abs(S.light.ring.x)); } near(far, Q.sway, 0.01, 'it sways');
});
check('the picture stands where the rule means it: the block shuts exactly its half of the road, the ring lies where it pays', () => {
  const plan_ = T.map, plan = fieldPlan(plan_), red = DRESSED.red({ part: plan.parts.red, M: plan_, low: true, plan, calm: true }), Q = T.SCENE.block.s, o = T.sample(T.main, Q, {}), v = new THREE.Vector3();
    for (const which of [0, 1]) { red.slide(1, which); red.group.updateMatrixWorld(true); let lo = 99, hi = -99; const side = which ? -1 : 1; const g = red.group.children.filter((c) => c.isGroup)[which]; g.traverse((m) => { if (m.name !== 'dark') return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = ((v.x - o.x) * Math.cos(o.h) + (v.z - o.z) * Math.sin(o.h)) * side; lo = Math.min(lo, x); hi = Math.max(hi, x); } }); near(lo, 0, 0.1, `block ${which} from the middle`); assert.ok(hi > o.wr, `to the barrier: ${hi}`); }
    red.dispose(); const f = DRESSED.floor({ part: plan.parts.floor, M: plan_, low: true, plan, calm: true }), S = { light: { ring: { x: 5, out: 0 } } }; f.update(0.01, S); const q = T.sample(T.main, T.SCENE.ring.s, {}); near(f.ring.x, q.x + Math.cos(q.h) * 5, 0.01, 'x'); near(f.ring.z, q.z + Math.sin(q.h) * 5, 0.01, 'z'); f.dispose();
});
console.log(`\ndeeds: ${n} checks passed`);
