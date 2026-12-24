// The insides of the cars, checked without a screen: sound geometry, a fair bill, a clear road ahead and hands that are where the wheel is.
//   node test/cabins.test.mjs     VERBOSE=1 prints the measurements
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SEATS } from '../src/game/render/cockpit.js';
import { cabinOf } from '../src/game/render/cabins/index.js';
import { SLOTS, CW, CH } from '../src/game/render/cabins/kit.js';
import { LIVERIES, CARS } from '../src/game/config.js';

let n = 0, failed = 0; const check = (name, f) => { try { f(); n++; console.log(`ok ${name}`); } catch (e) { failed++; console.log(`FAILED ${name}\n    ${e.message}`); } }, tris = (g) => g.index.count / 3;
const MOST = 38600, ARMS = 468; // VANTA GT's own cabin takes 29,650 with its glass, arms and mirrors (the old shared one took 22,246): three tenths more than that at most. Only the car somebody sits in is built, and a street draws up to 2.9 million
for (const k of Object.keys(CARS)) { const D = SEATS[k], own = cabinOf(k, D); let c;
  check(`${k}: it can be built, and every number in it is one`, () => { const t = performance.now(); c = own.build(D, k); const ms = performance.now() - t; if (process.env.VERBOSE) console.log('   ', k, 'shell', tris(c.shell), 'wheel', tris(c.wheel), `${ms.toFixed(0)} ms`);
    for (const g of [c.shell, c.wheel]) { for (const a of ['position', 'normal', 'aS', 'aX']) assert.ok(g.attributes[a].array.every(Number.isFinite), `${a} has a hole in it`); assert.ok(g.attributes.aS.array.every((s) => s >= 0 && s < SLOTS && s % 1 === 0), 'a slot that does not exist');
      const N = g.attributes.normal; let flat = 0; for (const i of g.index.array) if (Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) < 0.5) flat++; assert.ok(flat < 60, `${flat} corners point nowhere`); }
    for (const g of [c.screens, c.mirrors]) assert.ok(g.attributes.uv.array.every((v) => v >= -1e-6 && v <= 1 + 1e-6), 'a picture runs off its canvas'); });
  check(`${k}: the bill`, () => { const all = [c.shell, c.wheel, c.screens, c.mirrors, ...c.glass].reduce((a, g) => a + tris(g), c.sleeve ? tris(c.sleeve) * 2 : ARMS); if (process.env.VERBOSE) console.log('    all in all', all); assert.ok(all <= MOST, `${all} triangles, ${MOST} at most`); });
  check(`${k}: its look names colours, and the canvas stays the size it was`, () => { const l = own.look(LIVERIES[0], D); for (const [s, v] of Object.entries(l?.slots || {})) { assert.ok(+s >= 0 && +s < SLOTS); assert.ok(v.length >= 4, `slot ${s}`); } assert.equal(typeof own.face, 'function'); assert.ok(CW * CH <= 1024 * 256); });
  check(`${k}: the wrists are at the wheel`, () => { assert.equal(c.wrists.length, 2); assert.ok(c.wrists[0].x > 0 && c.wrists[1].x < 0 && c.elbows.length === 2); });
  if (!D.bike) check(`${k}: nothing stands in front of the road`, () => { const m = new THREE.Mesh(c.shell, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), r = new THREE.Raycaster(), eye = new THREE.Vector3(...D.eye), hit = [], low = (Math.atan2(D.eye[1] - D.base[0], D.eye[2] - D.base[1]) * 180) / Math.PI - 3; // the road: from the horizon to a little over the foot of the glass, wide enough for a bend
    for (let yaw = -16; yaw <= 12; yaw += 4) for (const f of [-0.15, 0, 0.2, 0.4, 0.6, 0.8, 0.9, 1]) { const down = low * f; const a = (yaw * Math.PI) / 180, b = (down * Math.PI) / 180; r.set(eye, new THREE.Vector3(Math.sin(a) * Math.cos(b), -Math.sin(b), -Math.cos(a) * Math.cos(b))); if (r.intersectObject(m).length) hit.push(`${yaw}/${down.toFixed(1)}`); } assert.equal(hit.length, 0, `in the way at ${hit.join(' ')}`); });
}
console.log(`\nCABINS: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); if (failed) process.exit(1);
