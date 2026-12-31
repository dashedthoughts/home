// The band across the head of the windscreen that a livery with a name puts there. It is cut out of the car's own glass, so it has the bend and the edges of the pane, and
// stands a few millimetres off it. It wears the same coat as the body: what it says is painted on the sheet of the livery, from above (liveries.js, banner).
import * as THREE from 'three';

const DEEP = 0.125, LIFT = 0.009;
/** where the windscreen ends at the top, in the middle of the car: the panes know it better than the measures of the body */
export function headOf(glass) {
  if (!glass) return null; const P = glass.attributes.position, N = glass.attributes.normal; let z = -9; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < 0.3 && P.getZ(i) < 0.9 && N.getZ(i) * Math.sign(N.getY(i) || 1) < -0.18 && P.getY(i) > 0.6) z = Math.max(z, P.getZ(i)); return z > -9 ? z : null;
}
/** glass = the car's panes, slot = paint. null where there is no pane to cut it from */
export function bannerOf(glass, slot) {
  const head = headOf(glass); if (head == null) return null; const A = glass.attributes.position, N = glass.attributes.normal, I = glass.index, n = I ? I.count : A.count, z0 = head - DEEP, z1 = head - 0.006, pos = [], nor = [];
  const at = (i) => [A.getX(i), A.getY(i), A.getZ(i), N.getX(i), N.getY(i), N.getZ(i)], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const clip = (P, on, cut) => { const out = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], p = on(a), q = on(b); if (p >= 0) out.push(a); if ((p >= 0) !== (q >= 0)) out.push(mix(a, b, p / (p - q))); }); return out; };
  for (let i = 0; i < n; i += 3) {
    let T = [0, 1, 2].map((k) => at(I ? I.getX(i + k) : i + k)); const up = (T[0][4] + T[1][4] + T[2][4]) / 3, fore = (T[0][5] + T[1][5] + T[2][5]) / 3; if (Math.abs(fore) < 0.18 || up * -fore < 0) continue; // it looks forward and up, or it is not the windscreen
    if (T.every((p) => Math.abs(p[0]) > 0.72)) continue; T = clip(clip(T, (p) => p[2] - z0), (p) => z1 - p[2]); if (T.length < 3) continue; const s = up < 0 ? -1 : 1;
    for (let k = 1; k < T.length - 1; k++) for (const p of [T[0], T[k], T[k + 1]]) { const w = [p[3] * s, p[4] * s, p[5] * s]; pos.push(p[0] + w[0] * LIFT, p[1] + w[1] * LIFT, p[2] + w[2] * LIFT); nor.push(...w); }
  }
  if (!pos.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(slot), 1)); return g;
}
