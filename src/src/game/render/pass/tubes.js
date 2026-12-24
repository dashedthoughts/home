// The way to Suzuka leaves half way up the mountain and stays high, so for a stretch its tunnel would hang in the open air over the valley. Nobody
// could believe that. So everything that lies deep in a link tunnel is a mesh of its own here, and is only drawn for somebody who is in one.
import * as THREE from 'three';
import { paths, sample, linksOpen } from '../../track/circuit.js';

const CELL = 24, IN = 45, out = (p) => p.tube[0] > 0;
/** is this far enough inside a link tunnel that nobody outside would know it is there? */
export const deepIn = (p, s) => !!p.tube && (out(p) ? s > p.mouth + IN : s < p.mouth - IN);
const key = (i, j) => i * 100003 + j;
/** after everything stands: P = { root, statics, hideInMirror }. Gives back show(S), to be called every frame */
export function* hideTubes({ root, statics, hideInMirror }) {
  const grid = new Map(), o = {}, tubes = [], plugs = root.children.filter((m) => m.userData.plug);
  for (const [pi, p] of paths.entries()) { if (p.tube) for (let s = 0; s <= p.L; s += 6) { if (!deepIn(p, s)) continue; sample(p, s, o); const k = key(Math.floor(o.x / CELL), Math.floor(o.z / CELL)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([o.x, o.y, o.z, pi]); } } yield;
  /** the link whose tunnel this point lies in, or 0 */
  const deep = (x, y, z, up = 8) => { const i = Math.floor(x / CELL), j = Math.floor(z / CELL); let w = 0, best = 99; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of grid.get(key(i + a, j + b)) || []) { const h = y - q[1], e = Math.abs(h - 3); if (h > -5 && h < up && e < best && (x - q[0]) ** 2 + (z - q[2]) ** 2 < 260) { best = e; w = q[3]; } } return w; };
  // and what shines on the slip road outside it: lamps, the lit edge of its walls and its mouth. They are switched off while the road is shut
  const near = new Set(), slip = (x, z) => near.has(key(Math.floor(x / 12), Math.floor(z / 12))); paths.forEach((p) => { if (p.tube) for (let s = 0; s <= p.L; s += 6) if (!deepIn(p, s)) { sample(p, s, o); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) near.add(key(Math.floor(o.x / 12) + a, Math.floor(o.z / 12) + b)); } }); yield;
  const take = (m, w) => { m.visible = false; m.userData.tube = w; tubes.push(m); };
  const sorted = () => { const by = new Map(); return { by, put(w, ...v) { if (!by.has(w)) by.set(w, []); by.get(w).push(...v); } }; };
  for (const m of [...root.children]) {
    if (!m.isMesh || m.userData.hill) continue; const g = m.geometry, A = g.attributes.position; if (g.isInstancedBufferGeometry) continue;
    if (m.isInstancedMesh) { // lamp heads
      if (!m.userData.glow) continue; const M = new THREE.Matrix4(), c = new THREE.Color(), S = sorted(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const [x, y, z] = M.elements.slice(12, 15); S.put(deep(x, y, z) || (slip(x, z) ? -1 : 0), i); } const stay = S.by.get(0) || []; if (stay.length === m.count) continue;
      const pick = (to, list) => list.forEach((i, k) => { m.getMatrixAt(i, M); to.setMatrixAt(k, M); if (m.instanceColor) { m.getColorAt(i, c); to.setColorAt(k, c); } });
      for (const [w, list] of S.by) if (w) { const n = new THREE.InstancedMesh(g, m.material, list.length); n.frustumCulled = false; pick(n, list); root.add(n); take(n, w); }
      pick(m, stay); m.count = stay.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; yield; continue;
    }
    if (!g.index || !statics.includes(m)) continue; const I = g.index.array, S = sorted(), glow = g.attributes.aC, mid = (X, a, b, c) => (X.call(A, a) + X.call(A, b) + X.call(A, c)) / 3;
    for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; const x = mid(A.getX, a, b, c), z = mid(A.getZ, a, b, c); S.put(deep(x, mid(A.getY, a, b, c), z, m.userData.road ? 3 : 8) || (glow && glow.getW(a) > 0.02 && slip(x, z) ? -1 : 0), a, b, c); if (t % 9000 === 8997) yield; }
    const stay = S.by.get(0) || []; if (stay.length === I.length) continue;
    for (const [w, list] of S.by) if (w) { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(list); q.boundingSphere = g.boundingSphere; const n = new THREE.Mesh(q, m.material); n.matrixAutoUpdate = false; n.renderOrder = m.renderOrder; Object.assign(n.userData, m.userData); root.add(n); take(n, w); }
    g.setIndex(stay); if (!stay.length) { statics.splice(statics.indexOf(m), 1); root.remove(m); } yield;
  }
  for (const m of tubes) if (m.userData.road) hideInMirror.push(m); // the wet road reads the mirror, so the mirror may not draw it
  let was = -1, lit = null;
  return (S) => { const p = S && S.pi ? paths[S.pi] : null, now = p?.tube && (out(p) ? S.bs > p.mouth - 160 : S.bs < p.mouth + 60) ? S.pi : 0; if (now === was && lit === linksOpen) return; was = now; lit = linksOpen; for (const m of tubes) m.visible = m.userData.tube < 0 ? lit : m.userData.tube === now; for (const m of plugs) m.visible = m.userData.plug !== now; }; // the hill is whole again wherever nobody is inside it
}
