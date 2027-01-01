// The boost of a machine of light as one gesture (render/burn.js): the breath, the lens in and out, the cells that empty, the last one that dies, and nothing of it for whoever wants calm.
import assert from 'node:assert/strict';
import { BURN, CELLS, createBurn, drawn, pushed, dying } from '../src/game/render/burn.js';
import { createVehicle } from '../src/game/render/vehicles.js'; import { LIVERIES } from '../src/game/config.js';
let n = 0; const check = (what, f) => { f(); n++; console.log(`ok  ${what}`); }, H = 1 / 60;
/** s seconds of it: on(t) = is he burning, tank as the rules empty it */
const ride = (s, { on = () => true, tank = 1, full = true, still = () => false } = {}) => { const S = { B: { boosting: false }, boost: tank, down: 0 }, b = createBurn(), out = []; b.step(S, H, full); for (let t = 0; t < s; t += H) { S.B.boosting = on(t) && S.boost > 0; if (S.B.boosting) S.boost = Math.max(0, S.boost - 0.34 * H); b.step(S, H, full, still(t)); out.push({ t, tank: S.boost, ...b.out }); } return out; };
check('a breath of 60 to 90 ms, then the lens is there in about a third of a second and gone again in about 0.6, without a jump', () => {
  assert.ok(BURN.draw >= 0.06 && BURN.draw <= 0.09 && drawn(BURN.draw) === 1 && pushed(BURN.draw) === 0); let top = 0, at = 0, most = 0; for (let t = 0; t < 1.3; t += 0.001) { const p = pushed(t); if (p > top) { top = p; at = t; } most = Math.max(most, Math.abs(pushed(t + 0.001) - p) / 0.001); }
  assert.ok(Math.abs(top - 1) < 1e-6 && Math.abs(at - 0.405) < 0.03 && most < 6 && pushed(1.03) === 0, `${top} ${at} ${most}`);
});
check('the lines dim and the cell glows first, then the light runs out of the heart to both wheels and the trail comes up', () => {
  const r = ride(1.5), dark = r.find((q) => q.draw > 0.8), at = (t) => r[Math.round(t / H)]; assert.ok(dark.lines < 0.6 && dark.flare > 1.6 && !dark.surge); assert.ok(at(0.2).pulse > 2 && at(0.35).front > 1 && at(0.35).front < 1.4, `${at(0.35).front}`); assert.ok(at(0.4).surge > 0.9 && at(1.4).wide > 0.9); assert.equal(r.filter((q) => q.fired).length, 1);
});
check('the cells go out one by one with the tank, come back one by one, and the last one catches once more before it dies', () => {
  const r = ride(4), dry = r.findIndex((q) => q.tank <= 0); for (const q of r.slice(0, dry)) assert.ok(Math.abs(q.cells - q.tank * CELLS) < 0.36); const end = r.slice(dry, dry + 40).map((q) => q.cells), low = end.findIndex((v) => v < 0.01); assert.ok(low > 0 && Math.max(...end.slice(low)) > 0.25 && end.at(-1) === 0, end.map((v) => v.toFixed(2)).join()); assert.equal(dying(1), 0);
  const S = { B: { boosting: false }, boost: 0, down: 0 }, b = createBurn(); b.step(S, H, true); S.boost = 1; let was = 0; for (let i = 0; i < 60; i++) { b.step(S, H, true); assert.ok(b.out.cells >= was && b.out.cells - was < 0.2); was = b.out.cells; } assert.equal(was, CELLS);
});
check('calm: no lens, no running light, and the cells still tell the tank. In a right angle the lens stays where it is', () => {
  for (const q of ride(2, { full: false })) assert.ok(!q.push && !q.draw && !q.pulse && !q.fired && q.flare < 1.35 && Math.abs(q.cells - q.tank * CELLS) < 0.2); for (const q of ride(1, { still: () => true })) assert.equal(q.push, 0); const late = ride(1, { still: (t) => t > 0.4 }); assert.ok(late.find((q) => q.t > 0.6).push === 0 && Math.max(...late.slice(1).map((q, i) => Math.abs(q.push - late[i].push))) < 0.13);
  assert.ok(ride(2, { on: (t) => t % 0.5 < 0.2 }).filter((q) => q.t > 1.15 && q.push > 0).length === 0, 'tapped again and again it pushes once');
});
check('both machines of light carry the five cells on both sides, and can be told how full they are', () => {
  for (const [k, q] of [['vektor', 1], ['vektor', 0.5], ['white', 1]]) { const v = createVehicle(k, LIVERIES[0], { q }), A = v.body.children[0].geometry.attributes.aS.array, P = v.body.children[0].geometry.attributes.position.array, got = new Set(); for (let i = 0; i < A.length; i++) { const f = A[i] - 14; if (f > 0.395 && f < 0.45) got.add(`${Math.floor((f - 0.395) * 100)}${Math.sign(P[i * 3])}`); } assert.equal(got.size, 2 * CELLS, `${k} ${q}: ${[...got]}`); assert.equal(v.mat.uniforms.uCell.value.x, CELLS); }
});
console.log(`\nburn: ${n} checks passed`);
