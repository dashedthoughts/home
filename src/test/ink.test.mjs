// The drawn effects (render/ink.js): how much there may be, where it may be, and that switched off nothing of it is left.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import * as THREE from 'three';
import { createInk, MOST, EACH, FEW, LENS, TOP } from '../src/game/render/ink.js';
import SHEET from '../src/game/render/ink-atlas.js';
import { DEFAULT_CONFIG } from '../src/game/config.js';

let n = 0; const check = async (name, f) => { await f(); n++; console.log('ok', name); }, say = (...a) => console.log('   ', ...a);
const sheet = () => Promise.resolve({ width: 4, height: 4 }), W = 0.95, L = 4.5, DT = 1 / 60;
const vehicle = () => { const root = new THREE.Group(), body = new THREE.Group(); root.add(body); return { root, body, W, L, wheels: [[-0.8, -1.3], [0.8, -1.3], [-0.8, 1.35], [0.8, 1.35]].map(([x, z]) => ({ hub: { position: new THREE.Vector3(x, 0.33, z) } })), lamps: { pipe: [[-0.5, 0.3, 2.2], [0.5, 0.3, 2.2]] } }; };
/** a drive on a plain: a car that slides, and a lens that follows it from behind and above */
async function rig({ calm = false, small = false } = {}) {
  const ink = createInk({ load: sheet }); await new Promise((r) => setTimeout(r)); const v = vehicle(), lens = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 500), look = { line: '#ff2448', body: '#f6f5f1' }, o = { h: 0, g: 0, cam: 0 };
  const S = { B: { V: 0, drift: 0, driftT: 0, beta: 0, rubR: 0, boosting: false }, brakeLight: false }, opts = { spin: 0, light: 0.6, look, gl: 0 }, q = { h: 0, x: 0, z: 0, want: true, yaw: 0, up: 1.9, far: 5.6 };
  const step = (dt = DT) => { const B = S.B; o.h = q.h; q.x += Math.sin(q.h) * B.V * dt; q.z -= Math.cos(q.h) * B.V * dt; v.root.position.set(q.x, 0, q.z); v.root.rotation.y = -(q.h + B.beta); v.root.updateMatrixWorld(true);
    const a = q.h + q.yaw + B.beta * 0.35; lens.position.set(q.x - Math.sin(a) * q.far, q.up, q.z + Math.cos(a) * q.far); lens.lookAt(q.x, 0.9, q.z); lens.updateMatrixWorld(true); ink.stage(q.want, calm, small); const stands = ink.drive(v, S, o, q.h, dt, opts); ink.draw(dt, lens); return stands; };
  return { ink, v, lens, S, q, opts, step, A: ink.peek.attributes };
}
/** a point of a quad: u along, w up */
const P = new THREE.Vector3(), spot = (A, i, u, w) => { const j = i * 4, at = (k) => A.aP[j + k] + A.aX[j + k] * u + (A.aY[j + k] * (1 - u) + A.aZ[j + k] * u) * w; return P.set(at(0), at(1), at(2)); }, isSmoke = (A, i) => A.aX[i * 4 + 3] >= 0;
const slide = (r, t, dir = -1, beta = 0.5, V = 30) => { r.S.B.V = V; r.S.B.drift = dir; r.S.B.driftT = t; r.S.B.beta = dir * beta; r.S.B.rubR = 0.9; r.q.h += dir * 0.35 * DT; };

