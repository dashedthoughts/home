import { writeFileSync } from 'node:fs';
import * as THREE from '/home/user/home/src/node_modules/three/build/three.module.js';
import { createVehicle, SLOT } from '/home/user/home/src/src/game/render/vehicles.js';
import { LIVERIES } from '/home/user/home/src/src/game/config.js';
const [,, out, kind, liv] = process.argv, paint = LIVERIES.find((l) => l.id === liv) || LIVERIES[0], v = createVehicle(kind, paint, { q: 1 }); v.root.updateMatrixWorld(true); const parts = []; let low = 9;
v.root.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes?.aS || o.isInstancedMesh) return; let p = o; while (p) { if (!p.visible) return; p = p.parent; } const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, S = g.attributes.aS, w = new THREE.Vector3(), n = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), pos = [], nor = [], slot = [];
  for (let k = 0; k < P.count; k++) { w.fromBufferAttribute(P, k).applyMatrix4(o.matrixWorld); pos.push(+w.x.toFixed(5), +w.y.toFixed(5), +w.z.toFixed(5)); low = Math.min(low, w.y); w.fromBufferAttribute(N, k).applyMatrix3(n).normalize(); nor.push(+w.x.toFixed(3), +w.y.toFixed(3), +w.z.toFixed(3)); slot.push(+S.getX(k).toFixed(3)); }
  const I = g.index.array, d = g.drawRange; parts.push({ glass: !!o.material.transparent, pos, nor, slot, idx: Array.from(I.slice(d.start, Math.min(I.length, d.start + d.count))) }); });
writeFileSync(`${out}/${kind}.json`, JSON.stringify({ parts, SLOT, low })); console.log(kind, paint.id, parts.map((p) => p.idx.length / 3).join(), low); process.exit(0);
