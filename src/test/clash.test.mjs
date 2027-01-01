// The race of light: the others are solid. Nobody rides through anybody, in either light, on either map (light-race.js, apart)
import assert from 'node:assert/strict';
import { race, grid, STEP } from './light-ride.mjs';
const [only] = process.argv.slice(2);
/** metres one stands in the other. Two who meet are at most one step of their closing speed into each other (12 metres a second in a 120th: 10 cm) before they are parted */
const inside = (a, b) => Math.min((a.l + b.l) / 2 - Math.abs(a.d - b.d), (a.w + b.w) / 2 - Math.abs(a.x - b.x));
for (const [map, hard, seed] of [['tokyo', false, 2], ['field', false, 5], ['tokyo', true, 3], ['field', true, 7]]) { if (only && only !== map) continue;
  const run = []; let deep = 0, deep2 = 0; const { S, events } = race({ map, hard, keys: !hard, seed, each: (S) => { if (S.count > 0 || S.down) return; const A = [{ d: S.d, x: S.x, w: S.car.w, l: S.car.l }, ...S.rivals.filter((r) => !r.gone)]; A.forEach((a, i) => A.slice(i + 1).forEach((b, j) => { const key = i * 8 + j, o = inside(a, b); run[key] = o > 0.05 ? (run[key] || 0) + 1 : 0; if (run[key] < 0.05 / STEP) return; /* an overlap is one when it stands for three pictures, 0.05 s: a brush that is undone at once nobody sees */ if (i) deep2 = Math.max(deep2, o); else deep = Math.max(deep, o); })); } });
  assert.ok(deep < 0.1 && deep2 < 0.1, `${map} ${hard}: you ${deep.toFixed(2)} m in somebody, they ${deep2.toFixed(2)} m in each other`); assert.ok(S.done || S.reason === 'out'); assert.ok(events.some((e) => e.type === 'clash'), 'and it is felt'); console.log(`ok ${map}${hard ? ', hard light' : ''}: ${events.filter((e) => e.type === 'clash').length} knocks, nobody in anybody`);
}
// ridden into from behind: you are stopped at his tail, he gets the push, and nobody breaks
for (let i = 0; i < 5; i++) { const { sim, S, events } = grid({ map: 'tokyo', seed: 3 }); while (S.count > 0) sim.step(STEP); for (let k = 0; k < 240; k++) { sim.input.up = true; sim.step(STEP); }
  const R = S.rivals[i]; for (const q of S.rivals) if (q !== R) q.d += 900; S.d = 300; R.d = 305; S.x = R.x = R.tx = 0; S.B.phi = S.B.beta = S.B.r = 0; S.B.V = 60; R.V = 40; let v = 0, hit = null; for (let k = 0; k < 120 && !hit; k++) { v = S.B.V; sim.step(STEP); hit = events.find((e) => e.type === 'clash'); }
  assert.ok(hit?.rear && hit.ahead && hit.idx === i, R.name); assert.ok(S.B.V < v - 6 && R.V > 46 && R.d > S.d && !S.down, `${R.name}: ${v} > ${S.B.V}, he ${R.V}`); }
console.log('ok from behind: stopped at his tail, all five');
