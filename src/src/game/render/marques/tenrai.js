import { clamp, ss, mix } from './tools.js';
import { Skin, lay, outline, flow, smax, smin, spline } from './skin.js';
import { frame, lathe } from './lamps.js';
import { EDGE, EYE, cover as clear, headlamp } from './tenrai-lamp.js';
import { sunk, dish, cheek, foldLine, VENT, NOSE, LID, MOUTH, front, wiper } from './tenrai-front.js';
import { doorCut, mouthFrom, dusk, mirror } from './tenrai-side.js';
import { rear as tail, settle, MAW, ENGINE, REAR, WELL, SCOOP, scoopEnd, scoopDeep } from './tenrai-rear.js';
import { DRUM, hollowAt, refine, eyelid, tailLamp } from './tenrai-taillamp.js';

// TENRAI HX
// A drop of black glass set far forward between two high front wings, and behind it one long fall to a short, high tail. The flank is hollowed out like a hull:
// one ridge climbs from behind the front wheel to the hip, and all the air that runs over it goes into a mouth in front of the rear wheel.
// The body is its own (marques/skin.js): everything seen from above is a height over the plan, everything below hangs from the line of the plan like a wall,
// and the openings are cut out of it and folded in. Half of it is drawn, the other half is its mirror. x = across, z = along, nose at -2.35.
const { abs, min, max, hypot, sqrt, sin, cos, PI, exp } = Math;
const ZF = -1.175, ZR = 1.475, RF = 0.321, RR = 0.359, AF = 0.364, AR = 0.394;

const pick = (l, k) => { const i = clamp(Math.floor(k), 0, l.length - 2); return mix(l[i], l[i + 1], k - i); };

// THE PLAN: half the car seen from above, from the middle of the nose round to the middle of the tail
const PLAN = [[0, -2.362], [0.14, -2.334], [0.3, -2.274], [0.446, -2.2], [0.643, -2.09], [0.809, -1.95], [0.908, -1.782], [0.96, -1.59], [0.978, -1.38], [0.982, -1.165], [0.978, -0.95], [0.965, -0.7], [0.953, -0.35], [0.952, 0], [0.96, 0.35], [0.966, 0.75], [0.97, 1.1], [0.975, 1.465], [0.972, 1.75], [0.962, 1.95], [0.895, 2.09], [0.77, 2.18], [0.577, 2.242], [0.3, 2.278], [0, 2.29]];
const [plan, END] = (() => { let s = 0; const P = PLAN.map((q, i) => { if (i) s += hypot(q[0] - PLAN[i - 1][0], q[1] - PLAN[i - 1][1]); return [s, q]; }), N = P.length, M = ([t, q], o) => [2 * o - t, [-q[0], q[1]]]; return [spline([M(P[2], 0), M(P[1], 0), ...P, M(P[N - 2], s), M(P[N - 3], s)]), s]; })(); // it runs on over the middle, so the two halves meet without a corner
const memo = new Map(), at = (p) => { let e = memo.get(p); if (e) return e; if (memo.size > 4000) memo.clear(); const q = plan(p), a = plan(p - 2e-3), b = plan(p + 2e-3), tx = b[0] - a[0], tz = b[1] - a[1], l = hypot(tx, tz), nx = tz / l, nz = -tx / l, z = q[1], x = q[0], r = round(z), top = body(x, z), ex = x - nx * r, ez = z - nz * r;
  e = { x, z, nx, nz, r, top: top - r, low: low(z), ex, ez, cz: middle(ez), front: 1 - ss(-1.95, -1.6, z), rear: ss(1.95, 2.12, z) }; memo.set(p, e); return e; };
const pAt = (z) => { let a = 0, b = END; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (plan(m)[1] < z) a = m; else b = m; } return (a + b) / 2; };
const round = spline([[-2.36, 0.01], [-2.1, 0.012], [-1.9, 0.02], [-1.7, 0.036], [-1.45, 0.05], [-1.1, 0.055], [-0.8, 0.07], [-0.3, 0.1], [0.3, 0.1], [0.8, 0.095], [1.2, 0.088], [1.6, 0.085], [1.9, 0.065], [2.1, 0.03], [2.29, 0.014]]); // how round the shoulder is: an edge at the nose and the tail, a muscle between
const low = spline([[-2.35, 0.178], [-1.85, 0.176], [-1.6, 0.15], [-1, 0.135], [1, 0.135], [1.85, 0.16], [2.1, 0.178], [2.29, 0.186]]);
const middle = spline([[-2.35, -2.349], [-2.19, -2.03], [-2.08, -1.86], [-1.94, -1.7], [-1.75, -1.55], [-1.5, -1.38], [-1.2, -1.15], [-0.8, -0.79], [0, 0], [1.4, 1.38], [1.75, 1.68], [2.05, 1.9], [2.18, 2.06], [2.25, 2.19], [2.29, 2.289]]);

