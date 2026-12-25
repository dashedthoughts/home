// ALISEO V6, the open one. A short nose, two muscular front wings, a wraparound screen, and nobody's roof: behind the seats a painted hoop runs back as two
// sails that close round a glass engine deck and die away into a tail cut off with one stroke. It brings its own body (marques/shell.js): a net of points for
// the form, and every opening, seam and stripe cut into it along a line of its own. Proportion and mood only; every lamp, lip and vent is our drawing.
import { ss, mix, clamp, plate, plateText } from './tools.js';
import { Skin, round, oval, wall, push, sheet, lay } from './cage.js';
import { cage } from './aliseo-form.js';
import { tailCut, tailIn } from './aliseo-tail.js';
import { hollow } from './aliseo-rear.js';
import { crest, mouth, lampCut, lampIn, dark, POD as POD_, BAR } from './aliseo-front.js';
import { SILL, sill, ear, dent, handle, mirror, rail } from './aliseo-side.js';
import { LIVERIES } from '../../config.js';

const { PI, hypot, abs, max, min, sin, cos, exp } = Math;
const Z0 = -2.283, Z1 = 2.283, ZF = -1.135, ZR = 1.465, RF = 0.34, RR = 0.36, AF = 0.366, AR = 0.39;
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
const cowl = (x) => -1.204 + 0.38 * (abs(x) / 0.73) ** 2.4;
const W = (a, k) => { const b = abs(a), x0 = 0.735 * a, z0 = cowl(x0) + 0.042, y0 = 0.8 - 0.012 * b * b, x1 = 0.562 * a * (1 - 0.02 * b), z1 = -0.372 + 0.11 * b ** 2.4, y1 = 1.132 - 0.042 * b ** 2.4, h = 0.022 * sin(PI * clamp(k, 0, 1)); return [mix(x0, x1, k) + a * h * 0.5, mix(y0, y1, k) + h * 0.75, mix(z0, z1, k) - h * 0.65 * (1 - 0.6 * b)]; };
export const SCREEN = { at: W, /** the way the frame goes, in the glass's own numbers: up one side, round a corner, over the top and down the other */
  frame(nw, nc, nt) { const ra = 0.15, rk = 0.15, way = []; for (const t of lin_(-0.09, 1 - rk, nw)) way.push([1, t]); for (const t of lin_(0, PI / 2, nc).slice(1)) way.push([1 - ra + ra * cos(t), 1 - rk + rk * sin(t)]); for (const t of lin_(1 - ra, 0, nt).slice(1)) way.push([t, 1]); return [...way, ...way.slice(0, -1).reverse().map(([a, k]) => [-a, k])]; } };

/** the light on the front wing and on the haunch: the way the skin faces is smoothed out from the flank over the shoulder and up the sail, as far as the light can tell, so a lamp lies
 *  broad and calm there and does not run into every fold or close into a ring. The form stays as it is. Where it looks up it may lean out only a little: from the other side it would seem to look away */
const WING = ([x, y, z]) => ss(-1.87, -1.22, z) * (1 - ss(-1.07, -0.47, z)) * ss(0.52, 0.78, y) * ss(0.56, 0.74, x), HIP_ = ([x, y, z]) => ss(0.3, 0.85, z) * (1 - ss(1.83, 2.18, z)) * ss(0.56, 0.76, y) * (1 - ss(0.945, 1.0, y) * (1 - ss(1.25, 1.45, z)));
function* calm(sk, turns) {
  const id = new Map(), P = [], W = [], K = [], num = (p) => { let i = id.get(p); if (i === undefined) { id.set(p, (i = P.length)); P.push(p); W.push(p[2] < 0 ? WING(p) : HIP_(p)); K.push([]); } return i; };
  for (const t of sk.t) { const [a, b, c] = [num(t[0]), num(t[1]), num(t[2])]; if (W[a] + W[b] + W[c] > 0.001) K[a].push(b, c), K[b].push(a, c), K[c].push(a, b); } yield;
  // who takes part, how much, who stands round each one and how near: in flat rows, so it takes no time
  const L = P.map((_, i) => i).filter((i) => W[i] > 0.001), at = [0], who = [], pull = [], low = L.map((i) => { const a = Math.atan2(P[i][4], P[i][3]); return a - mix(1.6, P[i][2] < 0 ? 0.36 : 0.27, ss(0.95, 1.3, a)) * mix(1, P[i][2] < 0 ? 0.65 : 0.8, ss(1.25, 1.52, a)); }), N = new Float64Array(P.length * 3), O = new Float64Array(L.length * 3); P.forEach((p, i) => { for (let d = 0; d < 3; d++) N[i * 3 + d] = p[3 + d]; });
  for (const i of L) { let s = 0; const from = who.length; for (const j of new Set(K[i])) { const l = 1 / max(0.004, hypot(P[i][0] - P[j][0], P[i][1] - P[j][1], P[i][2] - P[j][2])); who.push(j * 3); pull.push(l); s += l; } for (let k = from; k < who.length; k++) pull[k] /= s; at.push(who.length); } yield;
  for (let turn = 0; turn < turns; turn++) {
    for (let i = 0; i < L.length; i++) { let x = 0, y = 0, z = 0; for (let k = at[i]; k < at[i + 1]; k++) { const j = who[k], l = pull[k]; x += N[j] * l; y += N[j + 1] * l; z += N[j + 2] * l; } O[i * 3] = x; O[i * 3 + 1] = y; O[i * 3 + 2] = z; }
    for (let i = 0; i < L.length; i++) { const n = L[i] * 3, w = W[L[i]]; let x = mix(N[n], O[i * 3], w), y = mix(N[n + 1], O[i * 3 + 1], w); const z = mix(N[n + 2], O[i * 3 + 2], w), l = 1 / Math.sqrt(x * x + y * y + z * z); if (Math.atan2(y, x) < low[i]) { const h = Math.sqrt(x * x + y * y); x = cos(low[i]) * h; y = sin(low[i]) * h; } if (P[L[i]][0] === 0) { const k = Math.sqrt(y * y + z * z); N[n] = 0; N[n + 1] = y / k; N[n + 2] = z / k; continue; } N[n] = x * l; N[n + 1] = y * l; N[n + 2] = z * l; }
  }
  for (const i of L) for (let d = 0; d < 3; d++) P[i][3 + d] = N[i * 3 + d];
}

