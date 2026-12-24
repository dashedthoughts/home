// ALISEO V6: the tail. One round lamp a side stands out of the corner of the body like the end of a barrel; between them a crisp lip runs across in one line, and under it
// the panel lies a finger deeper, open to the heat beside each lamp. Below is one painted bumper from arch to arch: the plate in a hollow of its own, three pipes in a dark
// oval, and at each side of them an outlet over the fins of the diffuser. Proportion and mood only, all of it our own drawing.
import { mix, clamp, plate, plateText } from './tools.js';
import { Skin, wall, lay } from './cage.js';
import { frame, lathe } from './lamps.js';

const { PI, cos, sin, abs, min, max, hypot } = Math;
/** the place k steps along a row of points */
const along_ = (P, k) => { const i = clamp(Math.floor(k), 0, P.length - 2), t = clamp(k - i, 0, 1); return P[i].map((v, d) => mix(v, P[i + 1][d], t)); };
export const EYE = [0.71, 0.806, 0.086]; // the lamp: where, and how big
const DEEP = 0.018, HEAT = 0.05, PIPE = [0.348, 0.107, 0.0485]; // how deep the panel and the mesh lie; the pipes: height, one from the next, radius
/** the panel under the lip leans in towards its foot, so the bumper has a ledge there */
const deep = (y) => DEEP + 0.016 * clamp((0.8 - y) / 0.11, 0, 1);
const LOW = [[0.205, 0.12], [0.205, 0.325, 0.01], [0.275, 0.4, 0.03], [0.7, 0.455, 0.022], [0.748, 0.3, 0.05], [0.757, 0.12]];
/** the blade over the fins: how high it lies */
const SHELF = [[0.2, 0.313], [0.29, 0.333], [0.37, 0.329], [0.46, 0.3], [0.57, 0.27], [0.76, 0.258]], shelf = (x) => { let i = 1; while (i < SHELF.length - 1 && x > SHELF[i][0]) i++; const [a, b] = [SHELF[i - 1], SHELF[i]], t = clamp((x - a[0]) / (b[0] - a[0]), 0, 1), m = (k) => (k <= 0 || k >= SHELF.length - 1 ? 0 : (SHELF[k + 1][1] - SHELF[k - 1][1]) / (SHELF[k + 1][0] - SHELF[k - 1][0])), h = b[0] - a[0], t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * m(i - 1) + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * h * m(i); };

/** the rounded edge of an opening: a bevel w wide that leads from the skin into the hole. It faces like the skin where it leaves it and like the wall where it goes in, so the light
 *  runs round it in one line, broad enough to be seen from the car behind. Gives back the bevel and the new, smaller rim */