// THE BODY FROM ABOVE: at each station five heights across it, and where they stand: middle, the edge of the bonnet's wedge, the valley, the crest of the wing, the side
const ROWS = spline([ // z, [y middle, wedge, valley, crest, side, x wedge, valley, crest, side]
  [-2.35, [0.41, 0.409, 0.4, 0.39, 0.388, 0.066, 0.17, 0.32, 0.5]], [-2.19, [0.488, 0.483, 0.446, 0.43, 0.42, 0.106, 0.28, 0.46, 0.64]], [-2.0, [0.557, 0.55, 0.492, 0.49, 0.448, 0.164, 0.42, 0.67, 0.84]], [-1.8, [0.612, 0.605, 0.53, 0.588, 0.51, 0.213, 0.545, 0.768, 0.925]],
  [-1.6, [0.65, 0.643, 0.566, 0.677, 0.61, 0.25, 0.6, 0.822, 0.965]], [-1.4, [0.676, 0.669, 0.6, 0.727, 0.69, 0.294, 0.63, 0.845, 0.985]], [-1.165, [0.695, 0.688, 0.638, 0.75, 0.732, 0.37, 0.65, 0.86, 0.99]], [-0.9, [0.725, 0.718, 0.682, 0.752, 0.735, 0.43, 0.655, 0.845, 0.99]],
  [-0.6, [0.745, 0.738, 0.712, 0.745, 0.728, 0.45, 0.66, 0.84, 0.985]], [-0.2, [0.755, 0.752, 0.768, 0.762, 0.73, 0.45, 0.68, 0.84, 0.985]], [0.2, [0.765, 0.765, 0.806, 0.782, 0.742, 0.45, 0.68, 0.84, 0.985]], [0.6, [0.77, 0.77, 0.806, 0.803, 0.765, 0.45, 0.64, 0.84, 0.99]],
  [0.9, [0.765, 0.765, 0.768, 0.828, 0.8, 0.4, 0.6, 0.84, 0.995]], [1.2, [0.76, 0.76, 0.752, 0.858, 0.832, 0.36, 0.57, 0.85, 1.0]], [1.47, [0.758, 0.758, 0.745, 0.867, 0.842, 0.33, 0.55, 0.85, 1.0]], [1.77, [0.765, 0.764, 0.75, 0.853, 0.826, 0.3, 0.52, 0.825, 0.99]], [2.03, [0.784, 0.783, 0.77, 0.82, 0.797, 0.28, 0.5, 0.77, 0.94]], [2.29, [0.806, 0.804, 0.784, 0.804, 0.785, 0.25, 0.5, 0.76, 0.9]],
]);
const H = new Float64Array(5), D2 = new Float64Array(5), CC = new Float64Array(5), DD = new Float64Array(5);
const lid = (x, z) => 0.012 * exp(-(((abs(x) - 0.775) / 0.105) ** 2)) * ss(1.6, 2.08, z); // the skin rises a little over the tail lamp, like an eyelid
const body = (x, z) => across(x, z) + (z > 1.6 ? lid(x, z) : 0);
function across(x, z) { // a smooth line through the five, level in the middle
  const R = settle(ROWS(clamp(z, -2.38, 2.32)), z), X = [0, R[5], R[6], R[7], R[8]]; x = abs(x);
  for (let i = 0; i < 4; i++) H[i] = X[i + 1] - X[i]; CC[0] = 0.5; DD[0] = (3 * (R[1] - R[0])) / (H[0] * H[0]);
  for (let i = 1; i < 4; i++) { const r = 6 * ((R[i + 1] - R[i]) / H[i] - (R[i] - R[i - 1]) / H[i - 1]), b = 2 * (H[i - 1] + H[i]) - H[i - 1] * CC[i - 1]; CC[i] = H[i] / b; DD[i] = (r - H[i - 1] * DD[i - 1]) / b; }
  D2[4] = 0; for (let i = 3; i >= 0; i--) D2[i] = DD[i] - CC[i] * D2[i + 1];
  let i = 0; while (i < 3 && x > X[i + 1]) i++; const h = H[i]; if (x > X[4]) return R[4] + (x - X[4]) * ((R[4] - R[3]) / h + (h * D2[3]) / 6);
  const A = (X[i + 1] - x) / h, B = 1 - A; return A * R[i] + B * R[i + 1] + (((A * A * A - A) * D2[i] + (B * B * B - B) * D2[i + 1]) * h * h) / 6;
}
// THE DROP OF GLASS: a bent screen running up into a flat crown, straight sides that lean in, and the long back
const crown = spline([[-1.5, 0.605], [-1.35, 0.668], [-1.131, 0.757], [-0.86, 0.868], [-0.619, 0.961], [-0.449, 1.031], [-0.278, 1.084], [-0.0735, 1.114], [0.1, 1.1205], [0.268, 1.115], [0.455, 1.1], [0.711, 1.061], [0.875, 1.029], [1.086, 0.979], [1.45, 0.893], [1.8, 0.814], [2.0, 0.765], [2.3, 0.64]]);
const wide = spline([[-1.35, 0.6], [-0.9, 0.665], [-0.5, 0.697], [-0.08, 0.728], [0.25, 0.728], [0.45, 0.708], [0.6, 0.688], [0.7, 0.662], [0.85, 0.612], [1.1, 0.54], [1.47, 0.42], [1.95, 0.27], [2.3, 0.2]]), lean = spline([[-1.3, 1.2], [-0.5, 1.6], [-0.1, 1.55], [0.15, 1.5], [0.45, 1.45], [0.7, 1.35], [0.85, 1.25], [1.1, 0.95], [1.5, 0.75], [2.0, 0.55], [2.3, 0.5]]), camber = spline([[-1.35, 0.1], [-0.7, 0.17], [-0.2, 0.18], [0.2, 0.18], [0.7, 0.19], [1.2, 0.22], [2.2, 0.2]]);
const drop = (x, z) => { x = abs(x); const c = crown(z - 0.95 * x * x * (1 - ss(-1.0, -0.22, z))) - camber(z) * x * x - 0.011 * exp(-((x / 0.085) ** 6)) * ss(-0.4, -0.15, z) * (1 - ss(0.6, 0.78, z)); return smin(c, 0.75 + lean(z) * (wide(z) - x), 0.13 - 0.06 * ss(0.3, 0.8, z)); };
const melt = (z) => 0.05 + 0.1 * ss(0.05, 0.85, z); // how softly glass and body flow together: a clean seam at the door, one skin behind it
const CREST = 0.012, fold = (x, z) => (z > -1.2 ? 0 : 0.016 * exp(-abs(abs(x) - ROWS(z)[5] - CREST) / 0.045) * ss(-2.34, -2.03, z) * (1 - ss(-1.36, -1.2, z))); // the bonnet's wedge has an edge
const height = (x, z) => smax(drop(x, z), body(x, z) + fold(x, z) - (z < -1.15 ? sunk(x, z, ROWS(z)[5] + CREST) + dish(x, z, ROWS(z)[5] + CREST) : 0), melt(z));

