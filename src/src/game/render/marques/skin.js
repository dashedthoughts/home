// A body of a car's own, for shapes the shared loft in vehicles.js cannot give: one surface f(a, b) -> [x, y, z], and openings CUT out of it.
// The cut follows its line exactly, whatever the grid is, so an edge is an edge; its two sides may then wear different paint, or be two different surfaces;
// and a seam can be folded inwards, which gives the panel its thickness. Every normal comes from the surface itself, so light runs clean up to the edge.
import { clamp, ss } from './tools.js';

/** smooth curve through points, curvature and all: [[t, value or list], ...]. Straight on beyond its ends */
export function spline(p) {
  const many = Array.isArray(p[0][1]), K = many ? p[0][1].map((_, k) => spline(p.map(([t, v]) => [t, v[k]]))) : null; if (many) return (t) => K.map((f) => f(t));
  const n = p.length, m = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) { const h0 = p[i][0] - p[i - 1][0], h1 = p[i + 1][0] - p[i][0], r = 6 * ((p[i + 1][1] - p[i][1]) / h1 - (p[i][1] - p[i - 1][1]) / h0), b = 2 * (h0 + h1) - h0 * c[i - 1]; c[i] = h1 / b; d[i] = (r - h0 * d[i - 1]) / b; }
  for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1];
  return (t) => {
    let i = 0; while (i < n - 2 && t > p[i + 1][0]) i++; const [x0, y0] = p[i], [x1, y1] = p[i + 1], h = x1 - x0;
    if (t < x0) return y0 + (t - x0) * ((y1 - y0) / h - (h * m[1]) / 6); if (t > x1) return y1 + (t - x1) * ((y1 - y0) / h + (h * m[n - 2]) / 6);
    const A = (x1 - t) / h, B = (t - x0) / h; return A * y0 + B * y1 + (((A * A * A - A) * m[i] + (B * B * B - B) * m[i + 1]) * h * h) / 6;
  };
}
/** a smooth line through points on paper, as many points as you like */
export function flow(pts, n = 24) { let s = 0; const f = spline(pts.map((p, i) => { if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return [s, p]; })); return Array.from({ length: n + 1 }, (_, i) => f((i / n) * s)); }
export const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0); return Math.max(a, b) + (k > 0 ? (h * h) / (4 * k) : 0); }, smin = (a, b, k) => -smax(-a, -b, k);

/** a closed outline as a distance: below nothing inside it. Points [x, y], or [x, y, r] with a round corner of its own; bow > 0 rounds the whole line through its points */
export function outline(pts, n = 5) {
  const q = [], N = pts.length; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  pts.forEach(([x, y, r = 0], i) => { if (!r) { q.push([x, y]); return; } const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y), ra = Math.min(r, la * 0.5), rb = Math.min(r, lb * 0.5), A = [x + ((a[0] - x) / la) * ra, y + ((a[1] - y) / la) * ra], B = [x + ((b[0] - x) / lb) * rb, y + ((b[1] - y) / lb) * rb];
    for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; q.push([u * u * A[0] + 2 * u * t * x + t * t * B[0], u * u * A[1] + 2 * u * t * y + t * t * B[1]]); } });
  for (const [x, y] of q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const M = q.length;
  const f = (x, y) => { const far = Math.max(x0 - x, x - x1, y0 - y, y - y1); if (far > 0.12) return far; let d = 1e9, s = 1;
    for (let i = 0, j = M - 1; i < M; j = i++) { const [ax, ay] = q[i], [bx, by] = q[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1), 0, 1), dx = wx - ex * t, dy = wy - ey * t; d = Math.min(d, dx * dx + dy * dy); const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; }
    return s * Math.sqrt(d); };
  f.pts = q; return f;
}

