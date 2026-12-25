// The VANTA GT's flank: the long black vent that runs from the front wheel's arch to the door with one bright blade in it, and the wheel with five split spokes.
import { mix, ss } from './tools.js';
import { round, wall } from './cage.js';

const { sin, cos, min, max, hypot, PI } = Math, TAU = PI * 2, ZY = [2, 1];
// z, y: open and tall at the arch, the top edge all but level, the lower edge sweeping up to a point at the door
const VENT = [[-1.36, 0.6], [-1.17, 0.638, 0.02], [-1.0, 0.648, 0.12], [-0.86, 0.684, 0.14], [-0.752, 0.757, 0.008], [-0.95, 0.768, 0.2], [-1.36, 0.778]];
/** sawn before the wheel's own opening, so the two run into each other */
export function vent({ mid, hi, m, lin, RUBBER, TRIM, STRIPE, METAL }, sk, half, sideX) {
  if (!mid) return; const X = lin(-1.24, -0.77, hi ? 13 : 6).map((z) => [z, sideX(z, 0.72)]), at = (z) => { let i = 0; while (i < X.length - 2 && z > X[i + 1][0]) i++; return mix(X[i][1], X[i + 1][1], (z - X[i][0]) / (X[i + 1][0] - X[i][0])); };
  const { out, rim } = sk.cut(round(VENT, hi ? 6 : 2), ZY, (x) => x > 0.45, null), deep = (z) => 0.012 + 0.05 * ss(-0.76, -0.95, z), to = (p) => [p[0] - deep(p[2]), p[1], p[2]];
  half.push(...wall(rim, to, RUBBER)); const M = new Map(), k = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...to(p), p[3], p[4], p[5]])); return r; }; half.push(...out.map(([a, b, d]) => [k(a), k(b), k(d), RUBBER]));
  // the blade: thick by the wheel, drawn out to nothing before the door
  m.mirrorX(() => m.surf((t, a) => { const z = mix(-1.235, -0.86, t), h = 0.0135 * (1 - ss(0.45, 1, t) * 0.9) * (0.35 + 0.65 * ss(0, 0.12, t)); return [at(z) - 0.006 - 0.014 * (1 - cos(a)) * 0.5 - 0.004 * t, mix(0.708, 0.738, t) + h * sin(a), z]; }, lin(0, 1, hi ? 14 : 5), lin(PI * 0.75, -PI * 0.75, hi ? 7 : 4), METAL));
}
/** the wheel: five short stems, each splits in two, and each arm throws off one more: twenty thin ends at the rim */
export function split({ m, rr, h, q, lin, lathe, RIM, TRIM, METAL }) {
  const R = rr - 0.012, D = 0.04, fine = q > 0.5, P = (r, a) => [sin(a) * r * R, cos(a) * r * R], xAt = (r) => h - D + (D - 0.012) * ss(0.25, 1, r) - 0.004;
  const bar = (A, B, w0, w1, n) => { const l = hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / l, ny = (B[0] - A[0]) / l, f = (t, v) => { const u = v * mix(w0, w1, t) * (1 + 0.35 * max(0, t - 0.86) / 0.14), y = mix(A[1], B[1], t), z = mix(A[0], B[0], t); return [xAt(hypot(y, z) / R) - 0.005 * v * v, y + ny * u, z + nx * u]; };
    m.surf(f, lin(0, 1, n), fine ? [-1, -0.45, 0.45, 1] : [-1, 1], RIM); if (fine) for (const s of [-1, 1]) m.surf((t, e) => { const p = f(t, s); return [p[0] - 0.03 * e, p[1], p[2]]; }, lin(0, 1, n), [0, 1], TRIM); };
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; bar(P(0.1, a), P(0.46, a), 0.023, 0.019, fine ? 4 : 2);
    for (const s of [-1, 1]) { const o = P(0.42, a), e = P(1, a + s * 0.44), j = [mix(o[0], e[0], 0.34), mix(o[1], e[1], 0.34)]; bar(o, e, 0.0125, 0.0075, fine ? 6 : 3); bar(j, P(1, a + s * 0.165), 0.0085, 0.0068, fine ? 5 : 2); } }
  lathe([[h - 0.001, rr], [h - 0.002, rr - 0.007], [h - 0.012, rr - 0.016], [h - 0.03, rr - 0.02]], RIM);
  m.cyl(h - D - 0.008, 0, 0, 0.05, 0.075, 0.03, RIM, 'x', fine ? 20 : 10); m.cyl(h - D + 0.008, 0, 0, 0.027, 0.03, 0.016, TRIM, 'x', 16); if (q > 0.7) for (let k = 0; k < 5; k++) { const a = ((k + 0.5) / 5) * TAU; m.cyl(h - D + 0.004, cos(a) * 0.056, sin(a) * 0.056, 0.0095, 0.0095, 0.022, TRIM, 'x', 8); }
}
