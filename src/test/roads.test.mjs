// The build works the roads out once and hands the game the answer (tools/roads.mjs). A map laid with it must be the map laid without it, to the last bit.
import assert from 'node:assert/strict';
import { buildMap } from '../src/game/track/build.js';
import { roads } from '../tools/roads.mjs';
const R = await roads();
for (const [id, file] of Object.entries({ tokyo: 'tokyo', kite: 'kitebay', suzuka: 'suzuka', pass: 'pass' })) {
  const def = (await import(`../src/game/track/${file}.js`)).default, b = Buffer.from(R[id].line, 'base64'), A = buildMap(def), B = buildMap(def, { lens: R[id].lens, line: new Float64Array(new Uint8Array(b).buffer) });
  assert.equal(A.id, id); assert.equal(R[id].lens.length, 1 + A.branches.length); assert.equal(b.length, A.LINE_N * 8);
  const plain = (v) => (typeof v === 'function' ? undefined : v), strip = (M) => Object.fromEntries(Object.entries(M).filter(([, v]) => plain(v) !== undefined));
  assert.deepStrictEqual(strip(B), strip(A)); console.log(`ok  ${A.name}: ${A.paths.length} roads and ${A.LINE_N} points of racing line, the same with and without the search`);
}
