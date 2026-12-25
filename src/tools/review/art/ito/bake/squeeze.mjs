// The packing side of render/mesh.js: squeeze({ n, P, N, A, W, I, o, s }) -> the text form. Whole numbers go in, the same whole numbers come out.
import { BASE, CHARS, EDGES, readMesh } from '../../../../../src/games/ito/render/mesh.js';
const put = (v) => { let r = ''; while (v >= BASE) { r += CHARS[BASE + (v % BASE)]; v = Math.floor(v / BASE); } return r + CHARS[v]; }, zag = (v) => (v < 0 ? -v * 2 - 1 : v * 2);
export function squeeze({ P, N, A, W, I, o, s }) {
  const T = I.length / 3, edge = new Map(), done = new Uint8Array(T), id = new Map(), out = { t: '', p: ['', '', ''], q: ['', '', ''], a: ['', '', '', ''], w: ['', '', '', ''] }, E = []; let v = 0, m = 0, from = 0;
  for (let f = 0; f < T; f++) for (let k = 0; k < 3; k++) { const key = I[f * 3 + k] + '_' + I[f * 3 + ((k + 1) % 3)]; if (!edge.has(key)) edge.set(key, []); edge.get(key).push([f, I[f * 3 + ((k + 2) % 3)]]); }
  const point = (i, x, y, z) => { id.set(i, v++);
    for (let k = 0; k < 3; k++) { const g = x < 0 ? 0 : z < 0 ? P[x * 3 + k] : P[x * 3 + k] + P[y * 3 + k] - P[z * 3 + k]; out.p[k] += put(zag(P[i * 3 + k] - g)); out.q[k] += put(zag(N[i * 3 + k] - (x < 0 ? 0 : (N[x * 3 + k] + N[y * 3 + k]) >> 1))); }
    for (let k = 0; k < 4; k++) { const c = A[i * 4 + k]; out.a[k] += put(c === (x < 0 ? 0 : A[x * 4 + k]) ? 0 : x >= 0 && c === A[y * 4 + k] ? 1 : c + 2); out.w[k] += put(zag(W[i * 4 + k] - (x < 0 ? 0 : (W[x * 4 + k] + W[y * 4 + k]) >> 1))); } };
  let last = -1; const third = (i, x, y, z) => { if (id.has(i)) out.t += put(v - id.get(i)); else { out.t += put(0); point(i, x, y, z); last = i; } };
  for (;;) {
    let e = 0, f = -1, x, y, z; for (let k = E.length - 1; k >= 0 && f < 0; k--) { const g = (edge.get(E[k][0] + '_' + E[k][1]) || []).find((q) => !done[q[0]]); if (g) { e = E.length - k; f = g[0]; z = g[1]; } }
    if (e) { const g = E.splice(E.length - e, 1)[0]; x = g[0]; y = g[1]; out.t += put(e); third(z, x, y, g[2]); } else { while (from < T && done[from]) from++; if (from === T) break; f = from; [x, y, z] = [I[f * 3], I[f * 3 + 1], I[f * 3 + 2]]; out.t += put(0); third(x, last, last, -1); third(y, x, x, -1); third(z, x, y, -1); E.push([y, x, z]); }
    done[f] = 1; m++; E.push([x, z, y], [z, y, x]); while (E.length > EDGES) E.shift();
  }
  const d = { n: v, m, o, s, ...out }, r = readMesh(d); // read it back: every point where it was
  for (const [i, j] of id) for (let k = 0; k < 4; k++) if ((k < 3 && (r.N[j * 3 + k] !== N[i * 3 + k] || Math.abs(r.F[j * 3 + k] - (P[i * 3 + k] * s + o[k])) > 1e-6)) || r.A[j * 4 + k] !== A[i * 4 + k] || r.W[j * 4 + k] !== W[i * 4 + k]) throw new Error('squeeze: point ' + i);
  return d;
}
