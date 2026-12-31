// The wipers of the cars. One set for each car, moved on the glass as real ones are: an arm on a pivot under the back edge of the bonnet, a blade held at a joint in its
// middle and a little askew to the arm, a rubber lip that lies on the glass from end to end. From the seat and from outside it is the same drawing on another pane.
// The glass is rolled out flat: a = metres across (along the bend of the pane), b = metres up it from the middle of its foot. There a blade is a straight line and a
// sweep is a turn, so the shader of the glass (cockpit.js) knows to the millimetre where the lip has been. The driver sits on the right: at rest all blades point left.
import * as THREE from 'three';

const { PI, sin, cos, hypot, min, max, abs, atan2, asin } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const TRIM = 2, RUBBER = 3; // the slots of vehicles.js

/** pivot = where it turns, on the flat glass. arm = metres to the joint. blade = [metres from the joint inwards, outwards]. askew = how far the blade leans from the arm.
 *  rest, far = where the arm lies and where it turns round (0 = flat to the left, a quarter turn = upright). bow = a sprung bridge with claws, as they were made until about 2005; the others are one flat spring.
 *  Two arms on one rod, side by side, or one big one from the middle: whichever the kind of car has. For yoru, ryusei, vespera, aliseo and tenrai the pivots, the reach and the way they lie at rest are read off photographs of such cars, as near as the pane lets them be */
export const WIPERS = {
  wedge: [{ pivot: [0.58, -0.024], arm: 0.42, blade: [0.27, 0.28], askew: -0.14, rest: 0.12, far: 1.66 }, { pivot: [-0.03, -0.048], arm: 0.4, blade: [0.25, 0.255], askew: -0.15, rest: 0.21, far: 1.75 }],
  yoru: [{ pivot: [0.52, -0.023], arm: 0.36, blade: [0.265, 0.265], askew: -0.142, rest: 0.133, far: 1.752, bow: true }, { pivot: [-0.06, -0.042], arm: 0.331, blade: [0.25, 0.25], askew: -0.155, rest: 0.226, far: 1.842, bow: true }],
  ryusei: [{ pivot: [0.655, -0.029], arm: 0.498, blade: [0.252, 0.252], askew: -0.115, rest: 0.109, far: 1.52, bow: true }, { pivot: [0.03, -0.048], arm: 0.481, blade: [0.252, 0.252], askew: -0.128, rest: 0.18, far: 1.7, bow: true }],
  vespera: [{ pivot: [0.669, -0.025], arm: 0.53, blade: [0.254, 0.254], askew: -0.119, rest: 0.096, far: 1.55, bow: true }, { pivot: [-0.18, -0.036], arm: 0.321, blade: [0.23, 0.23], askew: -0.147, rest: 0.228, far: 1.85, bow: true }],
  aliseo: [{ pivot: [0.4, 0.052], arm: 0.377, blade: [0.271, 0.271], askew: -0.058, rest: 0.032, far: 1.857 }, { pivot: [-0.29, 0.007], arm: 0.254, blade: [0.2, 0.2], askew: -0.122, rest: 0.672, far: 2.198 }],
  sturm: [{ pivot: [0.529, 0.063], arm: 0.369, blade: [0.259, 0.179], askew: -0.127, rest: 0.058, far: 1.629 }, { pivot: [0.109, -0.031], arm: 0.332, blade: [0.256, 0.292], askew: -0.152, rest: 0.325, far: 1.909 }],
  colosse: [{ pivot: [0.51, 0.133], arm: 0.447, blade: [0.233, 0.238], askew: -0.132, rest: 0.082, far: 1.784 }, { pivot: [0.073, -0.029], arm: 0.303, blade: [0.162, 0.215], askew: -0.119, rest: 0.413, far: 2.453 }],
  tenrai: [{ pivot: [0.001, -0.027], arm: 0.44, blade: [0.295, 0.295], askew: -0.098, rest: 0.3, far: 2.607, big: true }],
  skadi: [{ pivot: [0.2, -0.036], arm: 0.5, blade: [0.35, 0.35], askew: -0.02, rest: 0.38, far: 2.03, big: true }],
};

