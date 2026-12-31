// Customise (src/game/custom.js, render/fit.js): what is saved, what it does to a paint, what is locked, and that every part stands on the car it is made for.
//   node test/custom.test.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CARS, LIVERIES, DEFAULT_CONFIG, paintFor } from '../src/game/config.js';
import { FIT, LISTS, REARS, PLATED, cleanFit, fits, fitted, plateOf, helmetOf } from '../src/game/custom.js';
import { HELMETS } from '../src/game/render/helmet.js';
import { carForm, Mesh, SLOT, helmetShape } from '../src/game/render/vehicles.js';
import { createFit, letters } from '../src/game/render/fit.js';

let n = 0, failed = 0; const check = (name, f) => { try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', e.message); } };
const base = (o) => ({ ...DEFAULT_CONFIG, ...o }), COLOUR = /^#[0-9a-f]{6}$/i;

check('as built changes nothing: the same paint as before there was anything to pick', () => { for (const car in CARS) { assert.equal(fitted(FIT, car, CARS[car].bike), null); const p = paintFor(base({ car })), q = paintFor(base({ car, fit: undefined })); assert.deepEqual(p, q); for (const k of ['rear', 'lamps', 'seat', 'plate', 'rim']) assert.equal(p[k], CARS[car].works?.[k]); } }); // works = the paint a machine leaves the factory in
check('every list begins with as built, has names, colours that are colours, and locks that a feat opens and that say how', () => { const feats = new Set(LIVERIES.map((l) => l.lock).filter(Boolean)); for (const [k, list] of Object.entries(LISTS)) { assert.equal(list[0].id, ''); assert.equal(new Set(list.map((o) => o.id)).size, list.length); for (const o of list) { assert.ok(o.name, k); if (o.color) assert.match(o.color, COLOUR); if (o.lock) { assert.ok(feats.has(o.lock), `${o.name}: nothing opens ${o.lock}`); assert.equal(o.how, LIVERIES.find((l) => l.lock === o.lock).how); } } } });
check('what is saved is cleaned: unknown things are as built, a plate has seven letters at most', () => { assert.deepEqual(cleanFit(null), FIT); assert.deepEqual(cleanFit({ rim: 'plutonium', plate: 'a<b>c déf-123456' }), { ...FIT, plate: 'ABCDF-1' }); assert.equal(plateOf('  '), ''); assert.equal(cleanFit({ rim: 'gold' }).rim, 'gold'); for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-') assert.ok(letters.includes(c), `no stroke for ${c}`); });
check('a choice reaches the paint, over the livery, and only where it fits', () => {
  const fit = { rim: 'black', brake: 'yellow', rear: 'wing', lamps: 'smoked', plate: 'ABC', plateBy: 'black', helmet: 'yoru', seat: 'tan' }, p = paintFor(base({ car: 'wedge', wrap: 'namiura', fit })); assert.equal(p.rim, '#121317'); assert.equal(p.caliper, '#f2c200'); assert.equal(p.rear, 'wing'); assert.equal(p.plate.text, 'ABC'); assert.ok(p.seat && p.lamps && p.wrap);
  const b = paintFor(base({ car: 'veleno', fit })); assert.ok(b.lamps); for (const k of ['rim', 'caliper', 'rear', 'plate', 'seat']) assert.equal(b[k], undefined, k); assert.equal(helmetOf({ fit }, true), 'yoru'); assert.equal(helmetOf({ fit }, false), ''); assert.equal(paintFor(base({ car: 'yoru', fit })).rear, undefined); assert.equal(paintFor(base({ car: 'yoru', livery: 'white', fit })).rim, undefined);
});
check('every helmet on the list can be made', () => { for (const h of LISTS.helmet) { if (h.id) assert.ok(HELMETS.includes(h.id), h.id); const g = helmetShape('veleno', h.id); assert.ok(g.attributes.position.count > 200); g.computeBoundingSphere(); assert.ok(g.boundingSphere.radius < 0.3, `${h.id || 'own'} ${g.boundingSphere.radius}`); } assert.ok(helmetShape('vektor', '').index.count > 200); });
const mat = { uniforms: { uCol: { value: Array.from({ length: 16 }, () => new THREE.Color()) }, uMt: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) } } }, box = (g) => { g.computeBoundingBox(); return g.boundingBox; };
for (const car of PLATED) check(`${car}: plate and tail stand on the body`, () => {
  const { G } = carForm(car, 1, false), body = new THREE.Group(); body.add(new THREE.Mesh(G.body, mat)); const fit = createFit({ kind: car, G, mat, body, Mesh, SLOT, material: () => ({ uniforms: {}, dispose() {} }) }), whole = box(G.body), end = whole.max.z;
  fit.set({ plate: { text: 'WQJ-789', color: '#ffffff', ink: '#000000' } }); assert.equal(body.children.length, 2); const p = box(body.children[1].geometry); assert.ok(p.max.z > end - 0.5 && p.max.z < end + 0.05, `the plate ends at ${p.max.z.toFixed(3)}, the car at ${end.toFixed(3)}`); assert.ok(p.max.x - p.min.x < 0.5 && p.min.y > 0.25);
  { const P = G.body.attributes.position, A = G.body.attributes.aS; for (let i = 0; i < P.count; i++) if (A.getX(i) >= 1 && Math.abs(P.getX(i)) < p.max.x - 0.0015 && P.getY(i) > p.min.y + 0.0015 && P.getY(i) < p.max.y - 0.0015) assert.ok(P.getZ(i) < p.max.z, `the car's own plate stands in front of it, by ${(P.getZ(i) - p.max.z).toFixed(3)}`); }
  for (const r of REARS) if (r.for?.includes(car)) { fit.set({ rear: r.id }); assert.equal(body.children.length, 2); const g = body.children[1].geometry, b = box(g); for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v)); assert.ok(b.max.z < end + 0.12 && b.max.x < whole.max.x && b.min.y > 0.6 && b.max.y < whole.max.y + 0.12, `${r.id}: ${JSON.stringify(b)}`); assert.ok(b.max.y > 0.8); }
  fit.set({}); assert.equal(body.children.length, 1); fit.dispose();
});
check('what fits is said the same way everywhere', () => { for (const car in CARS) { const bike = !!CARS[car].bike; assert.equal(fits('helmet', car, bike), bike); assert.equal(fits('plate', car, bike), PLATED.includes(car)); assert.ok(fits('lamps', car, bike)); } });
console.log(failed ? `${failed} FAILED` : `${n} passed`); process.exitCode = failed ? 1 : 0;
