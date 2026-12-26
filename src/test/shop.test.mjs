// The workshop next door (render/shop.js): what comes over is what would have been made here, to the last point, and nobody is left waiting.
import assert from 'node:assert/strict';
const ink = () => new Proxy({ measureText: () => ({ width: 50 }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
globalThis.window = { __ahead: { _shop: ['shop-test.js'] } }; globalThis.document = { baseURI: 'http://localhost/', createElement: () => ({ getContext: ink }) };
const { MAKES } = await import('../src/game/render/makes.js'), { pack, unpack } = await import('../src/game/render/crate.js'), { SPECS } = await import('../src/game/render/vehicles.js');
let n = 0; const ok = (what) => { n++; console.log(`ok  ${what}`); }, tick = () => new Promise((r) => { setTimeout(r); });

/** the same thing twice: every number, every kind of array, and what shares an array with what */
function same(a, b, at = '', seen = new Map()) {
  if (a === null || typeof a !== 'object') { assert.ok(Object.is(a, b), `${at}: ${a} and ${b}`); return; }
  if (seen.has(a)) { assert.equal(seen.get(a), b, `${at} is no longer the same object as elsewhere`); return; } seen.set(a, b);
  if (ArrayBuffer.isView(a)) { assert.equal(a.constructor, b.constructor, at); assert.equal(a.length, b.length, at); assert.ok(Buffer.from(a.buffer, a.byteOffset, a.byteLength).equals(Buffer.from(b.buffer, b.byteOffset, b.byteLength)), `${at}: other numbers`); return; }
  if (a.isBufferGeometry) { for (const k of ['attributes', 'index', 'boundingSphere', 'groups', 'userData', 'drawRange']) same(a[k], b[k], `${at}.${k}`, seen); assert.ok(b.isBufferGeometry); return; }
  if (a.isBufferAttribute) { assert.equal(a.itemSize, b.itemSize); assert.equal(a.normalized, b.normalized); same(a.array, b.array, `${at}.array`, seen); return; }
  if (a.isVector3 || a.isSphere) assert.equal(a.constructor, b.constructor, at);
  assert.deepEqual(Object.keys(a), Object.keys(b), at); for (const k in a) if (typeof a[k] !== 'function') same(a[k], b[k], `${at}.${k}`, seen);
}
const over = (r, copy) => { const moves = new Set(), crate = pack(r, moves, copy); return unpack(structuredClone(crate, { transfer: copy ? [...moves] : [] })); };
for (const kind of Object.keys(SPECS).filter((k) => k !== 'bike')) for (const q of [1, 0.5]) { const { shape } = MAKES.car(kind, q, false); same(shape, over(shape, true), kind); if (q === 1) { const w = MAKES.wreck(kind).shape; if (w) same(w, over(w), `${kind} cut`); } }
ok('every car, and the form a crash folds, comes over whole');
for (const a of [['gt', 1, false], ['hatch', 0, true], ['cab', 1, false]]) { const r = MAKES.parked(...a).shape; same(r, over(r), a.join()); } { const r = MAKES.people('far').shape; same(r, over(r), 'people'); }
ok('and so do the parked ones and the people'); assert.throws(() => pack({ f() {} })); assert.throws(() => pack(new Date()));

// a workshop that can be told when to answer
let him = null; globalThis.Worker = class { constructor(url, o) { him = this; this.url = String(url); this.o = o; this.got = []; } postMessage(m) { this.got.push(m); } terminate() { this.gone = true; } answer(name, crate) { this.onmessage({ data: { name, crate } }); } };
const S = await import('../src/game/render/shop.js'); let made = 0; const here = function* () { yield; made++; return 'here'; };
{ S.ask('car', 'wedge', 1, false); assert.equal(him.url, 'http://localhost/assets/shop-test.js'); assert.equal(him.o.type, 'module'); assert.deepEqual(him.got[0], { name: 'car,wedge,1,false', what: 'car', args: ['wedge', 1, false] }); S.ask('car', 'wedge', 1, false); assert.equal(him.got.length, 1);
  const f = S.slices(S.order('car', ['wedge', 1, false], here)), t = performance.now(); assert.equal(f(500), false); assert.ok(performance.now() - t < 100); assert.equal(S.waited(), true); assert.equal(S.waited(), false); assert.deepEqual(him.got[1], { name: 'car,wedge,1,false', first: true });
  him.answer('car,wedge,1,false', 'theirs'); assert.equal(f(5), true); assert.equal(made, 0); ok('a builder that can wait stops at once, and takes what has come'); }
{ const g = S.order('car', ['yoru', 1, false], here), f = S.slices(g); assert.equal(f(5), false); assert.equal(f(Infinity), true); assert.equal(made, 1); assert.ok(him.got.some((m) => m.name === 'car,yoru,1,false' && m.drop)); him.answer('car,yoru,1,false', 'late'); ok('wanted now, it is made here, and what comes later is left lying'); }
{ const g = S.order('car', ['skadi', 1, false], here); let r; do r = g.next(); while (!r.done); assert.equal(r.value, 'here'); ok('whoever cannot wait never does'); }
const shapes = him;
{ const f = S.slices(S.order('wreck', ['wedge'], here)); assert.equal(f(5), false); him.onmessage({ data: { name: 'wreck,wedge', no: true } }); while (!f(5)); assert.equal(made, 3); ok('he could not make it: it is made here'); }
{ const was = made; S.ask('streets', false, 'high', 0); const one = him, old = S.slices(S.order('streets', [false, 'high', 0], here)); assert.equal(old(5), false); S.ask('streets', false, 'low', 0); assert.ok(one.gone && him !== one); const f = S.slices(S.order('streets', [false, 'low', 0], here)); assert.equal(f(5), false); while (!old(5)); assert.equal(made, was + 1);
  him.answer('streets,false,low,0', 'low town'); assert.ok(him.gone); assert.equal(f(5), true); assert.equal(made, was + 1); made = was; S.ask('streets', false, 'high', 0); him.answer('streets,false,high,0', 'high town'); const g = S.order('streets', [false, 'high', 0], here).next(); assert.deepEqual(g, { value: 'high town', done: true }); him = shapes; ok('another town ordered while the first is being made: the first is dropped, the second comes'); }
{ const f = S.slices(S.order('wreck', ['yoru'], here)); assert.equal(f(5), false); him.onerror({ preventDefault() {} }); assert.ok(him.gone); while (!f(5)); assert.equal(made, 4); const last = him; S.ask('people', 'far'); await tick(); assert.equal(him, last); ok('the room is gone: everything is made here from then on'); }
S.shut(); console.log(`shop: ${n} checks passed`);