/** the same sets as they stand outside: the screen of a body is a little narrower than the pane of its cabin, so each is laid on that glass by itself. The others are the set of the seat, trimmed: [size, how much of the sweep, metres up the glass] */
const TRIMMED = { wedge: [1, 0.96, 0.02], sturm: [1, 0.98, 0], colosse: [0.98, 0.98, 0], skadi: [0.76, 1, 0] };
export const OUTSIDE = {
  yoru: [{ pivot: [0.52, 0.005], arm: 0.382, blade: [0.261, 0.261], askew: -0.17, rest: 0.173, far: 1.559, bow: true }, { pivot: [-0.06, -0.037], arm: 0.334, blade: [0.251, 0.251], askew: -0.122, rest: 0.378, far: 1.855, bow: true }],
  ryusei: [{ pivot: [0.599, -0.025], arm: 0.453, blade: [0.235, 0.235], askew: -0.136, rest: 0.3, far: 1.263, bow: true }, { pivot: [0.042, -0.036], arm: 0.414, blade: [0.234, 0.234], askew: -0.118, rest: 0.371, far: 1.692, bow: true }],
  vespera: [{ pivot: [0.586, -0.043], arm: 0.441, blade: [0.236, 0.236], askew: -0.078, rest: 0.186, far: 1.24, bow: true }, { pivot: [-0.144, -0.037], arm: 0.295, blade: [0.221, 0.221], askew: -0.135, rest: 0.394, far: 1.823, bow: true }],
  aliseo: [{ pivot: [0.4, 0.046], arm: 0.38, blade: [0.27, 0.27], askew: -0.068, rest: 0.033, far: 1.85 }, { pivot: [-0.299, 0], arm: 0.251, blade: [0.2, 0.2], askew: -0.112, rest: 0.655, far: 2.187 }],
  tenrai: [{ pivot: [-0.017, -0.033], arm: 0.397, blade: [0.287, 0.287], askew: -0.069, rest: 0.658, far: 2.573, big: true }],
  ...Object.fromEntries(Object.entries(TRIMMED).map(([k, [s, f, up]]) => [k, WIPERS[k].map((w) => ({ ...w, pivot: [w.pivot[0] * s, w.pivot[1] + up], arm: w.arm * s, blade: w.blade.map((x) => x * s), far: mix(w.rest, w.far, f) }))])),
};

