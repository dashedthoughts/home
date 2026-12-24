// NEON KUMITE · the sculptor. Bodies, clothes, hair and hands are modelled as distance fields in code, turned into a mesh, cut cleanly
// where one colour meets another, and given what an animator's cel needs: a normal, a cavity (for the deepest fold), a line weight and
// bone weights. Runs offline in Node only; the game loads the small packs it writes to media/kumite.
import { createRequire } from 'node:module';
const require = createRequire(process.env.MESHOPT || import.meta.url);
const { MeshoptSimplifier } = require('meshoptimizer'); // MIT, used only here, at baking time: npm i meshoptimizer in a scratch folder and set MESHOPT to a file in it
await MeshoptSimplifier.ready; MeshoptSimplifier.useExperimentalFeatures = true;

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, step01 = (a, b, x) => sm((x - a) / (b - a));

// ---------------------------------------------------------------- fields: functions (x, y, z) → distance, each with a bounding sphere so far ones cost nothing
const F = (f, c, r) => { f.c = c; f.r = r; return f; };
const enc = (list) => { let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const s of list) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], s.c[i] - s.r); hi[i] = Math.max(hi[i], s.c[i] + s.r); } const c = mul(add(lo, hi), 0.5); return [c, Math.max(...list.map((s) => len(sub(s.c, c)) + s.r))]; };
export const ball = (c, r) => F((x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r, c, r);
export function cone(a, b, ra, rb = ra) { // a capsule with two radii
  const d = sub(b, a), l2 = dot(d, d) || 1e-6; return F((x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2]; const t = clamp((px * d[0] + py * d[1] + pz * d[2]) / l2, 0, 1); return Math.hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - (ra + (rb - ra) * t); }, mul(add(a, b), 0.5), Math.sqrt(l2) / 2 + Math.max(ra, rb));
}
// an ellipsoid with its long axis along `dir` and its second axis toward `side`
export function egg(c, r, dir = [0, 1, 0], side = [1, 0, 0]) {
  const v = nrm(dir), u = nrm(sub(side, mul(v, dot(side, v)))), w = cross(u, v); const [a, b, d] = r, m = Math.min(a, b, d);
  return F((x, y, z) => { const px = x - c[0], py = y - c[1], pz = z - c[2]; const X = (px * u[0] + py * u[1] + pz * u[2]), Y = (px * v[0] + py * v[1] + pz * v[2]), Z = (px * w[0] + py * w[1] + pz * w[2]); const k0 = Math.hypot(X / a, Y / b, Z / d), k1 = Math.hypot(X / (a * a), Y / (b * b), Z / (d * d)); return k1 < 1e-9 ? -m : (k0 * (k0 - 1)) / k1; }, c, Math.max(a, b, d));
}
export function box(c, h, r = 0.3, dir = [0, 1, 0], side = [1, 0, 0]) {
  const v = nrm(dir), u = nrm(sub(side, mul(v, dot(side, v)))), w = cross(u, v); return F((x, y, z) => { const p = [x - c[0], y - c[1], z - c[2]]; const q = [Math.abs(dot(p, u)) - h[0] + r, Math.abs(dot(p, v)) - h[1] + r, Math.abs(dot(p, w)) - h[2] + r]; return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(...q), 0) - r; }, c, len(h));
}
// a tube swept through points, radius per point, optionally flattened: `flat` scales the thickness along the direction `nf(p)` gives
export function sweep(pts, rs, k = 0) { const L = []; for (let i = 0; i < pts.length - 1; i++) L.push(cone(pts[i], pts[i + 1], rs[i], rs[i + 1])); return L.length === 1 ? L[0] : uni(L, k || Math.min(...rs.filter((r) => r > 0.2)) * 0.6 + 0.05); }
export function curve(P, n = 10) { const out = [], m = P.length - 1; for (let i = 0; i < m; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(m, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; out.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } out.push(P[m].slice()); return out; }
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export function uni(list, k = 0) { // items may be [field, k] to give one its own softness
  const I = list.filter(Boolean).map((q) => (Array.isArray(q) ? q : [q, k])); const [c, r] = enc(I.map((q) => q[0]));
  return F((x, y, z) => { let d = 1e3; for (let i = 0; i < I.length; i++) { const f = I[i][0], kk = I[i][1]; const b = Math.hypot(x - f.c[0], y - f.c[1], z - f.c[2]) - f.r; if (b > d + kk + 0.5) continue; d = smin(d, f(x, y, z), kk); } return d; }, c, r);
}
export const cut = (a, b, k = 0) => F((x, y, z) => -smin(-a(x, y, z), b(x, y, z), k), a.c, a.r);        // a without b
export const both = (a, b, k = 0) => F((x, y, z) => -smin(-a(x, y, z), -b(x, y, z), k), a.c, a.r);     // only where both are
export const off = (a, d) => F((x, y, z) => a(x, y, z) - (typeof d === 'function' ? d(x, y, z) : d), a.c, a.r + 6);
export const half = (n, h) => { const q = nrm(n); return F((x, y, z) => x * q[0] + y * q[1] + z * q[2] - h, [0, 0, 0], 1e3); }; // n·p < h is inside
export const flip = (f) => F((x, y, z) => f(-x, y, z), [-f.c[0], f.c[1], f.c[2]], f.r);
export const field = (f, c, r) => F(f, c, r);

// smooth value noise, for cloth that is never quite flat
const H = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export function noise(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z); let s = 0; for (let i = 0; i < 8; i++) { const a = i & 1, b = (i >> 1) & 1, c = i >> 2; s += H(X + a, Y + b, Z + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); } return s * 2 - 1; }

