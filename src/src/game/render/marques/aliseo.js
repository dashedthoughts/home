// ALISEO V6, the open one. A short nose, two muscular front wings, a wraparound screen, and nobody's roof: behind the seats a painted hoop runs back as two
// sails that close round a glass engine deck and die away into a tail cut off with one stroke. It brings its own body (marques/shell.js): a net of points for
// the form, and every opening, seam and stripe cut into it along a line of its own. Proportion and mood only; every lamp, lip and vent is our drawing.
import { ss, mix, clamp, plate, plateText } from './tools.js';
import { sheet, carve, loop } from './shell.js';

const { PI, hypot, abs, max, min, sin, cos, exp } = Math;
const Z0 = -2.283, Z1 = 2.283, ZF = -1.263, ZR = 1.337, RF = 0.34, RR = 0.36, AF = 0.372, AR = 0.392;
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

// ---------------------------------------------------------------- THE FORM
// Seen from above the car is a rounded box: a short square shouldered nose, a waist at the doors, full hips, a tail cut off. Round that outline stand the net's columns;
// each climbs the flank (h = how far the skin lies inside the outline), turns over the shoulder and runs in to the middle over one height map. Its lines follow what one sees:
// a pair lies on the crease from the front wheel to the hip, one in the fold where the sails meet the haunches.
const ZA = -1.25, ZB = 1.8, NC = 16, NT = 12;
const MZ = [-1.25, -1.17, -1.08, -0.99, -0.9, -0.81, -0.72, -0.62, -0.52, -0.42, -0.32, -0.22, -0.12, -0.02, 0.08, 0.18, 0.27, 0.35, 0.42, 0.48, 0.54, 0.6, 0.66, 0.72, 0.78, 0.84, 0.9, 0.97, 1.04, 1.11, 1.18, 1.25, 1.32, 1.39, 1.46, 1.53, 1.6, 1.67, 1.735, 1.8], NM = MZ.length;
const JT = 15, FOLD = 18; // the row where the top begins, the row in the fold
const half = curve([[-1.25, 0.957], [-0.9, 0.936], [-0.5, 0.915], [0, 0.903], [0.3, 0.905], [0.55, 0.927], [0.75, 0.96], [1.0, 0.979], [1.3, 0.984], [1.55, 0.977], [1.8, 0.95]]); // half the width
const mid = curve([[-2.3, 0.436], [-2.14, 0.48], [-1.95, 0.548], [-1.7, 0.625], [-1.4, 0.705], [-1.1, 0.778], [-0.7, 0.815], [0.6, 0.815], [1.1, 0.835], [1.5, 0.868], [1.8, 0.893], [2.05, 0.914], [Z1, 0.938]]); // the middle of the car, from the side
const wing = curve([[-2.08, 0], [-1.8, 0.018], [-1.5, 0.058], [-1.25, 0.082], [-1.0, 0.07], [-0.7, 0.024], [-0.4, -0.008], [0, -0.014], [0.3, 0.0], [0.6, 0.038], [0.9, 0.084], [1.2, 0.098], [1.5, 0.078], [1.8, 0.042], [2.1, 0.01], [Z1, 0]]), wx = curve([[-2, 0.64], [-1.6, 0.73], [-1.25, 0.775], [-0.8, 0.79], [0.6, 0.84], [1.1, 0.825], [1.5, 0.81], [2, 0.76]]); // how far the wings stand over it, and where
const crown = curve([[Z0, 0.03], [-1.7, 0.012], [-1, 0], [1.1, 0], [1.8, 0.03], [Z1, 0.046]]);
const sail = curve([[0.42, 1.137], [0.62, 1.134], [0.9, 1.095], [1.25, 1.024], [1.55, 0.958], [1.8, 0.903], [2.0, 0.84]]), wide = curve([[0.1, 0.8], [0.5, 0.79], [0.9, 0.745], [1.3, 0.665], [1.6, 0.57], [1.85, 0.46], [2.0, 0.4]]);
/** how high the top of the car is over a place in plan */
const over = (x, z) => { x = abs(x); const d = x - wx(z), y = mid(z) + wing(z) * exp(-((d / (d < 0 ? 0.25 : 0.3)) ** 2)) - crown(z) * (x / 0.85) ** 2; if (z < 0) return y; const u = min(1, x / wide(z)); return smax(y, mix(0.6, sail(z), ss(0.08, 0.42, z)) * (1 - u ** 4.2) ** 0.6 + 0.6 * (1 - (1 - u ** 4.2) ** 0.6) + 0.036 * exp(-(((x - 0.36) / 0.105) ** 2)) * ss(0.44, 0.56, z) * (1 - ss(0.7, 1.12, z)), 0.016); }; // the last piece: a fairing behind each head
// the flank: by station. low edge, crease (how high, how sharp), how far the skin leans in over it and under it, and the shoulder's roundness across and down
const foot = curve([[-1.25, 0.15], [-0.8, 0.165], [0.8, 0.18], [1.3, 0.2], [1.8, 0.29]]), fold = curve([[-1.25, 0.47], [-0.9, 0.485], [-0.4, 0.515], [0.1, 0.55], [0.5, 0.585], [0.9, 0.62], [1.8, 0.62]]), sharp = curve([[-1.3, 0], [-0.95, 0.5], [-0.7, 1], [0.45, 1], [0.8, 0.35], [1.05, 0]]);
const lean = curve([[-1.25, 0.018], [-0.8, 0.05], [-0.4, 0.085], [0, 0.095], [0.4, 0.085], [0.6, 0.055], [0.8, 0.03], [1.1, 0.018], [1.8, 0.014]]), tuck = curve([[-1.25, 0.04], [-0.8, 0.052], [0.4, 0.055], [0.9, 0.045], [1.3, 0.04], [1.8, 0.05]]), rx = curve([[-1.25, 0.17], [-0.8, 0.125], [-0.45, 0.07], [0, 0.05], [0.4, 0.05], [0.6, 0.07], [0.8, 0.115], [1.1, 0.155], [1.5, 0.15], [1.8, 0.1]]), ry = curve([[-1.25, 0.15], [-0.8, 0.105], [-0.45, 0.058], [0, 0.045], [0.4, 0.045], [0.6, 0.06], [0.8, 0.1], [1.1, 0.14], [1.5, 0.125], [1.8, 0.075]]);
const back = curve([[0.3, 0.165], [0.42, 0.113], [0.55, 0.05], [0.7, 0.024], [0.79, 0.034], [0.86, 0.021], [0.9, 0.004], [0.94, 0]]); // the tail, from the side
const rump = (x) => ZB + (Z1 - ZB) * (1 - (abs(x) / half(ZB)) ** 2.9) ** (1 / 2.9); // how far back it ends
const scoop = (y, z) => 0.068 * ss(0.1, 0.6, z) ** 1.3 * (1 - ss(0.63, 0.73, z)) * ss(0.555, 0.66, y) * (1 - ss(0.775, 0.87, y)); // the door is hollowed out towards the opening in the hip
/** a quarter of the outline from above, in even steps: a square shouldered oval */
const corner = (n, A, B, e) => { const P = [], D = [0]; for (let i = 0; i <= 600; i++) { const t = (i / 600) * PI / 2; P.push([A * sin(t) ** (2 / e), B * cos(t) ** (2 / e)]); if (i) D.push(D[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); } return Array.from({ length: n }, (_, k) => { const s = (k / n) * D[600]; let i = 0; while (D[i + 1] < s) i++; const f = (s - D[i]) / (D[i + 1] - D[i]); return [mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f), k / n]; }); };
function net() {
  const at = [...corner(NC, half(ZA), Z0 - ZA, 3.05).map(([x, z, t]) => ({ x, z: ZA + z, c: ZA - 0.45 * cos(t * PI / 2), n: 1 - ss(0.1, 0.95, t), t: 0, s: ZA })), ...MZ.map((z) => ({ x: half(z), z, c: z, n: 0, t: 0, s: z })), ...corner(NT, half(ZB), Z1 - ZB, 2.9).map(([x, z, t]) => ({ x, z: ZB + z, c: ZB + 0.22 * cos(t * PI / 2), n: 0, t: 1 - ss(0.35, 0.9, t), s: ZB })).reverse()];
  return at.map(({ x: X, z: Z, c, n, t, s }) => {
    const L = hypot(X, Z - c), pos = (h) => { const w = 1 - h / L; return [X * w, c + (Z - c) * w]; }, nose = (a, b, e = 0) => mix(mix(a, b, n), e, t);
    const yb = nose(foot(s), 0.13, 0.36), yc = nose(fold(s), 0.345, 0.62), k = sharp(s) * (1 - n) * (1 - t), up = nose(lean(s), 0.012, 0.03), dn = nose(tuck(s), 0.105, 0.05), Rx = nose(rx(s), 0.125, 0.03), Ry = nose(ry(s), 0.075, 0.024), Yt = over(...pos(up + Rx)), y1 = Yt - Ry;
    const h = (y) => { const u = clamp((y - yc) / (y1 - yc), 0, 1), v = clamp((yc - y) / (yc - yb), 0, 1), a = up * mix(u * u, mix(u, u * u, 0.25), k) + dn * mix(v * v, 2 * v - v * v, k) + 0.03 * v ** 7 + scoop(y, t || n ? 9 : Z); let o = t ? mix(a, back(y + (0.938 - Yt)), t) : a; if (!n && !t) for (const [w, r, A] of [[ZF, RF, AF], [ZR, RR, AR]]) o -= 0.009 * exp(-(((hypot(Z - w, y - r) - A) / 0.12) ** 2)); return o; };
    const pin = mix(0.1, 0.03, k), col = [1, 0.84, 0.6, 0.35, 0.14].map((v) => mix(yc, yb, v)).concat([mix(yc, yb, pin), ...[pin, 0.22, 0.46, 0.7, 0.9].map((u) => mix(yc, y1, u))]).map((y) => { const [x, z] = pos(h(y)); return [x, y, z]; }), h0 = h(y1);
    for (const g of [0.3, 0.72, 1.12, 1.42]) { const H = h0 + Rx * (1 - cos(g)), [x, z] = pos(H); col.push([x, over(x, z) - Ry * (1 - sin(min(g, PI / 2))), z]); }
    // the top: even steps to the middle in front, and lines that follow the sails behind
    const ha = h0 + Rx * 1.02, hf = L * (1 - wide(Z) / X), f = ss(-0.5, 0.35, s) * (1 - ss(0.5, 1, 1 - X / half(ZB)) * (s === ZB ? 1 : 0)), even = [0.06, 0.14, 0.24, 0.35, 0.46, 0.57, 0.68, 0.78, 0.87, 0.94, 1].map((e) => mix(ha, L, e)), sails = [...[0.3, 0.66, 0.94].map((e) => mix(ha, hf, e)), ...[1, 0.972, 0.92, 0.84, 0.7, 0.5, 0.26, 0].map((u) => L * (1 - (u * wide(Z)) / X))];
    for (let i = 0; i < 11; i++) { const [x, z] = pos(f > 0 ? mix(even[i], sails[i], f) : even[i]); col.push([i === 10 ? 0 : x, over(x, z), z]); }
    return col;
  });
}
let SHEET = null; const skin = () => (SHEET ||= sheet(net()));

