// What each place of VEKTOR FIELD asks of you, ridden on the rules of the whole game: the leap, the block, the ring (deeds.js), and that the picture stands where the rule means it (render/field).   node test/deeds.test.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
const { createSim, STEP } = await import('../src/game/sim.js'), T = await import('../src/game/track/circuit.js'), { settingsFor, LIGHT, OUT, THREADS } = await import('../src/game/light.js'), { LEAP, BLOCK, RING, lifted } = await import('../src/game/deeds.js');
const { fieldPlan } = await import('../src/game/render/field/plan.js'), { DRESSED } = await import('../src/game/render/field/places.js');
const { createAnswers } = await import('../src/game/render/field/answers.js'), { createSlabs } = await import('../src/game/render/field/slab.js'), { corners } = await import('../src/game/snap.js'), { gateOf } = await import('../src/game/render/field/gate.js'), { ranks } = await import('../src/game/render/field/thin.js');
const { besideLeap, BESIDE } = await import('../src/game/render/field/passby.js');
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
  for (const lap of [0, 1]) for (const how of ['close', 'sleeps', 'far']) { const w = at(Q - 290, 60, { lap }), { S } = w, side = lap ? -1 : 1, x = how === 'close' ? -side * (S.car.w / 2 + 0.5) : how === 'sleeps' ? side * 4 : -side * 4, L = T.LAP_LENGTH * lap; let stood = 0, tank = 0, V0 = 0, low = 99, hold = true;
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
/** the six places as the game builds them, and a list of all they were told */
function field_() { const plan = fieldPlan(T.map), places = Object.fromEntries(['axis', 'old', 'red'].map((id) => [id, DRESSED[id]({ part: plan.parts[id], M: T.map, low: true, plan, calm: true })])), told = []; return { places, told, plan, city: { places, call: (id, what, ...a) => { told.push([id, what, ...a]); return places[id]?.[what]?.(...a); } } }; }
check('one lap ridden as it is meant: every place answers. The block slides, the landing runs through the deck, the ring goes out, the threads fall one by one and hang again, the slabs of the old plain turn white', () => {
  const F_ = field_(), scene = new THREE.Scene(), ctx = { scene, place: () => ({ city: F_.city }) }, parts = [createAnswers(ctx), createSlabs(ctx)], w = at(300, 80, { boost: 0.6 }), { sim, S, events } = w; for (const p of parts) p.enter(S, { full: true });
  assert.equal(scene.children.length, 1, 'only the lesson has a plain slab, the old plain has its own'); let seen = events.length; const Q = T.SCENE.threads, high = [0, 0, 0];
  for (let k = 0; k < 240 * 130 && S.d < T.LAP_LENGTH + 60; k++) {
    const s = T.wrap(S.d), i = Q.findIndex((q) => q.s > s && q.s - s < 30); sim.input.auto = true; if (s > T.SCENE.ring.s - 40 && s < T.SCENE.ring.s + 5) S.x = S.light.ring.x; else if (i >= 0) S.x = Q[i].x + 1.1; if (s > 1900 && s < 1960) S.B.V = Math.max(S.B.V, 90); if (S.light.block.k && s > 2930 && s < 3020) S.x = -3;
    if (S.light.slab?.white && T.SNAPS.some((q) => Math.abs(q.s - s) < 70)) sim.input.hand = true; else sim.input.hand = false; sim.step(STEP); for (; seen < events.length; seen++) for (const p of parts) p.on?.(events[seen], S); if (k % 4 === 0) for (const p of parts) p.step(S, STEP * 4); const K = F_.places.old.group.children.flatMap((m) => (m.material?.uniforms?.uK ? [m.material.uniforms.uK.value] : []))[0]; [K.x, K.y, K.z].forEach((v, j) => { high[j] = Math.max(high[j], v); });
  }
  const told = (id, what) => F_.told.filter((q) => q[0] === id && q[1] === what); assert.ok(S.d >= T.LAP_LENGTH, `round once: ${S.d}`); assert.ok(told('red', 'slide').some((q) => q[2] === 1 && q[3] === 0), 'the block stood'); assert.deepEqual(told('bridge', 'land').map((q) => q[2]), [T.GAP.to]); assert.equal(told('floor', 'take').length, events.filter((e) => e.type === 'ring').length); assert.ok(told('floor', 'take').length >= 1);
  const cut = told('hall', 'cut').map((q) => q[2]); assert.deepEqual(cut.slice(1, 25), Q.map((_, i) => i), 'thread by thread'); assert.equal(cut.at(-1), -1, 'they hang again in the next lap'); assert.ok(high.every((v) => v === 1), `the three slabs: ${high}`); for (const p of parts) { p.leave(); p.dispose?.(); } assert.equal(scene.children.length, 0);
  return `${(S.raceT).toFixed(0)} s, ${told('floor', 'take').length} ring, ${cut.length - 2} threads`;
});
check('the slabs of the old plain stand outside the right angles the rule means, dead ahead of whoever comes', () => {
  const F_ = field_(), g = F_.places.old.group; let at_ = null; g.traverse((m) => { at_ ||= m.material?.uniforms?.uAt?.value; }); corners().filter((c) => T.SNAPS.some((q) => Math.abs(q.s - c.s) < 1)).forEach((c, i) => { const dx = at_[i].x - c.P[0], dz = at_[i].z - c.P[1], on = dx * c.fa[0] + dz * c.fa[1], off = Math.abs(dx * c.fa[1] - dz * c.fa[0]); assert.ok(on > c.w && on < c.w + 30 && off < c.w, `slab ${i}: ${on.toFixed(1)} m on, ${off.toFixed(1)} m beside`); });
});
check('the blocks of the axis wake: far away they lie below the plain, where you ride they stand, and in the countdown the lights come on from the start to the tower', () => {
  const F_ = field_(), a = F_.places.axis, dark = a.group.getObjectByName('dark'), own = dark.geometry.attributes.aO; assert.match(dark.material.vertexShader, /p\.y -= sunk\(aO\)/); const zs = new Set([...own.array].filter((v) => v < 9e5)); assert.ok(zs.size > 11, `${zs.size} blocks that rise, each by its own place`); assert.ok(Math.max(...zs) - Math.min(...zs) > 600, 'along the whole axis');
  const u = a.group.children.map((m) => m.material?.uniforms?.uWake).find(Boolean); a.wake(0.4); assert.equal(u.value, 0.4); a.wake(1); assert.equal(u.value, 1);
});
check('three walls on one side stay three walls: beside the lens the nearest is whole, the next thinner, the third a breath, and each side counts for itself', () => {
  const row = (x) => Array.from({ length: 40 }, (_, i) => ({ t: i / 40, k: 1, p: [x, 0, i - 20] })); assert.deepEqual(ranks([row(-3), row(-9), row(-6), row(4), row(40)], 0, 0, 0, -1), [0, 2, 1, 0, 0]);
  const gone = row(-1).map((q) => ({ ...q, k: 0 })); assert.deepEqual(ranks([gone, row(-3)], 0, 0, 0, -1), [0, 0], 'one that has gone out does not count');
});
check('home first: the gate stands open, you ride straight at it, time slows for the last sixty metres, white from 590 on, and the bend behind it is never seen', () => {
  const out = []; for (const V of [95, 118]) { const w = at(0, V, { lap: 2 }), { S, sim } = w; S.d = S.end - 440; S.rivals.forEach((r) => { r.d = S.d - 200; }); let gate = 0, tWhite = 0, k = 0, off = 0; sim.input.auto = true; while (!(S.light.out?.since >= OUT.hold) && k++ < 240 * 20) { if (!S.done) S.B.V = V; sim.step(STEP); gate = gateOf(S, gate, STEP, false); const O = S.light.out; if (O && !O.white) { tWhite += STEP / O.rate; off = Math.max(off, Math.abs(S.x)); assert.equal(O.rate, O.past > OUT.slow ? OUT.pace : 1); } if (S.done) assert.equal(gate, 1); }
    const O = S.light.out; assert.ok(S.light.won && O); assert.equal(O.white, 1); assert.equal(w.of('white').length, 1); assert.ok(off < 3.5, `straight: ${off}`); assert.ok(tWhite > 4.4 && tWhite < 8.5, `${tWhite}`); out.push(tWhite); }
  for (let s = 0; s <= OUT.white + 20; s += 10) assert.ok(Math.abs(T.sample(T.main, s, {}).k) < 1e-6, `straight at ${s}`); return `white ${out.map((t) => t.toFixed(1)).join(' and ')} s after the flag`;
});
check('not first: the halves come together, wait, and are shut three tenths of a second before you stand at 300 m, at 80 as at 120', () => {
  for (const V of [80, 100, 120]) { const w = at(0, V, { lap: 2 }), { S, sim } = w; S.d = S.end - 440; S.rivals.forEach((r, i) => { r.d = S.end - 100 - i * 20; r.V = V; }); let gate = 0, shut = 0, rest = 0, was = 0, t = 0; sim.input.auto = true; for (let k = 0; k < 240 * 20 && !rest; k++) { if (!S.done) S.B.V = V; sim.step(STEP); t += STEP; gate = gateOf(S, gate, STEP, false); if (S.done) { assert.ok(gate <= was + 1e-9 || !shut, 'never opens again'); if (!shut && gate === 0) shut = t; if (S.B.V < 0.6) rest = t; } was = gate; }
    assert.ok(!S.light.won && !S.light.out); near(S.d - S.end, 300, 2, 'where he stands'); assert.ok(shut && rest - shut > 0.15 && rest - shut < 0.75, `${V}: shut ${(rest - shut).toFixed(2)} s before`); assert.equal(gateOf(S, 0, 1, true), 0, 'calm: simply shut'); }
});
check('lap two is awake: every place by the metre answers as in lap one, the threads hang further out, and over the hole the lens stands beside it for six tenths of a second', () => {
  const Q = T.SCENE.threads, cut = (lap, wide) => { const w = at(Q[0].s - 20, 90, { lap }), { S, events } = w; let i = 0; ride(w, lap * T.LAP_LENGTH + Q.at(-1).s + 5, () => { S.B.V = 90; while (i < Q.length - 1 && T.wrap(S.d) > Q[i].s) i++; S.x = Q[i].x * wide; S.B.phi = 0; }); return events.filter((e) => e.type === 'thread').length; };
  assert.equal(cut(0, 1), 24); assert.equal(cut(1, THREADS.wide), 24); assert.equal(cut(0, 0.9), 24); assert.ok(cut(1, 0.9) < 24, 'a little inside of the old curve is not enough any more'); near(Math.max(...Q.map((q) => Math.abs(q.x))) * THREADS.wide, 6, 0.1, 'metres each way');
  const cam = { position: new THREE.Vector3(), up: new THREE.Vector3(), lookAt() {}, fov: 0 }, me = { root: { position: new THREE.Vector3() } }, seen = (lap, full) => { const w = at(T.GAP.from - 30, 100, { lap }), out = []; let t = 0; ride(w, lap * T.LAP_LENGTH + T.GAP.to - 1, () => { w.sim.input.up = true; if (w.S.light.leap) t += STEP; if (besideLeap(w.S, me, cam, full, (f) => f)) out.push(t); }); return out; };
  const two = seen(1, true); near(two[0], BESIDE.from, 0.02, 'from'); near(two.at(-1), BESIDE.to, 0.02, 'to'); assert.equal(seen(0, true).length, 0, 'not in the first lap'); assert.equal(seen(1, false).length, 0, 'calm: never');
  assert.ok(BESIDE.to < 100 / 118, 'behind him again before he lands, at top speed too');
});
console.log(`\ndeeds: ${n} checks passed`);