export const aliseo = {
  L: Z1 - Z0, wr: RF, wrR: RR, zf: ZF, zr: ZR, tw: 0.25, twR: 0.31, arch: AF, archR: AR, sill: 0.12, poke: [0, 0], style: 'marque', wheel: 'twist', wing: { at: [0, 0.9, 2.21], rise: 0.07, tilt: [-0.14, -0.36] },
  hw: [[Z0, 0.5], [-2.07, 0.735], [-1.87, 0.9], [-1.6, 0.966], [-1.135, 0.977], [0, 0.95], [0.7, 0.92], [1.1, 0.974], [1.465, 0.982], [1.85, 0.955], [2.13, 0.87], [Z1, 0.6]], ys: [[Z0, 0.47], [-1.85, 0.64], [-1.135, 0.785], [0, 0.785], [0.6, 0.84], [1.25, 0.93], [Z1, 0.885]], roof: [[-1.1, 0.83], [-0.36, 1.14], [0, 1.19], [0.63, 1.17], [1.35, 0.98], [1.8, 0.92]],
  seat: { eye: [0.36, 0.95, 0.27], tip: 0.11, base: [0.735, -1.0], head: [1.125, -0.32], wb: 0.74, wt: 0.58, wheel: [0.36, 0.616, -0.17], tilt: 0.42, rim: 0.18, dy: -0.025, style: 'gt', cut: -0.7, roof: 1, sq: 0.4, hood: 0.97, shy: true },
  hue: ['#ffb46a', 0.04, 0.1, 0, 2.2], // the warm rim of its big lens
  opts: { drl: '#f3f7ff', head: '#f6fbee', rim: '#a7adb6', caliper: '#a80f18', bend: 1 }, tint: Object.fromEntries(LIVERIES.map((l) => [l.name, l.body])), // silver wheels, and one plain colour all over
  *own(c) {
    const { THREE, m, g, aero, stay, q, hi, mid: some, driver, lin, lamps, shut } = c, { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, RIM, CLOTH, CALIPER, BLUE, RED } = c, fine = q > 0.9; yield;
    const far = (n, k) => (hi ? n : k), V = (p) => new THREE.Vector3(...p);
    const sk = yield* Skin.make(...crest(cage()), hi ? 2 : 1, fine ? 0.992 : hi ? 0.99 : 0.93), half = [], pane = [], ZY = [2, 1], XY = [0, 1], XZ = [0, 2];
    if (hi) yield* calm(sk, 70); hollow(sk, hi, XY); yield;
    const over_ = (x, z) => { const p = sk.at(1, 1, abs(x), z, 0.1) || [abs(x), 0.8, z, 0, 1, 0]; return x < 0 ? [-p[0], p[1], p[2], -p[3], p[4], p[5]] : p; }, top = (x, z) => over_(x, z)[1], side = (z, y) => sk.at(0, 1, y, z, 0.1) || [0.9, y, z, 1, 0, 0], noseZ = (x, y) => sk.at(2, -1, abs(x), y, 0.1)?.[2] ?? -2, tailZ = (x, y) => sk.at(2, 1, abs(x), y, 0.1)?.[2] ?? 2.1;
    const move = (T, f, slot) => { const M = new Map(), k = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...f(p), p[3], p[4], p[5]])); return r; }; return T.map(([a, b, d, s]) => [k(a), k(b), k(d), slot ?? s]); }, sink = (d) => (p) => [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d], along = (x, y, z) => (p) => [p[0] + x, p[1] + y, p[2] + z], R = (pts, n = 6) => round(pts, hi ? n : some ? 2 : 1);
    /** an opening: its edge turns in over a small lip in the paint before it falls into the dark. to = where the wall ends */
    const open = (pts, ax, may, lip, to, slot = RUBBER, keep = null) => { let { out, rim } = sk.cut(pts, ax, may); if (keep) rim = rim.filter(([p, q]) => keep((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2)); if (hi && lip) { for (const s of [PAINT, STRIPE]) half.push(...wall(rim.filter((e) => e[3] === s), lip, s)); half.push(...wall(push(rim, lip), to, slot)); } else half.push(...wall(rim, to, slot)); return out; };
    /** a panel gap: a fine dark line that lies on the skin along a path. w = the axis it is pushed onto */
    const line = (pts, w, sg, wd = 0.0021, slot = RUBBER) => { const L = pts.length, P = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(L - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-1, 1].map((s) => { const o_ = sk.at(w, sg, p[0] - ((b[1] - a[1]) / l) * wd * s, p[1] + ((b[0] - a[0]) / l) * wd * s), o = o_ && dent(o_); return o && [o[0] + o[3] * 0.0017, o[1] + o[4] * 0.0017, o[2] + o[5] * 0.0017, o[3], o[4], o[5]]; }); }); for (let i = 0; i < L - 1; i++) { const [a, b] = P[i], [d, e] = P[i + 1]; if (a && b && d && e) half.push([a, b, e, slot], [a, e, d, slot]); } };
    const bend = (pts, k = 8) => { const o = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, p0 = pts[max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[min(pts.length - 1, i + 2)]; o.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3))); } o.push(pts[pts.length - 1]); return o; };
    const NOSE = (x, y, z) => z < -1.6, DECK = (x, y, z) => z > 0.4 && y > 0.7, REAR = (x, y, z, t) => z > 1.9 && (t[0][5] + t[1][5] + t[2][5] > 0.6 || y < 0.8);

    // ---------------------------------------------------------------- THE BLACK FOOT, sawn into the skin, so its edge is sharp
    if (some) for (const piece of SILL) sk.cut(piece, ZY, (x, y, z) => x > 0.4 && z > -0.82 && z < 1.12, RUBBER); // the black foot of the flank
    if (some) sk.cut([[-1.85, 0.1], [-1.49, 0.165], [-1.49, 0.1]], ZY, (x, y, z) => x > 0.4 && z < -1.3, TRIM); // the black heel ahead of the wheel
    yield;

    // ---------------------------------------------------------------- SEAMS: bonnet, door, the panel at the foot of the sail
    if (hi) {
      line(lin(0, 0.552, 31).map((x) => [x, -2.166 + 0.4 * x * x]), 1, 1); line(bend([[0.737, -1.838], [0.785, -1.72], [0.818, -1.6], [0.846, -1.4], [0.856, -1.22], [0.846, -1.06], [0.8, -0.95], [0.75, -0.89]], 9), 1, 1);
      line(bend([[0.2, -0.67], [0.35, -0.715], [0.55, -0.745], [0.7, -0.74], [0.785, -0.665]], 9), 0, 1); line(bend([[0.255, 0.35], [0.29, 0.378], [0.4, 0.44], [0.515, 0.49], [0.66, 0.528], [0.76, 0.535], [0.86, 0.52], [0.91, 0.488], [0.955, 0.452]], 6), 0, 1);
      line(bend([[0.742, 0.775], [0.722, 0.85], [0.71, 1.1], [0.685, 1.4], [0.655, 1.65], [0.66, 1.85], [0.675, 2.03], [0.675, 2.165]], 8), 1, 1); line(bend([[0, 2.022], [0.2, 2.012], [0.34, 1.99], [0.455, 1.958]], 6), 1, 1); line(bend([[0.805, 2.12], [0.798, 2.0], [0.784, 1.85], [0.76, 1.69]], 6), 0, 1); // the lid of the engine, and the bumper from the lamp to the arch
    }

    // ---------------------------------------------------------------- THE OPENINGS
    for (const [z, r, A] of [[ZF, RF, AF], [ZR, RR, AR]]) { const { rim } = sk.cut(oval(z, r, A, A, 0, hi ? 60 : some ? 26 : 16), ZY, (x) => x > 0.45), lip = (p) => [p[0] - 0.012, p[1], p[2]]; const low = ([p, q]) => (p[1] + q[1]) / 2 < 0.19 && z * (p[2] - z) < 0; half.push(...wall(rim.filter(low), lip, RUBBER), ...wall(rim.filter((e) => !low(e)), lip, PAINT, (p) => [0.7, (r - p[1]) / A * 0.7, (z - p[2]) / A * 0.7]), ...wall(push(rim, lip), (p) => [0.59, p[1], p[2]], RUBBER)); }
    { // THE CABIN: from the foot of the screen to the hoop, its edge rolled in
      const { rim } = sk.cut(round([[-0.3, cowl(0) - 0.004], ...lin(0, 0.68, hi ? 12 : 5).map((x) => [x, cowl(x) - 0.004]), [0.74, -0.79], [0.74, 0.37, hi ? 0.14 : 0.1], [0.6, 0.585, hi ? 0.1 : 0.08], [-0.3, 0.585]], hi ? 8 : 2), XZ, (x, y, z) => y > 0.62), lip = (p, q) => [p[0] - 0.012, p[1] - 0.011, p[2] + (p[2] > 0.4 ? 0.014 : 0)];
      half.push(...wall(rim, lip), ...wall(push(rim, lip), (p) => [p[0] - 0.02, p[1] - 0.06, p[2] + (p[2] > 0.4 ? 0.05 : 0)], TRIM)); }
    yield;
    // THE FACE: one wide low mouth under the beak, thin in the middle, deep at the sides
    const POD = R(POD_), inPod = (x) => x > 0.3;
    const lipN = (p) => [p[0] - 0.12 * max(0, p[3]) * 0.1, p[1], p[2] + 0.012], deepN = (p) => [p[0] - 0.12 * max(0, p[0] - 0.4), p[1], p[2] + 0.16];
    { const h0 = half.length, a = open(BAR, XY, NOSE, null, deepN, RUBBER, (x) => !inPod(x)), b = open(POD, XY, NOSE, lipN, deepN, RUBBER, (x) => inPod(x)); half.push(...move([...a, ...b], (p) => { const q = deepN(p); return [q[0], q[1], q[2] - 0.004]; }, RUBBER)); half.push(...half.splice(h0).flatMap((t) => (t[3] === RUBBER ? dark([t]) : [t]))); }
    // THE LAMP: drawn back along the wing, a point at each end
    const F = { sk, half, pane, R, hi, some, far, move, sink, m, side, lin, lamps }; mouth(F, NOSE, XY, c); lampCut(F, ZY, XY, c);
    // THE HIP: the haunch stands up behind the door, and in the front of it is a dark mouth for the engine
    ear({ sk, half, hi, fine, PAINT, RUBBER }); handle({ sk, half, hi, lin, PAINT, RUBBER }); // aliseo-side.js
    yield;
    // THE SMALL WINDOW behind the seats: it stands nearly upright under the hoop, between the feet of the two sails
    sk.cut(R([[-0.2, 0.664], [0.42, 0.67, 0.03], [0.51, 0.82, 0.08], [0.632, 1.36, 0.22], [0.33, 1.89, 0.1], [-0.2, 1.905]]), XZ, DECK, TRIM);
    sk.cut(R([[-0.2, 0.6], [0.37, 0.6], [0.385, 0.8, 0.05], [0.34, 0.86], [-0.2, 0.86]]), XZ, DECK, PAINT); // it stands in a frame of the body's own colour, and one looks through it into the cabin
    { const { out, rim } = sk.cut(R([[-0.2, 0.672], [0.3, 0.675, 0.02], [0.325, 0.815, 0.025], [-0.2, 0.815]]), XZ, DECK), into = (p) => [p[0] * 0.99, p[1] - 0.022, p[2] - 0.02]; half.push(...wall(rim, into, PAINT)); (hi ? pane : half).push(...move(out, into, LENS)); }
    // THE DECK: one drop of dark glass from the hoop to the tail, in a black edge, sunk between the two sails
    const PANE = R([[-0.2, 0.85], [0.45, 0.855, 0.03], [0.585, 1.36, 0.2], [0.3, 1.85, 0.09], [-0.2, 1.87]]);
    { const { out, rim } = sk.cut(PANE, XZ, DECK); half.push(...wall(rim, (p) => [p[0], p[1] - 0.02, p[2]], TRIM), ...wall(push(rim, (p) => [p[0], p[1] - 0.02, p[2]]), (p) => [p[0], 0.6, p[2]], RUBBER)); (hi ? pane : half).push(...move(out, along(0, -0.006, 0), LENS)); }
    const T = { ...c, sk, half, open, move, along, tailZ, side, far, fine, R, XY }; tailCut(T); // THE TAIL (aliseo-tail.js)
    yield; lay(m, sk.t); lay(m, half.splice(0)); lay(g, pane.splice(0)); yield;

    // ---------------------------------------------------------------- UNDER IT: arches closed at the back, the floor, a splitter and the blades of the sill
    m.mirrorX(() => {
      for (const [z, r, A] of [[ZF, RF, AF], [ZR, RR, AR]]) m.surf((a, k) => { const t = clamp(a, 0, PI), low = a < 0 || a > PI; return [0.591, mix(r, low ? 0.128 : r + sin(t) * (A + 0.01), low ? 1 : k), z + cos(t) * (A + 0.01) * (low ? 1 : k)]; }, [-0.01, ...lin(0, PI, far(15, 8)), PI + 0.01], [0, 1], RUBBER);
      m.surf((z, k) => { const near_ = min(abs(z - ZF) / AF, abs(z - ZR) / AR); return [k * (near_ < 1.005 ? 0.592 : max(0.4, side(z, z > 1.73 ? 0.36 : 0.18)[0] - 0.05)), z > 1.83 ? 0.31 : 0.134, z]; }, [-2.1, -1.85, ZF - AF - 0.012, ZF - AF, ZF + AF, ZF + AF + 0.012, 0, ZR - AR - 0.012, ZR - AR, ZR + AR, ZR + AR + 0.012, 2.0, 2.1], [0, 1], RUBBER);
      // THE SPLITTER: a thin blade under the chin, from the middle round to the black corner ahead of the wheel, and there it dies into the bumper
      const way = [...lin(0, 0.64, far(13, 5)).map((x) => [x, noseZ(x, 0.17)]), ...lin(-2.03, -1.6, far(7, 3)).map((z) => [side(z, 0.16)[0], z])], nw = way.length, sp = way.map(([x, z], i) => { const a = way[max(0, i - 1)], b = way[min(nw - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, e = ss(nw - 1, nw - far(7, 3), i), o = 0.035 * e - 0.004, y = 0.134; return [[-0.03, y + 0.036], [o, y + 0.01], [o + 0.002, y + 0.005], [o - 0.003, y], [-0.14, y]].map(([d, h]) => [x + nx * d, h, z + nz * d]); });
      half.push(...sheet(sp, RUBBER, [0, 1, -1])); lay(m, half.splice(0), false);
      sill(m, { side, lin, far, ss, z0: ZF + AF + 0.012, z1: ZR - AR - 0.012, slot: RUBBER, blade: TRIM }); // THE SILL, black (aliseo-side.js)
    });
    yield;

    // ---------------------------------------------------------------- THE SCREEN: glass wrapped round the front of the cabin, in one frame from foot to foot
    const N = (a, k) => { const e = 1e-3, p = V(W(a, k)); return V(W(a + e, k)).sub(p).cross(V(W(a, k + e)).sub(p)).normalize().negate(); };
    g.surf(W, lin(-1.0, 1.0, far(25, 9)), lin(-0.02, 1.0, far(11, 5)), LENS);
    const all = SCREEN.frame(far(8, 5), far(7, 4), far(6, 4));
    const bar = all.map(([a, k], i) => { const p = V(W(a, k)), u = V(W(...all[max(0, i - 1)])), v = V(W(...all[min(all.length - 1, i + 1)])), t = v.sub(u).normalize(), n = N(a, k); if (n.y < 0) n.negate(); const o = new THREE.Vector3().crossVectors(t, n).normalize(); if (o.dot(new THREE.Vector3(a, k > 0.8 ? 1 : 0, k > 0.8 ? 0.6 : 0)) < 0) o.negate(); return { p, n, o }; });
    const strip = (pts, s) => { for (let j = 0; j < pts.length - 1; j++) m.surf((i, t) => { const n0 = clamp(Math.floor(i), 0, bar.length - 2), f = i - n0, at = (q_) => { const b = bar[q_], u = mix(pts[j][0], pts[j + 1][0], t), v = mix(pts[j][1], pts[j + 1][1], t); return [b.p.x + b.o.x * u + b.n.x * v, b.p.y + b.o.y * u + b.n.y * v, b.p.z + b.o.z * u + b.n.z * v]; }, A = at(n0), E = at(n0 + 1); return A.map((v, d) => mix(v, E[d], f)); }, bar.map((_, i) => i), [0, 1], s); };
    strip([[-0.004, 0.006], [0.008, 0.013], [0.028, 0.013], [0.041, 0.002]], TRIM); strip([[0.041, 0.002], [0.042, -0.018], [0.026, -0.034], [-0.012, -0.03], [-0.02, -0.006]], TRIM); strip([[-0.034, 0.003], [-0.004, 0.006]], TRIM); rail(m, { bar, lin, far, TRIM, RUBBER });
    m.surf((x, t) => { const z = cowl(x) + 0.052 * t; return [x, 0.765 + 0.02 * t, z - 0.004]; }, lin(-0.72, 0.72, far(23, 9)), [0, 1], RUBBER); // the trough where the wipers lie
    if (some) m.surf((x, t) => [x, mix(0.78, 0.745, t), mix(cowl(x) + 0.046, max(-0.94, cowl(x) + 0.07), t)], lin(-0.71, 0.71, far(15, 7)), [0, 1], CLOTH); // and black from there to the dashboard
    if (hi) for (const [a0, a1, k1] of [[0.62, -0.12, 0.055], [-0.1, -0.72, 0.075]]) { m.tube(lin(0, 1, 6).map((t) => { const p = W(mix(a0, a1, t), 0.02 + k1 * sin(t * 2.2)), n = N(mix(a0, a1, t), 0.05); return [p[0] + n.x * 0.012, p[1] + abs(n.y) * 0.012, p[2] - abs(n.z) * 0.012, 0.005, 0.007]; }), RUBBER, 9, 5); }
    m.mirrorX(() => { // the little fixed window in the corner of the door, and the mirror in front of it
      const T3 = [[-0.72, 0.785], [-0.42, 0.785], [-0.42, 0.97]]; m.surf((u, v) => { const z = mix(T3[0][0], T3[1][0], u), y = mix(mix(T3[0][1], T3[1][1], u), mix(0.8, T3[2][1], u), v); return [0.742 - (y - 0.77) * 0.36, y, z]; }, lin(0, 1, 4), [0, 1], LENS); m.surf((v, k) => [0.742 - v * 0.07 + 0.004 * k, 0.78 + 0.19 * v, -0.428 + 0.016 * k], [0, 1], [0, 1], TRIM);
      mirror(m, { lin, far, PAINT, TRIM, LENS, RUBBER });
    });
    yield;

    // ---------------------------------------------------------------- THE CABIN, open to the sky: black and red leather
    if (some) {
      const nx = far(9, 5); m.surf((z, x) => [x * 0.7, 0.24, z], [-0.75, 0.66], [-1, 1], CLOTH);
      m.surf((x, t) => [x, mix(0.24, mix(0.94, top(x, 0.63) - 0.03, ss(0.31, 0.37, abs(x))), t), 0.66 - 0.01 * t], [...lin(-0.72, -0.38, far(7, 3)), -0.36, -0.32, ...lin(-0.3, 0.3, far(7, 3)), 0.32, 0.36, ...lin(0.38, 0.72, far(7, 3))], [0, 0.6, 1], CLOTH); m.surf((x, t) => [x, mix(0.94, 0.985, t), mix(0.65, 0.84, t)], [-0.36, 0.36], [0, 1], CLOTH); // the wall behind, and the small window in it
      m.surf((x, t) => { const p = [[0.772, -1.02], [0.8, -0.8], [0.802, -0.58], [0.785, -0.49], [0.73, -0.45], [0.62, -0.52], [0.42, -0.7]], i = clamp(Math.floor(t), 0, 5), f = t - i, hump = 0.03 * exp(-(((x - 0.36) / 0.17) ** 2)) * ss(0.5, 2.5, t) * (1 - ss(4, 5, t)); return [x * 0.93 * (1 - 0.32 * (1 - ss(0, 1.6, t))), mix(p[i][0], p[i + 1][0], f) + hump, mix(p[i][1], p[i + 1][1], f)]; }, lin(-0.76, 0.76, far(17, 7)), [0, 1, 2, 3, 4, 5, 6], CLOTH);
      m.box(0, 0.44, 0.0, 0.13, 0.26, 1.1, CLOTH); m.box(0, 0.575, -0.05, 0.09, 0.012, 0.6, METAL);
      m.mirrorX(() => { m.surf((z, t) => [mix(0.712, 0.69, ss(0, 0.4, t)), mix(0.74, 0.26, t), z], [-0.75, -0.2, 0.3, 0.64], [0, 0.35, 0.36, 1], CLOTH); m.surf((z, t) => [0.688, mix(0.67, 0.55, t), z], [-0.5, 0.45], [0, 1], CALIPER); });
      m.geo(new THREE.TorusGeometry(0.17, 0.016, 5, far(18, 14)).rotateX(-0.42).translate(0.36, 0.735, -0.27), CLOTH); m.box(0.36, 0.735, -0.27, 0.3, 0.03, 0.02, TRIM, { rx: -0.42 }); m.ball(0.36, 0.735, -0.27, 0.05, 0.05, 0.03, TRIM, 8, 4);
      for (const x of [-0.36, 0.36]) { // a seat: black leather, a softer heart between two bolsters with a fine thread either side, a slim head rest that stands free with the same thread down its middle, and the fairing behind it
        const body = (w, l, s, d) => m.tube([[x, 0.36, -0.08, w, 0.05], [x, 0.4, 0.06, w, d], [x, 0.39, 0.24, w, d], [x, 0.5, 0.35, w, d * 0.9], [x, 0.68, 0.41, w * 0.97, d * 0.8], [x, 0.84, 0.455, w * 0.86, d * 0.7], [x, 0.885, 0.468, w * 0.6, d * 0.4]].map(([a, y, z, u, v], i) => [a, y + (i < 3 ? l : l * 0.3), z - (i < 3 ? 0 : l), u, v]), s, far(11, 9), far(10, 8), 0.7);
        body(0.225, 0, CLOTH, 0.075); body(0.1, 0.008, CLOTH + 0.332, 0.072); if (hi) for (const e of [-1, 1]) m.tube([[x + e * 0.104, 0.487, 0.1, 0.003, 0.004], [x + e * 0.104, 0.482, 0.22, 0.003, 0.004], [x + e * 0.104, 0.6, 0.312, 0.003, 0.004], [x + e * 0.1, 0.76, 0.372, 0.003, 0.004], [x + e * 0.088, 0.86, 0.41, 0.003, 0.004]], STRIPE, 6, 3);
        m.tube([[x, 0.89, 0.462, 0.07, 0.02], [x, 0.92, 0.462, 0.1, 0.034], [x, 1.0, 0.475, 0.108, 0.036], [x, 1.05, 0.49, 0.085, 0.03], [x, 1.066, 0.496, 0.03, 0.012]], CLOTH, far(7, 7), far(10, 8), 0.75);
      }
      if (driver) { const x = 0.36; m.tube([[x, 0.5, 0.24, 0.17, 0.11], [x, 0.7, 0.32, 0.215, 0.115], [x, 0.8, 0.345, 0.15, 0.09], [x, 0.85, 0.345, 0.07, 0.07]], CLOTH, far(7, 6), far(10, 8)); m.ball(x, 0.958, 0.33, 0.122, 0.132, 0.148, RIM, far(16, 12), far(11, 9)); m.ball(x, 0.963, 0.292, 0.112, 0.066, 0.13, LENS, 12, far(6, 8)); m.surf((t, k) => { const a = mix(-0.35, 2.5, t), r = 0.1345; return [x + (k - 0.5) * 0.05, 0.958 + sin(a) * r, 0.33 - cos(a) * r * 1.12]; }, lin(0.24, 1, far(12, 6)), [0, 1], STRIPE);
        for (const s of [-1, 1]) { m.tube([[x + s * 0.18, 0.77, 0.325, 0.055, 0.055], [x + s * 0.25, 0.65, 0.2, 0.05, 0.05], [x + s * 0.235, 0.645, 0.02, 0.043, 0.043], [x + s * 0.17, 0.735, -0.2, 0.036, 0.036]], CLOTH, far(8, 6), far(7, 6)); m.ball(x + s * 0.165, 0.748, -0.245, 0.034, 0.045, 0.045, RUBBER, 7, 5); } }
    }
    if (!some) { m.surf((x, z) => [x * 0.72, 0.6, z], [-1, 1], [-1.02, 0.66], CLOTH); m.surf((x, t) => [x, mix(0.6, top(x, 0.63) - 0.03, t), 0.65], lin(-0.7, 0.7, 7), [0, 1], CLOTH); if (driver) { m.ball(0.36, 0.958, 0.33, 0.122, 0.132, 0.148, RIM, 8, 5); m.ball(0.36, 0.72, 0.36, 0.21, 0.16, 0.12, CLOTH, 7, 4); } } // far away: a dark tub and somebody in it
    yield;

    // ---------------------------------------------------------------- THE ENGINE under its glass: a wide V, two red covers, one silver plenum
    if (hi) {
      m.surf((x, z) => [x, 0.6, z], [-0.62, 0.62], [0.86, 1.9], RUBBER); const up = 0.055, e = 1.52;
      m.mirrorX(() => { m.box(0.18, 0.745 + up, e, 0.15, 0.05, 0.46, CALIPER, { rz: -0.35 }); for (let k = 0; k < 3; k++) { const z = e - 0.13 + k * 0.13; m.box(0.175, 0.777 + up, z, 0.11, 0.014, 0.05, METAL, { rz: -0.35 }); m.tube([[0.05, 0.803 + up, z, 0.024, 0.024], [0.1, 0.81 + up, z, 0.024, 0.024], [0.16, 0.755 + up, z, 0.024, 0.024]], RIM, 6, 8); } m.tube([[0.33, 0.7, 1.3, 0.02, 0.02], [0.4, 0.78, 1.42, 0.02, 0.02], [0.38, 0.76, 1.62, 0.02, 0.02], [0.24, 0.72, 1.74, 0.02, 0.02]], TRIM, 9, 6); });
      m.tube([[0, 0.802 + up, e - 0.2, 0.045, 0.034], [0, 0.803 + up, e, 0.06, 0.04], [0, 0.795 + up, e + 0.18, 0.045, 0.034]], METAL, 8, 12);
    }

    // ---------------------------------------------------------------- THE LID over the front of the glass: a painted tongue that leaves the hoop level and ends in one cut, black under its edge
    { const zs = lin(0.848, 1.18, far(8, 4)), w = (z) => mix(0.335, 0.27, ss(0.85, 1.18, z)), y = (x, z) => top(x, z) + mix(0.003, 0.007, ss(0.85, 1.05, z)) - 0.006 * ss(0.85, 1, abs(x) / w(z));
      m.surf((u, z) => { const x = abs(u) === 1 ? u * w(z) : u; return [x, y(x, z), z]; }, [-1, ...[-0.98, -0.93, -0.8, -0.5, 0, 0.5, 0.8, 0.93, 0.98].map((v) => v * 0.27), 1], zs, PAINT);
      m.mirrorX(() => m.surf((z, k) => [w(z) - 0.004 * k, y(w(z), z) - 0.075 * k, z], zs, [0, 0.2, 1], TRIM)); m.surf((x, k) => [x * 0.27, y(x * 0.27, 1.18) - 0.07 * k, 1.18 - 0.03 * k], lin(-1, 1, far(7, 3)), [0, 0.12, 1], TRIM); }
    yield;

    // ---------------------------------------------------------------- MESH in the mouth, the hip and the tail
    if (fine) {
      const lace = (in_, at, [u0, u1, v0, v1], du, dv, wd, s) => { const n = 72, L = hypot(du, dv), k_ = du / dv, run = (v1 - v0) * k_; for (const d of [-1, 1]) for (let k = Math.floor((u0 - run) / du); k * du < u1 + run; k++) { const pt = (t) => [k * du + d * t * (v1 - v0) * k_, v0 + t * (v1 - v0)], f = (t) => in_(...pt(t)), edge = (a, b) => { for (let q_ = 0; q_ < 9; q_++) { const h = (a + b) / 2; if (f(h) < 0 === f(a) < 0) a = h; else b = h; } return (a + b) / 2; };
        let from = f(0) < 0 ? 0 : null; for (let i = 1; i <= n; i++) { const now = f(i / n) < 0; if (now && from == null) from = edge((i - 1) / n, i / n); if (from != null && (!now || i === n)) { const f0 = from, to = now ? 1 : edge((i - 1) / n, i / n); from = null; const len = (to - f0) * (v1 - v0) * L / dv; if (len > 0.004) m.surf((t, e) => { const [a, b] = pt(mix(f0, to, t)); return at(a + (e - 0.5) * wd * L / dv, b); }, lin(0, 1, 1 + Math.max(1, Math.ceil(len / 0.07))), [0, 1], s); } } } };
      const inside = (P) => { const A = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? -1 : 1; return (x, y) => { let d = -9; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], l = hypot(q[0] - p[0], q[1] - p[1]); if (l > 1e-6) d = max(d, (((q[1] - p[1]) * (x - p[0]) - (q[0] - p[0]) * (y - p[1])) / l) * A); } return d; }; }, pod = inside(POD), bar_ = inside(BAR);
      lace((x, y) => min(pod(abs(x), y), bar_(abs(x), y)), (x, y) => { const p = sk.at(2, -1, abs(x), y, 0.1); return [x, y, p[2] + 0.05]; }, [-0.87, 0.87, 0.185, 0.395], 0.046, 0.0285, 0.005, RUBBER); yield;
      T.lace = lace; T.inside = inside;
    }
    yield;

    // ---------------------------------------------------------------- IN THE LAMP (aliseo-front.js)
    lampIn(F, c);
    yield;

    // ---------------------------------------------------------------- THE TAIL
    yield* tailIn(T);
    // the little wing: at rest it lies on the lip of the tail, one skin with it
    { const [, y0, z0] = aliseo.wing.at, zE = (x, u) => mix(2.12 - 0.03 * (x / 0.5) ** 2, 2.274 - 0.036 * (x / 0.5) ** 2, u), f = (x, t) => { const u = t < 1 ? t : 2 - t, z = zE(x, u); return [x, top(x, z) + (t < 1 ? (hi ? 0.0026 : 0.005) * ss(0, 0.12, u) : -0.012) - y0, z - z0]; };
      aero.surf(f, lin(-0.5, 0.5, far(25, 9)), hi ? [0, 0.12, 0.4, 0.7, 0.995, 1.005, 1.5, 2] : [0, 0.5, 0.995, 1.005, 2], PAINT);
      if (hi) { const d = top(0.31, 2.19) - y0 - 0.012; for (const s of [-1, 1]) plate(c, stay, s * 0.31, [[-0.03, d], [-0.06, d], [-0.09, d - 0.1], [-0.05, d - 0.1]], 0.012, TRIM); } }
    yield;

    // ---------------------------------------------------------------- THE HARD ROOF, for rain: the last pieces of the body and of the glass, so they can be left out
    shut.body = m.i.length; shut.glass = g.i.length;
    // Its front edge is the back edge of the screen's frame, round both corners; its back edge lies on the black hoop; so the sides run from pillar to hoop by themselves
    { const half_ = bar.slice((bar.length - 1) / 2), back = half_.map((b) => b.p.clone().addScaledVector(b.o, 0.034).addScaledVector(b.n, 0.004)).map((p) => [-p.x, p.y, p.z]), Lf = [0]; for (let i = 1; i < back.length; i++) Lf.push(Lf[i - 1] + hypot(...back[i].map((v, d) => v - back[i - 1][d])));
      const along = (w) => { let i = 1; while (i < back.length - 1 && Lf[i] < w) i++; const f = clamp((w - Lf[i - 1]) / (Lf[i] - Lf[i - 1]), 0, 1); return back[i - 1].map((v, d) => mix(v, back[i][d], f)); }, HR = 0.6, H = (x) => top(x, 0.63) + 0.004; let e = 0; while (e < back.length - 1 && back[e][1] > 1.07) e++;
      const end = Lf[e], R = (s, t) => { const w = abs(s), i = w < 0.264 ? w * 0.6515 : mix(0.172, end, (w - 0.264) / 0.736), f = along(i), x = w < 0.264 ? w * 0.6515 : mix(0.172, HR, (w - 0.264) / 0.736), z = 0.63 - 0.03 * ss(0.4, 0.6, x), h = sin(PI * max(0, t) ** 0.85); return [(s < 0 ? -1 : 1) * (mix(f[0], x, t) + 0.018 * h * w ** 4), mix(f[1], H(x), t) + h * 0.032 * (1 - 0.3 * w ** 4), mix(f[2], z, t)]; }, nt = lin(0, 1, far(10, 4)), A = 0.264;
      for (const [s0, s1, sl] of [[-1, -A, PAINT], [-A, A, PAINT], [A, 1, PAINT]]) { m.surf(R, lin(s0, s1, far(9, 3)), nt, sl); m.surf((s, k) => { const p = R(s, 1); return [p[0], p[1] - 0.022 * k, p[2] + 0.004 * sin(PI * k)]; }, lin(s0, s1, far(9, 3)), [0, 0.5, 1], sl); }
      m.surf((s, t) => { const p = R(s * 0.985, t); return [p[0], p[1] - 0.024, p[2]]; }, lin(1, -1, far(13, 5)), nt, CLOTH);
      m.mirrorX(() => { m.surf((t, k) => { const p = R(1, t); return [p[0] + 0.008 * sin(k * PI) - 0.012 * k, p[1] - 0.03 * k, p[2]]; }, nt, [0, 0.25, 0.5, 0.75, 1], PAINT); m.surf((t, k) => { const p = R(1, t); return [p[0] - 0.012 - 0.022 * k, p[1] - 0.03 + 0.006 * k, p[2]]; }, nt, [0, 1], RUBBER);
        // the side window: foot on the door, front on the pillar, top in the roof
        const foot = (t) => { const z = mix(-0.62, 0.5, t); return [0.732, top(0.74, z) - 0.012, z]; }, head = (t) => { const p = R(1, t); return [p[0] - 0.022, p[1] - 0.024, p[2]]; }, L = Lf[Lf.length - 1], f0 = foot(0), h0 = head(0), post = (k) => { const p = along(mix(L - 0.05, end, k)); return [p[0] - 0.02, p[1], p[2]]; };
        g.surf((t, k) => { const a = foot(t), c = head(t), q_ = post(k); return a.map((v, d) => mix(v, c[d], k) + (1 - t) * (q_[d] - mix(f0[d], h0[d], k)) + (d ? 0 : 0.014 * sin(PI * k) * t)); }, lin(0, 1, far(9, 4)), lin(0, 1, far(7, 3)), LENS); }); }
  },
};

