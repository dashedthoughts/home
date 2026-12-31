// COLOSSE: the long two coloured one. One bright arc runs round the door and over the side window; everything inside it and the nose is paint, everything behind and above it is
// black. An upright mouth, a sharp spine from the bonnet to the tail, four square lights a side, one line of light across the back. The form is a net of measured lines
// (colosse-form.js), one skin through all of them (cage.js), and every opening sawn into it. Every vent, rib and lamp is our own drawing. Metres, forward is -z.
import { ss, mix, clamp } from './tools.js';
import { Skin, round, oval, wall, push, sheet, lay } from './cage.js';
import { cage, RIDGE } from './colosse-form.js';
import { frontCut, frontIn } from './colosse-front.js';
import { ARC, sideCut, sideIn, mirror } from './colosse-side.js';
import { rearCut, rearIn } from './colosse-rear.js';
import { helmet, forge } from '../helmet.js';
import { LIVERIES } from '../../config.js';

const { PI, hypot, abs, max, min, sin, cos, exp } = Math, ZY = [2, 1], XZ = [0, 2];
const Z0 = -2.301, Z1 = 2.243, ZF = -1.3555, ZR = 1.3555, RF = 0.3395, RR = 0.3555, SX = 0.36;
const ARCH = [[ZF, 0.3395, 0.39, 0.3615], [ZR, 0.3555, 0.41, 0.4]]; // middle, height of the middle, half length, height over the middle
/** the front edge of the black before the screen, and the lower edge of the glass, from above */
const COWL = [[-0.6, -1.451], [-0.05, -1.546], [0.146, -1.58], [0.258, -1.5995], [0.275, -1.592], [0.438, -1.476], [0.53, -1.375], [0.619, -1.267], [0.706, -1.161], [0.745, -1.05], [0.76, -0.96], [0.772, -0.866], [0.772, -0.75], [-0.05, -0.75], [-0.6, -0.75]];
const GLASS = [[-0.6, -1.488], [-0.05, -1.488], [0.12, -1.488], [0.27, -1.478], [0.4, -1.4], [0.55, -1.252], [0.66, -1.118], [0.712, -1.03], [0.732, -0.97, 0.01], [0.71, -0.81], [0.683, -0.66], [0.651, -0.535], [0.62, -0.487, 0.02], [0.557, -0.474], [0.282, -0.497], [0, -0.51], [-0.05, -0.51], [-0.6, -0.51]];

