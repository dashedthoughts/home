// The Tokyo landmarks: node test/marks.test.mjs
import assert from 'node:assert/strict';
import * as T from '../src/game/track/circuit.js';
T.useMap('tokyo');
const { plan } = await import('../src/game/render/tokyo/plan.js');
let bad = 0; const check = (name, fn) => { try { fn(); console.log('ok', name); } catch (e) { bad++; console.log('FAILED', name, '\n   ', e.message.split('\n')[0]); } };

const { tower, bridge, crossing } = T.SCENE, live = [[tower.x, tower.z], [(bridge.towers[0].x + bridge.towers[1].x) / 2, (bridge.towers[0].z + bridge.towers[1].z) / 2], [T.LOOKOUT.x, T.LOOKOUT.z], [crossing.x, crossing.z]];
check('the far shore, the wheel and the port follow the map when it is turned, moved or mirrored', () => {
  const base = plan(live), wheel = base.at(1168, -222);
  for (const [name, f, turn] of [['mirrored', (x, z) => [x, -z], (h) => Math.PI - h], ['shifted', (x, z) => [x + 300, z - 80], (h) => h], ['turned', (x, z) => [-z, x], (h) => h + Math.PI / 2]]) {
    const P = plan(live.map((p) => f(...p))), [x, z] = P.at(1168, -222), want = f(...wheel), h = P.h(0.7), w = turn(base.h(0.7));
    assert.ok(Math.hypot(x - want[0], z - want[1]) < 5, `${name}: the wheel is ${Math.hypot(x - want[0], z - want[1]).toFixed(0)} m out`); assert.ok(Math.hypot(Math.sin(h) - Math.sin(w), Math.cos(h) - Math.cos(w)) < 0.02, `${name}: headings`);
    const m = P.stand(1000, -600).elements, q = [m[0] * 1050 + m[8] * -640 + m[12], m[2] * 1050 + m[10] * -640 + m[14]], c = P.at(1000, -600), e0 = P.at(1050, -640), k = Math.hypot(50, 40) / Math.hypot(e0[0] - c[0], e0[1] - c[1]), e = [c[0] + (e0[0] - c[0]) * k, c[1] + (e0[1] - c[1]) * k]; /* the map may be drawn a little larger, a group keeps its size */ assert.ok(Math.hypot(q[0] - e[0], q[1] - e[1]) < 0.5, `${name}: groups stand where points do`);
  }
});
check('the wheel and the far tower stand clear of every road on this map', () => {
  const P = plan(), o = {}; for (const [n, x, z, r] of [['wheel', 1168, -222, 40], ['far tower', 2560, 560, 40]]) { const [X, Z] = P.at(x, z); for (const p of T.paths) for (let s = 0; s < p.L; s += 8) { T.sample(p, s, o); assert.ok(Math.hypot(o.x - X, o.z - Z) > r + o.wl, `${n} on ${s}`); } }
});
console.log(bad ? `marks: ${bad} FAILED` : 'marks: all passed'); process.exit(bad ? 1 : 0);