// THE WALL below the shoulder: how far it stands in from the plan at a height. At the tail a thin lip stands out over all of it
const LIP = (e) => 0.018 + 0.024 * ss(0.56, 0.65, e.x), groove = (z) => 0.654 + 0.14 * (z - 1.75); // the thin black groove at the height of the tail lamp's middle: round the corner to the wheel, and under the lip across the tail
const tuck = (e, y) => { const d = e.top - y; const back = e.rear * (1 - ss(0.5, 0.66, e.x)); let t = 0.045 * max(0, (0.56 - y) / 0.42) ** 2 * (1 - e.front) * (1 - e.rear) + e.front * 0.03 * ss(0.02, 0.16, d) + back * (0.052 * ss(LIP(e), LIP(e) + 0.012, d) - 0.012 * ss(0, LIP(e), d) - 0.014 * ss(0.09, 0.3, d)); for (const [w, r, a] of [[ZF, RF, AF], [ZR, RR, AR]]) { const q = hypot(e.z - w, max(0, y - r)) - a; if (abs(q) < 0.24) t -= 0.009 * exp(-((q / 0.085) ** 2)) * ss(0.0, 0.2, d); } return t + cheek(y, e.z); };
// THE HIP stands out behind one folded edge, a V lying on its side: from its point behind the door one arm runs back along the shoulder, the other falls down and back to the arch. hipLine = metres inside it
const hipLine = (y, z) => smin((z - 0.772) * 0.613 + (y - 0.768) * 0.79, (z - 0.772) * 0.187 - (y - 0.79) * 0.982, 0.035), muscle = (y, z) => { if (z < 0.7 || z > 1.8) return 0; const u = hipLine(y, z); return u <= 0 ? 0 : 0.0165 * (1 - (1 - min(1, u / 0.03)) ** 2) * (1 - ss(0.3, 0.8, u)) * ss(0.5, 0.68, y) * (1 - ss(1.1, 1.5, z) * ss(0.7, 0.8, y)); };
/** the whole half: p along the plan, t = 0..1 up the wall, 1..2 round the shoulder, 2..3 in to the middle */
const hull = (p, t) => { p = clamp(p, 0, END); const e = at(p);
  if (t <= 1) { const y = e.low + (e.top - e.low) * t, k = tuck(e, y) - muscle(y, e.z); return [max(0, e.x - e.nx * k), y, e.z - e.nz * k]; }
  if (t < 2) { const a = ((t - 1) * PI) / 2, k = e.r * (1 - cos(a)), x = e.x - e.nx * k, z = e.z - e.nz * k, y = body(x, z) - e.r * (1 - sin(a)); return [x + muscle(y, e.z), y, z]; }
  const w = t - 2, x = e.ex * (1 - w), z = e.ez + (e.cz - e.ez) * w; return [x, height(x, z), z]; };
const up = (Y) => (x, z) => { const h = 1.2e-3, a = (Y(x - h, z) - Y(x + h, z)) / (2 * h), b = (Y(x, z - h) - Y(x, z + h)) / (2 * h), l = sqrt(a * a + b * b + 1); return [a / l, 1 / l, b / l]; };
const nTop = up(height), nDrop = up(drop);

// THE HOLLOW in the flank: its upper edge, its ridge, and how deep it is. Behind z = 0.1 the upper edge is the front lip of the hip and stands clear of what goes in under it
const ridge = spline([[-0.83, 0.59], [-0.76, 0.552], [-0.687, 0.492], [-0.56, 0.397], [-0.415, 0.327], [-0.21, 0.296], [0.02, 0.308], [0.267, 0.348], [0.5, 0.395], [0.74, 0.44], [1.1, 0.512]]), brow = spline([[-0.83, 0.6], [-0.795, 0.63], [-0.65, 0.647], [-0.483, 0.66], [-0.2, 0.683], [0, 0.698], [0.12, 0.692], [0.25, 0.653], [0.42, 0.57], [0.56, 0.501], [0.7, 0.432]]);
const deep = spline([[-0.83, 0], [-0.6, 0.05], [-0.35, 0.1], [-0.1, 0.122], [0.2, 0.14], [0.74, 0.17], [1.1, 0.18]]), sinkAt = (z, y) => { const u = z < 0 ? brow(z) : max(0.698, brow(z)), a = clamp((u - y) / 0.2, 0, 1), b = clamp((y - ridge(z)) / 0.075, 0, 1); return max(0, deep(z)) * (1 - (1 - a) ** 2) * (1 - (1 - b) ** 2); };
const hollow = (p, t) => { const q = hull(p, t); return [q[0] - sinkAt(q[2], q[1]), q[1], q[2]]; };
const inHollow = (q) => max(ridge(q[2]) - q[1], q[1] - brow(q[2]), -0.83 - q[2], q[2] - 0.7), inDuct = (q) => max(ridge(q[2]) - q[1], q[1] - 0.698, 0.1 - q[2], q[2] - 1.0);