// ---------------------------------------------------------------- surface nets
export function mesh(f, cell, pad = 2) {
  const lo = f.lo || f.c.map((v) => v - f.r - pad * cell), hi = f.hi || f.c.map((v) => v + f.r + pad * cell); const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1); const [nx, ny, nz] = n; const V = new Float32Array(nx * ny * nz);
  // coarse pass first: blocks far from the surface are never sampled finely
  const B = 6; for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const cx = lo[0] + (i + B / 2) * cell, cy = lo[1] + (j + B / 2) * cell, cz = lo[2] + (k + B / 2) * cell; const d = f(cx, cy, cz); const far = Math.abs(d) > B * cell * 1.75;
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) V[a + nx * (b + ny * c)] = far ? d : f(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], T = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const at = i + nx * (j + ny * k); let m = 0; const v = []; for (let q = 0; q < 8; q++) { const w = V[at + (q & 1) + ((q >> 1) & 1) * nx + (q >> 2) * nx * ny]; v.push(w); if (w < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    let s = [0, 0, 0], c = 0; for (const [a, b] of EDG) if (((m >> a) & 1) !== ((m >> b) & 1)) { const t = v[a] / (v[a] - v[b]); s[0] += mix(a & 1, b & 1, t); s[1] += mix((a >> 1) & 1, (b >> 1) & 1, t); s[2] += mix(a >> 2, b >> 2, t); c++; }
    id[at] = P.length; P.push([lo[0] + (i + s[0] / c) * cell, lo[1] + (j + s[1] / c) * cell, lo[2] + (k + s[2] / c) * cell]);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (len(sub(P[a], P[c])) < len(sub(P[b], P[d]))) { if (fl) T.push([a, c, b], [a, d, c]); else T.push([a, b, c], [a, c, d]); } else if (fl) T.push([a, d, b], [b, d, c]); else T.push([a, b, d], [b, c, d]); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const at = i + nx * (j + ny * k), s = V[at] < 0; const X = 1, Y = nx, Z = nx * ny;
    if (s !== V[at + X] < 0) quad(id[at - Y - Z], id[at - Z], id[at], id[at - Y], !s); if (s !== V[at + Y] < 0) quad(id[at - X - Z], id[at - X], id[at], id[at - Z], !s); if (s !== V[at + Z] < 0) quad(id[at - X - Y], id[at - Y], id[at], id[at - X], !s); }
  // settle every point onto the true surface
  const e = cell * 0.25; for (const p of P) for (let q = 0; q < 2; q++) { const d = f(...p), g = grad(f, p, e); const gl = len(g) || 1; const m = clamp(d / gl, -cell * 0.6, cell * 0.6); for (let i = 0; i < 3; i++) p[i] -= (g[i] / gl) * m; }
  return { P, T };
}
const EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
export const grad = (f, p, e) => [(f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2])) / (2 * e), (f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2])) / (2 * e), (f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)) / (2 * e)];

