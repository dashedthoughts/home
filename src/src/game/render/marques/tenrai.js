import { clamp, ss, mix, tag } from './tools.js';
import { Skin, lay, outline, flow, smax, smin, spline } from './skin.js';

// TENRAI HX
// A drop of black glass set far forward between two high front wings, and behind it one long fall to a short, high tail. The flank is hollowed out like a hull:
// one ridge climbs from behind the front wheel to the hip, and all the air that runs over it goes into a mouth in front of the rear wheel.
// The body is its own (marques/skin.js): everything seen from above is a height over the plan, everything below hangs from the line of the plan like a wall,
// and the openings are cut out of it and folded in. Half of it is drawn, the other half is its mirror. x = across, z = along, nose at -2.35.
const { abs, min, max, hypot, sqrt, sin, cos, PI, exp } = Math;
const ZF = -1.165, ZR = 1.465, RF = 0.335, RR = 0.356, AF = 0.362, AR = 0.382;

const pick = (l, k) => { const i = clamp(Math.floor(k), 0, l.length - 2); return mix(l[i], l[i + 1], k - i); };

// THE PLAN: half the car seen from above, from the middle of the nose round to the middle of the tail
const PLAN = [[0, -2.35], [0.14, -2.322], [0.3, -2.262], [0.446, -2.188], [0.626, -2.075], [0.785, -1.935], [0.885, -1.765], [0.945, -1.58], [0.973, -1.38], [0.982, -1.165], [0.978, -0.95], [0.965, -0.7], [0.953, -0.35], [0.952, 0], [0.96, 0.35], [0.976, 0.75], [0.992, 1.1], [1.0, 1.465], [0.992, 1.75], [0.962, 1.95], [0.895, 2.09], [0.77, 2.18], [0.577, 2.242], [0.3, 2.278], [0, 2.29]];
const [plan, END] = (() => { let s = 0; const P = PLAN.map((q, i) => { if (i) s += hypot(q[0] - PLAN[i - 1][0], q[1] - PLAN[i - 1][1]); return [s, q]; }), N = P.length, M = ([t, q], o) => [2 * o - t, [-q[0], q[1]]]; return [spline([M(P[2], 0), M(P[1], 0), ...P, M(P[N - 2], s), M(P[N - 3], s)]), s]; })(); // it runs on over the middle, so the two halves meet without a corner
const memo = new Map(), at = (p) => { let e = memo.get(p); if (e) return e; if (memo.size > 4000) memo.clear(); const q = plan(p), a = plan(p - 2e-3), b = plan(p + 2e-3), tx = b[0] - a[0], tz = b[1] - a[1], l = hypot(tx, tz), nx = tz / l, nz = -tx / l, z = q[1], x = q[0], r = round(z), top = body(x, z), ex = x - nx * r, ez = z - nz * r;
  e = { x, z, nx, nz, r, top: top - r, low: low(z), ex, ez, cz: middle(ez), front: 1 - ss(-1.95, -1.6, z), rear: ss(1.95, 2.12, z) }; memo.set(p, e); return e; };
const pAt = (z) => { let a = 0, b = END; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (plan(m)[1] < z) a = m; else b = m; } return (a + b) / 2; };
const round = spline([[-2.36, 0.01], [-2.1, 0.012], [-1.9, 0.02], [-1.7, 0.036], [-1.45, 0.05], [-1.1, 0.055], [-0.8, 0.07], [-0.3, 0.1], [0.3, 0.1], [0.8, 0.1], [1.2, 0.105], [1.6, 0.1], [1.9, 0.07], [2.1, 0.03], [2.29, 0.014]]); // how round the shoulder is: an edge at the nose and the tail, a muscle between
const low = spline([[-2.35, 0.155], [-1.6, 0.142], [-1, 0.135], [1, 0.135], [1.85, 0.165], [2.1, 0.2], [2.29, 0.225]]);
const middle = spline([[-2.35, -2.349], [-2.19, -2.03], [-2.08, -1.86], [-1.94, -1.7], [-1.75, -1.55], [-1.5, -1.38], [-1.2, -1.15], [-0.8, -0.79], [0, 0], [1.4, 1.38], [1.75, 1.68], [2.05, 1.9], [2.18, 2.06], [2.25, 2.19], [2.29, 2.289]]);

