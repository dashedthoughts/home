// What must hold about handing a city to the graphics card (render/dock.js, warm.js, plain.js), without a card: a make-believe renderer takes the
// shaders and the bytes, and is as slow with its shaders as the test wants.   node test/dock.test.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PIECE, SMALL, soon, pieces, matsOf, texturesOf } from '../src/game/render/dock.js';
import { createWarm } from '../src/game/render/warm.js';

const say = (t) => console.log('ok  ' + t), E = { x: 0, z: 0, dx: 0, dz: -1 };
// ---- how soon, and in which pieces
assert.ok(soon(0, -100, 10, E) < soon(0, -300, 10, E)); assert.equal(soon(0, -100, 10, E), 90); assert.ok(soon(0, 100, 10, E) > soon(0, -150, 10, E)); assert.equal(soon(0, 5, 20, E), 0); say('near before far, ahead before behind, and what you stand in at once');
for (const n of [1, 1000, 65536, 65537, 900001]) { const l = [...pieces(n, 4)]; assert.equal(l.reduce((a, [i, k]) => (assert.equal(i, a), a + k), 0), n); assert.ok(l.every(([, k]) => k * 4 <= PIECE)); } say('pieces leave nothing out, never overlap and are never too big');
const real = new THREE.MeshBasicMaterial(), other = new THREE.MeshBasicMaterial(), dressed = new THREE.Mesh(new THREE.BufferGeometry(), other); dressed.userData.real = real; assert.deepEqual(matsOf(dressed), [real]); assert.deepEqual(texturesOf(real), []); say('what a thing is made of, whatever stands in for it');

// ---- the make-believe card
globalThis.WebGL2RenderingContext ||= class {}; WebGL2RenderingContext.prototype.bufferData = function () {};
function card() {
  const props = new WeakMap(), log = { built: [], bytes: 0, most: 0 }, done = new Set(); let all = false, bound = 0;
  const gl = { ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, ARRAY_BUFFER_BINDING: 3, ELEMENT_ARRAY_BUFFER_BINDING: 4, COPY_WRITE_BUFFER: 5, getParameter: () => ({ n: ++bound }), bindBuffer() {}, bufferSubData(w, at, a, i, n) { log.bytes += n * a.BYTES_PER_ELEMENT; log.most = Math.max(log.most, n * a.BYTES_PER_ELEMENT); } }, have = new WeakSet();
  return { log, finish: (m) => (m ? done.add(m) : (all = true)), getContext: () => gl, getRenderTarget: () => null, setRenderTarget() {}, initTexture() {}, properties: { get: (m) => { if (!props.has(m)) props.set(m, {}); return props.get(m); } },
    compile(s) { s.traverse((o) => { const m = o.material, p = this.properties.get(m); if (!p.currentProgram) { log.built.push(m); p.currentProgram = { program: {}, isReady: () => all || done.has(m) || !!m.isShaderMaterial, getUniforms() {}, getAttributes() {} }; } }); },
    render(stage) { for (const o of stage.children) for (const a of [...Object.values(o.geometry.attributes), o.geometry.index].filter(Boolean)) if (!have.has(a)) { have.add(a); (Object.hasOwn(gl, 'bufferData') ? gl.bufferData : () => {})(1, a.array, 0); } } };
}
const block = (z, m, n = 40000) => { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3).map((_, i) => (i % 3 === 1 ? i % 7 : 0)); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.slice(), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); const o = new THREE.Mesh(g, m); o.position.z = z; return o; };
const town = (R, l) => { const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(60, 1.7, 0.1, 4000); s.add(c, ...l); s.updateMatrixWorld(); c.updateMatrixWorld(); return createWarm(R, s, c); }, solid = () => new THREE.MeshBasicMaterial();
{ const R = card(), m = solid(), near = block(-60, m), far = block(-900, m), behind = block(500, m), W = town(R, [far, behind, near]); R.finish(); W.view(); while (!W.more(false)); assert.deepEqual([near, far, behind].map((o) => o.layers.mask), [0, 0, 0]); W.at(0, 0, 0, -1, false);
  let n = 0, seen = []; for (let b = 0; !W.ship(9e5, Infinity) || n < 1; n++) { assert.ok(R.log.bytes - b <= 9e5 + PIECE, 'a frame takes what it was given'); b = R.log.bytes; for (const o of [near, far, behind]) if (o.layers.mask && !seen.includes(o)) seen.push(o); assert.ok(n < 60); } for (const o of [near, far, behind]) if (o.layers.mask && !seen.includes(o)) seen.push(o);
  assert.deepEqual(seen, [near, far, behind]); assert.ok(R.log.most <= PIECE && n > 3); assert.equal(R.log.bytes, 3 * 40000 * 40); say(`three houses in ${n} frames, none drawn before all of it was there, the near one first`); }
{ const R = card(), a = solid(), b = solid(), near = block(-60, a), far = block(-900, b), W = town(R, [near, far]); W.view(); W.wish([far]); assert.equal(R.log.built[0], b); assert.ok(!W.have()); R.finish(b); W.settle(); W.ship(Infinity, Infinity, true); assert.ok(W.have() && far.layers.mask && !near.layers.mask); say('what is wished for goes before what is near, its shader too'); }
{ const R = card(), m = solid(), house = block(-60, m), lamp = block(-60, Object.assign(solid(), { blending: THREE.AdditiveBlending })), W = town(R, [house, lamp]); W.view(); W.wish([house]); W.standIn(true); W.more(true); W.settle(); W.ship(Infinity, Infinity); W.look(3); assert.ok(house.layers.mask && house.material !== m && matsOf(house)[0] === m); assert.equal(lamp.layers.mask, 0); assert.ok(W.have()); assert.ok(!W.have(false));
  R.finish(); W.look(Infinity); W.look(Infinity); assert.ok(house.material === m && house.layers.mask && !house.userData.real && lamp.layers.mask); say('a late shader: something plain stands in, light waits, and the real one takes over'); }
{ const R = card(), house = block(-60, solid()), s = new THREE.Scene(), V = createWarm(R, s, new THREE.PerspectiveCamera()); R.finish(); while (!V.more(false)); s.add(house); s.updateMatrixWorld(); let n = 0; do { V.look(3, 9e5); n++; } while (!house.layers.mask && n < 20); assert.ok(n > 1 && n < 9, `${n}`); say(`whoever turns up near by is there after ${n} frames, before his turn`); }
// ---- a town in two parts (batch.js, sofar): what stood when the garage opened, then the streets. In the end every tile is there once, whole
{ const { structBatch, box, mat } = await import('../src/game/render/batch.js'), one = structBatch(), two = structBatch(), put = (B, x) => box(B.at(x, 0), mat(x, 0, 0, 4, 4, 4), [1, 1, 1]), m = solid(), whole = [], parts = [], gone = []; const all = (g) => { for (const x of g) void x; };
  for (const x of [10, 900, 20, 2000]) put(one, x); all(one.steps(m, (q) => whole.push(q)));
  put(two, 10); put(two, 900); all(two.sofar(m, (q) => parts.push(q), (q) => gone.push(q))); assert.equal(parts.length, 2); assert.equal(gone.length, 0); put(two, 20); put(two, 2000); all(two.sofar(m, (q) => parts.push(q), (q) => gone.push(q)));
  const left = parts.filter((q) => !gone.includes(q)), size = (l) => l.map((q) => q.geometry.index.count).sort().join(); assert.equal(gone.length, 1); assert.equal(left.length, whole.length); assert.equal(size(left), size(whole)); assert.equal(one.cells.size, 0); say('a town in two parts ends as the same tiles as one laid in one go'); }
