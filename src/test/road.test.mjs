// The cars on the road, checked without a screen: each is as large as the real one it is measured from, the rules hit it at that size, every coat of paint is a colour, and they cost no more than they may.
//   node test/road.test.mjs     VERBOSE=1 prints the measurements
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SLOT } from '../src/game/render/vehicles.js';
import { buildRoad, ROAD_SPECS, ROAD_LOOKS } from '../src/game/render/road/index.js';
import { createFleet, coatOf } from '../src/game/render/road/fleet.js';
import { pack, unpack } from '../src/game/render/crate.js';
import { ROAD, lookOf, sizeOf } from '../src/game/road.js';
import { SIZES, createSim } from '../src/game/sim.js';

let n = 0; const ok = (t) => { n++; console.log(`ok ${t}`); };
// length, width without mirrors (of the lorry: its box, which starts at 0.95 m), height without an aerial or a lantern (the lorry's box again), wheelbase, size of the tyre: published (tools/review/FIGURES.md)
const REAL = { cab: [4.4, 1.695, 1.75, 2.75, 0.63], box: [4.695, 1.695, 1.98, 2.57, 0.68], hybrid: [4.48, 1.745, 1.49, 2.7, 0.635], saloon: [4.91, 1.84, 1.445, 2.825, 0.69],
  lounge: [4.915, 1.85, 1.88, 3.0, 0.692], compact: [3.885, 1.695, 1.5, 2.51, 0.6], kei: [3.395, 1.475, 1.815, 2.43, 0.554], roadster: [3.915, 1.735, 1.235, 2.31, 0.601],
  tray: [3.395, 1.475, 1.765, 1.905, 0.542], lorry: [6.47, 2.2, 3.38, 3.4, 0.744], bus: [10.43, 2.485, 3.04, 5.3, 0.956] };
const look = (id, level) => {
  const g = buildRoad(id, level), p = g.body.attributes.position, s = g.body.attributes.aS, o = { g, tris: g.body.index.count / 3, bytes: 0, bad: 0, z0: 9, z1: -9, wide: 0, high: 0, low: 9, slots: new Set() }, wheel = [9, -9];
  for (const k in g.body.attributes) { const a = g.body.attributes[k].array; o.bytes += a.byteLength; for (const x of a) if (!Number.isFinite(x)) o.bad++; } o.bytes += g.body.index.array.byteLength;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.round(s.getX(i) - 0.2); o.slots.add(k); o.z0 = Math.min(o.z0, z); o.z1 = Math.max(o.z1, z); o.low = Math.min(o.low, y); if (y < (id === 'lorry' ? 1.2 : 0.8)) o.wide = Math.max(o.wide, Math.abs(x)); if (id === 'lorry' ? k === SLOT.STRIPE || k === SLOT.METAL : (k === SLOT.PAINT || k === SLOT.CLOTH) && Math.abs(x) < 0.5 && Math.abs(z) < (id === 'bus' ? 3 : 1)) o.high = Math.max(o.high, y); if (y < 0.02) { wheel[0] = Math.min(wheel[0], z); wheel[1] = Math.max(wheel[1], z); } }
  o.long = o.z1 - o.z0; o.wide *= 2; o.foot = wheel; return o;
};
const SEEN = Object.fromEntries(Object.keys(ROAD_SPECS).map((id) => [id, { near: look(id, 'near'), far: look(id, 'far') }])), near = (a, b, by) => Math.abs(a - b) <= b * by;
if (process.env.VERBOSE) for (const id in SEEN) for (const d of ['near', 'far']) { const o = SEEN[id][d]; console.log(id, d, o.tris, `${(o.bytes / 1e6).toFixed(2)} MB`, 'long', o.long.toFixed(3), 'wide', o.wide.toFixed(3), 'high', o.high.toFixed(3), 'foot', o.foot.map((z) => z.toFixed(2)).join()); }

assert.deepEqual(Object.keys(SEEN).sort(), Object.keys(REAL).sort()); assert.deepEqual(Object.keys(SEEN).sort(), Object.keys(ROAD).sort());
for (const id in REAL) for (const d of ['near', 'far']) { const o = SEEN[id][d], [L, W, H, B, T] = REAL[id], S = ROAD_SPECS[id]; assert.equal(o.bad, 0, `${id}: broken numbers`); assert.ok(near(o.long, L, 0.02), `${id} ${d} is ${o.long} long`); assert.ok(near(o.wide, W, 0.02), `${id} ${d} is ${o.wide} wide`); assert.ok(near(o.high, H, 0.02), `${id} ${d} is ${o.high} high`); assert.ok(near(S.zr - S.zf, B, 0.005), `${id} stands on ${S.zr - S.zf}`); assert.ok(near(S.wr * 2, T, 0.02), `${id} has wheels of ${S.wr * 2}`); assert.ok(Math.abs(o.low) < 0.01, `${id} ${d} does not stand on the road: ${o.low}`); }
ok('each is within two in a hundred of the real one: long, wide, high, its wheelbase and its wheels, near and far');

