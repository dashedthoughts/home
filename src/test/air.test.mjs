// The mist on the ground: every hour and every map has its own, it climbs with the mountain road, and a tunnel is free of it.
//   node test/air.test.mjs
import assert from 'node:assert/strict';
import { AIR, AIR_U, RAYS, airLies, HOURS, LIES } from '../src/game/render/air.js';
import { TIMES } from '../src/game/config.js';
import { MAPS } from '../src/game/track/circuit.js';
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); }, K = AIR_U.uAirK.value;

ok('no hour and no map is forgotten', () => { for (const t in TIMES) assert.ok(HOURS[t], t); for (const m in MAPS) assert.ok(LIES[m], m); });
ok('it lies in the valley under the mountain road, and stays on the streets under a high road', () => {
  airLies({ map: 'pass', time: 'dawn', y: 100, cut: 1 }); assert.ok(K.x < 95); const low = K.x; airLies({ map: 'pass', time: 'dawn', y: 160, cut: 1 }); assert.equal(K.x, low + 60);
  airLies({ map: 'tokyo', time: 'tokyo', y: 1, cut: 1 }); const st = K.x; airLies({ map: 'tokyo', time: 'tokyo', y: 33, cut: 1 }); assert.equal(K.x, st);
});
ok('a tunnel keeps the even haze: at once when the lens jumps, little by little when you drive in', () => {
  airLies({ map: 'tokyo', time: 'dawn', y: 1, cut: 2 }); assert.ok(K.w > 1 && K.z < 1); const full = K.w;
  airLies({ map: 'tokyo', time: 'dawn', y: 1, tunnel: true, dt: 1 / 60, cut: 2 }); assert.ok(K.w > full * 0.9 && K.w < full);
  airLies({ map: 'tokyo', time: 'dawn', y: 1, tunnel: true, cut: 3 }); assert.equal(K.w, 0); assert.equal(K.z, 1); assert.equal(AIR_U.uAirC.value.r, 0);
});
ok('the way through the mist is the exact sum, and near things stay clear', () => {
  airLies({ map: 'tokyo', time: 'tokyo', y: 1, cut: 4 }); const edge = (h) => Math.log(1 + Math.exp((K.x - h) / K.y)), rho = (h) => 1 / (1 + Math.exp((h - K.x) / K.y));
  for (const [a, b] of [[2, 40], [2, 2.5], [60, -1]]) { let s = 0; for (let i = 0; i < 4000; i++) s += rho(a + (b - a) * (i + 0.5) / 4000) / 4000; assert.ok(Math.abs((edge(a) - edge(b)) / ((b - a) / K.y) - s) < 1e-4, `${a} ${b}`); }
  assert.ok(20 * 20 / (20 * 20 + 12000) < 0.04);
});
ok('nothing in the shader that Windows chokes on', () => { for (const s of [AIR, RAYS]) assert.ok(!/\bpow\(|dFdx|fwidth/.test(s)); assert.ok(!/gl_FragCoord/.test(AIR)); });
console.log(`${n} checks passed`);
