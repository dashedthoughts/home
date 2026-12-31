// The glowing lines on a rider's suit: one down his spine, one along the outside of each arm, a short one on each thigh, in the line colour of his machine.
// A thin strip laid on the finished body, his or hers: every point of it is found by looking at the suit from outside, and it hangs on the bones of the cloth it lies on. The police and everybody else who is not a racer go without.
import * as THREE from 'three';
import { REST } from './afoot.js';

const WIDE = 0.0045, PROUD = 0.0028, UNDER = 0.0015; // half as wide, how far it stands on the suit, and how far its edges go under it: metres
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, go = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
/** a way over the body: where its bones run, which way is out, how far from the bone the suit may be, and the bones it may lie on (right side) */
const WAYS = [
  { at: (t) => [0, 1.5 - 0.435 * t, 0.012], out: [0, 0, 1], far: 0.24, on: (b) => b < 4, rows: 30 },
  { at: (t) => (t < 0.52 ? mix(REST.shoulder, REST.elbow, t / 0.52 - 0.06 * (1 - t / 0.52)) : mix(REST.elbow, REST.wrist, ((t - 0.52) / 0.48) * 0.84)), out: [1, 0, 0.42], far: 0.13, on: (b) => b === 2 || b >= 20, rows: 34, both: true },
  { at: (t) => mix(REST.hip, REST.knee, 0.3 + 0.46 * t), out: [1, 0, 0.25], far: 0.17, on: (b) => b === 14 || b === 15, rows: 14, both: true },
];
/** the body with its lines: { geo, bones, share } as afoot.js and her.js make it. fine = seen from near */
export function lined(man, slot, fine) {
  const G = man.geo.attributes, P = G.position.array, I = man.geo.index.array, n = man.share.length, p = [], nor = [], idx = [], bones = [], share = [], main = (i) => man.bones[i * 2 + (man.share[i] > 0.5 ? 1 : 0)], pt = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  for (const W of WAYS) {
    const T = []; for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2]; if (!W.on(main(a)) || !W.on(main(b)) || !W.on(main(c))) continue; const A = pt(a), e1 = sub(pt(b), A), e2 = sub(pt(c), A); T.push([A, e1, e2, a, b, c]); }
    const rows = fine ? W.rows : Math.ceil(W.rows / 2.6), way = Array.from({ length: rows + 1 }, (_, i) => { const t = i / rows, q = W.at(t), T_ = unit(sub(W.at(Math.min(1, t + 0.04)), W.at(Math.max(0, t - 0.04)))), k = dot(W.out, T_), o = unit(go(W.out, T_, -k)); return { q, o, s: cross(T_, o) }; });
    /** how far out the suit is there, and on which triangle */
    const look = (q, o) => { const from = go(q, o, W.far), d = [-o[0], -o[1], -o[2]]; let best = 9, hit = null; for (const t of T) { const h = cross(d, t[2]), det = dot(t[1], h); if (Math.abs(det) < 1e-12) continue; const g = sub(from, t[0]), u = dot(g, h) / det; if (u < 0 || u > 1) continue; const w = cross(g, t[1]), v = dot(d, w) / det; if (v < 0 || u + v > 1) continue; const l = dot(t[2], w) / det; if (l > 0 && l < best) { best = l; hit = [t, u, v]; } } return best > W.far ? null : { out: W.far - best, hit }; };
    const seen = way.map(({ q, o, s }) => [0, -WIDE, WIDE].map((x) => look(go(q, s, x), o))); let last = seen.find((r) => r[0]); if (!last) continue;
    const top = seen.map((r) => { if (!r[0]) r[0] = last[0]; else last = r; for (const k of [1, 2]) r[k] ||= r[0]; return Math.max(r[0].out, r[1].out, r[2].out); }); // over a seam it takes the higher side: it never dips under a panel
    const high = top.map((_, i) => Math.max(top[Math.max(0, i - 1)], top[i], top[Math.min(rows, i + 1)])), even = high.map((h, i) => Math.max(top[i], (high[Math.max(0, i - 1)] + 2 * h + high[Math.min(rows, i + 1)]) / 4));
    for (const side of W.both ? [1, -1] : [1]) {
      const c0 = n + share.length; way.forEach(({ q, o, s }, i) => {
        const { hit: [t, u, v] } = seen[i][0], w = {}; [[t[3], 1 - u - v], [t[4], u], [t[5], v]].forEach(([k, f]) => { const a = man.bones[k * 2], b = man.bones[k * 2 + 1]; w[a] = (w[a] || 0) + f * (1 - man.share[k]); w[b] = (w[b] || 0) + f * man.share[k]; });
        const two = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, f]) => [+k, f]).sort((a, b) => a[0] - b[0]); if (two.length < 2) two.push([two[0][0], 0]); const bone = (b) => (side < 0 && b >= 14 ? b - 9 : b), end = i === 0 || i === rows, up = end ? -UNDER : PROUD;
        for (const [x, h, tilt] of [[-WIDE, seen[i][1].out - UNDER, -0.8], [-WIDE * 0.8, even[i] + up, -0.25], [WIDE * 0.8, even[i] + up, 0.25], [WIDE, seen[i][2].out - UNDER, 0.8]]) { const a = go(go(q, s, x), o, h), m = unit(go(o, s, tilt)); p.push(a[0] * side, a[1], a[2]); nor.push(m[0] * side, m[1], m[2]); bones.push(bone(two[0][0]), bone(two[1][0])); share.push(two[1][1] / (two[0][1] + two[1][1])); }
      });
      const at = (i) => p.slice((i - n) * 3, (i - n) * 3 + 3); for (let i = 0; i < rows; i++) { /* only its lit face: the two flanks are 3 mm high, nobody sees them, and he has a budget */ const a = c0 + i * 4 + 1, b = a + 1, c = a + 4, d = a + 5, mid = c0 + (rows >> 1) * 4 + 1, f = dot(cross(sub(at(mid + 1), at(mid)), sub(at(mid + 4), at(mid))), [way[rows >> 1].o[0] * side, way[rows >> 1].o[1], way[rows >> 1].o[2]]) > 0; if (f) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
    }
  }
  const join = (A, B) => { const C = new A.constructor(A.length + B.length); C.set(A); C.set(B, A.length); return C; }, geo = new THREE.BufferGeometry(); for (const [k, w, a] of [['position', 3, p], ['normal', 3, nor], ['aS', 1, new Array(share.length).fill(slot)]]) geo.setAttribute(k, new THREE.BufferAttribute(join(G[k].array, a), w));
  const all = n + share.length > 65535 ? Uint32Array.from([...I, ...idx]) : join(I, idx); geo.setIndex(new THREE.BufferAttribute(all, 1)); return { ...man, geo, bones: join(man.bones, bones), share: join(man.share, share) };
}