// ---------------------------------------------------------------- the glass, rolled out
/** a smooth sheet laid through points [x, y, z] of a pane. foot = the middle of its lower edge, up = the way up the glass there. at(a, b, out) -> point; flat(p) -> [a, b] */
export function sheet(points, foot, up) {
  const l = hypot(up[1], up[2]), dy = up[1] / l, dz = up[2] / l, nx = 5, nb = 5, N = nx * nb, A = Array.from({ length: N }, () => new Float64Array(N + 1)), f = new Float64Array(N);
  const span = max(...points.map((p) => (p[1] - foot[1]) * dy + (p[2] - foot[2]) * dz)), tall = clamp(span, 0.3, 1.3), wide = 0.7;
  const base = (x, b) => { const q = (x / wide) ** 2, v = b / tall; let u = 1; for (let i = 0; i < nx; i++) { let w = u; for (let j = 0; j < nb; j++) { f[i * nb + j] = w; w *= v; } u *= q; } return f; };
  for (const p of points) { const b = (p[1] - foot[1]) * dy + (p[2] - foot[2]) * dz, h = (p[1] - foot[1]) * dz - (p[2] - foot[2]) * dy; base(p[0], b); for (let i = 0; i < N; i++) { for (let j = 0; j < N; j++) A[i][j] += f[i] * f[j]; A[i][N] += f[i] * h; } }
  for (let i = 0; i < N; i++) A[i][i] += 1e-7 * points.length; // calm where there are few points
  for (let i = 0; i < N; i++) { let k = i; for (let j = i + 1; j < N; j++) if (abs(A[j][i]) > abs(A[k][i])) k = j; [A[i], A[k]] = [A[k], A[i]]; for (let j = 0; j < N; j++) if (j !== i) { const m = A[j][i] / A[i][i]; for (let c = i; c <= N; c++) A[j][c] -= m * A[i][c]; } }
  const C = A.map((r, i) => r[N] / r[i]), raw = (x, b) => { base(x, b); let s = 0; for (let i = 0; i < N; i++) s += C[i] * f[i]; return s; }, h = (x, b) => { const c = clamp(b, 0, tall); return c === b ? raw(x, b) : raw(x, c) + ((b - c) * (raw(x, c ? c : 0.02) - raw(x, c ? c - 0.02 : 0))) / 0.02; }; // under the foot and over the head it goes straight on
  // metres along the bend, measured at a third of the height
  const M = 48, X = 0.96, T = new Float64Array(M + 1); for (let i = 1; i <= M; i++) { const x0 = ((i - 1) / M) * X, x1 = (i / M) * X; T[i] = T[i - 1] + hypot(x1 - x0, h(x1, tall / 3) - h(x0, tall / 3)); }
  const over = (x) => { const u = (abs(x) / X) * M, i = min(M - 1, u | 0); return (x < 0 ? -1 : 1) * mix(T[i], T[i + 1], u - i); }, back = (a) => { const s = abs(a); let i = 0; while (i < M - 1 && T[i + 1] < s) i++; return ((a < 0 ? -1 : 1) * (i + (s - T[i]) / (T[i + 1] - T[i])) * X) / M; };
  return { tall, up: [0, dy, dz], at(a, b, o) { const x = back(a), v = h(x, b); o[0] = x; o[1] = foot[1] + dy * b + dz * v; o[2] = foot[2] + dz * b - dy * v; return o; }, flat: (p) => [over(p[0]), (p[1] - foot[1]) * dy + (p[2] - foot[2]) * dz], off: (p) => (p[1] - foot[1]) * dz - (p[2] - foot[2]) * dy - h(p[0], (p[1] - foot[1]) * dy + (p[2] - foot[2]) * dz) };
}
/** the pane of a cabin (kit.js, pane): its sheet, and its own places on it in place of the metres it came with */
export function rollOut(g) {
  const P = g.attributes.position, G = g.attributes.aG, pts = []; for (let i = 0; i < P.count; i++) pts.push([P.getX(i), P.getY(i), P.getZ(i)]);
  const mid = pts.filter((p) => abs(p[0]) < 0.02).sort((p, q) => p[1] - q[1]), foot = mid[0], top = mid[mid.length - 1], S = sheet(pts, foot, [0, top[1] - foot[1], top[2] - foot[2]]);
  pts.forEach((p, i) => G.setXY(i, ...S.flat(p))); return S;
}
/** the screen of a body, seen from above: the highest skin over each place, from where the glass begins in the middle to under the roof */
export function screenOf(glass, body) {
  const nx = 27, nz = 60, x0 = -0.65, dx = 1.3 / (nx - 1), z0 = -1.5, dz = 1.5 / (nz - 1), top = [new Float32Array(nx * nz).fill(-1), new Float32Array(nx * nz).fill(-1)];
  [glass, body].forEach((g, k) => { const P = g.attributes.position.array, I = g.index.array, T = top[k]; for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, za = P[a + 2]; if (za < z0 - 0.3 || za > 0.3 || P[a + 1] < 0.5) continue; const b = I[t + 1] * 3, c = I[t + 2] * 3, xa = P[a], xb = P[b], xc = P[c], zb = P[b + 2], zc = P[c + 2], d = (zb - zc) * (xa - xc) + (xc - xb) * (za - zc); if (d < 1e-9 && d > -1e-9) continue;
    const i0 = max(0, Math.ceil((min(xa, xb, xc) - x0) / dx)), i1 = min(nx - 1, Math.floor((max(xa, xb, xc) - x0) / dx)), j0 = max(0, Math.ceil((min(za, zb, zc) - z0) / dz)), j1 = min(nz - 1, Math.floor((max(za, zb, zc) - z0) / dz));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const X = x0 + i * dx - xc, Z = z0 + j * dz - zc, u = ((zb - zc) * X + (xc - xb) * Z) / d, v = ((zc - za) * X + (xa - xc) * Z) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue; const y = u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[c + 1]; if (y > T[i * nz + j]) T[i * nz + j] = y; } } });
  const [G, B] = top, m = (nx - 1) / 2, clear = (i, j) => G[i * nz + j] > 0.6 && G[i * nz + j] > B[i * nz + j] - 0.004; let j0 = 0; while (j0 < nz - 12 && !(clear(m, j0) && clear(m, j0 + 1) && clear(m, j0 + 2))) j0++;
  const at = (i, j) => [x0 + i * dx, G[i * nz + j], z0 + j * dz], foot = at(m, j0), j1 = min(nz - 1, j0 + Math.round(0.55 / dz)), pts = []; for (let i = 0; i < nx; i++) for (let j = j0; j <= j1; j++) if (clear(i, j)) pts.push(at(i, j));
  const far = at(m, j0 + Math.round(0.4 / dz)); return sheet(pts, foot, [0, far[1] - foot[1], far[2] - foot[2]]);
}

