// ALISEO V6, the open one. A short nose, two muscular front wings, a wraparound screen, and nobody's roof: behind the seats a painted hoop runs back as two
// sails that close round a glass engine deck and die away into a tail cut off with one stroke. It brings its own body (marques/shell.js): a net of points for
// the form, and every opening, seam and stripe cut into it along a line of its own. Proportion and mood only; every lamp, lip and vent is our drawing.
import { ss, mix, clamp, plate, tag } from './tools.js';
import { sheet, carve, loop } from './shell.js';

const { PI, hypot, abs, max, min, sin, cos, exp } = Math;
const Z0 = -2.283, ZT = -2.08, Z1 = 2.283, ZF = -1.263, ZR = 1.337, RF = 0.34, RR = 0.36, AF = 0.372, AR = 0.392;
/** smooth curve through points, no overshoot */
function curve(p) {
  const n = p.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  m.push(d[0]); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])); m.push(d[n - 2]);
  return (x) => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}
const smax = (a, b, k) => { const h = clamp(0.5 + (a - b) / (2 * k), 0, 1); return mix(b, a, h) + k * h * (1 - h); };

// ---------------------------------------------------------------- THE FORM
const half = curve([[-1.25, 0.955], [-0.9, 0.93], [-0.5, 0.902], [0, 0.89], [0.3, 0.893], [0.55, 0.928], [0.85, 0.972], [1.3, 0.982], [1.5, 0.975]]); // half the width, at its widest height
const edge = curve([[ZT, 0.492], [-1.9, 0.595], [-1.6, 0.704], [-1.25, 0.77], [-0.9, 0.772], [-0.4, 0.752], [0, 0.752], [0.4, 0.775], [0.8, 0.826], [1.25, 0.858], [1.7, 0.862], [2.1, 0.868], [Z1, 0.892]]); // the shoulder, from the side
const mid = curve([[ZT, 0.497], [-1.85, 0.604], [-1.5, 0.695], [-1.1, 0.79], [-0.6, 0.8], [0.6, 0.8], [1.1, 0.83], [1.5, 0.868], [1.8, 0.895], [2.05, 0.915], [Z1, 0.942]]); // the middle of the car
const wing = curve([[-2.1, 0.004], [-1.75, 0.034], [-1.3, 0.068], [-0.95, 0.056], [-0.5, 0.012], [0.4, 0.0], [0.8, 0.028], [1.15, 0.05], [1.55, 0.034], [2.05, 0.006], [2.2, 0]]); // how far the wings stand over it
const sail = curve([[0.42, 1.135], [0.62, 1.132], [0.9, 1.09], [1.25, 1.02], [1.55, 0.955], [1.8, 0.9], [2.0, 0.84]]), wide = curve([[0.1, 0.8], [0.5, 0.79], [0.9, 0.76], [1.3, 0.68], [1.6, 0.58], [1.85, 0.46], [2.0, 0.4]]);
const foot = curve([[Z0, 0.12], [-1.7, 0.115], [-1.25, 0.13], [-0.8, 0.175], [0.8, 0.19], [1.3, 0.2], [1.8, 0.3], [Z1, 0.36]]); // the bottom edge
const front = curve([[0.1, -2.16], [0.16, -2.245], [0.21, Z0], [0.3, -2.279], [0.365, -2.262], [0.41, -2.226], [0.452, -2.162], [0.492, ZT]]), tail = curve([[0.3, 2.12], [0.42, 2.17], [0.55, 2.235], [0.7, 2.262], [0.79, 2.25], [0.86, 2.262], [0.892, Z1]]); // both ends, from the side
const ZA = -1.25, ZB = 1.45, NC = 15, NM = 42;
const UP = [0, 0.045, 0.16, 0.3, 0.45, 0.6, 0.74, 0.86, 0.95, 1], IN = [0.965, 0.92, 0.87, 0.82, 0.77, 0.72, 0.67, 0.61, 0.54, 0.46, 0.36, 0.24, 0.12, 0];
function net() {
  const out = [];
  for (let i = 0; i < NC + NM + NC; i++) {
    const nose = i < NC, end = i >= NC + NM, a = nose ? (i / NC) * PI / 2 : end ? ((2 * NC + NM - 1 - i) / NC) * PI / 2 : PI / 2, zm = mix(ZA, ZB, clamp((i - NC) / (NM - 1), 0, 1)), sa = sin(a) ** (nose ? 0.88 : 0.55), ca = cos(a) ** (nose ? 0.9 : 0.62), crisp = (1 - ss(0.35, 1.1, a)) * (nose ? 0.25 : 1);
    const at = (zEnd) => (nose ? ZA + (zEnd - ZA) * ca : end ? ZB + (zEnd - ZB) * ca : zm), zs = at(nose ? ZT : Z1), ye = edge(zs), yb = foot(zs), col = [];
    for (const f0 of UP) { const f = mix(f0, f0 > 0.8 ? mix(0.9, 1, (f0 - 0.86) / 0.14) : f0, crisp), y = mix(yb, ye, f), z = at(nose ? front(y + (0.492 - ye) * f) : tail(y + (0.892 - ye) * f)); let x = half(z);
      x -= mix(0.085, 0.012, crisp) * max(0, (f - 0.5) / 0.5) ** 2.4 + 0.06 * (1 - ss(0.1, 0.33, y)) ** 1.5; // the shoulder rolls in, the bottom tucks under
      x -= 0.018 * exp(-(((y - 0.7) / 0.12) ** 2) - ((z - 0.42) / 0.2) ** 2); // the skin leads the air to the opening in the hip
      x -= 0.03 * exp(-(((y - mix(0.4, 0.52, ss(-0.8, 0.7, z))) / 0.13) ** 2)) * ss(-0.95, -0.35, z) * (1 - ss(0.35, 0.95, z)); // the door is drawn in along a rising line
      for (const [w, r, A] of [[ZF, RF, AF], [ZR, RR, AR]]) x += 0.014 * exp(-(((hypot(z - w, y - r) - A) / 0.08) ** 2)) * (1 - crisp); // the lips of the arches
      col.push([x * sa, y, z]); }
    const zc = nose ? ZA - 0.43 * cos(a) : end ? ZB + 0.36 * cos(a) : zm, x1 = col[9][0];
    for (const w0 of IN) { const w = mix(w0, w0 > 0.8 ? mix(0.95, 1, (w0 - 0.82) / 0.18) : w0, crisp), z = mix(zs, zc, 1 - w), x = x1 * w; let y = mix(mid(z), ye, w ** 3) + wing(z) * exp(-(((w - 0.8) / 0.15) ** 2)) * mix(1, 0.4, crisp);
      const u = clamp(x / wide(z), 0, 1); y = smax(y, mix(0.6, sail(z), ss(0.08, 0.42, z)) * (1 - u ** 4.2) ** 0.6 + 0.6 * (1 - (1 - u ** 4.2) ** 0.6), 0.07); col.push([x, y, z]); }
    out.push(col);
  } return out;
}
let SHEET = null; const skin = () => (SHEET ||= sheet(net()));

