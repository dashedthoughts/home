// A body of its own for a car the shared loft cannot give its form to: one smooth sheet over a net of points (a bicubic B-spline, one half of the car, mirrored),
// and a knife. The knife cuts the sheet along any line somebody can write down as a distance, so an opening, a shut line or a stripe has a clean edge whatever
// the mesh under it does. A cut may become a hole, a change of colour, or a pocket: its floor sunk in, and walls between floor and skin.
const B = (t) => { const s = 1 - t, t2 = t * t, t3 = t2 * t; return [s * s * s / 6, (3 * t3 - 6 * t2 + 4) / 6, (-3 * t3 + 3 * t2 + 3 * t + 1) / 6, t3 / 6]; };
const dB = (t) => { const s = 1 - t; return [-s * s / 2, (3 * t * t - 4 * t) / 2, (-3 * t * t + 2 * t + 1) / 2, t * t / 2]; };

/** net[i][j] = [x, y, z], i from the middle of the nose round the flank to the middle of the tail, j from the sill over the shoulder to the centre line. at(a, b) = point and normal */
export function sheet(net) {
  const M = net.length, R = net[0].length, W = R + 2, P = new Float64Array((M + 2) * W * 3), put = (i, j, p) => { const k = (i * W + j) * 3; P[k] = p[0]; P[k + 1] = p[1]; P[k + 2] = p[2]; }, flip = ([x, y, z]) => [-x, y, z];
  const row = (c) => [c[0].map((v, d) => 2 * v - c[1][d]), ...c, flip(c[R - 2])];
  for (let i = 0; i < M + 2; i++) (i === 0 ? row(net[1]).map(flip) : i === M + 1 ? row(net[M - 2]).map(flip) : row(net[i - 1])).forEach((p, j) => put(i, j, p));
  const at = (a, b) => {
    a = Math.min(M - 1, Math.max(0, a)); b = Math.min(R - 1, Math.max(0, b)); const i = Math.min(M - 2, Math.floor(a)), j = Math.min(R - 2, Math.floor(b)), u = B(a - i), v = B(b - j), du = dB(a - i), dv = dB(b - j); let x = 0, y = 0, z = 0, ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0;
    for (let p = 0; p < 4; p++) { let k = ((i + p) * W + j) * 3; for (let q = 0; q < 4; q++, k += 3) { const X = P[k], Y = P[k + 1], Z = P[k + 2], w = u[p] * v[q], wa = du[p] * v[q], wb = u[p] * dv[q]; x += X * w; y += Y * w; z += Z * w; ax += X * wa; ay += Y * wa; az += Z * wa; bx += X * wb; by += Y * wb; bz += Z * wb; } }
    let n0 = by * az - bz * ay, n1 = bz * ax - bx * az, n2 = bx * ay - by * ax; const l = Math.hypot(n0, n1, n2) || 1; return [x, y, z, n0 / l, n1 / l, n2 / l]; };
  return { at, M, R };
}

/** lay a mesh on the sheet, then cut it. as, bs = where its lines run. cuts = [{ d(p) }]: below nought is inside. kind(p, inside[]) = what a piece is: a slot number, null for a hole, or a pocket { floor, wall, dir(p) }. A pocket
 * with a cover gets a pane of glass flush with the skin; one with glass: true is a pane itself */