// ---------------------------------------------------------------- the drawing: points as [along the arm, towards the way it turns, off the glass]
function draw(set) {
  const p = [], n = [], s = [], ix = [], who = [];
  set.forEach((w, k) => {
    const c = cos(w.askew), q = sin(w.askew), on = (u, v = 0) => [w.arm + u * c - v * q, u * q + v * c], big = w.big ? 1.15 : 1;
    /** a bar through [t, side, height, half its width, half its thickness], n flat sides, closed at its ends */
    const bar = (rows, slot, sides = 6, turn = 0) => { const st = p.length / 3, R = rows.length; for (let i = 0; i < R; i++) { const [t, v, l, hw, hh] = rows[i], a = rows[max(0, i - 1)], b = rows[min(R - 1, i + 1)], L = hypot(b[0] - a[0], b[1] - a[1]) || 1, ex = (b[0] - a[0]) / L, ey = (b[1] - a[1]) / L; for (let j = 0; j <= sides; j++) { const g = turn + (j / sides) * PI * 2, u = cos(g) * hw, y = sin(g) * hh, nu = cos(g) / hw, ny = sin(g) / hh, m = hypot(nu, ny); p.push(t - ey * u, v + ex * u, l + y); n.push((-ey * nu) / m, (ex * nu) / m, ny / m); s.push(slot); who.push(k); } }
      for (let i = 0; i < R - 1; i++) for (let j = 0; j < sides; j++) { const a = st + i * (sides + 1) + j, b = a + sides + 1; ix.push(a, a + 1, b + 1, a, b + 1, b); }
      for (const [i, d] of [[0, -1], [R - 1, 1]]) { const f = p.length / 3, a = rows[d < 0 ? 0 : R - 2], b = rows[d < 0 ? 1 : R - 1], L = hypot(b[0] - a[0], b[1] - a[1]) || 1, o = st + i * (sides + 1); for (let j = 0; j < sides; j++) { const e = (o + j) * 3; p.push(p[e], p[e + 1], p[e + 2]); n.push((d * (b[0] - a[0])) / L, (d * (b[1] - a[1])) / L, 0); s.push(slot); who.push(k); } for (let j = 1; j < sides - 1; j++) d > 0 ? ix.push(f, f + j, f + j + 1) : ix.push(f, f + j + 1, f + j); } };
    // the head on its spindle, and the arm: broad and high at the foot, thin where it holds the blade
    const a = w.arm, hi = w.bow ? 0.034 : 0.026; bar([[-0.026, 0, 0.014, 0.008, 0.008], [-0.014, 0, 0.016, 0.0145, 0.012], [0.02, 0, 0.018, 0.0155, 0.0125], [0.055, 0, 0.022, 0.0125, 0.01]].map(([t, v, l, x, y]) => [t, v, l, x * big, y * big]), TRIM, 5);
    bar([[0.045, 0, 0.022, 0.0105, 0.007], [a * 0.35, 0, hi, 0.0088, 0.0055], [a * 0.7, 0, hi + 0.001, 0.0068, 0.0042], [a - 0.02, 0, hi, 0.0052, 0.0034], [a + 0.012, 0, hi - 0.002, 0.005, 0.0034]].map(([t, v, l, x, y]) => [t, v, l, x * big, y * big]), TRIM, 5);
    // the joint, across the blade
    { const [t0, v0] = on(-0.02), [t1, v1] = on(0.02); bar([[t0, v0, hi - 0.007, 0.007 * big, 0.008], [t1, v1, hi - 0.007, 0.007 * big, 0.008]], TRIM, 4); }
    const B = w.blade, run = (f, m) => Array.from({ length: m }, (_, i) => f(mix(-B[0], B[1], i / (m - 1)), (i / (m - 1)) * 2 - 1));
    // the lip: a thin strip of rubber that stands on the glass
    bar(run((u) => [...on(u), 0.0062, 0.0019, 0.0062], 9), RUBBER, 4, PI / 4);
    if (w.bow) { // the rail that holds the lip, two claws, and the bridge over them
      bar(run((u) => [...on(u), 0.0125, 0.0042, 0.0022], 7), TRIM, 4);
      for (const [x, y] of [[-B[0] * 0.92, -B[0] * 0.22], [B[1] * 0.22, B[1] * 0.92]]) bar([0, 0.25, 0.75, 1].map((t) => [...on(mix(x, y, t)), 0.0135 + 0.008 * sin(PI * t), 0.0036, 0.0022]), TRIM, 4);
      bar([0, 0.12, 0.35, 0.65, 0.88, 1].map((t) => [...on(mix(-B[0] * 0.58, B[1] * 0.58, t)), 0.0215 + 0.0085 * sin(PI * t) ** 0.8, 0.0052, 0.0026]), TRIM, 5);
    } else bar(run((u, t) => [...on(u, 0.0012), 0.0145 + 0.0015 * (1 - t * t), mix(0.0082, 0.0046, t ** 4) * big, mix(0.0045, 0.0026, t ** 4)], 7), RUBBER, 5, PI / 2); // one flat spring in a rubber coat with a low ridge against the wind
  });
  return { p: new Float32Array(p), n: new Float32Array(n), s: new Float32Array(s), ix, who };
}
const drawn = new Map(), drawing = (set) => { if (!drawn.has(set)) drawn.set(set, draw(set)); return drawn.get(set); };