// THE BODY FROM ABOVE: at each station five heights across it, and where they stand: middle, the edge of the bonnet's wedge, the valley, the crest of the wing, the side
const ROWS = spline([ // z, [y middle, wedge, valley, crest, side, x wedge, valley, crest, side]
  [-2.35, [0.395, 0.394, 0.392, 0.39, 0.388, 0.05, 0.17, 0.32, 0.5]], [-2.19, [0.45, 0.447, 0.436, 0.43, 0.42, 0.1, 0.25, 0.44, 0.64]], [-2.0, [0.51, 0.505, 0.472, 0.49, 0.448, 0.155, 0.35, 0.64, 0.84]], [-1.8, [0.566, 0.56, 0.508, 0.582, 0.505, 0.2, 0.44, 0.74, 0.925]],
  [-1.6, [0.615, 0.608, 0.545, 0.665, 0.6, 0.24, 0.5, 0.8, 0.965]], [-1.4, [0.655, 0.648, 0.58, 0.722, 0.685, 0.285, 0.54, 0.83, 0.985]], [-1.165, [0.695, 0.688, 0.632, 0.75, 0.732, 0.37, 0.58, 0.85, 0.99]], [-0.9, [0.725, 0.718, 0.682, 0.752, 0.735, 0.43, 0.61, 0.845, 0.99]],
  [-0.6, [0.745, 0.738, 0.712, 0.745, 0.728, 0.45, 0.66, 0.84, 0.985]], [-0.2, [0.755, 0.752, 0.757, 0.752, 0.73, 0.45, 0.68, 0.84, 0.985]], [0.2, [0.765, 0.765, 0.782, 0.765, 0.742, 0.45, 0.68, 0.84, 0.985]], [0.6, [0.77, 0.77, 0.785, 0.788, 0.765, 0.45, 0.64, 0.84, 0.99]],
  [0.9, [0.765, 0.765, 0.768, 0.828, 0.79, 0.4, 0.6, 0.84, 0.995]], [1.2, [0.76, 0.76, 0.752, 0.857, 0.81, 0.36, 0.57, 0.84, 1.0]], [1.47, [0.758, 0.758, 0.745, 0.866, 0.815, 0.33, 0.55, 0.83, 1.0]], [1.77, [0.765, 0.764, 0.75, 0.852, 0.805, 0.3, 0.52, 0.81, 0.99]], [2.03, [0.786, 0.785, 0.772, 0.82, 0.792, 0.28, 0.5, 0.77, 0.94]], [2.29, [0.828, 0.826, 0.818, 0.806, 0.79, 0.25, 0.46, 0.7, 0.9]],
]);
const H = new Float64Array(5), D2 = new Float64Array(5), CC = new Float64Array(5), DD = new Float64Array(5);
function body(x, z) { // a smooth line through the five, level in the middle
  const R = ROWS(clamp(z, -2.38, 2.32)), X = [0, R[5], R[6], R[7], R[8]]; x = abs(x);
  for (let i = 0; i < 4; i++) H[i] = X[i + 1] - X[i]; CC[0] = 0.5; DD[0] = (3 * (R[1] - R[0])) / (H[0] * H[0]);
  for (let i = 1; i < 4; i++) { const r = 6 * ((R[i + 1] - R[i]) / H[i] - (R[i] - R[i - 1]) / H[i - 1]), b = 2 * (H[i - 1] + H[i]) - H[i - 1] * CC[i - 1]; CC[i] = H[i] / b; DD[i] = (r - H[i - 1] * DD[i - 1]) / b; }
  D2[4] = 0; for (let i = 3; i >= 0; i--) D2[i] = DD[i] - CC[i] * D2[i + 1];
  let i = 0; while (i < 3 && x > X[i + 1]) i++; const h = H[i]; if (x > X[4]) return R[4] + (x - X[4]) * ((R[4] - R[3]) / h + (h * D2[3]) / 6);
  const A = (X[i + 1] - x) / h, B = 1 - A; return A * R[i] + B * R[i + 1] + (((A * A * A - A) * D2[i] + (B * B * B - B) * D2[i + 1]) * h * h) / 6;
}
// THE DROP OF GLASS: a bent screen running up into a flat crown, straight sides that lean in, and the long back
const crown = spline([[-1.5, 0.605], [-1.35, 0.668], [-1.131, 0.757], [-0.86, 0.862], [-0.619, 0.95], [-0.449, 1.02], [-0.278, 1.076], [-0.0735, 1.108], [0.1, 1.116], [0.268, 1.109], [0.455, 1.09], [0.711, 1.046], [1.086, 0.966], [1.45, 0.888], [1.8, 0.814], [2.0, 0.765], [2.3, 0.64]]);
const wide = spline([[-1.35, 0.6], [-0.9, 0.665], [-0.5, 0.7], [-0.08, 0.732], [0.25, 0.728], [0.45, 0.7], [0.7, 0.645], [1.1, 0.54], [1.47, 0.42], [1.95, 0.27], [2.3, 0.2]]), lean = spline([[-1.3, 1.2], [-0.5, 1.4], [0.1, 1.42], [0.45, 1.3], [0.7, 1.15], [1.1, 0.95], [1.5, 0.75], [2.0, 0.55], [2.3, 0.5]]), camber = spline([[-1.35, 0.1], [-0.7, 0.2], [-0.2, 0.32], [0.2, 0.33], [0.7, 0.22], [1.2, 0.22], [2.2, 0.2]]);
const drop = (x, z) => { x = abs(x); const c = crown(z - 0.95 * x * x * (1 - ss(-1.0, -0.22, z))) - camber(z) * x * x - 0.011 * exp(-((x / 0.085) ** 6)) * ss(-0.4, -0.15, z) * (1 - ss(0.6, 0.78, z)); return smin(c, 0.75 + lean(z) * (wide(z) - x), 0.13 - 0.06 * ss(0.3, 0.8, z)); };
const melt = (z) => 0.05 + 0.1 * ss(0.05, 0.85, z); // how softly glass and body flow together: a clean seam at the door, one skin behind it
const CREST = 0.012, fold = (x, z) => (z > -1.2 ? 0 : 0.012 * exp(-abs(abs(x) - ROWS(z)[5] - CREST) / 0.045) * ss(-2.27, -2.02, z) * (1 - ss(-1.5, -1.25, z))); // the bonnet's wedge has an edge
const height = (x, z) => smax(drop(x, z), body(x, z) + fold(x, z), melt(z));

// THE WALL below the shoulder: how far it stands in from the plan at a height
const tuck = (e, y) => { const d = e.top - y; let t = 0.045 * max(0, (0.56 - y) / 0.42) ** 2 * (1 - e.front) * (1 - e.rear) + e.front * 0.03 * ss(0.02, 0.16, d) + e.rear * (0.05 * ss(0.05, 0.066, d) - 0.012 * ss(0, 0.05, d) - 0.012 * ss(0.08, 0.3, d)); for (const [w, r, a] of [[ZF, RF, AF], [ZR, RR, AR]]) { const q = hypot(e.z - w, y - r) - a; if (abs(q) < 0.24) t -= 0.009 * exp(-((q / 0.085) ** 2)) * ss(0.0, 0.2, d); } return t; };
// THE HIP starts in a point under the shoulder and swells out behind one drawn line that falls from there to the arch of the wheel
const hipLine = (y, z) => (z - 0.775) * 0.62 + (y - 0.775) * 0.785, muscle = (y, z) => { if (z < 0.7 || z > 1.8) return 0; const u = hipLine(y, z), v = (z - 0.775) * 0.785 - (y - 0.775) * 0.62; return u <= 0 || v <= 0 ? 0 : 0.02 * ss(0, 0.06, u) * (1 - ss(0.08, 0.55, u)) * ss(0.45, 0.58, y) * ss(0.1, 0.34, v); };
/** the whole half: p along the plan, t = 0..1 up the wall, 1..2 round the shoulder, 2..3 in to the middle */
const hull = (p, t) => { p = clamp(p, 0, END); const e = at(p);
  if (t <= 1) { const y = e.low + (e.top - e.low) * t, k = tuck(e, y) - muscle(y, e.z); return [max(0, e.x - e.nx * k), y, e.z - e.nz * k]; }
  if (t < 2) { const a = ((t - 1) * PI) / 2, k = e.r * (1 - cos(a)), x = e.x - e.nx * k, z = e.z - e.nz * k, y = body(x, z) - e.r * (1 - sin(a)); return [x + muscle(y, e.z) * (1 - ss(1, 1.8, t)), y, z]; }
  const w = t - 2, x = e.ex * (1 - w), z = e.ez + (e.cz - e.ez) * w; return [x, height(x, z), z]; };
const up = (Y) => (x, z) => { const h = 1.2e-3, a = (Y(x - h, z) - Y(x + h, z)) / (2 * h), b = (Y(x, z - h) - Y(x, z + h)) / (2 * h), l = sqrt(a * a + b * b + 1); return [a / l, 1 / l, b / l]; };
const nTop = up(height), nBody = up(body), nDrop = up(drop);

