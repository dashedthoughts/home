// parts -> one small skinned mesh as JSON (quantised, packed by squeeze.mjs)
import { polygonise, grad, clamp, sub, len, dot, norm, cross } from './sdf.mjs';
import { squeeze } from './squeeze.mjs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const req = createRequire(process.env.MESHOPT ? process.env.MESHOPT + '/x.js' : import.meta.url);
const { MeshoptSimplifier } = await import(pathToFileURL(req.resolve('meshoptimizer')).href);
await MeshoptSimplifier.ready;

const segDist = (p, a, b) => { const ab = sub(b, a), t = clamp(dot(sub(p, a), ab) / (dot(ab, ab) || 1e-9)); return len(sub(p, [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t])); };

// part: { f, lo, hi, h, region, keep(p) (drop hidden triangles), bones: [[index, a, b, R]], skin(p) -> [[bone, w]...], loose(p), tris, err, eps, nor(p, n), ao: false }
export function buildParts(parts, occ) {
  const out = { P: [], N: [], A: [], W: [], I: [] }, whole = new Map();
  for (const q of parts) {
    // parts cut from one body share its polygons, so a seam between them never opens: cut(p) < 0 belongs to this part
    let m; if (q.of) { m = whole.get(q.of); if (!m) { const o = q.of; m = polygonise(o.f, o.lo, o.hi, o.h); const C = (k) => o.pick([0, 1, 2].map((a) => (m.P[m.I[k]][a] + m.P[m.I[k + 1]][a] + m.P[m.I[k + 2]][a]) / 3)); m.who = []; for (let k = 0; k < m.I.length; k += 3) m.who.push(C(k)); whole.set(q.of, m); } const J = []; for (let k = 0; k < m.I.length; k += 3) if (m.who[k / 3] === q.name) J.push(m.I[k], m.I[k + 1], m.I[k + 2]); m = { P: m.P, I: J }; } else m = polygonise(q.f, q.lo, q.hi, q.h);
    let I = m.I; if (q.keep) { const J = []; for (let k = 0; k < I.length; k += 3) { const a = m.P[I[k]], b = m.P[I[k + 1]], c = m.P[I[k + 2]]; if (q.keep([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3])) J.push(I[k], I[k + 1], I[k + 2]); } I = J; }
    const pos = new Float32Array(m.P.flat()); let idx = new Uint32Array(I);
    const want = Math.min(idx.length, (q.tris || 1000) * 3); let err = 0;
    if (want < idx.length) [idx, err] = MeshoptSimplifier.simplify(idx, pos, 3, want, q.err || 0.02, q.of ? ['LockBorder'] : []);
    const map = new Map(), base = out.P.length, g = grad(q.nf || q.f, q.eps || 0.006); let n = 0;
    for (const i of idx) {
      if (!map.has(i)) {
        map.set(i, base + n++); const p = m.P[i]; let no = g(p); if (q.nor) no = norm(q.nor(p, no)); out.P.push(p); out.N.push(no);
        let S; if (q.skin) S = q.skin(p); else { S = q.bones.map(([b, a, c, R]) => [b, 1 / Math.pow(Math.max(0.004, segDist(p, a, c) - (R || 0)), q.pow || 5)]); }
        S = S.filter((s) => s[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3); let t = 0; for (const s of S) t += s[1]; for (const s of S) s[1] /= t; while (S.length < 3) S.push([S[0][0], 0]);
        let ao = 1; if (occ && q.ao !== false) { let o = 0, w = 0; for (const [d, k] of [[0.015, 0.8], [0.035, 1], [0.07, 0.8], [0.12, 0.6]]) { const s = occ([p[0] + no[0] * d, p[1] + no[1] * d, p[2] + no[2] * d]); o += clamp((d - s) / d) * k; w += k; } ao = clamp(1 - (o / w) * 1.15); }
        out.A.push(S[0][0], S[1][0], S[2][0], typeof q.region === 'function' ? q.region(p) : q.region);
        out.W.push(Math.round(S[0][1] * 255), Math.round(S[1][1] * 255), Math.round(ao * 255), Math.round(clamp(q.loose ? q.loose(p) : 0) * 255));
      }
      out.I.push(map.get(i));
    }
    console.log(`${(q.name || '').padEnd(12)} ${String(m.I.length / 3).padStart(6)} -> ${String(idx.length / 3).padStart(5)} tris, ${n} verts, err ${err.toFixed(4)}`);
  }
  return out;
}
// grid: how fine the points are told (12: under a tenth of a millimetre on a head; the body 16)
export function packMesh(o, grid = 12) {
  const n = o.P.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of o.P) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); }
  const at = lo.map((e) => +e.toFixed(5)), s = +(Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / (2 ** grid - 1)).toPrecision(9), P = new Int32Array(n * 3), N = new Int8Array(n * 3);
  o.P.forEach((p, i) => { for (let a = 0; a < 3; a++) P[i * 3 + a] = Math.round((p[a] - at[a]) / s); }); o.N.forEach((q, i) => { for (let a = 0; a < 3; a++) N[i * 3 + a] = Math.round(q[a] * 127); });
  return squeeze({ P, N, A: Uint8Array.from(o.A), W: Uint8Array.from(o.W), I: Uint32Array.from(o.I), o: at, s });
}
