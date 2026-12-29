// The four police cars, checked without a screen: they are as large as the real ones they are measured from, the rules know them at that size, and they cost no more than they may.
//   node test/cops.test.mjs     VERBOSE=1 prints the measurements
import assert from 'node:assert/strict';
import { createVehicle, SLOT } from '../src/game/render/vehicles.js';
import { COP_SHAPES } from '../src/game/render/police.js';
import { COPS } from '../src/game/render/cops/cops.js';
import { UNITS } from '../src/game/police.js';
import { SIZE } from '../src/game/busted.js';

const PAINT = { body: '#dfe2e6', stripe: '#08080b', trim: '#0e0e12', flake: 0 };
// length with whatever stands off the nose, width without mirrors, wheelbase: published (tools/review/FIGURES.md)
const REAL = { patrol: ['copPatrol', 4.895, 1.8, 2.85], swift: ['copSwift', 4.71, 1.895, 2.78], heavy: ['copHeavy', 5.24, 1.905, 3.055], elite: ['copElite', 4.63, 1.933, 2.723] };
function look(kind, q) {
  const v = createVehicle(kind, PAINT, { q, police: true }); let tris = 0, bad = 0, z0 = 9, z1 = -9, wide = 0; const slots = new Set(); v.root.updateMatrixWorld(true);
  v.root.traverse((m) => { if (!m.isMesh) return; const g = m.geometry, p = g.attributes.position; tris += (g.index ? g.index.count : p.count) / 3; for (const k of ['position', 'normal']) for (const x of g.attributes[k].array) if (!Number.isFinite(x)) bad++; });
  const g = v.body.children[0].geometry, p = g.attributes.position, s = Object.values(g.attributes).find((a) => a.itemSize === 1); for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); z0 = Math.min(z0, z); z1 = Math.max(z1, z); if (y < 0.75) wide = Math.max(wide, Math.abs(p.getX(i))); if (s) slots.add(Math.round(s.getX(i))); }
  return { v, tris, bad, long: z1 - z0, wide: wide * 2, base: Math.abs(v.wheels[2].hub.position.z - v.wheels[0].hub.position.z), slots };
}
let n = 0; const ok = (t) => { n++; console.log(`ok ${t}`); };
const SEEN = Object.fromEntries(Object.entries(REAL).map(([r, [k]]) => [r, { near: look(k, 0.5), far: look(k, 0.3) }]));
if (process.env.VERBOSE) for (const r in SEEN) for (const d of ['near', 'far']) { const o = SEEN[r][d]; console.log(r, d, o.tris, 'long', o.long.toFixed(3), 'wide', o.wide.toFixed(3), 'base', o.base.toFixed(3)); }

for (const [r, [, L, W, B]] of Object.entries(REAL)) for (const d of ['near', 'far']) { const o = SEEN[r][d]; assert.equal(o.bad, 0, `${r}: broken numbers`); assert.ok(Math.abs(o.long - L) < 0.05, `${r} ${d} is ${o.long} long`); assert.ok(Math.abs(o.wide - W) < 0.03, `${r} ${d} is ${o.wide} wide`); assert.ok(Math.abs(o.base - B) < 0.01, `${r} wheelbase ${o.base}`); }
ok('each is as long, as wide and stands on the same wheelbase as the real one, near and far');
for (const [r, [, L, W, B]] of Object.entries(REAL)) { const u = UNITS[r], [w, l] = SIZE[r]; assert.ok(Math.abs(u.l - L) < 0.02 && Math.abs(u.w - W) < 0.02 && Math.abs(u.wb - B) < 0.01, `${r}: the rules think it is another size`); assert.ok(w * 2 >= W && l * 2 >= L, `${r}: the lens would go through it`); }
ok('the rules and the closing scene know them at that size');
for (const r in SEEN) { const { near, far } = SEEN[r]; assert.ok(near.tris < 20500, `${r}: ${near.tris} triangles near`); assert.ok(far.tris < 13800 && far.tris < near.tris * 0.7, `${r}: ${far.tris} triangles far`); }
ok('what they cost near and far has a ceiling');
if (SEEN.patrol.near.slots.size) { for (const r in SEEN) for (const d of ['near', 'far']) for (const s of [SLOT.TAIL, SLOT.HEAD, SLOT.RED, SLOT.BLUE]) assert.ok(SEEN[r][d].slots.has(s), `${r} ${d} has no lamp ${s}`); ok('every lamp is there from far away too'); }
assert.deepEqual(COP_SHAPES.map((a) => a[0]).sort(), [...Object.keys(COPS), ...Object.keys(COPS)].sort()); assert.ok(COP_SHAPES.every((a) => a[2] === true)); ok('all of them are ordered before they are needed');
console.log(`cops: ${n} checks passed`);
