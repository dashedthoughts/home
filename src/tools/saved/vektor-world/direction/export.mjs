import { writeFileSync } from 'node:fs';
import * as THREE from '/home/user/home/src/node_modules/three/build/three.module.js';
import { createVehicle, SLOT } from '/home/user/home/src/src/game/render/vehicles.js';
import { createRide } from '/home/user/home/src/src/game/ride.js';
import { LIVERIES } from '/home/user/home/src/src/game/config.js';
const out = process.argv[2], POSES = { cruise: [25, .4, 0, 0], tuck: [90, 1, 0, 0], left: [60, .5, -0.92, 0], right: [60, .5, 0.92, 0], stand: [0, 0, 0, 0], snap:[60,.6,-.55,0] };
for (const [name, [V, th, lean, up]] of Object.entries(POSES)) {
  const v = createVehicle('vektor', LIVERIES[2], { q: 1 }), i = { V, throttle: th, lean, side: -1 }, s = createRide().rest(i); v.ride(lean, up, null, 0, s); v.root.updateMatrixWorld(true);
  const parts = []; let low = 9; v.root.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes?.aS || o.isInstancedMesh) return; let p = o; while (p) { if (!p.visible) return; p = p.parent; }
    const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, S = g.attributes.aS, w = new THREE.Vector3(), n = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), pos = [], nor = [], slot = []; for (let k = 0; k < P.count; k++) { w.fromBufferAttribute(P, k).applyMatrix4(o.matrixWorld); pos.push(+w.x.toFixed(5), +w.y.toFixed(5), +w.z.toFixed(5)); low = Math.min(low, w.y); w.fromBufferAttribute(N, k).applyMatrix3(n).normalize(); nor.push(+w.x.toFixed(3), +w.y.toFixed(3), +w.z.toFixed(3)); slot.push(+S.getX(k).toFixed(3)); }
    const dr = g.drawRange, I = g.index.array, a = dr.start, b = Math.min(I.length, dr.start + dr.count); parts.push({ glass: !!o.material.transparent, pos, nor, slot, idx: Array.from(I.slice(a, b)) }); });
  let m0; v.root.traverse((o) => { if (!m0 && o.isMesh && o.material.uniforms?.uCol) m0 = o.material; });
  const cols = m0.uniforms.uCol.value.map((c) => '#' + c.getHexString()), mt = m0.uniforms.uMt.value.map((q) => q.toArray().map((x) => +x.toFixed(3)));
  writeFileSync(`${out}/${name}.json`, JSON.stringify({ parts, cols, mt, SLOT, low })); console.log(name, parts.length, parts.map((p) => p.idx.length / 3).join(), 'low', low.toFixed(3));
  if (name === 'cruise') console.log(cols.join(' '), JSON.stringify(mt));
}
process.exit(0);