/** a set of its own on a sheet: { geometry, set(swing) }, swing 0 = at rest, 1 = where they turn round. Drawn in the car's paint shader: position, normal, aS */
export function createWipers(kind, S, sets = WIPERS) {
  const W = sets[kind]; if (!W || !S) return null; const D = drawing(W), N = D.who.length, pos = new THREE.BufferAttribute(new Float32Array(N * 3), 3), nor = new THREE.BufferAttribute(new Float32Array(N * 3), 3), g = new THREE.BufferGeometry();
  pos.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setAttribute('aS', new THREE.BufferAttribute(D.s, 1)); g.setIndex(D.ix);
  // the sheet as a table of places and of the way it faces there, five centimetres apart: read between them, a set is laid down in a tenth of a millisecond
  const A0 = -0.95, B0 = -0.15, st = 0.05, na = 39, nb = 28, T = new Float32Array(na * nb * 6), o = [0, 0, 0], u = [0, 0, 0], v = [0, 0, 0], e = 0.004, [, uy, uz] = S.up;
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const a = A0 + i * st, b = B0 + j * st, k = (i * nb + j) * 6; S.at(a, b, o); S.at(a + e, b, u); S.at(a, b + e, v); for (let c = 0; c < 3; c++) { u[c] -= o[c]; v[c] -= o[c]; } const x = v[1] * u[2] - v[2] * u[1], y = v[2] * u[0] - v[0] * u[2], z = v[0] * u[1] - v[1] * u[0], l = hypot(x, y, z); T[k] = o[0]; T[k + 1] = o[1]; T[k + 2] = o[2]; T[k + 3] = x / l; T[k + 4] = y / l; T[k + 5] = z / l; }
  const P = pos.array, Q = nor.array, C = new Float64Array(4), q = new Float64Array(6); let was = -1; S.at(0, S.tall / 2, o); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...o), 1.1);
  const api = { geometry: g, get swing() { return was; }, set(k) {
    if (abs(k - was) < 1e-4) return false; was = k; W.forEach((w, i) => { const t = mix(w.rest, w.far, k); C[i * 2] = cos(t); C[i * 2 + 1] = sin(t); });
    for (let i = 0; i < N; i++) { const n = D.who[i], w = W[n], c = C[n * 2], s = C[n * 2 + 1], j = i * 3, t = D.p[j], y = D.p[j + 1], l = D.p[j + 2], fa = (w.pivot[0] - c * t + s * y - A0) / st, fb = (w.pivot[1] + s * t + c * y - B0) / st, ia = clamp(fa | 0, 0, na - 2), ib = clamp(fb | 0, 0, nb - 2), x = fa - ia, z = fb - ib, r = (ia * nb + ib) * 6, r1 = r + 6, r2 = r + nb * 6, r3 = r2 + 6, m0 = (1 - x) * (1 - z), m1 = (1 - x) * z, m2 = x * (1 - z), m3 = x * z;
      for (let d = 0; d < 6; d++) q[d] = T[r + d] * m0 + T[r1 + d] * m1 + T[r2 + d] * m2 + T[r3 + d] * m3; const nx = q[3], ny = q[4], nz = q[5]; P[j] = q[0] + nx * l; P[j + 1] = q[1] + ny * l; P[j + 2] = q[2] + nz * l;
      // up the glass, and across it
      const f = uy * ny + uz * nz; let vx = -nx * f, vy = uy - ny * f, vz = uz - nz * f; const h = 1 / Math.sqrt(vx * vx + vy * vy + vz * vz); vx *= h; vy *= h; vz *= h; const ax = vz * ny - vy * nz, ay = vx * nz - vz * nx, az = vy * nx - vx * ny, ka = -c * D.n[j] + s * D.n[j + 1], kb = s * D.n[j] + c * D.n[j + 1], kn = D.n[j + 2]; Q[j] = ax * ka + vx * kb + nx * kn; Q[j + 1] = ay * ka + vy * kb + ny * kn; Q[j + 2] = az * ka + vz * kb + nz * kn; }
    pos.needsUpdate = nor.needsUpdate = true; return true; } };
  api.set(0); return api;
}

