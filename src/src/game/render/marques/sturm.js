// STURM V8, the northern hybrid: long flat haunches, a round cabin set well forward, and an engine that breathes out through the roof. It brings its own body: a net of long
// lines for the form (sturm-form.js), one skin through all of them (cage.js), and every opening, seam and panel sawn into it along a line of its own. The two panels over the
// seats lift out, so they and the side windows are the last pieces of the body. Proportion measured, every lamp, vent and rib our own drawing. Metres, forward is -z.
import { ss, mix, clamp, plate } from './tools.js';
import { Skin, round, oval, wall, push, sheet, lay } from './cage.js';
import { cage } from './sturm-form.js';
import { frontCut, frontIn, night } from './sturm-front.js';
import { sideCut, sideIn, mirror } from './sturm-side.js';
import { rearCut, rearIn } from './sturm-rear.js';
import { helmet, forge } from '../helmet.js';
import { LIVERIES } from '../../config.js';

const { PI, hypot, abs, max, min, sin, cos, exp } = Math, ZY = [2, 1], XY = [0, 1], XZ = [0, 2];
const Z0 = -2.3215, Z1 = 2.3215, ZF = -1.2835, ZR = 1.4465, RF = 0.347, RR = 0.364, AF = 0.386, AR = 0.402;
const SX = 0.335; // the middle of a seat
/** the front edge of the glass and of the black in front of it, from above: z at x */
const foot = (x) => -1.0 + 0.275 * (abs(x) / 0.655) ** 2.6, cowl = (x) => -1.131 + 0.42 * (abs(x) / 0.7) ** 2.4;