// THE HOLLOW in the flank: its upper edge, its ridge, and how deep it is. Behind z = 0.1 the upper edge is the front lip of the hip and stands clear of what goes in under it
const ridge = spline([[-0.83, 0.59], [-0.76, 0.552], [-0.687, 0.492], [-0.56, 0.397], [-0.415, 0.327], [-0.21, 0.296], [0.02, 0.308], [0.267, 0.348], [0.5, 0.395], [0.74, 0.44], [1.1, 0.512]]), brow = spline([[-0.83, 0.59], [-0.77, 0.622], [-0.65, 0.643], [-0.483, 0.657], [-0.2, 0.678], [0, 0.69], [0.12, 0.682], [0.25, 0.645], [0.42, 0.571], [0.56, 0.508], [0.74, 0.44]]);
const deep = spline([[-0.83, 0], [-0.6, 0.05], [-0.35, 0.1], [-0.1, 0.122], [0.2, 0.14], [0.74, 0.17], [1.1, 0.18]]), sinkAt = (z, y) => { const u = z < 0 ? brow(z) : 0.69, a = clamp((u - y) / 0.2, 0, 1), b = clamp((y - ridge(z)) / 0.075, 0, 1); return max(0, deep(z)) * (1 - (1 - a) ** 2) * (1 - (1 - b) ** 2); };
const hollow = (p, t) => { const q = hull(p, t); return [q[0] - sinkAt(q[2], q[1]), q[1], q[2]]; };
const inHollow = (q) => max(ridge(q[2]) - q[1], q[1] - brow(q[2]), -0.83 - q[2], q[2] - 0.74), inDuct = (q) => max(ridge(q[2]) - q[1], q[1] - 0.69, 0.05 - q[2], q[2] - 1.0);

// WHAT IS CUT OUT, seen from above (x, z), from the front or the back (x, y), from the side (z, y)
const VENT = outline([[-0.1, -1.965], [0.12, -1.965], [0.168, -1.95, 0.02], [0.232, -1.5], [-0.1, -1.5]]), ventDeep = (z) => 0.095 * (1 - ss(-2.02, -1.6, z));
const SCOOP = outline([...flow([[0.66, 1.3], [0.7, 1.08], [0.79, 0.9], [0.9, 0.79]], 8), ...flow([[0.905, 0.79], [0.932, 0.95], [0.94, 1.15], [0.932, 1.36]], 6), [0.66, 1.62, 0.05]]), scoopDeep = (q) => min(0.09 * ss(0.8, 1.4, q[2]), max(0.01, q[1] - 0.765));
const LAMP = outline([[0.893, -1.36], [0.918, -1.42], [0.878, -1.62], [0.808, -1.79], [0.705, -1.915, 0.05], [0.595, -1.945, 0.04], [0.612, -1.855, 0.04], [0.715, -1.72], [0.79, -1.58], [0.85, -1.42]]);
const MOUTH = outline([[0.034, 0.08], [0.05, 0.19, 0.04], [0.026, 0.27, 0.08], [0.05, 0.352, 0.05], [0.3, 0.368], [0.63, 0.402, 0.05], [0.705, 0.24], [0.76, 0.17], [0.8, 0.08]]);
const TAIL = outline([[-0.1, 0.655], [0.5, 0.66], [0.655, 0.65, 0.04], [0.795, 0.46, 0.05], [0.83, 0.33, 0.06], [0.79, 0.245, 0.05], [0.63, 0.232, 0.04], [0.58, 0.1], [-0.1, 0.1]]);
const ENGINE = outline([[-0.1, 0.4], [0.47, 0.4], [0.462, 0.71, 0.03], [0.375, 1.08], [0.29, 1.5], [0.215, 1.86, 0.05], [0.18, 1.955, 0.06], [-0.1, 1.965]]);
// where the paint ends and the black begins: round the foot of the screen, along the doors, up to the corner of the roof
const CABIN = outline([[-0.1, -1.352], ...flow([[0, -1.352], [0.15, -1.337], [0.3, -1.283], [0.44, -1.185], [0.555, -1.045], [0.628, -0.89], [0.668, -0.72], [0.692, -0.52], [0.71, -0.3], [0.72, -0.08], [0.714, 0.1], [0.69, 0.27], [0.645, 0.42], [0.572, 0.565], [0.47, 0.7]], 40), [-0.1, 0.7]]);
const black = (q) => { const x = q[0], z = q[2]; return z < 0.45 ? CABIN(x, z) : z > 0.72 ? ENGINE(x, z) : min(CABIN(x, z), ENGINE(x, z)); };
const SCREEN = outline([[-0.1, -1.18], [0.12, -1.165], [0.3, -1.09], [0.45, -0.965], [0.55, -0.81], [0.592, -0.66, 0.06], [0.545, -0.34, 0.05], [-0.1, -0.33]]), DOOR = outline([[-0.63, 0.768], [-0.56, 0.818], [-0.449, 0.888], [-0.278, 0.96], [-0.107, 1.005], [0.063, 1.014], [0.345, 0.99, 0.02], [0.375, 0.912, 0.02], [0.233, 0.868], [0, 0.807], [-0.4, 0.768]]), QUARTER = outline([[0.4, 0.983, 0.01], [0.41, 0.925, 0.02], [0.59, 0.985, 0.02], [0.565, 1.0, 0.01]]), REAR = outline([[-0.1, 0.8], [0.262, 0.8, 0.03], [0.25, 0.98], [0.175, 1.55], [0.145, 1.9, 0.03], [-0.1, 1.905]]);
const PANEL = [0.575, 2.035]; // the wing lies in here
const LAMP_R = [0.757, 0.7, 0.098];

