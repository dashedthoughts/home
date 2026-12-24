// Things on the street that are made of tube and wire. Same vertex layout as the blocks, so the same paint and light do.
import { ID } from '../core/blocks.js';

export class Wire {
  constructor() { this.pos = []; this.dat = []; this.nor = []; this.idx = []; }
  _v(p, n, id) { const a = Math.abs(n[0]), b = Math.abs(n[1]), c = Math.abs(n[2]), f = b >= a && b >= c ? (n[1] > 0 ? 2 : 3) : a >= c ? (n[0] > 0 ? 0 : 1) : (n[2] > 0 ? 4 : 5); this.pos.push(...p); this.dat.push(id, f, 3, 5); this.nor.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); return this.pos.length / 3 - 1; }
  // a bent pipe through points; r may run from one end to the other
  tube(pts, r0, id, { r1 = r0, seg = 6, shut = false } = {}) {
    const N = pts.length, rows = [], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    for (let i = 0; i < N; i++) {
      const t = norm(sub(pts[shut ? (i + 1) % N : Math.min(N - 1, i + 1)], pts[shut ? (i + N - 1) % N : Math.max(0, i - 1)])), u = norm(cross(t, Math.abs(t[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(t, u), r = r0 + (r1 - r0) * i / (N - 1), row = [];
      for (let s = 0; s < seg; s++) { const a = s / seg * 6.28318, c = Math.cos(a), d = Math.sin(a), n = [u[0] * c + v[0] * d, u[1] * c + v[1] * d, u[2] * c + v[2] * d]; row.push(this._v([pts[i][0] + n[0] * r, pts[i][1] + n[1] * r, pts[i][2] + n[2] * r], n, id)); }
      rows.push(row);
    }
    for (let i = 0; i < (shut ? N : N - 1); i++) for (let s = 0; s < seg; s++) { const a = rows[i], b = rows[(i + 1) % N], q = (s + 1) % seg; this.idx.push(a[s], a[q], b[s], b[s], a[q], b[q]); }
    return this;
  }
  hoop(c, R, r, id, n = 22, seg = 5) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * 6.28318; p.push([c[0], c[1] + Math.sin(a) * R, c[2] + Math.cos(a) * R]); } return this.tube(p, r, id, { seg, shut: true }); }
  // a lump squashed along its axes
  lump(c, s, id, n = 8, m = 5) {
    const rows = []; for (let i = 0; i <= m; i++) { const a = i / m * Math.PI - Math.PI / 2, row = []; for (let k = 0; k < n; k++) { const b = k / n * 6.28318, d = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)], q = [d[0] / s[0], d[1] / s[1], d[2] / s[2]], l = Math.hypot(...q); row.push(this._v([c[0] + d[0] * s[0], c[1] + d[1] * s[1], c[2] + d[2] * s[2]], q.map((v) => v / l), id)); } rows.push(row); }
    for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const q = (k + 1) % n; this.idx.push(rows[i][k], rows[i + 1][k], rows[i][q], rows[i][q], rows[i + 1][k], rows[i + 1][q]); }
    return this;
  }
  mesh() { const n = this.pos.length / 3, lit = new Uint8Array(n * 4); for (let i = 0; i < n; i++) lit[i * 4] = 255; return { pos: new Float32Array(this.pos), dat: new Uint8Array(this.dat), lit, nor: new Int8Array(this.nor), idx: new Uint32Array(this.idx) }; }
}
// a town bicycle, leaning on its stand: step through frame, basket, chain guard, dynamo lamp. Runs along z, 1 unit = 0.5 m
// far: the same from across the street, without spokes and wire
export function bicycle(paint = ID.tileblue, far = false) {
  const w = new Wire(), B = ID.black, S = ID.concrete, a = -1.12, b = 1.12, y = 0.66, R = 0.6;
  if (far) {
    for (const z of [a, b]) w.hoop([0, y, z], R, 0.05, B, 12, 3);
    const n = (p, r, c) => w.tube(p, r, c, { seg: 3 });
    n([[0, 1.4, 0.86], [0, 0.85, 0.35], [0, 0.6, -0.18], [0, 1.62, -0.5]], 0.05, paint); n([[0, 0.6, -0.18], [0, y, a], [0, 1.4, -0.43]], 0.03, paint); n([[0, 1.95, 0.7], [0, 1.3, 0.9], [0, y, b]], 0.03, S); n([[-0.36, 2.02, 0.4], [0, 1.95, 0.7], [0.36, 2.02, 0.4]], 0.028, S); w.lump([0, 1.72, -0.56], [0.15, 0.06, 0.25], B, 4, 2); n([[0, 1.92, 0.92], [0, 1.92, 1.42], [0, 1.56, 1.32], [0, 1.56, 0.96]], 0.02, S);
    return w.mesh();
  }
  for (const z of [a, b]) {
    w.hoop([0, y, z], R, 0.05, B, 26, 6).hoop([0, y, z], R - 0.055, 0.024, S, 20, 4).tube([[-0.09, y, z], [0.09, y, z]], 0.045, S);
    for (let i = 0; i < 9; i++) { const t = i / 9 * 6.283 + 0.2; w.tube([[i % 2 ? 0.05 : -0.05, y + Math.sin(t + 0.3) * 0.04, z + Math.cos(t + 0.3) * 0.04], [0, y + Math.sin(t) * (R - 0.05), z + Math.cos(t) * (R - 0.05)]], 0.006, S, { seg: 3 }); }
    const arc = []; for (let i = 0; i <= 10; i++) { const t = (z < 0 ? 0.35 : 0.15) + i / 10 * 2.6; arc.push([0, y + Math.sin(t) * (R + 0.1), z + Math.cos(t) * (R + 0.1)]); } w.tube(arc, 0.045, S, { seg: 4 }); // mudguard
  }
  const hub = [0, 0.6, -0.18], seat = [0, 1.62, -0.5], neck = [0, 1.62, 0.78], low = [0, 1.4, 0.86];
  w.tube([low, [0, 1.0, 0.55], [0, 0.72, 0.2], hub], 0.045, paint).tube([[0, 1.55, 0.8], [0, 1.16, 0.45], [0, 1.0, 0.1], [0, 1.08, -0.35]], 0.036, paint).tube([hub, seat], 0.04, paint);
  for (const s of [-0.07, 0.07]) w.tube([hub, [s, 0.62, -0.7], [s, y, a]], 0.022, paint, { seg: 4 }).tube([[0, 1.4, -0.43], [s, 1.1, -0.75], [s, y, a]], 0.02, paint, { seg: 4 }).tube([[0, 1.28, 0.9], [s, 1.2, 0.93], [s, y, b]], 0.024, S, { seg: 4 });
  w.tube([[0.06, 0.6, -0.18], [0.06, 0.68, -0.2], [0.06, 0.72, -0.7], [0.06, 0.66, -1.05]], 0.06, paint, { seg: 5 }); // chain guard
  w.hoop([0.05, 0.6, -0.18], 0.15, 0.018, S, 12, 4).tube([[0.1, 0.6, -0.18], [0.14, 0.32, -0.05], [0.28, 0.32, -0.05]], 0.02, S, { seg: 4 }).tube([[-0.1, 0.6, -0.18], [-0.14, 0.88, -0.31], [-0.28, 0.88, -0.31]], 0.02, S, { seg: 4 });
  w.lump([0, 1.72, -0.56], [0.15, 0.06, 0.25], B).tube([neck, [0, 1.95, 0.7]], 0.026, S).tube([[-0.36, 2.02, 0.36], [-0.34, 2.02, 0.5], [-0.12, 1.98, 0.7], [0.12, 1.98, 0.7], [0.34, 2.02, 0.5], [0.36, 2.02, 0.36]], 0.022, S);
  for (const s of [-1, 1]) w.tube([[s * 0.36, 2.02, 0.4], [s * 0.37, 2.0, 0.2]], 0.034, B);
  // the basket: a wire box with a woven side
  const rim = (yy, x, z0, z1, r) => w.tube([[-x, yy, z0], [x, yy, z0], [x, yy, z1], [-x, yy, z1]], r, S, { seg: 4, shut: true }); rim(1.92, 0.3, 0.92, 1.42, 0.018); rim(1.74, 0.28, 0.94, 1.38, 0.009); rim(1.56, 0.25, 0.96, 1.32, 0.012);
  for (let i = 0; i < 7; i++) { const t = i / 6 * 2 - 1; for (const [z0, z1] of [[0.92, 0.96], [1.42, 1.32]]) w.tube([[t * 0.3, 1.92, z0], [t * 0.25, 1.56, z1]], 0.007, S, { seg: 3 }); if (i < 6) for (const s of [-1, 1]) w.tube([[s * 0.3, 1.92, 0.92 + i * 0.1], [s * 0.25, 1.56, 0.96 + i * 0.072]], 0.007, S, { seg: 3 }); }
  w.lump([0, 1.5, 1.08], [0.07, 0.07, 0.09], S, 7, 4).tube([[-0.16, 1.36, -0.78], [0.16, 1.36, -0.78], [0.16, 1.36, -1.4], [-0.16, 1.36, -1.4]], 0.016, S, { seg: 4, shut: true }); for (const s of [-0.12, 0.12]) w.tube([[s, 1.36, -1.3], [s, y, a]], 0.012, S, { seg: 3 });
  w.tube([[0.08, y, a], [0.22, 0.02, a - 0.12], [-0.22, 0.02, a - 0.12], [-0.08, y, a]], 0.022, S, { seg: 4 });
  return w.mesh();
}