for (const id in ROAD) { const [w, l, mass] = ROAD[id].size, [L, W, H] = REAL[id]; assert.ok(near(w, W, 0.005) && near(l, L, 0.005) && near(ROAD[id].high, H, 0.005), `${id}: the rules think it is another size`); assert.ok(mass > 0.5 && mass < 7); assert.equal(sizeOf(id), ROAD[id].size); }
for (const kind of ['sedan', 'hatch', 'van', 'truck']) for (let id = 1; id < 40; id++) { const k = lookOf(kind, id); assert.equal(ROAD[k].kind, kind); assert.equal(k, lookOf(kind, id)); }
{ const sim = createSim({ config: { mode: 'free', car: 'wedge', map: 'tokyo' } }), many = new Set(); sim.setMode?.('play'); sim.input.up = true; for (let i = 0; i < 60 * 40; i++) { sim.step(1 / 60); for (const c of sim.S.cars) { const z = sizeOf(c.look) || SIZES[c.look] || SIZES[c.kind]; assert.ok(c.w === z[0] && c.l === z[1] && c.mass === z[2], `a ${c.look || c.kind} of ${c.w} by ${c.l}`); many.add(c.look || c.kind); } } assert.ok(many.size >= 3, [...many].join()); }
ok('the rules hit every car on the road at the size it is drawn');

for (const id in ROAD_SPECS) { const L = ROAD_LOOKS[id]; assert.equal(L.paint.length, 6, id); for (const k in L.own) assert.ok(SLOT[k] !== undefined, k); }
for (const c of [...Object.keys(ROAD).map((k) => ({ kind: ROAD[k].kind, look: k })), { kind: 'truck' }, { kind: 'truck', look: 'bus' }, { kind: 'sedan' }, { kind: 'hatch' }, { kind: 'van' }]) for (let p = 0; p < 6; p++) assert.match(coatOf({ ...c, paint: p }), /^#[0-9a-f]{6}$/, `${c.look || c.kind} ${p}`);
ok('every coat of paint they can wear is a colour');

let all = 0, light = 0; for (const id in SEEN) { const { near: a, far: b } = SEEN[id]; assert.ok(a.tris < 17500, `${id}: ${a.tris} triangles near`); assert.ok(b.tris < 6000 && b.tris < a.tris * 0.4, `${id}: ${b.tris} triangles far`); all += a.bytes + b.bytes; light += b.tris; for (const s of [SLOT.PAINT, SLOT.TAIL, SLOT.HEAD, SLOT.LENS, SLOT.LINE, SLOT.RED]) for (const d of ['near', 'far']) assert.ok(SEEN[id][d].slots.has(s), `${id} ${d} has no slot ${s}`); }
assert.ok(all < 1.9e6 * Object.keys(SEEN).length, `${(all / 1e6).toFixed(1)} MB of shapes`); ok(`what they cost has a ceiling: ${(all / 1e6).toFixed(1)} MB for all of them, and every lamp, window and plate is there from far away too`);

{ // the way they come into the world: everything is there after the builders have run, one material for near and far, and nobody is ever without a body
  const made = [], later = [], F = createFleet({ many: 20, add: (o) => made.push(o), later, sliced: (w) => () => { while (!w.next().done); return true; } }); for (const f of later) assert.equal(f(), true);
  assert.equal(made.length, Object.keys(ROAD_SPECS).length * 2); assert.ok(made.every((m) => m.isInstancedMesh && m.name === 'traffic' && m.geometry.attributes.aI && m.count === 0)); assert.equal(new Set(made.map((m) => m.material)).size, Object.keys(ROAD_SPECS).length);
  for (const c of [{ kind: 'sedan' }, { kind: 'sedan', look: 'cab' }, { kind: 'hatch', look: 'hybrid' }, { kind: 'van', look: 'box' }, { kind: 'truck' }, { kind: 'truck', look: 'bus' }]) for (const gap of [400, 60, 35, 20, 0, -8, -30, -35, -60, 35]) { const f = F.of(c, gap); assert.ok(f?.im && f.aI && f.g.H > 1 && f.g.L > 3 && f.g.W > 0.7 && f.g.lamps.head.length && f.g.lamps.tail.length, `${c.look || c.kind} at ${gap}`); }
  const c = { kind: 'van', look: 'box' }, a = F.of(c, 60), b = F.of(c, 20); assert.notEqual(a, b); assert.equal(F.of(c, 36), b, 'it must not flicker between the two'); assert.equal(F.of(c, 41), a); assert.equal(F.of(c, 36), a);
  const g = buildRoad('hybrid', 'far'), w = unpack(structuredClone(pack(g))); assert.deepEqual(w.body.attributes.position.array, g.body.attributes.position.array); assert.ok(w.body instanceof THREE.BufferGeometry && w.L === g.L && w.H === g.H);
}
ok('near or far, everybody has a body and one paint for both, and the workshop sends it over whole');
console.log(`road: ${n} checks passed`);
