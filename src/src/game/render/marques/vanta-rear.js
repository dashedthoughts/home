// VANTA GT from behind: a hook of red round a smoked glass at each corner, its long thin blade running in over the lid; a wide deck that ends in a lip over a hollow;
// and a black lower half with the plate in it, a net pocket with one big slanted pipe in each corner, and a blade under it all that arches up in the middle.
import { ss, mix, tag } from './tools.js';
import { Skin, round, wall } from './cage.js';

const { PI, sin, cos, abs, min, max, floor } = Math, XY = [0, 1], XZ = [0, 2], REAR = (x, y, z) => z > 1.7;
export const HATCH = [[-0.2, 1.2], [0.466, 1.212, 0.05], [0.438, 1.8, 0.07], [0.39, 1.912, 0.06], [-0.2, 1.955]];
const FRAME = [[-0.2, 1.165], [0.496, 1.177, 0.06], [0.466, 1.81, 0.08], [0.408, 1.936, 0.07], [-0.2, 1.98]]; // black round the glass
// the lamp's glass, from the lid's edge out and round onto the wing; the blade's bed in the lid; the black half; the pocket
const LAMP = [[0.502, 0.774], [0.81, 0.769, 0.05], [0.874, 0.783, 0.04], [0.881, 0.835, 0.03], [0.838, 0.882, 0.035], [0.74, 0.904, 0.05], [0.522, 0.912]];
const BED = [[0.312, 0.812], [0.284, 0.786], [0.506, 0.784], [0.508, 0.813]];
const UNDER = [[-0.2, 0.12], [0.96, 0.12], [0.95, 0.262, 0.01], [0.716, 0.537, 0.06], [0.63, 0.586, 0.05], [-0.2, 0.593]];
const POCKET = [[0.246, 0.393], [0.353, 0.342], [0.49, 0.288, 0.03], [0.835, 0.286, 0.02], [0.75, 0.448, 0.04], [0.7, 0.472, 0.03], [0.474, 0.472, 0.05]];

/** what is sawn and painted, before the skin is laid down */
export function rearCuts({ c, sk, half, n }) {
  const { hi, TRIM, RUBBER, LENS } = c; if (c.mid) sk.cut(round(FRAME, n), XZ, (x, y, z) => y > 0.9 && z > 0.9, TRIM);
  const sink = (T, f, slot) => { const M = new Map(), v = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...f(p), p[3], p[4], p[5]])); return r; }; half.push(...T.map(([a, b, e]) => [v(a), v(b), v(e), slot])); };
  const hole = (o, d, side, slot) => { const { out, rim } = sk.cut(round(o, n), XY, REAR), to = (e) => (p) => [p[0] - max(0, p[3]) * e * side, p[1], p[2] - e]; if (hi) half.push(...wall(rim, to(d), RUBBER)); return [out, to(hi ? d : 0)]; };
  sk.cut([[1.6, 0.1], [2.4, 0.1], [2.4, 0.264], [1.6, 0.264]], [2, 1], (x) => x > 0.45, TRIM);
  { const [T, f] = hole(LAMP, 0.02, 0.7, TRIM); sink(T, f, hi ? LENS : TRIM); }
  if (c.mid) { const [T, f] = hole(BED, 0.01, 0, TRIM); sink(T, f, TRIM); }
  const [T, f] = hole(UNDER, 0.035, 0.5, TRIM); if (!c.mid) return sink(T, f, TRIM);
  const s = new Skin(); s.t = T; const { out, rim } = s.cut(round(POCKET, n), XY, REAR), g = (p) => { const q = f(p), d = hi ? 0.075 : 0; return [q[0] - max(0, p[3]) * d * 0.5, q[1], q[2] - d]; }; sink(s.t, f, TRIM); sink(out, g, TRIM);
  if (hi) for (const [a, b, N] of rim) { const v = (p) => [...p, ...N], A = v(f(a)), B = v(f(b)), D = v(g(b)), E = v(g(a)); half.push([A, B, D, RUBBER], [A, D, E, RUBBER]); }
}

