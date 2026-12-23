// The closing pictures: wherever a drive ends, the camera stands on the road. node test/shots.test.mjs
import assert from 'node:assert/strict';
const T = await import('../src/game/track/circuit.js'), { roomFor, onRoad } = await import('../src/game/render/shots.js'), o = {};
let looked = 0, wide = 0; const FAR = 9.4 * 1.1;
for (const m of ['tokyo', 'kite', 'pass', 'suzuka']) { T.useMap(m); T.paths.forEach((p, pi) => { for (let s = 20; s < p.L - 20; s += 15) for (const front of [false, true]) for (const x of front ? [0.8, 2] : [-2.4, 2.4]) {
  T.sample(p, s, o); const h = o.h, P = { x: o.x + Math.cos(h) * x, z: o.z + Math.sin(h) * x }, a = roomFor(p, s, P, h, FAR, front); looked++; if (Math.abs(a) > 0.9) wide++;
  for (const e of [1, 0.87, 0.74]) for (const f of [0.35, 0.7, 1]) { const az = h + (front ? 0 : Math.PI) + a * e; assert.ok(onRoad(p, s, P.x + Math.sin(az) * FAR * f, P.z - Math.cos(az) * FAR * f), `${m}, road ${pi} at ${s} m: ${front ? 'stopped' : 'wrecked'} at ${x}, ${a} round`); }
} }); }
assert.ok(wide > looked * 0.2, 'where the road is wide it still stands wide');
console.log(`shots: ok, ${looked} places on four maps, ${wide} of them with the wide shot`);
