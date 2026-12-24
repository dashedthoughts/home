// ALISEO V6, the open one. A short nose, two muscular front wings, a wraparound screen, and nobody's roof: behind the seats a painted hoop runs back as two
// sails that close round a glass engine deck and die away into a tail cut off with one stroke. It brings its own body (marques/shell.js): a net of points for
// the form, and every opening, seam and stripe cut into it along a line of its own. Proportion and mood only; every lamp, lip and vent is our drawing.
import { ss, mix, clamp, plate, plateText } from './tools.js';
import { Skin, round, oval, wall, push, sheet, lay } from './cage.js';
import { cage } from './aliseo-form.js';
import { LIVERIES } from '../../config.js';

const { PI, hypot, abs, max, min, sin, cos, exp } = Math;
const Z0 = -2.283, Z1 = 2.283, ZF = -1.263, ZR = 1.337, RF = 0.34, RR = 0.36, AF = 0.361, AR = 0.381;
/** smooth curve through points, no overshoot */
function curve(p) {
  const n = p.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  m.push(d[0]); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])); m.push(d[n - 2]);
  return (x) => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}
/** the same through points of [x, z], by a number from 0 to 1 */
const curve2 = (P) => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const X = curve(P.map((p, i) => [D[i] / D[P.length - 1], p[0]])), Z = curve(P.map((p, i) => [D[i] / D[P.length - 1], p[1]])); return (t) => [X(t), Z(t)]; };
const lin_ = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
const smax = (a, b, k) => { const h = clamp(0.5 + (a - b) / (2 * k), 0, 1); return mix(b, a, h) + k * h * (1 - h); };

// THE SCREEN, for the body and for the cabin alike: glass wrapped round the front of the seats, in one frame from foot to foot
const cowl = (x) => -1.25 + 0.455 * (abs(x) / 0.73) ** 3;
const W = (a, k) => { const b = abs(a), x0 = 0.735 * a, z0 = cowl(x0) + 0.042, y0 = 0.777 - 0.012 * b * b, x1 = 0.566 * a * (1 - 0.02 * b), z1 = -0.235 + 0.05 * b ** 2.4, y1 = 1.15 - 0.072 * b ** 2.4, h = 0.045 * sin(PI * clamp(k, 0, 1)); return [mix(x0, x1, k) + a * h * 0.5, mix(y0, y1, k) + h * 0.75, mix(z0, z1, k) - h * 0.65 * (1 - 0.6 * b)]; };
export const SCREEN = { at: W, /** the way the frame goes, in the glass's own numbers: up one side, round a corner, over the top and down the other */
  frame(nw, nc, nt) { const ra = 0.15, rk = 0.15, way = []; for (const t of lin_(-0.09, 1 - rk, nw)) way.push([1, t]); for (const t of lin_(0, PI / 2, nc).slice(1)) way.push([1 - ra + ra * cos(t), 1 - rk + rk * sin(t)]); for (const t of lin_(1 - ra, 0, nt).slice(1)) way.push([t, 1]); return [...way, ...way.slice(0, -1).reverse().map(([a, k]) => [-a, k])]; } };

/** the light on the front wing and on the haunch: the way the skin faces is smoothed out from the flank over the shoulder to the foot of the sail, as far as the light can tell, so a lamp lies
 *  broad and calm there and does not run into every fold or close into a ring. The form stays as it is. Where it looks up it may lean out only a little: from the other side it would seem to look away */
const WING = ([x, y, z]) => ss(-1.92, -1.6, z) * (1 - ss(-1.1, -0.7, z)) * ss(0.56, 0.7, y) * ss(0.2, 0.4, x), HIP_ = ([x, y, z]) => ss(0.35, 0.8, z) * (1 - ss(1.7, 2.05, z)) * ss(0.56, 0.76, y) * ss(0.03, 0.09, x - mix(0.588, 0.486, ss(0.7, 1.4, z)) + 0.066 * ss(1.4, 1.75, z));
function* calm(sk, turns) {
  const id = new Map(), P = [], W = [], K = [], num = (p) => { let i = id.get(p); if (i === undefined) { id.set(p, (i = P.length)); P.push(p); W.push(p[2] < 0 ? WING(p) : HIP_(p)); K.push([]); } return i; };
  for (const t of sk.t) { const [a, b, c] = [num(t[0]), num(t[1]), num(t[2])]; if (W[a] + W[b] + W[c] > 0.001) K[a].push(b, c), K[b].push(a, c), K[c].push(a, b); } yield;
  // who takes part, how much, who stands round each one and how near: in flat rows, so it takes no time
  const L = P.map((_, i) => i).filter((i) => W[i] > 0.001), at = [0], who = [], pull = [], low = L.map((i) => { const a = Math.atan2(P[i][4], P[i][3]); return a - mix(1.6, P[i][2] < 0 ? 0.36 : 0.27, ss(0.95, 1.3, a)) * mix(1, P[i][2] < 0 ? 0.65 : 0.8, ss(1.25, 1.52, a)); }), N = new Float64Array(P.length * 3), O = new Float64Array(L.length * 3); P.forEach((p, i) => { for (let d = 0; d < 3; d++) N[i * 3 + d] = p[3 + d]; });
  for (const i of L) { let s = 0; const from = who.length; for (const j of new Set(K[i])) { const l = 1 / max(0.004, hypot(P[i][0] - P[j][0], P[i][1] - P[j][1], P[i][2] - P[j][2])); who.push(j * 3); pull.push(l); s += l; } for (let k = from; k < who.length; k++) pull[k] /= s; at.push(who.length); } yield;
  for (let turn = 0; turn < turns; turn++) {
    for (let i = 0; i < L.length; i++) { let x = 0, y = 0, z = 0; for (let k = at[i]; k < at[i + 1]; k++) { const j = who[k], l = pull[k]; x += N[j] * l; y += N[j + 1] * l; z += N[j + 2] * l; } O[i * 3] = x; O[i * 3 + 1] = y; O[i * 3 + 2] = z; }
    for (let i = 0; i < L.length; i++) { const n = L[i] * 3, w = W[L[i]]; let x = mix(N[n], O[i * 3], w), y = mix(N[n + 1], O[i * 3 + 1], w); const z = mix(N[n + 2], O[i * 3 + 2], w), l = 1 / Math.sqrt(x * x + y * y + z * z); if (Math.atan2(y, x) < low[i]) { const h = Math.sqrt(x * x + y * y); x = cos(low[i]) * h; y = sin(low[i]) * h; } N[n] = x * l; N[n + 1] = y * l; N[n + 2] = z * l; }
  }
  for (const i of L) for (let d = 0; d < 3; d++) P[i][3 + d] = N[i * 3 + d];
}