export function* carve(m, g, S, as, bs, cuts, kind) {
  const V = [], add = (a, b) => { const p = S.at(a, b); p.a = a; p.b = b; V.push(p); return V.length - 1; }, w = bs.length; let T = [];
  for (const a of as) for (const b of bs) add(a, b); yield;
  for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < w - 1; j++) { const k = i * w + j, q = [k, k + 1, k + w + 1, k + w]; if ((i + j) & 1) T.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); else T.push([q[0], q[1], q[3]], [q[1], q[2], q[3]]); }
  const edge = []; // for every cut: where its line runs
  for (let c = 0; c < cuts.length; c++) {
    const D = V.map((p) => cuts[c].d(p)), mid = new Map(), out = [], on = new Set(); D.forEach((d, i) => { if (Math.abs(d) < 2e-5) { D[i] = 0; on.add(i); } });
    const cross = (i, j) => { if (i > j) [i, j] = [j, i]; const k = i * 1e6 + j; let v = mid.get(k); if (v != null) return v; let lo = 0, hi = 1; const s = Math.sign(D[i]), A = V[i], E = V[j]; let t = D[i] / (D[i] - D[j]), p; for (let n = 0; n < 7; n++) { const a = A.a + (E.a - A.a) * t, b = A.b + (E.b - A.b) * t; p = S.at(a, b); p.a = a; p.b = b; const d = cuts[c].d(p); if (Math.abs(d) < 1e-5) break; if (Math.sign(d) === s) lo = t; else hi = t; t = (lo + hi) / 2; } V.push(p); D.push(0); v = V.length - 1; on.add(v); mid.set(k, v); return v; };
    for (const t of T) { const s = t.map((i) => Math.sign(D[i])); if (!(s.includes(1) && s.includes(-1))) { out.push(t); continue; }
      const z = s.indexOf(0); if (z >= 0) { const [a, b, e] = [t[z], t[(z + 1) % 3], t[(z + 2) % 3]], x = cross(b, e); out.push([a, b, x], [a, x, e]); continue; }
      const k = s[0] === s[1] ? 2 : s[1] === s[2] ? 0 : 1, a = t[k], b = t[(k + 1) % 3], e = t[(k + 2) % 3], x = cross(a, b), y = cross(a, e); out.push([a, x, y], [x, b, e], [x, e, y]); }
    T = out; edge.push(on); if (c % 3 === 2) yield;
  }
  yield;
  // what every piece is, and out it goes: each kind has its own points, so a colour ends where it ends
  const Bag = () => ({ pos: [], nor: [], slot: [], idx: [] }), out = Bag(), pane = Bag(), { pos, nor, slot, idx } = out, seat = new Map(), what = new Map(); let bag = 0; const id = (o) => { let k = what.get(o); if (k == null) what.set(o, k = ++bag); return k; };
  const put = (o, i, k, dir, s) => { const key = (i * 64 + id(k)) * 2 + (o === pane ? 1 : 0); let v = seat.get(key); if (v == null) { v = o.pos.length / 3; seat.set(key, v); const p = V[i], d = dir ? dir(p) : [0, 0, 0]; o.pos.push(p[0] + d[0], p[1] + d[1], p[2] + d[2]); o.nor.push(p[3], p[4], p[5]); o.slot.push(s); } o.idx.push(v); };
  const near = new Map(), inside = cuts.map(() => false), full = [], halves = [];
  for (const t of T) {
    const [A, E, F] = t.map((i) => V[i]), c = [0, 1, 2, 3, 4, 5].map((d) => (A[d] + E[d] + F[d]) / 3); for (let k = 0; k < cuts.length; k++) inside[k] = cuts[k].d(c) < 0; const k = kind(c, inside); full.push(k);
    for (let e = 0; e < 3; e++) { const i = t[e], j = t[(e + 1) % 3], q = i < j ? i * 1e6 + j : j * 1e6 + i, o = near.get(q); if (o === undefined) near.set(q, [k, i, j]); else if (o[0] !== k) halves.push([o, k, i, j]); }
    if (k == null) continue; const deep = typeof k === 'object', s = deep ? k.floor : k; if (s == null && k.cover == null) continue;
    if (deep && k.cover != null) for (const i of t) put(pane, i, k, null, k.cover); const into = deep && k.glass ? pane : out; for (const i of t) put(into, i, k, deep ? k.dir : null, s);
  }
  yield;
  // the walls of the pockets: from the skin's edge, a hair of roundness, then down to the floor
  const wall = (k, i, j, other) => { // i to j the way round the pocket's own pieces go, so the pocket is on the left of it
    const st = pos.length / 3, at = [V[i], V[j]], tx = at[1][0] - at[0][0], ty = at[1][1] - at[0][1], tz = at[1][2] - at[0][2], from = other && typeof other === 'object' ? other : null;
    for (const p of at) { const o = k.dir(p), base = from ? from.dir(p) : [0, 0, 0], l = Math.hypot(...o) || 1, r = Math.min(0.006 / l, 0.3), inX = p[4] * tz - p[5] * ty, inY = p[5] * tx - p[3] * tz, inZ = p[3] * ty - p[4] * tx;
      let n = [ty * o[2] - tz * o[1], tz * o[0] - tx * o[2], tx * o[1] - ty * o[0]]; const h = (Math.hypot(...n) || 1) * (n[0] * inX + n[1] * inY + n[2] * inZ < 0 ? -1 : 1); n = n.map((x) => x / h);
      for (const f of [0, r, 1]) { pos.push(p[0] + mix(base[0], o[0], f), p[1] + mix(base[1], o[1], f), p[2] + mix(base[2], o[2], f)); nor.push(...(f ? n : [p[3], p[4], p[5]])); slot.push(typeof k.wall === 'function' ? k.wall(p) : k.wall); } }
    for (let r = 0; r < 2; r++) idx.push(st + r, st + r + 1, st + 3 + r + 1, st + r, st + 3 + r + 1, st + 3 + r);
  };
  for (const [[a, i, j], b] of halves) { const A = a && typeof a === 'object', E = b && typeof b === 'object'; if (A && E && a.dir === b.dir) continue; if (A && (!E || (a.over || 0) >= (b.over || 0))) wall(a, j, i, b); else if (E) wall(b, i, j, a); }
  for (const [M, o] of [[m, out], [g, pane]]) { const n = o.pos.length / 3, st = M.c; if (n) M.mirrorX(() => { for (const s of o.slot) M.s.push(s); for (const i of o.idx) M.i.push(st + i); M.room(n, (P, N) => { for (let k = 0; k < n * 3; k++) { P[st * 3 + k] = o.pos[k]; N[st * 3 + k] = o.nor[k]; } }); }); }
  yield;
}
const mix = (a, b, t) => a + (b - a) * t;
/** distance to a closed outline of [u, v] points, below nought inside */
export function outline(pts, round = 0) {
  const n = pts.length; return (u, v) => { let d = 1e9, inside = false; for (let i = 0, j = n - 1; i < n; j = i++) { const [ax, ay] = pts[j], [bx, by] = pts[i], ex = bx - ax, ey = by - ay, t = Math.min(1, Math.max(0, ((u - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey || 1))), x = u - ax - ex * t, y = v - ay - ey * t; d = Math.min(d, x * x + y * y); if ((ay > v) !== (by > v) && u < ax + (ex * (v - ay)) / ey) inside = !inside; } return (inside ? -Math.sqrt(d) : Math.sqrt(d)) - round; };
}
/** the same, through the points on a smooth line. A point marked with a third value stays a corner */
export function loop(pts, k = 6, round = 0) {
  const n = pts.length, out = []; for (let i = 0; i < n; i++) { const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n], a = p1[2] ? p1 : p0, b = p2[2] ? p2 : p3;
    for (let q = 0; q < k; q++) { const t = q / k, f = (d) => { const m1 = p1[2] ? (p2[d] - p1[d]) : (p2[d] - a[d]) / 2, m2 = p2[2] ? (p2[d] - p1[d]) : (b[d] - p1[d]) / 2, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p1[d] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[d] + (t3 - t2) * m2; }; out.push([f(0), f(1)]); } } return outline(out, round);
}
/** distance to an open line of [u, v] points, less half its width: for seams */
export function line(pts, w) { return (u, v) => { let d = 1e9; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], ex = bx - ax, ey = by - ay, t = Math.min(1, Math.max(0, ((u - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey))), x = u - ax - ex * t, y = v - ay - ey * t; d = Math.min(d, x * x + y * y); } return Math.sqrt(d) - w / 2; }; }
/** points on a smooth line through the given ones */
export function smooth(pts, k = 5) { const n = pts.length, out = []; for (let i = 0; i < n - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)]; for (let q = 0; q < k; q++) { const t = q / k, t2 = t * t, t3 = t2 * t; out.push(p1.map((_, d) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3))); } } out.push(pts[n - 1]); return out; }