// ---- tiles that share their arrays share smaller numbers (bundle.js): what the shader reads is the same as before, as near as anybody can see
{ const { structBatch, box, mat } = await import('../src/game/render/batch.js'), { bundle } = await import('../src/game/render/bundle.js'), B = structBatch(), m = new THREE.ShaderMaterial(), tiles = [];
  for (const [x, c, glow] of [[10, [0.034, 0.5, 1], 0], [900, [1.7, 0.2, 0], 12.5]]) box(B.at(x, 0), mat(x, 3, 0, 4, 4, 4, 0.3 + x), c, glow); for (const _ of B.steps(m, (q) => tiles.push(q))) void _;
  const was = tiles.map((o) => o.geometry), weigh = (l) => l.reduce((n, a) => n + a.array.byteLength, 0), old = was.reduce((n, g) => n + weigh(Object.values(g.attributes)), 0); let r, g = bundle(tiles, () => {}); do r = g.next(); while (!r.done); assert.equal(r.value.length, 1); const G = r.value[0].mesh.geometry;
  tiles.forEach((o, t) => { const { v, n, i } = o.geometry.userData.part, W = was[t]; assert.equal(n, W.attributes.position.count); assert.equal(G.index.array[i], W.index.array[0] + v);
    for (let p = 0; p < n; p++) for (const [k, off] of [['position', 0], ['normal', 5e-5], ['aC', 7e-3]]) for (const q of ['getX', 'getY', 'getZ', ...(k === 'aC' ? ['getW'] : [])]) assert.ok(Math.abs(G.attributes[k][q](v + p) - W.attributes[k][q](p)) <= off, `${k} ${G.attributes[k][q](v + p)} ${W.attributes[k][q](p)}`); });
  const now = weigh(Object.values(G.attributes)); assert.ok(now <= old * 0.71, `${now} of ${old}`); say(`two tiles in one: ${old} bytes of points are ${now}, and nothing has moved`); }
assert.ok(SMALL < PIECE); console.log('dock: all good');
