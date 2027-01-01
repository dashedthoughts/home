// The rim of light behind the black floor and the mist over its glass: two draws, over the lake alone, gone when far off, nothing made while one rides
import assert from 'node:assert/strict';
import * as T from '../src/game/track/circuit.js';
import { LIMB, there, light, limb } from '../src/game/render/field/limb.js';
import { LAKE } from '../src/game/render/field/plan.js';
T.useMap('field'); const M = T.map, zone = (s) => M.main.D[Math.min(M.main.n, Math.round(s / M.main.ds))], out = [];
// it comes and goes softly, is whole in the middle, and its light only ever goes one way
assert.equal(there(LIMB.on[0]), 0); assert.equal(there(LIMB.off[1]), 0); assert.equal(there(4250), 1); for (let s = LIMB.on[0]; s < LIMB.off[1]; s += 1) { assert.ok(Math.abs(there(s + 1) - there(s)) < 0.01, 'no jump'); assert.ok(light(s + 1) <= light(s) && Math.abs(light(s)) <= LIMB.sweep); } assert.equal(zone(LIMB.on[1]), 'floor');
for (const low of [false, true]) {
  const v = limb({ M, low }), [sky, mist] = v.group.children; let draws = 0, tri = 0; v.group.traverse((m) => { if (m.isMesh || m.isPoints) { draws++; tri += m.geometry.index.count / 3; } }); assert.equal(draws, 2); assert.ok(tri < 1000, `${tri} triangles`);
  const p = mist.geometry.attributes.position; for (let i = 0; i < p.count; i++) { assert.ok(Math.abs(p.getY(i) - LAKE.y - LIMB.mist) < 1e-4 && Math.abs(p.getX(i) - LAKE.x) <= LAKE.a + 0.01 && Math.abs(p.getZ(i) - LAKE.z) <= LAKE.b + 0.01); } assert.ok(LIMB.mist < 0.6, 'it ends under the rails, no corner is hidden'); assert.ok(!sky.material.depthWrite && !mist.material.depthWrite);
  const S = { d: 4000, x: 2, rivals: [30, -20, 60, 200, -50].map((q) => ({ d: 4000 + q, x: -3, off: q })), light: { me: { line: '#7fe8ff' }, others: Array(5).fill({ line: '#ff4020' }) } }, { uAt, uOf, uLimb } = v.his, was = [...uAt.value, ...uOf.value]; assert.equal(uAt.value.length, LIMB.lanes[+low]);
  for (S.d = LIMB.on[0] + 20; S.d < LIMB.off[1] - 20; S.d += 1.17) { for (const r of S.rivals) r.d = S.d + r.off; v.update(1 / 60, S, false); assert.ok(v.group.visible); assert.ok([...uAt.value, ...uOf.value].every((q, i) => q === was[i] && [q.x, q.y, q.z, q.w].every(Number.isFinite)), 'the same lists, filled again');
    const o = T.sample(M.main, S.d, {}), q = uAt.value[0]; assert.ok(Math.hypot(q.x - o.x, q.y - o.z) < 2.01 && Math.abs(uOf.value[0].w) < 0.03, 'the first lane is yours'); }
  S.d = M.main.L + 4250; for (const r of S.rivals) r.d = S.d + r.off; v.update(1 / 60, S, false); assert.ok(uLimb.value.x === 1 && uLimb.value.z === 1, 'in the second lap too'); const t = uLimb.value.w; v.update(1 / 60, S, true); assert.ok(uLimb.value.w === t && uLimb.value.y === 0, 'calm: mist and light stand still');
  delete S.light; v.update(1 / 60, S, false); assert.equal(uOf.value[0].x, 0, 'nobody races: no colour in it'); for (S.d of [1000, 3600, 4800, 6000]) { v.update(1 / 60, S, false); assert.ok(!v.group.visible, 'nothing of it on the other places'); } let gone = 0; for (const m of [sky, mist]) for (const r of [m.geometry, m.material]) r.addEventListener('dispose', () => gone++); v.dispose(); assert.equal(gone, 4); out.push(tri);
}
console.log(`ok  the rim behind the black floor: two draws, ${out[0]} triangles (low ${out[1]}), only over the lake, gone when far`);