export const tenrai = {
  L: 4.7, wr: RF, wrR: RR, zf: ZF, zr: ZR, tw: 0.262, twR: 0.335, arch: AF, archR: AR, sill: 0.12, skin: false,
  hw: [[-2.35, 0.3], [-1.6, 0.94], [-1.165, 0.985], [0, 0.955], [1.465, 1.003], [2.0, 0.94], [2.35, 0.3]], ys: [[-2.35, 0.4], [-1.165, 0.74], [-0.7, 0.645], [-0.2, 0.735], [0.6, 0.77], [1.465, 0.86], [2.35, 0.8]], yc: [[-2.35, 0.4], [-1.165, 0.7], [1.465, 0.76], [2.35, 0.8]], prof: [[0, 0.03], [0.5, 0], [1, 0.02]],
  roof: [[-1.35, 0.668], [-0.619, 0.95], [-0.278, 1.076], [0.1, 1.116], [0.455, 1.09], [1.086, 0.966], [2.0, 0.774]], cab: [[-1.35, 0.5], [0, 0.7], [2, 0.2]], cz: [-1.35, 2.0], rail: 0.9, seatUp: -0.03,
  style: 'marque', wheel: 'twin', sz: -0.2, mirrors: true, wing: { at: [0, 0.8, 2.15], rise: 0.15, tilt: [-0.1, -0.98] },
  seat: { eye: [0.36, 0.945, 0.29], tip: 0.11, base: [0.7, -1.14], head: [1.05, -0.17], wb: 0.74, wt: 0.58, wheel: [0.36, 0.64, -0.2], tilt: 0.38, rim: 0.17, dy: -0.03, style: 'gt', cut: -1.12, roof: 1, sq: 0.4, hood: 1.0 },
  *faces(c) {
    const { m, g, aero, stay, hi, mid, lin, lamps } = c, { PAINT, TRIM, RUBBER, METAL, HEAD, TAIL: GLOW, DRL, LENS, RED } = c, half = [], glass = [], put = (q, slot) => half.push([q, slot]);
    // ---------------------------------------------------------------- the grid: close together where the plan turns and at the arches
    const nP = hi ? 90 : mid ? 41 : 27, ps = [0]; { const w = (p) => { const z = plan(p)[1]; return z < -1.5 ? 1.25 : abs(z - ZF) < 0.45 || abs(z - ZR) < 0.46 ? 1.35 : z > 1.9 ? 1.5 : 0.85; }; let sum = 0; const N = 600, W = Array.from({ length: N }, (_, i) => w(((i + 0.5) / N) * END)); const all = W.reduce((a, b) => a + b, 0); for (let i = 0, k = 1; i < N; i++) { sum += W[i]; while (k < nP && sum >= (all * k) / nP) { ps.push(((i + 1) / N) * END); k++; } } ps.push(END); }
    const nW = hi ? 20 : mid ? 9 : 6, nK = hi ? 6 : mid ? 3 : 2, nT = hi ? 27 : mid ? 13 : 9, ts = [...lin(0, 1, nW + 1), ...lin(1, 2, nK + 1).slice(1), ...lin(2, 3, nT + 1).slice(1)];
    const own = (Y) => (a, b) => { if (b < 2) return S.normal(a, b, hull, null); const q = hull(a, b); return Y(q[0], q[2]); }, S = new Skin(hull, ps, ts, null), skinN = (a, b) => (b >= 2 ? own(nTop)(a, b) : S.normal(a, b, hull, null)); yield* S.fill();
    const wall = [], top = [], wT = 2 * (ts.length - 1); S.tris.forEach((_, i) => { if (i % 3) return; const k = S.tris.slice(i, i + 3), t = max(S.b[k[0]], S.b[k[1]], S.b[k[2]]); (t <= 2 ? wall : top).push(...k); }); void wT;
    let W = wall, T = top; const cutW = (g) => { const r = S.part(W, g); W = r.out; return r; }, cutT = (g) => { const r = S.part(T, g); T = r.out; return r; }, body_ = [];
    const inward = (d) => (q, a) => { const e = at(a); return [-e.nx * d, 0, -e.nz * d]; };
    // ---------------------------------------------------------------- the wall: arches, mouth, hollow, tail
    for (const [w, r, a] of [[ZF, RF, AF], [ZR, RR, AR]]) { const k = cutW((q) => (abs(q[2] - w) > a + 0.08 ? 0.08 : hypot(q[2] - w, q[1] - r) - a)); put(S.fold(k.seam, () => [-0.03, 0, 0]), PAINT); } yield;
    { const k = cutW((q) => (q[2] > -1.75 ? 0.1 : MOUTH(q[0], q[1]))); put(S.fold(k.seam, inward(0.03)), PAINT); } yield;
    if (mid) W = S.along(W, ...[0.05, 0.058, 0.066].map((k) => (q, a, b) => (q[2] < 1.94 || b > 1 ? 0.1 : q[1] - at(a).top + k)));
    if (hi) W = S.along(W, ...[0, 0.02, 0.04, 0.06].map((k) => (q, a, b) => (q[2] < 0.72 || q[2] > 1.35 || q[1] < 0.45 ? 1 : hipLine(q[1], q[2]) - k)));
    { const k = cutW((q) => (q[2] < 1.95 ? 0.1 : TAIL(q[0], q[1]))); put(S.fold(k.seam, inward(0.03)), PAINT); } yield;
    { const k = cutW((q, a, b) => (q[2] < 1.99 || b > 1.7 ? 0.1 : hypot(q[0] - LAMP_R[0], q[1] - LAMP_R[1]) - LAMP_R[2])); put(S.fold(k.seam, () => [0, 0, -0.07]), RUBBER); } yield;
    { const before = W, k = cutW(inHollow); { const floor = [], lip = []; for (const e of k.seam) { const q = S.p[e[0]]; (q[2] > 0.36 && q[1] - ridge(q[2]) < 0.012 ? floor : lip).push(e); } put(S.fold(lip, () => [-0.016, 0, 0]), PAINT); put(S.fold(floor, () => [-0.012, 0, 0]), PAINT); put(S.fold(floor, () => [-0.14, 0, 0], 0.08), RUBBER); } const d = S.part(k.in, (q) => q[2] - 0.27 - 0.95 * (0.66 - q[1])); const row = (l, ...v) => S.along(l, ...v.map((k) => (q) => q[1] - ridge(q[2]) - k)); void before; yield;
      const duct = (p, t) => { const q = hull(p, t); return [q[0] - max(0.12, sinkAt(q[2], q[1]) + 0.02), q[1], q[2]]; }; put(yield* S.take(d.out, { f: duct }), RUBBER); put(S.fold(d.seam, () => [-0.13, 0, 0], 0, hollow), RUBBER); { let l = row(d.in, ...(hi ? [0.008, 0.02, 0.036, 0.055, 0.075] : [0.03, 0.07])); yield; if (hi) l = S.along(l, (q) => q[1] - brow(min(0, q[2])) + 0.02, (q) => q[1] - brow(min(0, q[2])) + 0.06); put(yield* S.take(l, { f: hollow }), PAINT); } const x = S.part(k.out, inDuct); put(yield* S.take(x.in, { f: duct }), RUBBER); }
    if (mid) { // the seam that runs on from the mouth to the wheel, and past the wheel to the lamp
      const t = hi ? 0.0045 : 0.006, line = (g, w, lim, slot = RUBBER) => { const k = S.band(W, g, w, lim); W = k.out; return k.in; };
      for (const [g, a, b] of [[(q) => q[1] - ridge(q[2]), 0.735, 1.4], [(q) => q[1] - 0.66 - 0.2 * (q[2] - 1.75), 1.6, 2.11], [(q) => q[1] - 0.592, -1.05, -0.8]]) put(yield* S.take(line(g, t, (q) => max(a - q[2], q[2] - b, abs(q[1] - 0.6) - 0.2)), { sink: 0.003 }), RUBBER);
      if (hi) put(yield* S.take(line((q) => q[2] - 0.2 - 0.13 * ss(0.66, 0.3, q[1]) + 0.05 * ss(0.3, 0.14, q[1]), 0.0028, (q) => max(-q[2], q[2] - 0.6)), { sink: 0.002 }), RUBBER); }
    // ---------------------------------------------------------------- from above: glass and roof, lamps, the bonnet's outlet, the mouths on the hips, the bed of the wing
    const G = cutT(black); yield; let B = G.in; const sub = (g) => { const r = S.part(B, g); B = r.out; return r.in; };
    for (const [g] of [[(q) => (q[2] > -0.2 ? 0.2 : SCREEN(q[0], q[2]))], [(q) => (q[0] < 0.4 ? 0.2 : DOOR(q[2], q[1]))], [(q) => (q[2] < 0.7 ? 0.2 : REAR(q[0], q[2]))], ...(hi ? [[(q) => (q[0] < 0.4 ? 0.2 : QUARTER(q[2], q[1]))]] : [])]) glass.push(yield* S.take(sub(g), { own: own(nTop), sink: 0.004 }));
    if (hi) for (const [g, w, lim] of [[(q) => q[2] + 0.325, 0.003], [(q) => q[2] - 0.775, 0.003, (q) => q[0] - 0.42], [(q) => q[0] - 0.09, 0.0025, (q) => max(-0.3 - q[2], q[2] - 0.76)]]) { const k = S.band(B, g, w, lim); B = k.out; put(yield* S.take(k.in, { own: own(nTop), sink: 0.002 }), RUBBER); } // the joints of the roof
    if (hi) { const k = sub((q) => max(ENGINE(q[0], q[2]) + 0.018, 0.86 - q[2])); put(yield* S.take(k, { own: own(nTop), sink: 0.004 }), RUBBER); }
    put(yield* S.take(B, { own: own(nTop) }), TRIM);
    if (hi) { const k = S.part(T, (q) => black(q) - 0.007); T = k.out; put(yield* S.take(k.in, { own: own(nTop), sink: 0.002 }), RUBBER); } // a hair of shade all round it
    // lamps lie across the shoulder, so both lists are cut
    for (const cutX of [cutT, cutW]) { let L = cutX((q, a, b) => (b < 1 ? 0.2 : LAMP(q[0], q[2]))).in; put(yield* S.take(L, { own: skinN, sink: 0.004 }), LENS); }
    { const k = cutT((q) => (q[2] > -1.4 ? 0.2 : VENT(q[0], q[2]))), f = (p, t) => { const q = hull(p, t); return [q[0], q[1] - ventDeep(q[2]), q[2]]; }, d = S.part(k.in, (q) => q[2] + 1.8); put(yield* S.take(d.in, { f }), RUBBER); put(yield* S.take(d.out, { f }), PAINT); put(S.fold(k.seam, (q) => [0, -ventDeep(q[2]) - 0.001, 0]), PAINT); }
    for (const cutX of [cutT, cutW]) { const k = cutX((q, a, b) => (q[2] < 0.75 || b < 1.1 ? 0.2 : SCOOP(q[0], q[2]))), f = (p, t) => { const q = hull(p, t); return [q[0], q[1] - scoopDeep(q), q[2]]; }, d = S.part(k.in, (q) => 1.36 - 0.75 * (q[0] - 0.78) - q[2]); put(yield* S.take(d.in, { f }), RUBBER); put(yield* S.take(d.out, { f }), PAINT); put(S.fold(k.seam, (q) => [0, -scoopDeep(q) - 0.001, 0]), PAINT); }
    { const k = cutT((q) => max(PANEL[1] - q[2], q[0] - PANEL[0]) * (q[2] > 1.7 ? 1 : 1)); put(yield* S.take(k.in, { own: own(nTop), sink: 0.014 }), TRIM); }
    if (hi) { T = S.along(T, ...[-0.05, -0.022, 0, 0.022, 0.05].map((k) => (q) => (q[2] > -1.2 ? 1 : q[0] - ROWS(q[2])[5] - CREST - k)));
      const k = S.band(T, (q) => q[0] - ROWS(q[2])[5] - CREST + 0.0024, 0.0024, (q) => max(q[2] + 1.36, -2.2 - q[2])); T = k.out; put(yield* S.take(k.in, { own: own(nTop), sink: 0.002 }), RUBBER); } // the bonnet's two joints, along the edge of the wedge
    put(yield* S.take(W, {}), PAINT); put(yield* S.take(T, { own: own(nTop) }), PAINT);
    m.mirrorX(() => { for (const [q, slot] of half) lay(m, q, slot); }); g.mirrorX(() => { for (const q of glass) lay(g, q, LENS); }); yield;

    // the light itself: one blade along the outer edge that turns in at the foot, and three small eyes under it, on the skin of the lamp
    { const on = (x, z, d = 0.0012) => [x, height(x, z) - d, z], B = spline([[0, [0.897, -1.405]], [0.25, [0.876, -1.6]], [0.52, [0.808, -1.758]], [0.78, [0.704, -1.873]], [1, [0.614, -1.919]]]), dir = (t) => { const a = B(t - 0.01), b = B(t + 0.01), l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      m.mirrorX(() => { m.surf((t, k) => { const q = B(t), d = dir(t), w = (k - 0.5) * 0.017 * ss(0, 0.12, t + 0.03) * ss(1.06, 0.8, t); return on(q[0] - d[1] * w, q[1] + d[0] * w); }, lin(0, 1, hi ? 24 : mid ? 10 : 6), [0, 1], DRL);
        for (const [x, z, a, b] of mid ? [[0.662, -1.852, 0.024, 0.017], [0.737, -1.775, 0.021, 0.015], [0.79, -1.683, 0.018, 0.013]] : [[0.7, -1.82, 0.04, 0.018]]) { const u = [0.72, 0.69], pt = (r, t) => { const n = 4, c = cos(t), s = sin(t), e = r * (abs(c) ** n + abs(s) ** n) ** (-1 / n), p = c * e * a, q = s * e * b; return on(x + p * u[0] - q * u[1], z + p * u[1] + q * u[0], 0.0014); }; m.surf(pt, [0.02, 1], lin(0, PI * 2, hi ? 17 : 9), HEAD); if (hi) m.surf((r, t) => pt(r, t), [1.18, 1.36], lin(0, PI * 2, 17), METAL); } }); } yield;
    // ---------------------------------------------------------------- behind the openings, and under the car
    const n = (a, b) => (hi ? a : b), P = (x) => { let a = 0, b = END / 2; for (let i = 0; i < 22; i++) { const q = (a + b) / 2; if (plan(q)[0] < x) a = q; else b = q; } return (a + b) / 2; }, Q = (x) => { let a = END / 2, b = END; for (let i = 0; i < 22; i++) { const q = (a + b) / 2; if (plan(q)[0] > x) a = q; else b = q; } return (a + b) / 2; };
    const off = (p, d, y) => { const e = at(clamp(p, 0, END)); return [max(0, e.x - e.nx * d), y, e.z - e.nz * d]; };
    const sideX = (z, y) => { const e = at(pAt(z)); if (y <= e.top) return e.x - tuck(e, y); const s = clamp(1 - (e.top + e.r - y) / e.r, 0, 1); return e.x - e.r * (1 - sqrt(1 - s * s)); };
    const net = (at_, x0, x1, y0, y1, d) => { const w = 0.0026, g = 0.024, h = y1 - y0; for (const s of [-1, 1]) for (let c = x0 - (s > 0 ? h : 0); c < x1 + (s > 0 ? 0 : h); c += g) { const t0 = max(0, s > 0 ? (x0 - c) / h : (c - x1) / h), t1 = min(1, s > 0 ? (x1 - c) / h : (c - x0) / h); if (t1 - t0 < 0.05) continue; m.surf((t, k) => off(at_(max(0.002, c + s * h * t + (k - 0.5) * 2 * w)), d + 0.003 * k * s, y0 + h * t), lin(t0, t1, 3), [0, 1], TRIM); } }; // the wire in front of the coolers
    m.mirrorX(() => {
      for (const [w, r, a, x0] of [[ZF, RF, AF, 0.64], [ZR, RR, AR, 0.6]]) { const K = lin(-0.6, PI + 0.6, n(26, 12)), A = (t) => [r + sin(t) * a, w + cos(t) * a], X = K.map((t) => { const [y, z] = A(t); return sideX(z, max(0.14, y)) - 0.02; }), X_ = (t) => { const u = clamp((t + 0.6) / (PI + 1.2), 0, 1) * (K.length - 1), i = min(K.length - 2, Math.floor(u)); return mix(X[i], X[i + 1], u - i); }; m.surf((t, k) => { const [y, z] = A(t); return [mix(x0, X_(t), k), min(max(0.12, y), body(mix(x0, X_(t), k), z) - 0.02), z]; }, K, [0, 0.25, 0.5, 0.75, 1], RUBBER); m.surf((t, k) => { const [y, z] = A(t); return [x0, mix(r, min(max(0.12, y), body(x0, z) - 0.02), k), mix(w, z, k)]; }, K, [0, 1], RUBBER); }
      // the mouth: a back wall in the dark, coolers, one carbon fin that parts the coolers' air from the brakes'
      const p1 = P(0.86); m.surf((p, k) => off(p, 0.17, mix(0.12, 0.44, k)), lin(0, p1, n(16, 8)), [0, 1], RUBBER); m.surf((p, k) => { const q = off(p, mix(0.012, 0.17, k), 0); q[1] = body(q[0], q[2]) - 0.045; return q; }, lin(0, p1, n(16, 8)), [0, 1], RUBBER);
      if (hi) net(P, 0.04, 0.45, 0.185, 0.385, 0.1);
      { const f = (u, t, s) => off(P(mix(0.47, 0.515, t) + 0.03 * (1 - u) ** 2 + (s ? 0.012 : 0)), mix(0.0, 0.15, t) + 0.02 * u, mix(0.15, 0.4, u)); m.surf((u, t) => f(u, t, 0), lin(0, 1, 5), [0, 0.5, 1], TRIM); m.surf((u, t) => f(u, t, 1), lin(0, 1, 5), [0, 0.5, 1], TRIM); m.surf((u, s) => f(u, 0, s), lin(0, 1, 5), [0, 1], TRIM); }
      // the front wing in the body's colour, thin and free at its end, and the black splitter under it, back to the wheel
      { const pe = P(0.66), f = (p, a) => { const u = p / pe, w = mix(0.08, 0.012, max(0, u) ** 3), d = mix(-0.034, 0.05, max(0, u) ** 4) + w * (1 - cos(a)), y = 0.168 + 0.004 * u + 0.018 * (1 - 0.8 * max(0, u) ** 5) * sin(a); return off(p, d, y); }; m.surf(f, lin(0, pe, n(22, 9)), lin(0, PI * 2, n(13, 7)), PAINT); }
      { const ends = pAt(-1.545), edge = (p, k) => { const D = -0.026 * (1 - ss(ends - 0.5, ends, p)), a = PI * (1.5 - clamp(k, 1, 2)); return off(p, k < 1 ? mix(0.2, D, k) : k > 2 ? mix(D, 0.3, k - 2) : D - 0.014 * cos(a), 0.131 + 0.011 * sin(a)); }; for (const K of [[0, 0.999], hi ? [1, 1.25, 1.5, 1.75, 2] : [1, 1.5, 2], [2.001, 3]]) m.surf(edge, lin(0, ends, n(34, 12)), K, TRIM); }
      // the sill: a thin black blade from wheel to wheel
      m.surf((z, k) => { const x = sideX(z, 0.14); return [x + pick([-0.03, 0.012, 0.016, 0.012, -0.2], k), pick([0.142, 0.137, 0.127, 0.118, 0.114], k), z]; }, lin(ZF + AF - 0.02, ZR - AR + 0.02, n(18, 7)), [0, 1, 2, 3, 4], TRIM);
      // under all of it a flat floor
      m.surf((z, k) => { const e = abs(z - ZF) < AF ? 0.64 : abs(z - ZR) < AR ? 0.6 : max(0.02, (z < -2.1 ? 0.4 : sideX(z, 0.16)) - 0.02); return [e * k, 0.128, z]; }, [-2.2, -2.0, -1.8, ZF - AF - 0.001, ZF - AF + 0.001, ZF + AF - 0.001, ZF + AF + 0.001, -0.3, 0.5, ZR - AR - 0.001, ZR - AR + 0.001, 1.62], [0, 1], RUBBER);
      yield_();
    });
    function yield_() {}
    yield;
    // under the glass: a dark deck, and the engine lying in its bay
    m.surf((z, x) => [x * (z < 0.72 ? max(0.02, wide(max(-1.2, z)) - 0.02 - 0.5 * ss(-1.0, -1.35, z)) : mix(0.5, 0.2, (z - 0.72) / 1.25)), z < 0.72 ? min(0.728, crown(z - 0.4 * x * x * (1 - ss(-1, -0.4, z))) - 0.03) : 0.68, z], [-1.34, -1.2, -1.05, -0.9, -0.6, -0.2, 0.3, 0.719, 0.721, 1.3, 1.96], [-1, -0.6, 0, 0.6, 1], RUBBER);
    m.surf((x, k) => [x * 0.5, mix(0.7, crown(0.73) - 0.05 - 0.36 * (x * 0.5) ** 2, k), 0.73], lin(-1, 1, 5), [0, 1], RUBBER);
    if (mid) { m.mirrorX(() => { m.tube([[0.1, 0.78, 0.95, 0.05, 0.05], [0.095, 0.785, 1.2, 0.055, 0.05], [0.085, 0.75, 1.55, 0.05, 0.04]], RED, n(8, 3), n(10, 6), 0.7); if (hi) for (let k = 0; k < 6; k++) m.tube([[0.1, 0.8, 0.97 + k * 0.095, 0.016, 0.016], [0.15, 0.78, 0.97 + k * 0.095, 0.016, 0.016], [0.185, 0.7, 0.97 + k * 0.095, 0.016, 0.016]], METAL, 4, 6); }); m.box(0, 0.76, 1.25, 0.07, 0.06, 0.62, TRIM); m.box(0, 0.72, 1.72, 0.22, 0.05, 0.2, TRIM); }
    yield;
    // ---------------------------------------------------------------- the tail
    m.mirrorX(() => {
      const q0 = Q(0.84), rear = (d, y0, y1, slot, a = Q(0.8), b = END, k = [0, 1], N = n(16, 8), bow = 0) => m.surf((p, t) => off(p, d - bow * (1 - (2 * t - 1) ** 2), mix(y0, y1, t)), lin(a, b, N), k, slot);
      rear(0.16, 0.12, 0.74, RUBBER, q0); m.surf((p, k) => { const q = off(p, mix(0.05, 0.17, k), 0); q[1] = body(q[0], q[2]) - 0.05; return q; }, lin(q0, END, n(12, 6)), [0, 1], RUBBER);
      if (hi) net(Q, 0.05, 0.76, 0.512, 0.668, 0.115);
      rear(0.045, 0.405, 0.515, TRIM, Q(0.765), END, hi ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1], n(16, 8), 0.045); rear(0.09, 0.4, 0.405, TRIM); m.surf((p, k) => off(p, mix(0.045, 0.16, k), 0.515), lin(Q(0.765), END, n(12, 6)), [0, 1], TRIM); m.surf((p, k) => off(p, mix(0.045, 0.16, k), 0.405), lin(Q(0.765), END, n(12, 6)), [0, 1], TRIM); // the carbon bar across, the coolers over it
      // ONE round lamp a side, standing out of the corner of the body: a ring of light broken at the bottom, a cold lens in it
      { const [X, Y, R] = LAMP_R, z = 2.186, N = n(30, 14); m.cyl(X, Y, z - 0.05, R - 0.007, R - 0.007, 0.1, TRIM, 'z', N, true); m.surf((a, k) => { const r = pick([R - 0.007, R - 0.012, R - 0.02, R - 0.026], k); return [X + cos(a) * r, Y + sin(a) * r, z + pick([0, 0.006, 0.006, -0.004], k)]; }, lin(0, PI * 2, N), [0, 1, 2, 3], TRIM); m.cyl(X, Y, z - 0.012, R - 0.02, R - 0.02, 0.012, LENS, 'z', N);
        const ring = (r, w, a0, a1, slot, h) => m.surf((a, t) => { const s = (t - 0.5) * 2; return [X + cos(a) * (r + w * s), Y + sin(a) * (r + w * s), z - 0.005 + h * (1 - s * s)]; }, lin(a0, a1, N), [0, 0.25, 0.5, 0.75, 1], slot); ring(R * 0.63, 0.0125, -PI / 2 + 0.42, 1.5 * PI - 0.42, GLOW, 0.012); if (hi) ring(R * 0.4, 0.004, 0, PI * 2, METAL, 0.004); m.ball(X, Y, z - 0.004, R * 0.22, R * 0.22, 0.012, RED, n(12, 6), n(7, 4)); lamps.tail.push([X, Y, z + 0.03]); }
      // two pipes a side in the lower corner, through a plate of their own
      m.surf((x, y) => { const q = mix(0.572, 0.82, x), a = at(Q(q)); return [q, mix(0.21, 0.402, y), a.z - 0.055]; }, lin(0, 1, n(6, 3)), [0, 1], TRIM);
      for (const [x, y] of [[0.742, 0.322], [0.622, 0.31]]) { const z = at(Q(x)).z - 0.005, N = n(22, 10); m.cyl(x, y, z - 0.05, 0.052, 0.049, 0.13, METAL, 'z', N, true); m.cyl(x, y, z - 0.05, 0.043, 0.043, 0.13, RUBBER, 'z', N, true); m.surf((a, k) => { const r = pick([0.043, 0.0475, 0.052], k); return [x + cos(a) * r, y + sin(a) * r, z + 0.015 + pick([0, 0.004, 0], k)]; }, lin(0, PI * 2, N), [0, 1, 2], METAL); m.cyl(x, y, z - 0.08, 0.044, 0.044, 0.01, RUBBER, 'z', N); lamps.pipe.push([x, y, z + 0.03]); }
      // the diffuser: two great frames, one a side, each the mouth of a tunnel that comes up from under the car; a flap across it and one fin
      { const zE = (x) => at(Q(x)).z + 0.03, pts = [[0.152, 0.112], ...flow([[0.152, 0.34], [0.16, 0.385], [0.2, 0.404]], n(6, 3)), ...flow([[0.45, 0.404], [0.49, 0.388], [0.517, 0.345]], n(6, 3)), [0.628, 0.112]], N = pts.length, I = pts.map((_, i) => i);
        const side = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(N - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), F = (i, d, back) => { const u = clamp(Math.floor(i), 0, N - 2), t = i - u, a = pts[u], b = pts[u + 1], c = side[u], e = side[u + 1], x = mix(a[0] + c[0] * d, b[0] + e[0] * d, t), y = mix(a[1] + c[1] * d, b[1] + e[1] * d, t); return [x, max(0.112, y), zE(x) - back - 0.12 * (0.404 - y)]; };
        for (const [d0, b0, d1, b1] of [[0, 0.24, 0, 0.004], [0, 0.004, 0.004, 0], [0.004, 0, 0.022, 0], [0.022, 0, 0.026, 0.004], [0.026, 0.004, 0.026, 0.2]]) m.surf((i, k) => F(i, mix(d0, d1, k), mix(b0, b1, k)), I, [0, 1], TRIM);
        const X = lin(0, 1, n(6, 3)), xi = (y) => 0.178, xo = (y) => (y > 0.345 ? 0.49 : mix(0.6, 0.49, (y - 0.112) / 0.233)), roofY = (t) => mix(0.128, 0.378, max(0, t) ** 1.25); m.surf((t, x) => { const y = roofY(t), q = mix(xi(y), xo(y), x); return [q, y, mix(1.62, zE(q) - 0.035, t)]; }, lin(0, 1, n(9, 5)), X, RUBBER);
        m.surf((x, a) => { const q = mix(0.178, 0.55, x); return [q, 0.222 + 0.006 * sin(a) + 0.02 * cos(a), zE(q) - 0.07 + 0.045 * cos(a)]; }, X, lin(0, PI * 2, n(11, 7)), METAL);
        if (mid) { for (const s of [0, 1]) m.surf((t, k) => [0.36 + s * 0.012, mix(0.112, 0.222, k), mix(1.95, zE(0.36) - 0.03, t)], [0, 1], [0, 1], TRIM); m.surf((s, k) => [0.36 + s * 0.012, mix(0.112, 0.222, k), zE(0.36) - 0.03], [0, 1], [0, 1], TRIM); }
        m.surf((x, k) => { const q = mix(0.6, 0.8, x); return [q, mix(0.2, 0.236, k), mix(1.88, at(Q(q)).z - 0.03, k)]; }, X, [0, 1], RUBBER); }
    });
    { // the keel in the body's colour, the plate, and the fog lamp at its foot
      const N = n(10, 5), wK = (y) => (y > 0.655 ? 0.112 * sqrt(max(0, 1 - ((y - 0.655) / 0.056) ** 2)) : mix(0.078, 0.112, ss(0.5, 0.65, y))), Y = (t) => 0.5 + 0.211 * sin((clamp(t, 0, 1) * PI) / 2), F = (t, u, b = 0) => { const y = Y(t); return [wK(y) * clamp(u, -1, 1), y, 2.266 - 0.006 * u ** 4 - 0.012 * ss(0.68, 0.711, y) - b]; };
      m.surf((t, u) => F(t, u), lin(0, 1, N), lin(-1, 1, n(9, 5)), PAINT); for (const s of [-1, 1]) m.surf((t, k) => F(t, s, 0.12 * k), lin(0, 1, N), [0, 1], PAINT); m.surf((u, k) => F(0, u, 0.1 * k), [-1, 1], [0, 1], PAINT);
      m.box(0, 0.3, 2.3, 0.11, 0.19, 0.06, PAINT, { taper: 0.86 }); m.box(0, 0.2, 2.31, 0.092, 0.13, 0.075, TRIM); if (mid) m.box(0, 0.2, 2.35, 0.062, 0.095, 0.006, RED); tag(c, [0, 0.455, 2.305], 1, 'TNR-01', 0.34); }
    yield;
    // ---------------------------------------------------------------- mirrors: a pod standing out over the wing on one long arm
    m.mirrorX(() => {
      const X = 0.985, Y = 0.905, z = -0.52; m.surf((u, a) => { const s = sin(PI * clamp(u, 0, 1) * 0.5) ** 0.62, x = cos(a), y = sin(a); return [X + 0.02 * u + (x > 0 ? 0.098 : 0.088) * s * Math.sign(x) * abs(x) ** 0.8, Y + 0.008 * (1 - u) + (y > 0 ? 0.07 : 0.05) * s * Math.sign(y) * abs(y) ** 0.85, z - 0.1 + 0.13 * u - 0.03 * x]; }, lin(0, 1, n(10, 5)), lin(0, PI * 2, n(23, 11)), PAINT);
      m.surf((r, a) => { const x = cos(a), y = sin(a); return [X + 0.02 + (x > 0 ? 0.098 : 0.088) * r * Math.sign(x) * abs(x) ** 0.8, Y + (y > 0 ? 0.07 : 0.05) * r * Math.sign(y) * abs(y) ** 0.85, z + 0.028 - 0.03 * x * r - 0.012 * (r < 0.9 ? 1 : 0)]; }, [0.02, 0.86, 0.9, 1], lin(0, PI * 2, n(23, 11)), LENS);
      m.tube([[0.71, 0.735, -0.76, 0.016, 0.034], [0.79, 0.805, -0.7, 0.012, 0.027], [0.93, 0.872, -0.58, 0.012, 0.024], [0.97, 0.885, -0.545, 0.012, 0.02]], TRIM, n(9, 4), n(9, 5), 0.8);
    });
    // ---------------------------------------------------------------- the wing: at rest it IS the lip of the tail; it climbs with speed and stands up under the brakes
    { const [, ay, az] = tenrai.wing.at, w = PANEL[0] - 0.006, zE = (x) => { const e = at(Q(max(0.001, abs(x)))); return e.z + 0.012; }, z0 = PANEL[1] + 0.005, f = (x, t, lo) => { const X = x * w, z = mix(z0, zE(X), t), y = height(X, min(z, 2.29)) + 0.004 + 0.012 * ss(0.6, 1, t); return [X, y - (lo ? 0.02 * (1 - 0.7 * t) * min(1, t * 8 + 0.15) : 0) - ay, z - az]; }, xs = lin(-1, 1, n(23, 9)), tt = lin(0, 1, n(9, 4));
      aero.surf((x, t) => f(x, t, 0), xs, tt, PAINT); aero.surf((x, t) => f(x, t, 1), xs, tt, TRIM); for (const t of [0, 1]) aero.surf((x, k) => { const a = f(x, t, 0), b = f(x, t, 1); return [a[0], mix(a[1], b[1], k), a[2]]; }, xs, [0, 1], PAINT); for (const x of [-1, 1]) aero.surf((t, k) => { const a = f(x, t, 0), b = f(x, t, 1); return [a[0], mix(a[1], b[1], k), a[2]]; }, tt, [0, 1], PAINT);
      (hi ? stay : aero).mirrorX(() => { (hi ? stay : aero).box(0.34, -0.115, -0.005, 0.018, 0.21, 0.075, TRIM); }); }
    lamps.head.push([0.69, 0.56, -1.86]); lamps.halo = 0.5; { const [a, b] = lamps.pipe; lamps.pipe = [a, [-a[0], a[1], a[2]], b, [-b[0], b[1], b[2]]].filter(Boolean).slice(0, 2); }
  },
};

