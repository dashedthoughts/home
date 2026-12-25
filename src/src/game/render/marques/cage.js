// A body drawn as one skin. A few hundred points of one half (a cage) are smoothed by subdivision until the surface runs through them, and then every opening is
// sawn out of the finished skin along an exact outline: so an edge is a line, a hole is a hole, and a wall as thick as you like goes in behind it. Paint is laid the same way.
// Half a car: x >= 0, and what lies on x = 0 is smoothed as if the other half were there. Metres, forward is -z.
const EPS = 1e-7;

/** what stands round each point: neighbours along edges, opposite corners, and whether it is on the open edge */
function ring(P, Q) {
  const n = P.length, E = new Map(), K = (a, b) => (a < b ? a * n + b : b * n + a), V = P.map(() => ({ f: [], e: [], b: [] }));
  Q.forEach((q, i) => { for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4], key = K(a, b); let e = E.get(key); if (!e) E.set(key, (e = { a, b, f: [] })); e.f.push(i); V[a].f.push([i, k]); } });
  for (const e of E.values()) { e.mid = P[e.a][0] === 0 && P[e.b][0] === 0; e.open = e.f.length === 1 && !e.mid; for (const [p, q] of [[e.a, e.b], [e.b, e.a]]) { V[p].e.push([q, e]); if (e.open) V[p].b.push(q); } }
  return { E, V, K };
}
/** where the finished skin will pass, for every point of the cage */
function limit(P, Q, R) {
  const { V } = R, out = []; for (let i = 0; i < P.length; i++) { const p = P[i], v = V[i], c = p[0] === 0; let x = 0, y = 0, z = 0;
    if (v.b.length) { const w = v.b.length === 1 ? 2 : 1; for (const j of v.b) { const q = P[j]; x += q[0] * w; y += q[1] * w; z += q[2] * w; } out.push([c ? 0 : (x + 4 * p[0]) / 6, (y + 4 * p[1]) / 6, (z + 4 * p[2]) / 6]); continue; }
    let n = 0, f = 0, g = 0, h = 0; for (const [j, d] of v.e) { const w = c && !d.mid ? 2 : 1, q = P[j]; n += w; x += q[0] * w; y += q[1] * w; z += q[2] * w; } const w = c ? 2 : 1; for (const [k, r] of v.f) { const q = P[Q[k][(r + 2) % 4]]; f += q[0] * w; g += q[1] * w; h += q[2] * w; }
    out.push([c ? 0 : (n * n * p[0] + 4 * x + f) / (n * (n + 5)), (n * n * p[1] + 4 * y + g) / (n * (n + 5)), (n * n * p[2] + 4 * z + h) / (n * (n + 5))]); } return out;
}
/** one step finer: each quad becomes four */
function finer(P, Q) {
  const { E, V, K } = ring(P, Q), out = [], F = Q.map((q) => { const a = P[q[0]], b = P[q[1]], c = P[q[2]], d = P[q[3]]; return [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4]; });
  for (let i = 0; i < P.length; i++) { const p = P[i], v = V[i], c = p[0] === 0; let x = 0, y = 0, z = 0;
    if (v.b.length) { const w = v.b.length === 1 ? 2 : 1; for (const j of v.b) { const q = P[j]; x += q[0] * w; y += q[1] * w; z += q[2] * w; } out.push([c ? 0 : (x + 6 * p[0]) / 8, (y + 6 * p[1]) / 8, (z + 6 * p[2]) / 8]); continue; }
    let n = 0, m = 0, f = 0, g = 0, h = 0; for (const [j, d] of v.e) { const w = c && !d.mid ? 2 : 1, q = P[j]; n += w; x += ((q[0] + p[0]) / 2) * w; y += ((q[1] + p[1]) / 2) * w; z += ((q[2] + p[2]) / 2) * w; } for (const [k] of v.f) { const q = F[k]; m++; f += q[0]; g += q[1]; h += q[2]; }
    out.push([c ? 0 : (f / m + (2 * x) / n + (n - 3) * p[0]) / n, (g / m + (2 * y) / n + (n - 3) * p[1]) / n, (h / m + (2 * z) / n + (n - 3) * p[2]) / n]); }
  const fi = out.length; for (const f of F) out.push(f); for (const e of E.values()) { const a = P[e.a], b = P[e.b]; e.i = out.length; if (e.open) { out.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); continue; } const f = F[e.f[0]]; if (e.mid) { out.push([0, (a[1] + b[1] + 2 * f[1]) / 4, (a[2] + b[2] + 2 * f[2]) / 4]); continue; } const g = F[e.f[1]]; out.push([(a[0] + b[0] + f[0] + g[0]) / 4, (a[1] + b[1] + f[1] + g[1]) / 4, (a[2] + b[2] + f[2] + g[2]) / 4]); }
  const q2 = []; Q.forEach((q, i) => { for (let k = 0; k < 4; k++) q2.push([q[k], E.get(K(q[k], q[(k + 1) % 4])).i, fi + i, E.get(K(q[(k + 3) % 4], q[k])).i]); }); return [out, q2];
}