// ---------------------------------------------------------------- its wheel: five spokes. Each leaves the hub as one narrow rib with a valley down its middle, grows broad to two thirds of the way out,
// and there the valley breaks through into a slot, so two blades meet the rim. Five bright nuts stand in the gaps between them, and behind it is a drilled disc
export function twin({ m, rr, h, q, lin, lathe, round, RIM, TRIM, METAL, RUBBER }) {
  const TAU = PI * 2, R = rr - 0.014, near = q > 0.5, fine = q > 0.9; lathe([[h - 0.001, rr], [h - 0.004, rr - 0.01], [h - 0.016, R - 0.002]], RIM + 0.345, round);
  const T = fine ? [0, 0.2, 0.42, 0.56, 0.63, 0.69, 0.77, 0.88, 1] : near ? [0, 0.3, 0.58, 0.7, 0.85, 1] : [0, 0.6, 0.72, 1], x = (t) => h - 0.05 + 0.044 * max(0, t) ** 1.8;
  const gap = (t) => (t < 0.69 ? 0.0125 * ss(0.54, 0.69, t) ** 0.7 : mix(0.0125, 0.0085, (t - 0.69) / 0.31)), out = (t) => (t < 0.69 ? mix(0.0135, 0.0425, max(0, t) / 0.69) : mix(0.0425, 0.033, ss(0.69, 0.84, t)) + 0.004 * ss(0.9, 1, t)), ridge = (t) => mix(gap(t), out(t), 0.68), deep = (t) => 0.004 + 0.012 * ss(0, 0.6, t);
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
    const a0 = (k / 5) * TAU, c = cos(a0), d = sin(a0), P = (t, u, z) => { const r = 0.028 + (R - 0.024) * t; return [x(t) - z, c * r - d * s * u, d * r + c * s * u]; };
    if (!near) { m.surf((t, v) => P(t, mix(gap(t), out(t), v), 0.004), T, [0, 1], RIM + 0.34); continue; }
    m.surf((t, v) => P(t, mix(gap(t), ridge(t), v), deep(t) * (1 - v)), T, [0, 1], RIM + (s < 0 ? 0.345 : 0.31)); m.surf((t, v) => P(t, mix(ridge(t), out(t), v), 0.007 * v), T, [0, 1], RIM + (s < 0 ? 0.31 : 0.345));
    m.surf((t, v) => P(t, gap(t), deep(t) + 0.03 * v), T.filter((t) => t > 0.5), [0, 1], RIM + 0.08); m.surf((t, v) => P(t, out(t), 0.007 + 0.028 * v), T, [0, 1], RIM + 0.07);
  }
  m.cyl(h - 0.068, 0, 0, 0.066, 0.058, 0.022, RIM + 0.2, 'x', 16); m.cyl(h - 0.04, 0, 0, 0.026, 0.0295, 0.016, RIM + 0.333, 'x', 16); // the hub, closed with a plain cap
  if (q > 0.7) for (let k = 0; k < 5; k++) { const a = ((k + 0.5) / 5) * TAU, y = cos(a) * 0.0475, z = sin(a) * 0.0475; m.cyl(h - 0.057, y, z, 0.0105, 0.0105, 0.003, TRIM, 'x', 7); m.cyl(h - 0.052, y, z, 0.0065, 0.0075, 0.014, METAL + 0.6, 'x', 5); }
  if (fine) { const X = h - 0.1035, dot = 0.0036; for (let k = 0; k < 30; k++) { const a = (k / 30) * TAU, r = [0.142, 0.17, 0.198][k % 3], y = cos(a) * r, z = sin(a) * r; m.surf((i, j) => [X, y + i * dot, z + j * dot], [-1, 1], [-1, 1], RUBBER); } }
}
twin.bed = 13.04; twin.round = 60; // the bed of the rim, a shade darker than the spokes (vehicles.js: buildWheel, SLOT.RIM), and how many corners its circle has close by
