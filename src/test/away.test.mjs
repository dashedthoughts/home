// The streets of Tokyo laid in the workshop (render/tokyo/away.js) and put up by the page (stage.js) are the streets the page lays itself: the same
// things in the same order, made of the same stuff, to the last point. And when nobody helps, or the wrong town comes, the page still has them.
import assert from 'node:assert/strict';
const ink = () => new Proxy({ measureText: (s) => ({ width: s.length * 50 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) });
globalThis.window = globalThis; globalThis.__ahead = { _shop: ['shop-test.js'] }; const page = { baseURI: 'http://localhost/', createElement: () => ({ getContext: ink, width: 0, height: 0 }) }; globalThis.document = page;
// a few signs are picked by plain chance: in both rooms the same chance, but for the numbers three.js gives to everything it makes
const dice = `{ const real = Math.random; Math.random = () => (/generateUUID/.test(new Error().stack) ? real() : 0.37); }`; (0, eval)(dice);
const G = '../src/game/', C = await import(G + 'track/circuit.js'), THREE = await import('three'), { createPlace } = await import(G + 'render/place.js'), shop = await import(G + 'render/shop.js');
let n = 0; const ok = (what) => { n++; console.log(`ok  ${what}`); };

// a real thread, with shop.worker.js itself in it: no canvas there, and nothing of what this side has made before
const { Worker: Thread } = await import('node:worker_threads'), inside = `${dice} const { parentPort: p } = require('node:worker_threads'); globalThis.postMessage = (m, t) => p.postMessage(m, t); const early = []; globalThis.onmessage = null; p.on('message', (data) => (globalThis.onmessage ? onmessage({ data }) : early.push(data))); import(${JSON.stringify(new URL('../src/game/render/shop.worker.js', import.meta.url).href)}).then(() => early.splice(0).forEach((data) => onmessage({ data })));`;
let spoil = null, made = 0, threads = 0; globalThis.Worker = class { constructor() { threads++; } terminate() { this.gone = true; this.t?.terminate(); threads--; }
  postMessage(m) { if (m.what === 'streets' && spoil === 'dead') { setTimeout(() => { if (!this.gone) this.onerror({ preventDefault() {} }); }); return; } if (m.what && (m.what !== 'streets' || spoil === 'no')) { setTimeout(() => { if (!this.gone) this.onmessage({ data: { name: m.name, no: true } }); }); return; } if (!m.what) { this.t?.postMessage(m); return; }
    this.t = new Thread(inside, { eval: true }); this.t.on('error', (e) => { console.log(e); }); this.t.on('message', (data) => { if (this.gone) return; assert.ok(!data.no, 'he could not lay them'); made++; if (spoil === 'other') data.crate.was = 'x'; this.onmessage({ data }); }); this.t.postMessage(m); } };
const quiet = () => new Promise((r) => { setTimeout(r, 1); });
async function town(q) { C.useMap('tokyo'); const P = createPlace('tokyo', false, q); for (let i = 0; !P.some(200); i++) { await quiet(); assert.ok(i < 60000); } return P; }
const hold = (a) => { let h = 2166136261; const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619); return `${a.constructor.name} ${a.length} ${h >>> 0}`; };
/** everything that stands in a place, a line each */
function list(P) {
  const L = [], ids = new Map(), id = (m) => { if (!ids.has(m)) ids.set(m, ids.size); return ids.get(m); }, seen = new Map(), once = (a) => { if (!seen.has(a)) seen.set(a, `${seen.size}: ${hold(a)}`); return seen.get(a); };
  P.root.updateMatrixWorld(true); P.root.traverse((o) => { const g = o.geometry; L.push([o.type, o.name, o.renderOrder, o.visible, o.frustumCulled, o.layers.mask, o.matrixAutoUpdate, o.count, JSON.stringify(Object.entries(o.userData).filter(([, v]) => typeof v !== 'function' && typeof v !== 'object')), o.matrixWorld.elements.map((v) => +v.toFixed(5)).join(), o.instanceMatrix ? hold(o.instanceMatrix.array) : '', o.material && [].concat(o.material).map(id).join(), g ? [g.type, g.instanceCount, g.drawRange.count, g.boundingSphere && [...g.boundingSphere.center.toArray(), g.boundingSphere.radius].join(), g.index && once(g.index.array), ...Object.entries(g.attributes).map(([k, a]) => `${k} ${a.itemSize} ${a.normalized} ${!!a.isInstancedBufferAttribute} ${once(a.array)}`)].join('|') : ''].join(' ; ')); });
  L.push(`${P.city.lights.length} lights`, hold(Float64Array.from(P.city.lights.flat())), `${P.city.signs.length} signs`, JSON.stringify(P.city.signs.map(({ live, ...p }) => [p.x, p.y, p.z, p.lo, p.hi, p.w, p.c, !!live])).length + '', `${P.hideInMirror.length} not in the mirror`, `${P.statics.length} tiles`); return L;
}
const alike = (a, b, what) => { for (let i = 0; i < Math.max(a.length, b.length); i++) assert.equal(b[i], a[i], `${what}: thing ${i} of ${a.length}`); };
{ spoil = 'no'; const A = list(await town('high')); assert.equal(made, 0); spoil = null; const B = list(await town('high')); assert.equal(made, 1, 'laid next door'); alike(A, B, 'high'); ok(`${A.length} things are the same, laid here or next door`);
  spoil = 'other'; assert.equal(list(await town('high')).length, A.length); assert.equal(made, 2); ok('another town came back: laid here');
  spoil = 'dead'; assert.equal(list(await town('high')).length, A.length); assert.equal(made, 2); ok('the workshop is gone: laid here'); }
void THREE; shop.shut(); console.log(`away: ${n} checks passed`); process.exit(0);