export const sturm = {
  L: Z1 - Z0, wr: RF, wrR: RR, zf: ZF, zr: ZR, tw: 0.265, twR: 0.325, arch: AF, archR: AR, sill: 0.105, poke: [0, 0], style: 'marque', wheel: 'loop', bow: [0.8, 0.43, 0.66], wing: { at: [0, 0.822, 2.13], rise: 0.085, tilt: [-0.1, -0.3] },
  hw: [[Z0, 0.5], [-2.12, 0.735], [-1.85, 0.917], [-1.65, 0.963], [-1.2835, 0.97], [-0.6, 0.936], [0, 0.93], [0.6, 0.936], [1.05, 0.96], [1.4465, 0.97], [1.8, 0.952], [1.9, 0.89], [2.0, 0.84], [Z1, 0.5]], ys: [[Z0, 0.44], [-1.85, 0.64], [-1.2835, 0.82], [-0.5, 0.783], [0.35, 0.8], [0.75, 0.858], [1.42, 0.897], [Z1, 0.81]], roof: [[-1.02, 0.805], [-0.42, 1.104], [0, 1.165], [0.55, 1.1], [1.05, 0.965], [1.85, 0.808]],
  seat: { eye: [SX, 0.955, 0.17], tip: 0.11, base: [0.805, -1.0], head: [1.1, -0.415], wb: 0.655, wt: 0.51, wheel: [SX, 0.63, -0.255], tilt: 0.4, rim: 0.18, dy: -0.02, style: 'gt', cut: -0.85, roof: 1, sq: 0.4, hood: 0.98, shy: true },
  hue: ['#eef2f6', 0.2, 0.12, 0, 0.012], // the bright band and the thin bars in the head lamps
  opts: { drl: '#f4f8ff', head: '#f7fbf2', rim: '#a9aeb6', caliper: '#a6cf12', bend: 1, red: ['#6a0309', 0.045, 0.17, 0, 0.07] }, tint: Object.fromEntries(LIVERIES.map((l) => [l.name, l.body])), // acid green calipers, and one plain colour all over
  *own(c) {
    const { THREE, m, g, aero, stay, q, hi, mid: some, driver, lin, lamps, shut } = c, { PAINT, TRIM, RUBBER, METAL, LENS, CLOTH, STRIPE, CALIPER } = c, fine = q > 0.9; yield;
    const far = (n, k) => (hi ? n : some ? max(k, Math.round(n * 0.4)) : k), sk = yield* Skin.make(...cage(), hi ? 2 : 1, fine ? 0.987 : hi ? 0.985 : 0.9), half = [], pane = [], R = (pts, n = 6) => round(pts, hi ? n : some ? 2 : 1); yield;
    const top = (x, z) => (sk.at(1, 1, abs(x), z, 0.1) || [0, 0.8])[1], side = (z, y) => sk.at(0, 1, y, z, 0.1) || [0.9, y, z, 1, 0, 0], noseZ = (x, y) => sk.at(2, -1, abs(x), y, 0.1)?.[2] ?? -2, tailZ = (x, y) => sk.at(2, 1, abs(x), y, 0.1)?.[2] ?? 2.1;
    const move = (T, f, slot) => { const M = new Map(), k = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...f(p), p[3], p[4], p[5]])); return r; }; return T.map(([a, b, d, s]) => [k(a), k(b), k(d), slot ?? s]); }, sink = (d) => (p) => [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d];
    /** a sheet on one half, over a grid of two numbers; out = roughly which way it looks */
    const S = (f, U, V, slot, out) => { const T = sheet(U.map((u) => V.map((v) => f(u, v))), slot, out); let w = 0; for (const [a, b, d] of T) { const u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => d[i] - a[i]); w += (u[1] * v[2] - u[2] * v[1]) * a[3] + (u[2] * v[0] - u[0] * v[2]) * a[4] + (u[0] * v[1] - u[1] * v[0]) * a[5]; } half.push(...(w < 0 ? T.map(([a, b, d, s]) => [a, d, b, s]) : T)); };
    /** an edge of paint that turns in to lip(p), and the dark wall from there to deep(p) */
    const wallIn = (rim, lip, deep, slot = RUBBER) => { if (hi) half.push(...wall(rim, lip), ...wall(push(rim, lip), deep, slot)); else half.push(...wall(rim, deep, slot)); };
    /** a panel gap: a fine dark line that lies on the skin along a path. w = the axis it is pushed onto */
    const line = (way, w, sg, wd = 0.0021, slot = RUBBER) => { const pts = way.flatMap((p, i) => { const a = way[i - 1]; if (!a) return [p]; const n = Math.ceil(hypot(p[0] - a[0], p[1] - a[1]) / 0.022); return Array.from({ length: n }, (_, k) => [mix(a[0], p[0], (k + 1) / n), mix(a[1], p[1], (k + 1) / n)]); }), L = pts.length, P = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(L - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-1, 1].map((s) => { const o = sk.at(w, sg, w ? p[0] - ((b[1] - a[1]) / l) * wd * s : p[1] + ((b[0] - a[0]) / l) * wd * s, w ? p[1] + ((b[0] - a[0]) / l) * wd * s : p[0] - ((b[1] - a[1]) / l) * wd * s); return o && [o[0] + o[3] * 0.0016, o[1] + o[4] * 0.0016, o[2] + o[5] * 0.0016, o[3], o[4], o[5]]; }); }); for (let i = 0; i < L - 1; i++) { const [a, b] = P[i], [d, e] = P[i + 1]; if (a && b && d && e) half.push([a, b, e, slot], [a, e, d, slot]); } };
    const bend = (pts, k = 8) => { const o = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, p0 = pts[max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[min(pts.length - 1, i + 2)]; o.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3))); } o.push(pts[pts.length - 1]); return o; };
    const F = { ...c, c, sk, half, pane, R, some, fine, far, top, side, noseZ, tailZ, move, sink, S, wallIn, line, bend, wing: sturm.wing.at, plate: (M, x, pts, th, slot) => plate(c, M, x, pts, th, slot) };

    // ---------------------------------------------------------------- PAINT AND SEAMS on the whole skin
    if (hi) { line(bend([[0, -2.14], [0.1, -2.134], [0.2, -2.114], [0.3, -2.079], [0.36, -2.054], [0.413, -2.036], [0.5, -2.012], [0.556, -1.99]], 6), 1, 1, 0.0014); }
    // ---------------------------------------------------------------- THE OPENINGS
    // the arches: above the hub nearly round, below it they run almost straight down (measured, seventeen places)
    for (const [z, r, A] of [[ZF, RF, AF], [ZR, RR, AR]]) { const { rim } = sk.cut(oval(z, r, A * (z < 0 ? 0.992 : 1), A * (z < 0 ? 0.953 : 0.98), 0, hi ? 60 : some ? 26 : 16).map(([u, v]) => [u, v < r ? r + (v - r) * (z < 0 ? 1.44 : 1.42) : v]), ZY, (x) => x > 0.45), lip = (p) => [p[0] - 0.014, p[1], p[2]]; half.push(...wall(rim, lip, PAINT, (p) => [0.7, ((r - p[1]) / A) * 0.7, ((z - p[2]) / A) * 0.7]), ...wall(push(rim, lip), (p) => [0.58, p[1], p[2]], RUBBER)); } yield;
    frontCut(F); yield; sideCut(F); yield; rearCut(F); yield;
    // THE SCREEN: black in front of it and a narrow edge round it, then the glass; the pillars and the roof are painted (five photographs)
    { const G = (z) => z < -0.3, X = lin(0, 1, far(13, 5)), W0 = [[-0.3, cowl(0)], ...X.map((t) => [t * 0.7, cowl(t * 0.7)]), [0.706, -0.605], [0.69, -0.546], [0.606, -0.39, 0.03], [-0.3, -0.385]], W1 = [[-0.3, foot(0)], ...X.map((t) => [t * 0.693, foot(t * 0.693)]), [0.675, -0.546], [0.592, -0.402, 0.03], [-0.3, -0.402]], up = (x, y, z) => y > 0.77 && G(z);
      sk.cut(R(W0), XZ, up, TRIM); const { out, rim } = sk.cut(R(W1), XZ, up); half.push(...wall(rim, sink(0.02), RUBBER)); (some ? pane : half).push(...move(out, sink(0.002), LENS)); if (hi) half.push(...move(out.filter((t) => (t[0][2] + t[1][2] + t[2][2]) / 3 < -0.93), sink(0.03), RUBBER)); }
    // THE SIDE: a black panel over the belt, as far as the hoop, and the window in it
    const saw = { body: [], glass: [] };
    if (hi) for (const [z, x] of [[-0.314, 0.6], [0.4, 0.575]]) line([[0.495, z], [0.53, z], [x, z]], 1, 1, 0.0018);
    { const up = (x, y) => x > 0.5 && y > 0.79; sk.cut([[-0.668, 0.79], [-0.6, 0.8], [0.3, 0.806], [0.452, 0.83], [0.466, 0.9], [0.442, 0.97], [0.404, 1.04], [0.4, 1.25], [-1, 1.25]], ZY, (x, y, z) => y > 0.79 && z > -0.9, PAINT); sk.cut(R([[-0.655, 0.803], [-0.42, 0.965, 0.03], [-0.272, 1.058, 0.03], [0.4, 1.05], [0.578, 0.823], [0.3, 0.812], [-0.2, 0.803]]), ZY, up, TRIM); const { out, rim } = sk.cut(R([[-0.53, 0.812], [-0.41, 0.952, 0.02], [-0.27, 1.046, 0.03], [-0.1, 1.05], [0.2, 1.046], [0.383, 1.033, 0.012], [0.366, 0.822, 0.012], [0.1, 0.815]]), ZY, up); half.push(...wall(rim, sink(0.014), RUBBER)); (some ? saw.glass : half).push(...move(out, sink(0.003), LENS)); }
    // THE PANELS over the seats
    { const { out, rim } = sk.cut(R([[-0.2, -0.318], [0.51, -0.318, 0.02], [0.556, -0.276], [0.553, 0], [0.54, 0.25], [0.516, 0.398, 0.04], [-0.2, 0.398]]), XZ, (x, y, z) => y > 0.98 && z < 0.45); half.push(...wall(rim, (p) => [p[0], p[1] - 0.012, p[2]], RUBBER), ...wall(push(rim, (p) => [p[0], p[1] - 0.012, p[2]]), (p) => [p[0] + 0.012, p[1] - 0.04, p[2]], TRIM)); saw.body.push(...move(out, (p) => [p[0], p[1], p[2]], PAINT), ...move(out, sink(0.026), CLOTH).map(([a, b, d, s]) => [a, d, b, s])); }
    yield; frontIn(F); yield; sideIn(F); yield; yield* rearIn(F); yield;
    lay(m, sk.t); lay(m, half.splice(0)); if (hi) { line([[0, -0.31], [0, 0.39]], 1, 1, 0.0018); saw.body.push(...half.splice(0)); } lay(g, pane.splice(0)); yield;

    // ---------------------------------------------------------------- UNDER IT: arches closed at the back, the floor, the splitter
    m.mirrorX(() => {
      for (const [z, r, A] of [[ZF, RF, AF], [ZR, RR, AR]]) m.surf((a, k) => { const t = clamp(a, 0, PI), low = a < 0 || a > PI; return [0.581, mix(r, low ? 0.115 : r + sin(t) * (A * (z < 0 ? 0.955 : 0.985) + 0.004), low ? 1 : k), z + cos(t) * (A + 0.01) * (low ? 1 : k)]; }, [-0.01, ...lin(0, PI, far(15, 8)), PI + 0.01], [0, 1], RUBBER);
      m.surf((z, k) => { const near_ = min(abs(z - ZF) / AF, abs(z - ZR) / AR); return [k * (near_ < 1.005 ? 0.582 : max(0.4, side(z, 0.17)[0] - 0.02)), 0.112, z]; }, [-2.12, -1.9, ZF - AF - 0.012, ZF - AF, ZF + AF, ZF + AF + 0.012, 0, ZR - AR - 0.012, ZR - AR, ZR + AR], [0, 1], RUBBER);
      m.surf((z, k) => { const s = side(min(z, 2.05), 0.31); return [mix(0.53, z > 2.05 ? 0.79 - (z - 2.05) * 1.5 : s[0] - 0.012, k), mix(0.318, 0.305, k), z]; }, [ZR + AR, 1.95, 2.05, 2.12], [0, 1], RUBBER); // under the tail, behind the wheels, where the body ends high above the road
      lay(m, half.splice(0), false); mirror(m, { lin, far, PAINT, TRIM, LENS });
    }); yield;

    // ---------------------------------------------------------------- THE CABIN, seen from outside: black, with a soft grey heart in the seats
    if (some) {
      m.surf((z, x) => [x * 0.7, 0.22, z], [-0.85, 0.53], [-1, 1], CLOTH);
      m.surf((x, t) => [x, mix(0.22, min(1.06, top(x, 0.5) - 0.035), t), 0.5 - 0.05 * t], [...lin(-0.68, 0.68, far(13, 7))], [0, 0.6, 1], CLOTH);
      m.surf((x, t) => { const p = [[0.782, -0.98], [0.805, -0.8], [0.806, -0.62], [0.782, -0.53], [0.72, -0.49], [0.61, -0.55], [0.42, -0.72]], i = clamp(Math.floor(t), 0, 5), f = t - i, hump = 0.035 * exp(-(((x - SX) / 0.17) ** 2)) * ss(0.5, 2.5, t) * (1 - ss(4, 5, t)); return [x * 0.92 * (1 - 0.3 * (1 - ss(0, 1.6, t))), mix(p[i][0], p[i + 1][0], f) + hump, mix(p[i][1], p[i + 1][1], f)]; }, lin(-0.75, 0.75, far(17, 7)), [0, 1, 2, 3, 4, 5, 6], CLOTH);
      m.surf((t, x) => { const p = [[0.742, -0.5], [0.72, -0.46], [0.5, -0.16], [0.44, -0.06], [0.42, 0.44]], i = clamp(Math.floor(t), 0, 3), f = t - i; return [x * mix(0.07, 0.085, f), mix(p[i][0], p[i + 1][0], f), mix(p[i][1], p[i + 1][1], f)]; }, [0, 1, 2, 3, 4], [-1, 1], METAL + 0.1); m.box(0, 0.36, -0.05, 0.17, 0.12, 1.0, CLOTH); // the console that falls from the dash
      m.mirrorX(() => { m.surf((z, t) => [mix(0.735, 0.7, ss(0, 0.4, t)), mix(0.79, 0.24, t), z], [-0.8, -0.3, 0.1, 0.5], [0, 0.3, 0.32, 1], CLOTH); });
      m.geo(new THREE.TorusGeometry(0.175, 0.016, 6, far(22, 14)).rotateX(-0.4).translate(SX, 0.745, -0.335), CLOTH); m.box(SX, 0.745, -0.335, 0.32, 0.035, 0.02, METAL, { rx: -0.4 }); m.box(SX, 0.68, -0.31, 0.045, 0.12, 0.02, METAL, { rx: -0.4 }); m.ball(SX, 0.745, -0.33, 0.06, 0.06, 0.03, TRIM, 10, 5);
      for (const x of [-SX, SX]) { const body = (w, l, s, d) => m.tube([[x, 0.34, -0.18, w, 0.05], [x, 0.385, -0.04, w, d], [x, 0.375, 0.13, w, d], [x, 0.49, 0.24, w, d * 0.9], [x, 0.68, 0.3, w * 0.98, d * 0.8], [x, 0.85, 0.345, w * 0.86, d * 0.7], [x, 0.98, 0.375, w * 0.62, d * 0.55], [x, 1.035, 0.385, w * 0.3, d * 0.3]].map(([a, y, z, u, v], i) => [a, y + (i < 3 ? l : l * 0.3), z - (i < 3 ? 0 : l), u, v]), s, far(13, 8), far(12, 8), 0.7); body(0.225, 0, CLOTH, 0.075); body(0.115, 0.008, CLOTH + 0.34, 0.072); }
      if (driver) { const x = SX, f = hi ? 0.5 : 0.2; m.tube([[x, 0.48, 0.14, 0.17, 0.11], [x, 0.68, 0.215, 0.215, 0.115], [x, 0.79, 0.24, 0.15, 0.09], [x, 0.84, 0.24, 0.07, 0.07]], CLOTH, far(7, 6), far(10, 8)); yield* forge('sturm', f); helmet(m, { x, y: 0.95, z: 0.215, size: 0.94 }, 'sturm', f);
        for (const s of [-1, 1]) { m.tube([[x + s * 0.18, 0.76, 0.22, 0.055, 0.055], [x + s * 0.25, 0.65, 0.1, 0.05, 0.05], [x + s * 0.235, 0.65, -0.08, 0.043, 0.043], [x + s * 0.17, 0.745, -0.27, 0.036, 0.036]], CLOTH, far(8, 6), far(7, 6)); m.ball(x + s * 0.168, 0.757, -0.315, 0.034, 0.045, 0.045, RUBBER, 7, 5); } }
    } else { m.surf((x, z) => [x * 0.6, 0.79, z], [-1, 1], [-0.9, 0.5], CLOTH); if (driver) { helmet(m, { x: SX, y: 0.95, z: 0.215, size: 0.94 }, 'sturm', 0.2); m.ball(SX, 0.76, 0.24, 0.2, 0.1, 0.11, CLOTH, 7, 4); } }
    yield;

    // ---------------------------------------------------------------- THE TWO PANELS and the side windows: the last pieces of the body and of the glass, so they can be left out
    shut.body = m.i.length; shut.glass = g.i.length; lay(m, saw.body); lay(g, saw.glass); void STRIPE; void CALIPER; void stay; void aero; void night;
  },
};

