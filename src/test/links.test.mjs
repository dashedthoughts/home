// REDLINE: the boards over the roads between the maps, read off the real drawing: which cell each board shows, which way its arrow leans,
// who can read it, and whether that is the side the road leaves on.   node test/links.test.mjs
import assert from 'node:assert/strict';
import * as T from '../src/game/track/circuit.js';

// a canvas that remembers what was drawn in which cell
const cells = []; let org = null;
const pen = { save() {}, restore() {}, scale() {}, beginPath() {}, clip() {}, fill() {}, moveTo() {}, lineTo() {}, fillRect() {}, strokeRect() {}, rect(x, y, w, h) { org.w = w; org.h = h; }, translate(x, y) { if (!org || org.w) cells.push(org = { x, y, lean: 0, words: [], done: 0 }); }, rotate(a) { org.lean = a; }, measureText: () => ({ width: 10 }), fillText(t) { org.words.push(t); } };
const reset = pen.translate; pen.translate = (x, y) => { if (org && org.w && !org.done && x === 44) { org.done = 1; return; } reset(x, y); };
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => pen }), fonts: null };
const { buildLinks } = await import('../src/game/render/links.js'), { structBatch } = await import('../src/game/render/batch.js');

let n = 0;
for (const id of Object.keys(T.MAPS)) {
  T.useMap(id, false); T.openLinks(true); cells.length = 0; org = null; let boards = null;
  const S = structBatch(); for (const _ of buildLinks({ S, add() {}, addBatch: (b) => { boards ||= b; }, ground: () => 99 })) ;
  const G = boards.meshes({}).map((m) => m.geometry.attributes), list = []; // every board with an arrow: where it hangs, who reads it, how it leans
  for (const a of G) for (let i = 0; i < a.position.count; i += 4) {
    const P = (k, q) => [a.position.getX(i + q), a.position.getY(i + q), a.position.getZ(i + q)][k], u = a.uv.getX(i) * 1024, v = (1 - a.uv.getY(i + 2)) * 512, c = cells.find((q) => u >= q.x && u < q.x + q.w && v >= q.y && v < q.y + q.h); assert.ok(c, 'a board that shows nothing');
    if (c.lean) list.push({ x: (P(0, 0) + P(0, 2)) / 2, z: (P(2, 0) + P(2, 2)) / 2, nx: a.normal.getX(i), nz: a.normal.getZ(i), lean: c.lean, words: c.words });
  }
  for (const flip of [false, true]) {
    T.useMap(id, flip); for (const w of T.ways.filter((q) => q.link && q.s0 === q.s0)) {
      const place = T.getMap(w.link.to).place, seen = list.filter((b) => { // what somebody can read on the way there, in the 110 m before it
        for (let g = 40; g <= 110; g += 2) { const p = T.sample(T.main, T.wrap(w.s0 - g), {}); if (Math.hypot(b.x - p.x, b.z - p.z) < 16 && b.nx * Math.sin(p.h) - b.nz * Math.cos(p.h) < -0.9) return true; } return false; });
      assert.equal(seen.length, 1, `${id} ${flip ? 'against the lap' : 'with it'}: ${seen.length} boards before the way to ${w.link.to}`);
      assert.ok(seen[0].words.includes(place.name), `${id}: it says ${seen[0].words}`); assert.equal(Math.sign(seen[0].lean), w.side, `${id} ${flip ? 'against the lap' : 'with it'}: the arrow to ${w.link.to} points the wrong way`);
      assert.equal(Math.sign(w.o0), w.side); n++;
    }
  }
}
assert.equal(n, 20); console.log(`ok ${n} boards over ${n} exits, both ways round: every arrow points to the side its road is on`);