export const colosse = {
  L: Z1 - Z0, wr: RF, wrR: RR, zf: ZF, zr: ZR, tw: 0.285, twR: 0.355, arch: 0.37, archR: 0.405, sill: 0.13, poke: [0, 0], style: 'marque', wheel: 'tulip', wing: { at: [0, 0.86, 2.0], rise: 0.17, tilt: [-0.06, -0.3] },
  hw: [[Z0, 0.3], [-2.15, 0.6], [-1.92, 0.9], [-1.75, 0.98], [ZF, 1.019], [-0.9, 0.973], [0, 0.955], [0.6, 0.98], [ZR, 1.019], [1.75, 1.01], [1.94, 0.93], [2.05, 0.8], [Z1, 0.3]], ys: [[Z0, 0.45], [-1.95, 0.66], [ZF, 0.85], [-0.5, 0.858], [0.35, 0.842], [0.9, 0.98], [1.4, 0.98], [Z1, 0.8]], roof: [[-1.25, 0.86], [-0.5, 1.15], [0.1, 1.217], [0.7, 1.179], [1.2, 1.09], [1.85, 0.93]],
  seat: { eye: [SX, 1.0, 0.16], tip: 0.11, base: [0.86, -1.2], head: [1.13, -0.48], wb: 0.7, wt: 0.55, wheel: [SX, 0.68, -0.27], tilt: 0.4, rim: 0.18, dy: 0, style: 'gt', cut: -0.95, roof: 1, sq: 0.4, hood: 0.98, shy: true },
  hue: ['#eef2f6', 0.2, 0.12, 0, 0.012], opts: { drl: '#f4f8ff', head: '#f7fbf2', rim: '#b9bfc6', caliper: '#4f9fd0', bend: 1, red: ['#60030a', 0.045, 0.07, 0, 0] }, tint: Object.fromEntries(LIVERIES.map((l) => [l.name, l.body])),
  *own(c) {
    const { m, g, aero, stay, q, hi, mid: some, driver, lin, shut } = c, { PAINT, TRIM, RUBBER, METAL, LENS, CLOTH } = c, fine = q > 0.9; yield;
    const far = (n, k) => (hi ? n : some ? max(k, Math.round(n * 0.4)) : k), sk = yield* Skin.make(...cage(), hi ? 2 : 1, fine ? 0.987 : hi ? 0.985 : 0.9), half = [], pane = [], R = (pts, n = 6) => round(pts, hi ? n : some ? 2 : 1); yield;
    const top = (x, z) => (sk.at(1, 1, abs(x), z, 0.1) || [0, 0.8])[1], side = (z, y) => sk.at(0, 1, y, z, 0.1) || [0.9, y, z, 1, 0, 0], noseZ = (x, y) => sk.at(2, -1, abs(x), y, 0.1)?.[2] ?? -2, tailZ = (x, y) => sk.at(2, 1, abs(x), y, 0.1)?.[2] ?? 2.1;
    const move = (T, f, slot) => { const M = new Map(), k = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...f(p), p[3], p[4], p[5]])); return r; }; return T.map(([a, b, d, s]) => [k(a), k(b), k(d), slot ?? s]); }, sink = (d) => (p) => [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d];
    /** a sheet on one half, over a grid of two numbers; out = roughly which way it looks */
    const S = (f, U, V, slot, out) => { const T = sheet(U.map((u) => V.map((v) => f(u, v))), slot, out); let w = 0; for (const [a, b, d] of T) { const u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => d[i] - a[i]); w += (u[1] * v[2] - u[2] * v[1]) * a[3] + (u[2] * v[0] - u[0] * v[2]) * a[4] + (u[0] * v[1] - u[1] * v[0]) * a[5]; } half.push(...(w < 0 ? T.map(([a, b, d, s]) => [a, d, b, s]) : T)); };
    /** a panel gap: a fine dark line that lies on the skin along a path. w = the axis it is pushed onto */
    const line = (way, w, sg, wd = 0.0021, slot = RUBBER) => { const pts = way.flatMap((p, i) => { const a = way[i - 1]; if (!a) return [p]; const n = Math.ceil(hypot(p[0] - a[0], p[1] - a[1]) / 0.022); return Array.from({ length: n }, (_, k) => [mix(a[0], p[0], (k + 1) / n), mix(a[1], p[1], (k + 1) / n)]); }), L = pts.length, ax = w === 0 ? (p) => sk.at(0, sg, p[1], p[0], 0.1) : w === 1 ? (p) => sk.at(1, sg, p[0], p[1], 0.1) : (p) => sk.at(2, sg, p[0], p[1], 0.1), P = pts.map(ax); if (P.some((p) => !p)) return;
      S((i, k) => { const p = P[i], a = P[max(0, i - 1)], b = P[min(L - 1, i + 1)], t = [0, 1, 2].map((d) => b[d] - a[d]), n = p.slice(3), q = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]], l = hypot(...q) || 1; return [0, 1, 2].map((d) => p[d] + (q[d] / l) * wd * k + n[d] * 0.0012); }, P.map((_, i) => i), [-1, 1], slot, P[L >> 1].slice(3)); };
    const F = { ...c, c, sk, half, pane, R, some, fine, far, top, side, noseZ, tailZ, move, sink, S, line, wing: colosse.wing.at };

    // ---------------------------------------------------------------- TWO COLOURS: black behind the arc and under it, paint inside it
    const flank = (x) => x > 0.55; sk.cut([[-0.866, 0], [2.4, 0], [2.4, 1.4], [-0.866, 1.4]], ZY, () => true, TRIM); sk.cut([[-1.4, 0], [-0.866, 0], [-0.866, 0.2535], [-1.4, 0.2535]], ZY, flank, TRIM);
    sk.cut(COWL, XZ, (x, y) => y > 0.76, TRIM);
    sk.cut([[-0.8661, 0.2535], ...ARC.filter((p) => p[2] > -0.86).map((p) => [p[2], p[1]]), [-0.8661, 0.858]], ZY, flank, PAINT); yield;
    // ---------------------------------------------------------------- THE OPENINGS
    for (const [z, y, A, B] of ARCH) { const { rim } = sk.cut(oval(z, y, A, B, 0, hi ? 60 : some ? 26 : 16), ZY, (x) => x > 0.45), lip = (p) => [p[0] - 0.014, p[1], p[2]]; const high = (r) => (r[0][1] + r[1][1]) / 2 > 0.254; for (const [Q, c_] of [[rim.filter(high), PAINT], [rim.filter((r) => !high(r)), TRIM]]) half.push(...wall(Q, lip, z < 0 ? c_ : TRIM, (p) => [0.7, ((y - p[1]) / B) * 0.7, ((z - p[2]) / A) * 0.7]), ...wall(push(rim, lip), (p) => [0.62, p[1], p[2]], RUBBER)); } yield;
    frontCut(F); yield; sideCut(F); yield; rearCut(F); yield;
    { const up = (x, y, z) => y > 0.77 && z < -0.3, { out, rim } = sk.cut(R(GLASS), XZ, up); half.push(...wall(rim, sink(0.02), RUBBER)); (some ? pane : half).push(...move(out, sink(0.002), LENS)); if (hi) half.push(...move(out.filter((t) => (t[0][2] + t[1][2] + t[2][2]) / 3 < -1.25), sink(0.03), RUBBER)); }
    const saw = { body: [], glass: [] }; frontIn(F); yield; sideIn(F, saw); yield; yield* rearIn(F); yield;
    // the sill: a black blade that stands out under the door, from wheel to wheel
    if (some) S((z, k) => { const x = side(z, 0.2)[0] + 0.014 * ss(-0.93, -0.75, z) * (1 - ss(0.6, 0.84, z)) - 0.05 * ss(0.76, 0.86, z); return [[x - 0.05, 0.166, z], [x, 0.14, z], [x + 0.002, 0.128, z], [x - 0.12, 0.124, z]][k]; }, lin(-0.94, 0.86, far(25, 7)), [0, 1, 2, 3], RUBBER + 0.3, [1, 0.3, 0]);
    // the ridge down the middle, on the bonnet and from the top of the windscreen to the tail
    if (some) for (const [a, b, slot] of [[-2.1, -1.56, PAINT], [-0.5, 1.93, TRIM]]) S((z, k) => { let i = 0; while (i < RIDGE.length - 2 && z > RIDGE[i + 1][0]) i++; const p = RIDGE[i], q = RIDGE[i + 1], h = mix(p[1], q[1], (z - p[0]) / (q[0] - p[0])) * (b > 0 ? (1 - ss(1.84, 1.93, z)) * ss(-0.5, -0.38, z) : ss(-2.1, -1.98, z) * (1 - ss(-1.66, -1.56, z))), [x, u] = [[0.026, -0.12], [0.017, 0.3], [0.0065, 0.88], [0, 1]][k]; return [x, top(x, z) + h * u - (k ? 0 : 0.001), z]; }, lin(a, b, far(b > 0 ? 41 : 13, b > 0 ? 9 : 4)), [0, 1, 2, 3], slot, [0.3, 1, 0]);
    // the two halves meet exactly on the middle: what lies within 6 mm of it goes onto it and looks straight ahead.
    const seen = new Set(), meet = (T) => { for (const t of T) for (let i = 0; i < 3; i++) { const p = t[i]; if (seen.has(p)) continue; seen.add(p); if (p[0] < 0.006) { p[0] = 0; if (p.length > 5) { const l = hypot(p[4], p[5]) || 1; p[3] = 0; p[4] /= l; p[5] /= l; } } } return T.filter((t) => t[0][0] || t[1][0] || t[2][0]); };
    lay(m, meet(sk.t)); lay(m, half.splice(0)); lay(g, meet(pane.splice(0))); yield;

    // ---------------------------------------------------------------- UNDER IT: arches closed at the back, the floor
    m.mirrorX(() => {
      for (const [z, y, A, B] of ARCH) m.surf((a, k) => { const t = clamp(a, 0, PI), low = a < 0 || a > PI; return [0.621, mix(y, low ? 0.125 : y + sin(t) * (B + 0.004), low ? 1 : k), z + cos(t) * (A + 0.01) * (low ? 1 : k)]; }, [-0.01, ...lin(0, PI, far(15, 8)), PI + 0.01], [0, 1], RUBBER);
      m.surf((z, k) => { const near_ = min(abs(z - ZF) / 0.39, abs(z - ZR) / 0.41); return [k * (near_ < 1.005 ? 0.622 : max(0.4, side(z, 0.2)[0] - 0.05)), 0.145, z]; }, [-2.12, -1.9, ZF - 0.402, ZF - 0.39, ZF + 0.39, ZF + 0.402, 0, ZR - 0.422, ZR - 0.41, ZR + 0.41, ZR + 0.422, 1.8], [0, 1], RUBBER);
      mirror(m, { lin, far, TRIM, LENS, RIM: c.RIM, PAINT, RUBBER });
    }); yield;

    // ---------------------------------------------------------------- THE CABIN, seen from outside
    if (some) {
      m.surf((z, x) => [x * 0.72, 0.24, z], [-0.95, 0.53], [-1, 1], CLOTH); m.surf((x, t) => [x, mix(0.24, min(1.1, top(x, 0.5) - 0.04), t), 0.5 - 0.05 * t], [...lin(-0.7, 0.7, far(13, 7))], [0, 0.6, 1], CLOTH);
      m.surf((x, t) => { const p = [[0.832, -1.3], [0.85, -1.05], [0.85, -0.75], [0.82, -0.6], [0.76, -0.55], [0.64, -0.6], [0.45, -0.78]], i = clamp(Math.floor(t), 0, 5), f = t - i, hump = 0.03 * exp(-(((x - SX) / 0.17) ** 2)) * ss(0.5, 2.5, t) * (1 - ss(4, 5, t)); return [x * 0.92 * (1 - 0.35 * (1 - ss(0, 1.6, t))), mix(p[i][0], p[i + 1][0], f) + hump, mix(p[i][1], p[i + 1][1], f)]; }, lin(-0.75, 0.75, far(17, 7)), [0, 1, 2, 3, 4, 5, 6], CLOTH);
      m.surf((t, x) => { const p = [[0.78, -0.56], [0.74, -0.5], [0.52, -0.2], [0.46, -0.08], [0.44, 0.44]], i = clamp(Math.floor(t), 0, 3), f = t - i; return [x * mix(0.05, 0.06, f), mix(p[i][0], p[i + 1][0], f), mix(p[i][1], p[i + 1][1], f)]; }, [0, 1, 2, 3, 4], [-1, 1], METAL + 0.1); m.mirrorX(() => { m.surf((z, t) => [mix(0.76, 0.72, ss(0, 0.4, t)) - 0.2 * ss(0.05, 0.4, z), mix(0.83, 0.26, t), z], [-0.95, -0.3, 0.1, 0.3, 0.5], [0, 0.3, 0.32, 1], CLOTH); });
      { const { THREE } = c; m.geo(new THREE.TorusGeometry(0.175, 0.016, 6, far(22, 14)).rotateX(-0.4).translate(SX, 0.79, -0.36), CLOTH); m.box(SX, 0.79, -0.36, 0.32, 0.035, 0.02, METAL, { rx: -0.4 }); }
      // two hard shells, black, with a blue panel let into the back and the cushion
      { const C = [[0.33, -0.2], [0.375, -0.12], [0.36, 0.02], [0.35, 0.14]], K = [[0.38, 0.17], [0.5, 0.225], [0.66, 0.262], [0.82, 0.297], [0.93, 0.325], [1.02, 0.352], [1.055, 0.366]], W = [0.215, 0.232, 0.235, 0.222, 0.19, 0.15, 0.115], at = (P, t) => { const i = clamp(Math.floor(t), 0, P.length - 2), f = t - i; return typeof P[0] === 'number' ? mix(P[i], P[i + 1], f) : [mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f)]; }, U = hi ? [-1, -0.86, -0.7, -0.35, 0, 0.35, 0.7, 0.86, 1] : [-1, -0.7, 0, 0.7, 1], wing = (u) => 0.075 * ss(0.62, 0.95, abs(u));
        for (const x of [-SX, SX]) { const back = (t, u) => { const [y, z] = at(K, t); return [x + at(W, t) * u, y, z - wing(u) * (1 - ss(3, 5, t))]; }, seat = (t, u) => { const [y, z] = at(C, t); return [x + 0.235 * u, y + wing(u) * 0.9, z]; }, T = hi ? lin(0, 6, 13) : [0, 2, 4, 6];
          m.surf((t, u) => back(t, u), T, U, CLOTH); m.surf((t, u) => seat(t, u), [0, 1, 2, 3], U, CLOTH); m.surf((t, u) => { const p = back(t, u); return [p[0], p[1], p[2] + 0.05]; }, T, [...U].reverse(), TRIM);
          m.surf((t, k) => { const p = back(6, t); return [p[0], p[1] + 0.012 * sin(PI * k), p[2] + 0.05 * k]; }, U, [0, 0.5, 1], CLOTH); for (const e of [-1, 1]) m.surf((t, k) => { const p = back(t, e); return [p[0], p[1], p[2] + 0.05 * k]; }, T, e > 0 ? [0, 1] : [1, 0], CLOTH);
          m.surf((t, u) => { const p = back(t, u * 0.56); return [p[0], p[1], p[2] - 0.004]; }, hi ? lin(0.6, 4.1, 7) : [0.6, 4.1], [-1, 0, 1], PAINT); m.surf((t, u) => { const p = seat(t, u * 0.6); return [p[0], p[1] + 0.004, p[2]]; }, [0.7, 2, 2.9], [-1, 1], PAINT); } }
      if (driver) { const x = SX, f = hi ? 0.5 : 0.2; m.tube([[x, 0.5, 0.14, 0.17, 0.11], [x, 0.7, 0.215, 0.215, 0.115], [x, 0.82, 0.24, 0.15, 0.09], [x, 0.87, 0.24, 0.07, 0.07]], CLOTH, far(7, 6), far(10, 8)); yield* forge('aliseo', f); helmet(m, { x, y: 0.985, z: 0.215, size: 0.94 }, 'aliseo', f); for (const s of [-1, 1]) m.tube([[x + s * 0.18, 0.79, 0.22, 0.055, 0.055], [x + s * 0.25, 0.68, 0.1, 0.05, 0.05], [x + s * 0.235, 0.68, -0.08, 0.043, 0.043], [x + s * 0.17, 0.78, -0.29, 0.036, 0.036]], CLOTH, far(8, 6), far(7, 6)); }
    } else { m.surf((x, z) => [x * 0.65, 0.83, z], [-1, 1], [-1, 0.5], CLOTH); if (driver) helmet(m, { x: SX, y: 0.985, z: 0.215, size: 0.94 }, 'aliseo', 0.2); }
    yield;
    shut.body = m.i.length; shut.glass = g.i.length; lay(m, saw.body); lay(g, saw.glass); void aero; void stay;
  },
};

