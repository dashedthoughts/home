import { clamp, ss, mix, tag } from './tools.js';
import { Skin, lay, outline, flow, smax, smin, spline } from './skin.js';
import { frame, place, lathe, recess, oval } from './lamps.js';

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
const low = spline([[-2.35, 0.155], [-1.6, 0.142], [-1, 0.135], [1, 0.135], [1.85, 0.16], [2.1, 0.178], [2.29, 0.186]]);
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

// THE WALL below the shoulder: how far it stands in from the plan at a height. At the tail a thin lip stands out over all of it
const LIP = 0.042;
const tuck = (e, y) => { const d = e.top - y; let t = 0.045 * max(0, (0.56 - y) / 0.42) ** 2 * (1 - e.front) * (1 - e.rear) + e.front * 0.03 * ss(0.02, 0.16, d) + e.rear * (0.052 * ss(LIP, LIP + 0.012, d) - 0.012 * ss(0, LIP, d) - 0.014 * ss(0.09, 0.3, d)); for (const [w, r, a] of [[ZF, RF, AF], [ZR, RR, AR]]) { const q = hypot(e.z - w, y - r) - a; if (abs(q) < 0.24) t -= 0.009 * exp(-((q / 0.085) ** 2)) * ss(0.0, 0.2, d); } return t; };
// THE HIP stands out behind one folded edge, which comes up out of the shoulder and falls down and back to the arch of the wheel. hipLine = metres behind that edge
const hipLine = (y, z) => (z - 0.735) * 0.72 + (y - 0.775) * 0.694, muscle = (y, z) => { if (z < 0.7 || z > 1.8) return 0; const u = hipLine(y, z); return u <= 0 ? 0 : 0.028 * ss(0, 0.014, u) * (1 - ss(0.68, 0.805, y)) * (1 - ss(0.1, 0.62, u)) * ss(0.46, 0.6, y); };
/** the whole half: p along the plan, t = 0..1 up the wall, 1..2 round the shoulder, 2..3 in to the middle */
const hull = (p, t) => { p = clamp(p, 0, END); const e = at(p);
  if (t <= 1) { const y = e.low + (e.top - e.low) * t, k = tuck(e, y) - muscle(y, e.z); return [max(0, e.x - e.nx * k), y, e.z - e.nz * k]; }
  if (t < 2) { const a = ((t - 1) * PI) / 2, k = e.r * (1 - cos(a)), x = e.x - e.nx * k, z = e.z - e.nz * k, y = body(x, z) - e.r * (1 - sin(a)); return [x + muscle(y, e.z), y, z]; }
  const w = t - 2, x = e.ex * (1 - w), z = e.ez + (e.cz - e.ez) * w; return [x, height(x, z), z]; };
const up = (Y) => (x, z) => { const h = 1.2e-3, a = (Y(x - h, z) - Y(x + h, z)) / (2 * h), b = (Y(x, z - h) - Y(x, z + h)) / (2 * h), l = sqrt(a * a + b * b + 1); return [a / l, 1 / l, b / l]; };
const nTop = up(height), nDrop = up(drop);

// THE HOLLOW in the flank: its upper edge, its ridge, and how deep it is. Behind z = 0.1 the upper edge is the front lip of the hip and stands clear of what goes in under it
const ridge = spline([[-0.83, 0.59], [-0.76, 0.552], [-0.687, 0.492], [-0.56, 0.397], [-0.415, 0.327], [-0.21, 0.296], [0.02, 0.308], [0.267, 0.348], [0.5, 0.395], [0.74, 0.44], [1.1, 0.512]]), brow = spline([[-0.83, 0.59], [-0.77, 0.622], [-0.65, 0.643], [-0.483, 0.657], [-0.2, 0.678], [0, 0.69], [0.12, 0.682], [0.25, 0.645], [0.42, 0.571], [0.56, 0.508], [0.74, 0.44]]);
const deep = spline([[-0.83, 0], [-0.6, 0.05], [-0.35, 0.1], [-0.1, 0.122], [0.2, 0.14], [0.74, 0.17], [1.1, 0.18]]), sinkAt = (z, y) => { const u = z < 0 ? brow(z) : 0.69, a = clamp((u - y) / 0.2, 0, 1), b = clamp((y - ridge(z)) / 0.075, 0, 1); return max(0, deep(z)) * (1 - (1 - a) ** 2) * (1 - (1 - b) ** 2); };
const hollow = (p, t) => { const q = hull(p, t); return [q[0] - sinkAt(q[2], q[1]), q[1], q[2]]; };
const inHollow = (q) => max(ridge(q[2]) - q[1], q[1] - brow(q[2]), -0.83 - q[2], q[2] - 0.74), inDuct = (q) => max(ridge(q[2]) - q[1], q[1] - 0.69, 0.05 - q[2], q[2] - 1.0);