const brink = (rim, w = 0.006, d = 0.005) => {
  const key = (p) => p.slice(0, 3).map((v) => Math.round(v * 2e4)).join(), at = new Map(), o = [], r = []; for (const [p, q, n] of rim) for (const v of [p, q]) { const k = key(v), e = at.get(k); if (e) e.n.push(n); else at.set(k, { p: v, n: [n] }); }
  for (const e of at.values()) { const s = [0, 1].map((a) => e.n.reduce((t, n) => t + n[a], 0)), l = hypot(...s) || 1, N = [s[0] / l, s[1] / l, 0], c = max(0.6, min(...e.n.map((n) => n[0] * N[0] + n[1] * N[1]))), p = e.p; e.a = [...p.slice(0, 3), p[3], p[4], p[5]]; e.b = [p[0] === 0 ? 0 : p[0] + (N[0] * w) / c, p[1] + (N[1] * w) / c, p[2] - d, ...N]; }
  for (const [p, q, n, s] of rim) { const [A, B] = [at.get(key(p)), at.get(key(q))]; if (A === B) continue; o.push([A.a, B.a, B.b, s], [A.a, B.b, A.b, s]); r.push([A.b, B.b, n, s]); } return [o, r];
};
/** every opening, sawn out of the skin */
export function tailCut(T) {
  const { sk, half, move, along, R, XY, hi, mid, PAINT, TRIM, RUBBER } = T, back = (x, y, z) => z > 1.9, [ex, ey, er] = EYE, n = hi ? 40 : mid ? 24 : 16, open = (pts, to, slot, w) => { const { out, rim } = sk.cut(pts, XY, back); if (hi) { const [edge, r] = brink(rim, w); half.push(...edge, ...wall(r, to, slot)); } else half.push(...wall(rim, to, slot)); return out; };
  // under the lip: the panel, and in it the mesh with its slanting inner edge
  const own = new Skin(), to = (p) => [p[0], p[1], p[2] - deep(p[1])]; own.t = move(open(R([[-0.2, 0.847], [0.35, 0.844], [0.62, 0.834], [0.785, 0.818], [0.779, 0.755], [0.745, 0.699, 0.05], [0.45, 0.691], [-0.2, 0.689]]), to, PAINT), to);
  { const { out, rim } = own.cut([[-0.2, 0.9], [0.37, 0.9], [0.37, 0.8372], [-0.2, 0.8392]], XY, back); half.push(...wall(rim, along(0, 0, -0.014), RUBBER), ...move(out, along(0, 0, -0.013), RUBBER)); } // a shadow gap under the lip, which goes on in the mesh
  T.heat = R([[0.33, 0.86], [0.9, 0.86], [0.9, 0.685], [0.47, 0.685, 0.07]]);
  { const { out, rim } = own.cut(T.heat, XY, back); half.push(...own.t, ...wall(rim, along(0, 0, -HEAT), RUBBER), ...move(out, along(0, 0, -HEAT), RUBBER)); }
  // the round hole the lamp stands in. It goes on over the top of the haunch, as far as the lamp stands out of it
  { const { rim } = sk.cut(Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2; return [ex + cos(a) * (er + 0.004), ey + sin(a) * (er + 0.004)]; }), XY, (x, y, z) => z > 1.6); half.push(...wall(rim, along(0, 0, -0.03), RUBBER)); }
  // the hollow of the plate: it comes out to the skin again at its foot
  { const to = (p) => [p[0], p[1], p[2] - mix(0.005, 0.05, clamp((p[1] - 0.47) / 0.17, 0, 1))], o = open(R([[-0.25, 0.64], [0.33, 0.64, 0.016], [0.276, 0.468, 0.03], [-0.25, 0.468]]), to, PAINT), at = new Map(), flat = (p) => { let q = at.get(p); if (!q) at.set(p, (q = [...to(p), p[3] * 0.6, p[4] + 0.07, p[5]])); return q; }; half.push(...o.map(([a, b, d, s]) => [flat(a), flat(b), flat(d), s])); }
  // the oval of the pipes, and the outlets at each side
  { const [y] = PIPE, o = open(R([[-0.3, y - 0.068], [0.183, y - 0.068, 0.067], [0.183, y + 0.068, 0.067], [-0.3, y + 0.068]]), along(0, 0, -0.09)); half.push(...move(o, along(0, 0, -0.085), RUBBER)); }
  open(R(LOW), along(0, 0, -0.1), TRIM);
}