// ---------------------------------------------------------------- its wheel: five pairs of slim arms. Each pair starts together at the nuts, opens like a tulip and meets the rim at ten even
// places. The faces are bright, their sides and the bed are black; five nuts, and a small cap far inside
export function tulip({ m, rr, h, q, lathe, round, RIM, TRIM, METAL, RUBBER }) {
  const TAU = PI * 2, near = q > 0.5, k0 = rr / 0.28; lathe([[h + 0.0068, rr - 0.0035], [h + 0.0062, rr - 0.0085]], RIM + 0.35, round); lathe([[h + 0.0062, rr - 0.0085], [h + 0.001, rr - 0.012], [h - 0.012, rr - 0.02], [h - 0.03, rr - 0.028]], TRIM, round);
  const A = [[0.045, 0.0125, 0.0135], [0.075, 0.0165, 0.0135], [0.11, 0.028, 0.0125], [0.15, 0.0455, 0.0108], [0.195, 0.0625, 0.0102], [0.23, 0.0735, 0.0105], [0.247, 0.0795, 0.0125], [0.2575, 0.0835, 0.0175]].map((a) => a.map((v) => v * k0)), x = (r) => h - 0.004 + 0.0095 * clamp((r / rr - 0.86) / 0.09, 0, 1) - 0.05 * (1 - clamp(r / rr, 0, 1)) ** 1.35, I = near ? Array.from({ length: 15 }, (_, i) => i / 2) : [0, 2, 4, 7];
  for (let k = 0; k < 5; k++) { const a0 = ((k + 0.5) / 5) * TAU, c = cos(a0), d = sin(a0), P = (r, u, z) => [z, c * r - d * u, d * r + c * u], pick = (i) => { const j = clamp(Math.floor(i), 0, 6), t = i - j; return [0, 1, 2].map((n) => mix(A[j][n], A[j + 1][n], t)); };
    for (const s of [-1, 1]) { const at = (i, v, dx) => { const [r, u, w] = pick(i); return P(r - v * w * 0.33, s * (u + v * w), x(hypot(r - v * w * 0.33, u + v * w)) + dx); }; m.surf((i, v) => at(i, v, 0.006 * (1 - abs(v)) - 0.001), I, near ? [-1, 0, 1] : [-1, 1], RIM + 0.35); if (near) for (const e of [-1, 1]) m.surf((i, v) => at(i, e, -0.001 - 0.034 * v), I, [0, 1], TRIM); }
    if (near) { const [y, z] = [c * 0.057 * k0, d * 0.057 * k0]; m.cyl(x(0.057) + 0.001, y, z, 0.0095, 0.0095, 0.02, RUBBER, 'x', 12); m.cyl(x(0.057) + 0.0025, y, z, 0.0062, 0.0062, 0.02, METAL, 'x', 6); } }
  m.cyl(h - 0.066, 0, 0, 0.074 * k0, 0.07 * k0, 0.045, TRIM, 'x', near ? 30 : 12); m.cyl(h - 0.056, 0, 0, 0.033, 0.035, 0.045, RUBBER, 'x', near ? 22 : 8); if (near) lathe([[h - 0.033, 0.033], [h - 0.0325, 0.029]], METAL, 22);
}
tulip.bed = 2; tulip.round = 60;
