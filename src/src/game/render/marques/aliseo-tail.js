// ALISEO V6: the tail, short and high. A crisp lip, and close under it one dark line from side to side which ends in the lamps: a bar of light over two smoked lobes. Then a smooth painted
// panel; a dark band whose upper half is the body's own metal, pierced, with one wide mouth in the middle of it, bright inside; a bumper with the plate in it; and at each side a black pod
// under a hood, with a thin red light in its face and two fins below. Proportion and mood only, all of it our own drawing.
import { mix, clamp, plate, plateText } from './tools.js';
import { wall, lay } from './cage.js';

const { PI, cos, sin, abs, min, max, hypot } = Math;
/** the place k steps along a row of points */
const along_ = (P, k) => { const i = clamp(Math.floor(k), 0, P.length - 2), t = clamp(k - i, 0, 1); return P[i].map((v, d) => mix(v, P[i + 1][d], t)); };
/** straight pieces through [t, v] */
const bent = (P) => (t) => { let i = 1; while (i < P.length - 1 && t > P[i][0]) i++; return mix(P[i - 1][1], P[i][1], clamp((t - P[i - 1][0]) / (P[i][0] - P[i - 1][0]), 0, 1)); };
const PIPE = [0.59, 0.105, 0.034], WELL = 2.2; // the pipe: height, half its width, half its height. The plate stands upright at the bottom of its hollow
const LAMP = [[0.505, 0.838], [0.8, 0.8365, 0.02], [0.838, 0.815, 0.025], [0.834, 0.756, 0.035], [0.55, 0.756, 0.05], [0.505, 0.79, 0.012]];
const MESH = [[0.3, 0.629], [0.766, 0.629], [0.8, 0.709, 0.02], [0.44, 0.704, 0.09], [0.3, 0.653]], BAND = [[-0.2, 0.527], [0.29, 0.531], [0.695, 0.579, 0.08], [0.766, 0.629], [-0.2, 0.629]];
const under = bent([[0, 0.527], [0.29, 0.531], [0.6, 0.567], [0.695, 0.586], [0.766, 0.629]]), over = bent([[0.3, 0.653], [0.36, 0.677], [0.42, 0.697], [0.5, 0.7055], [0.8, 0.709]]);
const OUTER = bent([[0.14, 0.885], [0.19, 0.885], [0.25, 0.87], [0.3, 0.85], [0.39, 0.802], [0.427, 0.772]]), INNER = bent([[0.14, 0.287], [0.3, 0.362], [0.39, 0.407], [0.427, 0.445]]); // the pod seen from behind: where it ends to each side at a height

/** the rounded edge of an opening: a bevel w wide that leads from the skin into the hole. It faces like the skin where it leaves it and like the wall where it goes in, so the light
 *  runs round it in one line, broad enough to be seen from the car behind. Gives back the bevel and the new, smaller rim */
