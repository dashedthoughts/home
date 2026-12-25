// Small skinned meshes as text (packed by tools/review/art/ito/bake/squeeze.mjs). Triangles grow across an edge of one of the last few;
// a new point is told as its distance from where the edge's two ends and the point across it would put it, so nearly every number is tiny.
const CH = [...Array(95)].map((_, i) => String.fromCharCode(32 + i)).filter((c) => !'"\\$`'.includes(c)).slice(0, 90), AT = new Uint8Array(128); CH.forEach((c, i) => { AT[c.charCodeAt(0)] = i; });
export const BASE = 45, CHARS = CH, EDGES = 32;
const reader = (s) => { let i = 0; return () => { let v = 0, k = 1; for (;;) { const c = AT[s.charCodeAt(i++)]; if (c < BASE) return v + c * k; v += (c - BASE) * k; k *= BASE; } }; };
const zig = (v) => (v & 1 ? -((v + 1) >> 1) : v >> 1);
export function readMesh(d) {
  const { n, m } = d, P = new Int32Array(n * 3), N = new Int8Array(n * 3), A = new Uint8Array(n * 4), W = new Uint8Array(n * 4), I = new Uint16Array(m * 3), t = reader(d.t), p = d.p.map(reader), q = d.q.map(reader), a = d.a.map(reader), w = d.w.map(reader), E = []; let v = 0;
  const point = (x, y, z) => { // x, y: the edge, z: across it (-1: none)
    const i = v++; for (let k = 0; k < 3; k++) { const g = x < 0 ? 0 : z < 0 ? P[x * 3 + k] : P[x * 3 + k] + P[y * 3 + k] - P[z * 3 + k]; P[i * 3 + k] = g + zig(p[k]()); N[i * 3 + k] = (x < 0 ? 0 : (N[x * 3 + k] + N[y * 3 + k]) >> 1) + zig(q[k]()); }
    for (let k = 0; k < 4; k++) { const s = a[k](); A[i * 4 + k] = s === 0 ? (x < 0 ? 0 : A[x * 4 + k]) : s === 1 ? A[y * 4 + k] : s - 2; W[i * 4 + k] = (x < 0 ? 0 : (W[x * 4 + k] + W[y * 4 + k]) >> 1) + zig(w[k]()); } return i; };
  for (let f = 0; f < m; f++) {
    const e = t(); let x, y, z; const third = (u, o, c) => { const s = t(); return s ? v - s : point(u, o, c); };
    if (e) { const g = E.splice(E.length - e, 1)[0]; x = g[0]; y = g[1]; z = third(x, y, g[2]); } else { x = third(v ? v - 1 : -1, v - 1, -1); y = third(x, x, -1); z = third(x, y, -1); E.push([y, x, z]); }
    I[f * 3] = x; I[f * 3 + 1] = y; I[f * 3 + 2] = z; E.push([x, z, y], [z, y, x]); while (E.length > EDGES) E.shift();
  }
  const F = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) F[i] = P[i] * d.s + d.o[i % 3];
  return { F, N, A, W, I };
}
