// The net under the long bridge (render/field/grid.js): it grows with the metre, never shrinks, is whole before the gate, and lies between the plate and the lake
import assert from 'node:assert/strict';
import { useMap, sample, main, map } from '../src/game/track/circuit.js';
import { LAKE, PLATE, TOWN } from '../src/game/render/field/plan.js';
import { FROM, TO, Y, GROW, grid, grown, standing } from '../src/game/render/field/grid.js';
useMap('field');
for (const lap of [0, 1]) { let n = -1, d = -1; for (let s = FROM; s <= TO; s += 5) { const g = grown(s, lap); assert.ok(g.net >= n && g.deck > d, `it goes back at ${s}`); n = g.net; d = g.deck; } assert.ok(n > 8000, 'it reaches the horizon'); }
assert.ok(grown(1700).net < 600 && grown(2100).net < 1800, 'and you can still watch it while you ride'); for (let s = FROM + 10; s < 2600; s += 10) assert.ok(grown(s).deck > s + 12, 'its head is always ahead of you'); assert.ok(grown(1950).deck > TO, 'the deck is whole before the leap');
assert.ok(Y < PLATE - 5 && Y > LAKE.y + 5 && Y > TOWN.y + 5); for (let s = FROM; s < map.at.gate.s0; s += 10) assert.ok(sample(main, s, {}).y > Y + 10, `the road comes down to it at ${s}`);
for (const low of [true, false]) { const U = standing(map, low); console.log(U.length); assert.ok(U.length > 30 && U.length < 500); for (const [a, b] of U) for (let s = FROM; s < map.at.gate.s0; s += 15) { const o = sample(main, s, {}); if (a[0] === b[0] && a[2] === b[2]) assert.ok(Math.hypot(o.x - a[0], o.z - a[2]) > 55, 'nothing stands in the road'); else assert.ok(a[1] > o.y + 100, 'and what crosses it is far overhead'); } }
const g = grid({ M: map }), L = map.LAP_LENGTH, u = g.group.children[0].material.uniforms, ride = (d, V = 80, calm = false, dt = 1 / 60) => g.update(dt, { d, B: { V } }, calm);
ride(1000); assert.ok(!g.group.visible && !GROW.value.x, 'nowhere else'); ride(1900); assert.ok(g.group.visible); const a = u.uNet.value; ride(1900); assert.equal(u.uNet.value, a, 'the clock does nothing to it');
ride(1900, 80, true); assert.ok(u.uNet.value > 9000 && GROW.value.w === 0, 'calm: it stands there'); for (let i = 0; i < 60 * 7; i++) ride(1900, 0); assert.ok(u.uNet.value > 9000, 'whoever stops sees it whole'); ride(3000); ride(1900); assert.equal(u.uNet.value, a);
ride(L + 1900); assert.ok(GROW.value.z === 1 && u.uNet.value > a, 'the second lap: from the other side, and sooner'); assert.equal(g.group.children.length, 2); g.dispose();
console.log('ok  the net under the bridge: grows with the metre, whole before the gate, over the lake and under the plate');
