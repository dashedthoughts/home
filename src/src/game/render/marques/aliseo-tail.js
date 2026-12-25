// ALISEO V6: the tail, short and high. A crisp lip, and close under it one dark line from side to side which ends in the lamps: a long bar of light over two short ones. Then a smooth
// painted panel; a dark band with mesh in its upper half and one wide pipe in the middle of it, in a bright mouth; a bumper with the plate in it; and at each side a black foot with
// an outlet over fins. Proportion and mood only, all of it our own drawing.
import { mix, clamp, plate, plateText } from './tools.js';
import { wall } from './cage.js';

const { PI, cos, sin, abs, min, max, hypot } = Math;
/** the place k steps along a row of points */
const along_ = (P, k) => { const i = clamp(Math.floor(k), 0, P.length - 2), t = clamp(k - i, 0, 1); return P[i].map((v, d) => mix(v, P[i + 1][d], t)); };
const PIPE = [0.606, 0.105, 0.046], WELL = 2.2; // the pipe: height, half its width, half its height. The plate stands upright at the bottom of its hollow
const LAMP = [[0.53, 0.861], [0.8, 0.853], [0.878, 0.836, 0.02], [0.858, 0.772, 0.03], [0.575, 0.772, 0.025], [0.53, 0.8, 0.01]], MESH = [[0.26, 0.645], [0.778, 0.645], [0.8, 0.718, 0.03], [0.42, 0.716, 0.06], [0.26, 0.662]];
const OUT = [[0.365, 0.175], [0.378, 0.29, 0.02], [0.405, 0.325, 0.02], [0.825, 0.325, 0.02], [0.845, 0.29, 0.02], [0.86, 0.175]], brow = (x) => mix(0.35, 0.424, clamp((x - 0.385) / 0.1, 0, 1)) - 0.04 * clamp((x - 0.79) / 0.07, 0, 1);

/** the rounded edge of an opening: a bevel w wide that leads from the skin into the hole. It faces like the skin where it leaves it and like the wall where it goes in, so the light
 *  runs round it in one line, broad enough to be seen from the car behind. Gives back the bevel and the new, smaller rim */