// ---------------------------------------------------------------- one garment or body part → triangles with everything they need
// part: { f, cell, mats: [[mat, g]], keep, err, bone(p) → [[bone, w]…], line(p), e (normal softness) }
//   mats: painted in order; g(p) < 0 is inside that colour and the mesh is cut exactly on g = 0. The first entry is the ground colour.
//   keep(p) < 0 : what stays; the rest is hidden under something else and thrown away
export function build(part, all) {
  const cell = part.cell; let { P, T } = mesh(part.f, cell); let M = T.map(() => part.mats[0][0]);
  const split = (g, onIn) => { // cut every triangle on g = 0; onIn(mat) for those inside
    const val = P.map((p) => { const v = g(p[0], p[1], p[2]); return Math.abs(v) < 1e-3 ? 1e-3 : v; }); const E = new Map(); const mid = (a, b) => { const key = a < b ? a * 4194304 + b : b * 4194304 + a; let q = E.get(key); if (q === undefined) { let lo = P[a], hi = P[b], vl = val[a]; for (let i = 0; i < 9; i++) { const m = mix3(lo, hi, 0.5), v = g(...m); if (v < 0 === vl < 0) lo = m; else hi = m; } q = P.length; P.push(mix3(lo, hi, 0.5)); val.push(0); E.set(key, q); } return q; };
    const T2 = [], M2 = []; T.forEach((t, i) => { const s = t.map((v) => val[v] < 0), n = s[0] + s[1] + s[2]; const put = (q, inn) => { if (len(cross(sub(P[q[1]], P[q[0]]), sub(P[q[2]], P[q[0]]))) < 1e-5) return; const m = inn ? onIn(M[i]) : M[i]; if (m == null) return; T2.push(q); M2.push(m); }; if (n === 0 || n === 3) return put(t, n === 3); const o = s.findIndex((v) => v === (n === 1)); const a = t[o], b = t[(o + 1) % 3], c = t[(o + 2) % 3], ab = mid(a, b), ac = mid(a, c); put([a, ab, ac], n === 1); put([ab, b, c], n !== 1); put([ab, c, ac], n !== 1); }); T = T2; M = M2; };
  if (part.keep) split((x, y, z) => -part.keep(x, y, z), () => null);
  for (const [m, g] of part.mats.slice(1)) split(g, () => m);
  // weld what the cuts left almost touching, then simplify: every colour border and open edge is locked
  const pos = new Float32Array(P.length * 3); P.forEach((p, i) => pos.set(p, i * 3)); const idx = new Uint32Array(T.length * 3); T.forEach((t, i) => idx.set(t, i * 3));
  const seen = new Map(), lock = new Uint8Array(P.length); T.forEach((t, i) => t.forEach((v) => { if (!seen.has(v)) seen.set(v, M[i]); else if (seen.get(v) !== M[i]) lock[v] = 1; }));
  const nr = P.map((p) => nrm(grad(part.f, p, part.e || cell * 0.7))); const att = new Float32Array(P.length * 3); nr.forEach((n, i) => att.set(n, i * 3));
  const out = { P: [], N: [], M: [], T: [] }; const map = new Map(); const want = part.tris ? Math.round(part.tris * (/^h:|head/.test(part.name) ? 0.9 : 0.74)) : 1e9; // what a phone needs and no more
  for (const m of new Set(M)) { const sub = []; T.forEach((t, i) => { if (M[i] === m) sub.push(...t); }); const src = new Uint32Array(sub); const goal = Math.max(24, Math.floor((want * src.length) / 3 / T.length) * 3); const [res] = MeshoptSimplifier.simplifyWithAttributes(src, pos, 3, att, 3, [cell * (part.nw || 0.6), cell * (part.nw || 0.6), cell * (part.nw || 0.6)], lock, goal, 1, ['LockBorder', 'ErrorAbsolute'].filter((q) => q !== 'ErrorAbsolute')); void lock;
    for (const v of res) { const key = v * 64 + m; let q = map.get(key); if (q === undefined) { q = out.P.length; map.set(key, q); out.P.push(P[v]); out.N.push(nr[v]); out.M.push(m); } out.T.push(q); } }
  // cavity: how much of the way out along the normal is closed off by this part and everything around it
  out.A = out.P.map((p, i) => { const n = out.N[i]; let s = 0; for (const [h, w] of part.ao || [[1, 0.5], [2.6, 0.32], [6, 0.18]]) { const q = add(p, mul(n, h)); s += w * clamp((h - Math.min(part.f(...q), all ? all(...q) : 1e3)) / h, 0, 1); } return clamp(s, 0, 1); });
  out.L = out.P.map((p) => (part.line ? (typeof part.line === 'function' ? part.line(...p) : part.line) : 1));
  out.B = out.P.map((p) => { let w = part.bone(p).filter((q) => q[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 3); const s = w.reduce((a, b) => a + b[1], 0) || 1; w = w.map(([b, v]) => [b, v / s]); while (w.length < 3) w.push([0, 0]); return w; });
  return out;
}
export function merge(list) { const o = { P: [], N: [], M: [], T: [], A: [], L: [], B: [] }; for (const m of list) { const b = o.P.length; for (const k of ['P', 'N', 'M', 'A', 'L', 'B']) for (const v of m[k]) o[k].push(v); for (const t of m.T) o.T.push(t + b); } return o; }

// ---------------------------------------------------------------- packing: 16 bytes a point, 6 a triangle, as base64 in JSON (the host zips JSON)
// a point: x y z int16 (1/160 unit) · normal as two octahedral bytes · material, cavity, line · bones ×3, weights ×2
export function pack(m) {
  const n = m.P.length, b = [...Array(16)].map(() => new Uint8Array(n)); // struct of arrays, deltas: it zips to about half
  const [T, order] = tidy(m.T, n); const S = 56, n6 = (v) => Math.round((v * 0.5 + 0.5) * 63) * 4; let pv = [0, 0, 0];
  order.forEach((v, i) => { const q = m.P[v].map((x) => Math.round(clamp(x * S, -32767, 32767))); q.forEach((x, k) => { const d = (x - pv[k]) & 65535; b[k * 2][i] = d & 255; b[k * 2 + 1][i] = d >> 8; }); pv = q;
    let [x, y, z] = m.N[v]; const s = Math.abs(x) + Math.abs(y) + Math.abs(z); x /= s; y /= s; if (z < 0) { const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), c = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = a; y = c; } b[6][i] = n6(x); b[7][i] = n6(y);
    b[8][i] = m.M[v]; b[9][i] = Math.round((m.A[v] * 255) / 16) * 16 > 255 ? 255 : Math.round((m.A[v] * 255) / 16) * 16; b[10][i] = Math.round(clamp(m.L[v], 0, 2) * 20) * 5; const B = m.B[v]; b[11][i] = B[0][0]; b[12][i] = B[1][0]; b[13][i] = B[2][0]; b[14][i] = Math.round(B[0][1] * 31) * 8; b[15][i] = Math.round(B[1][1] * 31) * 8; });
  const I = new Uint8Array(T.length * 2); let top = 0; T.forEach((v, i) => { const d = top - v; if (!d) top++; // how far back from the newest point: a new one is always nought
    I[i] = d & 255; I[i + T.length] = d >> 8; });
  return { n, t: T.length, v: Buffer.concat(b.map((q) => Buffer.from(q))).toString('base64'), i: Buffer.from(I).toString('base64') };
}
function tidy(T, n) { // points in the order triangles use them
  const at = new Int32Array(n).fill(-1), order = [], out = []; const tri = []; for (let i = 0; i < T.length; i += 3) tri.push([T[i], T[i + 1], T[i + 2]]); // greedy strip-like walk
  const by = Array.from({ length: n }, () => []); tri.forEach((t, i) => t.forEach((v) => by[v].push(i))); const done = new Uint8Array(tri.length); let q = [], cur = 0; const push = (i) => { done[i] = 1; for (const v of tri[i]) { if (at[v] < 0) { at[v] = order.length; order.push(v); } out.push(at[v]); } q = [...tri[i]]; };
  for (let c = 0; c < tri.length; c++) { let nx = -1, bs = -1; for (const v of q) for (const i of by[v]) if (!done[i]) { const s = tri[i].reduce((a, w) => a + (at[w] >= 0 ? 1 : 0), 0); if (s > bs) { bs = s; nx = i; } } if (nx < 0) { while (done[cur]) cur++; nx = cur; } push(nx); } return [out, order];
}