/** and what stands in them */
export function* tailIn(T) {
  const { m, g, hi, mid, fine, lin, lamps, far, tailZ, side, inside, lace, PAINT, TRIM, RUBBER, METAL, TAIL, RED, RIM, LENS, DRL } = T, [ex, ey, er] = EYE;
  // THE LAMP: a barrel of red glass, a ring of light in two rows, and in the middle a bright bowl that goes in, with an eye of clear glass at the bottom
  m.mirrorX(() => {
    const N = far(40, 18), A = lin(0, PI * 2, N + 1), lean = 0.13, zf = 2.176, F = frame([ex, ey, zf], [lean, 0, 1]), L = (rows, slot, crisp, M = m) => lathe(M, F, rows, slot, { n: N, crisp }), z = (a) => zf - lean * er * cos(a);
    m.surf((a, t) => [ex + cos(a) * er, ey + sin(a) * er, mix(1.62, z(a) - 0.007, t)], A, [0, 1], RED + 0.12);
    L([[er, -0.007], [er - 0.0025, -0.0015], [er - 0.008, 0], [er - 0.011, -0.004]], RED + 0.08);
    if (hi) {
      const st = m.c, rows = [[er - 0.011, -0.004], [er - 0.017, -0.008], [er - 0.0225, -0.0085], [er - 0.029, -0.012], [er - 0.034, -0.0125]]; L(rows, TAIL); // two rows of lights: every one of them a bead, brighter in its middle
      for (let i = 0; i <= N; i++) for (let j = 0; j < rows.length; j++) m.s[st + i * rows.length + j] = TAIL + (j % 2 === 0 ? 0.13 : i % 2 ? 0.335 : 0.05);
      L([[er - 0.034, -0.0125], [er - 0.035, -0.007], [er - 0.038, -0.007]], RIM + 0.335, true); L([[er - 0.038, -0.007], [0.036, -0.018]], DRL + 0.22); L([[0.036, -0.018], [0.024, -0.034]], RIM + 0.335); L([[0.024, -0.034], [0.02, -0.024]], METAL + 0.335); L([[0.02, -0.024], [0.011, -0.018], [0.0004, -0.016]], DRL + 0.28);
    } else { L([[er - 0.013, -0.004], [er - 0.036, -0.01]], TAIL + 0.3225); L([[er - 0.036, -0.01], [0.022, -0.026]], DRL + 0.27); L([[0.022, -0.026], [0.0004, -0.026]], RIM); }
    lamps.tail.push([ex, ey, zf + 0.02]);
  });
  if (hi) { g.mirrorX(() => lathe(g, frame([ex, ey, 2.176], [0.13, 0, 1]), [[er - 0.011, -0.003], [er * 0.5, 0.004], [0.0004, 0.007]], LENS, { n: 32 })); // its clear cover
    // and the gloss on the barrel. It faces half the way the haunch does, so a lamp overhead lies on it as one broad light and not as a row of thin stripes
    const ring = (z) => Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * PI * 2, c = cos(a), s = sin(a), n = [mix(c, 0.45, 0.6), mix(s, 0.86, 0.6), 0.1], l = hypot(...n); return [ex + c * (er + 0.0015), ey + s * (er + 0.0015), z(c), ...n.map((v) => v / l)]; }), A = ring(() => 1.62), B = ring((c) => 2.166 - 0.13 * er * c), G = [];
    for (let i = 0; i < 32; i++) if (sin(((i + 0.5) / 32) * PI * 2) > -0.75) G.push([A[i], A[i + 1], B[i + 1], LENS], [A[i], B[i + 1], B[i], LENS]); lay(g, G); }
  // the third light, a thin bar in the lip
  m.surf((x, y) => [x, y, tailZ(x, y) + 0.0016], lin(-0.17, 0.17, far(9, 4)), hi ? [0.864, 0.8685, 0.873] : [0.863, 0.874], TAIL + 0.1);
  yield;
  // the mesh beside the lamps and in the outlets
  if (fine) { const h = inside(T.heat), hot = (x, y) => max(h(abs(x), y), 0.69 - y, y - 0.846, abs(x) - 0.79, er - hypot(abs(x) - ex, y - ey)); lace(hot, (x, y) => [x, y, tailZ(x, y) - deep(y) - 0.012], [-0.8, 0.8, 0.688, 0.848], 0.037, 0.0235, 0.004, TRIM);
    const lo = inside(T.R(LOW)); lace((x, y) => max(lo(abs(x), y), shelf(abs(x)) + 0.012 - y), (x, y) => [x, y, tailZ(x, y) - 0.05], [-0.76, 0.76, 0.25, 0.46], 0.037, 0.0235, 0.004, TRIM); }
  yield;
  // THE PLATE, and THREE PIPES in a row
  const zp = tailZ(0, 0.551) - 0.014; plateText(T, [0, 0.551, zp], 'ALI-06', 0.46, 0.108, RIM + 0.1, RUBBER, { A: [[0, 0, 0, 1.3], [0, 1.3, 1, 2], [1, 2, 2, 1.3], [2, 1.3, 2, 0], [0, 0.72, 2, 0.72]] }, 0.0064); m.box(0, 0.551, zp - 0.012, 0.474, 0.122, 0.022, RUBBER);
  m.box(0, 0.6305, zp - 0.012, 0.54, 0.012, 0.034, RUBBER); // over it the housing of its light, in the shadow of the edge
  { const [y, step, r] = PIPE, n = far(18, 10); for (const x of [-step, 0, step]) { const z = tailZ(0, y) + 0.006, C = (R0, z0, R1, z1, s) => m.surf((a, k) => { const q = mix(R0, R1, k); return [x + cos(a) * q, y + sin(a) * q, z + mix(z0, z1, k)]; }, lin(0, PI * 2, n + 1), [0, 1], s);
      C(r, -0.09, r, -0.003, METAL); C(r, -0.003, r - 0.003, 0, METAL + 0.33); C(r - 0.003, 0, r - 0.0065, -0.07, TRIM); C(r - 0.0065, -0.07, 0.0005, -0.07, RUBBER); } lamps.pipe.push([0, y, tailZ(0, y) + 0.05]); }
  yield;
  // UNDER IT: the blade over the fins, the outlet behind it, the fins, and the floor that climbs to them
  m.mirrorX(() => {
    const X = lin(0.203, 0.748, far(25, 9)), zb = (x) => tailZ(x, 0.3), top = (x) => mix(0.4, 0.461, clamp((x - 0.27) / 0.43, 0, 1));
    m.surf((x, k) => { const y = shelf(x), z = zb(x); return along_([[x, y + 0.004, z - 0.1], [x, y + 0.004, z - 0.004], [x, y, z + 0.003], [x, y - 0.007, z + 0.001], [x, y - 0.011, z - 0.008], [x, y - 0.011, z - 0.1]], k); }, X, [1, 2, 3, 4, 5], TRIM + 0.33); m.surf((x, k) => [x, shelf(x) + 0.0035, zb(x) - 0.005 - 0.095 * k], X, [0, 1], RUBBER);
    m.surf((x, t) => { const y = mix(shelf(x), top(x), t); return [x, y, zb(x) - 0.095]; }, X, [0, 1], RUBBER);
    // a red reflector in the outer corner of each
    { const Q = [[0.622, 0.434], [0.692, 0.442], [0.718, 0.342], [0.648, 0.366]], M = [0.67, 0.396], P = (u, v, s) => { const e = [0, 1].map((d) => mix(mix(Q[3][d], Q[2][d], u), mix(Q[0][d], Q[1][d], u), v)); return e.map((q, d) => M[d] + (q - M[d]) * s); }, at = (u, v, s, d) => { const p = P(u, v, s); return [p[0], p[1], tailZ(p[0], 0.39) + d]; };
      m.surf((u, v) => at(u, v, 1, -0.012), [0, 1], [0, 1], RED + 0.06); for (const [a, b] of [[[0, 0], [1, 0]], [[1, 0], [1, 1]], [[1, 1], [0, 1]], [[0, 1], [0, 0]]]) m.surf((t, k) => at(mix(a[0], b[0], t), mix(a[1], b[1], t), mix(1, 1.1, min(1, k)), k > 1 ? mix(-0.0085, -0.06, k - 1) : -0.0115 + 0.003 * k), [0, 1], [0, 1, 2], TRIM); }
    // the floor: in the middle to the foot of the bumper, at the sides up to the blade
    const z0 = 1.72, go = (t) => t * t * (1.6 - 0.6 * t), Tt = lin(0, 1, far(8, 4)), zi = (x) => tailZ(x, 0.25) - 0.004, zo = (x) => zb(x) - 0.02;
    m.surf((x, t) => [x, mix(0.128, 0.238, go(t)), mix(z0, zi(x), t)], lin(0, 0.205, far(4, 2)), Tt, RUBBER);
    m.surf((x, t) => [x, mix(0.128, shelf(x) - 0.009, go(t)), mix(z0, zo(x), t)], lin(0.205, 0.757, far(9, 4)), Tt, RUBBER);
    m.surf((t, k) => [0.206, mix(0.126, mix(0.238, shelf(0.206) + 0.01, k), go(t)), mix(z0, zo(0.206), t)], Tt, [0, 1], TRIM);
    m.surf((t, k) => [0.757 + 0.004 * k, mix(mix(0.128, shelf(0.757) - 0.009, go(t)), 0.33, k), mix(z0, zo(0.757), t)], Tt, [0, 1], RUBBER);
    for (const x of [0.29, 0.41, 0.53, 0.65]) { const e = zo(x) + 0.004, y = shelf(x) - 0.01; plate(T, m, x, [[1.8, 0.14], [1.9, 0.128], [e - 0.07, 0.132], [e - 0.025, 0.148], [e - 0.004, 0.19], [e, y], [e - 0.12, y], [1.8, 0.16]], 0.009, TRIM + 0.335); }
    // and the foot of the bumper beside them, closed inwards
    m.surf((z, k) => { const p = side(z, 0.3); return [mix(p[0] - 0.012, 0.75, k), 0.243, z]; }, lin(1.74, 2.0, far(6, 3)), [0, 1], RUBBER);
  });
  yield;
}