// WHAT IS CUT OUT, seen from above (x, z), from the front or the back (x, y), from the side (z, y)
const VENT = outline([[-0.1, -1.965], [0.12, -1.965], [0.168, -1.95, 0.02], [0.232, -1.5], [-0.1, -1.5]]), RAMP = -1.71, ventEdge = (z) => 0.168 + 0.142 * (z + 1.95), rampDeep = (z) => 0.03 * (1 - ss(-1.78, -1.5, z)), gutter = (z) => 0.045 * (1 - ss(-1.7, -1.515, z)); // a well in the dark under the front lip; behind it the bonnet starts again as a ramp, with a gutter down each side
const SCOOP = outline([...flow([[0.66, 1.3], [0.7, 1.08], [0.79, 0.9], [0.9, 0.79]], 8), ...flow([[0.905, 0.79], [0.932, 0.95], [0.94, 1.15], [0.932, 1.36]], 6), [0.66, 1.62, 0.05]]), scoopDeep = (q) => smin(0.105 * ss(0.8, 1.42, q[2]), smax(0.01, q[1] - 0.757, 0.03), 0.03);
// THE HEADLAMP. Every line of it is one list of points (x, z) seen from above: a long bowl with a blunt round end at the nose, and a narrow arm that climbs the wing from it to a slanted cut
const LAMP = outline([[0.5524, -2.0104], [0.5337, -1.9953], [0.5063, -1.9589], [0.4838, -1.9194], [0.468, -1.8811], [0.4576, -1.8411], [0.4588, -1.8101], [0.4666, -1.789], [0.4989, -1.7555], [0.5408, -1.7285], [0.6012, -1.7067], [0.6448, -1.693], [0.6759, -1.6755], [0.7007, -1.6555], [0.7243, -1.6229], [0.7463, -1.5646], [0.7675, -1.5016], [0.7827, -1.4212], [0.7856, -1.3429], [0.7889, -1.3002], [0.8059, -1.2911], [0.8307, -1.289], [0.8892, -1.2814], [0.891, -1.3534], [0.8815, -1.4553], [0.8676, -1.5397], [0.8527, -1.6164], [0.8374, -1.6881], [0.8205, -1.7527], [0.8018, -1.8104], [0.7882, -1.8484], [0.7731, -1.8823], [0.7588, -1.9081], [0.744, -1.9322], [0.727, -1.952], [0.7002, -1.9706], [0.6637, -1.9885], [0.625, -2.0028], [0.5835, -2.0132]]);
const CUP = [[[0.6132, -1.8767], [0.6026, -1.8434], [0.5927, -1.7987], [0.5942, -1.7658], [0.606, -1.7542], [0.6221, -1.7558], [0.6366, -1.7673]], [[0.6104, -1.8656], [0.6185, -1.8496], [0.6277, -1.8354], [0.6375, -1.822], [0.6501, -1.8136], [0.6602, -1.8096], [0.6686, -1.8078]], [[0.6104, -1.8656], [0.6212, -1.8458], [0.6352, -1.8266], [0.6538, -1.8114], [0.6795, -1.8179], [0.7162, -1.8279], [0.7371, -1.8148]], [[0.6232, -1.883], [0.6458, -1.8841], [0.6692, -1.8826], [0.6911, -1.8788], [0.71, -1.874], [0.7246, -1.8687], [0.7349, -1.8631]]]; // the silver cup: its upper edge, the bright fold across it, its flat lower edge
const EYE = [[0.697, -1.7942], [[0.0441, 0.003], [0.041, 0.015], [0.0315, 0.0215], [0.0195, 0.0251], [0.0069, 0.0271], [-0.0057, 0.0282], [-0.0179, 0.0281], [-0.0303, 0.025], [-0.0378, 0.0165], [-0.0391, 0.0043], [-0.0359, -0.0077], [-0.0286, -0.0179], [-0.018, -0.0239], [-0.006, -0.0262], [0.0065, -0.0252], [0.0185, -0.0214], [0.0293, -0.0158], [0.0387, -0.0078], [0.0441, 0.003]]], LENS_ = [[0.0283, 0.0046], [0.0296, 0.0132], [0.0224, 0.0178], [0.014, 0.0207], [0.0049, 0.0228], [-0.0043, 0.0244], [-0.0128, 0.0244], [-0.0202, 0.0197], [-0.024, 0.0118], [-0.0261, 0.0031], [-0.0267, -0.006], [-0.0241, -0.014], [-0.0165, -0.019], [-0.008, -0.0187], [0.0009, -0.0165], [0.0094, -0.0134], [0.0171, -0.0087], [0.0235, -0.0027], [0.0283, 0.0046]]; // the projector: where it sits, the dark ring round it and the lens in it, seen along its own axis
const STEPS = [[[0.7153, -1.6711], [0.7848, -1.6789], [0.7792, -1.7123], [0.717, -1.7038]], [[0.734, -1.6028], [0.7948, -1.6226], [0.7909, -1.6534], [0.7336, -1.6482]], [[0.7559, -1.5461], [0.8103, -1.5641], [0.8065, -1.5967], [0.7608, -1.593]], [[0.7664, -1.4733], [0.8217, -1.4956], [0.8191, -1.5301], [0.7728, -1.5218]], [[0.7812, -1.3929], [0.8302, -1.4155], [0.8327, -1.458], [0.7921, -1.4502]], [[0.7893, -1.2858], [0.8302, -1.3113], [0.8342, -1.3746], [0.8038, -1.3604]]], STEP0 = [[[0.6922, -1.6995], [0.7074, -1.719], [0.7332, -1.7289], [0.7535, -1.7382], [0.7675, -1.7505]], [[0.6956, -1.6909], [0.7213, -1.7052], [0.7426, -1.7113], [0.7618, -1.7134], [0.7792, -1.7123]]]; // the six dark notches in the arm, four corners each, and the silver tongue under the first
const BAR = [[[0.7593, -1.8539], [0.7655, -1.8081], [0.7765, -1.7735], [0.7904, -1.7291], [0.8101, -1.6649], [0.8322, -1.5809], [0.8535, -1.4825], [0.8657, -1.3908], [0.8704, -1.3093]], [[0.7741, -1.8619], [0.7899, -1.8193], [0.8046, -1.7781], [0.8175, -1.7314], [0.8337, -1.6643], [0.8524, -1.5826], [0.8699, -1.4806], [0.881, -1.385], [0.8818, -1.2911]]], ARC = [[[0.7304, -1.7739], [0.7442, -1.7916], [0.7467, -1.8131], [0.7433, -1.8358], [0.7395, -1.852]], [[0.7325, -1.7704], [0.7492, -1.7901], [0.7531, -1.8135], [0.7495, -1.8388], [0.7448, -1.8531]]]; // the clear bar's two edges, foot to tip; the glint on the bowl's rim behind the lens
const GLINT = [[[0.7129, -1.6996], [0.7285, -1.6442], [0.745, -1.5908], [0.7652, -1.5165], [0.7823, -1.4413], [0.7868, -1.3531], [0.7976, -1.295]], [[0.7155, -1.7025], [0.7312, -1.6477], [0.7482, -1.5948], [0.7687, -1.5215], [0.786, -1.4473], [0.7918, -1.362], [0.803, -1.306]]];
const JOINT = spline([[0.18, -1.968], [0.3, -1.966], [0.394, -1.957], [0.429, -1.9505], [0.4545, -1.931], [0.471, -1.921], [0.497, -1.937]]); // the joint in the skin that runs in from the lamp's blunt end to the bonnet
const MOUTH = outline([[0.034, 0.08], [0.05, 0.19, 0.04], [0.026, 0.27, 0.08], [0.05, 0.352, 0.05], [0.3, 0.368], [0.63, 0.402, 0.05], [0.705, 0.24], [0.76, 0.17], [0.8, 0.08]]);
const TAIL = outline([[-0.1, 0.688], [0.5, 0.69], [0.65, 0.68, 0.03], [0.7, 0.585, 0.05], [0.8, 0.46, 0.05], [0.838, 0.33, 0.06], [0.8, 0.236, 0.05], [0.655, 0.224, 0.02], [0.575, 0.1], [-0.1, 0.1]]);
const ENGINE = outline([[-0.1, 0.4], [0.47, 0.4], [0.462, 0.71, 0.03], [0.375, 1.08], [0.29, 1.5], [0.215, 1.86, 0.05], [0.18, 1.955, 0.06], [-0.1, 1.965]]);
// where the paint ends and the black begins: round the foot of the screen, along the doors, up to the corner of the roof
const CABIN = outline([[-0.1, -1.352], ...flow([[0, -1.352], [0.15, -1.337], [0.3, -1.283], [0.44, -1.185], [0.555, -1.045], [0.628, -0.89], [0.668, -0.72], [0.692, -0.52], [0.71, -0.3], [0.72, -0.08], [0.714, 0.1], [0.69, 0.27], [0.645, 0.42], [0.572, 0.565], [0.47, 0.7]], 40), [-0.1, 0.7]]);
const nCab = (x, z) => { const n = nTop(x, z), k = 1 - ss(0.15, 0.4, z); if (!k) return n; const d = nDrop(x, z), v = [mix(n[0], d[0], k), mix(n[1], d[1], k), mix(n[2], d[2], k)], l = hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; }; // glass and its black border are one sheet: the light crosses from one to the other without a step
const black = (q) => { const x = q[0], z = q[2]; return z < 0.45 ? CABIN(x, z) : z > 0.72 ? ENGINE(x, z) : min(CABIN(x, z), ENGINE(x, z)); };
const SCREEN = outline([[-0.1, -1.18], [0.12, -1.165], [0.3, -1.09], [0.45, -0.965], [0.55, -0.81], [0.592, -0.66, 0.06], [0.545, -0.34, 0.05], [-0.1, -0.33]]), DOOR = outline([[-0.63, 0.768], [-0.56, 0.818], [-0.449, 0.888], [-0.278, 0.96], [-0.107, 1.005], [0.063, 1.014], [0.345, 0.99, 0.02], [0.375, 0.912, 0.02], [0.233, 0.868], [0, 0.807], [-0.4, 0.768]]), REAR = outline([[-0.1, 0.8], [0.262, 0.8, 0.03], [0.25, 0.98], [0.175, 1.55], [0.145, 1.9, 0.03], [-0.1, 1.905]]);
const PANEL = [0.575, 2.035]; // the wing lies in here
const LAMP_R = [0.757, 0.718, 0.096];
const BAR_ = [0.205, 0.235], AMB = [0.353, 0.335, 0.004, 0.006], SMOKE = [8.19, 8.285]; // how bright the bar's ribs, the amber steps and the smoked bowl are: slots' shades, see the car shader
const lampDeep = (z) => 0.017 + 0.038 * ss(-1.6, -1.8, z), lampIn = (q) => { const d = lampDeep(q[2]); return [-0.26 * d, -0.9 * d, 0.34 * d]; }; // the head lamp's housing: shallow over the wheel, deep at the nose

