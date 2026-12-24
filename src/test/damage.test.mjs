// What a crash does to a car (render/damage.js): nothing sharp enough to hurt, nothing into the cabin, no wheel through the metal, nothing under the road, and all of it gone at a safe house.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createVehicle, shapes } from '../src/game/render/vehicles.js';
import { bendIn } from '../src/game/render/damage.js';
import { LIVERIES, CARS } from '../src/game/config.js';

let n = 0; const check = (name, f) => { f(); n++; console.log('ok', name); }, say = (...a) => console.log('   ', ...a);
const KINDS = Object.keys(CARS).filter((k) => !CARS[k].bike), bend = bendIn(), make = (k, q = 1) => { for (const _ of shapes(k, q)) void _; return createVehicle(k, LIVERIES[0], { q }); };
const blow = (v, where, dv) => { const [x, z, ax, az] = { nose: [0.1, -v.L / 2, 0, 1], left: [-0.8, -v.L / 2, 0.3, 0.95], right: [0.8, -v.L / 2, -0.3, 0.95], tail: [0, v.L / 2, 0, -1], back: [-0.8, v.L / 2, 0.2, -0.97], side: [v.W, 0.1, -1, 0], other: [-v.W, 0, 1, 0] }[where]; v.damage.hit({ x, y: 0.52, z }, { x: ax, y: 0, z: az }, dv); };
const uOf = (v) => Object.fromEntries(['uDf', 'uDr', 'uDs', 'uDz', 'uDw'].map((k) => [k, v.mat.uniforms[k].value])), wreck = (v) => { for (let i = 0; i < 6; i++) for (const w of ['nose', 'left', 'right', 'tail', 'back', 'side', 'other']) blow(v, w, 40); v.damage.now(); };