// THE SCREEN, for the body and for the cabin alike: glass wrapped round the front of the seats, in one frame from foot to foot
const cowl = (x) => -1.1 + 0.41 * (abs(x) / 0.73) ** 2.2;
const W = (a, k) => { const b = abs(a), x0 = 0.73 * a, z0 = cowl(x0) + 0.042, y0 = 0.792 - 0.02 * b * b, x1 = 0.572 * a * (1 - 0.02 * b), z1 = -0.235 + 0.12 * b ** 2.2, y1 = 1.172 - 0.05 * b ** 2.6, h = 0.045 * sin(PI * clamp(k, 0, 1)); return [mix(x0, x1, k) + a * h * 0.5, mix(y0, y1, k) + h * 0.75, mix(z0, z1, k) - h * 0.65 * (1 - 0.6 * b)]; };
export const SCREEN = { at: W, /** the way the frame goes, in the glass's own numbers: up one side, round a corner, over the top and down the other */
  frame(nw, nc, nt) { const ra = 0.15, rk = 0.15, way = []; for (const t of lin_(-0.09, 1 - rk, nw)) way.push([1, t]); for (const t of lin_(0, PI / 2, nc).slice(1)) way.push([1 - ra + ra * cos(t), 1 - rk + rk * sin(t)]); for (const t of lin_(1 - ra, 0, nt).slice(1)) way.push([t, 1]); return [...way, ...way.slice(0, -1).reverse().map(([a, k]) => [-a, k])]; } };

