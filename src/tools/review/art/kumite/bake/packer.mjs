// The other half of src/games/kumite/pack.js: bodies into zipped streams.
import z from 'node:zlib'; import { CH, walk, guess, open } from '../../../../../src/games/kumite/pack.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// a point: place in 1/56 unit · normal as two octahedral numbers of 8 bits · colour, hollow, line · three bones, two weights
export function quant(m) { const n = m.P.length, P = new Int32Array(n * 3), N = new Uint8Array(n * 2), A = new Uint8Array(n * 8), n6 = (v) => Math.round((v * 0.5 + 0.5) * 255);
  for (let v = 0; v < n; v++) { m.P[v].forEach((x, k) => { P[v * 3 + k] = Math.round(clamp(x * 56, -32767, 32767)); }); let [x, y, w] = m.N[v]; const s = Math.abs(x) + Math.abs(y) + Math.abs(w); x /= s; y /= s; if (w < 0) { const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), c = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = a; y = c; } N[v * 2] = n6(x); N[v * 2 + 1] = n6(y);
    const B = m.B[v]; A.set([m.M[v], Math.round(m.A[v] * 15), Math.round(clamp(m.L[v], 0, 2) * 20), B[0][0], B[1][0], B[2][0], Math.round(B[0][1] * 31), Math.round(B[1][1] * 31)], v * 8); } return { n, P, N, A, T: m.T }; }
export function seal(parts) { // { name: quantised }
  const S = Array.from({ length: CH }, () => []), p = [];
  for (const name in parts) { const m = parts[name], nt = m.T.length / 3, tri = []; for (let i = 0; i < nt; i++) tri.push([m.T[i * 3], m.T[i * 3 + 1], m.T[i * 3 + 2]]);
    const E = new Map(); tri.forEach((t, i) => { for (let k = 0; k < 3; k++) { const key = t[k] * 1e6 + t[(k + 1) % 3]; const l = E.get(key); if (l) l.push(i); else E.set(key, [i]); } });
    const done = new Uint8Array(nt), at = new Int32Array(m.n).fill(-1), order = [], wait = [], words = []; let cur = 0, want = -1; const P = new Int32Array(m.n * 3), N = new Uint8Array(m.n * 2), A = new Uint8Array(m.n * 8);
    const code = (v, VF, vp, top) => { const w = at[v]; if (w < 0) return 0; for (let k = 1; k < 15; k++) if (VF[(vp + 14 - k) % 14] === w) return k; words.push(top - 1 - w); return 15; };
    const say = (c) => { S[0].push(c); return c; };
    const next = (EF, VF, ep, vp, top) => { if (wait.length) { want = wait.shift(); return say(240 + code(want, VF, vp, top)); }
      let best = null; for (let e = 0; e < 15; e++) { const q = ((ep + 14 - e) % 15) * 3, a = EF[q], b = EF[q + 1]; if (a < 0) continue; for (const i of E.get(order[a] * 1e6 + order[b]) || []) if (!done[i]) { const v = tri[i].find((x) => x !== order[a] && x !== order[b]); if (v === undefined) continue; const w = at[v]; let s = e * 0.6 + (w < 0 ? 3 : 6); if (w >= 0) for (let k = 1; k < 15; k++) if (VF[(vp + 14 - k) % 14] === w) { s = e * 0.6 + k * 0.1 - 4; break; } if (!best || s < best[0]) best = [s, i, e, v]; } }
      if (best) { done[best[1]] = 1; want = best[3]; return say(best[2] * 16 + code(want, VF, vp, top)); }
      while (done[cur]) cur++; done[cur] = 1; const t = tri[cur]; wait.push(t[1], t[2]); want = t[0]; return say(240 + code(want, VF, vp, top)); };
    walk(nt, next, () => { const w = words.shift(); S[1].push(w & 255); S[2].push(w >> 8); return w; }, (v, a, b, d) => { const o = want; at[o] = v; order[v] = o;
      for (let k = 0; k < 3; k++) { const x = m.P[o * 3 + k], r = x - guess(P, a, b, d, k), zz = ((r << 1) ^ (r >> 31)) & 0xffff; P[v * 3 + k] = x; S[3 + k * 2].push(zz & 255); S[4 + k * 2].push(zz >> 8); }
      for (let k = 0; k < 2; k++) { N[v * 2 + k] = m.N[o * 2 + k]; S[9 + k].push((m.N[o * 2 + k] - (a < 0 ? 0 : (N[a * 2 + k] + N[b * 2 + k]) >> 1)) & 255); }
      for (let k = 0; k < 8; k++) { A[v * 8 + k] = m.A[o * 8 + k]; S[k < 3 ? 11 + k : k < 6 ? 14 : k < 7 ? 15 : 16].push((m.A[o * 8 + k] - (a < 0 ? 0 : A[a * 8 + k])) & 255); } }, () => {});
    p.push([name, order.length, nt * 3]); }
  const J = { p, s: S.map((q) => [q.length, z.deflateRawSync(Buffer.from(q), { level: 9, memLevel: 9 }).toString('base64')]) };
  const back = open(J); // prove it: the same triangles come out as went in
  for (const name in parts) { const m = parts[name], b = back[name]; const key = (P, N, A, a, i, c) => { const f = (v) => [...P.slice(v * 3, v * 3 + 3), ...N.slice(v * 2, v * 2 + 2), ...A.slice(v * 8, v * 8 + 8)].join(); const t = [f(a), f(i), f(c)]; return [0, 1, 2].map((r) => [t[r], t[(r + 1) % 3], t[(r + 2) % 3]].join('|')).sort()[0]; }; const X = [], Y = [];
    for (let i = 0; i < m.T.length; i += 3) { X.push(key(m.P, m.N, m.A, m.T[i], m.T[i + 1], m.T[i + 2])); Y.push(key(b.P, b.N, b.A, b.I[i], b.I[i + 1], b.I[i + 2])); } if (X.sort().join() !== Y.sort().join()) throw new Error('packer: ' + name + ' does not come back the same'); }
  return J;
}
