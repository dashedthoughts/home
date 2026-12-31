// VEKTOR FIELD, the skeleton: the lap closes, stays clear of itself and keeps what the plan promises
import assert from 'node:assert/strict';
import { buildMap } from '../src/game/track/build.js';
import def from '../src/game/track/field.js';
const M = buildMap(def), m = M.main, of = (d) => [...Array(m.n).keys()].filter((i) => m.D[i] === d), ring = of('ring'), across = ring.reduce((a, i) => [Math.min(a[0], m.X[i]), Math.max(a[1], m.X[i])], [1e9, -1e9]);
assert.ok(m.L > 6300 && m.L < 6900, `a lap of ${m.L | 0} m`); assert.ok(Math.abs(across[1] - 170) < 3, `the spire stands ${(across[1] - 170).toFixed(1)} m off the axis`);
for (const d of Object.keys(def.DISTRICTS)) assert.ok(of(d).length * m.ds > 200, `${d} is there`);
for (let i = 0; i < m.n; i += 4) for (let j = i + 60; j < m.n - Math.max(0, 60 - i); j += 4) assert.ok(Math.hypot(m.X[i] - m.X[j], m.Z[i] - m.Z[j]) > 80, `the road comes too near itself: ${m.D[i]}, ${m.D[j]}`);
let steep = 0; for (let i = 0; i < m.n; i++) steep = Math.max(steep, Math.abs(m.Y[i + 1] - m.Y[i]) / m.ds); assert.ok(steep < 0.12, `never steeper than 12 in 100: ${steep.toFixed(3)}`);
console.log(`ok  VEKTOR FIELD: ${m.L | 0} m, eight places, bridge ${(M.at.bridge.s1 - M.at.bridge.s0) | 0} m, steepest ${(steep * 100).toFixed(1)} in 100`);
