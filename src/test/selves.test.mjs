// The brass rods on the black floor and who rides in them: nothing on the road, two draws, always the same, and he is the mirror of you
import assert from 'node:assert/strict';
import * as T from '../src/game/track/circuit.js';
import { SELVES, rods, mirror, swell, inside, selves } from '../src/game/render/field/selves.js';
T.useMap('field'); const M = T.map, Q = SELVES, mid = (Q.from + Q.to) / 2, road = []; for (let s = 0; s < M.main.L; s += 1) { const o = T.sample(M.main, s, {}); road.push([o.x, o.z, Math.max(o.wl, o.wr)]); }
const clear = (x, z) => road.reduce((m, q) => Math.min(m, Math.hypot(q[0] - x, q[1] - z) - q[2]), 1e9), count = {};
// the mirror: in at one end, out at the other, met in the middle, and one swell there
assert.equal(mirror(Q.from), Q.to); assert.equal(mirror(mid), mid); assert.equal(mirror(mirror(4000)), 4000);
assert.equal(swell(mid - 1)[1], 0); assert.ok(swell(mid + 20)[1] > 0.6); assert.equal(swell(mid + Q.run + 1)[1], 0); for (let s = mid, r = 0; s < mid + Q.run - 1; s += 1) { const [far, k] = swell(s + 0.5); assert.ok(far > r && k >= 0 && k <= 1); r = far; }
// the body: dense in the back and the head, air before the chest and behind him, nothing like a ring
assert.ok(inside(-0.2, 1.17, 0) > 0.9 && inside(0.2, 1, 0) === 0 && inside(0, 0.5, 0) > 0.6 && inside(0.6, 1.49, 0) > 0.9); assert.ok(inside(-0.9, 1.3, 0) === 0 && inside(1, 1.4, 0) === 0 && inside(0, 1.7, 0) === 0 && inside(-0.1, 1.1, 0.7) === 0); assert.equal(inside(0.2, 1.1, 0.2), inside(0.2, 1.1, -0.2));
for (const low of [false, true]) {
  const { R, col } = rods(M, low), n = R.length / 4; assert.deepEqual(R, rods(M, low).R, 'always the same rods'); assert.equal(col.at(-1), n); assert.ok(R.every(Number.isFinite));
  let near = 1e9; for (let i = 0; i < n; i++) near = Math.min(near, clear(R[i * 4], R[i * 4 + 1])); assert.ok(near > 1.5, `a rod stands ${near.toFixed(2)} m from the road`);
  const v = selves({ M, low }); let draws = 0, tri = 0; v.group.traverse((m) => { if (m.isMesh || m.isPoints) { draws++; if (m.isMesh) tri += (m.geometry.index.count / 3) * m.geometry.instanceCount; } }); assert.equal(draws, 2); assert.ok(tri < (low ? 16e3 : 50e3), `${tri} triangles`);
  const S = { d: 4000, B: { V: 70, lean: 0.3 } }, pts = v.group.children[1], list = pts.geometry.attributes.aR, arr = list.array, { uSelf, uHow, uSwell } = v.his, was = [...uSelf.value]; let most = 0;
  for (S.d = Q.from; S.d < Q.to; S.d += 1.17) { v.update(1 / 60, S, false); assert.ok(list.array === arr && uSelf.value.every((q, i) => q === was[i]), 'the same lists, filled again'); most = Math.max(most, pts.geometry.instanceCount); const at = T.sample(M.main, mirror(S.d), {}), me = T.sample(M.main, S.d, {});
    for (let i = 0; i < 2; i++) { const q = uSelf.value[i], x = (q.x - at.x) * Math.cos(at.h) + (q.y - at.z) * Math.sin(at.h), along = (q.x - at.x) * Math.sin(at.h) - (q.y - at.z) * Math.cos(at.h); assert.ok(Math.abs(along) < 0.01 && Math.abs(Math.abs(x) - (at.wl + Q.off + Q.in)) < 0.6 && Math.sign(x) === (i ? 1 : -1), 'one on each shore at the mirrored metre'); if (Math.abs(S.d - mid) > 40 && S.d < mid) assert.ok(q.z * (me.x - q.x) + q.w * (me.z - q.y) > 0, 'he faces you'); } }
  assert.ok(most * 4 <= arr.length && most > 100); // all the rods around him have room
  S.d = mid - 60; v.update(1 / 60, S, false); assert.ok(uHow.value.z > 0.9 && uHow.value.x < 0 && uSwell.value.w === 0, 'bright before you meet, leans as a mirror leans'); S.d = mid + 20; v.update(1 / 60, S, false); assert.ok(uSwell.value.w > 0.6); v.update(1 / 60, S, true); assert.equal(uSwell.value.w, 0, 'no swell when the effects are calm');
  S.d = 1000; v.update(1 / 60, S, false); assert.ok(!v.group.visible, 'and away when you are far off'); v.dispose(); count[low] = [n, tri, most];
}
assert.ok(count.true[0] < count.false[0] * 0.4, 'a third of the rods on low');
console.log(`ok  the other rider: ${count.false[0]} rods, ${count.false[1]} triangles, ${count.false[2]} rods carry him; low ${count.true.join(', ')}; two draws, clear of the road`);
