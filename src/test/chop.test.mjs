// The picture of the race of solid light: what stands there stands where the rule has it, and a rival breaks and comes back.   node test/chop.test.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as T from '../src/game/track/circuit.js';
import { HARD, PILLAR } from '../src/game/hard.js';
import { fieldPlan } from '../src/game/render/field/plan.js';
import { DRESSED } from '../src/game/render/field/places.js';
import { ROD } from '../src/game/render/field/hall.js';
import { CUTS } from '../src/game/render/field/thin.js';
import { WAY, burnt, createChop } from '../src/game/render/field/chop.js';
import { createGraze, TIME } from '../src/game/render/field/graze.js';
import { createVehicle } from '../src/game/render/vehicles.js';
import { othersOf, coatOf } from '../src/game/light.js';

T.useMap('field'); const plan = fieldPlan(T.map), h = DRESSED.hall({ part: plan.parts.hall, M: T, low: false, plan }), rods = h.group.children.find((o) => o.name === 'rods'), A = rods.geometry.attributes.aA.array, B = rods.geometry.attributes.aB.array, o = {};
T.SCENE.threads.forEach((q, i) => { T.sample(T.main, q.s, o); let foot = null, high = 0; for (let k = 0; k < A.length / 4; k++) if (A[k * 4 + 3] === i) { if (B[k * 4] === 0) foot = k; high = Math.max(high, B[k * 4] + B[k * 4 + 1]); } assert.ok(foot !== null && Math.hypot(A[foot * 4] - o.x - Math.cos(o.h) * q.x, A[foot * 4 + 2] - o.z - Math.sin(o.h) * q.x) < 0.02, `pillar ${i} stands where the rule has it`); assert.ok(Math.abs(high - ROD.high) < 0.01); });
assert.ok(ROD.r < PILLAR.hit); rods.geometry.computeBoundingBox(); assert.ok(rods.geometry.boundingBox.getCenter(new THREE.Vector3()).distanceTo(new THREE.Vector3(o.x, o.y, o.z)) < 600); h.hit(5, 90, 1); h.cut(4); h.update(0.1, { d: 100 }); const U = rods.material.uniforms; assert.ok(U.uCut.value[5] > 0 && U.uCut.value[4] < 0 && U.uPulse.value[4] > 0); h.cut(-1); assert.ok(U.uCut.value.every((v) => v === -1)); h.dispose();
console.log(`ok  24 pillars where the rule has them, ${ROD.r * 2} m thick; one breaks, one only answers`);

assert.equal(CUTS.full, HARD.to, 'a wall stands as far as it cuts'); assert.ok(burnt(0) === 0 && burnt(WAY.out) > HARD.to * 2 && WAY.out + WAY.back < HARD.back); console.log('ok  the wall stands as far as it cuts, and is out before he is back');

{ const scene = new THREE.Scene(), v = createVehicle('vektor', coatOf(othersOf({})[0]), { q: 0.5 }), glows = { add() {} }, body = { root: new THREE.Group() }; scene.add(v.root); const ctx = { scene, add: (q) => scene.add(q), glows, camera: new THREE.PerspectiveCamera(), low: () => true, me: () => body, rivals: () => [v] };
  const c = createChop(ctx), S = { light: { hard: { lives: 3 }, others: othersOf({}) }, rivals: [{ gone: 0, d: 500, V: 80, x: 1 }], len: T.LAP_LENGTH, d: 480, x: 0, count: 3, raceT: 0, down: 0, B: { V: 80 } }, R = S.rivals[0], see = { full: true }, seen = () => c.group.children.filter((q) => q.visible).length;
  c.enter(S); for (let i = 0; i < 900 && !c.ready(); i++) c.step(S, 0.016, see); assert.ok(c.ready() && c.count() > 500 && c.count() <= 900, `${c.count()} pieces`); c.step(S, 0.016, see); assert.equal(seen(), 0);
  const go = (gone) => { R.gone = gone; c.step(S, 0.016, see); v.root.visible = true; if (c.away(v, R)) v.root.visible = false; else c.rival(0, v, R, S, 0.016); }; go(0); assert.ok(v.root.visible); R.v0 = 80; go(0.01); go(0.04); assert.ok(!v.root.visible && c.away(v, R)); assert.equal(seen(), 2, 'the pieces and the ring');
  go(1.7); go(0); assert.ok(!v.root.visible && seen() >= 4, 'being built'); for (let i = 0; i < 40; i++) go(0); assert.ok(v.root.visible, 'he is back'); go(0.01); c.leave(); assert.equal(seen(), 0); c.dispose(); assert.equal(scene.children.length, 1);
  const g = createGraze(ctx), [m, sheet] = ['graze', 'graze sheet'].map((name) => scene.children.find((q) => q.name === name)); g.enter(S); g.step(S, 0.016, see); assert.ok(!m.visible); g.on({ type: 'graze', idx: 1, side: -1, V: 80 }, S); for (let i = 0; i < 10; i++) g.step(S, 0.016, see); assert.ok(m.visible && sheet.visible && sheet.geometry.attributes.position.array.every(Number.isFinite)); for (let i = 0; i < 120; i++) g.step(S, 0.016, see); assert.ok(!m.visible && !sheet.visible, `out after ${TIME.run + TIME.life} s`); g.dispose(); }
console.log('ok  a rival goes to pieces, is built again and rides on; the sparks along a wall end by themselves');