export const aliseo = {
  L: Z1 - Z0, wr: RF, wrR: RR, zf: ZF, zr: ZR, tw: 0.25, twR: 0.31, arch: AF, archR: AR, sill: 0.12, poke: [0, 0], style: 'marque', wheel: 'twist', wing: { at: [0, 0.91, 2.18], rise: 0.07, tilt: [-0.14, -0.36] },
  hw: [[Z0, 0.5], [-1.9, 0.86], [-1.25, 0.955], [0, 0.893], [1.3, 0.982], [2.1, 0.9], [Z1, 0.8]], ys: [[Z0, 0.48], [-1.25, 0.77], [0, 0.752], [1.25, 0.858], [Z1, 0.892]], roof: [[-1.08, 0.8], [-0.2, 1.165], [0.3, 1.18], [0.5, 1.128], [1.7, 0.92]],
  seat: { eye: [0.36, 0.95, 0.27], tip: 0.11, base: [0.735, -1.0], head: [1.135, -0.2], wb: 0.74, wt: 0.58, wheel: [0.36, 0.616, -0.17], tilt: 0.42, rim: 0.18, dy: -0.025, style: 'gt', cut: -0.7, roof: 1, sq: 0.4, hood: 0.97, shy: true },
  hue: ['#ffb46a', 0.04, 0.1, 0, 2.2], // the warm rim of its big lens
  opts: { drl: '#e0f3e4', head: '#f6fbee', rim: '#a7adb6', caliper: '#a80f18', bend: 1 }, tint: Object.fromEntries(LIVERIES.map((l) => [l.name, l.name === 'ROSSO' ? '#9cc0dc' : l.body])), // silver wheels. The pale nose and the two stripes belong to the red; in every other paint the car is one plain colour
  *own(c) {
    const { THREE, m, g, aero, stay, q, hi, mid: some, driver, lin, lamps, shut } = c, { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, RIM, CLOTH, CALIPER, BLUE, RED } = c, fine = q > 0.9; yield;
    const far = (n, k) => (hi ? n : k), V = (p) => new THREE.Vector3(...p);
    const sk = yield* Skin.make(...cage(), hi ? 2 : 1, fine ? 0.997 : hi ? 0.99 : 0.93), half = [], pane = [], ZY = [2, 1], XY = [0, 1], XZ = [0, 2];
    if (hi) yield* calm(sk, 70);
    const over_ = (x, z) => { const p = sk.at(1, 1, abs(x), z, 0.1) || [abs(x), 0.8, z, 0, 1, 0]; return x < 0 ? [-p[0], p[1], p[2], -p[3], p[4], p[5]] : p; }, top = (x, z) => over_(x, z)[1], side = (z, y) => sk.at(0, 1, y, z, 0.1) || [0.9, y, z, 1, 0, 0], noseZ = (x, y) => sk.at(2, -1, abs(x), y, 0.1)?.[2] ?? -2, tailZ = (x, y) => sk.at(2, 1, abs(x), y, 0.1)?.[2] ?? 2.1;
    const move = (T, f, slot) => { const M = new Map(), k = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...f(p), p[3], p[4], p[5]])); return r; }; return T.map(([a, b, d, s]) => [k(a), k(b), k(d), slot ?? s]); }, sink = (d) => (p) => [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d], along = (x, y, z) => (p) => [p[0] + x, p[1] + y, p[2] + z], R = (pts, n = 6) => round(pts, hi ? n : some ? 2 : 1);
    /** an opening: its edge turns in over a small lip in the paint before it falls into the dark. to = where the wall ends */
    const open = (pts, ax, may, lip, to, slot = RUBBER, keep = null) => { let { out, rim } = sk.cut(pts, ax, may); if (keep) rim = rim.filter(([p, q]) => keep((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2)); if (hi && lip) { half.push(...wall(rim, lip)); half.push(...wall(push(rim, lip), to, slot)); } else half.push(...wall(rim, to, slot)); return out; };
    /** a panel gap: a fine dark line that lies on the skin along a path. w = the axis it is pushed onto */
    const line = (pts, w, sg, wd = 0.0021, slot = RUBBER) => { const L = pts.length, P = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(L - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-1, 1].map((s) => { const o = sk.at(w, sg, p[0] - ((b[1] - a[1]) / l) * wd * s, p[1] + ((b[0] - a[0]) / l) * wd * s); return o && [o[0] + o[3] * 0.0017, o[1] + o[4] * 0.0017, o[2] + o[5] * 0.0017, o[3], o[4], o[5]]; }); }); for (let i = 0; i < L - 1; i++) { const [a, b] = P[i], [d, e] = P[i + 1]; if (a && b && d && e) half.push([a, b, e, slot], [a, e, d, slot]); } };
    const bend = (pts, k = 8) => { const o = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, p0 = pts[max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[min(pts.length - 1, i + 2)]; o.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3))); } o.push(pts[pts.length - 1]); return o; };
    const NOSE = (x, y, z) => z < -1.6, DECK = (x, y, z) => z > 0.4 && y > 0.7, REAR = (x, y, z, t) => z > 1.9 && (t[0][5] + t[1][5] + t[2][5] > 0.6 || y < 0.8);

    // ---------------------------------------------------------------- PAINT, sawn into the skin, so an edge of colour is as sharp as an edge of metal
    // The nose is one pale panel from the lip of the grille to the lamps; it runs back up the bonnet, narrows in one sweep, and goes on as two stripes to the screen. A red line parts it.
    const S1 = 0.108, S0 = 0.0125;
    sk.cut([[-0.2, 0.42], [0.2, 0.424], [0.4, 0.437], [0.645, 0.472], [0.66, 0.6], [0.5, 0.86], [-0.2, 0.86]], XY, (x, y, z) => z < -0.85, STRIPE);
    sk.cut([...bend([[0.546, -2.013], [0.4, -1.972], [0.29, -1.925], [0.21, -1.868], [0.158, -1.795], [0.126, -1.7], [0.111, -1.58], [S1, -1.42]], hi ? 5 : some ? 2 : 1), [S1, -0.8], [1, -0.8], [1, -1.7]], XZ, (x, y, z) => z < -0.7 && y > 0.45, PAINT);
    sk.cut([[-0.2, -2.075], [S0, -2.075], [S0, -0.8], [-0.2, -0.8]], XZ, (x, y, z) => z < -0.7 && y > 0.45, PAINT);
    sk.cut(R([[-0.2, 0.184], [0.32, 0.184, 0.2], [0.63, 0.194, 0.15], [0.8, 0.25, 0.06], [0.822, 0.31, 0.05], [0.755, 0.374, 0.06], [0.6, 0.3775], [-0.2, 0.3775]]), XY, NOSE, STRIPE); // the lower lip, and round the end of the grille
    sk.cut([[-0.2, 0.25], [0.405, 0.25], [0.292, 0.345], [-0.2, 0.345]], XY, NOSE, PAINT); // a red bar behind it in the middle
    for (const [a, b] of [[0.52, 1.02], [1.9, 2.24]]) { sk.cut([[-0.2, a], [0.142, a], [0.142, b], [-0.2, b]], XZ, DECK, STRIPE); sk.cut([[-0.2, a], [0.0145, a], [0.0145, b], [-0.2, b]], XZ, DECK, PAINT); }
    sk.cut([[-0.2, 0.3], [0.2, 0.3], [0.2, 0.834], [-0.2, 0.834]], XY, (x, y, z) => z > 2, PAINT); // they end at the lip
    if (some) sk.cut([[-2.4, 0.1], [-1.99, 0.1], [-1.45, 0.262], [-1.45, 0.1]].slice(1), ZY, (x, y, z) => x > 0.4 && z < -1.4, TRIM); // the black heel ahead of the wheel
    yield;

    // ---------------------------------------------------------------- SEAMS: bonnet, door, the panel at the foot of the sail
    if (hi) {
      line([...lin(0, 0.541, 29).map((x) => [x, -2.083 + 0.267 * x * x]), ], 1, 1); line(bend([[0.868, -1.604], [0.9, -1.45], [0.89, -1.28], [0.845, -1.1], [0.79, -0.93], [0.742, -0.8]], 9), 1, 1);
      line(bend([[0.18, -0.84], [0.4, -0.85], [0.56, -0.83], [0.68, -0.78], [0.76, -0.735]], 9), 0, 1); line(bend([[0.17, 0.52], [0.35, 0.56], [0.5, 0.56], [0.62, 0.5], [0.75, 0.42], [0.85, 0.375]], 9), 0, 1);
      line(bend([[0.735, 0.42], [0.73, 0.55], [0.722, 0.75], [0.69, 0.95], [0.64, 1.15], [0.575, 1.35], [0.52, 1.47]], 8), 1, 1);
    }

    // ---------------------------------------------------------------- THE OPENINGS
    for (const [z, r, A] of [[ZF, RF, AF], [ZR, RR, AR]]) { const { rim } = sk.cut(oval(z, r, A, A, 0, hi ? 60 : some ? 26 : 16), ZY, (x) => x > 0.45), lip = (p) => [p[0] - 0.012, p[1], p[2]]; const low = ([p, q]) => (p[2] + q[2]) / 2 > ZR + 0.2 && (p[1] + q[1]) / 2 < 0.335; half.push(...wall(rim.filter(low), lip, TRIM), ...wall(rim.filter((e) => !low(e)), lip, PAINT, (p) => [0.7, (r - p[1]) / A * 0.7, (z - p[2]) / A * 0.7]), ...wall(push(rim, lip), (p) => [0.59, p[1], p[2]], RUBBER)); }
    { // THE CABIN: from the foot of the screen to the hoop, its edge rolled in
      const { rim } = sk.cut(round([[-0.3, cowl(0) - 0.004], ...lin(0, 0.66, hi ? 12 : 5).map((x) => [x, cowl(x) - 0.004]), [0.724, -0.77], [0.724, 0.3, hi ? 0.14 : 0.1], [0.6, 0.47, hi ? 0.1 : 0.08], [-0.3, 0.47]], hi ? 8 : 2), XZ, (x, y, z) => y > 0.62), lip = (p, q) => [p[0] - 0.012, p[1] - 0.011, p[2] + (p[2] > 0.3 ? 0.014 : 0)];
      half.push(...wall(rim, lip), ...wall(push(rim, lip), (p) => [p[0] - 0.02, p[1] - 0.06, p[2] + (p[2] > 0.3 ? 0.05 : 0)], TRIM)); }
    yield;
    // THE FACE: a wide low mouth, thin in the middle over the red bar, deep at the sides; a slot under the bar
    const POD = R([[0.3, 0.33], [0.335, 0.3775], [0.69, 0.377, 0.04], [0.768, 0.3, 0.05], [0.66, 0.226, 0.07], [0.41, 0.25, 0.06]]), BAR = [[-0.2, 0.341], [0.36, 0.341], [0.36, 0.3775], [-0.2, 0.3775]], inPod = (x) => x > 0.327;
    const lipN = (p) => [p[0] - 0.12 * max(0, p[3]) * 0.1, p[1], p[2] + 0.012], deepN = (p) => [p[0] - 0.12 * max(0, p[0] - 0.4), p[1], p[2] + 0.16];
    { const a = open(BAR, XY, NOSE, null, deepN, RUBBER, (x) => !inPod(x)), b = open(POD, XY, NOSE, lipN, deepN, RUBBER, (x, y) => !(x < 0.345 && y > 0.338)); half.push(...move([...a, ...b], (p) => { const q = deepN(p); return [q[0], q[1], q[2] - 0.004]; }, RUBBER)); }
    if (some) { const o = open(R([[-0.2, 0.208], [0.13, 0.208, 0.015], [0.21, 0.248, 0.02], [-0.2, 0.248]]), XY, NOSE, null, along(0, 0, 0.09)); half.push(...move(o, along(0, 0, 0.085), RUBBER)); }
    // THE LAMP: drawn back along the wing, a point at each end
    const LAMP = R([[0.538, -2.01, 0.01], [0.7, -1.812, 0.2], [0.868, -1.6, 0.012], [0.822, -1.782, 0.1], [0.634, -1.984, 0.03]]);
    { const { out, rim } = sk.cut(LAMP, XZ, (x, y, z) => z < -1.4 && y > 0.4); half.push(...wall(rim, sink(0.03), RUBBER), ...move(out, sink(0.028), RUBBER)); if (hi) pane.push(...move(out, sink(0.0015), LENS)); }
    // THE HIP: air for the engine through a tall dark oval in the shoulder
    const HIP = bend([[0.553, 0.876], [0.599, 0.858], [0.614, 0.808], [0.594, 0.728], [0.546, 0.655], [0.487, 0.627], [0.434, 0.642], [0.421, 0.696], [0.45, 0.773], [0.502, 0.844], [0.553, 0.876]], hi ? 4 : some ? 2 : 1).slice(0, -1), hipIn = (d) => (p) => [min(p[0], 0.9) - d, p[1] - d * 0.1, p[2] + d * 0.5];
    { const o = open(HIP, ZY, (x, y, z) => x > 0.6, null, hipIn(0.14)); half.push(...move(o, hipIn(0.13), RUBBER)); }
    yield;
    // THE DECK: a dark shield between the sails, broad at its back corners, where the heat gets out, and the glass over the engine in it
    const PANE = R([[-0.2, 0.98], [0.36, 0.98, 0.05], [0.44, 1.12, 0.12], [0.38, 1.5, 0.2], [0.3, 1.76, 0.06], [-0.2, 1.79]]); sk.cut(R([[-0.2, 0.955], [0.375, 0.955, 0.05], [0.462, 1.12, 0.12], [0.44, 1.5, 0.3], [0.405, 1.79, 0.07], [-0.2, 1.822]]), XZ, DECK, TRIM);
    { const { out, rim } = sk.cut(PANE, XZ, DECK); half.push(...wall(rim, along(0, -0.03, 0), TRIM)); (hi ? pane : half).push(...move(out, along(0, -0.006, 0), LENS)); }
    // THE TAIL: under the lip one thin dark slit from corner to corner, below it a wide low grille, and black from there down
    const BAND = R([[-0.2, 0.772], [0.5, 0.768], [0.73, 0.752, 0.04], [0.787, 0.773, 0.03], [0.73, 0.8, 0.04], [0.5, 0.816], [-0.2, 0.822]]), GRILLE = R([[-0.2, 0.53], [0.47, 0.538, 0.2], [0.71, 0.602, 0.1], [0.768, 0.655, 0.025], [0.725, 0.676, 0.03], [0.46, 0.652, 0.2], [-0.2, 0.645]]), UNDER = [[-0.2, 0.2], [0.98, 0.2], [0.98, 0.33], [0.74, 0.45], [0.5, 0.494], [-0.2, 0.498]];
    { const o = open(BAND, XY, REAR, null, along(0, 0, -0.045)); half.push(...move(o, along(0, 0, -0.04), RUBBER)); }
    { const o = open(GRILLE, XY, REAR, along(0, 0, -0.012), along(0, 0, -0.1)); half.push(...move(o, along(0, 0, -0.095), RUBBER)); }
    { const { out, rim } = sk.cut(UNDER, XY, (x, y, z) => z > 1.3); half.push(...wall(rim, along(0, 0, -0.03), RUBBER), ...move(out, (p) => [p[0] - 0.012, p[1], p[2] - 0.03], TRIM)); }
    yield; lay(m, sk.t); lay(m, half.splice(0)); lay(g, pane.splice(0)); yield;

    // ---------------------------------------------------------------- UNDER IT: arches closed at the back, the floor, a splitter and the blades of the sill
    m.mirrorX(() => {
      for (const [z, r, A] of [[ZF, RF, AF], [ZR, RR, AR]]) m.surf((a, k) => { const t = clamp(a, 0, PI), low = a < 0 || a > PI; return [0.591, mix(r, low ? 0.128 : r + sin(t) * (A + 0.01), low ? 1 : k), z + cos(t) * (A + 0.01) * (low ? 1 : k)]; }, [-0.01, ...lin(0, PI, far(15, 8)), PI + 0.01], [0, 1], RUBBER);
      m.surf((z, k) => { const near_ = min(abs(z - ZF) / AF, abs(z - ZR) / AR); return [k * (near_ < 1.005 ? 0.592 : max(0.4, side(z, z > 1.6 ? 0.36 : 0.18)[0] - 0.05)), z > 1.7 ? 0.31 : 0.128, z]; }, [-2.0, -1.8, ZF - AF - 0.012, ZF - AF, ZF + AF, ZF + AF + 0.012, 0, ZR - AR - 0.012, ZR - AR, ZR + AR, ZR + AR + 0.012, 1.95, 2.05], [0, 1], RUBBER);
      // THE SPLITTER: a thin blade under the chin, from the middle round to the black corner ahead of the wheel, and there it dies into the bumper
      const way = [...lin(0, 0.6, far(13, 5)).map((x) => [x, noseZ(x, 0.16)]), ...lin(-1.93, -1.63, far(7, 3)).map((z) => [side(z, 0.16)[0], z])], nw = way.length, sp = way.map(([x, z], i) => { const a = way[max(0, i - 1)], b = way[min(nw - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, e = ss(nw - 1, nw - far(7, 3), i), o = 0.04 * e - 0.02, y = 0.132; return [[-0.03, y + 0.036], [o, y + 0.01], [o + 0.002, y + 0.005], [o - 0.003, y], [-0.14, y]].map(([d, h]) => [x + nx * d, h, z + nz * d]); });
      half.push(...sheet(sp, RUBBER, [0, 1, -1])); lay(m, half.splice(0), false);
      // THE BLADE of the sill: thin at the front wheel, steadily broader, rising a little as it goes, and closed in one stroke before the rear one. Under it the car is black
      const z0 = ZF + AF + 0.012, z1 = ZR - AR - 0.012, Zs = lin(z0, z1, far(22, 8)), fl = (z) => side(z, 0.18); m.surf((z, k) => { const p = fl(z), i = Math.round(k); return [[p[0] - 0.003, 0.185, z], [p[0] - 0.012, 0.128, z], [p[0] - 0.05, 0.106, z], [0.6, 0.106, z]][clamp(i, 0, 3)]; }, Zs, [0, 1, 2, 3], RUBBER);
      const ze = 0.9, B = (z, k) => { const t = clamp((z - z0) / (ze - z0), 0, 1), tip = clamp((t - 0.72) / 0.28, 0, 1), w = mix(0.034, 0.088, min(1, t / 0.8)) * (1 - 0.95 * tip ** 1.6), yi = 0.162 + 0.084 * t ** 1.4, p = side(z, max(yi, 0.2)), xi = p[0] - 0.01 + 0.012 * t, xo = xi + w * 0.7, yo = yi - w * 0.7; return [[xi, yi, z], [mix(xi, xo, 0.5), mix(yi, yo, 0.5) + 0.005, z], [xo, yo, z], [xo - 0.001, yo - 0.007, z], [mix(xi, xo, 0.5), mix(yi, yo, 0.5) - 0.007, z], [xi, yi - 0.008, z], [xi, yi, z]][k]; };
      const zb = [...lin(z0, 0.55, far(11, 5)), ...lin(0.55, ze, far(11, 5)).slice(1)]; for (const [a, b, sl] of [[0, 2, RIM + 0.07], [2, 3, RIM + 0.02], [3, 5, TRIM], [5, 6, RIM + 0.07]]) m.surf((z, k) => B(z, clamp(Math.round(k), 0, 6)), zb, lin(a, b, b - a + 1), sl);
      if (hi) for (const z of [0.3, 0.5, 0.7]) { const e = B(z, 0), f = side(z, 0.2); m.box((e[0] + f[0]) / 2 - 0.012, e[1] - 0.02, z, 0.05, 0.012, 0.05, TRIM); } // what carries it
      // THE DIFFUSER: the floor climbs to the bumper between two walls, four fins in it
      const ramp = (z) => mix(0.128, 0.372, ss(1.7, 2.3, z) * 0.92 + 0.08 * ((z - 1.7) / 0.5)), zt = (x) => 2.15 - 0.09 * abs(x / 0.75) ** 2.4; m.surf((x, t) => { const z = mix(1.72, zt(x), t); return [x, ramp(z), z]; }, lin(0, 0.735, far(7, 3)), lin(0, 1, far(8, 4)), RUBBER);
      m.surf((t, k) => { const z = mix(1.72, zt(0.735), t); return [0.735 + 0.02 * k, mix(ramp(z), 0.42, k), z]; }, lin(0, 1, far(8, 4)), [0, 1], RUBBER); m.surf((x, k) => [x, mix(0.355, 0.42, k), zt(x) + 0.001 - 0.002 * k], lin(0, 0.75, far(9, 4)), [0, 1], TRIM);
      { const zz = lin(1.78, 2.125, far(7, 4)); for (const x of [0.2, 0.47]) plate(c, m, x, [...zz.map((z) => [z, ramp(z) - 0.075 * ss(1.78, 2.05, z)]), [2.14, 0.3], [2.14, 0.37], ...zz.slice(1).reverse().map((z) => [z - 0.01, ramp(z) + 0.01])], 0.009, TRIM); }
    });
    yield;

    // ---------------------------------------------------------------- THE SCREEN: glass wrapped round the front of the cabin, in one frame from foot to foot
    const N = (a, k) => { const e = 1e-3, p = V(W(a, k)); return V(W(a + e, k)).sub(p).cross(V(W(a, k + e)).sub(p)).normalize().negate(); };
    g.surf(W, lin(-1.0, 1.0, far(25, 9)), lin(-0.02, 1.0, far(11, 5)), LENS);
    const all = SCREEN.frame(far(13, 5), far(8, 4), far(9, 4));
    const bar = all.map(([a, k], i) => { const p = V(W(a, k)), u = V(W(...all[max(0, i - 1)])), v = V(W(...all[min(all.length - 1, i + 1)])), t = v.sub(u).normalize(), n = N(a, k); if (n.y < 0) n.negate(); const o = new THREE.Vector3().crossVectors(t, n).normalize(); if (o.dot(new THREE.Vector3(a, k > 0.8 ? 1 : 0, k > 0.8 ? 0.6 : 0)) < 0) o.negate(); return { p, n, o }; });
    const strip = (pts, s) => { for (let j = 0; j < pts.length - 1; j++) m.surf((i, t) => { const n0 = clamp(Math.floor(i), 0, bar.length - 2), f = i - n0, at = (q_) => { const b = bar[q_], u = mix(pts[j][0], pts[j + 1][0], t), v = mix(pts[j][1], pts[j + 1][1], t); return [b.p.x + b.o.x * u + b.n.x * v, b.p.y + b.o.y * u + b.n.y * v, b.p.z + b.o.z * u + b.n.z * v]; }, A = at(n0), E = at(n0 + 1); return A.map((v, d) => mix(v, E[d], f)); }, bar.map((_, i) => i), [0, 1], s); };
    strip([[-0.004, 0.006], [0.008, 0.013], [0.028, 0.013], [0.041, 0.002]], PAINT); strip([[0.041, 0.002], [0.042, -0.018], [0.026, -0.034], [-0.012, -0.03], [-0.02, -0.006]], TRIM); strip([[-0.034, 0.003], [-0.004, 0.006]], TRIM);
    m.surf((x, t) => { const z = cowl(x) + 0.052 * t; return [x, 0.742 + 0.02 * t, z - 0.004]; }, lin(-0.72, 0.72, far(23, 9)), [0, 1], RUBBER); // the trough where the wipers lie
    if (some) m.surf((x, t) => [x, mix(0.757, 0.738, t), mix(cowl(x) + 0.046, max(-0.94, cowl(x) + 0.07), t)], lin(-0.71, 0.71, far(15, 7)), [0, 1], CLOTH); // and black from there to the dashboard
    if (hi) for (const [a0, a1, k1] of [[0.62, -0.12, 0.055], [-0.1, -0.72, 0.075]]) { m.tube(lin(0, 1, 6).map((t) => { const p = W(mix(a0, a1, t), 0.02 + k1 * sin(t * 2.2)), n = N(mix(a0, a1, t), 0.05); return [p[0] + n.x * 0.012, p[1] + abs(n.y) * 0.012, p[2] - abs(n.z) * 0.012, 0.005, 0.007]; }), RUBBER, 9, 5); }
    m.mirrorX(() => { // the little fixed window in the corner of the door, and the mirror in front of it
      const T3 = [[-0.7, 0.765], [-0.4, 0.755], [-0.4, 0.96]]; m.surf((u, v) => { const z = mix(T3[0][0], T3[1][0], u), y = mix(mix(T3[0][1], T3[1][1], u), mix(0.8, T3[2][1], u), v); return [0.734 - (y - 0.77) * 0.34, y, z]; }, lin(0, 1, 4), [0, 1], LENS); m.surf((v, k) => [0.736 - v * 0.066 + 0.004 * k, 0.755 + 0.204 * v, -0.408 + 0.016 * k], [0, 1], [0, 1], TRIM);
      const z = -0.545, X = 0.962, Y = 0.826; m.tube([[0.85, 0.704, z - 0.03, 0.018, 0.045], [0.872, 0.738, z - 0.02, 0.014, 0.036], [0.898, 0.779, z - 0.005, 0.02, 0.034], [0.918, 0.796, z, 0.03, 0.02]], TRIM, far(9, 4), far(9, 5));
      const shell = (rx, ry, dz) => [[X, Y, z - 0.115 + dz, 0.02, 0.01], [X, Y, z - 0.085 + dz, 0.07 * rx, 0.03 * ry], [X, Y, z - 0.04 + dz, 0.108 * rx, 0.046 * ry], [X, Y, z + 0.02 + dz, 0.122 * rx, 0.052 * ry], [X, Y, z + 0.028 + dz, 0.11 * rx, 0.046 * ry]]; m.tube(shell(1, 1, 0), PAINT, far(13, 6), far(20, 9), 0.82); m.tube([[X, Y, z + 0.0292, 0.104, 0.041], [X, Y, z + 0.0296, 0.003, 0.003]], LENS, 2, far(20, 9), 0.82); m.box(X - 0.01, Y - 0.05, z - 0.03, 0.17, 0.012, 0.11, TRIM);
    });
    yield;

    // ---------------------------------------------------------------- THE CABIN, open to the sky: black and red leather
    if (some) {
      const nx = far(9, 5); m.surf((z, x) => [x * 0.7, 0.24, z], [-0.75, 0.56], [-1, 1], CLOTH);
      m.surf((x, t) => [x, mix(0.24, top(x, 0.565) - 0.014, t), 0.585 - 0.02 * t], lin(-0.74, 0.74, far(25, 9)), [0, 0.6, 1], CLOTH); // the wall behind
      m.surf((x, t) => { const p = [[0.772, -1.02], [0.8, -0.8], [0.802, -0.58], [0.785, -0.49], [0.73, -0.45], [0.62, -0.52], [0.42, -0.7]], i = clamp(Math.floor(t), 0, 5), f = t - i, hump = 0.03 * exp(-(((x - 0.36) / 0.17) ** 2)) * ss(0.5, 2.5, t) * (1 - ss(4, 5, t)); return [x * 0.93 * (1 - 0.32 * (1 - ss(0, 1.6, t))), mix(p[i][0], p[i + 1][0], f) + hump, mix(p[i][1], p[i + 1][1], f)]; }, lin(-0.76, 0.76, far(17, 7)), [0, 1, 2, 3, 4, 5, 6], CLOTH);
      m.box(0, 0.44, 0.0, 0.13, 0.26, 1.1, CLOTH); m.box(0, 0.575, -0.05, 0.09, 0.012, 0.6, METAL);
      m.mirrorX(() => { m.surf((z, t) => [mix(0.712, 0.69, ss(0, 0.4, t)), mix(0.74, 0.26, t), z], [-0.75, -0.2, 0.3, 0.56], [0, 0.35, 0.36, 1], CLOTH); m.surf((z, t) => [0.688, mix(0.67, 0.55, t), z], [-0.5, 0.45], [0, 1], CALIPER); });
      m.geo(new THREE.TorusGeometry(0.17, 0.016, 7, far(26, 14)).rotateX(-0.42).translate(0.36, 0.735, -0.27), CLOTH); m.box(0.36, 0.735, -0.27, 0.3, 0.03, 0.02, TRIM, { rx: -0.42 }); m.ball(0.36, 0.735, -0.27, 0.05, 0.05, 0.03, TRIM, 10, 6);
      for (const x of [-0.36, 0.36]) { // a seat: black leather, a softer heart between two bolsters with a fine thread either side, a slim head rest that stands free with the same thread down its middle, and the fairing behind it
        const body = (w, l, s, d) => m.tube([[x, 0.36, -0.08, w, 0.05], [x, 0.4, 0.06, w, d], [x, 0.39, 0.24, w, d], [x, 0.5, 0.35, w, d * 0.9], [x, 0.68, 0.41, w * 0.97, d * 0.8], [x, 0.84, 0.455, w * 0.86, d * 0.7], [x, 0.885, 0.468, w * 0.6, d * 0.4]].map(([a, y, z, u, v], i) => [a, y + (i < 3 ? l : l * 0.3), z - (i < 3 ? 0 : l), u, v]), s, far(16, 9), far(14, 8), 0.7);
        body(0.225, 0, CLOTH, 0.075); body(0.1, 0.008, CLOTH + 0.332, 0.072); if (hi) for (const e of [-1, 1]) m.tube([[x + e * 0.104, 0.487, 0.1, 0.003, 0.004], [x + e * 0.104, 0.482, 0.22, 0.003, 0.004], [x + e * 0.104, 0.6, 0.312, 0.003, 0.004], [x + e * 0.1, 0.76, 0.372, 0.003, 0.004], [x + e * 0.088, 0.86, 0.41, 0.003, 0.004]], STRIPE, 12, 4);
        m.tube([[x, 0.89, 0.462, 0.07, 0.02], [x, 0.92, 0.462, 0.1, 0.034], [x, 1.0, 0.475, 0.108, 0.036], [x, 1.05, 0.49, 0.085, 0.03], [x, 1.066, 0.496, 0.03, 0.012]], CLOTH, far(12, 7), far(14, 8), 0.75);
      }
      if (driver) { const x = 0.36; m.tube([[x, 0.5, 0.24, 0.17, 0.11], [x, 0.7, 0.32, 0.215, 0.115], [x, 0.8, 0.345, 0.15, 0.09], [x, 0.85, 0.345, 0.07, 0.07]], CLOTH, far(10, 6), far(12, 8)); m.ball(x, 0.958, 0.33, 0.122, 0.132, 0.148, RIM, far(20, 12), far(14, 9)); m.ball(x, 0.963, 0.292, 0.112, 0.066, 0.13, LENS, far(16, 12), 8); m.surf((t, k) => { const a = mix(-0.35, 2.5, t), r = 0.1345; return [x + (k - 0.5) * 0.05, 0.958 + sin(a) * r, 0.33 - cos(a) * r * 1.12]; }, lin(0.24, 1, far(12, 6)), [0, 1], STRIPE);
        for (const s of [-1, 1]) { m.tube([[x + s * 0.18, 0.77, 0.325, 0.055, 0.055], [x + s * 0.25, 0.65, 0.2, 0.05, 0.05], [x + s * 0.235, 0.645, 0.02, 0.043, 0.043], [x + s * 0.17, 0.735, -0.2, 0.036, 0.036]], CLOTH, far(12, 6), far(10, 6)); m.ball(x + s * 0.165, 0.748, -0.245, 0.034, 0.045, 0.045, RUBBER, 10, 7); } }
    }
    if (!some) { m.surf((x, z) => [x * 0.72, 0.6, z], [-1, 1], [-1.02, 0.6], CLOTH); m.surf((x, t) => [x, mix(0.6, top(x, 0.565) - 0.02, t), 0.575], lin(-0.7, 0.7, 7), [0, 1], CLOTH); if (driver) { m.ball(0.36, 0.958, 0.33, 0.122, 0.132, 0.148, RIM, 8, 5); m.ball(0.36, 0.72, 0.36, 0.21, 0.16, 0.12, CLOTH, 7, 4); } } // far away: a dark tub and somebody in it
    yield;

    // ---------------------------------------------------------------- THE ENGINE under its glass: a wide V, two red covers, one silver plenum
    if (hi) {
      m.surf((x, z) => [x, 0.6, z], [-0.37, 0.37], [1.08, 1.72], RUBBER); for (const [x0, z0, x1, z1] of [[-0.36, 1.1, 0.36, 1.1], [-0.15, 1.7, 0.15, 1.7]]) m.surf((x, y) => [x, y, z0 + 0 * z1], [x0, x1], [0.58, top(x1, z0) - 0.035], RUBBER);
      m.mirrorX(() => { m.surf((z, t) => { const x = mix(0.36, 0.15, ss(1.35, 1.72, z)); return [x, mix(0.58, top(x, z) - 0.03, t), z]; }, lin(1.08, 1.7, 8), [0, 1], RUBBER); m.box(0.17, 0.745, 1.36, 0.13, 0.05, 0.4, CALIPER, { rz: -0.35 }); for (let k = 0; k < 3; k++) { m.box(0.165, 0.777, 1.24 + k * 0.12, 0.1, 0.014, 0.05, METAL, { rz: -0.35 }); m.tube([[0.05, 0.803, 1.24 + k * 0.12, 0.024, 0.024], [0.1, 0.81, 1.24 + k * 0.12, 0.024, 0.024], [0.15, 0.755, 1.24 + k * 0.12, 0.024, 0.024]], RIM, 6, 8); } });
      m.tube([[0, 0.802, 1.16, 0.045, 0.034], [0, 0.803, 1.36, 0.06, 0.04], [0, 0.795, 1.55, 0.045, 0.034]], METAL, 8, 12);
    }

    // ---------------------------------------------------------------- MESH in the mouth, the hip and the tail
    if (fine) {
      const lace = (in_, at, [u0, u1, v0, v1], du, dv, wd, s) => { const n = 72, L = hypot(du, dv), k_ = du / dv, run = (v1 - v0) * k_; for (const d of [-1, 1]) for (let k = Math.floor((u0 - run) / du); k * du < u1 + run; k++) { const pt = (t) => [k * du + d * t * (v1 - v0) * k_, v0 + t * (v1 - v0)], f = (t) => in_(...pt(t)), edge = (a, b) => { for (let q_ = 0; q_ < 9; q_++) { const h = (a + b) / 2; if (f(h) < 0 === f(a) < 0) a = h; else b = h; } return (a + b) / 2; };
        let from = f(0) < 0 ? 0 : null; for (let i = 1; i <= n; i++) { const now = f(i / n) < 0; if (now && from == null) from = edge((i - 1) / n, i / n); if (from != null && (!now || i === n)) { const f0 = from, to = now ? 1 : edge((i - 1) / n, i / n); from = null; const len = (to - f0) * (v1 - v0) * L / dv; if (len > 0.004) m.surf((t, e) => { const [a, b] = pt(mix(f0, to, t)); return at(a + (e - 0.5) * wd * L / dv, b); }, lin(0, 1, 1 + Math.max(1, Math.ceil(len / 0.07))), [0, 1], s); } } } };
      const inside = (P) => { const A = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? -1 : 1; return (x, y) => { let d = -9; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], l = hypot(q[0] - p[0], q[1] - p[1]); if (l > 1e-6) d = max(d, (((q[1] - p[1]) * (x - p[0]) - (q[0] - p[0]) * (y - p[1])) / l) * A); } return d; }; }, pod = inside(POD), bar_ = inside(BAR), gr = inside(GRILLE), hp = inside(HIP);
      lace((x, y) => min(pod(abs(x), y), bar_(abs(x), y)), (x, y) => { const p = sk.at(2, -1, abs(x), y, 0.1); return [x - Math.sign(x) * 0.0, y, p[2] + 0.034]; }, [-0.79, 0.79, 0.205, 0.38], 0.034, 0.021, 0.0042, METAL); yield;
      lace((x, y) => (abs(x) < 0.2 ? 1 : gr(abs(x), y)), (x, y) => [x, y, tailZ(x, y) - 0.03], [-0.79, 0.79, 0.52, 0.69], 0.034, 0.021, 0.004, TRIM);
      m.mirrorX(() => lace(hp, (z, y) => hipIn(0.045)(side(z, y)), [0.37, 0.67, 0.61, 0.89], 0.026, 0.017, 0.0036, TRIM));
    }
    yield;

    // ---------------------------------------------------------------- IN THE LAMP: one bar of light along its inner edge, which ends in a point at the nose, and behind it dark glass with three small lenses in a row
    m.mirrorX(() => { const at_ = (x, z, d) => { const p = over_(x, z); return [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d]; }, strip = (A, B, d, s, n) => { const f = (P, t) => { const v = t * (P.length - 1), i = clamp(Math.floor(v), 0, P.length - 2); return [0, 1].map((k) => mix(P[i][k], P[i + 1][k], v - i)); }; m.surf((t, k) => { const a = f(A, t), b = f(B, t); return at_(mix(a[0], b[0], k), mix(a[1], b[1], k), d + (k > 0.2 && k < 0.8 ? -0.003 : 0)); }, lin(0, 1, n), hi ? [0, 0.25, 0.75, 1] : [0, 1], s); };
      strip([[0.543, -2.004], [0.62, -1.912], [0.7, -1.815], [0.735, -1.771]], [[0.556, -2.002], [0.648, -1.924], [0.727, -1.835], [0.737, -1.772]], 0.006, HEAD, far(15, 5)); // the bar
      if (some) strip([[0.745, -1.76], [0.8, -1.69], [0.855, -1.618]], [[0.747, -1.763], [0.803, -1.693], [0.856, -1.619]], 0.006, DRL, far(9, 3)); // and a hair line that goes on from it to the tip
      if (some) for (const [x, z, l, w, s] of [[0.66, -1.936, 0.062, 0.017, HEAD], [0.73, -1.85, 0.058, 0.0155, HEAD], [0.793, -1.762, 0.048, 0.013, DRL]]) { // a lens: a dark glass in a thin metal edge with one slit of light along its top
        const u = [0.6, 0.8], v = [0.8, -0.6], q_ = (a, b, d) => at_(x + u[0] * a * l * 0.5 + v[0] * b * w * 0.5, z + u[1] * a * l * 0.5 + v[1] * b * w * 0.5, d), slab_ = (k, d, e, sl, kb = k, b0 = 0) => m.surf((a, b) => { const A = clamp(a, -1, 1), B = clamp(b, -1, 1), n = max(abs(a), abs(b)); return q_(A * k, b0 + B * kb, n > 1.01 ? d + e : d); }, [-1.02, -1, 0, 1, 1.02], [-1.02, -1, 1, 1.02], sl);
        slab_(1.06, 0.016, 0.01, METAL); slab_(0.99, 0.0145, 0.004, LENS, 0.9); slab_(0.88, 0.012, 0.004, s, 0.27, 0.42); }
      lamps.head.push([0.7, 0.53, -1.93]); });
    yield;

    // ---------------------------------------------------------------- THE TAIL
    { const z = 2.2, y = 0.597, o = (k) => lin(0, 2 * PI, far(33, 13)).map((t) => { const cx = cos(t), sx = sin(t), yy = Math.sign(sx) * abs(sx) ** 0.55, xx = Math.sign(cx) * abs(cx) ** 0.4; return [xx * (0.17 + 0.018 * yy) * k , y + yy * 0.047 * (k - (1 - k) * 0.6), 0]; }), ring = (a, b, za, zb, s) => m.surf((i, t) => { const j = clamp(Math.round(i), 0, a.length - 1); return [mix(a[j][0], b[j][0], t), mix(a[j][1], b[j][1], t), mix(za, zb, t)]; }, a.map((_, i) => i), [0, 1], s), A = o(1), E = o(0.93), F = o(0.86);
      ring(A, A, z - 0.12, z + 0.012, RUBBER); ring(A, E, z + 0.012, z + 0.018, RUBBER); ring(E, F, z + 0.018, z - 0.1, RUBBER); m.box(0, y, z - 0.09, 0.33, 0.085, 0.005, RUBBER); for (const x of [-0.066, 0.066]) { m.cyl(x, y, z - 0.04, 0.0385, 0.0385, 0.11, METAL, 'z', far(20, 9), true); m.surf((a, k) => [x + cos(a) * (0.0385 - 0.006 * k), y + sin(a) * (0.0385 - 0.006 * k), z + 0.015], lin(0, 2 * PI, far(21, 10)), [0, 1], RIM); m.cyl(x, y, z - 0.03, 0.034, 0.034, 0.01, RUBBER, 'z', far(18, 9)); } lamps.pipe.push([0, y, z + 0.05]); }
    plateText(c, [0, 0.385, 2.195], 'ALI-06', 0.34, 0.09, RIM + 0.1, RUBBER, { A: [[0, 0, 0, 1.3], [0, 1.3, 1, 2], [1, 2, 2, 1.3], [2, 1.3, 2, 0], [0, 0.72, 2, 0.72]] }, 0.0056); m.box(0, 0.385, 2.14, 0.35, 0.1, 0.09, RUBBER); // it stands clear of the panel above it, on a dark block
    m.mirrorX(() => {
      m.box(0.335, 0.4, 2.165, 0.15, 0.024, 0.02, TRIM, { ry: 0.05 }); m.box(0.335, 0.4, 2.1735, 0.128, 0.009, 0.01, TAIL + 0.14, { ry: 0.05 });
      // THE LAMP: one even line of light in the end of the slit
      const x0 = 0.4, x1 = 0.768, X = lin(x0, x1, far(17, 7)), yL = (x) => mix(0.795, 0.7765, ss(0.42, 0.75, x)), h = (x) => (hi ? 0.0095 : 0.011) * Math.sqrt(clamp(min(x - x0, x1 - x) / 0.012, 0.02, 1)); const line_ = (ks, sl) => m.surf((x, k) => [x, yL(x) + h(x) * k, tailZ(x, yL(x)) - 0.02 - 0.006 * k * k], X, ks, sl); if (hi) { line_([-1, -0.55], TAIL); line_([-0.55, 0, 0.55], TAIL + 0.338); line_([0.55, 1], TAIL); } else line_([-1, 1], TAIL + 0.33); // its core is the brightest if (hi) for (const s of [-1, 1]) m.surf((x, k) => [x, yL(x) + h(x) * s, tailZ(x, yL(x)) - 0.026 - 0.018 * k], X, [0, 1], TAIL + 0.19);
      const p = [0.6, 0.785, 2.17]; lamps.tail.push(p);
    });
    // the little wing: at rest it lies on the lip of the tail, one skin with it
    { const [, y0, z0] = aliseo.wing.at, zE = (x, u) => mix(2.1 - 0.05 * (x / 0.5) ** 2, 2.246 - 0.06 * (x / 0.5) ** 2, u), f = (x, t) => { const u = t < 1 ? t : 2 - t, z = zE(x, u); return [x, top(x, z) + (t < 1 ? (hi ? 0.0026 : 0.005) * ss(0, 0.12, u) : -0.012) - y0, z - z0]; };
      for (const [x0, x1, s] of [[-0.5, -0.142, PAINT], [-0.142, -0.0145, STRIPE], [-0.0145, 0.0145, PAINT], [0.0145, 0.142, STRIPE], [0.142, 0.5, PAINT]]) aero.surf(f, lin(x0, x1, far(abs(x1 - x0) > 0.2 ? 10 : 3, 3)), hi ? [0, 0.12, 0.4, 0.7, 0.995, 1.005, 1.5, 2] : [0, 0.5, 0.995, 1.005, 2], s);
      if (hi) { const d = top(0.31, 2.16) - y0 - 0.012; for (const s of [-1, 1]) plate(c, stay, s * 0.31, [[0.0, d], [-0.04, d], [-0.078, d - 0.19], [-0.018, d - 0.19]], 0.012, TRIM); } }
    yield;

    // ---------------------------------------------------------------- THE HARD ROOF, for rain: the last pieces of the body and of the glass, so they can be left out
    shut.body = m.i.length; shut.glass = g.i.length;
    // Its front edge is the back edge of the screen's frame, round both corners; its back edge lies on the black hoop; so the sides run from pillar to hoop by themselves
    { const half_ = bar.slice((bar.length - 1) / 2), back = half_.map((b) => b.p.clone().addScaledVector(b.o, 0.034).addScaledVector(b.n, 0.004)).map((p) => [-p.x, p.y, p.z]), Lf = [0]; for (let i = 1; i < back.length; i++) Lf.push(Lf[i - 1] + hypot(...back[i].map((v, d) => v - back[i - 1][d])));
      const along = (w) => { let i = 1; while (i < back.length - 1 && Lf[i] < w) i++; const f = clamp((w - Lf[i - 1]) / (Lf[i] - Lf[i - 1]), 0, 1); return back[i - 1].map((v, d) => mix(v, back[i][d], f)); }, HR = 0.655, H = (x) => 1.1 - 0.116 * (abs(x) / 0.645) ** 7; let e = 0; while (e < back.length - 1 && back[e][1] > 1.066) e++;
      const end = Lf[e], R = (s, t) => { const w = abs(s), i = w < 0.264 ? w * 0.6515 : mix(0.172, end, (w - 0.264) / 0.736), f = along(i), x = w < 0.264 ? w * 0.6515 : mix(0.172, HR, (w - 0.264) / 0.736), z = 0.53 - 0.075 * ss(0.4, 0.66, x), h = sin(PI * t); return [(s < 0 ? -1 : 1) * (mix(f[0], x, t) + 0.018 * h * w ** 4), mix(f[1], H(x), t) + h * 0.022 * (1 - 0.4 * w ** 4), mix(f[2], z, t)]; }, nt = lin(0, 1, far(10, 4)), A = 0.264, B = 0.0307;
      for (const [s0, s1, sl] of [[-1, -A, PAINT], [-A, -B, STRIPE], [-B, B, PAINT], [B, A, STRIPE], [A, 1, PAINT]]) { m.surf(R, lin(s0, s1, far(sl === STRIPE ? 4 : 11, 3)), nt, sl); m.surf((s, k) => { const p = R(s, 1); return [p[0], p[1] - 0.022 * k, p[2] + 0.004 * sin(PI * k)]; }, lin(s0, s1, far(sl === STRIPE ? 4 : 11, 3)), [0, 0.5, 1], sl); }
      m.surf((s, t) => { const p = R(s * 0.985, t); return [p[0], p[1] - 0.024, p[2]]; }, lin(1, -1, far(13, 5)), nt, CLOTH);
      { const zE = 0.86, inner = (y) => mix(0.555, 0.5, clamp((1.05 - y) / 0.1, 0, 1)); g.surf((s, t) => { const x0 = s * 0.56, z0 = 0.527 - 0.075 * ss(0.4, 0.66, abs(x0)), x1 = s * 0.5, p0 = [x0, H(x0) - 0.02, z0], y1 = top(x1, zE) + 0.002, y = mix(p0[1], y1, t) + 0.012 * sin(PI * t); return [s * mix(0.56, inner(y), min(1, t * 2)), y, mix(z0, zE, t)]; }, lin(-1, 1, far(15, 7)), lin(0, 1, far(7, 3)), LENS); } // the back window, from the roof down to the deck between the sails
      m.mirrorX(() => { m.surf((t, k) => { const p = R(1, t); return [p[0] + 0.008 * sin(k * PI) - 0.012 * k, p[1] - 0.03 * k, p[2]]; }, nt, [0, 0.25, 0.5, 0.75, 1], PAINT); m.surf((t, k) => { const p = R(1, t); return [p[0] - 0.012 - 0.022 * k, p[1] - 0.03 + 0.006 * k, p[2]]; }, nt, [0, 1], RUBBER);
        // the side window: foot on the door, front on the pillar, top in the roof
        const foot = (t) => { const z = mix(-0.64, 0.4, t); return [0.714, top(0.714, z) - 0.012, z]; }, head = (t) => { const p = R(1, t); return [p[0] - 0.022, p[1] - 0.024, p[2]]; }, L = Lf[Lf.length - 1], f0 = foot(0), h0 = head(0), post = (k) => { const p = along(mix(L - 0.05, end, k)); return [p[0] - 0.02, p[1], p[2]]; };
        g.surf((t, k) => { const a = foot(t), c = head(t), q_ = post(k); return a.map((v, d) => mix(v, c[d], k) + (1 - t) * (q_[d] - mix(f0[d], h0[d], k)) + (d ? 0 : 0.014 * sin(PI * k) * t)); }, lin(0, 1, far(9, 4)), lin(0, 1, far(7, 3)), LENS); }); }
  },
};

