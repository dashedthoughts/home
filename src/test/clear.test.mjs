// Tokyo, every road of it: nothing solid stands in a carriageway at car height. The whole city is built without a picture and every
// triangle that comes near a road is laid against it. node test/clear.test.mjs
import assert from 'node:assert/strict';
const ink = () => new Proxy({ measureText: (s) => ({ width: s.length * 50 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ getContext: ink, width: 0, height: 0 }) }; globalThis.window = globalThis;
const G = '../src/game/', C = await import(G + 'track/circuit.js'), THREE = await import('three'), { structBatch, facadeBatch, signBatch, finish } = await import(G + 'render/batch.js'), { buildTokyo } = await import(G + 'render/tokyo/index.js'), { buildStreets } = await import(G + 'render/tokyo/streets.js'), { buildTrack } = await import(G + 'render/track3d.js');
C.useMap('tokyo'); const scene = new THREE.Scene(), add = (m) => (scene.add(m), m), plain = new THREE.MeshBasicMaterial(), atlas = { uv: new Proxy({}, { get: () => [0, 0, 1, 1] }), names: [], boards: [] };
const S = structBatch(), F = facadeBatch(), P = signBatch(); finish(buildTrack(S, P, atlas, add));
const city = finish(buildTokyo({ S, F, G: P, atlas, add, addStatic: add, addBatch: (b, m) => b.meshes(m).forEach(add), detail: 1 }));
for (const b of [S, F, P]) b.meshes(plain).forEach(add);
city.tick(0.05, 1, { d: 0, count: 0, B: { V: 0 } }, false, new THREE.PerspectiveCamera()); scene.updateMatrixWorld(true);

const CELL = 8, LOW = 0.4, HIGH = 3.4, IN = 0.25, grid = new Map(), o = {}, key = (i, j) => i * 100003 + j, span = (a, b) => { const L = []; for (let i = Math.floor(a / CELL); i <= Math.floor(b / CELL); i++) L.push(i); return L; };
C.paths.forEach((p, pi) => { for (let s = 0; s < p.L; s += 2) { C.sample(p, s, o); const R = Math.max(o.wl, o.wr) + 2, r = [pi, s, o.x, o.y, o.z, Math.cos(o.h), Math.sin(o.h), o.bl, o.br, Math.sin(o.cam), o.g]; for (const i of span(o.x - R, o.x + R)) for (const j of span(o.z - R, o.z + R)) { const k = key(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(r); } } });
const hits = new Map(), lorry = (pi, s) => C.BLOCKS.some((b) => b.p === pi && Math.abs(b.s - s) < 6); // the parked lorries of the short cuts are meant to be there
function probe(x, y, z, who) { for (const [pi, s, X, Y, Z, c, n, l, r, cam, g] of grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []) {
  const dx = x - X, dz = z - Z, f = dx * n - dz * c; if (Math.abs(f) > 1.01) continue; const u = dx * c + dz * n; if (u < -l + IN || u > r - IN) continue; const h = y - (Y - cam * u + g * f); if (h < LOW || h > HIGH) continue;
  if (pi && (s < 6 || s > C.paths[pi].L - 6 || lorry(pi, s))) continue; /* the nose of the fork */ const k = `road ${pi} at ${Math.round(s / 10) * 10} m: ${who}`; hits.set(k, (hits.get(k) || 0) + 1); return; } }
const near = (x0, x1, z0, z1) => span(x0, x1).some((i) => span(z0, z1).some((j) => grid.has(key(i, j)))), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), M = new THREE.Matrix4(), box = new THREE.Box3(); let looked = 0;
function solid(g, m, who) {
  if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox).applyMatrix4(m); if (!near(box.min.x, box.max.x, box.min.z, box.max.z)) return; const at = g.attributes.position, I = g.index, n = I ? I.count : at.count, v = (k, to) => to.fromBufferAttribute(at, I ? I.getX(k) : k).applyMatrix4(m);
  for (let i = 0; i < n; i += 3) { v(i, a); v(i + 1, b); v(i + 2, c); if (!near(Math.min(a.x, b.x, c.x), Math.max(a.x, b.x, c.x), Math.min(a.z, b.z, c.z), Math.max(a.z, b.z, c.z))) continue; looked++; const q = Math.min(160, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.6));
    for (let k = 0; k <= q; k++) for (let j = 0; j <= q - k; j++) { const u = q ? k / q : 0, w = q ? j / q : 0, e = 1 - u - w; probe(a.x * e + b.x * u + c.x * w, a.y * e + b.y * u + c.y * w, a.z * e + b.z * u + c.z * w, who); } }
}
const clear = (m) => m.material.transparent || m.renderOrder > 0 || m.material.depthWrite === false, yard = new Set(); // light and glass stop nobody
for (const k of buildStreets.stats.kinds) { for (const g of [k.hi, k.lo]) for (const m of g.group.children) yard.add(m.geometry); for (const p of k.at) for (const m of k.hi.group.children) if (!clear(m)) solid(m.geometry, p.m, 'a house'); }
scene.traverse((m) => {
  if (!m.isMesh || m.userData.road || yard.has(m.geometry)) return; const g = m.geometry, A = g.attributes; let who = ''; for (let q = m; q && !who; q = q.parent) who = q.name || q.userData.kit || ''; who = who || 'something without a name';
  if (g.isInstancedBufferGeometry) { if (A.iA && A.iB && A.iK) for (let i = 0; i < g.instanceCount; i++) { a.fromArray(A.iA.array, i * 4).applyMatrix4(m.matrixWorld); b.fromArray(A.iB.array, i * 4).applyMatrix4(m.matrixWorld); const n = Math.min(400, Math.ceil(a.distanceTo(b) / 0.8)); for (let k = 0; k <= n; k++) { c.lerpVectors(a, b, n ? k / n : 0); probe(c.x, c.y, c.z, `${who}, a beam`); } } return; }
  if (clear(m)) return; if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); solid(g, M.premultiply(m.matrixWorld), who); } else solid(g, m.matrixWorld, who);
});
assert.ok(looked > 200000, `only ${looked} triangles near a road`); assert.deepEqual([...hits].map(([k, n]) => `${k} (${n})`), []);
console.log(`clear: ok, ${looked} triangles beside ${C.paths.length} roads and none in one`); process.exit(0);