// WHAT IS CUT OUT, seen from above (x, z), from the front or the back (x, y), from the side (z, y)
// THE HEADLAMP is drawn in tenrai-lamp.js: a boomerang with a broad arm up the wing and a deep black bowl at its foot
const LAMP = outline(EDGE);
// the opening of the tail, the black frame over the engine and the mouths on the hips have their lines in tenrai-rear.js
// where the paint ends and the black begins: round the foot of the screen, along the doors, up to the corner of the roof
const CABIN = outline([[-0.1, -1.352], ...flow([[0, -1.366], [0.15, -1.36], [0.27, -1.33], [0.36, -1.258], [0.44, -1.13], [0.52, -0.99], [0.596, -0.86], [0.655, -0.73], [0.692, -0.54], [0.71, -0.3], [0.728, -0.08], [0.718, 0.1], [0.685, 0.21], [0.643, 0.3], [0.6, 0.4], [0.56, 0.5], [0.515, 0.6], [0.455, 0.7]], 40), [-0.1, 0.7]]);
const nCab = (x, z) => { const n = nTop(x, z), k = 1 - ss(0.15, 0.4, z); if (!k) return n; const d = nDrop(x, z), v = [mix(n[0], d[0], k), mix(n[1], d[1], k), mix(n[2], d[2], k)], l = hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; }; // glass and its black border are one sheet: the light crosses from one to the other without a step
const black = (q) => { const x = q[0], z = q[2]; return z < 0.45 ? CABIN(x, z) : z > 0.72 ? ENGINE(x, z) : min(CABIN(x, z), ENGINE(x, z)); };
const SCREEN = outline([[-0.1, -1.135], [0.12, -1.125], [0.28, -1.05], [0.42, -0.92], [0.53, -0.77], [0.602, -0.655, 0.05], [0.55, -0.35, 0.05], [-0.1, -0.33]]), DOOR = outline([[-0.6, 0.764], [-0.52, 0.818], [-0.41, 0.889], [-0.29, 0.958], [-0.15, 1.003], [0.073, 1.016], [0.36, 0.994, 0.02], [0.35, 0.902, 0.02], [0.22, 0.852], [0.073, 0.806], [-0.08, 0.79], [-0.4, 0.77]]);
const PANEL = [0.6, 2.14]; // the wing lies in here