check('a small knock leaves its mark on the paint and no more; the harder the blow the deeper the fold; and one blow is not a wreck', () => {
  for (const k of KINDS) {
    const v = make(k), at = (w, dv) => { v.heal(); blow(v, w, dv); v.damage.now(); const L = v.damage.levels(); return Math.max(...L.front, ...L.rear, ...L.sides); };
    for (const w of ['nose', 'left', 'tail', 'side']) { const [a, b, c] = [7.5, 15, 32].map((dv) => at(w, dv)); assert.ok(a === 0 && b > 0.15 && b < 0.45 && c > b + 0.25 && c < 0.85, `${k} ${w}: ${a} ${b} ${c}`); }
    at('nose', 6); assert.ok(v.dents.length > 0 && v.mat.uniforms.uHurt.value === 1, `${k}: a scratch is something to repair`); at('nose', 32); assert.ok(!Object.values(v.damage.pieces).some((p) => p.t >= 0), `${k}: the bumper goes at the first blow`);
    blow(v, 'nose', 30); blow(v, 'left', 30); assert.ok(v.damage.pieces[1].t >= 0, `${k}: and never comes off`); v.dispose();
  }
});
check('no spikes, nothing torn: a wreck moves no point far, no two neighbours far apart, and leaves the cabin, the glass and the wheels alone', () => {
  for (const k of KINDS) {
    const v = make(k); wreck(v); const u = uOf(v), P = v.whole.attributes.position.array, I = v.whole.index.array, p = { x: 0, y: 0, z: 0 }, at = (i) => { p.x = P[i * 3]; p.y = P[i * 3 + 1]; p.z = P[i * 3 + 2]; return bend(p, u); }, D = []; let most = 0, cab = 0, steep = 0, arch = 0;
    for (let i = 0; i < P.length / 3; i++) { const d = at(i), l = Math.hypot(...d); assert.ok(Number.isFinite(l)); D.push(d); most = Math.max(most, l); if (Math.abs(p.z) < 0.7 && (p.y > 0.93 || Math.abs(p.x) < 0.5)) cab = Math.max(cab, l); }
    for (let i = 0; i < I.length; i += 3) for (let j = 0; j < 3; j++) { const a = I[i + j], b = I[i + ((j + 1) % 3)], l = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]); if (l > 0.03) steep = Math.max(steep, Math.hypot(D[a][0] - D[b][0], D[a][1] - D[b][1], D[a][2] - D[b][2]) / l); }
    // a wheel stands between these two: whatever the end does, the metal round the opening stays out of it
    for (const w of v.wheels) { const z = w.hub.position.z, r = w.hub.position.y * 1.02, s = Math.sign(z); for (let a = 0; a < 24; a++) for (const x of [0.62, 0.8]) { p.x = x; p.y = w.hub.position.y + (r + 0.02) * Math.sin((a / 24) * Math.PI); p.z = z + (r + 0.02) * Math.cos((a / 24) * Math.PI); const d = bend(p, u), y = p.y + d[1] - w.hub.position.y, q = p.z + d[2] - z; if ((q - 0) * s > 0) arch = Math.max(arch, r - Math.hypot(y, q)); } }
    say(k, 'furthest', most.toFixed(2), 'cabin', cab.toFixed(3), 'steepest', steep.toFixed(2), 'into a wheel', arch.toFixed(3)); assert.ok(most > 0.12 && most < 0.36, `${k}: ${most}`); assert.ok(cab < 0.002, `${k}: into the cabin, ${cab}`); assert.ok(steep < 1.6, `${k}: a spike, ${steep}`); assert.ok(arch < 0.03, `${k}: a wheel through the metal, ${arch}`); v.dispose();
  }
});
check('nothing that hangs goes under the road, however the car leans and dives', () => {
  for (const k of KINDS) {
    const v = make(k); blow(v, 'left', 30); blow(v, 'back', 30); v.damage.now(); const P = v.damage.pieces, w = new THREE.Vector3(); let low = 9, hang = 0;
    for (const [roll, pitch] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) for (let i = 0; i < 40; i++) { v.pose(roll, pitch, 0, 0.6, 0); v.root.updateMatrixWorld(true); for (const g of [1, 2]) { const M = v.mat.uniforms.uPart.value[g - 1], L = P[g].low; for (let j = 0; j < L.length; j += 3) { w.set(L[j], L[j + 1], L[j + 2]).applyMatrix4(M).applyMatrix4(v.body.matrixWorld); low = Math.min(low, w.y); hang = Math.max(hang, L[j + 1] - w.y); } } }
    say(k, 'lowest', low.toFixed(3), 'hangs', hang.toFixed(3)); assert.ok(low > 0, `${k}: ${low} under the road`); assert.ok(hang > 0.02, `${k}: it does not hang`); v.dispose();
  }
});
check('what comes off flies, comes down on the road, lies still and is gone after a while', () => {
  const s = new THREE.Scene(), v = make('wedge'); s.add(v.root); v.damage.now(); v.damage.vel.set(0, 0, -20); wreck(v); const fell = Object.values(v.damage.pieces).filter((p) => p.t >= 0); assert.ok(fell.length >= 3 && fell.every((p) => p.o.parent === s && p.o.visible), 'nothing came off'); for (const p of fell) assert.ok(p.geo.index.array.every((i) => p.geo.attributes.aS.array[i] < 15), 'the car hides what has gone from it, and that must not hide the piece itself');
  let deep = 9; for (let i = 0; i < 60 * 8; i++) { v.damage.fly(1 / 60); for (const p of fell) { assert.ok(Number.isFinite(p.p.x + p.p.y + p.p.z)); if (p.o.visible) { const E = p.o.matrix.elements; deep = Math.min(deep, p.p.y - Math.abs(E[1]) * p.h.x - Math.abs(E[5]) * p.h.y - Math.abs(E[9]) * p.h.z); } } } assert.ok(deep > -0.02, `through the road: ${deep}`); const at = fell.map((p) => p.p.clone()); v.damage.fly(1 / 60); assert.ok(fell.every((p, i) => p.p.distanceTo(at[i]) < 0.01), 'it never comes to rest');
  for (let i = 0; i < 60 * 8; i++) v.damage.fly(1 / 60); assert.ok(fell.every((p) => !p.o.visible) && !v.damage.fly(1 / 60)); v.dispose();
});
check('a safe house makes all of it new', () => {
  for (const k of KINDS) { const v = make(k), clone = () => JSON.stringify(['uHurt', 'uDf', 'uDr', 'uDs', 'uOut', 'uWearL', 'uWearR', 'uWearF', 'uWearB', 'uCrack', 'uSoot', 'uShow'].map((q) => v.mat.uniforms[q].value)), was = clone(), head = v.lamps.head.map((p) => [...p]); wreck(v); v.damage.rub({ x: -0.9, y: 0.5, z: 0 }, 0.5); assert.notEqual(clone(), was); assert.ok(v.heal()); v.pose(0, 0, 0, 0.1, 0); const u = v.mat.uniforms; assert.equal(u.uHurt.value, 0); const now = JSON.parse(clone()), then = JSON.parse(was); now[3].y = then[3].y; now[3].w = then[3].w; assert.deepEqual(now, then, k); assert.deepEqual(v.lamps.head.map((p) => [...p]), head); assert.equal(v.dents.length, 0); assert.ok(!v.heal(), 'there is nothing left to heal'); v.dispose(); }
});
check('a phone, a rival and a patrol car have the simple form: no second body, and on a phone no folds', () => {
  const p = make('wedge'); p.damage.plain(true); wreck(p); assert.ok(p.mat.uniforms.uHurt.value === 1 && p.mat.uniforms.uDf.value.length() === 0 && p.mat.uniforms.uOut.value.x === 1 && !Object.keys(p.damage.pieces).length); p.dispose();
  const r = make('skadi', 0.5); wreck(r); assert.ok(r.mat.uniforms.uHurt.value === 2 && !Object.keys(r.damage.pieces).length); r.dispose(); assert.equal(createVehicle('bike', LIVERIES[0], { q: 1 }).damage, null);
});
check('a blow costs next to nothing, and nothing is made new for it', () => {
  for (const k of KINDS) { const v = make(k); v.damage.now(); blow(v, 'nose', 20); v.heal(); let t = 1e9; for (let i = 0; i < 12; i++) { v.heal(); const t0 = performance.now(); blow(v, 'nose', 32); blow(v, 'side', 32); t = Math.min(t, performance.now() - t0); } assert.ok(t < 2, `${k}: ${t.toFixed(2)} ms`); v.dispose(); }
});
console.log(`${n} checks passed`);