export const tenrai = {
  L: 4.7, wr: RF, wrR: RR, zf: ZF, zr: ZR, tw: 0.262, twR: 0.335, arch: AF, archR: AR, sill: 0.12, skin: false,
  hw: [[-2.35, 0.3], [-1.6, 0.94], [-1.165, 0.985], [0, 0.955], [1.465, 1.003], [2.0, 0.94], [2.35, 0.3]], ys: [[-2.35, 0.4], [-1.165, 0.74], [-0.7, 0.645], [-0.2, 0.735], [0.6, 0.77], [1.465, 0.86], [2.35, 0.8]], yc: [[-2.35, 0.4], [-1.165, 0.7], [1.465, 0.76], [2.35, 0.8]], prof: [[0, 0.03], [0.5, 0], [1, 0.02]],
  roof: [[-1.35, 0.668], [-0.619, 0.95], [-0.278, 1.076], [0.1, 1.116], [0.455, 1.09], [1.086, 0.966], [2.0, 0.774]], cab: [[-1.35, 0.5], [0, 0.7], [2, 0.2]], cz: [-1.35, 2.0], rail: 0.9, seatUp: -0.03, helm: -0.045, opts: { bend: 1, drl: '#6f9ad8' },
  style: 'marque', wheel: 'twin', sz: -0.2, mirrors: true, amber: true, wing: { at: [0, 0.8, 2.15], rise: 0.15, tilt: [-0.1, -0.98] },
  seat: { eye: [0.36, 0.945, 0.29], tip: 0.11, base: [0.7, -1.14], head: [1.05, -0.17], wb: 0.74, wt: 0.58, wheel: [0.36, 0.64, -0.2], tilt: 0.38, rim: 0.17, dy: -0.03, style: 'gt', cut: -1.12, roof: 1, sq: 0.4, hood: 1.0 },
  *faces(c) {
    const { m, g, aero, stay, hi, mid, lin, lamps } = c, { PAINT, TRIM, RUBBER, METAL, HEAD, TAIL: GLOW, DRL, LENS, RED, BLUE } = c, half = [], glass = [], put = (q, slot) => half.push([q, slot]); let tailGlass = null;
    // ---------------------------------------------------------------- the grid: close together where the plan turns and at the arches
    const nP = hi ? 80 : mid ? 41 : 27, ps = [0]; { const w = (p) => { const z = plan(p)[1]; return z < -1.5 ? 1.25 : abs(z - ZF) < 0.45 || abs(z - ZR) < 0.46 ? 1.35 : z > 1.9 ? 1.5 : 0.85; }; let sum = 0; const N = 600, W = Array.from({ length: N }, (_, i) => w(((i + 0.5) / N) * END)); const all = W.reduce((a, b) => a + b, 0); for (let i = 0, k = 1; i < N; i++) { sum += W[i]; while (k < nP && sum >= (all * k) / nP) { ps.push(((i + 1) / N) * END); k++; } } ps.push(END); }
    const nW = hi ? 17 : mid ? 9 : 6, nK = hi ? 5 : mid ? 3 : 2, nT = hi ? 25 : mid ? 13 : 9, ts = [...lin(0, 1, nW + 1), ...lin(1, 2, nK + 1).slice(1), ...lin(2, 3, nT + 1).slice(1)];
    const own = (Y) => (a, b) => { if (b < 2) return S.normal(a, b, hull, null); const q = hull(a, b); return Y(q[0], q[2]); }, S = new Skin(hull, ps, ts, null), skinN = (a, b) => (b >= 2 ? own(nTop)(a, b) : S.normal(a, b, hull, null)); yield* S.fill();
    const wall = [], top = []; S.tris.forEach((_, i) => { if (i % 3) return; const k = S.tris.slice(i, i + 3), t = max(S.b[k[0]], S.b[k[1]], S.b[k[2]]); (t <= 2 ? wall : top).push(...k); });
    let W = wall, T = top; const cutW = (g) => { const r = S.part(W, g); W = r.out; return r; }, cutT = (g) => { const r = S.part(T, g); T = r.out; return r; };
    const inward = (d) => (q, a) => { const e = at(a); return [-e.nx * d, 0, -e.nz * d]; };
    // ---------------------------------------------------------------- the wall: arches, mouth, hollow, tail
    for (const [w, r, a] of [[ZF, RF, AF], [ZR, RR, AR]]) { const k = cutW((q) => (abs(q[2] - w) > a + 0.08 ? 0.08 : hypot(q[2] - w, q[1] - r) - a)); put(S.fold(k.seam, () => [-0.03, 0, 0]), PAINT); } yield;
    { const k = cutW((q) => (q[2] > -1.75 ? 0.1 : MOUTH(q[0], q[1]))); put(S.fold(k.seam, inward(0.03)), PAINT); } yield;
    if (mid) W = S.along(W, ...[0.02, LIP - 0.003].map((k) => (q, a, b) => (q[2] < 1.94 || b > 1 ? 0.1 : q[1] - at(a).top + k)));
    if (hi) W = S.along(W, ...[0.0005, 0.005, 0.01, 0.015].map((k) => (q, a, b) => (q[2] < 0.7 || q[2] > 1.4 || q[1] < 0.47 ? 1 : hipLine(q[1], q[2]) - k)));
    { const k = cutW((q) => (q[2] < 1.95 ? 0.1 : TAIL(q[0], q[1]))); put(S.fold(k.seam, inward(0.03)), PAINT); } yield;
    { const k = cutW((q, a, b) => (q[2] < 1.99 || b > 1.98 ? 0.1 : hypot(q[0] - LAMP_R[0], q[1] - LAMP_R[1]) - LAMP_R[2])); put(S.fold(k.seam, () => [0, 0, -0.07]), RUBBER); } yield;
    if (mid) { const k = S.part(W, (q, a, b) => (q[2] < 2.0 || b > 1 ? 0.1 : abs(q[1] - at(a).top + LIP + 0.005) - 0.0075)); W = k.out; put(yield* S.take(k.in, {}), RUBBER); } // the shade under the lip
    { const k = cutW(inHollow); { const floor = [], lip = []; for (const e of k.seam) { const q = S.p[e[0]]; (q[2] > 0.36 && q[1] - ridge(q[2]) < 0.012 ? floor : lip).push(e); } put(S.fold(lip, () => [-0.016, 0, 0]), PAINT); put(S.fold(floor, () => [-0.012, 0, 0]), PAINT); put(S.fold(floor, () => [-0.14, 0, 0], 0.08), RUBBER); } const d = S.part(k.in, (q) => q[2] - 0.27 - 0.95 * (0.66 - q[1])); const row = (l, ...v) => S.along(l, ...v.map((k) => (q) => q[1] - ridge(q[2]) - k)); yield;
      const duct = (p, t) => { const q = hull(p, t); return [q[0] - max(0.12, sinkAt(q[2], q[1]) + 0.02), q[1], q[2]]; }; put(yield* S.take(d.out, { f: duct }), RUBBER); put(S.fold(d.seam, () => [-0.13, 0, 0], 0, hollow), RUBBER); { let l = row(d.in, ...(hi ? [0.008, 0.02, 0.036, 0.055, 0.075] : [0.03, 0.07])); yield; if (hi) l = S.along(l, (q) => q[1] - brow(min(0, q[2])) + 0.02, (q) => q[1] - brow(min(0, q[2])) + 0.06); put(yield* S.take(l, { f: hollow }), PAINT); } const x = S.part(k.out, inDuct); put(yield* S.take(x.in, { f: duct }), RUBBER); }
    if (mid) { // the seam that runs on from the mouth to the wheel, and past the wheel to the lamp
      const t = hi ? 0.0045 : 0.006, line = (g, w, lim, slot = RUBBER) => { const k = S.band(W, g, w, lim); W = k.out; return k.in; };
      for (const [g, a, b] of [[(q) => q[1] - ridge(q[2]), 0.735, 1.4], [(q) => q[1] - 0.66 - 0.2 * (q[2] - 1.75), 1.6, 2.11], [(q) => q[1] - 0.592, -1.05, -0.8]]) put(yield* S.take(line(g, t, (q) => max(a - q[2], q[2] - b, abs(q[1] - 0.6) - 0.2)), { sink: 0.003 }), RUBBER);
      if (hi) put(yield* S.take(line((q) => q[2] - 0.2 - 0.13 * ss(0.66, 0.3, q[1]) + 0.05 * ss(0.3, 0.14, q[1]), 0.0028, (q) => max(-q[2], q[2] - 0.6)), { sink: 0.002 }), RUBBER); }
    // ---------------------------------------------------------------- from above: glass and roof, lamps, the bonnet's outlet, the mouths on the hips, the bed of the wing
    const G = cutT(black); yield; let B = G.in; const sub = (g) => { const r = S.part(B, g); B = r.out; return r.in; };
    for (const [g] of [[(q) => (q[2] > -0.2 ? 0.2 : SCREEN(q[0], q[2]))], [(q) => (q[0] < 0.4 ? 0.2 : DOOR(q[2], q[1]))], [(q) => (q[2] < 0.7 ? 0.2 : REAR(q[0], q[2]))]]) glass.push(yield* S.take(sub(g), { own: own(nCab), sink: 0.004 }));
    if (hi) for (const [g, w, lim] of [[(q) => q[2] + 0.325, 0.003], [(q) => q[2] - 0.775, 0.003, (q) => q[0] - 0.42], [(q) => q[0] - 0.09, 0.0025, (q) => max(-0.3 - q[2], q[2] - 0.76)]]) { const k = S.band(B, g, w, lim); B = k.out; put(yield* S.take(k.in, { own: own(nTop), sink: 0.002 }), RUBBER); } // the joints of the roof
    if (hi) { const k = sub((q) => max(ENGINE(q[0], q[2]) + 0.018, 0.86 - q[2])); put(yield* S.take(k, { own: own(nTop), sink: 0.004 }), RUBBER); }
    put(yield* S.take(B, { own: own(nCab) }), TRIM);
    if (hi) { const k = S.part(T, (q) => black(q) - 0.007); T = k.out; put(yield* S.take(k.in, { own: own(nTop), sink: 0.002 }), RUBBER); } // a hair of shade all round it
    // lamps lie across the shoulder, so both lists are cut
    // near, a lamp is a HOLE: a shut line, walls, a dark floor that lies deeper towards the nose, and clear glass over it (marques/lamps.js). Far off it is black glass in the skin
    for (const cutX of [cutT, cutW]) { const L = cutX((q, a, b) => (b < 1 ? 0.2 : LAMP(q[0], q[2]))).in; if (!hi) { put(yield* S.take(L, { own: skinN, sink: 0.003 }), LENS); continue; }
      const r = yield* recess(S, L, { edge: (q) => LAMP(q[0], q[2]), into: lampIn, own: skinN, rim: 0.005 }); put(r.rim, RUBBER); put(r.wall, DRL + 0.3); put(r.floor, (q) => mix(SMOKE[0], SMOKE[1], ss(0.1, -0.02, LAMP(q[0], q[2]) * 0 + (q[0] - 0.46) * 0.35 + (q[2] + 1.99) * -0.3 + 0.02))); glass.push(r.glass); }
    { const k = cutT((q) => (q[2] > -1.4 ? 0.2 : VENT(q[0], q[2]))), low_ = (g) => (p, t) => { const q = hull(p, t); return [q[0], q[1] - g(q[2]), q[2]]; }, f = low_(rampDeep), wet = (z) => rampDeep(z) + 1.3 * gutter(z), d = S.part(k.in, (q) => q[2] - RAMP - 0.3 * q[0] ** 2), e = S.part(d.out, (q) => q[0] - ventEdge(q[2]) + gutter(q[2]));
      put(yield* S.take(e.in, { f }), PAINT); put(yield* S.take(e.out, { f: low_(wet) }), RUBBER); put(S.fold(e.seam, (q) => [0, -1.3 * gutter(q[2]) - 0.001, 0], 0, f), PAINT);
      const nose_ = [], side_ = [], back_ = []; for (const s of k.seam) { const z = S.p[s[0]][2]; (z > -1.505 ? back_ : z > RAMP ? side_ : nose_).push(s); } put(S.fold(nose_, () => [0, -0.011, 0.002]), PAINT); put(S.fold(nose_, (q) => [0, -0.17, q[2] < -1.94 ? -0.07 : 0], 0.06), RUBBER); put(S.fold(side_, (q) => [0, -min(0.011, wet(q[2])), 0]), PAINT); put(S.fold(side_, (q) => [0, -wet(q[2]) - 0.001, 0], 0.2), RUBBER);
      const w = d.seam.filter(([i]) => S.a[i] !== undefined && S.p[i][0] < ventEdge(RAMP) - 0.043); put(S.fold(w, () => [0, -0.018, 0.004], 0, f), PAINT); put(S.fold(w, () => [0, -0.15, 0.05], 0.12, f), RUBBER); }
    for (const cutX of [cutT, cutW]) { const k = cutX((q, a, b) => (q[2] < 0.75 || b < 1.1 ? 0.2 : SCOOP(q[0], q[2]))), f = (p, t) => { const q = hull(p, t); return [q[0], q[1] - scoopDeep(q), q[2]]; }, d = S.part(k.in, (q) => 1.33 - 0.75 * (q[0] - 0.78) - q[2]); put(yield* S.take(d.in, { f }), RUBBER); put(yield* S.take(hi ? S.along(d.out, (q) => SCOOP(q[0], q[2]) + 0.025, (q) => q[2] - 1.0, (q) => q[2] - 1.12) : d.out, { f }), PAINT); const [lip, dark] = [[], []]; for (const e of k.seam) (S.p[e[0]][2] > 1.33 - 0.75 * (S.p[e[0]][0] - 0.78) ? dark : lip).push(e); put(S.fold(lip, (q) => [0, -scoopDeep(q) - 0.001, 0]), PAINT); put(S.fold(dark, () => [0, -0.01, 0]), PAINT); put(S.fold(dark, (q) => [0, -scoopDeep(q) - 0.001, 0], 0.09), RUBBER); }
    { const k = cutT((q, a, b) => (q[2] < 1.98 ? 0.1 : max(PANEL[1] - q[2], q[0] - PANEL[0], q[2] - plan(clamp(a, 0, END))[1] + 0.05))); put(yield* S.take(k.in, { own: own(nTop), sink: 0.04 }), RUBBER); put(S.fold(k.seam, () => [0, -0.007, 0]), PAINT); put(S.fold(k.seam, () => [0, -0.041, 0], 0.17), RUBBER); } // a tray, with a rim all round
    if (hi) { T = S.along(T, ...[-0.05, -0.022, 0, 0.022, 0.05].map((k) => (q) => (q[2] > -1.2 ? 1 : q[0] - ROWS(q[2])[5] - CREST - k)));
      const k = S.band(T, (q) => q[0] - ROWS(q[2])[5] - CREST + 0.0024, 0.0024, (q) => max(q[2] + 1.36, -2.2 - q[2])); T = k.out; put(yield* S.take(k.in, { own: own(nTop), sink: 0.002 }), RUBBER); } // the bonnet's two joints, along the edge of the wedge
    if (hi) { const k = S.band(T, (q) => q[2] - JOINT(clamp(q[0], 0.18, 0.5)), 0.0016, (q) => max(0.185 - q[0], q[0] - 0.5, abs(q[2] + 1.945) - 0.06)); T = k.out; put(yield* S.take(k.in, { own: own(nTop), sink: 0.002 }), RUBBER); }
    put(yield* S.take(W, {}), PAINT); put(yield* S.take(T, { own: own(nTop) }), PAINT);
    m.mirrorX(() => { for (const [q, slot] of half) { const of = typeof slot == 'function', st = m.c; lay(m, q, of ? DRL : slot); if (of) for (let k = 0; k < q.p.length; k += 3) m.s[st + k / 3] = slot([q.p[k], q.p[k + 1], q.p[k + 2]]); } }); g.mirrorX(() => { for (const q of glass) lay(g, q, LENS); }); yield;

    // what stands in it: one lens in a silver cup, high in the smoked bowl; up the arm six ribbed silver steps with a dark notch and a small amber lamp between them; along the outer edge one clear bar of light
    { const P = (x, z, d) => [x, height(x, z) - d, z], on = (l, k) => [pick(l.map((q) => q[0]), k), pick(l.map((q) => q[1]), k)];
      // a sheet between two lists of points a and b, da and db metres under the glass; shade(i, j) = its slot, a fraction and all, at every corner
      const sheet = (a, b, da, db, U_, V_, shade) => { const st = m.c; m.surf((u, v) => { const p = on(a, u), q = on(b, u); return P(mix(p[0], q[0], v), mix(p[1], q[1], v), mix(da, db, v)); }, U_, V_, METAL); U_.forEach((u, i) => V_.forEach((v, j) => { m.s[st + i * V_.length + j] = shade(i, j, u, v); })); };
      const nB = hi ? 75 : mid ? 9 : 5;
      m.mirrorX(() => { sheet(BAR[0], BAR[1], hi ? 0.006 : 0.0012, hi ? 0.006 : 0.0012, lin(0, 8, nB), [0, 1], (i) => HEAD + (hi ? (i & 1 ? BAR_[0] : BAR_[1]) - 0.11 * ss(52, 74, i) : 0.23)); // fine ribs across it, brightest at the tip
        if (hi) { const F = frame(P(EYE[0][0], EYE[0][1], 0.024), [0.12, 0.5, -0.86]), ring = (l, r0, d0, r1, d1, slot) => m.surf((i, k) => { const q = on(l, (i + 18) % 18), r = mix(r0, r1, k); return place(F, q[0] * r, q[1] * r, mix(d0, d1, k)); }, lin(0, 18, 19), [0, 1], slot);
          
          ring(EYE[1], 1, 0.003, 0.9, 0.001, TRIM); ring(EYE[1], 0.9, 0.001, 0.0005, -0.004, RUBBER); ring(LENS_, 1, 0.001, 0.72, 0.004, HEAD + 0.06); ring(LENS_, 0.72, 0.004, 0.0005, 0.006, HEAD);
          const six = [0, 1, 2, 3, 4, 5, 6]; sheet(CUP[0], CUP[1], 0.02, 0.03, six, [0, 0.09, 0.85, 1], (i, j) => HEAD + [0.02, 0.22, 0.24, 0.06][j]); sheet(CUP[2], CUP[3], 0.03, 0.024, six, [0, 0.18, 0.55, 0.92, 0.94, 1], (i, j) => HEAD + [0.08, 0.24, 0.29 - 0.05 * (i > 3), 0.265, 0.12, 0.12][j]);
          sheet(GLINT[0], GLINT[1], 0.003, 0.003, six, [0, 1], () => BLUE + 0.33); // the lit edge along the arm
          sheet(ARC[0], ARC[1], 0.02, 0.02, [0, 1, 2, 3, 4], [0, 1], (i) => HEAD + [0.3, 0.26, 0.18, 0.24, 0.3][i]);
          const rib = lin(0, 1, 12), step = (a, b, c_, d) => sheet([a, b], [c_, d], 0.005, 0.0125, [0, 1], rib, (i, j) => BLUE + (j & 1 ? AMB[0] : AMB[1]) + (i * AMB[3]) * (j < 7 ? 1 : 0.5));
          sheet(STEP0[1], STEP0[0], 0.005, 0.0125, [0, 1, 2, 3, 4], rib, (i, j) => (i < 1 ? HEAD + 0.2 : BLUE + (j & 1 ? AMB[0] : AMB[1]) + AMB[2] * (i > 2)));
          STEPS.forEach(([a, b, c_, d], i) => { const e = STEPS[i + 1]; if (e) step2(a, b, e); 
            sheet([a, b], [d, c_], 0.0125, 0.006, [0, 1], [0, 1], () => RUBBER); sheet([a, b], [d, c_], 0.0115, 0.005, [0.5, 0.74, 0.98], [0, 0.42, 0.85], (k, j) => BLUE + (k === 1 && j === 1 ? 0.49 : 0.35)); });
          function step2(a, b, e) { step(e[3], e[2], a, b); } }
        else if (mid) { sheet(CUP[0], CUP[3], 0.001, 0.001, [0, 2, 4, 6], [0, 1], () => HEAD + 0.27); lathe(m, frame(P(EYE[0][0], EYE[0][1], 0.0014), [0, 1, -0.3]), [[0.026, 0], [0.0005, 0]], HEAD, { n: 8 }); sheet([STEP0[0][2], STEPS[5][0]], [STEP0[0][4], STEPS[5][1]], 0.0012, 0.0012, [0, 0.25, 0.5, 0.75, 1], [0, 1], () => BLUE + 0.34); } }); } yield;
    // ---------------------------------------------------------------- behind the openings, and under the car
    const n = (a, b) => (hi ? a : b), P = (x) => { let a = 0, b = END / 2; for (let i = 0; i < 22; i++) { const q = (a + b) / 2; if (plan(q)[0] < x) a = q; else b = q; } return (a + b) / 2; }, Q = (x) => { let a = END / 2, b = END; for (let i = 0; i < 22; i++) { const q = (a + b) / 2; if (plan(q)[0] > x) a = q; else b = q; } return (a + b) / 2; };
    const off = (p, d, y) => { const e = at(clamp(p, 0, END)); return [max(0, e.x - e.nx * d), y, e.z - e.nz * d]; };
    const sideX = (z, y) => { const e = at(pAt(z)); if (y <= e.top) return e.x - tuck(e, y); const s = clamp(1 - (e.top + e.r - y) / e.r, 0, 1); return e.x - e.r * (1 - sqrt(1 - s * s)); };
    const net = (at_, x0, x1, y0, y1, d) => { const w = 0.0026, g = 0.024, h = y1 - y0; for (const s of [-1, 1]) for (let c = x0 - (s > 0 ? h : 0); c < x1 + (s > 0 ? 0 : h); c += g) { const t0 = max(0, s > 0 ? (x0 - c) / h : (c - x1) / h), t1 = min(1, s > 0 ? (x1 - c) / h : (c - x0) / h); if (t1 - t0 < 0.05) continue; m.surf((t, k) => off(at_(max(0.002, c + s * h * t + (k - 0.5) * 2 * w)), d + 0.003 * k * s, y0 + h * t), lin(t0, t1, 3), [0, 1], TRIM); } }; // the wire in front of the coolers
    m.mirrorX(() => {
      for (const [w, r, a, x0] of [[ZF, RF, AF, 0.64], [ZR, RR, AR, 0.6]]) { const K = lin(-0.6, PI + 0.6, n(15, 12)), A = (t) => [r + sin(t) * a, w + cos(t) * a], X = K.map((t) => { const [y, z] = A(t); return sideX(z, max(0.14, y)) - 0.02; }), X_ = (t) => { const u = clamp((t + 0.6) / (PI + 1.2), 0, 1) * (K.length - 1), i = min(K.length - 2, Math.floor(u)); return mix(X[i], X[i + 1], u - i); }; m.surf((t, k) => { const [y, z] = A(t); return [mix(x0, X_(t), k), min(max(0.12, y), body(mix(x0, X_(t), k), z) - 0.02), z]; }, K, [0, 0.25, 0.5, 0.75, 1], RUBBER); m.surf((t, k) => { const [y, z] = A(t); return [x0, mix(r, min(max(0.12, y), body(x0, z) - 0.02), k), mix(w, z, k)]; }, K, [0, 1], RUBBER); }
      // the mouth: a back wall in the dark, coolers, one carbon fin that parts the coolers' air from the brakes'
      const p1 = P(0.86); m.surf((p, k) => off(p, 0.17, mix(0.12, 0.44, k)), lin(0, p1, n(16, 8)), [0, 1], RUBBER); m.surf((p, k) => { const q = off(p, mix(0.012, 0.17, k), 0); q[1] = body(q[0], q[2]) - 0.045; return q; }, lin(0, p1, n(16, 8)), [0, 1], RUBBER);
      if (hi) net(P, 0.04, 0.45, 0.185, 0.385, 0.1);
      { const f = (u, t, s) => off(P(mix(0.47, 0.515, t) + 0.03 * (1 - u) ** 2 + (s ? 0.012 : 0)), mix(0.0, 0.15, t) + 0.02 * u, mix(0.15, 0.4, u)); m.surf((u, t) => f(u, t, 0), lin(0, 1, 5), [0, 0.5, 1], TRIM); m.surf((u, t) => f(u, t, 1), lin(0, 1, 5), [0, 0.5, 1], TRIM); m.surf((u, s) => f(u, 0, s), lin(0, 1, 5), [0, 1], TRIM); }
      // the front wing in the body's colour, thin and free at its end, and the black splitter under it, back to the wheel
      { const pe = P(0.66), f = (p, a) => { const u = p / pe, w = mix(0.08, 0.012, max(0, u) ** 3), d = mix(-0.034, 0.05, max(0, u) ** 4) + w * (1 - cos(a)), y = 0.168 + 0.004 * u + 0.018 * (1 - 0.8 * max(0, u) ** 5) * sin(a); return off(p, d, y); }; m.surf(f, lin(0, pe, n(22, 9)), lin(0, PI * 2, n(13, 7)), PAINT); }
      { const ends = pAt(-1.545), edge = (p, k) => { const D = -0.026 * (1 - ss(ends - 0.5, ends, p)), a = PI * (1.5 - clamp(k, 1, 2)); return off(p, k < 1 ? mix(0.2, D, k) : k > 2 ? mix(D, 0.3, k - 2) : D - 0.006 * cos(a), 0.129 + 0.013 * sin(a)); }; for (const [K, slot] of [[[0, 0.999], TRIM], [hi ? [1, 1.3, 1.7, 2] : [1, 2], RUBBER], [[2.001, 3], RUBBER]]) m.surf(edge, lin(0, ends, n(34, 12)), K, slot); }
      // the sill: a thin black blade from wheel to wheel
      m.surf((z, k) => { const x = sideX(z, 0.14); return [x + pick([-0.03, 0.013, 0.015, -0.2], k), pick([0.146, 0.138, 0.118, 0.114], k), z]; }, lin(ZF + AF - 0.02, ZR - AR + 0.02, n(18, 7)), [0, 1, 2, 3], RUBBER);
      // under all of it a flat floor
      m.surf((z, k) => { const e = abs(z - ZF) < AF ? 0.64 : abs(z - ZR) < AR ? 0.6 : max(0.02, (z < -2.1 ? 0.4 : sideX(z, 0.16)) - 0.02); return [e * k, 0.128, z]; }, [-2.2, -2.0, -1.8, ZF - AF - 0.001, ZF - AF + 0.001, ZF + AF - 0.001, ZF + AF + 0.001, -0.3, 0.5, ZR - AR - 0.001, ZR - AR + 0.001, 1.62], [0, 1], RUBBER);
    });
    // the well under the bonnet's front lip, and one blade in the body's colour across it
    m.surf((z, x) => [x * 0.24, body(0, z) - 0.168, z], [-2.05, -1.85, -1.62], [-1, 1], RUBBER);
    m.surf((x, a) => { const X = x * (ventEdge(-1.82) + 0.012), c = 0.5 + 0.5 * cos(a), z = -1.856 + 0.074 * c + 0.3 * X * X; return [X, body(X, z) - 0.046 - 0.012 * (1 - c) + 0.0085 * sin(a) * (1 - 0.6 * c), z]; }, lin(-1, 1, n(7, 3)), lin(0, PI * 2, n(13, 5)), PAINT);
    yield;
    // under the glass: a dark deck, and the engine lying in its bay
    m.surf((z, x) => [x * (z < 0.72 ? max(0.02, wide(max(-1.2, z)) - 0.02 - 0.5 * ss(-1.0, -1.35, z)) : mix(0.5, 0.2, (z - 0.72) / 1.25)), z < 0.72 ? min(0.7 - 0.04 * x ** 4 * (1 - ss(-0.5, 0, z)), crown(z - 0.4 * x * x * (1 - ss(-1, -0.4, z))) - 0.05) : 0.68, z], [-1.34, -1.2, -1.05, -0.9, -0.6, -0.2, 0.3, 0.719, 0.721, 1.3, 1.96], [-1, -0.6, 0, 0.6, 1], RUBBER);
    m.surf((x, k) => [x * 0.5, mix(0.7, crown(0.73) - 0.05 - 0.36 * (x * 0.5) ** 2, k), 0.73], lin(-1, 1, 5), [0, 1], RUBBER);
    // the engine lies low in the dark: a wide lid over the intakes, pipes that cross from it to both banks, and a slim ribbed red cover on each
    if (mid) { const lid = (z, x) => [x * mix(0.105, 0.075, (z - 0.92) / 0.72), 0.79 - 0.035 * (z - 0.92) + 0.022 * (1 - x ** 4) * ss(0.9, 0.96, z) * ss(1.66, 1.58, z), z]; m.surf(lid, n([0.92, 0.94, 0.965, 1.3, 1.6, 1.625, 1.64], [0.92, 1.3, 1.64]), n([-1, -0.94, -0.7, 0, 0.7, 0.94, 1], [-1, 0, 1]), TRIM); if (hi) for (const x of [-0.035, 0, 0.035]) m.box(x, 0.8, 1.28, 0.006, 0.012, 0.5, METAL);
      m.mirrorX(() => { if (hi) for (let k = 0; k < 6; k++) { const z = 0.99 + k * 0.105; m.tube([[0.085, 0.785, z, 0.017, 0.017], [0.13, 0.79, z, 0.016, 0.016], [0.175, 0.735, z, 0.017, 0.017]], METAL, 5, 6); } m.box(0.188, 0.715, 1.25, 0.05, 0.05, 0.66, RED, { taper: 0.8 }); if (hi) for (let k = 0; k < 7; k++) m.box(0.188, 0.738, 0.97 + k * 0.094, 0.044, 0.012, 0.02, TRIM); }); }
    yield;
    // ---------------------------------------------------------------- the tail
    m.mirrorX(() => {
      const q0 = Q(0.84), rear = (d, y0, y1, slot, a = Q(0.8), b = END, k = [0, 1], N = n(16, 8), bow = 0) => m.surf((p, t) => off(p, d - bow * (1 - (2 * t - 1) ** 2), mix(y0, y1, t)), lin(a, b, N), k, slot);
      rear(0.088, 0.4, 0.76, RUBBER, q0); rear(0.16, 0.12, 0.42, RUBBER, q0); m.surf((p, k) => { const q = off(p, mix(0.05, 0.17, k), 0); q[1] = body(q[0], q[2]) - 0.05; return q; }, lin(q0, END, n(12, 6)), [0, 1], RUBBER);
      if (hi) net(Q, 0.114, 0.74, 0.517, 0.7, 0.062);
      rear(0.045, 0.405, 0.515, TRIM, Q(0.765), END, hi ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1], n(16, 8), 0.045); rear(0.09, 0.4, 0.405, TRIM); m.surf((p, k) => off(p, mix(0.045, 0.09, k), 0.515), lin(Q(0.765), END, n(16, 8)), [0, 1], RUBBER); m.surf((p, k) => off(p, mix(0.045, 0.16, k), 0.405), lin(Q(0.765), END, n(12, 6)), [0, 1], TRIM); // the carbon bar across, the coolers over it
      // ONE round lamp a side, standing out of the corner of the body, and it is a CAN: a gloss lip, a cone of deep red glass going in, one thin even ring of light standing on its own tube,
      // a bowl of black glass behind it with a small red eye at the bottom, and a low dome of clear glass over the lot (tailGlass, below). It lies back round the corner with the body
      { const [X, Y, R] = LAMP_R, F = frame([X, Y, 2.182], [0.42, 0, 1]), o = { n: n(32, 14), shape: oval(1.085, 1) }, L = (rows, slot, crisp) => lathe(m, F, rows, slot, { ...o, crisp });
        L([[R - 0.004, -0.1], [R - 0.004, -0.004], [R - 0.008, 0.003], [R - 0.014, 0.002], [R - 0.017, -0.006]], TRIM);
        if (hi) { L([[R - 0.017, -0.006], [R * 0.73, -0.04]], RED); L([[R * 0.73, -0.04], [R * 0.72, -0.02]], TRIM); L([[R * 0.72, -0.02], [R * 0.7, -0.0165], [R * 0.62, -0.0165], [R * 0.6, -0.02]], GLOW); L([[R * 0.6, -0.02], [R * 0.57, -0.04]], TRIM);
          L([[R * 0.57, -0.04], [R * 0.44, -0.047], [R * 0.3, -0.05]], LENS); L([[R * 0.3, -0.05], [R * 0.27, -0.044], [R * 0.2, -0.043]], METAL + 0.2, true); L([[R * 0.2, -0.043], [R * 0.1, -0.041], [0.0005, -0.04]], RED); tailGlass = () => lathe(g, F, [[R - 0.017, -0.006], [R * 0.55, 0.001], [0.0005, 0.004]], LENS, o); }
        else { L([[R - 0.017, -0.006], [R * 0.72, -0.012]], RED); L([[R * 0.72, -0.012], [R * 0.6, -0.012]], GLOW); L([[R * 0.6, -0.012], [R * 0.2, -0.014]], LENS); L([[R * 0.2, -0.014], [0.0005, -0.014]], RED); }
        lamps.tail.push([X, Y, 2.212]); }
      // two pipes a side in the lower corner, through a plate of their own
      m.surf((x, y) => { const q = mix(0.572, 0.83, x), a = at(Q(q)); return [q, mix(0.2, 0.402, y), a.z - 0.055]; }, lin(0, 1, n(6, 3)), [0, 1], TRIM);
      for (const [x, y] of [[0.754, 0.324], [0.638, 0.313]]) { const z = at(Q(x)).z - 0.005, N = n(22, 10); m.cyl(x, y, z - 0.05, 0.052, 0.049, 0.13, METAL, 'z', N, true); m.cyl(x, y, z - 0.05, 0.043, 0.043, 0.13, RUBBER, 'z', N, true); m.surf((a, k) => { const r = pick([0.043, 0.0475, 0.052], k); return [x + cos(a) * r, y + sin(a) * r, z + 0.015 + pick([0, 0.004, 0], k)]; }, lin(0, PI * 2, N), [0, 1, 2], METAL); m.cyl(x, y, z - 0.08, 0.044, 0.044, 0.01, RUBBER, 'z', N); lamps.pipe.push([x, y, z + 0.03]); }
      // the diffuser: two great frames, one a side, each the mouth of a tunnel that comes up from under the car; a flap across it and one fin
      { const zE = (x) => at(Q(x)).z + 0.03, pts = [[0.158, 0.146], ...flow([[0.158, 0.335], [0.167, 0.378], [0.207, 0.396]], n(6, 3)), ...flow([[0.435, 0.396], [0.473, 0.382], [0.5, 0.345]], n(6, 3)), [0.59, 0.146]], N = pts.length, I = pts.map((_, i) => i);
        const side = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(N - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), F = (i, d, back) => { const u = clamp(Math.floor(i), 0, N - 2), t = i - u, a = pts[u], b = pts[u + 1], c = side[u], e = side[u + 1], x = mix(a[0] + c[0] * d, b[0] + e[0] * d, t), y = mix(a[1] + c[1] * d, b[1] + e[1] * d, t); return [x, max(0.146, y), zE(x) - back - 0.12 * (0.404 - y)]; };
        for (const [d0, b0, d1, b1, slot] of [[-0.006, 0.24, -0.006, 0.012, RUBBER], [0.036, 0.016, 0.036, 0.2, TRIM]]) m.surf((i, k) => F(i, mix(d0, d1, k), mix(b0, b1, k)), I, [0, 1], slot); m.surf((i, k) => F(i, 0.015 - 0.021 * cos(k * PI), 0.018 - 0.018 * max(0, sin(k * PI))), I, n([0, 0.2, 0.4, 0.6, 0.8, 1], [0, 0.5, 1]), TRIM);
        const X = lin(0, 1, n(6, 3)), xo = (y) => (y > 0.345 ? 0.48 : mix(0.585, 0.48, (y - 0.112) / 0.233)), roofY = (t) => mix(0.128, 0.378, max(0, t) ** 1.25); m.surf((t, x) => { const y = roofY(t), q = mix(0.178, xo(y), x); return [q, y, mix(1.62, zE(q) - 0.035, t)]; }, lin(0, 1, n(9, 5)), X, RUBBER);
        for (const [y0, b0, y1, b1, slot] of [[0.176, 0.02, 0.246, 0.11, METAL], [0.162, 0.022, 0.176, 0.02, TRIM]]) m.surf((x, k) => { const q = mix(0.15, mix(0.572, 0.545, k), x); return [q, mix(y0, y1, k), zE(q) - mix(b0, b1, k)]; }, X, [0, 1], slot); // the flap, a plate that leans up into the tunnel
        if (mid) { for (const s of [0, 1]) m.surf((t, k) => [0.36 + s * 0.012, mix(0.112, 0.165, k), mix(1.95, zE(0.36) - 0.03, t)], [0, 1], [0, 1], TRIM); m.surf((s, k) => [0.36 + s * 0.012, mix(0.112, 0.165, k), zE(0.36) - 0.03], [0, 1], [0, 1], TRIM); }
        m.surf((x, k) => { const q = mix(0.56, 0.86, x); return [q, mix(0.16, 0.19, k), mix(1.88, at(Q(q)).z - 0.012, k)]; }, X, [0, 1], RUBBER); }
    }); if (tailGlass) g.mirrorX(tailGlass);
    { // the keel in the body's colour, the plate, and the fog lamp at its foot
      const N = n(10, 5), wK = (y) => (y > 0.695 ? 0.112 * (1 - ((y - 0.695) / 0.056) ** 4 * 0.999) ** 0.25 : mix(0.078, 0.112, ss(0.5, 0.68, y))), Y = (t) => 0.5 + 0.251 * sin((clamp(t, 0, 1) * PI) / 2), F = (t, u, b = 0) => { const y = Y(t); return [wK(y) * clamp(u, -1, 1), y, 2.266 - 0.006 * u ** 4 - 0.03 * ss(0.69, 0.751, y) ** 2 - b]; };
      m.surf((t, u) => F(t, u), lin(0, 1, N), lin(-1, 1, n(9, 5)), PAINT); for (const s of [-1, 1]) m.surf((t, k) => F(t, s, 0.12 * k), lin(0, 1, N), [0, 1], PAINT); m.surf((u, k) => F(0, u, 0.1 * k), [-1, 1], [0, 1], PAINT);
      m.box(0, 0.3, 2.3, 0.11, 0.19, 0.06, PAINT, { taper: 0.86 }); { const y = 0.205, b = 0.011, z = 2.352, u = 0.052, v = 0.066; m.box(0, y, 2.31, u * 2, v * 2, 0.07, TRIM); if (mid) { for (const [x0, y0, x1, y1] of [[-u, -v, u, -v], [u, -v, u, v], [u, v, -u, v], [-u, v, -u, -v]]) m.surf((t, k) => { const i = k * b, X = mix(x0, x1, t), Y = mix(y0, y1, t); return [X * (1 - i / u), y + Y * (1 - i / v), z - 0.007 * k]; }, [0, 1], [0, 1], PAINT); m.surf((x, k) => [x * (u - b), y + k * (v - b), z - 0.006], [-1, 1], [-1, 1], LENS); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) m.surf((x, k) => [(i - 1) * 0.025 + x * 0.0075, y + (j - 1.5) * 0.026 + k * 0.0075, z - 0.004], [-1, 1], [-1, 1], GLOW); } } tag(c, [0, 0.455, 2.305], 1, 'TNR-01', 0.34); }
    yield;
    // ---------------------------------------------------------------- mirrors: a pod standing out over the wing on one long arm
    m.mirrorX(() => {
      // blunt in front, upright behind, taller at its outer end; the glass lies a little inside a dark rim
      const X = 0.985, Y = 0.905, z = -0.52, T = lin(0, PI * 2, n(25, 11)), P = (s, a, back) => { const c = cos(a), q = sin(a), e = s * (abs(c) ** 3 + abs(q) ** 3) ** (-1 / 3), x = c * e, y = q * e; return [X + 0.096 * x, Y + 0.012 + (y > 0 ? 0.054 : 0.05) * y * (1 + 0.24 * x) + 0.004 * x, z + back - 0.02 * x + 0.012 * x * x]; };
      m.surf((u, a) => { const k = clamp(u, 1e-5, 1) * PI / 2; return P(sin(k) ** 0.62, a, 0.034 - 0.088 * cos(k) ** 0.8); }, n([0, 0.03, 0.08, 0.16, 0.27, 0.4, 0.56, 0.75, 0.9, 1], [0, 0.1, 0.3, 0.6, 1]), T, PAINT);
      m.surf((k, a) => P(pick([1, 0.965, 0.93], k), a, pick([0.034, 0.037, 0.026], k)), n([0, 1, 2], [0, 2]), T, RUBBER); m.surf((r, a) => P(max(r, 1e-3), a, 0.027), [1e-3, 0.94], T, LENS);
      m.tube([[0.705, 0.685, -0.79, 0.05, 0.03], [0.725, 0.738, -0.765, 0.022, 0.02], [0.79, 0.806, -0.7, 0.0125, 0.0135], [0.915, 0.86, -0.595, 0.012, 0.0125], [0.965, 0.88, -0.545, 0.014, 0.014]], TRIM, n(14, 5), n(10, 5), 0.9);
    });
    // ---------------------------------------------------------------- the wing: at rest it IS the lip of the tail; it climbs with speed and stands up under the brakes
    { const [, ay, az] = tenrai.wing.at, w = PANEL[0] - 0.006, zE = (x) => { const e = at(Q(max(0.001, abs(x)))); return e.z + 0.012; }, z0 = PANEL[1] + 0.005, f = (x, t, lo) => { const X = x * w, z = mix(z0, zE(X), t), y = height(X, min(z, 2.29)) + 0.004 + 0.012 * ss(0.6, 1, t); return [X, y - (lo ? 0.02 * (1 - 0.7 * t) * min(1, t * 8 + 0.15) : 0) - ay, z - az]; }, xs = lin(-1, 1, n(23, 9)), tt = lin(0, 1, n(9, 4));
      aero.surf((x, t) => f(x, t, 0), xs, tt, PAINT); aero.surf((x, t) => f(x, t, 1), xs, n([0, 0.12, 0.5, 1], tt), PAINT); aero.surf((x, t) => { const p = f(x * 0.965, mix(0.17, 0.87, t), 1); return [p[0], p[1] - 0.0015, p[2]]; }, xs, n([0, 0.33, 0.67, 1], [0, 1]), TRIM); /* carbon under it, framed in paint: under the brakes this is the side that shows */ for (const t of [0, 1]) aero.surf((x, k) => { const a = f(x, t, 0), b = f(x, t, 1); return [a[0], mix(a[1], b[1], k), a[2]]; }, xs, [0, 1], PAINT); for (const x of [-1, 1]) aero.surf((t, k) => { const a = f(x, t, 0), b = f(x, t, 1); return [a[0], mix(a[1], b[1], k), a[2]]; }, tt, [0, 1], PAINT);
      (hi ? stay : aero).mirrorX(() => { (hi ? stay : aero).box(0.34, -0.115, -0.005, 0.018, 0.21, 0.075, TRIM); }); if (hi) m.mirrorX(() => m.box(0.34, height(0.34, 2.14) - 0.034, 2.145, 0.046, 0.022, 0.115, TRIM, { taper: 0.8 })); }
    lamps.head.push([0.69, 0.56, -1.86]); lamps.halo = 0.5; { const [a, b] = lamps.pipe; lamps.pipe = [a, [-a[0], a[1], a[2]], b, [-b[0], b[1], b[2]]].filter(Boolean).slice(0, 2); }
  },
};

