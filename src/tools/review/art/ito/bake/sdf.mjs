// A small sculpting kit: signed distances, a surface-nets polygoniser, ambient shade, skin weights and packing.
// Used only to bake the figures of ITO ahead of time (see README in this folder). Pure node, no dependencies but meshoptimizer.
export const V = (x, y, z) => [x, y, z];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mulv = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), norm = (a) => mulv(a, 1 / (len(a) || 1));
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);

// smooth curve through [t, v...] keys (monotone enough for profiles)
export function curve(keys) {
  const n = keys[0].length - 1, o = new Float64Array(n);
  return (t) => {
    let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const A = keys[Math.max(0, i - 1)], B = keys[i], C = keys[i + 1], D = keys[Math.min(keys.length - 1, i + 2)];
    const w = clamp((t - B[0]) / (C[0] - B[0] || 1));
    for (let e = 1; e <= n; e++) { const m0 = i === 0 ? C[e] - B[e] : ((C[e] - A[e]) * (C[0] - B[0])) / (C[0] - A[0]), m1 = i + 2 >= keys.length ? C[e] - B[e] : ((D[e] - B[e]) * (C[0] - B[0])) / (D[0] - B[0]); const w2 = w * w, w3 = w2 * w; o[e - 1] = (2 * w3 - 3 * w2 + 1) * B[e] + (w3 - 2 * w2 + w) * m0 + (3 * w2 - 2 * w3) * C[e] + (w3 - w2) * m1; }
    return o;
  };
}
export function ellipsoid(p, c, r) { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2]; const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2])); return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; }
export function cone(p, a, b, r1, r2) { // round cone
  const ba0 = b[0] - a[0], ba1 = b[1] - a[1], ba2 = b[2] - a[2], pa0 = p[0] - a[0], pa1 = p[1] - a[1], pa2 = p[2] - a[2];
  const l2 = ba0 * ba0 + ba1 * ba1 + ba2 * ba2, h = clamp((pa0 * ba0 + pa1 * ba1 + pa2 * ba2) / (l2 || 1e-9));
  return Math.hypot(pa0 - ba0 * h, pa1 - ba1 * h, pa2 - ba2 * h) - (r1 + (r2 - r1) * h);
}
export function box(p, c, h, r = 0) { const x = Math.abs(p[0] - c[0]) - h[0] + r, y = Math.abs(p[1] - c[1]) - h[1] + r, z = Math.abs(p[2] - c[2]) - h[2] + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; }
// super-ellipse tube along y: prof(y) -> [w, d, cz, cx?]
export function loft(p, prof, y0, y1, e = 2.2, rnd = 0.012) {
  const q = prof(clamp(p[1], y0, y1)), w = q[0], d = q[1], x = Math.abs(p[0] - (q[3] || 0)) / w, z = Math.abs(p[2] - (q[2] || 0)) / d;
  const k = Math.pow(Math.pow(x, e) + Math.pow(z, e), 1 / e), s = (k - 1) * Math.min(w, d) * (0.75 + 0.25 * clamp(k)), cap = Math.max(y0 - p[1], p[1] - y1);
  return smax(s, cap, rnd);
}
// rigid frame helper: rotation as 3 column axes + origin
export function frame(o, rx = 0, ry = 0, rz = 0) { // YXZ order, same as the game
  const c1 = Math.cos(rx), s1 = Math.sin(rx), c2 = Math.cos(ry), s2 = Math.sin(ry), c3 = Math.cos(rz), s3 = Math.sin(rz);
  const X = [c2 * c3 + s2 * s1 * s3, c1 * s3, c2 * s1 * s3 - s2 * c3], Y = [s2 * s1 * c3 - c2 * s3, c1 * c3, s2 * s3 + c2 * s1 * c3], Z = [s2 * c1, -s1, c2 * c1];
  return { o, X, Y, Z, inv: (p) => { const d = sub(p, o); return [dot(d, X), dot(d, Y), dot(d, Z)]; }, fwd: (q) => [o[0] + X[0] * q[0] + Y[0] * q[1] + Z[0] * q[2], o[1] + X[1] * q[0] + Y[1] * q[1] + Z[1] * q[2], o[2] + X[2] * q[0] + Y[2] * q[1] + Z[2] * q[2]] };
}

// ---------- surface nets ----------
export function polygonise(f, lo, hi, h) {
  const n = [0, 1, 2].map((a) => Math.ceil((hi[a] - lo[a]) / h) + 1), [nx, ny, nz] = n, at = (i, j, k) => i + nx * (j + ny * k);
  const F = new Float32Array(nx * ny * nz), p = [0, 0, 0];
  const C = 4; // coarse pass: skip blocks far from the surface
  for (let k = 0; k < nz; k += C) for (let j = 0; j < ny; j += C) for (let i = 0; i < nx; i += C) {
    p[0] = lo[0] + (i + C / 2) * h; p[1] = lo[1] + (j + C / 2) * h; p[2] = lo[2] + (k + C / 2) * h; const d = f(p), far = Math.abs(d) > h * C * 2.6;
    for (let c = k; c < Math.min(nz, k + C); c++) for (let b = j; b < Math.min(ny, j + C); b++) for (let a = i; a < Math.min(nx, i + C); a++) { if (far) F[at(a, b, c)] = d; else { p[0] = lo[0] + a * h; p[1] = lo[1] + b * h; p[2] = lo[2] + c * h; F[at(a, b, c)] = f(p); } }
  }
  const P = [], I = [], id = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; const v = []; for (let c = 0; c < 8; c++) { const e = F[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]; v.push(e); if (e < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, q = 0;
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) { const b = a | bit; if (b === a) continue; if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += (a & 1) + (bit === 1 ? t : 0); y += ((a >> 1) & 1) + (bit === 2 ? t : 0); z += (a >> 2) + (bit === 4 ? t : 0); q++; } }
    id[at(i, j, k)] = P.length; P.push([lo[0] + (i + x / q) * h, lo[1] + (j + y / q) * h, lo[2] + (k + z / q) * h]);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[at(i, j, k)] < 0;
    if (s !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  // settle the vertices on the surface
  const g = grad(f, h * 0.35);
  for (const q of P) for (let r = 0; r < 2; r++) { const d = f(q), e = g(q), s = Math.max(-h, Math.min(h, d)); q[0] -= e[0] * s; q[1] -= e[1] * s; q[2] -= e[2] * s; }
  return { P, I };
}
export const grad = (f, e) => (p) => { const q = [p[0], p[1], p[2]], o = [0, 0, 0]; for (let a = 0; a < 3; a++) { q[a] = p[a] + e; const u = f(q); q[a] = p[a] - e; o[a] = u - f(q); q[a] = p[a]; } return norm(o); };