export const aliseo = {
  L: Z1 - Z0, wr: RF, wrR: RR, zf: ZF, zr: ZR, tw: 0.25, twR: 0.31, arch: AF, archR: AR, sill: 0.12, poke: [0, 0], style: 'marque', wheel: 'twin', wing: { at: [0, 0.925, 2.16], rise: 0.07, tilt: [-0.16, -0.62] },
  hw: [[Z0, 0.5], [-1.9, 0.86], [-1.25, 0.955], [0, 0.893], [1.3, 0.982], [2.1, 0.9], [Z1, 0.8]], ys: [[Z0, 0.48], [-1.25, 0.77], [0, 0.752], [1.25, 0.858], [Z1, 0.892]], roof: [[-1.08, 0.8], [-0.2, 1.165], [0.3, 1.18], [0.5, 1.128], [1.7, 0.92]],
  seat: { eye: [0.36, 0.95, 0.27], tip: 0.11, base: [0.735, -1.0], head: [1.06, -0.2], wb: 0.74, wt: 0.58, wheel: [0.36, 0.645, -0.17], tilt: 0.42, rim: 0.18, dy: -0.025, style: 'gt', cut: -1.0, roof: 1, sq: 0.4, hood: 0.97, shy: true },
  opts: { rim: '#a7adb6', caliper: '#a80f18' }, tint: { ROSSO: '#9cc0dc' }, // silver wheels, and on the red the two stripes are pale blue
  *own(c) {
    const { THREE, m, g, aero, stay, q, hi, mid: some, driver, police, lin, lamps, shut } = c, { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, RIM, CLOTH, CALIPER } = c, S = skin(), fine = q > 0.9; yield;
    const far = (n, k) => (hi ? n : k), V = (p) => new THREE.Vector3(...p);
    // a point of the flank at a height, for what is laid along it
    const side = (z, y) => { const a = NC + clamp((z - ZA) / (ZB - ZA), 0, 1) * (NM - 1); let lo = 0, up = 10; for (let i = 0; i < 18; i++) { const h = (lo + up) / 2; if (S.at(a, h)[1] < y) lo = h; else up = h; } return S.at(a, lo); };

    // and how high the skin is over a place in plan
    const top = (() => { const T = []; for (let a = 30; a < S.M; a += 1) for (let b = 11; b < S.R; b += 1) { const p = S.at(a, b); T.push([p[0], p[2], a, b]); } return (x, z) => { x = abs(x); let o = T[0], d = 1e9; for (const t of T) { const e = (t[0] - x) ** 2 + (t[1] - z) ** 2; if (e < d) { d = e; o = t; } } let [, , a, b] = o, p = S.at(a, b); for (let i = 0; i < 4; i++) { const A = S.at(a + 0.02, b), E = S.at(a, b - 0.02), ax = (A[0] - p[0]) / 0.02, az = (A[2] - p[2]) / 0.02, bx = (E[0] - p[0]) / -0.02, bz = (E[2] - p[2]) / -0.02, D = ax * bz - az * bx, u = x - p[0], v = z - p[2]; if (abs(D) < 1e-9) break; a = clamp(a + (u * bz - v * bx) / D, 0, S.M - 1.03); b = clamp(b + (ax * v - az * u) / D, 0.03, S.R - 1); p = S.at(a, b); } return p[1]; }; })();

    // ---------------------------------------------------------------- WHAT IS CUT INTO THE SKIN
    const cuts = [], cut = (d) => cuts.push({ d }) - 1, nose = (f) => (p) => (p[2] < -1.5 ? f(p[0], p[1]) : 9), rear = (f) => (p) => (p[2] > 1.7 ? f(p[0], p[1]) : 9), plan = (f, a, b) => (p) => (p[2] > a && p[2] < b && p[1] > 0.4 ? f(p[0], p[2]) : 9), flank = (f) => (p) => (p[0] > 0.55 ? f(p[2], p[1]) : 9);
    const arches = cut((p) => (p[0] < 0.5 ? 9 : min(...[[ZF, RF, AF], [ZR, RR, AR]].map(([z, r, a]) => (p[1] > r ? hypot(p[2] - z, p[1] - r) : abs(p[2] - z)) - a))));
    const cowl = (x) => -1.1 + 0.41 * (abs(x) / 0.73) ** 2.2, cabin = cut((p) => (p[1] < 0.6 ? 9 : smax(smax(p[0] - 0.722, cowl(p[0]) - p[2], 0.05), p[2] - 0.5, 0.1)));
    const mouth = cut(nose(loop([[-0.1, 0.262], [0.18, 0.262], [0.3, 0.244], [0.42, 0.21], [0.58, 0.204], [0.7, 0.222], [0.782, 0.278], [0.806, 0.342, 1], [0.7, 0.387, 1], [0.35, 0.385], [0, 0.37], [-0.1, 0.372]], 6))), lip = cut(nose(loop([[-0.1, 0.176], [0.24, 0.174], [0.4, 0.158], [0.58, 0.154], [0.73, 0.17], [0.836, 0.24], [0.88, 0.352, 1], [0.8, 0.392, 1], [0.74, 0.35, 1], [0.6, 0.3], [0.3, 0.262], [0.22, 0.208], [-0.1, 0.208]], 6)));
    const slot = !hi ? -1 : cut(nose(loop([[-0.1, 0.212], [0.14, 0.212], [0.19, 0.248], [-0.1, 0.248]], 4)));
    const lampIn = [[0.45, -2.03, 1], [0.6, -1.965], [0.74, -1.85], [0.845, -1.69], [0.9, -1.475, 1], [0.79, -1.6], [0.67, -1.745], [0.55, -1.875]], lamp = cut(plan(loop(lampIn, 6), -2.2, -1.3)), blade = cut(plan(loop([[0.462, -2.012, 1], [0.545, -1.975], [0.655, -1.86], [0.735, -1.735, 1], [0.7, -1.735, 1], [0.6, -1.845], [0.54, -1.905]], 5), -2.2, -1.3));
    const cell = !hi ? [] : [cut(plan(loop([[0.69, -1.845, 1], [0.745, -1.785, 1], [0.79, -1.715, 1], [0.755, -1.7, 1], [0.725, -1.74, 1]], 2), -2.2, -1.3)), cut(plan(loop([[0.805, -1.69, 1], [0.84, -1.62, 1], [0.862, -1.555, 1], [0.83, -1.57, 1], [0.78, -1.65, 1]], 2), -2.2, -1.3))];
    // THE STRIPES: two bands down the middle of the bonnet that open out like water over the nose, from lamp to lamp; two more over the tail
    const fan = (z) => 0.172 + 0.36 * ss(-1.62, -1.97, z) ** 1.3 + 0.6 * ss(-1.92, -2.04, z), out_ = cut((p) => (p[2] < -0.9 && p[1] > 0.36 ? max(p[0] - fan(p[2]), 0.428 + 0.13 * ss(0.25, 0.82, p[0]) ** 2.2 - p[1]) : p[2] > 0.6 && p[2] < 2.2 && p[1] > 0.86 ? p[0] - 0.172 : 9)), lamp0 = top(0.45, -2.028), seamF = (x) => 0.466 + (lamp0 - 0.466) * (abs(x) / 0.45) ** 2.2, inner = cut((p) => (p[2] < 0 ? max(p[0] - 0.02, seamF(p[0]) - p[1]) : p[0] - 0.02));
    // the hip: the way in for the engine's air
    const hip = cut(flank(loop([[0.545, 0.812], [0.512, 0.72], [0.53, 0.63], [0.6, 0.595], [0.672, 0.63], [0.7, 0.72], [0.69, 0.81], [0.625, 0.858]], 6)));
    // THE DECK: a dark shield between the sails; in it a painted well behind the hoop, and the glass over the engine
    const shield = cut(plan(loop([[-0.1, 0.665, 1], [0.33, 0.665, 1], [0.375, 0.69], [0.475, 0.98], [0.478, 1.2], [0.4, 1.5], [0.27, 1.73], [0.14, 1.79], [-0.1, 1.795, 1]], 6), 0.55, 1.95)), well = cut(plan(loop([[-0.1, 0.675, 1], [0.3, 0.675, 1], [0.315, 0.7], [0.285, 1.0], [0.26, 1.03, 1], [-0.1, 1.03, 1]], 5), 0.55, 1.95)), pane = cut(plan(loop([[-0.1, 1.14, 1], [0.27, 1.14], [0.34, 1.18], [0.32, 1.4], [0.24, 1.61], [0.13, 1.66], [-0.1, 1.665, 1]], 6), 0.55, 1.95));
    // THE TAIL: a dark slit from corner to corner with the lamps in its ends, a wide low grille, and everything under it black
    const band = cut(rear(loop([[-0.1, 0.815], [0.5, 0.806], [0.8, 0.782], [0.876, 0.788], [0.895, 0.818], [0.85, 0.851], [0.5, 0.876], [-0.1, 0.888]], 6))), red = [cut(rear(loop([[0.5, 0.843, 1], [0.862, 0.82, 1], [0.88, 0.827, 1], [0.852, 0.842, 1], [0.5, 0.866, 1]], 3))), cut(rear(loop([[0.6, 0.822, 1], [0.866, 0.803, 1], [0.872, 0.811, 1], [0.6, 0.831, 1]], 3)))];
    const grille = cut(rear(loop([[-0.1, 0.545], [0.3, 0.55], [0.54, 0.572], [0.71, 0.625], [0.77, 0.69], [0.7, 0.71], [0.45, 0.676], [0.2, 0.668], [-0.1, 0.668]], 6))), under = cut(rear((x, y) => y - 0.455 + 0.05 * ss(0.3, 0.75, x) + 0.16 * ss(0.72, 0.95, x))), trail = cut(rear(loop([[-0.1, 0.505], [0.32, 0.51], [0.58, 0.535], [0.77, 0.6], [0.85, 0.7], [0.82, 0.74], [0.77, 0.7], [0.5, 0.6], [-0.1, 0.58]], 6)));
    // the seams: door, bonnet, the panel at the foot of the sail
    const seams = hi, sw = hi ? 0.0022 : 0.005, d0 = curve([[0.15, -0.65], [0.36, -0.715], [0.58, -0.7], [0.72, -0.645], [0.8, -0.585]]), d1 = curve([[0.15, 0.4], [0.35, 0.455], [0.52, 0.5], [0.64, 0.472], [0.75, 0.42], [0.82, 0.395]]), lidX = curve([[-1.9, 0.64], [-1.65, 0.745], [-1.3, 0.742], [-1.0, 0.758], [-0.7, 0.775]]);
    const door = (p) => (p[0] < 0.6 || p[1] > 0.83 ? 9 : p[2] < -0.1 ? p[2] - d0(p[1]) : d1(p[1]) - p[2]), lid = (p) => (p[2] > -0.68 || p[1] < 0.4 ? -9 : min(p[2] < -1.85 ? p[1] - seamF(p[0]) : 9, lidX(p[2]) - p[0]));
    const seam = seams ? [cut((p) => door(p) - sw), cut((p) => door(p) + sw), cut((p) => lid(p) - sw), cut((p) => lid(p) + sw)] : null;
    const K = { // the kinds of hole and pocket
      arch: { floor: null, wall: RUBBER, dir: (p) => [0.59 - p[0], 0, 0] }, cabin: { floor: null, wall: (p) => (p[2] > 0.3 ? TRIM : p[2] < -0.72 ? TRIM : PAINT), dir: (p) => (p[2] > 0.3 ? [-0.09 * ss(0.4, 0.68, p[0]), -0.03, 0.07 * ss(0.3, 0.46, p[2])] : [-0.012, -0.045, 0]) },
      mouth: { floor: RUBBER, wall: (p) => (p[1] < 0.31 || p[0] > 0.76 ? STRIPE : PAINT), dir: (p) => [-0.25 * max(0, p[0] - 0.55), 0, 0.13] }, slot: { floor: RUBBER, wall: PAINT, dir: () => [0, 0, 0.09] },
      lamp: { floor: LENS, wall: TRIM, dir: () => [-0.004, -0.014, 0.006] }, blade: { floor: DRL, wall: DRL, over: 1, dir: () => [0, -0.004, 0.001] }, cell: { floor: HEAD, wall: METAL, over: 1, dir: () => [-0.006, -0.02, 0.009] },
      hip: { floor: RUBBER, wall: TRIM, dir: (p) => [-0.075 - 0.4 * max(0, p[0] - 0.84), -0.01, 0.02] }, shield: { floor: TRIM, wall: PAINT, dir: () => [0, -0.02, 0] },
      bay: { floor: null, wall: TRIM, over: 1, dir: () => [0, -0.045, 0] }, pane: { floor: LENS, glass: true, wall: TRIM, over: 1, dir: () => [0, -0.021, 0] },
      band: { floor: LENS, wall: TRIM, dir: () => [0, 0, -0.05] }, red: { floor: TAIL, wall: TAIL, over: 1, dir: () => [0, 0, -0.014] }, grille: { floor: RUBBER, wall: RUBBER, dir: () => [0, 0, -0.1] }, under: { floor: TRIM, wall: PAINT, dir: (p) => [0, 0, -0.045] },
    };
    const deep = (p) => [-0.09 * p[0], (0.93 + 0.055 * ss(0.68, 1.03, p[2])) - p[1], 0]; K.well = { floor: PAINT, wall: (p) => (p[2] < 0.69 ? LENS : PAINT), over: 2, dir: deep }; K.wellS = { ...K.well, floor: STRIPE };
    const bed = cut((p) => (p[2] < 1.9 || p[1] < 0.86 ? 9 : max(p[0] - 0.504, 2.124 - 0.05 * (p[0] / 0.5) ** 2 - p[2]))); K.bed = { floor: TRIM, wall: TRIM, dir: () => [0, -0.016, -0.005] };
    const kind = (p, on) => {
      if (on[arches]) return K.arch; if (on[cabin]) return K.cabin; const stripe = on[out_] && !on[inner];
      if (p[2] < -1.4) { if (on[mouth]) return K.mouth; if (on[slot]) return K.slot; if (on[lamp]) return on[blade] ? K.blade : on[cell[0]] || on[cell[1]] ? K.cell : K.lamp; if (on[lip]) return STRIPE; }
      if (on[hip]) return K.hip; if (p[2] > 0.5) { if (on[well] && on[shield]) return stripe ? K.wellS : K.well; if (on[pane]) return hi ? K.bay : K.shield; if (on[shield]) return K.shield; }
      if (on[bed]) return K.bed; if (p[2] > 1.7 && p[1] < 0.9) { if (on[red[0]] || on[red[1]]) return K.red; if (on[band]) return K.band; if (on[grille]) return K.grille; if (on[under]) return K.under; if (on[trail]) return STRIPE; }
      if (seams && ((on[seam[0]] && !on[seam[1]]) || (on[seam[2]] && !on[seam[3]] && (p[0] < 0.45 || p[2] > -1.75)))) return RUBBER; return stripe ? STRIPE : PAINT;
    };
    const na = hi ? Math.round(mix(20, 118, q)) : Math.round(24 + 44 * q), nb = hi ? Math.round(mix(12, 44, q)) : Math.round(11 + 18 * q); const dense = (n, top_, w) => { const f = [0]; for (let i = 0; i < 400; i++) f.push(f[i] + w((i / 400) * top_)); const out = []; for (let k = 0, i = 0; k < n; k++) { const v = (k / (n - 1)) * f[400]; while (i < 399 && f[i + 1] < v) i++; out.push(k === n - 1 ? top_ : ((i + (v - f[i]) / (f[i + 1] - f[i])) / 400) * top_); } return out; }; // more lines where the form turns fast: along the foot of the sails and over the hips
    yield* carve(m, g, S, dense(na, S.M - 1, (a) => 1 + 0.9 * exp(-(((a - 43) / 9) ** 2))), dense(nb, S.R - 1, (b) => 1 + 0.9 * exp(-(((b - 13.5) / 4) ** 2))), cuts, kind);
    if (hi) { yield; const glass = { floor: LENS, glass: true, wall: LENS, dir: K.pane.dir }; yield* carve({ mirrorX: () => {}, room: () => {} , c: 0, s: [], i: [] }, g, S, lin(40, 66, 27), lin(10, S.R - 1, 21), [{ d: cuts[pane].d }], (p, on) => (on[0] ? glass : null)); }

    // ---------------------------------------------------------------- UNDER IT: arches closed at the back, the floor, a splitter and the blades of the sill
    m.mirrorX(() => {
      for (const [z, r, A] of [[ZF, RF, AF], [ZR, RR, AR]]) m.surf((a, k) => { const t = clamp(a, 0, PI), low = a < 0 || a > PI; return [0.591, mix(r, low ? 0.1 : r + sin(t) * (A + 0.01), low ? 1 : k), z + cos(t) * (A + 0.01) * (low ? 1 : k)]; }, [-0.01, ...lin(0, PI, far(15, 8)), PI + 0.01], [0, 1], RUBBER);
      m.surf((z, k) => { const near_ = min(abs(z - ZF) / AF, abs(z - ZR) / AR); return [k * mix(0.592, max(0.4, S.at(clamp(NC + (z - ZA) / (ZB - ZA) * (NM - 1), 8, 64), 0)[0] - 0.01), ss(1, 1.01, near_)) * (1 - 0.25 * ss(1.8, 2.2, abs(z))), 0.125 + 0.2 * ss(1.6, 2.2, z), z]; }, [-2.16, -2, -1.8, ZF - AF - 0.012, ZF - AF, ZF + AF, ZF + AF + 0.012, 0, ZR - AR - 0.012, ZR - AR, ZR + AR, ZR + AR + 0.012, 2, 2.2], [0, 1], RUBBER);
      // the splitter follows the chin round to the wheel, and turns up there
      const chin = (a) => S.at(a, 0.6), aE = NC * 0.98, sp = (a, k) => { const p = chin(a), o = 0.022 + 0.02 * ss(5, 12, a), n = [p[3], p[5]], l = hypot(...n) || 1, x = p[0] + (n[0] / l) * o, z = p[2] + (n[1] / l) * o, up = 0.05 * ss(8, aE, a); return k === 0 ? [p[0] - (n[0] / l) * 0.08, 0.135, p[2] - (n[1] / l) * 0.08] : k === 1 ? [x, 0.108 + up, z] : k === 2 ? [x, 0.092 + up * 0.4, z] : [p[0] - (n[0] / l) * 0.12, 0.092, p[2] - (n[1] / l) * 0.12]; };
      for (const k of [0, 1, 2]) m.surf((a, t) => { const p = sp(a, k), e = sp(a, k + 1); return p.map((v, d) => mix(v, e[d], t)); }, lin(0, aE, far(22, 9)), [0, 1], TRIM);
      // THE BLADE: thin at the front wheel, broad and turned up before the rear one
      const zs = lin(ZF + AF + 0.012, ZR - AR - 0.012, far(24, 9)), yt = (z) => mix(0.165, 0.262, ss(-0.75, 0.95, z) ** 1.3), rows = (z) => { const u = ss(-0.86, 0.9, z), p = side(z, yt(z)), X = side(z, 0.42)[0]; return [[p[0] - 0.006, yt(z)], [X - 0.004 + 0.022 * u, 0.145 + 0.03 * u], [X + 0.0 + 0.024 * u, 0.13 + 0.026 * u], [X - 0.02 + 0.014 * u, 0.112 + 0.012 * u], [0.6, 0.105]].map(([x, y]) => [x, y, z]); };
      for (const [k, s] of [[0, RIM], [1, RIM], [2, TRIM], [3, TRIM]]) m.surf((z, t) => { const r = rows(clamp(z, zs[0], zs[zs.length - 1])); return r[k].map((v, d) => mix(v, r[k + 1][d], t)); }, zs, [0, 1], s);
    });
    yield;

    // ---------------------------------------------------------------- THE SCREEN: glass wrapped round the front of the cabin, in one frame from foot to foot
    const W = (a, k) => { const b = abs(a), x0 = 0.73 * a, z0 = cowl(x0) + 0.042, y0 = 0.792 - 0.02 * b * b, x1 = 0.572 * a * (1 - 0.02 * b), z1 = -0.235 + 0.12 * b ** 2.2, y1 = 1.172 - 0.05 * b ** 2.6, h = 0.045 * sin(PI * clamp(k, 0, 1)); return [mix(x0, x1, k) + a * h * 0.5, mix(y0, y1, k) + h * 0.75, mix(z0, z1, k) - h * 0.65 * (1 - 0.6 * b)]; };
    const N = (a, k) => { const e = 1e-3, p = V(W(a, k)); return V(W(a + e, k)).sub(p).cross(V(W(a, k + e)).sub(p)).normalize().negate(); };
    g.surf(W, lin(-1.0, 1.0, far(25, 9)), lin(-0.02, 1.0, far(11, 5)), LENS);
    const ra = 0.13, rk = 0.12, way = [], nw = far(13, 5); for (const t of lin(-0.09, 1 - rk, nw)) way.push([1, t]); for (const t of lin(0, PI / 2, far(8, 4)).slice(1)) way.push([1 - ra + ra * cos(t), 1 - rk + rk * sin(t)]); for (const t of lin(1 - ra, 0, far(9, 4)).slice(1)) way.push([t, 1]);
    const all = [...way, ...way.slice(0, -1).reverse().map(([a, k]) => [-a, k])], bar = all.map(([a, k], i) => { const p = V(W(a, k)), u = V(W(...all[max(0, i - 1)])), v = V(W(...all[min(all.length - 1, i + 1)])), t = v.sub(u).normalize(), n = N(a, k); if (n.y < 0) n.negate(); const o = new THREE.Vector3().crossVectors(t, n).normalize(); if (o.dot(new THREE.Vector3(a, k > 0.8 ? 1 : 0, k > 0.8 ? 0.6 : 0)) < 0) o.negate(); return { p, n, o }; });
    const strip = (pts, s) => { for (let j = 0; j < pts.length - 1; j++) m.surf((i, t) => { const n0 = clamp(Math.floor(i), 0, bar.length - 2), f = i - n0, at = (q_) => { const b = bar[q_], u = mix(pts[j][0], pts[j + 1][0], t), v = mix(pts[j][1], pts[j + 1][1], t); return [b.p.x + b.o.x * u + b.n.x * v, b.p.y + b.o.y * u + b.n.y * v, b.p.z + b.o.z * u + b.n.z * v]; }, A = at(n0), E = at(n0 + 1); return A.map((v, d) => mix(v, E[d], f)); }, bar.map((_, i) => i), [0, 1], s); };
    strip([[-0.004, 0.006], [0.008, 0.013], [0.028, 0.013], [0.041, 0.002]], PAINT); strip([[0.041, 0.002], [0.042, -0.018], [0.026, -0.034], [-0.012, -0.03], [-0.02, -0.006]], TRIM); strip([[-0.034, 0.003], [-0.004, 0.006]], TRIM);
    m.surf((x, t) => { const z = cowl(x) + 0.052 * t; return [x, 0.755 + 0.02 * t, z - 0.004]; }, lin(-0.72, 0.72, far(23, 9)), [0, 1], RUBBER); // the trough where the wipers lie
    if (hi) for (const [a0, a1, k1] of [[0.62, -0.12, 0.055], [-0.1, -0.72, 0.075]]) { m.tube(lin(0, 1, 6).map((t) => { const p = W(mix(a0, a1, t), 0.02 + k1 * sin(t * 2.2)), n = N(mix(a0, a1, t), 0.05); return [p[0] + n.x * 0.012, p[1] + abs(n.y) * 0.012, p[2] - abs(n.z) * 0.012, 0.005, 0.007]; }), RUBBER, 9, 5); }
    m.mirrorX(() => { // the little fixed window in the corner of the door, and the mirror in front of it
      const T3 = [[-0.655, 0.775], [-0.36, 0.768], [-0.36, 0.972]]; m.surf((u, v) => { const z = mix(T3[0][0], T3[1][0], u), y = mix(mix(T3[0][1], T3[1][1], u), mix(0.8, T3[2][1], u), v); return [0.734 - (y - 0.77) * 0.34, y, z]; }, lin(0, 1, 4), [0, 1], LENS); m.surf((v, k) => [0.736 - v * 0.066 + 0.004 * k, 0.768 + 0.204 * v, -0.368 + 0.016 * k], [0, 1], [0, 1], TRIM);
      const z = -0.56, X = 1.005, Y = 0.9; m.tube([[0.86, 0.745, z - 0.03, 0.018, 0.045], [0.9, 0.79, z - 0.02, 0.014, 0.036], [0.935, 0.846, z - 0.005, 0.02, 0.034], [0.955, 0.866, z, 0.03, 0.02]], TRIM, far(9, 4), far(9, 5));
      const shell = (rx, ry, dz) => [[X, Y, z - 0.105 + dz, 0.02, 0.01], [X, Y, z - 0.085 + dz, 0.07 * rx, 0.03 * ry], [X, Y, z - 0.04 + dz, 0.104 * rx, 0.046 * ry], [X, Y, z + 0.02 + dz, 0.112 * rx, 0.052 * ry], [X, Y, z + 0.028 + dz, 0.104 * rx, 0.046 * ry]]; m.tube(shell(1, 1, 0), PAINT, far(13, 6), far(20, 9), 0.82); m.tube([[X, Y, z + 0.022, 0.104, 0.046], [X, Y, z + 0.0225, 0.003, 0.003]], LENS, 2, far(20, 9), 0.82); m.box(X - 0.01, Y - 0.05, z - 0.03, 0.17, 0.012, 0.11, TRIM);
    });
    yield;

    // ---------------------------------------------------------------- THE CABIN, open to the sky: black and red leather
    if (some) {
      const nx = far(9, 5); m.surf((z, x) => [x * 0.7, 0.24, z], [-0.75, 0.56], [-1, 1], CLOTH);
      m.surf((x, t) => { const y = mix(0.24, 1.085, t); return [x * mix(0.68, 0.45, ss(0.74, 1.06, y)), y, 0.585 - 0.02 * t]; }, lin(-1, 1, nx), [0, 0.6, 1], CLOTH); // the wall behind
      m.surf((x, t) => { const p = [[0.772, -1.02], [0.8, -0.8], [0.802, -0.58], [0.785, -0.49], [0.73, -0.45], [0.62, -0.52], [0.42, -0.7]], i = clamp(Math.floor(t), 0, 5), f = t - i, hump = 0.03 * exp(-(((x - 0.36) / 0.17) ** 2)) * ss(0.5, 2.5, t) * (1 - ss(4, 5, t)); return [x * 0.93 * (1 - 0.32 * (1 - ss(0, 1.6, t))), mix(p[i][0], p[i + 1][0], f) + hump, mix(p[i][1], p[i + 1][1], f)]; }, lin(-0.76, 0.76, far(17, 7)), [0, 1, 2, 3, 4, 5, 6], CLOTH);
      m.box(0, 0.44, 0.0, 0.13, 0.26, 1.1, CLOTH); m.box(0, 0.575, -0.05, 0.09, 0.012, 0.6, METAL);
      m.mirrorX(() => { m.surf((z, t) => [mix(0.712, 0.69, ss(0, 0.4, t)), mix(0.74, 0.26, t), z], [-0.75, -0.2, 0.3, 0.56], [0, 0.35, 0.36, 1], CLOTH); m.surf((z, t) => [0.688, mix(0.67, 0.55, t), z], [-0.5, 0.45], [0, 1], CALIPER); });
      m.geo(new THREE.TorusGeometry(0.17, 0.016, 7, far(26, 14)).rotateX(-0.42).translate(0.36, 0.735, -0.27), CLOTH); m.box(0.36, 0.735, -0.27, 0.3, 0.03, 0.02, TRIM, { rx: -0.42 }); m.ball(0.36, 0.735, -0.27, 0.05, 0.05, 0.03, TRIM, 10, 6);
      for (const x of [-0.36, 0.36]) { // a seat: a red heart between black bolsters, a thin head rest that stands free, and the fairing behind it
        const body = (w, l, s, d) => m.tube([[x, 0.36, -0.08, w, 0.05], [x, 0.4, 0.06, w, d], [x, 0.39, 0.24, w, d], [x, 0.5, 0.35, w, d * 0.9], [x, 0.68, 0.41, w * 0.97, d * 0.8], [x, 0.84, 0.455, w * 0.86, d * 0.7], [x, 0.885, 0.468, w * 0.6, d * 0.4]].map(([a, y, z, u, v], i) => [a, y + (i < 3 ? l : l * 0.3), z - (i < 3 ? 0 : l), u, v]), s, far(16, 9), far(14, 8), 0.7);
        body(0.225, 0, CLOTH, 0.075); body(0.1, 0.008, CALIPER, 0.072); if (hi) for (const e of [-1, 1]) m.tube([[x + e * 0.104, 0.487, 0.1, 0.003, 0.004], [x + e * 0.104, 0.482, 0.22, 0.003, 0.004], [x + e * 0.104, 0.6, 0.312, 0.003, 0.004], [x + e * 0.1, 0.76, 0.372, 0.003, 0.004], [x + e * 0.088, 0.86, 0.41, 0.003, 0.004]], STRIPE, 12, 4);
        m.tube([[x, 0.89, 0.462, 0.07, 0.02], [x, 0.92, 0.462, 0.1, 0.034], [x, 1.0, 0.475, 0.108, 0.036], [x, 1.05, 0.49, 0.085, 0.03], [x, 1.066, 0.496, 0.03, 0.012]], CLOTH, far(12, 7), far(14, 8), 0.75);
        if (hi) m.tube([[x, 0.93, 0.47, 0.06, 0.05], [x, 0.955, 0.5, 0.125, 0.085], [x, 0.975, 0.56, 0.135, 0.1], [x, 0.985, 0.64, 0.13, 0.1]], TRIM, 7, 12, 0.8); // the fairing: it runs back under the hoop
      }
      if (driver) { const x = 0.36; m.tube([[x, 0.5, 0.24, 0.17, 0.11], [x, 0.7, 0.32, 0.215, 0.115], [x, 0.8, 0.345, 0.15, 0.09], [x, 0.85, 0.345, 0.07, 0.07]], CLOTH, far(10, 6), far(12, 8)); m.ball(x, 0.958, 0.33, 0.122, 0.132, 0.148, RIM, far(20, 12), far(14, 9)); m.ball(x, 0.963, 0.292, 0.112, 0.066, 0.13, LENS, far(16, 12), 8); m.surf((t, k) => { const a = mix(-0.35, 2.5, t), r = 0.1345; return [x + (k - 0.5) * 0.05, 0.958 + sin(a) * r, 0.33 - cos(a) * r * 1.12]; }, lin(0.24, 1, far(12, 6)), [0, 1], STRIPE);
        for (const s of [-1, 1]) { m.tube([[x + s * 0.18, 0.77, 0.325, 0.055, 0.055], [x + s * 0.25, 0.65, 0.2, 0.05, 0.05], [x + s * 0.235, 0.645, 0.02, 0.043, 0.043], [x + s * 0.17, 0.735, -0.2, 0.036, 0.036]], CLOTH, far(12, 6), far(10, 6)); m.ball(x + s * 0.165, 0.748, -0.245, 0.034, 0.045, 0.045, RUBBER, 10, 7); } }
    }
    yield;

    // ---------------------------------------------------------------- THE ENGINE under its glass: a wide V, two red covers, one silver plenum
    if (hi) {
      m.surf((x, z) => [x, 0.6, z], [-0.37, 0.37], [1.08, 1.72], RUBBER); for (const [x0, z0, x1, z1] of [[-0.36, 1.1, 0.36, 1.1], [-0.15, 1.69, 0.15, 1.69]]) m.surf((x, y) => [x, y, z0 + 0 * z1], [x0, x1], [0.58, 0.88], RUBBER);
      m.mirrorX(() => { m.surf((z, t) => { const x = mix(0.36, 0.15, ss(1.35, 1.72, z)); return [x, mix(0.58, top(x, z) - 0.03, t), z]; }, lin(1.08, 1.7, 8), [0, 1], RUBBER); m.box(0.17, 0.79, 1.36, 0.13, 0.05, 0.4, CALIPER, { rz: -0.35 }); for (let k = 0; k < 3; k++) { m.box(0.165, 0.822, 1.24 + k * 0.12, 0.1, 0.014, 0.05, METAL, { rz: -0.35 }); m.tube([[0.05, 0.85, 1.24 + k * 0.12, 0.024, 0.024], [0.1, 0.855, 1.24 + k * 0.12, 0.024, 0.024], [0.15, 0.8, 1.24 + k * 0.12, 0.024, 0.024]], RIM, 6, 8); } });
      m.tube([[0, 0.845, 1.16, 0.045, 0.034], [0, 0.85, 1.36, 0.06, 0.04], [0, 0.845, 1.55, 0.045, 0.034]], METAL, 8, 12);
    }
    // black slats across the shield, between the well and the glass
    if (some) for (let k = 0; k < far(4, 2); k++) { const z = 1.05 + k * 0.022 * (hi ? 1 : 2); m.surf((x, t) => [x, top(x, z) - 0.02 + 0.014 * t, z + 0.012 * t], lin(-0.3, 0.3, far(9, 5)), [0, 1], RUBBER); }

    // ---------------------------------------------------------------- MESH in the mouth, the hip and the tail
    if (fine) {
      const net_ = (in_, at, u0, u1, v0, v1, st, wd, s) => { for (const d of [-1, 1]) for (let c0 = u0 - (v1 - v0); c0 < u1 + (v1 - v0); c0 += st) { let from = null; const n = 40, pt = (t) => { const v = mix(v0, v1, t); return [c0 + d * (v - (v0 + v1) / 2) * 0.62, v]; }; for (let i = 0; i <= n; i++) { const [u, v] = pt(i / n), inn = u >= u0 && u <= u1 && in_(u, v) < 0; if (inn && from == null) from = i / n; if ((!inn || i === n) && from != null) { const to = i / n; if (to - from > 0.03) m.surf((t, k) => { const [a, b] = pt(mix(from, to, t)); return at(a + (k - 0.5) * wd, b); }, [0, 0.5, 1], [0, 1], s); from = null; } } } };
      const zF = (x, y) => { let lo = 0, up = NC; const f = (a) => { let l = 0, u = 11; for (let i = 0; i < 10; i++) { const h = (l + u) / 2; if (S.at(a, h)[1] < y) l = h; else u = h; } return S.at(a, l); }; for (let i = 0; i < 12; i++) { const h = (lo + up) / 2; if (f(h)[0] < x) lo = h; else up = h; } return f(lo)[2]; }, memo = new Map(), zf = (x, y) => { const g_ = (i, j) => { const k = i * 100 + j; if (!memo.has(k)) memo.set(k, zF(i * 0.05, 0.18 + j * 0.04)); return memo.get(k); }, a = clamp(abs(x) / 0.05, 0, 17.9), b = clamp((y - 0.18) / 0.04, 0, 5.9), i = Math.floor(a), j = Math.floor(b); return mix(mix(g_(i, j), g_(i + 1, j), a - i), mix(g_(i, j + 1), g_(i + 1, j + 1), a - i), b - j); };
      const M = (x, y) => cuts[mouth].d([abs(x), y, -2]), G = (x, y) => (abs(x) < 0.19 ? 1 : cuts[grille].d([abs(x), y, 2])); yield; net_(M, (x, y) => [x - Math.sign(x) * 0.12 * max(0, abs(x) - 0.55), y, zf(x, y) + 0.06], -0.82, 0.82, 0.2, 0.39, 0.034, 0.0045, TRIM); yield;
      net_(G, (x, y) => [x, y, 2.19 - 0.12 * abs(x) ** 4 * 2.2], -0.78, 0.78, 0.54, 0.715, 0.034, 0.0045, TRIM); m.mirrorX(() => net_((z, y) => cuts[hip].d([0.8, y, z]), (z, y) => [side(z, min(y, 0.78))[0] - 0.045, y, z], 0.5, 0.71, 0.59, 0.86, 0.034, 0.0045, TRIM));
    }
    yield;

    // ---------------------------------------------------------------- THE TAIL
    { const z = 2.235, y = 0.605, o = (k) => lin(0, 2 * PI, far(33, 13)).map((t) => { const cx = cos(t), sx = sin(t), yy = Math.sign(sx) * abs(sx) ** 0.55, xx = Math.sign(cx) * abs(cx) ** 0.4; return [xx * (0.17 + 0.018 * yy) * k , y + yy * 0.047 * (k - (1 - k) * 0.6), 0]; }), ring = (a, b, za, zb, s) => m.surf((i, t) => { const j = clamp(Math.round(i), 0, a.length - 1); return [mix(a[j][0], b[j][0], t), mix(a[j][1], b[j][1], t), mix(za, zb, t)]; }, a.map((_, i) => i), [0, 1], s), A = o(1), E = o(0.93), F = o(0.86);
      ring(A, A, z - 0.12, z + 0.018, METAL); ring(A, E, z + 0.018, z + 0.026, RIM); ring(E, F, z + 0.026, z - 0.1, METAL); m.box(0, y, z - 0.09, 0.33, 0.085, 0.005, RUBBER); for (const x of [-0.062, 0.062]) { m.cyl(x, y, z - 0.05, 0.037, 0.037, 0.09, METAL, 'z', far(18, 9), true); m.cyl(x, y, z - 0.03, 0.034, 0.034, 0.01, RUBBER, 'z', far(18, 9)); } lamps.pipe.push([0, y, z + 0.05]); }
    tag(c, [0, 0.42, 2.2], 1, 'ALI-06', 0.34, 0.09, 0.0075);
    m.mirrorX(() => {
      for (const x of [0.2, 0.36, 0.54, 0.7]) plate(c, m, x, [[1.72, 0.17], [2.1, 0.15], [2.2, 0.19], [2.22, 0.33], [2.16, 0.4], [1.8, 0.4]], 0.012, TRIM, 0.05);
      m.surf((x, t) => [x, 0.2 + 0.1 * t, 2.21 - 0.05 * (x / 0.8) ** 2 - 0.02 * t], lin(0, 0.8, 6), [0, 0.12], TRIM); m.box(0.47, 0.345, 2.185, 0.2, 0.012, 0.03, TAIL, { ry: 0.12 });
      const p = [0.7, 0.835, 2.2]; lamps.tail.push(p); lamps.head.push([0.68, 0.6, -1.9]);
    });
    // the little wing that rises out of the lip between the lamps
    { const [, y0, z0] = aliseo.wing.at, xs = lin(-0.5, 0.5, 11), zE = (x, u) => mix(2.128 - 0.05 * (x / 0.5) ** 2, 2.262 - 0.032 * (x / 0.5) ** 2, u), H = [0, 0.5, 1].map((u) => xs.map((x) => top(x, min(zE(x, u), 2.25 - 0.03 * (x / 0.5) ** 2)))), h = (x, u) => { const f = clamp((x + 0.5) * 10, 0, 9.999), i = Math.floor(f), v = clamp(u, 0, 1) * 2, j = min(1, Math.floor(v)), g_ = (k) => mix(H[k][i], H[k][i + 1], f - i); return mix(g_(j), g_(j + 1), v - j); };
      const f = (x, t) => { const u = t < 1 ? t : 2 - t; return [x, h(x, u) + (t < 1 ? 0.001 + 0.006 * max(0, u - 0.6) / 0.4 : -0.011 + 0.004 * u) - y0, zE(x, u) + 0.012 * max(0, u - 0.8) * 5 - z0]; }; for (const [x0, x1, s] of [[-0.5, -0.172, PAINT], [-0.172, -0.02, STRIPE], [-0.02, 0.02, PAINT], [0.02, 0.172, STRIPE], [0.172, 0.5, PAINT]]) aero.surf(f, lin(x0, x1, far(5, 3)), hi ? [0, 0.35, 0.7, 0.995, 1.005, 1.5, 2] : [0, 0.5, 0.995, 1.005, 2], s);
      for (const s of [-1, 1]) aero.surf((t, k) => { const a = f(s * 0.5, t), b = f(s * 0.5, 2 - t); return a.map((v, d) => mix(v, b[d], k)); }, [0, 0.5, 0.995], [0, 1], PAINT); if (hi) for (const s of [-1, 1]) stay.box(s * 0.3, -0.075, 0.03, 0.05, 0.1, 0.018, TRIM); }
    yield;

    // ---------------------------------------------------------------- THE HARD ROOF, for rain: the last pieces of the body and of the glass, so they can be left out
    shut.body = m.i.length; shut.glass = g.i.length;
    { const R = (x, t) => { const a = x / 0.61, b = abs(a), h0 = W(a * 1.0, 1), z = mix(-0.205 + 0.12 * b ** 2.2, 0.535, t), y = mix(h0[1] + 0.012, 1.14 - 0.045 * b ** 3, t) + 0.028 * sin(PI * t); return [x * (1 + 0.03 * sin(PI * t)), y, z]; }, nt = lin(0, 1, far(9, 4));
      for (const [x0, x1, s] of [[-0.6, -0.172, PAINT], [-0.172, -0.02, STRIPE], [-0.02, 0.02, PAINT], [0.02, 0.172, STRIPE], [0.172, 0.6, PAINT]]) m.surf(R, lin(x0, x1, far(7, 3)), nt, s); m.surf((x, t) => { const p = R(x, t); return [p[0], p[1] - 0.02, p[2]]; }, lin(-0.59, 0.59, 7), nt, CLOTH);
      m.mirrorX(() => { m.surf((t, k) => { const p = R(0.6, t); return [p[0] + 0.012 * sin(k * PI * 0.5), p[1] - 0.045 * k, p[2]]; }, nt, [0, 0.5, 1], PAINT); g.surf((t, k) => { const p = R(0.6, mix(0.0, 1, t)), z = mix(-0.36, 0.5, t), y0 = 0.765, x0 = 0.728; return [mix(x0, p[0], k) + 0.02 * sin(PI * k), mix(y0, p[1] - 0.03, k), mix(z, mix(-0.12, 0.5, t), k)]; }, lin(0, 1, far(9, 4)), lin(0, 1, far(6, 3)), LENS); }); }
  },
};