export const tenrai = {
  L: 4.7, wr: RF, wrR: RR, zf: ZF, zr: ZR, tw: 0.262, twR: 0.335, arch: AF, archR: AR, sill: 0.12, skin: false,
  hw: [[-2.35, 0.3], [-1.6, 0.94], [-1.165, 0.985], [0, 0.955], [1.465, 1.003], [2.0, 0.94], [2.35, 0.3]], ys: [[-2.35, 0.4], [-1.165, 0.74], [-0.7, 0.645], [-0.2, 0.735], [0.6, 0.77], [1.465, 0.86], [2.35, 0.8]], yc: [[-2.35, 0.4], [-1.165, 0.7], [1.465, 0.76], [2.35, 0.8]], prof: [[0, 0.03], [0.5, 0], [1, 0.02]],
  roof: [[-1.35, 0.668], [-0.619, 0.95], [-0.278, 1.076], [0.1, 1.116], [0.455, 1.09], [1.086, 0.966], [2.0, 0.774]], cab: [[-1.35, 0.5], [0, 0.7], [2, 0.2]], cz: [-1.35, 2.0], rail: 0.9, seatUp: -0.03, helm: -0.045, opts: { bend: 1, drl: '#b9cbe8', head: '#f8f3ea', rim: '#a9a7a2' },
  style: 'marque', wheel: 'twin', sz: -0.2, mirrors: true, hue: ['#d6dcd9', 0.05, 0.1, 0, 0.75], blind: true /* the clear parts of its lamps are grey till they are lit */, wing: { at: [0, 0.8, 2.15], rise: 0.15, tilt: [-0.1, -0.98] },
  seat: { eye: [0.36, 0.945, 0.29], tip: 0.11, base: [0.7, -1.14], head: [1.05, -0.17], wb: 0.74, wt: 0.58, wheel: [0.36, 0.64, -0.2], tilt: 0.38, rim: 0.17, dy: -0.03, style: 'gt', cut: -1.12, roof: 1, sq: 0.4, hood: 1.0 },
  *faces(c) {
    const { m, g, aero, stay, hi, mid, lin, lamps } = c, { PAINT, TRIM, RUBBER, METAL, HEAD, TAIL: GLOW, DRL, LENS, RED, BLUE } = c, half = [], glass = [], put = (q, slot) => half.push([q, slot]);
    // ---------------------------------------------------------------- the grid: close together where the plan turns and at the arches
    const nP = hi ? 62 : mid ? 25 : 22, ps = [0]; { const w = (p) => { const z = plan(p)[1]; return z < -1.5 ? 1.25 : abs(z - ZF) < 0.45 || abs(z - ZR) < 0.46 ? 1.35 : z > 1.9 ? 1.5 : 0.85; }; let sum = 0; const N = 600, W = Array.from({ length: N }, (_, i) => w(((i + 0.5) / N) * END)); const all = W.reduce((a, b) => a + b, 0); for (let i = 0, k = 1; i < N; i++) { sum += W[i]; while (k < nP && sum >= (all * k) / nP) { ps.push(((i + 1) / N) * END); k++; } } ps.push(END); }
    const nW = hi ? 13 : mid ? 7 : 5, nK = hi ? 5 : mid ? 3 : 2, nT = hi ? 20 : mid ? 11 : 7, ts = [...lin(0, 1, nW + 1), ...lin(1, 2, nK + 1).slice(1), ...lin(2, 3, nT + 1).slice(1)];
    const own = (Y) => (a, b) => { if (b < 2) return S.normal(a, b, hull, null); const q = hull(a, b); return Y(q[0], q[2]); }, S = new Skin(hull, ps, ts, null), turn = S.normal; S.normal = (...q) => { const v = turn.apply(S, q); return [-v[0], -v[1], -v[2]]; };
    { const t = S.tris; for (let i = 0; i < t.length; i += 3) [t[i + 1], t[i + 2]] = [t[i + 2], t[i + 1]]; } yield* S.fill(); // every triangle looks outwards, as its light does: otherwise a surface drawn from both sides takes the light from underneath, and red and black both turn to grey
    const wall = [], top = []; S.tris.forEach((_, i) => { if (i % 3) return; const k = S.tris.slice(i, i + 3), t = max(S.b[k[0]], S.b[k[1]], S.b[k[2]]); (t <= 2 ? wall : top).push(...k); });
    let W = wall, T = top; const cutW = (g) => { const r = S.part(W, g); W = r.out; return r; }, cutT = (g) => { const r = S.part(T, g); T = r.out; return r; };
    const inward = (d) => (q, a) => { const e = at(a); return [-e.nx * d, 0, -e.nz * d]; };
    // ---------------------------------------------------------------- the wall: arches, mouth, hollow, tail
    for (const [w, r, a] of [[ZF, RF, AF], [ZR, RR, AR]]) { const k = cutW((q) => (abs(q[2] - w) > a + 0.08 ? 0.08 : hypot(q[2] - w, max(0, q[1] - r)) - a)); put(S.fold(k.seam, () => [-0.03, 0, 0]), PAINT); } yield;
    { const k = cutW((q) => (q[2] > -1.75 ? 0.1 : MOUTH(q[0], q[1]))); put(S.fold(k.seam, (q, a) => inward(0.03 + 0.035 * ss(0.45, 0.62, q[0]))(q, a)), PAINT); } yield;
    if (mid) W = S.along(W, ...[0, 1].map((k) => (q, a, b) => (q[2] < 1.94 || b > 1 ? 0.1 : q[1] - at(a).top + mix(0.5, 0.95, k) * LIP(at(a)))));
    if (hi) { const k = S.part(W, (q) => max(0.75 - q[2], q[2] - 1.3, 0.56 - q[1], hipLine(q[1], q[2]) - 0.12, -0.1 - hipLine(q[1], q[2]))); W = k.out.concat(S.along(k.in, ...[-0.004, 0.0005, 0.012, 0.028].map((d) => (q) => hipLine(q[1], q[2]) - d))); }
    if (hi) W = S.along(W, ...[0, 0.03].map((k) => (q, a, b) => (q[2] > -1.48 || q[2] < -1.95 || b > 1 ? 1 : q[1] - foldLine(q[2]) + k)));
    // the hollow of the tail lamp goes through the wall and through what lies on top (tenrai-taillamp.js). Its edge is a round roll of paint that goes in to the dark. Where it runs out into the open tail there is no edge
    if (hi) [W, T] = [W, T].map((l) => refine(S, l));
    { const rim = [cutW, cutT].flatMap((cutX) => cutX(hollowAt).seam).filter(([i]) => MAW(S.p[i][0], S.p[i][1]) > 0); m.mirrorX(() => eyelid(m, S, rim, (k) => (S.b[k] > 2 ? nTop(S.p[k][0], S.p[k][2]) : S.normal(S.a[k], S.b[k], hull, null)), (q) => abs(q[1] - groove(q[2])) - 0.0095, c)); } yield;
    { const k = cutW((q) => (q[2] < 1.95 ? 0.1 : MAW(q[0], q[1]))); put(S.fold(k.seam, inward(0.03)), PAINT); } yield;
    if (mid) { const k = S.part(W, (q, a, b) => (q[2] < 2.0 || b > 1 ? 0.1 : max(q[1] - groove(q[2]) - 0.007, abs(q[1] - at(a).top + LIP(at(a)) + 0.005) - 0.0075))); W = k.out; put(yield* S.take(k.in, {}), RUBBER); } // the shade under the lip
    if (mid) { const k = S.part(W, (q) => max(0.36 - q[2], q[2] - 0.86, abs(q[1] - 0.47) - 0.15)); W = k.out.concat(S.along(k.in, (q) => q[1] - ridge(q[2]), (q) => q[1] - brow(q[2]))); } // the point of the mouth has its own edges to lie on
    { const k = cutW(inHollow); { const floor = [], lip = []; for (const e of k.seam) { const q = S.p[e[0]]; (q[2] > 0.36 && q[1] - ridge(q[2]) < 0.012 ? floor : lip).push(e); } put(S.fold(lip, () => [-0.016, 0, 0]), PAINT); put(S.fold(floor, () => [-0.012, 0, 0]), PAINT); put(S.fold(floor, () => [-0.14, 0, 0], 0.08), RUBBER); } const d = S.part(k.in, (q) => q[2] - mouthFrom(q[1])); const row = (l, ...v) => S.along(l, ...v.map((k) => (q) => q[1] - ridge(q[2]) - k)); yield;
      const duct = (p, t) => { const q = hull(p, t); return [q[0] - max(0.12, sinkAt(q[2], q[1]) + 0.02), q[1], q[2]]; }; put(yield* S.take(d.out, { f: duct }), RUBBER); put(S.fold(d.seam, () => [-0.13, 0, 0], 0, hollow), RUBBER); { let l = row(d.in, ...(hi ? [0.008, 0.02, 0.036, 0.055, 0.075] : [0.03, 0.07])); yield; if (hi) l = S.along(l, (q) => q[1] - brow(min(0, q[2])) + 0.02, (q) => q[1] - brow(min(0, q[2])) + 0.06); { const k = S.band(l, (q) => q[2] - doorCut(q[1]), hi ? 0.0026 : 0.004); if (mid) { l = k.out; put(yield* S.take(k.in, { f: hollow }), RUBBER); } } put(yield* S.take(l, { f: hollow }), dusk(PAINT, ridge, brow)); } const x = S.part(k.out, inDuct); put(yield* S.take(x.in, { f: duct }), RUBBER); }
    if (mid) { // the seam that runs on from the mouth to the wheel, and past the wheel to the lamp
      const t = hi ? 0.0045 : 0.006, line = (g, w, lim, slot = RUBBER) => { const k = S.band(W, g, w, lim); W = k.out; return k.in; };
      for (const [g, a, b] of [[(q) => q[1] - ridge(q[2]), 0.695, 1.4], [(q) => q[1] - 0.562, -1.05, -0.755]]) put(yield* S.take(line(g, t, (q) => max(a - q[2], q[2] - b, abs(q[1] - 0.6) - 0.2)), { sink: 0.003 }), RUBBER);
      put(yield* S.take(line((q) => q[1] - groove(q[2]), 0.0088, (q) => max(1.6 - q[2], abs(q[1] - 0.68) - 0.1)), { sink: 0.003 }), RUBBER); // the groove from the middle of the tail lamp to the wheel
      if (hi) put(yield* S.take(line((q) => q[2] - doorCut(q[1]), 0.0026, (q) => max(-q[2], q[2] - 0.6)), { sink: 0.002 }), RUBBER); }
    // ---------------------------------------------------------------- from above: glass and roof, lamps, the bonnet's outlet, the mouths on the hips, the bed of the wing
    const G = cutT(black); yield; let B = G.in; const sub = (g) => { const r = S.part(B, g); B = r.out; return r.in; };
    for (const [g] of [[(q) => (q[2] > -0.2 ? 0.2 : SCREEN(q[0], q[2]))], [(q) => (q[0] < 0.4 ? 0.2 : DOOR(q[2], q[1]))], [(q) => (q[2] < 0.7 ? 0.2 : REAR(q[0], q[2]))]]) glass.push(yield* S.take(sub(g), { own: own(nCab), sink: 0.004 }));
    if (mid) { const r = S.part(B, (q) => (q[2] < 0.7 ? 0.2 : WELL(q[0], q[2]))); B = r.out; put(yield* S.take(r.in, { own: own(nTop), sink: 0.03 }), RUBBER); put(S.fold(r.seam, () => [0, -0.031, 0]), TRIM); } // the dark well the engine's glass lies in: air goes out all round it
    if (hi) for (const [g, w, lim] of [[(q) => q[2] + 0.325, 0.003], [(q) => q[2] - 0.728, 0.003, (q) => q[0] - 0.4], [(q) => q[0] - 0.09, 0.0025, (q) => max(-0.3 - q[2], q[2] - 0.76)]]) { const k = S.band(B, g, w, lim); B = k.out; put(yield* S.take(k.in, { own: own(nTop), sink: 0.0004 }), RUBBER); } // the joints of the roof
    if (hi) { const k = sub((q) => max(ENGINE(q[0], q[2]) + 0.018, 0.86 - q[2])); put(yield* S.take(k, { own: own(nTop), sink: 0.0008 }), RUBBER); }
    put(yield* S.take(sub((q) => 0.728 - q[2]), { own: own(nTop) }), RUBBER + 0.16); // the frame round the engine is bare carbon, not lacquer: black from any side
    put(yield* S.take(B, { own: own(nCab) }), TRIM);
    if (hi) { const k = S.part(T, (q) => black(q) - 0.007); T = k.out; put(yield* S.take(k.in, { own: own(nTop), sink: 0.002 }), RUBBER); } // a hair of shade all round it
    // lamps lie across the shoulder, so both lists are cut
    // a lamp is a HOLE in the skin; tenrai-lamp.js closes it, near and far off
    { const near = (q) => q[0] > 0.8 && q[2] < -1.34, l = [-1.386, ...(hi ? [-1.393, -1.402] : [])].map((d) => (q) => (near(q) ? q[2] - d : -1)); T = S.along(T, ...l, (q) => (near(q) && q[2] > -1.45 ? q[0] - 0.9285 : 1), ...(hi ? [] : [(q) => (near(q) ? q[2] + 1.43 : -1), (q) => (near(q) ? q[2] + 1.48 : -1), (q) => (near(q) ? q[0] - 0.862 - 0.17 * (-1.7 - q[2]) * -1 : 1)])); } // its sharp back corner needs points of its own, or the cut goes past it
    for (const cutX of [cutT, cutW]) { cutX((q, a, b) => (b < 1 ? 0.2 : LAMP(q[0], q[2]) - (hi ? 0.0016 : 0))); }
    { const k = cutT((q) => (q[2] > -1.4 ? 0.2 : VENT(q[0], q[2]))); put(S.fold(k.seam, () => [0, -0.012, 0]), PAINT); put(S.fold(k.seam, () => [0, -0.13, 0], 0.09), RUBBER); } // the outlet of the bonnet: a well in the dark
    for (const cutX of [cutT, cutW]) { const k = cutX((q, a, b) => (q[2] < 0.75 || b < 1.1 ? 0.2 : SCOOP(q[0], q[2]))), f = (p, t) => { const q = hull(p, t); return [q[0], q[1] - scoopDeep(q), q[2]]; }, d = S.part(k.in, (q) => scoopEnd(q[0]) - q[2]); put(yield* S.take(d.in, { f }), RUBBER); put(yield* S.take(hi ? S.along(d.out, (q) => SCOOP(q[0], q[2]) + 0.025, (q) => q[2] - 1.22, (q) => q[2] - 1.38) : d.out, { f }), PAINT); const [lip, dark] = [[], []]; for (const e of k.seam) (S.p[e[0]][2] > scoopEnd(S.p[e[0]][0]) ? dark : lip).push(e); put(S.fold(lip.filter((e) => e.every((k) => scoopDeep(S.p[k]) > 0.003)), (q) => [0, -scoopDeep(q) - 0.001, 0]), PAINT); put(S.fold(dark, () => [0, -0.01, 0]), PAINT); put(S.fold(dark, (q) => [0, -scoopDeep(q) - 0.001, 0], 0.09), RUBBER); }
    { const k = cutT((q, a, b) => (q[2] < 1.98 ? 0.1 : max(PANEL[1] - q[2], q[0] - PANEL[0], q[2] - plan(clamp(a, 0, END))[1] + 0.05))); put(yield* S.take(k.in, { own: own(nTop), sink: 0.04 }), RUBBER); put(S.fold(k.seam, () => [0, -0.007, 0]), PAINT); put(S.fold(k.seam, () => [0, -0.041, 0], 0.17), RUBBER); } // a tray, with a rim all round
    if (hi) { T = S.along(T, ...[-0.036, -0.018, -0.004, 0.004, 0.022, 0.05].map((k) => (q) => (q[2] > -1.2 ? 1 : q[0] - ROWS(q[2])[5] - CREST - k)));
      for (const [g, w, lim] of [[(q) => q[0] - LID(q[2]), 0.0023, (q) => max(q[2] + 1.05, -2.098 - q[2])], [(q) => q[2] - NOSE(q[0]), 0.0023, (q) => max(q[0] - 0.75, LAMP(q[0], q[2]) < 0.004 ? 1 : -1, q[2] + 1.9)]]) { const k = S.band(T, g, w, lim); T = k.out; put(yield* S.take(k.in, { own: own(nTop), sink: 0.002 }), RUBBER); } } // the joint of the lid, and the one that runs across the nose from lamp to lamp
    if (hi) { const k = S.band(T, (q) => q[2] - doorCut(q[1]), 0.0026, (q) => max(0.2 - q[2], q[2] - 0.6, 0.45 - q[0])); T = k.out; put(yield* S.take(k.in, { own: own(nTop), sink: 0.002 }), RUBBER); } // the door's rear edge, up to the glass
    put(yield* S.take(W, {}), PAINT); put(yield* S.take(T, { own: own(nTop) }), PAINT);
    m.mirrorX(() => { for (const [q, slot] of half) { const of = typeof slot == 'function', st = m.c; lay(m, q, of ? DRL : slot); if (of) for (let k = 0; k < q.p.length; k += 3) m.s[st + k / 3] = slot([q.p[k], q.p[k + 1], q.p[k + 2]]); } }); g.mirrorX(() => { for (const q of glass) lay(g, q, LENS); }); yield;

    m.mirrorX(() => headlamp(c, m, height)); g.mirrorX(() => clear(c, g, height)); yield;
    // ---------------------------------------------------------------- behind the openings, and under the car
    const n = (a, b) => (hi ? a : b), P = (x) => { let a = 0, b = END / 2; for (let i = 0; i < 22; i++) { const q = (a + b) / 2; if (plan(q)[0] < x) a = q; else b = q; } return (a + b) / 2; }, Q = (x) => { let a = END / 2, b = END; for (let i = 0; i < 22; i++) { const q = (a + b) / 2; if (plan(q)[0] > x) a = q; else b = q; } return (a + b) / 2; };
    const off = (p, d, y) => { const e = at(clamp(p, 0, END)); return [max(0, e.x - e.nx * d), y, e.z - e.nz * d]; };
    const sideX = (z, y) => { const e = at(pAt(z)); if (y <= e.top) return e.x - tuck(e, y); const s = clamp(1 - (e.top + e.r - y) / e.r, 0, 1); return e.x - e.r * (1 - sqrt(1 - s * s)); };
    const net = (at_, x0, x1, y0, y1, d) => { const w = 0.0026, g = 0.024, h = y1 - y0; for (const s of [-1, 1]) for (let c = x0 - (s > 0 ? h : 0); c < x1 + (s > 0 ? 0 : h); c += g) { const t0 = max(0, s > 0 ? (x0 - c) / h : (c - x1) / h), t1 = min(1, s > 0 ? (x1 - c) / h : (c - x0) / h); if (t1 - t0 < 0.05) continue; m.surf((t, k) => off(at_(max(0.002, c + s * h * t + (k - 0.5) * 2 * w)), d + 0.003 * k * s, y0 + h * t), [t0, t1], [0, 1], TRIM); } }; // the wire in front of the coolers
    m.mirrorX(() => {
      for (const [w, r, a, x0] of [[ZF, RF, AF, 0.64], [ZR, RR, AR, 0.6]]) { const K = lin(-0.6, PI + 0.6, n(19, 12)), A = (t) => [r + sin(t) * (a + 0.006), w + (sin(t) < 0 ? Math.sign(cos(t)) : cos(t)) * (a + 0.006)], X = K.map((t) => { const [y, z] = A(t); return sideX(z, max(0.14, y)) - 0.02; }), X_ = (t) => { const u = clamp((t + 0.6) / (PI + 1.2), 0, 1) * (K.length - 1), i = min(K.length - 2, Math.floor(u)); return mix(X[i], X[i + 1], u - i); }; m.surf((t, k) => { const [y, z] = A(t); return [mix(x0, X_(t), k), min(max(0.12, y), body(mix(x0, X_(t), k), z) - 0.02), z]; }, K, [0, 0.25, 0.5, 0.75, 1], RUBBER); m.surf((t, k) => { const [y, z] = A(t); return [x0, mix(r, min(max(0.12, y), body(x0, z) - 0.02), k), mix(w, z, k)]; }, K, [0, 1], RUBBER); }
      front({ m, hi, lin, n, P, off, at, top: height, PAINT, TRIM, RUBBER });
      // the sill: a thin black blade from wheel to wheel
      m.surf((z, k) => { const x = sideX(z, 0.14); return [x + pick([-0.03, 0.013, 0.015, -0.2], k), pick([0.146, 0.138, 0.118, 0.114], k), z]; }, lin(ZF + AF - 0.02, ZR - AR + 0.02, n(18, 7)), [0, 1, 2, 3], RUBBER);
      // under all of it a flat floor
      m.surf((z, k) => { const e = abs(z - ZF) < AF ? 0.64 : abs(z - ZR) < AR ? 0.6 : max(0.02, (z < -2.1 ? 0.4 : sideX(z, 0.16)) - 0.02); return [e * k, 0.128, z]; }, [-2.2, -2.0, -1.8, ZF - AF - 0.001, ZF - AF + 0.001, ZF + AF - 0.001, ZF + AF + 0.001, -0.3, 0.5, ZR - AR - 0.001, ZR - AR + 0.001, 1.62], [0, 1], RUBBER);
    });
    if (mid && !hi) wiper({ m, hi, top: height, RUBBER, TRIM });
    // the well under the bonnet's outlet, and one bridge in the body's colour across it
    m.surf((z, x) => [x * 0.225, height(0, z) - 0.11, z], [-2.04, -1.85, -1.66], [-1, 1], RUBBER);
    for (const [z0, w, chord, up_, slot] of [[-1.905, 0.184, 0.098, 0.002, PAINT], [-1.755, 0.203, 0.024, -0.012, TRIM]]) if (hi || slot === PAINT) m.surf((x, a) => { const X = x * w, c = 0.5 + 0.5 * cos(a), z = z0 + chord * c + 0.25 * X * X; return [X, height(X * 0.86, z) + up_ + 0.13 * chord * c * (1 - x ** 4) + 0.006 * sin(a) * (1 - 0.6 * c), z]; }, lin(-1, 1, n(9, 3)), lin(0, PI * 2, n(11, 5)), slot);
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
      tailLamp(m, c, { hi, mid }); lamps.tail.push([DRUM.c[0], DRUM.c[1], DRUM.c[2] + 0.02]); // one drum of ruby glass a side
    });
    tail(c, { Q, off, at, body, net, height }); // all that is dark under the lip: tenrai-rear.js
    yield;
    // ---------------------------------------------------------------- mirrors: tenrai-side.js
    m.mirrorX(() => mirror(c));
    // ---------------------------------------------------------------- the wing: at rest it IS the lip of the tail; it climbs with speed and stands up under the brakes
    { const [, ay, az] = tenrai.wing.at, w = PANEL[0] - 0.006, zE = (x) => { const e = at(Q(max(0.001, abs(x)))); return e.z + 0.012; }, z0 = PANEL[1] + 0.005, f = (x, t, lo) => { const X = x * w, z = mix(z0, zE(X), t), y = height(X, min(z, 2.29)) + 0.0005 + 0.008 * ss(0.2, 1, t); return [X, y - (lo ? 0.02 * (1 - 0.7 * t) * min(1, t * 8 + 0.15) : 0) - ay, z - az]; }, xs = lin(-1, 1, n(17, 9)), tt = lin(0, 1, n(9, 4));
      aero.surf((x, t) => f(x, t, 0), xs, tt, PAINT); aero.surf((x, t) => f(x, t, 1), xs, n([0, 0.12, 0.5, 1], tt), PAINT); aero.surf((x, t) => { const p = f(x * 0.965, mix(0.17, 0.87, t), 1); return [p[0], p[1] - 0.0015, p[2]]; }, xs, n([0, 0.33, 0.67, 1], [0, 1]), TRIM); /* carbon under it, framed in paint: under the brakes this is the side that shows */ for (const t of [0, 1]) aero.surf((x, k) => { const a = f(x, t, 0), b = f(x, t, 1); return [a[0], mix(a[1], b[1], k), a[2]]; }, xs, [0, 1], PAINT); for (const x of [-1, 1]) aero.surf((t, k) => { const a = f(x, t, 0), b = f(x, t, 1); return [a[0], mix(a[1], b[1], k), a[2]]; }, tt, [0, 1], PAINT);
      (hi ? stay : aero).mirrorX(() => { (hi ? stay : aero).box(0.34, -0.135, 0.003, 0.018, 0.21, 0.024, TRIM); }); if (hi) m.mirrorX(() => m.box(0.34, height(0.34, 2.17) - 0.045, 2.175, 0.046, 0.016, 0.05, TRIM, { taper: 0.8 })); }
    lamps.head.push([EYE.at[0], EYE.at[1] + 0.005, EYE.at[2] - 0.03]); lamps.halo = 1.6; { const [a, b] = lamps.pipe; lamps.pipe = [a, [-a[0], a[1], a[2]], b, [-b[0], b[1], b[2]]].filter(Boolean).slice(0, 2); }
  },
};

/** a plain star of five: each spoke broad at the hub, drawn out almost to a point at the rim, with one sharp ridge down its middle */
export { star as twin } from './tenrai-side.js';