const brink = (rim, w = 0.006, d = 0.005) => {
  const key = (p) => p.slice(0, 3).map((v) => Math.round(v * 2e4)).join(), at = new Map(), o = [], r = []; for (const [p, q, n] of rim) for (const v of [p, q]) { const k = key(v), e = at.get(k); if (e) e.n.push(n); else at.set(k, { p: v, n: [n] }); }
  for (const e of at.values()) { const s = [0, 1].map((a) => e.n.reduce((t, n) => t + n[a], 0)), l = hypot(...s) || 1, N = [s[0] / l, s[1] / l, 0], c = max(0.6, min(...e.n.map((n) => n[0] * N[0] + n[1] * N[1]))), p = e.p; e.a = [...p.slice(0, 3), p[3], p[4], p[5]]; e.b = [p[0] === 0 ? 0 : p[0] + (N[0] * w) / c, p[1] + (N[1] * w) / c, p[2] - d, ...N]; }
  for (const [p, q, n, s] of rim) { const [A, B] = [at.get(key(p)), at.get(key(q))]; if (A === B) continue; o.push([A.a, B.a, B.b, s], [A.a, B.b, A.b, s]); r.push([A.b, B.b, n, s]); } return [o, r];
};
/** every opening, sawn out of the skin */
export function tailCut(T) {
  const { sk, half, move, R, XY, hi, PAINT, TRIM, RUBBER } = T, back = (x, y, z) => z > 1.9, in_ = (d) => (p) => [p[0], p[1], p[2] - d], inn = (d) => (p) => [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d], open = (pts, to, slot, w, keep) => { let { out, rim } = sk.cut(pts, XY, back); if (keep) rim = rim.filter(([p, q]) => keep((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)); if (hi && w) { const [edge, r] = brink(rim, w, w * 0.8); half.push(...edge, ...wall(r, to, slot)); } else half.push(...wall(rim, to, slot)); return out; }, sunk = (pts, d, slot, w, keep) => half.push(...move(open(R(pts), w ? in_(d) : inn(d), RUBBER, w, keep), w ? in_(d - 0.001) : inn(d - 0.001), slot)); // keep: where one hollow runs on into the next there is no edge
  // the black foot: at the back between the bumper and the road, and round the corner to the arch
  sk.cut(R([[0.275, 0.05], [0.285, 0.335], [0.375, 0.435, 0.05], [0.45, 0.477, 0.05], [0.79, 0.475, 0.03], [0.895, 0.25], [0.92, 0.05]]), XY, back, TRIM); sk.cut([[-0.2, 0.05], [0.31, 0.05], [0.31, 0.336], [-0.2, 0.336]], XY, back, TRIM);
  sk.cut([[1.7, 0.06], [2.15, 0.42], [2.4, 0.42], [2.4, 0.05]], [2, 1], (x, y, z) => x > 0.8 && z > 1.8 && y < 0.5, TRIM);
  // the dark line under the lip, and the lamp at the end of it
  sunk([[-0.2, 0.803], [0.51, 0.803], [0.51, 0.838], [-0.2, 0.842]], 0.014, RUBBER, 0, (x) => x < 0.505); T.eye = open(R(LAMP), inn(0.026), RUBBER); half.push(...move(T.eye, inn(0.025), RUBBER));
  // the band: a blade below, the pierced panel over it, and the deep place of the pipe
  open(R(BAND, 4), in_(0.06), RUBBER, 0.004, (x, y) => y < 0.628); open(R(MESH, 4), in_(0.06), RUBBER, 0.003, (x, y) => y > 0.63 && x > 0.301); open([[-0.2, 0.629], [0.3, 0.629], [0.3, 0.653], [-0.2, 0.656]], in_(0.06), RUBBER, 0.003, (x, y) => y > 0.63 && x < 0.299); // tailIn closes them at the back
  sk.cut([[0.655, 1.845], [0.452, 1.955], [0.47, 1.972], [0.638, 1.888]], [0, 2], (x, y) => y > 0.7, RUBBER); // the slot at each end of the blade that lies in the tail
  sk.cut([[0.4, 0.16], [0.43, 0.3], [0.475, 0.41], [0.755, 0.41], [0.82, 0.3], [0.85, 0.16]], XY, back); // what the pod hides
  // the hollow of the plate
  { const to = (p) => [p[0], p[1], min(p[2] - 0.004, WELL)], o = open(R([[-0.25, 0.356], [0.268, 0.356, 0.03], [0.305, 0.484, 0.016], [-0.25, 0.484]]), to, PAINT, 0.005), at = new Map(), flat = (p) => { let q = at.get(p); if (!q) at.set(p, (q = [...to(p), p[3] * 0.4, 0.05, 1])); return q; }; half.push(...o.map(([a, b, d, s]) => [flat(a), flat(b), flat(d), s])); }
  sunk([[-0.2, 0.15], [0.36, 0.15], [0.36, 0.292], [-0.2, 0.292]], 0.11, RUBBER);
}

/** and what stands in them */
export function* tailIn(T) {
  const { m, g, sk, half, hi, some, fine, lin, lamps, far, tailZ, side, PAINT, TRIM, RUBBER, METAL, TAIL, RED, RIM } = T, on = (x, y, d) => { const p = sk.at(2, 1, abs(x), y, 0.1); return [(p[0] + p[3] * d) * (x < 0 ? -1 : 1), p[1] + p[4] * d, p[2] + p[5] * d]; };
  // THE LAMP: one bar of light under the lip, and below it two lobes of smoked glass, round at their feet, with a tooth of the body between them
  m.mirrorX(() => {
    const top = (x) => 0.8325 - 0.012 * clamp((x - 0.76) / 0.08, 0, 1) ** 2, low = (x) => 0.8035 + 0.007 * clamp((x - 0.815) / 0.025, 0, 1) ** 2, bar = (x0, x1, y0, y1, d, s, n) => m.surf((x, k) => on(x, mix(y0(x), y1(x), k), d + (k > 0.2 && k < 0.8 ? 0.004 : 0)), lin(x0, x1, far(n, 3)), hi ? [0, 0.25, 0.75, 1] : [0, 1], s);
    bar(0.514, 0.831, low, top, -0.007, TAIL + (hi ? 0.327 : 0.3225), 13);
    const foot = (x) => x > 0.69 ? 0.7625 + 0.032 * clamp((0.735 - x) / 0.032, 0, 1) ** 2 + 0.024 * clamp((x - 0.796) / 0.032, 0, 1) ** 2 : 0.7625 + 0.032 * clamp((x - 0.643) / 0.032, 0, 1) ** 2 + 0.034 * clamp((0.572 - x) / 0.047, 0, 1) ** 2;
    for (const [a, b] of [[0.525, 0.675], [0.703, 0.828]]) bar(a, b, foot, () => 0.797, -0.008, METAL + 0.27, 11);
    m.surf((x, k) => on(x, mix(0.752, (abs(x - 0.689) < 0.012 ? 0.793 : foot(x)) - 0.005, k), 0.001), [0.6435, 0.652, 0.66, 0.668, 0.677, 0.684, 0.694, 0.701, 0.71, 0.718, 0.726, 0.7345], [0, 0.5, 1], PAINT); // the tooth
    lamps.tail.push(on(0.68, 0.815, 0.02));
  });
  // the third light, a thin bar in the lip
  m.surf((x, y) => on(x, y, 0.0016), lin(-0.17, 0.17, far(9, 4)), hi ? [0.8725, 0.876, 0.8795] : [0.872, 0.88], TAIL + 0.1);
  yield;
  // THE BAND: a panel in the body's colour, pierced with rows of holes, leans in from the brow; under its edge a gap and a black blade that comes back out to the bumper
  { const lean = (y, x) => 0.004 + 0.026 * clamp((over(x) - y) / 0.078, 0, 1), end = (k) => mix(0.7955, 0.763, k);
    m.mirrorX(() => { m.surf((u, k) => { const x = mix(0.303, end(k), u), y = mix(over(x) - 0.002, 0.631, k); return on(x, y, -lean(y, x)); }, lin(0, 1, far(17, 5)), [1, 0.67, 0.33, 0], PAINT + 0.13); m.surf((x, k) => on(x, 0.631, -mix(0.03, 0.05, k)), lin(0.303, 0.762, far(9, 4)), [0, 1], RUBBER);
      m.surf((u, k) => { const y1 = 0.621, x = mix(0.303, mix(0.752, 0.7, max(0, k) ** 1.5), u), y = mix(y1, min(y1, under(x) + 0.003), k); return on(x, y, -mix(0.034, 0.005, k)); }, lin(0, 1, far(13, 5)), [1, 0.5, 0], RUBBER); m.surf((x, k) => on(x, 0.621, -mix(0.034, 0.07, k)), lin(0.303, 0.752, far(9, 4)), [0, 1], RUBBER);
      for (const [a, w] of [[0.236, 0.007], [0.262, 0.007], [0.288, 0.012]]) m.surf((y, k) => { const x = a - 0.32 * (0.65 - y) + along_([[-w], [-w * 0.7], [w * 0.7], [w]], k)[0]; return on(x, y, -0.008 - 0.042 * clamp(abs(k - 1.5) - 0.5, 0, 1)); }, [0.535, 0.59, 0.649], [0, 1, 2, 3], TRIM + 0.34); }); // dark ribs beside the mouth
    m.surf((x, k) => { const [, , z] = on(x, 0.6, 0); return [x, mix(0.51, 0.72, k), z - 0.058 - 0.03 * k]; }, lin(-0.81, 0.81, far(13, 7)), [0, 1], RUBBER); // the dark behind it all
    if (fine) { const H = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 31; i++) { const y = 0.699 - r * 0.0142, x = 0.325 + (i + (r % 2) / 2) * 0.0158; if (y > over(x) - 0.008 || x > end((0.709 - y) / 0.078) - 0.013) continue; const n = sk.at(2, 1, x, y, 0.1).slice(3), rx = 0.0046 + 0.0005 * r, ry = 0.003 + 0.0007 * r, P = [0, 1, 2, 3, 4].map((j) => { const a = (j * PI) / 2.5 + 0.3, X = x + cos(a) * rx, Y = y + sin(a) * ry; return [...on(X, Y, 0.002 - lean(Y, X)), ...n]; }); for (let j = 1; j < 4; j++) H.push([P[0], P[j], P[j + 1], RUBBER + 0.25]); } lay(m, H); } }
  yield;
  // THE VENT behind the glass of the engine: a smooth black panel fills the narrow end of the deck, and slats lie across behind the painted tongue
  { const dk = (x, z, d) => { const p = sk.at(1, 1, abs(x), z, 0.1); return [x, (p ? p[1] : 0.89) + d, z]; }, w = (z) => mix(0.45, 0.3, clamp((z - 1.6) / 0.24, 0, 1)) - 0.05 * clamp((z - 1.78) / 0.06, 0, 1), X = lin(-1, 1, far(13, 5));
    m.surf((u, z) => dk(u * w(z), z, 0.004), X, lin(1.6, 1.85, far(6, 3)), TRIM);
    for (let k = 0; k < (hi ? 5 : 3); k++) { const z = 1.2 + k * (hi ? 0.034 : 0.06); m.surf((u, t) => dk(u * (0.27 - 0.06 * (z - 1.2)), z + 0.026 * t, t < 0.5 ? 0.004 + 0.024 * t : 0.016 - 0.02 * (t - 0.5)), lin(-1, 1, far(7, 5)), [0, 0.5, 1], TRIM + 0.34); } }
  yield;
  // THE PLATE, and THE PIPE: one wide mouth, broader above than below, whose bright walls run in to a black oval with two pipes in it
  plateText(T, [0, 0.427, WELL + 0.012], 'ALI-06', 0.46, 0.108, RIM + 0.1, RUBBER, { A: [[0, 0, 0, 1.3], [0, 1.3, 1, 2], [1, 2, 2, 1.3], [2, 1.3, 2, 0], [0, 0.72, 2, 0.72]] }, 0.0064); m.box(0, 0.427, WELL, 0.474, 0.12, 0.022, RUBBER);
  { const [y, w, h] = PIPE, n = far(32, 16), A = lin(0, PI * 2, n + 1), O = (a, sx, sy, p) => { const c = cos(a), s = sin(a), e = (abs(c) ** p + abs(s) ** p) ** (-1 / p); return [c * e * sx, s * e * sy]; }, z = tailZ(0, y), rows = (P, s) => m.surf((a, k) => { const [sx, sy, p, d] = along_(P, k), q = O(a, sx, sy, p); q[0] *= 1 + 2.4 * q[1] * clamp((sx - 0.1) / 0.07, 0, 1); return [q[0], y + q[1], tailZ(q[0], y + q[1]) + d]; }, A, P.map((_, i) => i), s);
    rows([[0.206, 0.052, 8, -0.05], [0.206, 0.052, 8, 0.002], [0.198, 0.0485, 8, 0.005]], RUBBER);
    rows([[0.198, 0.0485, 8, 0.005], [0.194, 0.046, 8, 0.008], [0.188, 0.043, 7, 0.005]], METAL + 0.345); rows([[0.188, 0.043, 7, 0.005], [0.15, 0.0405, 6, -0.022], [w + 0.006, h + 0.003, 4, -0.05]], RIM + 0.345); rows([[w + 0.006, h + 0.003, 4, -0.05], [w, h, 4, -0.056], [0.001, 0.001, 2, -0.066]], TRIM);
    if (hi) m.mirrorX(() => { for (const [r0, r1, d0, d1, sl] of [[0.031, 0.031, -0.042, -0.066, METAL], [0.026, 0.031, -0.038, -0.042, METAL + 0.33], [0.026, 0.026, -0.066, -0.038, TRIM]]) m.surf((a, k) => [0.052 + cos(a) * mix(r0, r1, k), y + sin(a) * mix(r0, r1, k), z + mix(d0, d1, k)], lin(0, PI * 2, far(17, 9)), [0, 1], sl); }); // two pipes, side by side in the dark
    lamps.pipe.push([0, y, z + 0.05]); }
  yield;
  // UNDER IT: at each side the pod, a closed black body which leans forward to the road and wraps round the corner to the arch
  { const zP = (x) => tailZ(min(x, 0.82), 0.5) + 0.002, face = (x, y) => zP(x) - 0.445 * max(0, 0.42 - y) - 1.1 * max(0, 0.2 - y) - 0.12 * max(0, x - 0.78), X = lin(0, 1, far(13, 5)), at = (u, y, d) => { const x = mix(INNER(y), OUTER(y), u); return [x, y, face(x, y) + d]; };
    m.mirrorX(() => {
      m.surf((u, k) => { const [y, d] = along_([[0.424, -0.12], [0.43, -0.03], [0.428, -0.008], [0.419, 0]], k); return at(u, y, d); }, X, [3, 2, 1, 0], TRIM + 0.35); m.surf((u, y) => at(u, y, 0), X, [0.293, 0.35, 0.419], RUBBER + 0.33); // the hood and the face
      m.surf((x, y) => [x, y, face(x, y) + 0.0015], lin(0.448, 0.742, far(6, 3)), [0.335, 0.371], RUBBER); m.surf((x, y) => [x, y, face(x, y) + 0.003], lin(0.46, 0.73, far(6, 3)), [0.342, 0.364], RED + 0.06);
      m.surf((u, k) => at(u, 0.293, -0.024 * k), X, [0, 1], RUBBER); m.surf((u, y) => at(u, y, -0.024), X, [0.146, 0.2, 0.293], RUBBER + 0.34); // and the lower half, further in
      for (const [a, b] of [[0, 0.045], [0.955, 1]]) m.surf((u, y) => at(u, y, 0), [a, b], [0.146, 0.2, 0.293], TRIM + 0.33); m.surf((y, k) => { const p = at(0.045, y, -0.024 * k); return p; }, [0.146, 0.2, 0.293], [0, 1], RUBBER); m.surf((y, k) => at(0.955, y, -0.024 * k), [0.146, 0.2, 0.293], [0, 1], RUBBER); // its two edges stand
      m.surf((y, k) => at(0, y, -0.17 * k), [0.146, 0.2, 0.293, 0.35, 0.419], [0, 1], RUBBER + 0.33); // the side that looks to the middle
      for (const u of [0.62, 0.325]) { const x = mix(INNER(0.22), OUTER(0.22), u); plate(T, m, x, [[face(x, 0.15) - 0.05, 0.15], [face(x, 0.15) - 0.002, 0.15], [face(x, 0.2) - 0.002, 0.2], [face(x, 0.292) - 0.002, 0.292], [face(x, 0.292) - 0.05, 0.292]], 0.012, TRIM + 0.33, u > 0.5 ? 0.1 : 0.05); }
      m.surf((y, k) => { const [x0, , z0] = at(1, y, 0); return [x0 + 0.012 * sin(PI * 0.5 * clamp(k * 4, 0, 1)), y, mix(z0, 1.885, k)]; }, [0.146, 0.2, 0.26, 0.33, 0.39, 0.424], [1, 0.6, 0.25, 0.12, 0.04, 0], TRIM + 0.33); // the cheek runs forward, into the body above and as far as the arch below
      m.surf((x, y) => [x, y, mix(2.085, 2.05, (y - 0.19) / 0.11)], lin(0, 0.37, far(5, 3)), [0.18, 0.305], RUBBER); m.surf((x, k) => [x, 0.146, mix(1.86, face(x, 0.146), k)], lin(0.29, 0.895, far(7, 3)), [0, 1], RUBBER);
      // the middle: a line that ties the pods together, and under it the floor climbing out of the dark
      m.surf((x, k) => { const [y, d] = along_([[0.307, 0], [0.305, 0.012], [0.296, 0.014], [0.291, 0]], k); return on(x, y, d); }, lin(0, 0.365, far(7, 3)), [0, 1, 2, 3], TRIM + 0.345);
      const go = (t) => t * t * (1.6 - 0.6 * t); m.surf((x, t) => [x, mix(0.142, 0.196, go(t)), mix(1.85, 2.1, t)], lin(0, 0.33, far(5, 3)), lin(0, 1, far(7, 4)), RUBBER); m.surf((x, k) => [x, ...along_([[0.196, 2.1], [0.186, 2.104], [0.142, 1.98]], k)], lin(0, 0.33, far(5, 3)), [0, 1, 2], TRIM + 0.33);
    }); }
  yield;
}
