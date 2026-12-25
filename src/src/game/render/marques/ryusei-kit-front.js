// RYUSEI TT: what the wide car wears in front. The black band with its two raised bulges, the fixed lamps, the great black mouth with a cooler behind it and an opening at each corner,
// the slot in the cheek and the flat blade under it all.
import { ss, mix } from './tools.js';
import { curve } from './ryusei-form.js';
import { round, shrink, wall, push, sheet } from './cage.js';
const { abs, min, max, hypot, sin, cos, PI } = Math, XY = [0, 1], XZ = [0, 2], ZY = [2, 1];
// outlines, x and y seen from ahead; the last number is how round the corner is
export const LAMP_F = [[0.448, 0.494, 0.02], [0.437, 0.55, 0.04], [0.463, 0.626, 0.04], [0.53, 0.667, 0.05], [0.66, 0.703, 0.06], [0.832, 0.726, 0.012], [0.852, 0.702, 0.01], [0.806, 0.618, 0.05], [0.75, 0.553, 0.05], [0.668, 0.514, 0.05], [0.55, 0.494, 0.05]];
const MOUTH = [[-0.1966, 0.06], [0.672, 0.06], [0.694, 0.15], [0.716, 0.222], [0.72, 0.3, 0.03], [0.698, 0.356, 0.03], [0.6, 0.392, 0.05], [0.44, 0.418, 0.02], [0.4, 0.42], [-0.1966, 0.42]];
const SLOT_ = [[-1.808, 0.326, 0.008], [-1.812, 0.19, 0.008], [-1.928, 0.18, 0.01], [-1.868, 0.32, 0.012]]; // z, y
/** how wide the black band is at z, from the middle: nearly even over the nose, then opening to the foot of the screen */
const band = curve([[-2.4, 0.386], [-2.14, 0.39], [-2, 0.405], [-1.85, 0.434], [-1.67, 0.476], [-1.36, 0.545], [-1.01, 0.612], [-0.75, 0.658], [-0.5, 0.7]]);

