// YORU 90 from behind: four round lamps a side under one clear cover, a closed smooth bumper with the place for the plate. What the wide kit adds is in yoru-kit-rear.js.
import { ss, mix, clamp, tag } from './tools.js';
import { round, shrink, wall, lay } from './cage.js';
import { bumper, parts } from './yoru-kit-rear.js';

const { PI, sin, cos, abs, max, min, hypot } = Math, TAU = PI * 2, XY = [0, 1], BACK = (x, y, z) => z > 1.6;
const HOUSE = [[0.181, 0.768, 0.026], [0.618, 0.766, 0.055], [0.68, 0.806, 0.042], [0.65, 0.858, 0.055], [0.3, 0.872, 0.1], [0.196, 0.85, 0.06]]; // the lens: flat above and below, its inner end round above and square below, its outer end round the corner
const ROUND = [[0.592, 0.812, 0.045], [0.487, 0.814, 0.048], [0.379, 0.814, 0.048], [0.272, 0.812, 0.047]]; // x, y, size, from outside in: amber, red, red, clear
const PLATE = [[-0.2, 0.499], [0.415, 0.499], [0.415, 0.694], [-0.2, 0.694]];
// the face of the tail from top to bottom: height, how far it stands out of the cage's plain skin. A shelf rolls out under the lamps; over the lower edge lies a full, soft rib from wheel to wheel
const FACE = [[1.02, 0], [0.96, 0.01], [0.88, 0.028], [0.8, 0.043], [0.777, 0.049], [0.757, 0.055], [0.742, 0.038], [0.722, 0.02], [0.706, 0.012], [0.685, 0.002], [0.6, 0], [0.5, 0], [0.478, 0.002], [0.458, 0.01], [0.438, 0.019], [0.405, 0.022], [0.365, 0.017], [0.33, 0.007], [0.3, 0]];
const out = (y) => { if (y >= FACE[0][0] || y <= FACE[FACE.length - 1][0]) return 0; let i = 0; while (FACE[i + 1][0] > y) i++; const s = (k) => { const a = FACE[max(0, k - 1)], b = FACE[min(FACE.length - 1, k + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, [y0, d0] = FACE[i], [y1, d1] = FACE[i + 1], h = y1 - y0, t = (y - y0) / h; return d0 * (1 + 2 * t) * (1 - t) ** 2 + s(i) * h * t * (1 - t) ** 2 + d1 * t * t * (3 - 2 * t) + s(i + 1) * h * t * t * (t - 1); };
/** the skin of the tail in smaller triangles: every edge longer than L gets a point in its middle, on the bow between its two ends. Neighbours share the edge, so nothing gapes */
function finer(T, L, z0) {
  const M = new Map(), id = new Map(), key = (p) => { let k = id.get(p); if (k == null) id.set(p, (k = `${p[0].toFixed(5)},${p[1].toFixed(5)},${p[2].toFixed(5)}`)); return k; };
  const mid = (p, q) => { if (p[2] < z0 || q[2] < z0 || hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < L) return null; const a = key(p), b = key(q), k = a < b ? a + b : b + a; let m = M.get(k); if (!m) { m = p.map((v, i) => (v + q[i]) / 2); const h = [0, 1, 2].reduce((o, i) => [o[0] + (m[i] - p[i]) * p[3 + i], o[1] + (m[i] - q[i]) * q[3 + i]], [0, 0]); for (let i = 0; i < 3; i++) m[i] -= (h[0] * p[3 + i] + h[1] * q[3 + i]) * 0.25; if (p[0] < 1e-6 && q[0] < 1e-6) m[0] = 0; const l = hypot(m[3], m[4], m[5]) || 1; for (let i = 3; i < 6; i++) m[i] /= l; M.set(k, m); } return m; };
  const o = []; for (const t of T) { let [p, q, r, s] = t; if (p[2] < z0 && q[2] < z0 && r[2] < z0) { o.push(t); continue; } let a = mid(p, q), b = mid(q, r), d = mid(r, p), n = !!a + !!b + !!d; if (!n) { o.push(t); continue; } if (n === 3) { o.push([p, a, d, s], [a, q, b, s], [d, b, r, s], [a, b, d, s]); continue; }
    while (!(a && (n === 1 || b))) [p, q, r, a, b, d] = [q, r, p, b, d, a]; if (n === 1) o.push([p, a, r, s], [a, q, r, s]); else o.push([a, q, b, s], [p, a, b, s], [p, b, r, s]); } return o;
}
/** the shelf, the rib, the full corners and the lip of the lid, pressed into the skin before anything is sawn out of it */
function press(sk, hi, mid) {
  const far = (t) => t[0][2] + t[1][2] + t[2][2] > 4.86, old = sk.all; if (mid) for (const L of hi ? [0.09, 0.055] : [0.12]) sk.t = finer(sk.t, L, 1.62);
  if (hi) for (const [a, b] of [[0.33, 0.365], [0.388, 0.402], [0.414, 0.425], [0.436, 0.447], [0.457, 0.467], [0.478, 0.499], [0.685, 0.695], [0.706, 0.717], [0.728, 0.738], [0.748, 0.757], [0.777, 0.79]]) sk.cut([[-0.2, a], [0.95, a], [0.95, b], [-0.2, b]], XY, (x, y, z) => z > 1.62, 0);
  sk.all = [...sk.t.filter(far), ...old.filter((t) => !far(t) || (t[0][1] > 0.95 && t[1][1] > 0.95 && t[2][1] > 0.95 && t[0][2] + t[1][2] + t[2][2] < 5.3))]; sk.bins = {}; // the hatch's pane is out of the skin already: keep what lay there
  const V = new Map(), key = (p) => `${Math.round(p[0] * 2e4)},${Math.round(p[1] * 2e4)},${Math.round(p[2] * 2e4)}`, G = new Map(); for (const T of [sk.t, sk.all]) for (const t of T) for (let i = 0; i < 3; i++) { const p = t[i]; if (p[2] < 1.62 || V.has(p)) continue; const l = hypot(p[3], p[5]), nz = max(0, p[5] / (l || 1)), y = p[1];
    V.set(p, [l < 0.05 ? 0 : ss(1.62, 1.92, p[2]) * mix(y > 0.6 ? 0 : 0.2, 1, ss(0, 0.9, nz)) * min(1, l * 1.6), l < 0.05 ? 0 : 0.018 * ss(1.7, 1.95, p[2]) * 4 * nz * (1 - nz) * ss(0.98, 0.88, y), key(p), l || 1]); }
  for (const t of sk.t) { const [a, b, c] = t, A = V.get(a), B = V.get(b), C = V.get(c); if (!A || !B || !C) continue; const u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => c[i] - a[i]), uu = u[0] * u[0] + u[1] * u[1] + u[2] * u[2], vv = v[0] * v[0] + v[1] * v[1] + v[2] * v[2], uv = u[0] * v[0] + u[1] * v[1] + u[2] * v[2], D = uu * vv - uv * uv; if (D < 1e-12) continue; const S = Math.sqrt(D); // how fast the two weights change along the skin
    const g = [0, 1].flatMap((k) => { const p = B[k] - A[k], q = C[k] - A[k], e = (p * vv - q * uv) / D, f = (q * uu - p * uv) / D; return u.map((x, i) => x * e + v[i] * f); }); for (const q of [A, B, C]) { let o = G.get(q[2]); if (!o) G.set(q[2], (o = [0, 0, 0, 0, 0, 0, 0])); g.forEach((x, i) => (o[i] += x * S)); o[6] += S; } }
  for (const [p, [w, d2, k, l]] of V) { const y = p[1], z = p[2], e = 0.004, h = out(y), dy = ((out(y + e) - out(y - e)) / (2 * e)) * w, g = G.get(k), q = g ? g.map((x) => x / g[6]) : [0, 0, 0, 0, 0, 0], lip = y > 0.9 ? Math.exp(-(((z - 2.02) / 0.1) ** 2) - (p[0] / 0.5) ** 4) * 0.014 * p[4] : 0, d = h * w + d2, n = [p[3] / l, p[5] / l]; // the lid ends in a small lip that turns up
    const N = [p[3] - (q[0] * h + q[3]) * l, p[4] - (dy + q[1] * h + q[4]) * l, p[5] - (q[2] * h + q[5]) * l + (lip * 2 * (z - 2.02)) / 0.01]; p[1] += lip; p[0] += p[0] < 1e-6 ? 0 : n[0] * d; p[2] += n[1] * d; if (p[0] < 1e-6) N[0] = 0; const L = hypot(...N) || 1; for (let i = 0; i < 3; i++) p[3 + i] = N[i] / L; }
}

export function rear(c, { sk, half, pane, at, line, seal, turn, move, tailZ }) {
  const { m, hi, mid, lin, lamps, PAINT, TRIM, RUBBER, METAL, TAIL, LENS, RED, BLUE: AMBER, RIM } = c; press(sk, hi, mid);
  // ---- the lamps' house, dark inside, open in front: a cover would only darken them
  { const o = round(HOUSE, hi ? 6 : 2); if (hi) { const E = [], q = shrink(o, 0.0008), u = shrink(o, -0.0042); o.forEach((_, i) => { const j = (i + 1) % o.length, n = Math.ceil(hypot(o[j][0] - o[i][0], o[j][1] - o[i][1]) / 0.012); for (let k = 0; k < n; k++) E.push([0, 1, 2, 3].map((v) => { const f = v / 3, a = [0, 1].map((x) => mix(mix(u[i][x], u[j][x], k / n), mix(q[i][x], q[j][x], k / n), f)), p = at(2, 1, a[0], a[1]); return [p[0] + p[3] * 0.0035, p[1] + p[4] * 0.0035, p[2] + p[5] * 0.0035, p[3], p[4], p[5]]; })); }); E.forEach((a, i) => { const b = E[(i + 1) % E.length]; for (let v = 0; v < 3; v++) half.push([a[v], b[v + 1], b[v], RUBBER], [a[v], a[v + 1], b[v + 1], RUBBER]); }); }; const { out, rim } = sk.cut(o, XY, BACK), back = (d) => (p) => [p[0] - max(0, p[3]) * d * 0.5, p[1], p[2] - d]; half.push(...wall(rim, back(0.1), TRIM), ...move(out, back(0.095), METAL + 0.28)); pane.push(...move(out, (p) => [p[0] - p[3] * 0.0015, p[1] - p[4] * 0.0015, p[2] - p[5] * 0.0015], METAL)); }
  m.mirrorX(() => {
    ROUND.forEach(([x, y, r], i) => {
      const p = at(2, 1, x, y), d = [max(0, p[3]) * 0.75, 0.05, 1], l = hypot(...d); let zz = p[2]; for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, X = cos(a) * r; zz = min(zz, tailZ(x + X, y + sin(a) * r) + X * (d[0] / l)); } const o = [x - (d[0] / l) * 0.034, y, zz - 0.036], col = [AMBER + 0.324, TAIL + 0.11, TAIL + 0.11, RIM + 0.38][i];
      turn(m, o, d, [[r * 1.03, -0.05], [r * 1.02, 0.017]], TRIM, 34); turn(m, o, d, [[r * 1.02, 0.017], [r, 0.0215], [r - 0.002, 0.0215], [r - 0.004, 0.018]], METAL + 0.12, 34); // a bright ring
      turn(m, o, d, [[r - 0.004, 0.018], [r * 0.8, 0.0215], [r * 0.5, 0.0245], [0.0005, 0.026]], col, 34); // its glass, a low dome
      if (!hi) return;
      if (i === 1 || i === 2) { turn(m, o, d, [[r * 0.62, 0.0236], [r * 0.6, 0.0245], [r * 0.56, 0.0243]], RED + 0.25, 30); }
      else for (const k of [0.62]) turn(m, o, d, [[r * k, 0.0235 + (1 - k) * 0.004], [r * k - 0.0012, 0.0255 + (1 - k) * 0.004], [r * k - 0.0035, 0.0235 + (1 - k) * 0.004]], i ? RIM : AMBER + 0.18, 28);
    });
    lamps.tail.push([0.59, 0.815, tailZ(0.59, 0.815)]);
  });
  // ---- the bumper: closed and smooth. The place for the plate is hollow in the middle and runs out flat to both sides; the shelf hangs over it, a ledge lies under it
  { const deep = (x) => 0.05 * (1 - ss(0.345, 0.413, x)), leg = (y) => clamp((y - 0.499) / 0.022, 0, 1), dz = (x, y) => deep(x) * leg(y), to = (p) => [p[0], p[1], p[2] - dz(p[0], p[1])], turned = (f) => (p) => { const e = 0.003, kx = (deep(p[0] + e) - deep(p[0] - e)) / (2 * e) * leg(p[1]), ky = f ? deep(p[0]) / 0.022 : 0, N = [p[3] + kx, ky, p[5]], L = hypot(...N) || 1; return [...to(p), N[0] / L, N[1] / L, N[2] / L]; };
    const ledge = sk.cut([[-0.2, 0.499], [0.415, 0.499], [0.415, 0.521], [-0.2, 0.521]], XY, BACK).out, IN = sk.cut([[-0.2, 0.521], [0.335, 0.521], [0.335, 0.694], [-0.2, 0.694]], XY, BACK), BY = sk.cut([[0.335, 0.521], [0.415, 0.521], [0.415, 0.694], [0.335, 0.694]], XY, BACK), o = [...IN.out, ...BY.out], rim = [...IN.rim, ...BY.rim];
    half.push(...wall(rim.filter(([p, q]) => p[1] > 0.6 && q[1] > 0.6 && deep(p[0]) + deep(q[0]) > 0), to, PAINT), ...[[ledge, turned(1)], [o, turned(0)]].flatMap(([L, f]) => L.map(([a, b, d, w]) => [f(a), f(b), f(d), w])));
    if (hi) m.surf((x, t) => { const y = mix(0.695, 0.684, t), z = tailZ(x, 0.68); return [x, y, z - deep(abs(x)) + 0.0015]; }, lin(-0.34, 0.34, 17), [0, 1], RUBBER); } // the shade under the shelf
  { const z = tailZ(0.1, 0.6) - 0.032; tag({ ...c, RIM: RIM + 0.333 }, [0, 0.603, z], 1, 'YOR-90', 0.335, 0.138, 0.0085); if (hi) { for (const s of [-1, 1]) { m.ball(s * 0.12, 0.6625, z + 0.006, 0.0045, 0.0045, 0.003, METAL, 8, 5); } } }
  if (hi) { line(lin(0.0002, 0.205, 8).map((x) => [x, 0.838 - 0.05 * x * x]), 2, 1, 0.0016); line(lin(0.0002, 0.187, 8).map((x) => [x, 0.7575]), 2, 1, 0.0016); line(lin(0.7555, 0.772, 4).map((y) => [0.187, y]), 2, 1, 0.0016); // the lid ends between the lamps, the bumper begins under them
    line([[0.832, 2.02], [0.824, 1.99], [0.808, 1.962], [0.79, 1.945], [0.765, 1.938], ...lin(0.74, 0.29, 28).map((y) => [y, 1.937])], 0, 1, 0.0014); } // and ends on the flank, straight down from the lamp
  // the third brake lamp, slim, on the lip of the lid
  { const f = (w, y0, y1, e) => (x, t) => { const y = mix(y0, y1, t) - 0.008 * x * x, p = [x * w, y, tailZ(x * w, y)]; return [p[0], p[1], p[2] + e]; }; if (hi) m.surf(f(0.166, 0.959, 0.977, 0.0015), lin(-1, 1, 11), [0, 1], TRIM); m.surf(f(0.163, 0.9605, 0.9755, 0.0035), lin(-1, 1, hi ? 11 : 3), [0, 1], LENS); m.surf(f(0.158, 0.9655, 0.9705, 0.0048), lin(-1, 1, hi ? 11 : 3), [0, 1], TAIL + 0.3); }
  bumper(c, { sk, half, move, tailZ }); parts(c, { turn, tailZ, at }); // ---- the wide kit: vents, diffuser, pipe, wing
  // a slim red lamp ahead of the seam on each flank, and on the right the lid of the tank
  if (hi) { const pill = (z, y, rz, ry, e, n = 4) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * TAU, f = (v) => Math.sign(v) * abs(v) ** (2 / n), Z = z + f(cos(a)) * rz, Y = y + f(sin(a)) * ry, p = at(0, 1, Y, Z); return [p[0] + p[3] * e, p[1] + p[4] * e, p[2] + p[5] * e, p[3], p[4], p[5]]; }), disc = (z, y, rz, ry, e, slot) => { const P = pill(z, y, rz, ry, e), q = at(0, 1, y, z), o = [q[0] + q[3] * e, q[1] + q[4] * e, q[2] + q[5] * e, q[3], q[4], q[5]]; half.push(...P.map((p, i) => [o, P[(i + 1) % P.length], p, slot])); };
    disc(1.853, 0.567, 0.0625, 0.021, 0.0012, PAINT + 0.29); disc(1.853, 0.567, 0.0615, 0.02, 0.003, RED + 0.316);
    const O = Array.from({ length: 45 }, (_, i) => { const a = (i / 44) * TAU, r = (abs(cos(a) / 0.074) ** 3 + abs(sin(a) / 0.064) ** 3) ** (-1 / 3); return [0.72 + sin(a) * r, 1.66 + cos(a) * r]; }); const n = half.length; line(O, 0, 1, 0.0014); lay(m, half.splice(n), false); }
  // the wiper of the hatch, on the side of the wheel
  if (hi) { const on = (x, z, e) => { const p = at(1, 1, x, z); return [p[0], p[1] + e, p[2]]; }, bar = (a, b, r, e) => m.tube(lin(0, 1, 5).map((t) => [...on(mix(a[0], b[0], t), mix(a[1], b[1], t), e), r, r * 0.8]), RUBBER, 8, 5); bar([0.262, 1.785], [0.375, 1.545], 0.007, 0.02); bar([0.312, 1.72], [0.46, 1.36], 0.006, 0.008); const h = on(0.262, 1.79, 0.012); m.ball(...h, 0.02, 0.014, 0.022, RUBBER, 10, 6); }
}