/** five pairs of slim spokes, each pair a tuning fork run out to the rim; dark, with one bright line cut round the edge */
export function twin({ m, rr, h, q, lin, lathe, RIM, TRIM, METAL, RUBBER }) {
  const T = PI * 2, D = h > 0.15 ? 0.062 : 0.04, near = q > 0.7, n = q > 0.5 ? 8 : 3; lathe([[h + 0.0062, rr + 0.002], [h + 0.0076, rr - 0.004]], RIM); lathe([[h + 0.0076, rr - 0.004], [h - 0.009, rr - 0.0195], [h - 0.06, rr - 0.032]], TRIM);
  // the brake seen through them: a dark disc with a bright rim to it, and its bell
  if (near) { lathe([[h - 0.1035, rr * 0.4], [h - 0.1025, rr * 0.77]], TRIM); lathe([[h - 0.1024, rr * 0.77], [h - 0.1024, rr * 0.8]], METAL); lathe([[h - 0.085, rr * 0.2], [h - 0.085, rr * 0.33], [h - 0.1035, rr * 0.4]], RUBBER); }
  for (let k = 0; k < 5; k++) {
    const a0 = (k / 5) * T, put = (r, u, x) => [x, cos(a0) * r - sin(a0) * u, sin(a0) * r + cos(a0) * u], X = (t) => h - D + (D - 0.012) * max(0, t) ** 1.7, R = (t) => 0.03 + (rr - 0.04) * t;
    for (const s of [-1, 1]) { const f = (t, v) => { t = max(0, t); const w = mix(0.046, 0.034, t) * (1 + 0.35 * ss(0.86, 1, t)), e = abs(2 * v - 1); return put(R(t), s * (0.023 + 0.024 * t ** 1.4) + (v - 0.5) * w, X(t) - 0.009 * ss(0.62, 1, e)); };
      m.surf(f, lin(0, 1, n), near ? [0, 0.17, 0.83, 1] : [0, 1], TRIM); if (q > 0.5) for (const v of [0, 1]) m.surf((t, e) => { const p = f(t, v); return [p[0] - 0.036 * e, p[1], p[2]]; }, lin(0, 1, near ? 6 : 3), [0, 1], TRIM);
      if (near) m.surf((t, e) => { const p = f(t, s > 0 ? 1 - 0.1 * e : 0.1 * e); return [p[0] + 0.0012, p[1], p[2]]; }, lin(0.32, 0.99, 6), [0, 1], RIM); }
    if (near) m.surf((t, v) => put(R(t), (v - 0.5) * 0.05, X(t) - 0.007), [0, 0.14, 0.27], [0, 1], TRIM); // each pair grows out of the hub as one
  }
  m.cyl(h - D + 0.004, 0, 0, 0.034, 0.052, 0.034, TRIM, 'x', near ? 18 : 8); if (near) m.cyl(h - D + 0.026, 0, 0, 0.021, 0.024, 0.02, METAL, 'x', 6);
}