/** what the shader of the glass has to know of each: pivot and the two ends of the lip as distances from it; the angles between which the lip turns, and how far its line runs past the pivot */
export const marks = (kind) => [0, 1].map((i) => { const w = WIPERS[kind]?.[i]; if (!w) return [new THREE.Vector4(), new THREE.Vector4(0, 1, 0, 0)]; const r = (u) => hypot(w.arm + u * cos(w.askew), u * sin(w.askew)); return [new THREE.Vector4(...w.pivot, r(-w.blade[0]), r(w.blade[1])), new THREE.Vector4(w.rest + w.askew, w.far + w.askew, -w.arm * sin(w.askew), 1)]; });
/** a point of the lip on the flat glass: u = metres from the joint, k = swing */
export const lipAt = (w, u, k) => { const t = mix(w.rest, w.far, k), c = cos(t), s = sin(t), x = w.arm + u * cos(w.askew), y = u * sin(w.askew); return [w.pivot[0] - c * x + s * y, w.pivot[1] + s * x + c * y]; };

// ---------------------------------------------------------------- the motor
export const UP = 0.48; // of a turn goes up, as much down, and the rest is a breath at the foot
/** turns: at = 0..1 through a turn, on, swing, beat = seconds a turn takes. 42 sweeps a minute in light rain or standing still, up to 64 in heavy rain at speed. It never stops half way: the last turn is run to its end */
export function motor() {
  const m = { at: 0, on: false, swing: 0, beat: 60 / 42, wet: 0 };
  /** rain = 0..1 of what falls on the glass just now, V = metres a second */
  m.step = (dt, rain, V) => {
    m.wet += (rain - m.wet) * (1 - Math.exp(-dt * (rain > m.wet ? 1.6 : 0.8))); m.beat = 60 / mix(42, 64, clamp(m.wet * (0.25 + abs(V) / 50), 0, 1));
    if (!m.on && rain > 0 && m.wet > 0.08) { m.on = true; m.at = 0; }
    if (m.on) { m.at += dt / m.beat; if (m.at >= 1) { if (m.wet < 0.12 && rain <= 0) { m.on = false; m.at = 0; } else m.at %= 1; } }
    const t = m.at < UP ? m.at / UP : max(0, 2 - m.at / UP); m.swing = m.on ? 0.5 - 0.5 * cos(PI * t) : 0; return m; };
  return m;
}