/** colour and openings, sawn out of the skin before anything else is */
export function saw(c, sk, { half, pane, move, sink, noseZ, sideX }) {
  const { hi, mid, PAINT, TRIM, RUBBER, METAL, LENS } = c, R = (o, n = 5) => round(o, hi ? n : mid ? 2 : 1), Z = hi ? [-2.4, -2.1, -1.95, -1.8, -1.66, -1.52, -1.36, -1.18, -1, -0.8, -0.5] : [-2.4, -1.85, -1.4, -0.95, -0.5];
  for (let i = 0; i < Z.length - 1; i++) sk.cut([[-0.1966, Z[i]], [band(Z[i]), Z[i]], [band(Z[i + 1]), Z[i + 1]], [-0.1966, Z[i + 1]]], XZ, (x, y, z) => z < -0.4 && y > 0.3, TRIM);
  for (const o of [[[0.36, 0.38], [0.53, 0.38], [0.46, 0.424], [0.36, 0.435]], [[0.36, 0.42], [0.463, 0.42], [0.425, 0.452], [0.36, 0.46]], [[0.36, 0.45], [0.428, 0.45], [0.398, 0.5], [0.36, 0.52]]]) sk.cut(o, XY, (x, y, z) => z < -1.85, TRIM); // the band's edge turns out into the mouth
  sk.cut([[-0.1966, 0.06], [1.1, 0.06], [1.1, 0.186], [0.69, 0.146], [-0.1966, 0.1]], XY, (x, y, z) => z < -1.66, TRIM); // black under the cheek
  // the mouth: the cheek runs on inwards in the car's colour, the rest is black
  for (const o of [MOUTH]) { const { rim } = sk.cut(R(o), XY, (x, y, z) => z < -1.6), a = [], b = []; for (const r of rim) { const q = r[0][1] + r[1][1]; if (q > 0.835 && max(r[0][0], r[1][0]) < 0.41) continue; (r[0][0] + r[1][0] > 0.94 && q > 0.3 ? a : b).push(r); }
    const lip = (p) => [p[0], p[1] + 0.004, p[2] + 0.014], deep = (p) => [p[0] - 0.03, p[1], p[2] + 0.15]; half.push(...wall(a, deep, PAINT), ...wall(push(a, deep), (p) => [p[0], p[1], -1.8], RUBBER), ...wall(b, lip), ...wall(push(b, lip), (p) => [p[0], p[1], -1.8], RUBBER)); }
  // the lamp: a thin gloss black frame, a dark bowl, no cover, so that the lights stay bright
  sk.cut(R(LAMP_F), XY, (x, y, z) => z < -1.5, TRIM); const { out, rim } = sk.cut(shrink(R(LAMP_F), 0.007), XY, (x, y, z) => z < -1.5), d = (k) => (p) => [mix(p[0], 0.63, k * 1.1), mix(p[1], 0.58, k * 1.1), p[2] + k * 1.15]; half.push(...wall(rim, d(0.075), TRIM), ...move(out, d(0.07), TRIM));
  if (mid) { const f = (p) => [p[0] - 0.05, p[1], p[2]], { out: o, rim: r } = sk.cut(R(SLOT_), ZY, (x, y, z) => x > 0.6 && z < -1.7); half.push(...wall(r, f, PAINT), ...move(o, f, RUBBER)); }
  // the bonnet's two bulges: a blunt step in front, a sharp ridge along the valley between them, running out at the screen
  if (mid) { const inn = curve([[-1.72, 0.03], [-1.62, 0.046], [-1.4, 0.1], [-1.2, 0.165], [-0.97, 0.318]]), top = (x, z) => sk.at(1, 1, x, z)?.[1] ?? 0.75, U = hi ? [0, 0.02, 0.045, 0.075, 0.12, 0.25, 0.45, 0.62, 0.71, 0.79, 0.86, 0.93, 1] : [0, 0.1, 0.5, 0.85, 1], V = hi ? [0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.13, 0.18, 0.25, 0.33, 0.41, 0.49, 0.57, 0.65, 0.73, 0.81, 0.9, 1] : [0, 0.08, 0.4, 1];
    const G = sheet(V.map((v) => U.map((u) => { const z0 = mix(-1.725, -0.93, v), o = band(z0) - 0.035, a = inn(z0), x = mix(a, o, u), z = z0 + 0.07 * ss(0.5, 1, u) ** 2 * (1 - v), w = o - a, e = u * w, h = (0.044 - 0.012 * v) * ss(0, 0.02, e) * ss(0, 0.075, w - e) * ss(0, 0.1, v) * (1 - ss(0.72, 1, v)); return [x, top(x, z) + h * 1.15 + 0.0014, z]; })), TRIM, [0, 1, 0]), seen = new Set();
    for (const t of G) for (let i = 0; i < 3; i++) { const p = t[i]; if (seen.has(p)) continue; seen.add(p); const q = sk.at(1, 1, p[0], p[2]); if (q && p[1] - q[1] < 0.0022) for (let k = 3; k < 6; k++) p[k] = q[k]; } // where it lies flat on the skin it takes the light as the skin does
    half.push(...G); }
}
/** the fine gaps of the nose: across the bonnet's front, along the wings, and where the bumper meets the wing */
export function gaps(c, { line, bend }) {
  for (const [d, w, s] of [[0, 0.0034], [0.0055, 0.0011, c.METAL]]) line(bend([[0, -1.985 + d], [0.214, -1.973 + d], [0.36, -1.95 + d], [0.412, -1.93 + d]]), 1, 1, w, s);
}
/** what sits inside the lamp, for one side */
export function face(c, { turn, noseZ }) {
  const { mid, HEAD, DRL, RIM, LENS } = c;
  for (const [x, y, r, k] of [[0.561, 0.58, 0.052, 0.036], [0.676, 0.61, 0.051, 0.036], [0.77, 0.662, 0.019, 0.026]]) { const p = [x, y - 0.012, noseZ(x, y) + k], d = [0.14, 0.16, -1];
    turn(p, d, [[r, -0.05], [r, 0.004], [r - 0.004, 0.008], [r - 0.013, 0.001]], RIM, 24); if (r < 0.03) { turn(p, d, [[r - 0.006, 0.001], [0.0005, 0.008]], LENS, 16); continue; } turn(p, d, [[r - 0.012, 0.001], [r * 0.66, 0.006], [r * 0.52, 0.0085]], LENS, 24); turn(p, d, [[r * 0.53, 0.0085], [r * 0.48, 0.0105], [r * 0.43, 0.009]], RIM, 22); turn(p, d, [[r * 0.43, 0.009], [r * 0.26, 0.0125], [0.0005, 0.0145]], HEAD, 20); /* a dark glass, a bright ring, the light in the middle */ }
}
/** inside the mouth: the hollow under the lip, the cooler, a black fin between it and each corner opening, and the blade on the ground */
export function mouth(c, { noseZ, lin, far }) {
  const { m, hi, mid, TRIM, RUBBER, METAL } = c, z0 = (x) => noseZ(x, 0.432), XC = lin(-0.362, 0.362, far(13, 5));
  m.surf((x, t) => [x * mix(1.09, 0.99, t), mix(0.428, 0.292, t), z0(x) + 0.004 + 0.018 * t * t + 0.05 * ss(0.78, 1, t)], XC, lin(0, 1, far(6, 3)), TRIM);
  m.surf((x, t) => [x * 0.97, mix(0.31, 0.1, t), z0(x) + 0.135 + 0.01 * t], XC, [0, 1], RUBBER); // behind the cooler
  if (mid) { const bar = (y, h, s, k = 0.075) => m.surf((x, t) => [x * 0.955, y + h * (0.5 - t), z0(x) + k - 0.006 * sin(t * PI)], XC, hi ? [0, 0.5, 1] : [0, 1], s); for (let i = 0; i < far(15, 6); i++) bar(mix(0.284, 0.13, i / (far(15, 6) - 1)), 0.0034, METAL, 0.128); bar(0.235, 0.01, METAL, 0.124); }
  m.mirrorX(() => {
    // the fin: a rounded front edge under the band's corner, its inner side at the cooler, its outer side sweeping back into the corner opening
    const f = (u, t) => { const y = mix(0.42, 0.1, t), a = [0.355 + 0.02 * t, z0(0.347) + 0.14], b = [0.4 + 0.035 * ss(0.3, 1, t), z0(0.385) + 0.012 + 0.05 * ss(0.15, 0.7, t)], e = [0.48 + 0.05 * t, -1.88]; return u < 1 ? [mix(a[0], b[0], ss(0, 1, u)), y, mix(a[1], b[1], max(0, u) ** 0.7)] : [mix(b[0], e[0], max(0, u - 1) ** 1.25), y, mix(b[1], e[1], max(0, u - 1) ** 0.9)]; };
    m.surf(f, hi ? [0, 0.3, 0.6, 0.85, 1, 1.06, 1.15, 1.35, 1.6, 2] : [0, 1, 1.4, 2], lin(0, 1, far(7, 3)), TRIM);
    // a flat shelf in the corner opening and a dark back to it
    m.surf((x, t) => [x, 0.118 + 0.035 * t, mix(noseZ(x, 0.2) + 0.015, -1.86, t)], [0.4, 0.55, 0.69], [0, 1], RUBBER);
    m.surf((x, t) => [x, mix(0.1, 0.42, t), -1.84 - 0.02 * t], [0.4, 0.75], [0, 1], RUBBER);
  });
  // the blade: flat, black, a straight middle that stands furthest out, then swept back to square corners beside the wheels
  const X = [...lin(-0.885, -0.4, far(7, 4)), ...lin(-0.37, 0.37, far(9, 3)), ...lin(0.4, 0.885, far(7, 4))], zf = curve(BLADE), y = (x) => 0.092 + 0.02 * ss(0.4, 0.8, abs(x)), zb = -1.72;
  for (const h of [0, 0.013]) m.surf((x, k) => [x, y(x) + h, mix(zf(abs(x)), zb, k)], X, [0, 1], h ? TRIM : RUBBER); m.surf((x, k) => [x, y(x) + 0.013 * k, zf(abs(x))], X, [0, 1], TRIM); m.mirrorX(() => m.surf((z, k) => [0.885, y(0.885) + 0.013 * k, z], [zf(0.885), -1.72], [0, 1], TRIM));
}
const BLADE = [[0, -2.22], [0.2, -2.21], [0.37, -2.178], [0.6, -2.122], [0.76, -2.066], [0.84, -1.98], [0.885, -1.89]];