/** five pairs of slim spokes, each pair a tuning fork run out to the rim; dark, with one bright line cut round the edge */
export function twin({ m, rr, h, q, lin, lathe, RIM, TRIM, METAL }) {
  const T = PI * 2, D = h > 0.15 ? 0.062 : 0.04, near = q > 0.7, n = q > 0.5 ? 8 : 3; lathe([[h + 0.0062, rr + 0.002], [h + 0.0076, rr - 0.004]], RIM); lathe([[h + 0.0076, rr - 0.004], [h - 0.009, rr - 0.0195], [h - 0.06, rr - 0.032]], TRIM);
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
    const a0 = (k / 5) * T, f = (t, v) => { t = max(0, t); const r = 0.03 + (rr - 0.04) * t, off = s * (0.02 + 0.05 * t ** 1.4), u = off + (v - 0.5) * mix(0.036, 0.029, t) * (1 + 0.5 * ss(0.85, 1, t)), x = h - D + (D - 0.012) * t ** 1.7 - 0.007 * (2 * v - 1) ** 2; return [x, cos(a0) * r - sin(a0) * u, sin(a0) * r + cos(a0) * u]; };
    m.surf(f, lin(0, 1, n), near ? [0, 0.25, 0.75, 1] : [0, 1], TRIM); if (q > 0.5) for (const v of [0, 1]) m.surf((t, e) => { const p = f(t, v); return [p[0] - 0.034 * e, p[1], p[2]]; }, lin(0, 1, near ? 6 : 3), [0, 1], TRIM); if (near) m.surf((t, e) => { const p = f(t, s > 0 ? 1 - 0.13 * e : 0.13 * e); return [p[0] + 0.0015, p[1], p[2]]; }, lin(0.3, 0.99, 6), [0, 1], RIM);
  }
  m.cyl(h - D + 0.004, 0, 0, 0.034, 0.052, 0.034, TRIM, 'x', near ? 18 : 8); if (near) m.cyl(h - D + 0.026, 0, 0, 0.021, 0.024, 0.02, METAL, 'x', 6);
}