// ---------------------------------------------------------------- its wheel: five pairs of blades. A pair leaves the hub as one, opens round a dark slit and closes again at the rim; both blades of
// it are turned the same way like the blades of a fan, so in every place of the wheel some of them look up into the light. Behind them the barrel is silver too
export function twin({ m, rr, h, q, lin, lathe, round, RIM, TRIM }) {
  const TAU = PI * 2, R = rr - 0.014, near = q > 0.5, n = q > 0.9 ? 8 : near ? 6 : 4; lathe([[h - 0.001, rr], [h - 0.004, rr - 0.012], [h - 0.016, R - 0.002]], RIM + 0.345, round);
  const x = (t) => h - 0.05 + 0.044 * max(0, t) ** 1.8, gap = (t) => 0.0095 * ss(0.12, 0.6, t) * (1 - 0.8 * ss(0.74, 0.99, t)), out = (t) => mix(0.0175, 0.049, ss(-0.05, 0.82, t)) - 0.004 * ss(0.8, 1, t), deep = (t) => 0.005 + 0.017 * ss(0.02, 0.5, t) * (1 - 0.55 * ss(0.7, 1, t));
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
    const a0 = (k / 5) * TAU, c = cos(a0), d = sin(a0), P = (t, u, z) => { const r = 0.034 + (R - 0.03) * t; return [x(t) - z, c * r - d * s * u, d * r + c * s * u]; };
    const e = s < 0 ? 0.2 : 0.74, ridge = (t) => mix(gap(t), out(t), e), T = lin(0, 1, n); // where its edge runs: hard by the slit on the one, far out on the other
    if (!near) { m.surf((t, v) => P(t, mix(gap(t), out(t), v), 0.004), T, [0, 1], RIM + 0.34); continue; }
    m.surf((t, v) => P(t, mix(gap(t), ridge(t), v), deep(t) * (s < 0 ? 0.45 : 0.8) * max(0, 1 - v) ** 1.25), T, s < 0 ? [0, 1] : [0, 0.5, 1], s < 0 ? RIM + 0.333 : RIM + 0.345); m.surf((t, v) => P(t, mix(ridge(t), out(t), v), deep(t) * (s < 0 ? 1 : 0.5) * max(0, v) ** 1.25), T, s < 0 ? [0, 0.5, 1] : [0, 1], s < 0 ? RIM + 0.345 : RIM + 0.333);
    m.surf((t, v) => P(t, gap(t), deep(t) * (s < 0 ? 0.45 : 0.8) + 0.03 * v), T, [0, 1], RIM + 0.12); m.surf((t, v) => P(t, out(t), deep(t) * (s < 0 ? 1 : 0.5) + 0.026 * v), T, [0, 1], RIM + 0.05);
  }
  m.cyl(h - 0.052, 0, 0, 0.043, 0.055, 0.03, RIM + 0.34, 'x', 20); m.cyl(h - 0.034, 0, 0, 0.0225, 0.0265, 0.012, RIM + 0.333, 'x', 16); // the hub, closed with a plain cap
  if (q > 0.7) for (let k = 0; k < 5; k++) { const a = ((k + 0.5) / 5) * TAU; m.cyl(h - 0.042, cos(a) * 0.0385, sin(a) * 0.0385, 0.0055, 0.0055, 0.014, TRIM, 'x', 6); }
}
twin.bed = 13.04; twin.round = 60; // the bed of the rim, a shade darker than the spokes (vehicles.js: buildWheel, SLOT.RIM), and how many corners its circle has close by