// ---------------------------------------------------------------- its wheel: five pairs of spokes, wide open between them, the pair parting on its way to the rim
export function twin({ m, rr, h, q, lin, lathe, RIM, TRIM, RUBBER, METAL }) {
  const TAU = PI * 2, R = rr - 0.014; lathe([[h - 0.001, rr], [h - 0.004, rr - 0.012], [h - 0.03, R - 0.004], [h - 0.06, R - 0.012]], RIM);
  const x = (t) => h - 0.052 + 0.044 * max(0, t) ** 1.7;
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
    const a0 = (k / 5) * TAU, f = (t, v) => { const r = 0.03 + (R - 0.026) * t, sp = s * (0.0155 + 0.017 * ss(0.1, 1, t)), u = (v - 0.5) * mix(0.027, 0.032, t) * (1 + 0.35 * ss(0.82, 1, t)); return [x(t) - (s * (v - 0.5) < 0 ? 0.016 : 0.001) * abs(2 * v - 1), cos(a0) * r - sin(a0) * (sp + u), sin(a0) * r + cos(a0) * (sp + u)]; };
    const n = q > 0.5 ? 9 : 4; m.surf(f, lin(0, 1, n), [0, 0.35, 0.65, 1], RIM); if (q > 0.5) for (const v of [0, 1]) m.surf((t, e) => { const p = f(t, v); return [p[0] - 0.032 * e, p[1], p[2]]; }, lin(0, 1, n), [0, 1], RIM);
  }
  m.cyl(h - 0.05, 0, 0, 0.034, 0.05, 0.03, RIM, 'x', 20); m.cyl(h - 0.034, 0, 0, 0.022, 0.026, 0.01, TRIM, 'x', 14); void METAL; void RUBBER;
  if (q > 0.7) for (let k = 0; k < 5; k++) { const a = ((k + 0.5) / 5) * TAU; m.cyl(h - 0.042, cos(a) * 0.043, sin(a) * 0.043, 0.007, 0.007, 0.014, METAL, 'x', 6); }
}