await check('the sheet: every drawing lies on it, none on another, and the file is there', () => {
  const all = Object.entries(SHEET.books).flatMap(([k, b]) => { assert.equal(b.at.length, b.n, k); return b.at.map(([x, y]) => [x, y, b.w, b.h, k]); }); for (const [x, y, w, h, k] of all) assert.ok(x >= 0 && y >= 0 && x + w <= SHEET.size && y + h <= SHEET.size, k);
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const [a, b, c, d] = all[i], [x, y, w, h] = all[j]; assert.ok(a + c <= x || x + w <= a || b + d <= y || y + h <= b, `${all[i][4]} on ${all[j][4]}`); }
  const f = readFileSync(new URL('../../media/redline/ink.webp', import.meta.url)); assert.ok(f.length > 5e4 && f.length < 3e5, `${f.length} bytes`);
});
await check('everything at once stays under the cap, on a small machine far under it, and there is never a number that is none', async () => {
  for (const small of [false, true]) { const r = await rig({ small }); let most = 0, smoke = 0, s = 5; const die = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 3000; i++) { const t = (i * DT) % 6; slide(r, t, i % 400 < 200 ? -1 : 1, 0.2 + 0.6 * die(), 20 + 70 * ((i / 700) % 1)); r.S.B.boosting = i % 300 < 200; if (i % 37 === 0) r.ink.hit({ x: r.q.x + 1, y: 0.5, z: r.q.z - 2 }, 30 * die()); if (i % 200 < 90) r.ink.rub({ x: r.q.x + 1, y: 0.4, z: r.q.z }, -1, 0); if (i % 90 === 0) r.ink.pass(1); r.q.yaw = i % 900 > 700 ? die() * 6 : 0; r.step();
      const c = r.ink.peek.count(); most = Math.max(most, c); let k = 0; for (let j = 0; j < c; j++) if (isSmoke(r.A, j)) k++; smoke = Math.max(smoke, k); for (const a of Object.values(r.A)) for (let j = 0; j < c * 4; j++) assert.ok(Number.isFinite(a[j])); }
    say(small ? 'small' : 'large', 'quads', most, 'of them smoke', smoke); assert.ok(most <= MOST && smoke <= 2 * (small ? FEW : EACH) && smoke >= 8); }
});
await check('the smoke begins at the tyre, in every picture of a slide, and gets thin towards its end', async () => {
  for (const [dir, beta] of [[-1, 0.25], [-1, 0.6], [1, 0.6], [1, 0.9]]) { const r = await rig(); for (let i = 0; i < 200; i++) { slide(r, i * DT, dir, beta); assert.equal(r.step(), true); if (i < 30) continue; let seen = 0;
    for (const w of r.ink.peek.wheels) { let best = 9; for (let j = 0; j < r.ink.peek.count(); j++) if (isSmoke(r.A, j) && r.A.aX[j * 4 + 3] === 0) { const b = SHEET.books.plume; spot(r.A, j, 0.15, 1 - b.foot[1]); best = Math.min(best, Math.hypot(P.x - r.q.x - w.x, P.z - r.q.z - w.z)); } if (best < 0.3) seen++; } assert.equal(seen, 2, `picture ${i}: ${seen} tyres`); }
    const tall = (j, u) => { spot(r.A, j, u, 0); const a = P.clone(); return spot(r.A, j, u, 1).distanceTo(a); }; let mid = 0, end = 9; for (let j = 0; j < r.ink.peek.count(); j++) if (isSmoke(r.A, j)) { mid = Math.max(mid, tall(j, 0)); if (r.A.aZ[j * 4 + 3] === 1) end = Math.min(end, tall(j, 1)); } assert.ok(mid <= TOP * 1.4 && end < mid, `${mid} ${end}`); }
});
await check('nothing near the lens, wherever it stands', async () => {
  const r = await rig(); let near = 9; for (let i = 0; i < 2400; i++) { slide(r, (i * DT) % 4, i % 300 < 150 ? -1 : 1, 0.5, 28); r.S.B.boosting = i % 200 < 100; r.q.far = 3.4 + 3 * ((i / 500) % 1); r.q.yaw = i > 1200 ? i / 190 : 0; if (i % 45 === 0) r.ink.hit({ x: r.q.x + 0.9, y: 0.5, z: r.q.z + 1 }, 20); r.step();
    for (let j = 0; j < r.ink.peek.count(); j++) for (const u of [0, 0.5, 1]) { const b = isSmoke(r.A, j) ? 1 - SHEET.books.plume.foot[1] : 0.5; near = Math.min(near, spot(r.A, j, u, b).distanceTo(r.lens.position)); } }
  say('nearest', near.toFixed(2)); assert.ok(near > LENS.from - 0.55, near);
});
await check('no smoke over the car: not over its flank, its lamps or a front wheel', async () => {
  // a ray from the lens through the smoke may not meet the car behind it, from 0.36 m over the road up
  const box = new THREE.Box3(new THREE.Vector3(-W * 0.93, 0.36, -L * 0.45), new THREE.Vector3(W * 0.93, 1.1, L * 0.45)), inv = new THREE.Matrix4(), ray = new THREE.Ray(), hit = new THREE.Vector3(), eye = new THREE.Vector3(); let over = 0, all = 0; const b = SHEET.books.plume, foot = 1 - b.foot[1], cell = b.box[3] - b.box[1];
  for (const dir of [-1, 1]) for (const beta of [0.15, 0.4, 0.7, 0.95]) { const r = await rig(); for (let i = 0; i < 150; i++) { slide(r, i * DT, dir, beta); r.step(); if (i < 20) continue; inv.copy(r.v.root.matrixWorld).invert(); eye.copy(r.lens.position).applyMatrix4(inv);
    for (let j = 0; j < r.ink.peek.count(); j++) if (isSmoke(r.A, j)) for (const u of [0.1, 0.5, 0.9]) for (const h of [0.3, 0.6, 0.9]) { const way = r.A.aX[j * 4 + 3] * (1 - u) + r.A.aZ[j * 4 + 3] * u, t = Math.min(1, Math.max(0, way / 0.36)), full = 0.2 + 0.7 * t * t * (3 - 2 * t); spot(r.A, j, u, foot + h * full * cell).applyMatrix4(inv); all++; ray.origin.copy(eye); ray.direction.copy(P).sub(eye).normalize(); if (ray.intersectBox(box, hit) && hit.distanceTo(eye) > P.distanceTo(eye) + 0.05) over++; } } }
  say(over, 'of', all, 'places'); assert.ok(over < all * 0.004, `${over} of ${all}`);
});
await check('one accent at a time: a crash beats a change of sides beats a near miss', async () => {
  const r = await rig(), a = r.ink.peek.accent; r.S.B.V = 30; r.step(); r.ink.pass(1); assert.equal(a.rank, 1); for (let i = 0; i < 200; i++) { slide(r, i * DT, -1); r.step(); } slide(r, 0, 1); r.step(); assert.equal(a.rank, 2); r.ink.pass(1); assert.equal(a.rank, 2); r.ink.hit({ x: r.q.x + 1, y: 0.5, z: r.q.z }, 12); assert.equal(a.rank, 3); const big = a.size; r.ink.pass(-1); r.ink.hit({ x: r.q.x, y: 0.5, z: r.q.z }, 4); assert.ok(a.rank === 3 && a.size === big);
  const sizes = []; for (const dv of [1, 4, 12, 30]) { r.ink.clear(); a.size = 0; r.ink.hit({ x: r.q.x + 1, y: 0.5, z: r.q.z }, dv); sizes.push(a.life ? a.size : 0); } assert.deepEqual(sizes, [0, 1, 1.8, 2.8]);
});
await check('calm: no whip, no flash, and the drawings stand still', async () => {
  const r = await rig({ calm: true }), at = new Set(); for (let i = 0; i < 400; i++) { slide(r, (i * DT) % 3, i % 200 < 100 ? -1 : 1); r.step(); assert.notEqual(r.ink.peek.accent.rank, 2); for (let j = 0; j < r.ink.peek.count(); j++) if (isSmoke(r.A, j) && r.A.aX[j * 4 + 3] === 0) at.add(`${r.A.aT[j * 4]} ${r.A.aT[j * 4 + 1]}`); } assert.equal(at.size, 1);
});
await check('switched off in the middle of a slide it is gone in that picture, the old smoke has the tyres again, and switched on it is back', async () => {
  const r = await rig(); for (let i = 0; i < 90; i++) { slide(r, i * DT); r.step(); } assert.ok(r.ink.mesh.visible); r.q.want = false; slide(r, 1.5); assert.equal(r.step(), false); assert.ok(!r.ink.mesh.visible && r.ink.peek.count() === 0 && !r.ink.on); r.ink.hit({ x: 0, y: 0, z: 0 }, 30); r.ink.pass(1); r.step(); assert.equal(r.ink.peek.count(), 0);
  r.q.want = true; for (let i = 0; i < 20; i++) { slide(r, 2); assert.equal(r.step(), true); } assert.ok(r.ink.mesh.visible); assert.equal(DEFAULT_CONFIG.drawn, true);
  const none = createInk({ load: () => Promise.reject(new Error('no sheet')) }); await new Promise((q) => setTimeout(q)); assert.equal(none.stage(true), false); // without its sheet too
});
await check('driving makes nothing new: the same arrays, and next to no rubbish', async () => {
  const r = await rig(), arrays = Object.values(r.A), geo = r.ink.mesh.geometry, go = (k) => { for (let i = 0; i < k; i++) { slide(r, (i * DT) % 3, i % 300 < 150 ? -1 : 1); r.S.B.boosting = i % 100 < 50; r.step(); } }; go(3000); setFlagsFromString('--expose-gc'); const gc = runInNewContext('gc'); gc(); const a = process.memoryUsage().heapUsed; go(3000); gc(); const b = process.memoryUsage().heapUsed; say('kept after 3000 pictures', b - a, 'bytes'); assert.ok(b - a < 60000);
  assert.equal(r.ink.mesh.geometry, geo); Object.values(r.ink.peek.attributes).forEach((x, i) => assert.equal(x, arrays[i])); assert.ok(arrays.every((x) => x.length === MOST * 4)); const src = readFileSync(new URL('../src/game/render/ink.js', import.meta.url), 'utf8'), body = src.slice(src.indexOf('  function draw(')); assert.ok(!/new |=> |\{ [a-z]+: /.test(body.replace(/\/\/.*|\/\*.*?\*\//g, '')), 'draw makes objects');
});
console.log(n, 'checks');
