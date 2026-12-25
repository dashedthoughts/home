// The front of YORU 90's wide street kit: the skin swells out over the front wheels and down into a deep bumper before anything is sawn out of it, then come the wide mouth with the
// cooler behind it, a duct at each corner under the turn lamp, two small canards a side, a black splitter and two vents in the bonnet.
import { mix, ss, clamp } from './tools.js';
import { round, wall } from './cage.js';

const { max, min, hypot, cos, sin, abs, PI } = Math, TAU = PI * 2, XZ = [0, 2], ZF = -1.335, HUB = 0.322;
export const WIDE = 0.055, LOW = 0.105; // how far out a front wing stands more than the bare car; the lower edge of the bumper over the ground
const AFT = 1; // 1 = the swelling runs on behind the middle of the front wheel, 0 = it ends there

/** where a point of the bare body goes to */
const pull = ([x, y, z], gone) => {
  if (z > -0.45) return [x, y, z];
  const out = ss(0.7, 0.85, x), r = hypot((z - ZF) * (z < ZF ? 1 : 0.92), max(0, y - HUB)), arch = z > ZF && !AFT ? 0 : 1 - ss(0.37, 0.74, r), low = 1 - ss(0.36, 0.6, y), nose = 1 - ss(-1.66, -1.5, z);
  const chin = nose * (0.8 * low * ss(-2.2, -1.86, z)), side = 1 - (1 - arch) * (1 - chin), b = mix(0.166, 0.19, ss(-1.8, -2.09, z)), u = clamp((0.5 - y) / (0.5 - b), 0, 1.02);
  const d = WIDE * side * out, h = gone ? d - gone(z, y) * out : 0; // what another hand has already pushed out is not pushed out twice
  return [x + (gone ? (h + hypot(h, 0.004)) / 2 : d), y + 0.022 * arch * ss(0.6, 0.8, y) * ss(0.64, 0.8, x) - nose * (b - LOW) * u ** 1.6, z - ss(-1.8, -2.06, z) * (0.036 * (1 - ss(0.34, 0.55, y)) + 0.04 * (1 - ss(b, 0.27, y)))];
};
/** the whole skin pulled into the shape of the kit, its light turned with it. Before the first cut. gone(z, y) = how far the flank has been swollen by the time this runs, if it has */
export function swell(sk, gone) {
  const done = new Set(), e = 0.002;
  for (const t of sk.t) for (const p of [t[0], t[1], t[2]]) { if (done.has(p) || p[2] > -0.45) continue; done.add(p);
    const q = [p[0], p[1], p[2]], o = pull(q, gone), J = [0, 1, 2].map((a) => { const s = [...q]; s[a] += e; const v = pull(s, gone); return v.map((w, i) => (w - o[i]) / e); }), [a, b, c] = J, X = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], A = X(b, c), B = X(c, a), C = X(a, b);
    const n = [0, 1, 2].map((i) => A[i] * p[3] + B[i] * p[4] + C[i] * p[5]); if (!q[0]) n[0] = 0; const l = hypot(...n) || 1; for (let i = 0; i < 3; i++) { p[i] = o[i]; p[3 + i] = n[i] / l; } } sk.bins = {};
}

// outlines seen from ahead, as in yoru-front.js: the mouth and the duct at the corner, each with its inner edge
export const MOUTH = [[0, 0.468], [0.487, 0.464, 0.075], [0.528, 0.34, 0.06], [0.49, 0.168, 0.05], [0, 0.162]], THROAT = [[0, 0.452], [0.468, 0.449, 0.06], [0.505, 0.34, 0.05], [0.47, 0.186, 0.04], [0, 0.18]];
export const SCOOP = [[0.585, 0.5, 0.035], [0.745, 0.5, 0.035], [0.765, 0.36, 0.05], [0.725, 0.186, 0.045], [0.588, 0.178, 0.045], [0.572, 0.34, 0.05]], HOLE = [[0.6, 0.486, 0.02], [0.735, 0.486, 0.02], [0.748, 0.36, 0.04], [0.712, 0.205, 0.035], [0.604, 0.198, 0.035], [0.59, 0.34, 0.04]];

/** what lies in the mouth: a silver cooler with a tank at each end, upright ribs between its flat tubes */
export function cooler({ m, hi, mid, lin, RIM, METAL, RUBBER }) {
  const z = -2.135, y0 = 0.175, y1 = 0.462, W = 0.425, cy = (y0 + y1) / 2, H = y1 - y0;
  m.box(0, cy, z + 0.03, W * 2, H, 0.05, RIM + 0.05); if (!mid) return;
  const rows = hi ? 9 : 5; for (const y of lin(y0 + 0.008, y1 - 0.008, rows)) m.box(0, y, z - 0.004, W * 2, 0.0085, 0.022, RIM + 0.35);
  if (hi) for (const x of lin(-W + 0.008, W - 0.008, 78)) m.surf((u, y) => [x + u * 0.0022, y, z + 0.001], [-1, 1], [y0, y1], RIM + 0.35);
  for (const s of [-1, 1]) m.tube([[s * (W + 0.035), y0 - 0.005, z + 0.015, 0.04, 0.036], [s * (W + 0.035), y1 + 0.005, z + 0.015, 0.04, 0.036]], RIM + 0.35, 2, hi ? 14 : 7);
}

