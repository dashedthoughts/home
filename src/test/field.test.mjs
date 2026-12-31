// VEKTOR FIELD: the lap closes, stays clear of itself and keeps what the plan promises, and it is joined to the game without any menu knowing of it
import assert from 'node:assert/strict';
import { buildMap } from '../src/game/track/build.js';
import def from '../src/game/track/field.js';
import * as T from '../src/game/track/circuit.js';
import { GATES, routesOf } from '../src/game/track/routes.js';
const M = buildMap(def), m = M.main, of = (d) => [...Array(m.n).keys()].filter((i) => m.D[i] === d), ring = of('ring'), across = ring.reduce((a, i) => [Math.min(a[0], m.X[i]), Math.max(a[1], m.X[i])], [1e9, -1e9]);
assert.ok(m.L > 6300 && m.L < 6900, `a lap of ${m.L | 0} m`); assert.ok(Math.abs(across[1] - 170) < 3, `the spire stands ${(across[1] - 170).toFixed(1)} m off the axis`);
for (const d of Object.keys(def.DISTRICTS)) assert.ok(of(d).length * m.ds > 200, `${d} is there`);
for (let i = 0; i < m.n; i += 4) for (let j = i + 60; j < m.n - Math.max(0, 60 - i); j += 4) assert.ok(Math.hypot(m.X[i] - m.X[j], m.Z[i] - m.Z[j]) > 80, `the road comes too near itself: ${m.D[i]}, ${m.D[j]}`);
let steep = 0; for (let i = 0; i < m.n; i++) steep = Math.max(steep, Math.abs(m.Y[i + 1] - m.Y[i]) / m.ds); assert.ok(steep < 0.12, `never steeper than 12 in 100: ${steep.toFixed(3)}`);
console.log(`ok  VEKTOR FIELD: ${m.L | 0} m, eight places, bridge ${(M.at.land.s1 - M.at.bridge.s0) | 0} m, steepest ${(steep * 100).toFixed(1)} in 100`);

// joined, and hidden
assert.ok(!('field' in T.MAPS) && T.HIDDEN.field.name === 'VEKTOR FIELD', 'no menu lists it'); assert.equal(T.mapOf('field'), 'field'); assert.equal(T.mapOf('nowhere'), T.DEFAULT_MAP);
for (const id in T.MAPS) assert.ok(!T.getMap(id).links.some((l) => l.to === 'field'), `no road leads there from ${id}`);
let asked = 0; const lap = def.data; def.data = (q) => { asked++; return lap(q); }; while (!T.sketch(50)); assert.equal(asked, 0, 'its roads are not worked out while somebody looks at a menu'); def.data = lap;
assert.deepEqual(GATES.field, []); assert.equal(routesOf('field').length, 0); assert.deepEqual(Object.keys(GATES).sort(), [...Object.keys(T.MAPS), 'field'].sort());
const F = T.useMap('field'), P = (s) => T.sample(T.main, s, {}), deg = (a) => (Math.atan2(Math.sin(a), Math.cos(a)) * 180) / Math.PI; assert.equal(T.mapId, 'field');
for (const k of ['TUNNELS', 'BURIED', 'FILE_SPOTS', 'BLOCKS', 'POLICE_POSTS', 'ISLANDS', 'GANTRIES', 'LABELS', 'ZONES', 'CAMERAS', 'STOPS', 'HOUSES', 'links']) assert.deepEqual(T[k] || F[k], [], `${k} is there, and empty`);
assert.equal(T.SECTORS.length, 4); assert.equal(T.SECTORS.at(-1).s, T.LAP_LENGTH); assert.equal(T.roofAt(0, 3000), null); assert.equal(T.inWater(0, 0), false);
// the three right angles, and the hole in the bridge
assert.deepEqual(T.SNAPS.map((q) => q.side), [1, -1, -1]); for (const q of T.SNAPS) { assert.ok(q.to < q.s && q.to - q.from === 16); assert.ok(Math.abs(deg(q.h - P(q.from - 12).h) - 90 * q.side) < 2, `${q.id} turns by ${deg(q.h - P(q.from - 12).h)}`); assert.ok(Math.abs(deg(P(q.s + 40).h - q.h)) < 0.5); assert.ok(Math.abs(P(q.s).wr - 11) < 0.6); }
assert.ok(Math.abs(T.GAP.to - T.GAP.from - 100) < 0.5); assert.ok(P(T.GAP.from).y - P(T.GAP.from - 32).y > 0.5, 'the road rises to the edge'); for (let s = T.GAP.from - 200; s < T.GAP.to + 200; s += 10) assert.ok(Math.abs(P(s).k) < 1e-6, 'and nobody leaps in a bend');
// the bank round the spire: seventeen degrees, falling to the inside, and its low side over the plate
{ const i = Math.round((M.at.ring.s0 + M.at.ring.s1) / 2 / m.ds); assert.ok(m.CAM[i] < -0.29 && m.CAM[i] > -0.32); for (let s = M.at.in.s0; s < M.at.out.s1; s += 5) { const o = P(s); assert.ok(o.y - Math.abs(Math.sin(o.cam)) * (o.wl + 0.6) > 39.6, `the low edge at ${s | 0}`); } }
T.useMap('field', true); assert.deepEqual([T.SNAPS, T.GAP], [[], null]); T.useMap('tokyo'); assert.deepEqual([T.SNAPS, T.GAP], [[], null], 'no other map has any of it');
console.log('ok  joined to the game, listed nowhere, three right angles and one gap');