/** a convex outline with round corners: points [u, v, r], r = how round that corner is */
export function round(pts, seg = 5) {
  const n = pts.length, o = []; for (let i = 0; i < n; i++) { const [x, y, r = 0] = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]; if (!r) { o.push([x, y]); continue; }
    const la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y), k = Math.min(r, la * 0.49, lb * 0.49), p = [x + ((a[0] - x) / la) * k, y + ((a[1] - y) / la) * k], q = [x + ((b[0] - x) / lb) * k, y + ((b[1] - y) / lb) * k];
    for (let j = 0; j <= seg; j++) { const t = j / seg, u = 1 - t; o.push([u * u * p[0] + 2 * u * t * x + t * t * q[0], u * u * p[1] + 2 * u * t * y + t * t * q[1]]); } } return o;
}
export const oval = (x, y, rx, ry, turn = 0, n = 36) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, c = Math.cos(a) * rx, s = Math.sin(a) * ry; return [x + c * Math.cos(turn) - s * Math.sin(turn), y + c * Math.sin(turn) + s * Math.cos(turn)]; });
/** the same outline pulled in (d > 0) or pushed out by d */
export const shrink = (pts, d) => { const n = pts.length, A = area(pts) < 0 ? -1 : 1, L = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(-(q[1] - p[1]) / l) * A, ((q[0] - p[0]) / l) * A]; }); return pts.map((p, i) => { const a = L[(i + n - 1) % n], b = L[i], k = Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + ((a[0] + b[0]) / k) * d, p[1] + ((a[1] + b[1]) / k) * d]; }); };
const area = (o) => o.reduce((s, p, i) => { const q = o[(i + 1) % o.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);

export class Skin {
  /** P = where the skin has to pass, Q = quads between them. Work for a moment, then yield */
  static *make(P, Q, level, small = 0.988, hold = 5) {
    const R = ring(P, Q); let C = P.map((p) => [...p]); for (let k = 0; k < hold; k++) { const L = limit(C, Q, R); C = C.map((c, i) => [P[i][0] === 0 ? 0 : c[0] + P[i][0] - L[i][0], c[1] + P[i][1] - L[i][1], c[2] + P[i][2] - L[i][2]]); }
    yield; let q = Q; for (let k = 0; k < level; k++) { if (k === level - 1) { const w = q; [C, q] = finer(C, q); q.from = w; } else [C, q] = finer(C, q); yield; } const nq = q; C = limit(C, q, ring(C, q)); yield;
    const N = C.map(() => [0, 0, 0]); for (const f of q) { const a = C[f[0]], b = C[f[1]], c = C[f[2]], d = C[f[3]], ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let j = 0; j < 4; j++) { const n = N[f[j]]; n[0] += x; n[1] += y; n[2] += z; } }
    const V = C.map((p, i) => { const n = N[i]; if (p[0] === 0) n[0] = 0; const l = Math.hypot(n[0], n[1], n[2]) || 1; return [p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l]; }), s = new Skin(), tri = (a, b, c) => s.t.push([V[a], V[b], V[c], 0]);
    // Where the skin is nearly flat, small quads are joined: along one of their ways, or both. So a long sharp edge is fine across and coarse along, and a reflection in it is one
    // clean line. Neighbours still share every point, so nothing gapes. small = cosine of how far it may turn inside one joined quad
    const F = nq.from.length, split = new Set(), bent = (a, m, b) => { const p = V[a], q = V[m], r = V[b], w = p[3] * r[3] + p[4] * r[4] + p[5] * r[5]; if (w < small) return true; const x = p[3] + r[3], y = p[4] + r[4], z = p[5] + r[5]; return (x * q[3] + y * q[4] + z * q[5]) / Math.hypot(x, y, z) < 1 - (1 - small) * 0.06; };
    for (let i = 0; i < F; i++) { const k = i * 4, c = [0, 1, 2, 3].map((j) => q[k + j][0]), e = [0, 1, 2, 3].map((j) => q[k + j][1]), o = q[k][2]; if (bent(c[0], e[0], c[1]) || bent(c[3], e[2], c[2]) || bent(e[3], o, e[1])) { split.add(e[0]); split.add(e[2]); } if (bent(c[1], e[1], c[2]) || bent(c[0], e[3], c[3]) || bent(e[0], o, e[2])) { split.add(e[1]); split.add(e[3]); } }
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    for (let i = 0; i < F; i++) { const k = i * 4, c = [0, 1, 2, 3].map((j) => q[k + j][0]), e = [0, 1, 2, 3].map((j) => q[k + j][1]), h = e.map((x) => split.has(x)), n = h.filter(Boolean).length;
      if (!n) quad(...c); else if (n === 2 && h[0] && h[2]) { quad(c[0], e[0], e[2], c[3]); quad(e[0], c[1], c[2], e[2]); } else if (n === 2 && h[1] && h[3]) { quad(c[0], c[1], e[1], e[3]); quad(e[3], e[1], c[2], c[3]); }
      else { const o = []; for (let j = 0; j < 4; j++) { o.push(c[j]); if (h[j]) o.push(e[j]); } const m = q[k][2]; for (let j = 0; j < o.length; j++) tri(o[j], o[(j + 1) % o.length], m); } }
    s.all = s.t; return s;
  }
  constructor() { this.t = []; this.bins = {}; }
  /** saw along a convex outline seen along an axis: ax = the two axes of the outline, may(x, y, z) = which part of the car it may touch. as = a slot: paint the inside. as = null: take it out, and give back what came out and the rim */
  cut(pts, ax, may, as = null) {
    const [u, v] = ax, o = area(pts) < 0 ? [...pts].reverse() : pts, n = o.length, L = o.map((p, i) => { const q = o[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l, (dy * p[0] - dx * p[1]) / l]; });
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y] of o) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const keep = [], out = [], rim = [];
    const d = []; for (const t of this.t) { const a = t[0], b = t[1], c = t[2], s = t[3];
      if ((a[u] < x0 && b[u] < x0 && c[u] < x0) || (a[u] > x1 && b[u] > x1 && c[u] > x1) || (a[v] < y0 && b[v] < y0 && c[v] < y0) || (a[v] > y1 && b[v] > y1 && c[v] > y1) || !may((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3, t)) { keep.push(t); continue; }
      let poly = [a, b, c], tag = [-1, -1, -1]; const off = [];
      for (let k = 0; k < n && poly.length > 2; k++) { const l = L[k], nx = l[0], ny = l[1], w = l[2], N = poly.length; let under = 0, over = 0; for (let i = 0; i < N; i++) { const p = poly[i], q = p[u] * nx + p[v] * ny + w; if (Math.abs(q) < EPS) d[i] = 0; else { d[i] = q; if (q < 0) under++; else over++; } } if (!under) continue; if (!over) { off.push(poly); poly = []; break; }
        const A = [], At = [], B = []; for (let i = 0; i < N; i++) { const j = i + 1 === N ? 0 : i + 1, p = poly[i], q = poly[j], e = d[i], g = d[j]; if (e >= 0) { A.push(p); At.push(e === 0 && g < 0 ? k : tag[i]); } if (e <= 0) B.push(p);
          if ((e > 0 && g < 0) || (e < 0 && g > 0)) { const f = e / (e - g), m = p.length === 6 ? [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f, p[3] + (q[3] - p[3]) * f, p[4] + (q[4] - p[4]) * f, p[5] + (q[5] - p[5]) * f] : p.map((z, h) => z + (q[h] - z) * f); A.push(m); At.push(e > 0 ? k : tag[i]); B.push(m); } }
        off.push(B); poly = A; tag = At; }
      if (poly.length < 3) { keep.push(t); continue; }
      for (const p of off) for (let i = 1; i < p.length - 1; i++) keep.push([p[0], p[i], p[i + 1], s]);
      for (let i = 1; i < poly.length - 1; i++) (as == null ? out : keep).push([poly[0], poly[i], poly[i + 1], as ?? s]);
      if (as == null) poly.forEach((p, i) => { if (tag[i] >= 0) { const l = L[tag[i]], N = [0, 0, 0]; N[u] = l[0]; N[v] = l[1]; rim.push([p, poly[(i + 1) % poly.length], N, s]); } });
    }
    this.t = keep; return { out, rim };
  }
  /** the skin's own point under a finger pushed along axis w at (a, b) of the other two. sg = +1 the side with the greatest w, -1 the least */
  at(w, sg, a, b, near = 0.08) {
    const [u, v] = [[1, 2], [0, 2], [0, 1]][w], S = 0.08, key = `${w}`; let G = this.bins[key];
    if (!G) { G = this.bins[key] = new Map(); for (const t of this.all) { const p = t[0], q = t[1], r = t[2], i1 = Math.floor(Math.max(p[u], q[u], r[u]) / S), j0 = Math.floor(Math.min(p[v], q[v], r[v]) / S), j1 = Math.floor(Math.max(p[v], q[v], r[v]) / S); for (let i = Math.floor(Math.min(p[u], q[u], r[u]) / S); i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 1000 + j; let g = G.get(k); if (!g) G.set(k, (g = [])); g.push(t); } } }
    const look = (a, b) => { let best = null; const g = G.get(Math.floor(a / S) * 1000 + Math.floor(b / S)); if (!g) return best;
      for (let h = 0; h < g.length; h++) { const t = g[h], p = t[0], q = t[1], r = t[2], ru = r[u], rv = r[v], x = q[v] - rv, y = ru - q[u], D = x * (p[u] - ru) + y * (p[v] - rv); if (Math.abs(D) < 1e-12) continue; const l = (x * (a - ru) + y * (b - rv)) / D, m = ((rv - p[v]) * (a - ru) + (p[u] - ru) * (b - rv)) / D, k = 1 - l - m; if (l < -1e-6 || m < -1e-6 || k < -1e-6) continue;
        const far = p[w] * l + q[w] * m + r[w] * k; if (!best || far * sg > best[w] * sg) best = p.length === 6 ? [p[0] * l + q[0] * m + r[0] * k, p[1] * l + q[1] * m + r[1] * k, p[2] * l + q[2] * m + r[2] * k, p[3] * l + q[3] * m + r[3] * k, p[4] * l + q[4] * m + r[4] * k, p[5] * l + q[5] * m + r[5] * k] : p.map((z, i) => z * l + q[i] * m + r[i] * k); } return best; };
    let o = look(a, b); for (let r = 0.01; !o && r < near; r += 0.01) for (let k = 0; k < 8 && !o; k++) o = look(a + Math.cos(k * 0.785) * r, b + Math.sin(k * 0.785) * r); return o;
  }
}
/** the wall behind an edge: to(p) = where each point of the rim goes to. smooth(p) = its own way of facing, for a round hole */
export function wall(rim, to, slot, smooth) { const o = []; for (const [p, q, n] of rim) { const v = (a, z) => [...z, ...(smooth ? smooth(a) : n)], a = v(p, p.slice(0, 3)), b = v(q, q.slice(0, 3)), c = v(q, to(q)), d = v(p, to(p)); o.push([a, b, c, slot], [a, c, d, slot]); } return o; }
/** a grid of points as a smooth sheet, its light worked out from the points themselves. out = which way it looks, roughly */
export function sheet(G, slot, out = [1, 0, 0]) {
  const w = G[0].length, h = G.length, N = []; let s = 0;
  for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) { const a = G[Math.max(0, i - 1)][j], b = G[Math.min(h - 1, i + 1)][j], c = G[i][Math.max(0, j - 1)], d = G[i][Math.min(w - 1, j + 1)], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; N.push(n.map((x) => x / l)); s += (n[0] * out[0] + n[1] * out[1] + n[2] * out[2]) / l; }
  const g = s < 0 ? -1 : 1, V = N.map((n, k) => [...G[Math.floor(k / w)][k % w], n[0] * g, n[1] * g, n[2] * g]), T = []; for (let i = 0; i < h - 1; i++) for (let j = 0; j < w - 1; j++) { const a = V[i * w + j], b = V[(i + 1) * w + j], c = V[(i + 1) * w + j + 1], d = V[i * w + j + 1]; T.push([a, b, c, slot], [a, c, d, slot]); } return T;
}
export const push = (rim, to) => rim.map(([p, q, n, s]) => [[...to(p), 0, 0, 0], [...to(q), 0, 0, 0], n, s]);
/** triangles into a mesh, points shared where they are the same. sides: 0 = as it is, 1 = and its mirror image */
export function lay(M, T, both = true) {
  const at = new Map(), V = [], S = [], I = []; for (const t of T) { const s = t[3]; for (let j = 0; j < 3; j++) { const p = t[j]; let k = at.get(p), q = 0; if (!k) at.set(p, (k = [])); while (q < k.length && k[q] !== s) q += 2; /* [slot, its number, slot, its number ...] */ if (q === k.length) { k.push(s, V.length); V.push(p); S.push(s); } I.push(k[q + 1]); } }
  const st = M.c, n = V.length, w = both ? 2 : 1; for (let g = 0; g < w; g++) for (const s of S) M.s.push(s); for (const i of I) M.i.push(st + i); if (both) for (let i = 0; i < I.length; i += 3) M.i.push(st + n + I[i], st + n + I[i + 2], st + n + I[i + 1]);
  return M.room(n * w, (P, N) => { for (let g = 0; g < w; g++) for (let i = 0, k = (st + g * n) * 3; i < n; i++, k += 3) { const p = V[i], x = g ? -1 : 1; P[k] = p[0] * x; P[k + 1] = p[1]; P[k + 2] = p[2]; N[k] = p[3] * x; N[k + 1] = p[4]; N[k + 2] = p[5]; } });
}
