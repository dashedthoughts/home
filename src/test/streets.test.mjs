// The streets of Tokyo, built without a picture: nothing stands on the road, and the frame stays affordable.
import assert from 'node:assert/strict';
const ink = () => new Proxy({ measureText: (s) => ({ width: s.length * 50 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: ink, width: 0, height: 0 }) }; globalThis.window = globalThis;
const G = '../src/game/', C = await import(G + 'track/circuit.js'), THREE = await import('three'), { structBatch, facadeBatch, signBatch, finish } = await import(G + 'render/batch.js'), { roadUniforms } = await import(G + 'render/lib.js'), { keepClear } = await import(G + 'render/kit.js'), { buildTokyo } = await import(G + 'render/tokyo/index.js'), { buildStreets } = await import(G + 'render/tokyo/streets.js'), { SIGNS } = await import(G + 'render/tokyo/kit/signs.js');
let bad = 0; const test = (name, f) => { try { f(); console.log('ok', name); } catch (e) { bad++; console.log('FAILED', name, '\n   ', e.message); } };
C.useMap('tokyo'); const scene = new THREE.Scene(), add = (m) => (scene.add(m), m), uv = new Proxy({}, { get: () => [0, 0, 1, 1] });
const city = finish(buildTokyo({ S: structBatch(), F: facadeBatch(), G: signBatch(), atlas: { uv, names: [], boards: [] }, add, addStatic: add, addBatch() {}, detail: 1 })), st = buildStreets.stats, clear = keepClear(), o = {};
/** metres from the nearest asphalt, 0 when standing on it */
const onRoad = (x, z, gap = 0) => C.paths.some((p) => { for (let i = 0; i <= p.n; i += 2) { const dx = x - p.X[i], dz = z - p.Z[i]; if (Math.abs(dx) + Math.abs(dz) > 60) continue; const c = Math.cos(p.H[i]), s = Math.sin(p.H[i]), v = dx * s - dz * c, u = dx * c + dz * s; if (Math.abs(v) < 2 * p.ds && u > -p.WL[i] - gap && u < p.WR[i] + gap) return true; } return false; });
test('every building leaves the road and the view of the Tower alone', () => { assert.ok(st.rects.length > 600); for (const k of st.rects) if (k.row) assert.ok(clear(k.x, k.z, k.w, k.d, k.h, 1.1), `${k.x | 0},${k.z | 0}`); });
test('nobody waits or walks on the racing line, and nothing on the pavement hangs over it', () => { assert.ok(st.folk.length > 300); const f = st.folk.filter((p) => onRoad(p[0], p[1], 0.2)); assert.equal(f.length, 0, JSON.stringify(f.slice(0, 4))); const t = st.things.filter((i) => !i.abs && i.kind !== 'cables' && onRoad(i.x, i.z, 0.3)); assert.equal(t.length, 0, t.slice(0, 4).map((i) => `${i.kind} ${i.x | 0},${i.z | 0}`).join(' ')); });
test('trees, poles, wires and shop clutter are really in the picture', () => { let v = 0; scene.traverse((m) => { if (m.isMesh && m.geometry.attributes.aT && m.geometry.attributes.aK) v += m.geometry.attributes.position.count; }); assert.ok(v > 30000, `${v} points of wire and lamp`); });
test('at least sixty different signs', () => assert.ok(SIGNS.length >= 60));
test('the streets cost under 200 draws and 1.3 million triangles from any seat', () => {
  const cam = new THREE.PerspectiveCamera(66, 16 / 9, 0.1, 3000), F = new THREE.Frustum(), M = new THREE.Matrix4(); roadUniforms.uMirror.value = 1; scene.updateMatrixWorld(true);
  for (let s = 0; s < C.main.L; s += 75) {
    C.sample(C.main, s, o); cam.position.set(o.x, o.y + 2.2, o.z); cam.lookAt(o.x + Math.sin(o.h) * 30, o.y + 3, o.z - Math.cos(o.h) * 30); cam.updateMatrixWorld(true); city.before.forEach((f) => f({ getRenderTarget: () => null }, cam)); city.tick(1 / 60, 1 + s / 50, { d: s, count: 0, mode: 'race' }, false, cam, 1400); F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let d = 0, t = 0;
    scene.traverseVisible((m) => { if (!m.isMesh) return; const g = m.geometry; if (m.frustumCulled && !m.isInstancedMesh) { if (!g.boundingSphere) g.computeBoundingSphere(); if (!F.intersectsSphere(g.boundingSphere.clone().applyMatrix4(m.matrixWorld))) return; } d++; t += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : g.isInstancedBufferGeometry ? Math.min(g.instanceCount, 1e6) : 1); });
    assert.ok(d < 200 && t < 1.3e6, `s ${s}: ${d} draws, ${t | 0} triangles`);
  }
});
console.log(bad ? `\nstreets: ${bad} FAILED` : '\nstreets: ok'); process.exit(bad ? 1 : 0);