/** the plate under the bumper and the pair of blades at each corner */
export function blades({ m, hi, mid, lin, RUBBER, METAL }, { at, noseZ }) { const BLACK = RUBBER + 0.05;
  const y = LOW + 0.012, E = []; for (const x of lin(0, 0.6, hi ? 16 : 6)) E.push([x, noseZ(x, y + 0.02)]);
  const z0 = E[E.length - 1][1]; for (const t of lin(0.12, 1, hi ? 12 : 5)) { const z = mix(z0, -1.7, t), p = at(0, 1, y + 0.02, z, 0.03); if (p) E.push([p[0], z]); }
  const n = E.length, N = E.map((p, i) => { if (!i) return [0, -1]; const a = E[i - 1], b = E[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), out = (i) => 0.05 * (1 - 0.45 * ss(-2.0, -1.72, E[i][1]));
  const T = LOW + 0.004, B = LOW - 0.012, prof = [[-0.05, T], [0, T], [0.88, T], [1, T - 0.003], [1, B + 0.003], [0.9, B], [-0.05, B]]; // the plate, a finger thick
  m.mirrorX(() => { m.surf((i, j) => { const q = Math.round(i), [d, h] = prof[Math.round(j)], w = d < 0 ? d : d * out(q); return [max(0, E[q][0] + N[q][0] * w), h, E[q][1] + N[q][1] * w]; }, lin(0, n - 1, n), lin(0, 6, 7), BLACK);
    m.surf((i, j) => { const q = Math.round(i), p = E[q]; return [p[0] * (1 - j), B + 0.001, mix(p[1], -1.7, j)]; }, lin(0, n - 1, n), [0, 1], BLACK); // and the floor behind it
    if (!mid) return;
    for (const [za, zb, ya, yb, w] of [[-1.975, -1.755, 0.362, 0.428, 0.034], [-1.965, -1.735, 0.242, 0.312, 0.04]]) { // a blade: narrow ahead, wider and rising to the back, its outer edge turned up
      const f = (t) => { const z = mix(za, zb, t), h = mix(ya, yb, max(0, t) ** 1.35), p = at(0, 1, h, z, 0.03) || [0.8, h, z, 1, 0, 0], l = hypot(p[3], p[5]) || 1; return [p[0], h, z, p[3] / l, p[5] / l, w * (0.35 + 0.65 * ss(0, 0.75, t))]; }, S = lin(0, 1, hi ? 12 : 5), e = 0.0035;
      const pr = [[-0.12, -e], [0.9, -e], [1, 0.004], [1, 0.018], [0.92, 0.014], [0.86, e], [-0.12, e]];
      m.surf((t, j) => { const q = f(t), [d, h] = pr[Math.round(j)]; return [q[0] + q[3] * q[5] * d, q[1] + h, q[2] + q[4] * q[5] * d]; }, S, lin(0, 6, 7), BLACK);
      m.surf((d, h) => { const q = f(1); return [q[0] + q[3] * q[5] * d, q[1] + h * e + (d > 0.9 ? 0.007 * (h + 1) : 0), q[2] + q[4] * q[5] * d]; }, [-0.12, 0.88, 1], [-1, 1], BLACK); } });
  if (hi) m.mirrorX(() => { const x = 0.3, z = noseZ(x, 0.15); m.tube([[x, 0.148, z + 0.004, 0.0045, 0.0045], [x + 0.004, T, z - 0.036, 0.0045, 0.0045]], METAL, 2, 6); }); // the stays of the plate
}

/** two vents in the middle of the bonnet, dark behind, three black slats in each */
export function vents({ m, hi, mid, lin, PAINT, RUBBER }, { sk, half, at }) {
  const o = round([[0.115, -1.56, 0.03], [0.345, -1.495, 0.035], [0.385, -1.165, 0.035], [0.14, -1.195, 0.03]], hi ? 5 : 2), top = (x, z) => at(1, 1, abs(x), z)?.[1] ?? 0.87, Y = [o.map(([x, z]) => top(x, z))];
  const { rim } = sk.cut(o, XZ, (x, y) => y > 0.6); half.push(...wall(rim, (p) => [p[0], p[1] - 0.02, p[2]], PAINT), ...wall(rim.map(([p, q, n, s]) => [[p[0], p[1] - 0.02, p[2]], [q[0], q[1] - 0.02, q[2]], n, s]), (p) => [p[0], p[1] - 0.05, p[2]], RUBBER));
  m.mirrorX(() => { m.surf((x, z) => [x, top(x, z) - 0.055, z], lin(0.105, 0.395, 4), lin(-1.57, -1.155, 4), RUBBER);
    if (mid) for (const s of [0.13, 0.31, 0.49, 0.67, 0.85]) m.surf((t, v) => { const x = mix(mix(0.115, 0.14, s), mix(0.345, 0.385, s), t), z = mix(-1.56, -1.195, s) + t * mix(0.065, 0.03, s) + v * 0.036; return [x, top(x, z) - 0.006 - 0.026 * v, z]; }, lin(0.01, 0.99, hi ? 8 : 3), [0, 0.5, 1], RUBBER + 0.05); });
}

/** in the duct at the corner: a dark plate with two level blades before it */
export function duct({ m, hi, lin, TRIM, RUBBER }, { noseZ }) {
  const Z = noseZ(0.6, 0.34) + 0.075; m.mirrorX(() => { for (const y of [0.27, 0.345]) m.surf((x, t) => [x, y + 0.006 * sin(t), max(Z - 0.02, noseZ(x, y) + 0.035) + 0.022 * (1 - cos(t))], lin(0.592, 0.742, hi ? 8 : 3), lin(0, TAU, hi ? 9 : 5), TRIM); m.surf((x, y) => [x, y, noseZ(x, y) + 0.1], lin(0.58, 0.76, hi ? 7 : 3), lin(0.18, 0.5, hi ? 7 : 3), RUBBER + 0.05); });
}
