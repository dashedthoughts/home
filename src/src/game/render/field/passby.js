// THE SECOND LEAP, SEEN FROM BESIDE THE HOLE (lap two): for six tenths of a second the lens hangs low next to the gap, and he goes over it with his wall bent in an arc behind him, against one bolt. Nobody steers up there, so nothing is lost; it is behind him again well before he lands.
//   if (besideLeap(S, me, camera, full, fovFor)) return;   // the lens stands there now
import { Vector3 } from 'three';
import { GAP, main, sample, LAP_LENGTH } from '../../track/circuit.js';

/** seconds after the edge, from and to · on: metres along the hole, out: metres beside the edge of the road, down: under the deck, fov · bolt: seconds after the edge, which: the one that strikes behind him (bridge.js) */
export const BESIDE = { from: 0.1, to: 0.7, on: 50, out: 3.5, down: 1.6, fov: 38, bolt: 0.24, which: 0 };
const at = {}, A = new Vector3();
/** seconds since he left the edge in the second lap, or -1 */
export const flown = (S) => { const T = S.light?.leap; return !GAP || !T || T.slow || S.d < LAP_LENGTH || S.done ? -1 : (T.u * (GAP.to - GAP.from)) / Math.max(1, T.V); };
export function besideLeap(S, me, camera, full, fovFor) {
  const t = full ? flown(S) : -1; if (t < BESIDE.from || t > BESIDE.to) return false;
  sample(main, GAP.from + BESIDE.on, at); const x = at.wr + BESIDE.out, p = me.root.position; camera.position.set(at.x + Math.cos(at.h) * x, at.y - BESIDE.down, at.z + Math.sin(at.h) * x);
  camera.up.set(0, 1, 0); camera.lookAt(A.set(p.x, p.y + 0.6, p.z)); camera.fov = fovFor(BESIDE.fov); return true;
}