/** what is laid on it */
export function rearParts({ c, at, line, bend, topY, tailZ }) {
  const { m, hi, mid, lin, lamps, PAINT, TRIM, RUBBER, METAL, TAIL } = c, way = (p) => bend(p, hi ? 6 : 2);
  /** a rounded strip along a path on the tail: w(t) = half its height, d = how deep its foot sits, h = how far it stands out of that */
  const bead = (pts, w, slot, d, h) => { const L = pts.length - 1, f = (t, s) => { const i = max(0, min(L - 1, floor(t * L))), q = t * L - i, a = pts[i], b = pts[i + 1], p0 = pts[max(0, i - 1)], p1 = pts[min(L, i + 2)], tx = mix(b[0] - p0[0], p1[0] - a[0], q), ty = mix(b[1] - p0[1], p1[1] - a[1], q), l = Math.hypot(tx, ty) || 1, r = w(t) * s, o = at(2, 1, mix(a[0], b[0], q) - (ty / l) * r, mix(a[1], b[1], q) + (tx / l) * r) || [0.8, 0.8, 1.9, 0, 0, 1], u = -d + h * (1 - s ** 4); return [o[0] + o[3] * u, o[1] + o[4] * u, o[2] + o[5] * u]; }; m.mirrorX(() => m.surf(f, lin(0, 1, hi ? 45 : 15), hi ? [-1, -0.75, 0, 0.75, 1] : [-1, 1], slot)); };
  // ---- the hook: a short arm on top that climbs to the lid, thick round the outer end, then the long blade over the lid's edge
  const HOOK = way([[0.555, 0.899], [0.65, 0.893], [0.75, 0.882], [0.82, 0.868], [0.853, 0.845], [0.848, 0.818], [0.815, 0.803], [0.72, 0.799], [0.6, 0.799], [0.45, 0.799], [0.31, 0.799]]);
  bead(HOOK, (t) => 0.004 + 0.0105 * ss(0.12, 0.42, t) * (1 - ss(0.55, 0.72, t)) + 0.0028 * ss(0.5, 0.7, t), TAIL, hi ? 0.012 : -0.006, hi ? 0.011 : 0.003);
  if (hi) { bead([[0.51, 0.783], [0.62, 0.783], [0.72, 0.783], [0.82, 0.786]], () => 0.0022, TAIL, 0.017, 0.006); }
  lamps.tail.push([0.74, 0.82, tailZ(0.74, 0.82)]);
  // ---- the end of the deck turns up into a lip, with a dark slot in front of it
  const zE = (x) => 2.066 + 0.236 * (1 - (x / 0.652) ** 2), top = (x, z) => topY(x, z);
  if (mid) { const f = (x, t) => { const a = abs(x), e = 1 - 0.75 * ss(0.36, 0.52, a), z = zE(a), y0 = top(a, z - 0.075) + 0.0015, y1 = top(a, z - 0.006) + 0.003 + 0.009 * e; if (t <= 2) { const q = t / 2; return [x, mix(y0, y1, q) + (q > 0 && q < 1 ? -0.0015 * e : 0), z - 0.075 + (0.095 + 0.018 * e) * q]; } return [x, y1 - 0.009, z + 0.018 + 0.017 * e]; };
    m.surf(f, lin(0.515, -0.515, hi ? 33 : 13), [3, 2, 1, 0], PAINT); m.surf((x, t) => { const p = f(x, 3); return [x, p[1] - 0.002 - 0.006 * t, p[2] - 0.002 - 0.05 * t]; }, lin(0.515, -0.515, hi ? 33 : 13), [1, 0], RUBBER); line(lin(0.0006, 0.475, hi ? 19 : 7).map((x) => [x, zE(x) - 0.084]), 1, 1, (t) => 0.0095 * (1 - ss(0.94, 1, t) * 0.7), RUBBER, 0.005); }
  // ---- shut lines: the lid from the glass's corners to the lamps and down, nearly upright, to the black; the bumper's from the lamp to the wheel
  if (mid) { const g = hi ? 0.0026 : 0.005; line(way([[0.425, 1.87], [0.5, 1.878], [0.553, 1.905], [0.572, 1.95], [0.553, 2.06], [0.53, 2.15]]), 1, 1, g); line(way([[0.505, 0.784], [0.49, 0.72], [0.472, 0.65], [0.456, 0.589]]), 2, 1, g, RUBBER, 0.0045);
    line(way([[0.846, 1.83], [0.812, 1.74], [0.775, 1.63], [0.748, 1.55]]), 0, 1, g); }
  if (hi) for (const [x, y] of [[0.295, 0.64], [0.72, 0.622], [0.862, 0.615]]) line(lin(0, PI * 2, 13).map((a) => [x + cos(a) * 0.009, y + sin(a) * 0.009]), 2, 1, 0.0009, RUBBER); // the parking sensors
  // ---- the black half: red reflectors, the plate, a net pocket and a pipe in each corner
  if (mid) { bead([[0.53, 0.546], [0.6, 0.545], [0.672, 0.541]], (t) => 0.0125 - 0.005 * t, TAIL, hi ? 0.034 : -0.003, hi ? 0.008 : 0.002); tag(c, [0, 0.478, tailZ(0, 0.478) + (hi ? -0.012 : 0.024)], 1, 'RL 077', 0.46, 0.11);
    if (hi) line(way([[0.37, 0.524], [0.5, 0.519], [0.6, 0.515], [0.7, 0.511]]), 2, 1, (t) => 0.001 + 0.0025 * t, RUBBER, -0.032);
    m.mirrorX(() => { const px = 0.66, py = 0.378, z = tailZ(px, py) + (hi ? -0.035 : 0.03), T = -0.3, oval = (r, d) => (a) => { const u = cos(a) * r * 1.12, v = sin(a) * r; return [px + u * cos(T) - v * sin(T), py + u * sin(T) + v * cos(T), z + d - 0.72 * (u * cos(T) - v * sin(T)) * (d > -0.05 ? 1 : 0.8)]; }, ring = (P, slot) => m.surf((i, a) => { const j = max(0, min(P.length - 2, floor(i))), q = i - j; return oval(mix(P[j][0], P[j + 1][0], q), mix(P[j][1], P[j + 1][1], q))(a); }, P.map((_, i) => i), lin(0, PI * 2, hi ? 31 : 11), slot);
      ring([[0.053, -0.12], [0.054, -0.01], [0.057, 0.002], [0.055, 0.008], [0.047, 0.004], [0.044, -0.03]], METAL); ring([[0.044, -0.03], [0.04, -0.1], [0.0005, -0.1]], RUBBER);
    }); lamps.pipe.push([-0.66, 0.378, tailZ(0.66, 0.378) + 0.02], [0.66, 0.378, tailZ(0.66, 0.378) + 0.02]);
    // the net: slanted threads both ways, each cut off where the pocket ends
    if (hi) { const O = round(POCKET, 3), inside = (x, y) => { let k = false; for (let i = 0, j = O.length - 1; i < O.length; j = i++) if (O[i][1] > y !== O[j][1] > y && x < ((O[j][0] - O[i][0]) * (y - O[i][1])) / (O[j][1] - O[i][1]) + O[i][0]) k = !k; return k; };
      for (const s of [-1, 1]) for (let e = -0.3; e < 1.5; e += 0.019) { let a = null, b = null; const end = () => { if (a && b[1] - a[1] > 0.012) { const A = a, B = b; m.mirrorX(() => m.surf((t, q) => { const x = mix(A[0], B[0], t) + q * 0.0014, y = mix(A[1], B[1], t); return [x, y, tailZ(x, y) - 0.092]; }, lin(0, 1, 3), [-1, 1], RUBBER)); } a = null; }; for (let y = 0.286; y <= 0.48; y += 0.005) { const x = e + s * (y - 0.38) * 1.1; if (inside(x, y) && x < 0.79 && !(x > 0.66 && abs(y - 0.378) < 0.064) && Math.hypot((x - 0.66) / 1.12, y - 0.378) > 0.05) { a ||= [x, y]; b = [x, y]; } else end(); } } } }
  // ---- the blade under it: deep at the corners, arching up in the middle, and the dark floor that shows below the arch
  if (mid) { const W = [[0, 2.33, 0.342, 0.268], [0.2, 2.312, 0.342, 0.268], [0.32, 2.284, 0.341, 0.267], [0.39, 2.258, 0.318, 0.238], [0.47, 2.222, 0.29, 0.212], [0.6, 2.165, 0.285, 0.208], [0.72, 2.085, 0.283, 0.21], [0.81, 1.98, 0.28, 0.213], [0.872, 1.885, 0.276, 0.216], [0.91, 1.8, 0.273, 0.218], [0.924, 1.752, 0.27, 0.22]], N = W.length - 1;
    const f = (i, k) => { const s = i < 0 ? -1 : 1, a = abs(i), j = min(N - 1, floor(a)), q = min(1, a - j), [x, z, y1, y0] = W[j].map((v, h) => { const p0 = W[max(0, j - 1)][h], p2 = W[j + 1][h], p3 = W[min(N, j + 2)][h]; return h === 0 ? mix(v, p2, q) : v + 0.5 * q * (p2 - p0 + q * (2 * p0 - 5 * v + 4 * p2 - p3 + q * (3 * (v - p2) + p3 - p0))); });
      const K = [[y1 + 0.006, 0.17], [y1, 0.012], [y1 - 0.006, 0.002], [mix(y1, y0, 0.45), 0], [y0 + 0.006, 0.022], [y0, 0.034], [y0 + 0.004, 0.2]], kk = max(0, min(5, floor(k))), y = mix(K[kk][0], K[kk + 1][0], k - kk), d = mix(K[kk][1], K[kk + 1][1], k - kk); return [s * x * (1 - d * 0.55), y, z - d]; };
    m.surf(f, lin(-N, N, hi ? 55 : 19), [0, 1, 2, 3, 4, 5, 6], TRIM);
    const G = (x, y, z) => [x, y, z]; m.surf((x, t) => G(x, mix(0.275, 0.165, t), 2.14 - 0.1 * x * x - 0.05 * t), lin(-0.62, 0.62, 5), [0, 1], RUBBER);
    if (hi) { m.box(0, 0.172, 2.09, 0.9, 0.01, 0.08, RUBBER); for (const x of [-0.34, 0.34]) m.box(x, 0.218, 2.13, 0.012, 0.09, 0.1, RUBBER); } }
}