// ---------------------------------------------------------------- its wheel: black, with ten pairs of thin bright lines. Each pair leaves the hub side by side, runs straight out,
// opens with a kink at two thirds of the way, and closes over its corners just inside the rim. One big black nut holds it
export function loop({ m, rr, h, q, lathe, round, RIM, TRIM, METAL, RUBBER }) {
  const TAU = PI * 2, near = q > 0.5, k0 = rr / 0.262; lathe([[h + 0.0068, rr - 0.0035], [h + 0.0062, rr - 0.0068]], RIM + 0.35, round); lathe([[h + 0.0062, rr - 0.0068], [h + 0.003, rr - 0.0095], [h - 0.0095, rr - 0.0195], [h - 0.03, rr - 0.028]], TRIM, round);
  const W = [[0.05, 0.0062], [0.1, 0.0088], [0.155, 0.0125], [0.186, 0.0155], [0.207, 0.0335], [0.2385, 0.0385], [0.2475, 0.031]].map(([r, w]) => [r * k0, w * k0]), x = (r) => h - 0.034 + 0.026 * max(0, r / rr) ** 2;
  for (let k = 0; k < 10; k++) { const a0 = ((k + 0.5) / 10) * TAU, c = cos(a0), d = sin(a0), P = (r, u, z) => [z, c * r - d * u, d * r + c * u], e = near ? 0.0052 : 0.007, bright = RIM + (near ? 0.36 : 0.34);
    // the line itself: out along one side, over the top, back along the other
    const way = [...W.map(([r, w]) => [r, -w]), ...W.map(([r, w]) => [r, w]).reverse()], N = way.length, nx = way.map((p, i) => { const a = way[max(0, i - 1)], b = way[min(N - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), I = way.map((_, i) => i), part = (L, i) => { const k = clamp(Math.floor(i), 0, L.length - 2), t = i - k; return [0, 1].map((d) => mix(L[k][d], L[k + 1][d], t)); }; // between two points too, or the light on it is wrong
    m.surf((i, v) => { const [r, u] = part(way, i), [p, t] = part(nx, i); return P(r + p * e * v, u + t * e * v, x(r)); }, I, [0, 1], bright);
    if (!near) continue;
    m.surf((i, v) => { const [r, u] = part(way, i); return P(r, u, x(r) - 0.026 * (1 - v)); }, I, [0, 1], RUBBER); m.surf((i, v) => { const [r, u] = part(way, i), [p, t] = part(nx, i); return P(r + p * e, u + t * e, x(r) - 0.026 * v); }, I, [0, 1], RUBBER);
    m.surf((i, v) => { const [r, w] = part(W, i); return P(r, -v * w * 0.98, x(r) - 0.005 - 0.003 * i); }, [0, 1, 2, 3, 4], [-1, 1], TRIM); // the black web between the two lines
    m.surf((r, v) => P(r * k0, v * 0.022, h - 0.012 - 0.02 * (1 - (r - 0.245) / 0.014)), [0.245, 0.259], [-1, 1], TRIM); }
  m.cyl(h - 0.052, 0, 0, 0.062, 0.056, 0.036, TRIM, 'x', near ? 30 : 12); m.cyl(h - 0.026, 0, 0, 0.041, 0.047, 0.026, RUBBER, 'x', near ? 24 : 8); if (near) { lathe([[h - 0.0125, 0.041], [h - 0.0115, 0.0355]], METAL, 24); m.cyl(h - 0.014, 0, 0, 0.026, 0.027, 0.008, METAL + 0.1, 'x', 18); }
}
loop.bed = 2; loop.round = 60; // the bed of the rim is black
