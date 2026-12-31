// VEKTOR FIELD, bare: what plan.js says stands there, as plain dark masses with their lines of light, nothing dressed. Enough to ride it and to see where a corner turns. The places come on top of it, one file each.
import * as THREE from 'three';
import { map, mapId } from '../../track/circuit.js';
import { beam, box, quad } from '../batch.js';
import { fieldPlan } from './plan.js';

export function* buildField({ S }) {
  const plan = fieldPlan(map); yield;
  for (const id in plan.parts) {
    const P = plan.parts[id]; let n = 0;
    for (const q of P.quads) { const [a, b, c, d] = q.p; quad(S.at(a[0], a[2]), a, b, c, d, q.c, q.glow, true, q.far); if (++n % 400 === 0) yield; }
    for (const q of P.solids) { const A = q.poly, B = q.up || A, b = S.at(A[0][0], A[0][1]), m = A.length; for (let i = 0; i < m; i++) { const j = (i + 1) % m; quad(b, [A[i][0], q.y0, A[i][1]], [A[j][0], q.y0, A[j][1]], [B[j][0], q.y1, B[j][1]], [B[i][0], q.y1, B[i][1]], q.c); } for (let i = 1; i + 1 < m; i += 2) { const v = (k) => [B[k % m][0], q.y1, B[k % m][1]]; quad(b, v(0), v(i), v(i + 1), v(Math.min(i + 2, m)), q.c); } if (++n % 400 === 0) yield; }
    for (const [a, b, w, c, k] of P.lines) { beam(S.at(a[0], a[2]), ...a, ...b, w, c.map((v) => v * k), 1); if (++n % 400 === 0) yield; }
    for (const [x, y, z, size, c] of P.lamps) box(S.at(x, z), new THREE.Matrix4().makeScale(size, size, size).setPosition(x, y, z), c, 1);
    yield;
  }
  return { lights: [], map: mapId, tick() {} };
}