export const aliseo = {
  L: Z1 - Z0, wr: RF, wrR: RR, zf: ZF, zr: ZR, tw: 0.25, twR: 0.31, arch: AF, archR: AR, sill: 0.12, poke: [0, 0], style: 'marque', wheel: 'twist', wing: { at: [0, 0.91, 2.18], rise: 0.07, tilt: [-0.14, -0.36] },
  hw: [[Z0, 0.5], [-1.9, 0.86], [-1.25, 0.955], [0, 0.893], [1.3, 0.982], [2.1, 0.9], [Z1, 0.8]], ys: [[Z0, 0.48], [-1.25, 0.77], [0, 0.752], [1.25, 0.858], [Z1, 0.892]], roof: [[-1.08, 0.8], [-0.2, 1.165], [0.3, 1.18], [0.5, 1.128], [1.7, 0.92]],
  seat: { eye: [0.36, 0.95, 0.27], tip: 0.11, base: [0.735, -1.0], head: [1.135, -0.2], wb: 0.74, wt: 0.58, wheel: [0.36, 0.616, -0.17], tilt: 0.42, rim: 0.18, dy: -0.025, style: 'gt', cut: -0.7, roof: 1, sq: 0.4, hood: 0.97, shy: true },
  hue: ['#ffb46a', 0.04, 0.1, 0, 2.2], // the warm rim of its big lens
  opts: { rim: '#a7adb6', caliper: '#a80f18', bend: 1 }, tint: { ROSSO: '#9cc0dc' }, // silver wheels, and on the red the two stripes are pale blue
  *own(c) {
    const { THREE, m, g, aero, stay, q, hi, mid: some, driver, police, lin, lamps, shut } = c, { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, RIM, CLOTH, CALIPER, BLUE } = c, S = skin(), fine = q > 0.9; yield;
    const far = (n, k) => (hi ? n : k), V = (p) => new THREE.Vector3(...p);
    // a point of the flank at a height, for what is laid along it
    const col_ = (z) => { let lo = NC - 3, up = NC + NM + 2; for (let i = 0; i < 16; i++) { const h = (lo + up) / 2; if (S.at(h, 6)[2] < z) lo = h; else up = h; } return lo; }, side = (z, y) => { const a = col_(z); let lo = 0, up = JT - 1; for (let i = 0; i < 18; i++) { const h = (lo + up) / 2; if (S.at(a, h)[1] < y) lo = h; else up = h; } return S.at(a, lo); };

    // and the skin over a place in plan: the point, its normal, and only how high it is
    const over_ = (() => { const T = []; for (let a = 0; a < S.M; a += 1) for (let b = JT - 4; b < S.R; b += 1) { const p = S.at(a, b); T.push([p[0], p[2], a, b]); } return (x, z) => { const X = abs(x); let o = T[0], d = 1e9; for (const t of T) { const e = (t[0] - X) ** 2 + (t[1] - z) ** 2; if (e < d) { d = e; o = t; } } let [, , a, b] = o, best = S.at(a, b), p = best;
      for (let i = 0; i < 9 && d > 1e-9; i++) { const A = S.at(a + 0.01, b), E = S.at(a, b - 0.01), ax = (A[0] - p[0]) * 100, az = (A[2] - p[2]) * 100, bx = (E[0] - p[0]) * -100, bz = (E[2] - p[2]) * -100, D = ax * bz - az * bx, u = X - p[0], v = z - p[2]; if (abs(D) < 1e-9) break; a = clamp(a + clamp((u * bz - v * bx) / D, -0.7, 0.7), 0, S.M - 1.02); b = clamp(b + clamp((ax * v - az * u) / D, -0.7, 0.7), 0.02, S.R - 1); p = S.at(a, b); const e = (p[0] - X) ** 2 + (p[2] - z) ** 2; if (e < d) { d = e; best = p; } } return x < 0 ? [-best[0], best[1], best[2], -best[3], best[4], best[5]] : best; }; })(), top = (x, z) => over_(x, z)[1];

    // ---------------------------------------------------------------- WHAT IS CUT INTO THE SKIN
    const cuts = [], cut = (d) => cuts.push({ d }) - 1, nose = (f) => (p) => (p[2] < -1.5 ? f(p[0], p[1]) : 9), rear = (f) => (p) => (p[2] > 1.7 ? f(p[0], p[1]) : 9), plan = (f, a, b) => (p) => (p[2] > a && p[2] < b && p[1] > 0.4 ? f(p[0], p[2]) : 9), flank = (f) => (p) => (p[0] > 0.55 ? f(p[2], p[1]) : 9);
    const arches = cut((p) => (p[0] < 0.5 ? 9 : min(...[[ZF, RF, AF], [ZR, RR, AR]].map(([z, r, a]) => (p[1] > r ? hypot(p[2] - z, p[1] - r) : abs(p[2] - z)) - a))));
    const cabin = cut((p) => (p[1] < 0.6 ? 9 : smax(smax(p[0] - 0.722, cowl(p[0]) - p[2], 0.05), p[2] - 0.5, 0.1)));
    // THE FACE. A wide mouth, narrow in the middle over a painted block with a slot in it; a pale lip under it that goes round the corner and thins out along the top
    const mouth = cut(nose(loop([[-0.1, 0.3], [0.2, 0.3, 1], [0.275, 0.252], [0.36, 0.212], [0.55, 0.2], [0.68, 0.216], [0.756, 0.278], [0.762, 0.322], [0.716, 0.372], [0.45, 0.381], [0, 0.372], [-0.1, 0.372]], 6)));
    const lip = cut(nose(loop([[-0.1, 0.15], [0.3, 0.147], [0.55, 0.147], [0.7, 0.163], [0.795, 0.228], [0.822, 0.31], [0.79, 0.384], [0.716, 0.418], [0.6, 0.402], [0.48, 0.381, 1], [0.48, 0.3, 1], [0.255, 0.27, 1], [0.165, 0.178, 1], [-0.1, 0.178]], 6)));
    const slot = !hi ? -1 : cut(nose(loop([[-0.1, 0.19], [0.125, 0.19], [0.172, 0.244], [-0.1, 0.246]], 4)));
    const heel = cut((p) => (p[2] < -2.1 || p[2] > -1 ? 9 : p[1] - 0.1 - 0.105 * ss(-2.08, -1.66, p[2]) ** 1.2)); // the black corner ahead of the wheel
    // THE LAMP, traced from above: from its high point behind the wheel's line the inner edge runs nearly straight, bends where the big lens stands and ends in a long dark point towards the middle; the lower edge comes back round the lens and climbs straight up again (what stands in it comes further down)
    const trace = [[0.753,-1.4268,1],[0.7268,-1.418],[0.6759,-1.4301],[0.6569,-1.4542],[0.6431,-1.4855],[0.6204,-1.521],[0.6098,-1.5565],[0.6004,-1.5936],[0.5869,-1.6248],[0.5772,-1.6528],[0.5598,-1.6785],[0.5397,-1.7006],[0.5125,-1.7213],[0.4785,-1.7492],[0.4498,-1.7761],[0.4245,-1.7995],[0.4079,-1.8261],[0.3875,-1.8557],[0.3579,-1.8894],[0.3297,-1.9169],[0.3028,-1.946],[0.2773,-1.9768],[0.2504,-2.0099,1],[0.2842,-2.0167],[0.3239,-2.0116],[0.3742,-1.9967],[0.4117,-1.9815],[0.4395,-1.9738],[0.457,-1.9845],[0.4874,-1.9922],[0.5197,-1.9868],[0.5544,-1.969],[0.5871,-1.9407],[0.6079,-1.9047],[0.6237,-1.87],[0.6382,-1.8332],[0.6464,-1.796],[0.6553,-1.7512],[0.6658,-1.7085],[0.6813,-1.6642],[0.6969,-1.6198],[0.7149,-1.57],[0.7306,-1.5168],[0.743,-1.4753],[0.7527,-1.4417]], lamp = cut(plan(loop(hi ? trace : trace.slice(2, -1).map(([x, z]) => [x, z]), 2), -2.25, -1.25)); // from afar the net is too wide for the blunt end
    // THE STRIPES: two bands down the middle of the bonnet that open out over the nose and close at the lamps; two more over the tail
    const fan = (z) => 0.172 + 0.028 * ss(-1.56, -2.05, z) , under_ = (x) => 0.412 + 0.082 * ss(0.3, 0.64, x) ** 1.4, seamF = (x) => -2.068 + 0.067 * (abs(x) / 0.243) ** 1.3;
    const out_ = cut((p) => (p[2] < -0.9 && p[1] > 0.36 ? max(p[0] - fan(p[2]), under_(p[0]) - p[1]) : p[2] > 0.55 && p[1] > 0.86 ? p[0] - 0.172 : 9)), inner = cut((p) => (p[2] < 0 ? max(p[0] - 0.02, seamF(p[0]) - p[2]) : p[0] - 0.02));
    // the hip: the way in for the engine's air
    const hip = cut(flank((z, y) => { const v = (y - 0.697) / 0.128, u = (z - 0.642 - (y - 0.697) * 0.34) / 0.072; return ((abs(u) ** 2.5 + abs(v) ** 2.5) ** 0.4 - 1) * 0.072; }));
    // THE DECK: the black hoop, a painted well behind it between the two head fairings, and a dark shield between the sails with the glass over the engine
    const hoop = cut((p) => (p[2] > 0.8 || p[2] < 0.3 || p[1] < 0.9 ? 9 : p[2] - 0.59 + 0.1 * ss(0.4, 0.74, p[0])));
    const shield = cut(plan(loop([[-0.1, 1.03, 1], [0.36, 1.03], [0.45, 1.09], [0.47, 1.22], [0.4, 1.5], [0.27, 1.73], [0.14, 1.79], [-0.1, 1.795, 1]], 6), 0.55, 1.95)), well = cut(plan((x, z) => { const u = max(abs(x) - 0.205, 0), v = max(abs(z - 0.795) - 0.13, 0); return hypot(u, v) - 0.03; }, 0.55, 1.95)), pane = cut(plan(loop([[-0.1, 1.1, 1], [0.3, 1.1], [0.375, 1.15], [0.35, 1.4], [0.255, 1.61], [0.13, 1.67], [-0.1, 1.675, 1]], 6), 0.55, 1.95));
    // THE TAIL: a dark slit from corner to corner with the lamps in its ends, a wide low grille, and everything under it black
    const band = cut(rear(loop([[-0.1, 0.815], [0.5, 0.806], [0.76, 0.784], [0.845, 0.787], [0.872, 0.815], [0.836, 0.85], [0.5, 0.876], [-0.1, 0.888]], 6)));
    const grille = cut(rear(loop([[-0.1, 0.545], [0.3, 0.55], [0.54, 0.572], [0.71, 0.622], [0.765, 0.668], [0.752, 0.698], [0.66, 0.694], [0.45, 0.677], [0.2, 0.668], [-0.1, 0.668]], 6))), under = cut(rear((x, y) => y - 0.455 + 0.05 * ss(0.3, 0.75, x) + 0.16 * ss(0.72, 0.95, x))), trail = cut(rear(loop([[-0.1, 0.505], [0.32, 0.51], [0.58, 0.535], [0.775, 0.6], [0.848, 0.69], [0.852, 0.735], [0.822, 0.746], [0.79, 0.715], [0.72, 0.65], [0.5, 0.6], [-0.1, 0.58]], 6)));
    // the seams: door, bonnet, the panel at the foot of the sail
    const seams = hi, sw = hi ? 0.0022 : 0.005, d0 = curve([[0.15, -0.65], [0.36, -0.715], [0.58, -0.7], [0.72, -0.645], [0.8, -0.585]]), d1 = curve([[0.15, 0.4], [0.35, 0.455], [0.52, 0.5], [0.64, 0.472], [0.75, 0.42], [0.82, 0.395]]), lidX = curve([[-1.43, 0.742], [-1.34, 0.765], [-1.2, 0.798], [-1.0, 0.822], [-0.7, 0.8]]);
    const door = (p) => (p[0] < 0.6 || p[1] > 1 ? 9 : p[2] < -0.1 ? p[2] - d0(p[1]) : d1(p[1]) - p[2]), lid = (p) => (p[2] > -0.68 || p[1] < 0.4 ? -9 : p[2] < -1.75 ? p[2] - seamF(p[0]) : lidX(p[2]) - p[0]);
    const seam = seams ? [cut((p) => door(p) - sw), cut((p) => door(p) + sw), cut((p) => lid(p) - sw), cut((p) => lid(p) + sw)] : null;
    const K = { // the kinds of hole and pocket
      arch: { floor: null, wall: RUBBER, dir: (p) => [0.59 - p[0], 0, 0] }, cabin: { floor: null, wall: (p) => (p[2] > 0.3 ? TRIM : p[2] < -0.72 ? TRIM : PAINT), dir: (p) => (p[2] > 0.3 ? [-0.09 * ss(0.4, 0.68, p[0]), -0.03, 0.07 * ss(0.3, 0.46, p[2])] : [-0.012, -0.045, 0]) },
      mouth: { crisp: true, floor: RUBBER, wall: RUBBER, dir: (p) => [-0.45 * max(0, p[0] - 0.5), 0, 0.16] }, slot: { floor: RUBBER, wall: PAINT, dir: () => [0, 0, 0.09] },
      lamp: { crisp: true, floor: RUBBER + 0.2, wall: TRIM, dir: () => [-0.008, -0.026, 0.012], cover: LENS },
      hip: { floor: RUBBER, wall: TRIM, dir: () => [-0.13, -0.01, 0.045] }, shield: { crisp: true, floor: TRIM, wall: PAINT, dir: () => [0, -0.02, 0] },
      bay: { crisp: true, floor: null, wall: TRIM, over: 1, dir: () => [0, -0.045, 0] }, pane: { crisp: true, floor: LENS, glass: true, wall: TRIM, over: 1, dir: () => [0, -0.021, 0] },
      band: { crisp: true, floor: LENS, wall: TRIM, dir: () => [0, 0, -0.05] }, grille: { crisp: true, floor: RUBBER, wall: RUBBER, dir: () => [0, 0, -0.1] }, under: { floor: TRIM, wall: PAINT, dir: (p) => [0, 0, -0.045] },
    };
    const deep = (p) => [0, (0.965 - p[1]) * clamp((0.968 - p[2]) / 0.31, 0, 1) ** 1.7, 0]; K.well = { crisp: true, floor: PAINT, wall: (p) => (p[2] < 0.66 && p[0] < 0.2 ? LENS : p[0] < 0.172 && p[0] > 0.02 ? STRIPE : PAINT), over: 2, dir: deep }; K.wellS = { ...K.well, floor: STRIPE };
    const brink = (x) => rump(x) - 0.057, ledge = cut((p) => (p[2] < 2 || p[1] < 0.8 ? 9 : max(p[0] - 0.504, brink(p[0]) - p[2]))), bed = cut((p) => (p[2] < 1.9 || p[1] < 0.86 ? 9 : max(p[0] - 0.504, 2.124 - 0.05 * (p[0] / 0.5) ** 2 - p[2]))); K.ledge = { crisp: true, floor: null, wall: RUBBER, dir: () => [0, -0.018, 0] }; K.bed = { floor: PAINT, wall: RUBBER, dir: () => [0, -0.016, -0.005] }; K.bedS = { ...K.bed, floor: STRIPE };
    const kind = (p, on) => {
      if (on[arches]) return K.arch; if (on[cabin]) return K.cabin; const stripe = on[out_] && !on[inner];
      if (p[2] < -1.4) { if (on[mouth]) return K.mouth; if (on[slot]) return K.slot; if (on[lamp]) return K.lamp; if (on[lip]) return STRIPE; if (on[heel]) return TRIM; }
      if (on[hip]) return K.hip; if (p[2] > 0.5) { if (on[hoop]) return LENS; if (on[well]) return stripe ? K.wellS : K.well; if (on[pane]) return hi ? K.bay : K.shield; if (on[shield]) return K.shield; }
      if (on[bed] && !on[ledge]) return stripe ? K.bedS : K.bed; if (p[2] > 1.7 && (p[1] < 0.9 || on[ledge])) { if (on[band]) return K.band; if (on[ledge] && p[1] > 0.86) return K.ledge; if (on[grille]) return K.grille; if (on[under]) return K.under; if (on[trail]) return STRIPE; }
      if (seams && ((on[seam[0]] && !on[seam[1]]) || (on[seam[2]] && !on[seam[3]] && (p[2] < -1.75 ? p[0] < 0.252 : p[2] > -1.43)))) return RUBBER; return stripe ? STRIPE : PAINT;
    };
    const na = hi ? Math.round(mix(20, 82, q)) : Math.round(24 + 44 * q), nb = hi ? Math.round(mix(12, 37, q)) : Math.round(11 + 18 * q); const dense = (n, top_, w) => { const f = [0]; for (let i = 0; i < 400; i++) f.push(f[i] + w((i / 400) * top_)); const out = []; for (let k = 0, i = 0; k < n; k++) { const v = (k / (n - 1)) * f[400]; while (i < 399 && f[i + 1] < v) i++; out.push(k === n - 1 ? top_ : ((i + (v - f[i]) / (f[i + 1] - f[i])) / 400) * top_); } return out; }; // more lines where the form turns fast: along the foot of the sails and over the hips
    yield* carve(m, g, S, dense(na, S.M - 1, (a) => 1 + 0.5 * exp(-(((a - 10) / 6) ** 2))), dense(nb, S.R - 1, (b) => 1 + 2.2 * exp(-(((b - 5.5) / 0.7) ** 2)) + 1.6 * exp(-(((b - FOLD) / 1.2) ** 2))), cuts, kind, fine ? 2 : hi ? 1 : 0);
    if (hi) { yield; const glass = { floor: LENS, glass: true, wall: LENS, dir: K.pane.dir }; yield* carve({ mirrorX: () => {}, room: () => {} , c: 0, s: [], i: [] }, g, S, lin(40, 66, 27), lin(10, S.R - 1, 21), [{ d: cuts[pane].d }], (p, on) => (on[0] ? glass : null)); }

    // ---------------------------------------------------------------- UNDER IT: arches closed at the back, the floor, a splitter and the blades of the sill
    m.mirrorX(() => {
      for (const [z, r, A] of [[ZF, RF, AF], [ZR, RR, AR]]) m.surf((a, k) => { const t = clamp(a, 0, PI), low = a < 0 || a > PI; return [0.591, mix(r, low ? 0.128 : r + sin(t) * (A + 0.01), low ? 1 : k), z + cos(t) * (A + 0.01) * (low ? 1 : k)]; }, [-0.01, ...lin(0, PI, far(15, 8)), PI + 0.01], [0, 1], RUBBER);
      m.surf((z, k) => { const near_ = min(abs(z - ZF) / AF, abs(z - ZR) / AR); return [k * mix(0.592, max(0.4, S.at(col_(z), 0)[0] - 0.045), ss(1, 1.01, near_)) * (1 - 0.25 * ss(1.8, 2.2, -z)), z > 1.7 ? S.at(col_(z), 0)[1] - 0.006 : 0.125, z]; }, [-2.16, -2, -1.8, ZF - AF - 0.012, ZF - AF, ZF + AF, ZF + AF + 0.012, 0, ZR - AR - 0.012, ZR - AR, ZR + AR, ZR + AR + 0.012, 1.95, 2.12], [0, 1], RUBBER);
      // THE SPLITTER: a thin blade under the chin, from the middle round to the black corner ahead of the wheel, and there it dies into the bumper
      const aE = col_(-1.69), sp = (a, k) => { const p = S.at(a, 0.25), n = [p[3], p[5]], l = hypot(...n) || 1, end = ss(aE, aE - 5, a), o = 0.066 * end - 0.04, at = (d, y) => [p[0] + (n[0] / l) * d, y, p[2] + (n[1] / l) * d], y = 0.108 + 0.012 * (1 - end); return [at(-0.03, y + 0.034), at(o, y + 0.013), at(o + 0.003, y + 0.006), at(o - 0.002, y), at(-0.16, y)][k]; };
      m.surf((a, k) => sp(a, clamp(Math.round(k), 0, 4)), lin(0, aE, far(26, 9)), [0, 1, 2, 3, 4], TRIM); m.surf((t, k) => { const p = sp(aE, t < 0.5 ? 0 : 1), e = sp(aE, t < 0.5 ? 4 : 3); return p.map((v, d) => mix(v, e[d], k)); }, [0, 1], [0, 1], TRIM);
      // THE BLADE of the sill: twenty millimetres at the front wheel, then broader, standing off the body, and swept up to a tip before the rear one. Under it the car is black
      const z0 = ZF + AF + 0.012, z1 = ZR - AR - 0.012, Zs = lin(z0, z1, far(22, 8)), fl = (z) => S.at(col_(z), 0); m.surf((z, k) => { const p = fl(z), i = Math.round(k); return [[p[0] - 0.002, p[1] + 0.012, z], [p[0] - 0.006, 0.128, z], [p[0] - 0.05, 0.106, z], [0.6, 0.106, z]][clamp(i, 0, 3)]; }, Zs, [0, 1, 2, 3], TRIM);
      const ze = 0.9, B = (z, k) => { const t = clamp((z - z0) / (ze - z0), 0, 1), u = ss(0.45, 0.85, t), tip = ss(0.86, 1, t), w = mix(0.02, 0.078, ss(0, 0.8, t)) * (1 - 0.93 * tip ** 1.5), yi = 0.158 + 0.058 * t ** 1.5 + 0.05 * tip, p = side(z, max(yi + 0.02, 0.2)), xi = p[0] - 0.01 + 0.034 * u, xo = xi + w * 0.86, yo = yi - w * 0.5 + 0.018 * tip; return [[xi, yi, z], [mix(xi, xo, 0.5), mix(yi, yo, 0.5) + 0.005, z], [xo, yo, z], [xo - 0.001, yo - 0.007, z], [mix(xi, xo, 0.5), mix(yi, yo, 0.5) - 0.007, z], [xi, yi - 0.008, z], [xi, yi, z]][k]; };
      const zb = [...lin(z0, 0.62, far(16, 6)), ...lin(0.62, ze, far(12, 4)).slice(1)]; for (const [a, b, sl] of [[0, 2, RIM], [2, 3, RIM], [3, 5, TRIM], [5, 6, RIM]]) m.surf((z, k) => B(z, clamp(Math.round(k), 0, 6)), zb, lin(a, b, b - a + 1), sl);
      if (hi) for (const z of [0.3, 0.5, 0.7]) { const e = B(z, 0), f = side(z, 0.2); m.box((e[0] + f[0]) / 2 - 0.012, e[1] - 0.02, z, 0.05, 0.012, 0.05, TRIM); } // what carries it
      // THE DIFFUSER: the floor climbs to the bumper between two walls, four fins in it
      const ramp = (z) => mix(0.128, 0.372, ss(1.7, 2.3, z) * 0.92 + 0.08 * ((z - 1.7) / 0.5)), zt = (x) => 2.196 - 0.05 * abs(x / 0.75) ** 2.4; m.surf((x, t) => { const z = mix(1.72, zt(x), t); return [x, ramp(z), z]; }, lin(0, 0.735, far(7, 3)), lin(0, 1, far(8, 4)), RUBBER);
      m.surf((t, k) => { const z = mix(1.72, zt(0.735), t); return [0.735 + 0.02 * k, mix(ramp(z), 0.42, k), z]; }, lin(0, 1, far(8, 4)), [0, 1], RUBBER); m.surf((x, k) => [x, mix(0.355, 0.42, k), zt(x) + 0.001 - 0.002 * k], lin(0, 0.75, far(9, 4)), [0, 1], TRIM);
      { const zz = lin(1.78, 2.17, far(7, 4)); for (const x of [0.2, 0.47]) plate(c, m, x, [...zz.map((z) => [z, ramp(z) - 0.075 * ss(1.78, 2.05, z)]), [2.186, 0.3], [2.186, 0.37], ...zz.slice(1).reverse().map((z) => [z - 0.01, ramp(z) + 0.01])], 0.009, TRIM); }
    });
    yield;

    // ---------------------------------------------------------------- THE SCREEN: glass wrapped round the front of the cabin, in one frame from foot to foot
    const N = (a, k) => { const e = 1e-3, p = V(W(a, k)); return V(W(a + e, k)).sub(p).cross(V(W(a, k + e)).sub(p)).normalize().negate(); };
    g.surf(W, lin(-1.0, 1.0, far(25, 9)), lin(-0.02, 1.0, far(11, 5)), LENS);
    const all = SCREEN.frame(far(13, 5), far(8, 4), far(9, 4));
    const bar = all.map(([a, k], i) => { const p = V(W(a, k)), u = V(W(...all[max(0, i - 1)])), v = V(W(...all[min(all.length - 1, i + 1)])), t = v.sub(u).normalize(), n = N(a, k); if (n.y < 0) n.negate(); const o = new THREE.Vector3().crossVectors(t, n).normalize(); if (o.dot(new THREE.Vector3(a, k > 0.8 ? 1 : 0, k > 0.8 ? 0.6 : 0)) < 0) o.negate(); return { p, n, o }; });
    const strip = (pts, s) => { for (let j = 0; j < pts.length - 1; j++) m.surf((i, t) => { const n0 = clamp(Math.floor(i), 0, bar.length - 2), f = i - n0, at = (q_) => { const b = bar[q_], u = mix(pts[j][0], pts[j + 1][0], t), v = mix(pts[j][1], pts[j + 1][1], t); return [b.p.x + b.o.x * u + b.n.x * v, b.p.y + b.o.y * u + b.n.y * v, b.p.z + b.o.z * u + b.n.z * v]; }, A = at(n0), E = at(n0 + 1); return A.map((v, d) => mix(v, E[d], f)); }, bar.map((_, i) => i), [0, 1], s); };
    strip([[-0.004, 0.006], [0.008, 0.013], [0.028, 0.013], [0.041, 0.002]], PAINT); strip([[0.041, 0.002], [0.042, -0.018], [0.026, -0.034], [-0.012, -0.03], [-0.02, -0.006]], TRIM); strip([[-0.034, 0.003], [-0.004, 0.006]], TRIM);
    m.surf((x, t) => { const z = cowl(x) + 0.052 * t; return [x, 0.755 + 0.02 * t, z - 0.004]; }, lin(-0.72, 0.72, far(23, 9)), [0, 1], RUBBER); // the trough where the wipers lie
    if (hi) for (const [a0, a1, k1] of [[0.62, -0.12, 0.055], [-0.1, -0.72, 0.075]]) { m.tube(lin(0, 1, 6).map((t) => { const p = W(mix(a0, a1, t), 0.02 + k1 * sin(t * 2.2)), n = N(mix(a0, a1, t), 0.05); return [p[0] + n.x * 0.012, p[1] + abs(n.y) * 0.012, p[2] - abs(n.z) * 0.012, 0.005, 0.007]; }), RUBBER, 9, 5); }
    m.mirrorX(() => { // the little fixed window in the corner of the door, and the mirror in front of it
      const T3 = [[-0.655, 0.775], [-0.36, 0.768], [-0.36, 0.972]]; m.surf((u, v) => { const z = mix(T3[0][0], T3[1][0], u), y = mix(mix(T3[0][1], T3[1][1], u), mix(0.8, T3[2][1], u), v); return [0.734 - (y - 0.77) * 0.34, y, z]; }, lin(0, 1, 4), [0, 1], LENS); m.surf((v, k) => [0.736 - v * 0.066 + 0.004 * k, 0.768 + 0.204 * v, -0.368 + 0.016 * k], [0, 1], [0, 1], TRIM);
      const z = -0.56, X = 0.99, Y = 0.878; m.tube([[0.86, 0.745, z - 0.03, 0.018, 0.045], [0.892, 0.782, z - 0.02, 0.014, 0.036], [0.925, 0.828, z - 0.005, 0.02, 0.034], [0.945, 0.846, z, 0.03, 0.02]], TRIM, far(9, 4), far(9, 5));
      const shell = (rx, ry, dz) => [[X, Y, z - 0.105 + dz, 0.02, 0.01], [X, Y, z - 0.085 + dz, 0.07 * rx, 0.03 * ry], [X, Y, z - 0.04 + dz, 0.104 * rx, 0.046 * ry], [X, Y, z + 0.02 + dz, 0.112 * rx, 0.052 * ry], [X, Y, z + 0.028 + dz, 0.104 * rx, 0.046 * ry]]; m.tube(shell(1, 1, 0), PAINT, far(13, 6), far(20, 9), 0.82); m.tube([[X, Y, z + 0.022, 0.104, 0.046], [X, Y, z + 0.0225, 0.003, 0.003]], LENS, 2, far(20, 9), 0.82); m.box(X - 0.01, Y - 0.05, z - 0.03, 0.17, 0.012, 0.11, TRIM);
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
      for (const x of [-0.36, 0.36]) { // a seat: a red heart between black bolsters, a thin head rest that stands free, and the fairing behind it
        const body = (w, l, s, d) => m.tube([[x, 0.36, -0.08, w, 0.05], [x, 0.4, 0.06, w, d], [x, 0.39, 0.24, w, d], [x, 0.5, 0.35, w, d * 0.9], [x, 0.68, 0.41, w * 0.97, d * 0.8], [x, 0.84, 0.455, w * 0.86, d * 0.7], [x, 0.885, 0.468, w * 0.6, d * 0.4]].map(([a, y, z, u, v], i) => [a, y + (i < 3 ? l : l * 0.3), z - (i < 3 ? 0 : l), u, v]), s, far(16, 9), far(14, 8), 0.7);
        body(0.225, 0, CLOTH, 0.075); body(0.1, 0.008, CALIPER, 0.072); if (hi) for (const e of [-1, 1]) m.tube([[x + e * 0.104, 0.487, 0.1, 0.003, 0.004], [x + e * 0.104, 0.482, 0.22, 0.003, 0.004], [x + e * 0.104, 0.6, 0.312, 0.003, 0.004], [x + e * 0.1, 0.76, 0.372, 0.003, 0.004], [x + e * 0.088, 0.86, 0.41, 0.003, 0.004]], STRIPE, 12, 4);
        m.tube([[x, 0.89, 0.462, 0.07, 0.02], [x, 0.92, 0.462, 0.1, 0.034], [x, 1.0, 0.475, 0.108, 0.036], [x, 1.05, 0.49, 0.085, 0.03], [x, 1.066, 0.496, 0.03, 0.012]], CLOTH, far(12, 7), far(14, 8), 0.75);
        if (hi) m.tube([[x, 0.93, 0.47, 0.06, 0.05], [x, 0.955, 0.5, 0.125, 0.085], [x, 0.975, 0.56, 0.135, 0.1], [x, 0.985, 0.64, 0.13, 0.1]], TRIM, 7, 12, 0.8); // the fairing: it runs back under the hoop
      }
      if (driver) { const x = 0.36; m.tube([[x, 0.5, 0.24, 0.17, 0.11], [x, 0.7, 0.32, 0.215, 0.115], [x, 0.8, 0.345, 0.15, 0.09], [x, 0.85, 0.345, 0.07, 0.07]], CLOTH, far(10, 6), far(12, 8)); m.ball(x, 0.958, 0.33, 0.122, 0.132, 0.148, RIM, far(20, 12), far(14, 9)); m.ball(x, 0.963, 0.292, 0.112, 0.066, 0.13, LENS, far(16, 12), 8); m.surf((t, k) => { const a = mix(-0.35, 2.5, t), r = 0.1345; return [x + (k - 0.5) * 0.05, 0.958 + sin(a) * r, 0.33 - cos(a) * r * 1.12]; }, lin(0.24, 1, far(12, 6)), [0, 1], STRIPE);
        for (const s of [-1, 1]) { m.tube([[x + s * 0.18, 0.77, 0.325, 0.055, 0.055], [x + s * 0.25, 0.65, 0.2, 0.05, 0.05], [x + s * 0.235, 0.645, 0.02, 0.043, 0.043], [x + s * 0.17, 0.735, -0.2, 0.036, 0.036]], CLOTH, far(12, 6), far(10, 6)); m.ball(x + s * 0.165, 0.748, -0.245, 0.034, 0.045, 0.045, RUBBER, 10, 7); } }
    }
    if (!some) { m.surf((x, z) => [x * 0.72, 0.6, z], [-1, 1], [-1.02, 0.6], CLOTH); m.surf((x, t) => [x * 0.72, mix(0.6, 0.98, t), 0.58], [-1, 1], [0, 1], CLOTH); if (driver) { m.ball(0.36, 0.958, 0.33, 0.122, 0.132, 0.148, RIM, 8, 5); m.ball(0.36, 0.72, 0.36, 0.21, 0.16, 0.12, CLOTH, 7, 4); } } // far away: a dark tub and somebody in it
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
      const lace = (in_, at, [u0, u1, v0, v1], du, dv, wd, s) => { const n = 72, L = hypot(du, dv), k_ = du / dv, run = (v1 - v0) * k_; for (const d of [-1, 1]) for (let k = Math.floor((u0 - run) / du); k * du < u1 + run; k++) { const pt = (t) => [k * du + d * t * (v1 - v0) * k_, v0 + t * (v1 - v0)], f = (t) => in_(...pt(t)), edge = (a, b) => { for (let q_ = 0; q_ < 9; q_++) { const h = (a + b) / 2; if (f(h) < 0 === f(a) < 0) a = h; else b = h; } return (a + b) / 2; };
        let from = f(0) < 0 ? 0 : null; for (let i = 1; i <= n; i++) { const now = f(i / n) < 0; if (now && from == null) from = edge((i - 1) / n, i / n); if (from != null && (!now || i === n)) { const f0 = from, to = now ? 1 : edge((i - 1) / n, i / n); from = null; const len = (to - f0) * (v1 - v0) * L / dv; if (len > 0.004) m.surf((t, e) => { const [a, b] = pt(mix(f0, to, t)); return at(a + (e - 0.5) * wd * L / dv, b); }, lin(0, 1, 1 + Math.max(1, Math.ceil(len / 0.07))), [0, 1], s); } } } };
      const zF = (x, y) => { let lo = 0, up = NC + 4; const f = (a) => { let l = 0, u = JT; for (let i = 0; i < 10; i++) { const h = (l + u) / 2; if (S.at(a, h)[1] < y) l = h; else u = h; } return S.at(a, l); }; for (let i = 0; i < 12; i++) { const h = (lo + up) / 2; if (f(h)[0] < x) lo = h; else up = h; } return f(lo)[2]; }, memo = new Map(), zf = (x, y) => { const g_ = (i, j) => { const k = i * 100 + j; if (!memo.has(k)) memo.set(k, zF(i * 0.04, 0.18 + j * 0.035)); return memo.get(k); }, a = clamp(abs(x) / 0.04, 0, 20.9), b = clamp((y - 0.18) / 0.035, 0, 5.9), i = Math.floor(a), j = Math.floor(b); return mix(mix(g_(i, j), g_(i + 1, j), a - i), mix(g_(i, j + 1), g_(i + 1, j + 1), a - i), b - j); };
      const M = (x, y) => cuts[mouth].d([abs(x), y, -2]), G = (x, y) => (abs(x) < 0.205 ? 1 : cuts[grille].d([abs(x), y, 2])), way_ = K.mouth.dir; yield; lace(M, (x, y) => { const o = way_([abs(x)]), f = 0.34; return [x + Math.sign(x) * o[0] * f, y, zf(x, y) + o[2] * f]; }, [-0.8, 0.8, 0.195, 0.39], 0.034, 0.021, 0.0042, METAL); yield;
      lace(G, (x, y) => [x, y, 2.2 - 0.264 * abs(x) ** 4], [-0.78, 0.78, 0.54, 0.715], 0.034, 0.021, 0.004, TRIM); m.mirrorX(() => { const o = K.hip.dir(); lace((z, y) => cuts[hip].d([0.8, y, z]), (z, y) => { const p = side(z, y); return [p[0] + o[0] * 0.27, y + o[1] * 0.27, z + o[2] * 0.27]; }, [0.5, 0.78, 0.565, 0.83], 0.026, 0.017, 0.0036, METAL); });
      m.mirrorX(() => m.box(0.44, 0.29, zf(0.44, 0.29) + 0.13, 0.02, 0.2, 0.05, RUBBER, { ry: -0.3 })); // a strut in the dark behind it
    }
    yield;

    // ---------------------------------------------------------------- IN THE LAMP, all of it just under the glass and following it: one solid line of light down the outer edge, a pale band fading into the dark beside it, ribs with
    // a pale head each, a bright bowl at the foot with a small round lens and the big oval one, and dark glass from there to the inner point. Places are [x, z] seen from above
    m.mirrorX(() => { const at_ = (x, z, d) => { const p = over_(x, z); return [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d]; }, on_ = (A, t) => { const i = clamp(Math.floor(t), 0, A.length - 2); return [0, 1].map((k) => mix(A[i][k], A[i + 1][k], t - i)); };
      const strip = (A, E, d, a, b) => { const st = m.c, n = A.length - 1, T = lin(0, n, far(2 * n + 1, n + 1)); m.surf((t, k) => { const p = on_(A, t), e = on_(E, t); return at_(mix(p[0], e[0], k), mix(p[1], e[1], k), d); }, T, [0, 1], Math.floor(a)); T.forEach((_, i) => { m.s[st + i * 2] = a; m.s[st + i * 2 + 1] = b; }); };
      const disc = ([c_, a, b], rows, n) => { for (let j = 0; j < rows.length - 1; j++) m.surf((t, k) => { const w = mix(rows[j][0], rows[j + 1][0], k), x = cos(t) * w, y = sin(t) * w; return at_(c_[0] + a[0] * x + b[0] * y, c_[1] + a[1] * x + b[1] * y, mix(rows[j][1], rows[j + 1][1], k)); }, lin(0, 2 * PI, n + 1), [0, 1], rows[j][2]); }, spot = (p, w, d, s) => disc([p, [w, 0], [0, w]], [[1, d, s], [0.001, d - 0.001]], 8);
      const edge = [[.7472,-1.4356],[.7338,-1.4816],[.72,-1.527],[.7052,-1.5712],[.6903,-1.6149],[.6752,-1.6582],[.6595,-1.7009],[.6486,-1.746],[.6388,-1.7917]], inn = [[.7329,-1.4291],[.7138,-1.4684],[.7003,-1.511],[.6844,-1.5517],[.6698,-1.5927],[.6562,-1.634],[.6417,-1.6746],[.6314,-1.7173],[.6193,-1.7592]];
      strip(edge, inn, 0.006, DRL + 0.335, DRL + 0.335); 
      strip(inn, [[.6996,-1.4383],[.6874,-1.4686],[.6752,-1.4987],[.6632,-1.5288],[.6509,-1.5586],[.6388,-1.5883],[.6287,-1.6191],[.6196,-1.6503],[.6102,-1.6814]], 0.008, DRL + 0.02, DRL + 0.31);
      strip([[.6437,-1.7484],[.638,-1.781],[.6319,-1.8136],[.6221,-1.8444],[.6091,-1.8735],[.5941,-1.9015],[.5775,-1.9283]], [[.6141,-1.6784],[.5852,-1.6975],[.5499,-1.7091],[.5151,-1.7216],[.4834,-1.7381],[.4548,-1.7581],[.4284,-1.7805]], 0.012, DRL + 0.332, DRL + 0.17);
      disc([[.5016,-1.8808],[-.0173,-.1126],[.0796,-.0324]], [[1, 0.01, BLUE], [0.93, 0.0075, HEAD + 0.05], [0.84, 0.006, HEAD + 0.335], [0.4, 0.003, HEAD + 0.335], [0.001, 0.002]], far(30, 12));
      disc([[.5711,-1.7876],[-.034,-.0126],[.0296,-.0396]], [[1, 0.01, HEAD + 0.05], [0.8, 0.005, HEAD + 0.335], [0.001, 0.003]], far(20, 9));
      strip([[.4351,-1.8134],[.4381,-1.8479],[.4408,-1.8819],[.4433,-1.9155],[.4474,-1.9489]], [[.326,-1.9126],[.3341,-1.9307],[.3473,-1.9474],[.3606,-1.9628],[.3802,-1.9733]], 0.012, DRL + 0.14, DRL + 0.305); strip([[.326,-1.9126],[.3341,-1.9307],[.3473,-1.9474],[.3606,-1.9628],[.3802,-1.9733]], [[.2619,-1.9818],[.2556,-1.9883],[.2605,-1.9956],[.2685,-2.0002],[.2803,-2.0007]], 0.012, DRL + 0.305, DRL + 0.316);
      if (hi) { const rib = [[.6763,-1.4559],[.6599,-1.5004],[.6426,-1.5434],[.6253,-1.5863],[.6153,-1.6281],[.5914,-1.6391],[.5985,-1.676],[.5675,-1.6856]]; for (const [x, z] of rib) { strip([[x - 0.0085 + 0.0204, z + (-0.0286)], [x + 0.0085 + 0.0204, z + (-0.0286)]], [[x - 0.0085, z], [x + 0.0085, z]], 0.0072, DRL + 0.17, DRL + 0.25); spot([x, z], 0.0074, 0.0062, DRL + 0.12); }
        strip([[.5002,-1.7779],[.4806,-1.7941],[.4687,-1.8155],[.4646,-1.8419],[.4665,-1.8702]], [[.5008,-1.795],[.4928,-1.8137],[.4855,-1.8329],[.4808,-1.8533],[.4795,-1.8752]], 0.0012, METAL + 0.05, METAL + 0.05); for (const p of [[.5264,-1.7869],[.5786,-1.8274]]) spot(p, 0.0075, 0.0015, METAL + 0.2); strip([[.5246,-1.7235],[.4993,-1.737]], [[.5246,-1.7155],[.4993,-1.729]], 0.002, DRL + 0.12, DRL + 0.12); } });
    yield;

    // ---------------------------------------------------------------- THE TAIL
    { const z = 2.235, y = 0.605, o = (k) => lin(0, 2 * PI, far(33, 13)).map((t) => { const cx = cos(t), sx = sin(t), yy = Math.sign(sx) * abs(sx) ** 0.55, xx = Math.sign(cx) * abs(cx) ** 0.4; return [xx * (0.17 + 0.018 * yy) * k , y + yy * 0.047 * (k - (1 - k) * 0.6), 0]; }), ring = (a, b, za, zb, s) => m.surf((i, t) => { const j = clamp(Math.round(i), 0, a.length - 1); return [mix(a[j][0], b[j][0], t), mix(a[j][1], b[j][1], t), mix(za, zb, t)]; }, a.map((_, i) => i), [0, 1], s), A = o(1), E = o(0.93), F = o(0.86);
      ring(A, A, z - 0.12, z + 0.018, METAL); ring(A, E, z + 0.018, z + 0.026, RIM); ring(E, F, z + 0.026, z - 0.1, METAL); m.box(0, y, z - 0.09, 0.33, 0.085, 0.005, RUBBER); for (const x of [-0.062, 0.062]) { m.cyl(x, y, z - 0.05, 0.037, 0.037, 0.09, METAL, 'z', far(18, 9), true); m.cyl(x, y, z - 0.03, 0.034, 0.034, 0.01, RUBBER, 'z', far(18, 9)); } lamps.pipe.push([0, y, z + 0.05]); }
    plateText(c, [0, 0.398, 2.218], 'ALI-06', 0.34, 0.09, RIM + 0.1, RUBBER, { A: [[0, 0, 0, 1.3], [0, 1.3, 1, 2], [1, 2, 2, 1.3], [2, 1.3, 2, 0], [0, 0.72, 2, 0.72]] }, 0.0056); m.box(0, 0.4, 2.17, 0.35, 0.1, 0.09, RUBBER); // it stands clear of the panel above it, on a dark block
    m.mirrorX(() => {
      m.box(0.335, 0.39, 2.19, 0.15, 0.024, 0.02, TRIM, { ry: 0.05 }); m.box(0.335, 0.39, 2.197, 0.128, 0.007, 0.01, TAIL + 0.14, { ry: 0.05 });
      // THE LAMP: a face of dark glass a finger's depth inside the band's end, and one even line of light lying at the bottom of a groove in it
      const back_ = (x, y) => { let lo = NC + NM - 1, up = S.M - 1, p; for (let i = 0; i < 14; i++) { const a = (lo + up) / 2; let l = 0, u = JT + 3; for (let j = 0; j < 12; j++) { const h = (l + u) / 2; if (S.at(a, h)[1] < y) l = h; else u = h; } p = S.at(a, l); if (p[0] > x) lo = a; else up = a; } return p[2]; }, rim_ = (x, d) => { let a = 0.825, b = 0.825 + d * 0.07; for (let i = 0; i < 14; i++) { const h = (a + b) / 2; if (cuts[band].d([x, h, 2]) < -0.0015) a = h; else b = h; } return a; };
      const x0 = 0.522, x1 = 0.862, l0 = 0.55, l1 = 0.842, X = hi ? [...lin(x0, l0, 3), l0 + 0.003, l0 + 0.008, ...lin(l0 + 0.02, l1 - 0.02, 14), l1 - 0.008, l1 - 0.003, ...lin(l1, x1, 4)] : [x0, l0, 0.65, 0.75, l1, x1], J = X.map((x) => { const t = rim_(x, 1), b = rim_(x, -1), u = clamp((x - l0) / (l1 - l0), 0, 1), h = (hi ? 0.0065 : 0.0095) * Math.sqrt(clamp(min(x - l0, l1 - x) / 0.007, 0, 1)), y = mix(0.852, 0.828, u ** 1.5), zt = back_(x, t), zb = back_(x, b); return { t, b, h, y: clamp(y, b + 0.004, t - 0.004), z: (v) => mix(zb, zt, clamp((v - b) / (t - b || 1), 0, 1)) }; });
      const rows = [(j) => [j.t, 0.009], (j) => [j.y + j.h, 0.009], (j) => [j.y + j.h * 0.9, 0.024], (j) => [j.y, 0.02], (j) => [j.y - j.h * 0.9, 0.024], (j) => [j.y - j.h, 0.009], (j) => [j.b, 0.009]], face = (a, b, s) => m.surf((i, k) => { const f = clamp(i, 0, X.length - 1), q_ = min(X.length - 2, Math.floor(f)), at = (n) => { const j = J[n], r = clamp(k, a, b), v = min(b - 1, Math.floor(r)), p = rows[v](j), e = rows[v + 1](j), y = mix(p[0], e[0], r - v); return [X[n], y, j.z(y) - mix(p[1], e[1], r - v)]; }, A = at(q_), B = at(q_ + 1); return A.map((w, d) => mix(w, B[d], f - q_)); }, X.map((_, i) => i), lin(a, b, b - a + 1), s);
      face(0, 1, LENS); face(5, 6, LENS); face(2, 4, TAIL + (hi ? 0.13 : 0.04)); if (hi) { face(1, 2, TAIL + 0.19); face(4, 5, TAIL + 0.19); m.surf((y, k) => [x0, mix(J[0].b, J[0].t, y), J[0].z(mix(J[0].b, J[0].t, y)) - mix(0.009, 0.05, k)], [0, 1], [0, 1], TRIM); }
      const p = [0.7, 0.835, 2.2]; lamps.tail.push(p); lamps.head.push([0.5, 0.57, -1.9]);
    });
    // the bed it lies in ends in a lip of its own, down to the dark slit
    for (const [x0, x1, sl] of [[-0.504, -0.172, PAINT], [-0.172, -0.02, STRIPE], [-0.02, 0.02, PAINT], [0.02, 0.172, STRIPE], [0.172, 0.504, PAINT]]) { const hb = lin(x0, x1, far(8, 3)).map((x) => top(x, brink(x)) - 0.017); m.surf((x, t) => { const f = clamp((x - x0) / (x1 - x0), 0, 1) * (hb.length - 1), i = min(hb.length - 2, Math.floor(f)), h = mix(hb[i], hb[i + 1], f - i), r = rump(x), y1 = 0.88 - 0.014 * (x / 0.5) ** 2, P = [[brink(x) - 0.003, h], [r - 0.03, h - 0.003], [r - 0.014, h - 0.008], [r - 0.007, h - 0.02], [r - 0.008, y1]], k = clamp(Math.floor(t), 0, 3), u = t - k; return [x, mix(P[k][1], P[k + 1][1], u), mix(P[k][0], P[k + 1][0], u)]; }, lin(x0, x1, far(8, 3)), [0, 1, 2, 3, 4], sl); }
    // the little wing that rises out of the lip between the lamps
    { const [, y0, z0] = aliseo.wing.at, xs = lin(-0.5, 0.5, 11), zE = (x, u) => mix(2.128 - 0.05 * (x / 0.5) ** 2, rump(x) - 0.007, u), H = [0, 0.5, 1].map((u) => xs.map((x) => top(x, min(zE(x, u), brink(x) + 0.004)))), h = (x, u) => { const f = clamp((x + 0.5) * 10, 0, 9.999), i = Math.floor(f), v = clamp(u, 0, 1) * 2, j = min(1, Math.floor(v)), g_ = (k) => mix(H[k][i], H[k][i + 1], f - i); return mix(g_(j), g_(j + 1), v - j); };
      const f = (x, t) => { const u = t < 1 ? t : 2 - t; return [x, h(x, u) + (t < 1 ? 0.001 + 0.006 * max(0, u - 0.6) / 0.4 : -0.011 - 0.01 * max(0, u - 0.72) / 0.28) - y0, zE(x, u) + 0.012 * max(0, u - 0.8) * 5 - z0]; }; for (const [x0, x1, s] of [[-0.5, -0.172, PAINT], [-0.172, -0.02, STRIPE], [-0.02, 0.02, PAINT], [0.02, 0.172, STRIPE], [0.172, 0.5, PAINT]]) aero.surf(f, lin(x0, x1, far(5, 3)), hi ? [0, 0.35, 0.7, 0.995, 1.005, 1.5, 2] : [0, 0.5, 0.995, 1.005, 2], s);
      for (const s of [-1, 1]) aero.surf((t, k) => { const a = f(s * 0.5, t), b = f(s * 0.5, 2 - t); return a.map((v, d) => mix(v, b[d], k)); }, [0, 0.5, 0.995], [0, 1], PAINT); if (hi) for (const s of [-1, 1]) plate(c, stay, s * 0.31, [[0.018, 0.0], [-0.022, 0.0], [-0.06, -0.2], [0.0, -0.2]], 0.012, TRIM); } // two thin legs raked forward, their heads inside the blade where it turns
    yield;

    // ---------------------------------------------------------------- THE HARD ROOF, for rain: the last pieces of the body and of the glass, so they can be left out
    shut.body = m.i.length; shut.glass = g.i.length;
    // Its front edge is the back edge of the screen's frame, round both corners; its back edge lies on the black hoop; so the sides run from pillar to hoop by themselves
    { const half_ = bar.slice((bar.length - 1) / 2), back = half_.map((b) => b.p.clone().addScaledVector(b.o, 0.034).addScaledVector(b.n, 0.004)).map((p) => [-p.x, p.y, p.z]), Lf = [0]; for (let i = 1; i < back.length; i++) Lf.push(Lf[i - 1] + hypot(...back[i].map((v, d) => v - back[i - 1][d])));
      const along = (w) => { let i = 1; while (i < back.length - 1 && Lf[i] < w) i++; const f = clamp((w - Lf[i - 1]) / (Lf[i] - Lf[i - 1]), 0, 1); return back[i - 1].map((v, d) => mix(v, back[i][d], f)); }, HR = 0.655, H = (x) => 1.144 - 0.161 * (abs(x) / 0.645) ** 4.6; let e = 0; while (e < back.length - 1 && back[e][1] > 1.066) e++;
      const end = Lf[e], R = (s, t) => { const w = abs(s), i = w < 0.264 ? w * 0.6515 : mix(0.172, end, (w - 0.264) / 0.736), f = along(i), x = w < 0.264 ? w * 0.6515 : mix(0.172, HR, (w - 0.264) / 0.736), z = 0.53 - 0.075 * ss(0.4, 0.66, x), h = sin(PI * t); return [(s < 0 ? -1 : 1) * (mix(f[0], x, t) + 0.018 * h * w ** 4), mix(f[1], H(x), t) + h * 0.022 * (1 - 0.4 * w ** 4), mix(f[2], z, t)]; }, nt = lin(0, 1, far(10, 4)), A = 0.264, B = 0.0307;
      for (const [s0, s1, sl] of [[-1, -A, PAINT], [-A, -B, STRIPE], [-B, B, PAINT], [B, A, STRIPE], [A, 1, PAINT]]) { m.surf(R, lin(s0, s1, far(sl === STRIPE ? 4 : 11, 3)), nt, sl); m.surf((s, k) => { const p = R(s, 1); return [p[0], p[1] - 0.022 * k, p[2] + 0.004 * sin(PI * k)]; }, lin(s0, s1, far(sl === STRIPE ? 4 : 11, 3)), [0, 0.5, 1], sl); }
      m.surf((s, t) => { const p = R(s * 0.985, t); return [p[0], p[1] - 0.024, p[2]]; }, lin(1, -1, far(13, 5)), nt, CLOTH);
      m.mirrorX(() => { m.surf((t, k) => { const p = R(1, t); return [p[0] + 0.008 * sin(k * PI) - 0.012 * k, p[1] - 0.03 * k, p[2]]; }, nt, [0, 0.25, 0.5, 0.75, 1], PAINT); m.surf((t, k) => { const p = R(1, t); return [p[0] - 0.012 - 0.022 * k, p[1] - 0.03 + 0.006 * k, p[2]]; }, nt, [0, 1], RUBBER);
        // the side window: foot on the door, front on the pillar, top in the roof
        const foot = (t) => { const z = mix(-0.64, 0.4, t); return [0.714, top(0.714, z) - 0.012, z]; }, head = (t) => { const p = R(1, t); return [p[0] - 0.022, p[1] - 0.024, p[2]]; }, L = Lf[Lf.length - 1], f0 = foot(0), h0 = head(0), post = (k) => { const p = along(mix(L - 0.05, end, k)); return [p[0] - 0.02, p[1], p[2]]; };
        g.surf((t, k) => { const a = foot(t), c = head(t), q_ = post(k); return a.map((v, d) => mix(v, c[d], k) + (1 - t) * (q_[d] - mix(f0[d], h0[d], k)) + (d ? 0 : 0.014 * sin(PI * k) * t)); }, lin(0, 1, far(9, 4)), lin(0, 1, far(7, 3)), LENS); }); }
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