/** the skin itself: points on a grid of a and b, triangles that can be parted along any line, and what is left put into a mesh */
export class Skin {
  constructor(f, as, bs, n = null) { this.f = f; this.n = n; this.a = []; this.b = []; this.p = []; const w = bs.length, t = this.tris = []; this.as = as; this.bs = bs;
    for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < w - 1; j++) { const k = i * w + j; if ((i + j) & 1) t.push(k, k + w, k + w + 1, k, k + w + 1, k + 1); else t.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); } }
  /** works out the points a row at a time */
  *fill() { let i = 0; for (const a of this.as) { for (const b of this.bs) { this.a.push(a); this.b.push(b); this.p.push(this.f(a, b)); } if (i++ % 6 === 5) yield; } }
  /** parts a list of triangles where g(point, a, b) = 0: { in: below it, out: above it, seam: pairs of points along the cut } */
  part(tris, g) {
    const G = new Map(), E = new Map(), val = (i) => { let v = G.get(i); if (v === undefined) { v = g(this.p[i], this.a[i], this.b[i]); if (v === 0) v = 1e-9; G.set(i, v); } return v; }, A = [], B = [], seam = [];
    const mid = (i, j) => { if (i > j) [i, j] = [j, i]; const key = i * 1e6 + j; let k = E.get(key); if (k !== undefined) return k; let lo = 0, hi = 1, gl = val(i), gh = val(j), a, b, p; const ai = this.a[i], bi = this.b[i], da = this.a[j] - ai, db = this.b[j] - bi;
      for (let s = 0; s < 7; s++) { const t = s < 4 ? clamp(lo + ((hi - lo) * gl) / (gl - gh), lo + (hi - lo) * 0.06, hi - (hi - lo) * 0.06) : (lo + hi) / 2; a = ai + da * t; b = bi + db * t; p = this.f(a, b); const v = g(p, a, b); if (Math.abs(v) < 2e-5) break; if (v < 0 === gl < 0) { lo = t; gl = v; } else { hi = t; gh = v; } }
      k = this.p.length; this.p.push(p); this.a.push(a); this.b.push(b); G.set(k, 0); E.set(key, k); return k; };
    for (let t = 0; t < tris.length; t += 3) { const q = [tris[t], tris[t + 1], tris[t + 2]], s = q.map((i) => val(i) < 0), n = s[0] + s[1] + s[2]; if (n === 3) { A.push(...q); continue; } if (n === 0) { B.push(...q); continue; }
      const one = n === 1, k = s.indexOf(one), i = q[k], j = q[(k + 1) % 3], l = q[(k + 2) % 3], x = mid(i, j), y = mid(i, l), [P, Q] = one ? [A, B] : [B, A]; P.push(i, x, y); Q.push(x, j, l, x, l, y); seam.push(one ? [x, y] : [y, x]); }
    return { in: A, out: B, seam };
  }
  /** a strip of a set width on either side of a line, however thin it is: { in: the strip, out: the rest }. lim = only where this is below nothing */
  band(tris, g, w, lim) { const L = lim ? this.part(tris, lim) : { in: tris, out: [] }, A = this.part(L.in, (q, a, b) => g(q, a, b) - w), B = this.part(A.in, (q, a, b) => g(q, a, b) + w); for (const l of [A.out, B.in]) for (const k of l) L.out.push(k); return { in: B.out, out: L.out }; }
  /** nothing cut away, only a row of points laid along each line, so that a crease or a tight bend has an edge of the mesh to lie on */
  along(tris, ...gs) { for (const g of gs) { const r = this.part(tris, g); tris = r.in.concat(r.out); } return tris; }
  normal(a, b, f = this.f, own = this.n) { if (own && f === this.f) return own(a, b, f(a, b)); const e = 6e-4, u = f(a + e, b), v = f(a - e, b), s = f(a, b + e), t = f(a, b - e), ax = u[0] - v[0], ay = u[1] - v[1], az = u[2] - v[2], bx = s[0] - t[0], by = s[1] - t[1], bz = s[2] - t[2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z); return l < 1e-14 ? [0, 1, 0] : [x / l, y / l, z / l]; }
  /** a list of triangles made ready: { p, n, i }. f = another surface over the same grid, sink = metres it lies under its own */
  *take(tris, { f = null, sink = 0, own = null } = {}) { const at = new Map(), p = [], n = [], idx = []; let c = 0; for (const k of tris) { let j = at.get(k); if (j === undefined) { j = p.length / 3; at.set(k, j); const a = this.a[k], b = this.b[k], q = f ? f(a, b) : this.p[k], m = f ? this.normal(a, b, f, null) : (own || this.normal.bind(this))(a, b); if (sink) { const s = m[1] < -0.9 || (q[0] * m[0] + (q[1] - 0.4) * m[1] + q[2] * 0.3 * m[2] < 0) ? -1 : 1; p.push(q[0] - m[0] * sink * s, q[1] - m[1] * sink * s, q[2] - m[2] * sink * s); } else p.push(q[0], q[1], q[2]); n.push(m[0], m[1], m[2]); if (++c % 260 === 0) yield; } idx.push(j); } return { p, n, i: idx }; }
  /** the fold: from a seam, a wall that goes by d(point) = [x, y, z], with round light along it. from = where on that way it starts */
  fold(seam, d, from = 0, f = null) { const at = new Map(), p = [], n = [], idx = [], P = (k) => (f ? f(this.a[k], this.b[k]) : this.p[k]), get = (k) => { let j = at.get(k); if (j === undefined) { j = p.length / 3; at.set(k, j); const q = P(k), v = d(q, this.a[k], this.b[k]); p.push(q[0] + v[0] * from, q[1] + v[1] * from, q[2] + v[2] * from, q[0] + v[0], q[1] + v[1], q[2] + v[2]); n.push(0, 0, 0, 0, 0, 0); } return j; };
    for (const [i, j] of seam) { const a = get(i), b = get(j), A = a * 3, B = b * 3, e = [p[B] - p[A], p[B + 1] - p[A + 1], p[B + 2] - p[A + 2]], v = [p[A + 3] - p[A], p[A + 4] - p[A + 1], p[A + 5] - p[A + 2]], c = [e[1] * v[2] - e[2] * v[1], e[2] * v[0] - e[0] * v[2], e[0] * v[1] - e[1] * v[0]]; for (const k of [A, A + 3, B, B + 3]) for (let s = 0; s < 3; s++) n[k + s] += c[s]; idx.push(a, b, b + 1, a, b + 1, a + 1); }
    for (let k = 0; k < n.length; k += 3) { const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; n[k] /= l; n[k + 1] /= l; n[k + 2] /= l; } return { p, n, i: idx }; }
}
/** puts what take() and fold() made into one of the car's meshes */
export function lay(m, { p, n, i }, slot) { const c = p.length / 3, st = m.c; for (let k = 0; k < c; k++) m.s.push(slot); for (const k of i) m.i.push(st + k); return m.room(c, (P, N) => { for (let k = 0, o = st * 3; k < p.length; k++, o++) { P[o] = p[k]; N[o] = n[k]; } }); }
export { ss };