const brink = (rim, w = 0.006, d = 0.005) => {
  const key = (p) => p.slice(0, 3).map((v) => Math.round(v * 2e4)).join(), at = new Map(), o = [], r = []; for (const [p, q, n] of rim) for (const v of [p, q]) { const k = key(v), e = at.get(k); if (e) e.n.push(n); else at.set(k, { p: v, n: [n] }); }
  for (const e of at.values()) { const s = [0, 1].map((a) => e.n.reduce((t, n) => t + n[a], 0)), l = hypot(...s) || 1, N = [s[0] / l, s[1] / l, 0], c = max(0.6, min(...e.n.map((n) => n[0] * N[0] + n[1] * N[1]))), p = e.p; e.a = [...p.slice(0, 3), p[3], p[4], p[5]]; e.b = [p[0] === 0 ? 0 : p[0] + (N[0] * w) / c, p[1] + (N[1] * w) / c, p[2] - d, ...N]; }
  for (const [p, q, n, s] of rim) { const [A, B] = [at.get(key(p)), at.get(key(q))]; if (A === B) continue; o.push([A.a, B.a, B.b, s], [A.a, B.b, A.b, s]); r.push([A.b, B.b, n, s]); } return [o, r];
};
/** every opening, sawn out of the skin */
export function tailCut(T) {
  const { sk, half, move, R, XY, hi, PAINT, TRIM, RUBBER } = T, back = (x, y, z) => z > 1.9, inn = (d) => (p) => [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d], open = (pts, to, slot, w, keep) => { let { out, rim } = sk.cut(pts, XY, back); if (keep) rim = rim.filter(([p, q]) => keep((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)); if (hi && w) { const [edge, r] = brink(rim, w, w * 0.8); half.push(...edge, ...wall(r, to, slot)); } else half.push(...wall(rim, to, slot)); return out; }, sunk = (pts, d, slot, w, keep) => half.push(...move(open(R(pts), inn(d), RUBBER, w, keep), inn(d - 0.001), slot)); // keep: where one hollow runs on into the next there is no edge
  // the black foot: at the back between the bumper and the road, and round the corner to the arch
  sk.cut(R([[0.292, 0.05], [0.3, 0.332], [0.42, 0.466, 0.05], [0.52, 0.499, 0.04], [0.8, 0.497, 0.05], [0.888, 0.3], [0.92, 0.05]]), XY, back, TRIM); sk.cut([[-0.2, 0.05], [0.31, 0.05], [0.31, 0.338], [-0.2, 0.338]], XY, back, TRIM);
  sk.cut([[1.8, 0.05], [1.8, 0.21], [1.93, 0.235], [2.4, 0.76], [2.4, 0.05]], [2, 1], (x, y, z) => x > 0.6 && z > 1.8 && y < 0.5, TRIM);
  // the dark line under the lip, and the lamp at the end of it
  sunk([[-0.2, 0.818], [0.56, 0.815], [0.56, 0.8605], [-0.2, 0.864]], 0.02, RUBBER, 0, (x) => x < 0.555); T.eye = open(R(LAMP), inn(0.026), RUBBER); half.push(...move(T.eye, inn(0.025), RUBBER));
  // the band: a blade below, and over it the mesh, deeper
  sunk([[-0.2, 0.536], [0.55, 0.548, 0.12], [0.755, 0.6, 0.06], [0.778, 0.645], [-0.2, 0.645]], 0.02, RUBBER, 0.004, (x, y) => y < 0.644); sunk(MESH, 0.07, RUBBER, 0, (x, y) => y > 0.646);
  // the hollow of the plate
  { const to = (p) => [p[0], p[1], min(p[2] - 0.004, WELL)], o = open(R([[-0.25, 0.356], [0.268, 0.356, 0.03], [0.305, 0.494, 0.016], [-0.25, 0.494]]), to, PAINT, 0.005), at = new Map(), flat = (p) => { let q = at.get(p); if (!q) at.set(p, (q = [...to(p), p[3] * 0.4, 0.05, 1])); return q; }; half.push(...o.map(([a, b, d, s]) => [flat(a), flat(b), flat(d), s])); }
  sunk(OUT, 0.11, RUBBER); sunk([[-0.2, 0.19], [0.335, 0.19], [0.318, 0.306, 0.02], [-0.2, 0.306]], 0.14, RUBBER);
}

/** and what stands in them */
export function* tailIn(T) {
  const { m, g, sk, half, move, hi, some, fine, lin, lamps, far, tailZ, side, inside, lace, PAINT, TRIM, RUBBER, METAL, TAIL, RED, RIM, LENS } = T, on = (x, y, d) => { const p = sk.at(2, 1, abs(x), y, 0.1); return [(p[0] + p[3] * d) * (x < 0 ? -1 : 1), p[1] + p[4] * d, p[2] + p[5] * d]; };
  // THE LAMP: one long bar of light under the lip, and below it two short ones, each on a dark step
  m.mirrorX(() => {
    const yT = (x) => 0.8515 - 0.02 * clamp((x - 0.55) / 0.32, 0, 1) ** 1.6, bar = (x0, x1, y0, y1, d, s, n) => m.surf((x, k) => on(x, mix(y0(x), y1(x), k), d + (k > 0.2 && k < 0.8 ? 0.004 : 0)), lin(x0, x1, far(n, 3)), hi ? [0, 0.25, 0.75, 1] : [0, 1], s);
    bar(0.538, 0.866, (x) => yT(x) - 0.019, yT, -0.012, TAIL + (hi ? 0.325 : 0.3225), 13); bar(0.538, 0.866, (x) => yT(x) - 0.024, (x) => yT(x) - 0.02, -0.008, TRIM, 9);
    for (const [a, b] of [[0.572, 0.696], [0.742, 0.856]]) bar(a, b, () => 0.777, () => 0.822, -0.013, TRIM + 0.12, 6); // the two lobes under it are smoked glass
    m.surf((x, k) => { const u = (x - 0.719) / 0.024, y = mix(0.764, 0.8 - 0.026 * u * u, k); return on(x, y, 0.0012); }, lin(0.695, 0.743, far(9, 3)), [0, 0.5, 1], PAINT); // and the body comes up between them in a small tooth
    lamps.tail.push(on(0.7, 0.815, 0.02));
  });
  // the third light, a thin bar in the lip
  m.surf((x, y) => on(x, y, 0.0016), lin(-0.17, 0.17, far(9, 4)), hi ? [0.8725, 0.876, 0.8795] : [0.872, 0.88], TAIL + 0.1);
  yield;
  // the mesh, in the band and in the outlets
  if (fine) { const h = inside(T.R(MESH)), lo = inside(T.R(OUT)); lace((x, y) => h(abs(x), y), (x, y) => on(x, y, -0.028), [-0.81, 0.81, 0.64, 0.722], 0.03, 0.019, 0.0036, RUBBER + 0.34);
    lace((x, y) => lo(abs(x), y), (x, y) => on(x, y, -0.08), [-0.87, 0.87, 0.2, 0.415], 0.037, 0.0235, 0.004, TRIM); }
  m.mirrorX(() => m.surf((x, k) => on(x, 0.645, mix(-0.0185, -0.07, k)), lin(0.26, 0.777, far(9, 4)), [0, 1], RUBBER)); // the top of the blade under the mesh
  yield;
  // THE VENT behind the glass of the engine: a black panel with slats across, which fills the narrow end of the deck
  { const dk = (x, z, d) => { const p = sk.at(1, 1, abs(x), z, 0.1); return [x, (p ? p[1] : 0.89) + d, z]; }, w = (z) => mix(0.5, 0.35, clamp((z - 1.6) / 0.24, 0, 1)) - 0.05 * clamp((z - 1.78) / 0.06, 0, 1), X = lin(-1, 1, far(13, 5));
    m.surf((u, z) => dk(u * w(z), z, 0.002), X, lin(1.6, 1.845, far(6, 3)), RUBBER);
    for (let k = 0; k < (hi ? 6 : 3); k++) { const z = 1.612 + k * (hi ? 0.038 : 0.076), W = w(z + 0.02) - 0.025; m.surf((u, t) => dk(u * W, z + 0.026 * t, t < 0.5 ? 0.004 + 0.02 * t : 0.014 - 0.02 * (t - 0.5)), X, [0, 0.5, 1], TRIM); } }
  yield;
  // THE PLATE, and THE PIPE: one wide oval in a bright mouth, with a black collar between the two wings of the band
  plateText(T, [0, 0.427, WELL + 0.012], 'ALI-06', 0.46, 0.108, RIM + 0.1, RUBBER, { A: [[0, 0, 0, 1.3], [0, 1.3, 1, 2], [1, 2, 2, 1.3], [2, 1.3, 2, 0], [0, 0.72, 2, 0.72]] }, 0.0064); m.box(0, 0.427, WELL, 0.474, 0.12, 0.022, RUBBER);
  { const [y, w, h] = PIPE, n = far(40, 16), A = lin(0, PI * 2, n + 1), O = (a, sx, sy, p) => { const c = cos(a), s = sin(a), e = (abs(c) ** p + abs(s) ** p) ** (-1 / p); return [c * e * sx, s * e * sy]; }, z = tailZ(0, y), rows = (P, s) => m.surf((a, k) => { const [sx, sy, p, d] = along_(P, k), q = O(a, sx, sy, p); q[0] *= 1 + 0.13 * q[1] / 0.06 * (sx < 0.27 ? 1 : 0.4); return [q[0], y + q[1], (sx > 0.25 ? tailZ(q[0], y + q[1]) : z - 0.3 * q[0] * q[0]) + d]; }, A, P.map((_, i) => i), s);
    rows([[0.302, 0.071, 7, -0.03], [0.299, 0.069, 7, 0.004], [0.285, 0.064, 7, 0.006], [0.262, 0.058, 7, -0.006]], RUBBER);
    rows([[0.262, 0.058, 7, -0.006], [0.256, 0.056, 7, 0.004], [0.246, 0.0525, 6, 0.004]], METAL + 0.33); rows([[0.246, 0.0525, 6, 0.004], [w + 0.045, h - 0.004, 5, -0.06]], METAL); rows([[w + 0.045, h - 0.004, 5, -0.06], [0.001, 0.001, 2, -0.075]], RUBBER);
    if (hi) m.mirrorX(() => { for (const [r0, r1, d0, d1, sl] of [[0.043, 0.043, -0.026, -0.075, METAL], [0.036, 0.043, -0.018, -0.026, METAL + 0.33], [0.036, 0.036, -0.07, -0.018, TRIM]]) m.surf((a, k) => [0.066 + cos(a) * mix(r0, r1, k), y + sin(a) * mix(r0, r1, k), z + mix(d0, d1, k)], lin(0, PI * 2, far(25, 9)), [0, 1], sl); }); // two pipes, side by side in the dark
    lamps.pipe.push([0, y, z + 0.05]); }
  yield;
  // UNDER IT: a brow over each outlet, a red bar in its shadow, the fins, and the floor that climbs to them
  m.mirrorX(() => {
    const X = lin(0.385, 0.86, far(21, 7)), zb = (x) => tailZ(x, 0.4) - 0.006;
    m.surf((x, k) => { const y = brow(x), z = zb(x), o = 0.085 * clamp((x - 0.385) / 0.08, 0, 1) * clamp((0.88 - x) / 0.09, 0, 1); return along_([[x, y + 0.018, z - 0.03], [x, y + 0.008, z + o * 0.8], [x, y - 0.002, z + o], [x, y - 0.012, z + o * 0.8], [x, y - 0.022, z - 0.09]], k); }, X, [0, 1, 2, 3, 4], TRIM + 0.33);
    m.surf((x, y) => on(x, y, 0.002), lin(0.49, 0.75, far(6, 3)), [0.35, 0.368], RED + 0.06);
    m.surf((x, k) => along_([[x, 0.131, 2.0], [x, 0.152, zb(x) - 0.05], [x, 0.17, zb(x) + 0.012], [x, 0.182, zb(x) + 0.01], [x, 0.184, 2.02]], k), lin(0.366, 0.862, far(9, 4)), [0, 1, 2, 3, 4], RUBBER + 0.33); // the lower blade, which ties the fins together
    const z0 = 1.85, go = (t) => t * t * (1.6 - 0.6 * t), Tt = lin(0, 1, far(8, 4)), ze = (x) => tailZ(x, 0.21) - 0.004;
    m.surf((x, t) => [x, mix(0.142, 0.205, go(t)), mix(z0, ze(x), t)], [...lin(0, 0.36, far(5, 3)), ...lin(0.36, 0.86, far(7, 3)).slice(1)], Tt, RUBBER);
    // the fins: tall and black, close together in the middle, and at the sides under the brows
    for (const x of [0.12, 0.352, 0.5, 0.675, 0.852]) { const e = zb(x), y = x < 0.34 ? 0.306 : 0.326, o = x === 0.5 || x === 0.675 ? -0.004 : 0.006; plate(T, m, x, [[1.92, 0.128], [e - 0.06, 0.142], [e + o - 0.004, 0.166], [e + o + 0.045 * clamp((x - 0.4) / 0.1, 0, 1), y], [e - 0.12, y], [1.92, 0.2]], 0.011, RUBBER + 0.335, x < 0.4 ? 0.12 : 0); }
    m.surf((x, y) => [x, y, zb(0.1) - 0.13], [0, 0.35], [0.13, 0.32], RUBBER); m.surf((x, k) => along_([[x, 0.142, zb(x) - 0.12], [x, 0.165, zb(x) - 0.012], [x, 0.18, zb(x) - 0.012], [x, 0.18, zb(x) - 0.12]], k), lin(0, 0.366, far(7, 3)), [0, 1, 2, 3], RUBBER + 0.33); // the middle: a dark hollow over the end of the floor
    // and the foot of the bumper beside them, closed inwards
    m.surf((z, k) => { const p = side(z, 0.3); return [mix(p[0] - 0.012, 0.75, k), 0.24, z]; }, lin(1.87, 2.1, far(6, 3)), [0, 1], RUBBER);
  });
  yield;
}
