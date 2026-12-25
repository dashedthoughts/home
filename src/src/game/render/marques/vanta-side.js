// The VANTA GT's flank: the long black vent that runs out of the front wheel's arch as far as the door, with one bright blade in it; the black round the side glass, which goes on
// as a thin tail down the pillar; the mirrors, the fuel lid, and the wheel with five split spokes.
import { mix, ss, clamp } from './tools.js';
import { Skin, round, wall } from './cage.js';

const { sin, cos, min, max, hypot, PI } = Math, TAU = PI * 2, ZY = [2, 1];
// z, y: the top edge grows out of the crown of the arch and then runs level, the lower edge is flat at first and sweeps up to a point at the door
const VENT = [[-1.4375, 0.62], [-1.19, 0.659], ...Array.from({ length: 13 }, (_, i) => { const t = 1 - (1 - i / 12) ** 1.4, u = 1 - t; return [u * u * -1.1 - 1.68 * u * t - 0.728 * t * t, 0.6635 * u * u + 1.366 * u * t + 0.773 * t * t]; }), [-0.95, 0.777], [-1.1, 0.776], [-1.22, 0.7715], [-1.33, 0.7605], [-1.4375, 0.743]];
/** sawn before the wheel's own opening, so the two run into each other */
export function vent({ mid, hi, m, lin, RUBBER, METAL, PAINT }, sk, half, sideX) {
  if (!mid) return; const X = lin(-1.36, -0.73, hi ? 15 : 6).map((z) => [z, sideX(z, 0.72)]), at = (z) => { let i = 0; while (i < X.length - 2 && z > X[i + 1][0]) i++; return mix(X[i][1], X[i + 1][1], (z - X[i][0]) / (X[i + 1][0] - X[i][0])); };
  const { out, rim } = sk.cut(round(VENT, hi ? 6 : 2), ZY, (x) => x > 0.45, null), keep = new Skin(), deep = (z) => 0.01 + 0.055 * ss(-0.735, -0.93, z), to = (p) => [p[0] - deep(p[2]), p[1], p[2]];
  const well = (P) => P.reduce((s, p) => s + hypot(p[2] + 1.4375, p[1] - 0.363), 0) / P.length < 0.386; half.push(...wall(rim.filter((r) => !well(r.slice(0, 2))), to, RUBBER)); const M = new Map(), k = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...to(p), p[3], p[4], p[5]])); return r; }; keep.t = out; keep.cut(Array.from({ length: hi ? 64 : 24 }, (_, i) => { const a = (i / (hi ? 64 : 24)) * TAU; return [-1.4375 + cos(a) * 0.389, 0.363 + sin(a) * 0.389]; }), ZY, () => true, null); half.push(...keep.t.map(([a, b, d]) => [k(a), k(b), k(d), RUBBER]));
  // the blade: level, thick by the wheel, drawn out to nothing before the door
  m.mirrorX(() => m.surf((t, a) => { const z = mix(-1.262, -0.835, t), h = 0.0095 * (1 - ss(0.35, 1, t) * 0.9) * (0.25 + 0.75 * ss(0, 0.1, t)); return [at(z) - 0.008 - 0.014 * (1 - cos(a)) * 0.5 - 0.003 * t, mix(0.733, 0.7475, t) + h * sin(a), z]; }, lin(0, 1, hi ? 14 : 5), lin(PI * 0.75, -PI * 0.75, hi ? 7 : 4), METAL + 0.345));
  // a slanted fin in the body's colour stands at its mouth, behind the edge of the arch
  if (hi) m.mirrorX(() => m.surf((t, w) => { const z = mix(-1.318, -1.17, t) + w * mix(0.03, 0.078, t); return [at(z) - 0.012 - 0.03 * w * (1 - 0.4 * t), mix(0.748, 0.667, t) - 0.004 * w, z]; }, lin(0, 1, 6), [1, 0], PAINT));
}

// ---- the side glass stands in black. In front of it a small black corner carries the mirror; behind its point the black goes on, a hand high, and thins out on the way to the deck
const CORNER = [[-0.645, 0.941], [-0.4, 0.947], [-0.4, 1.035], [-0.555, 0.972]], FOOT = [[0.58, 0.936], [0.95, 0.983], [1.215, 1.012], [1.215, 1.072], [0.58, 0.965]], ROOT = [[1.16, 1.006], [1.225, 1.0135], [1.225, 1.0725], [1.16, 1.088]];
// the tail of it: z, and how high its upper and its lower edge run
const TAILS = [[1.215, 1.0745, 1.0125], [1.29, 1.0575, 1.0165], [1.4, 1.047, 1.0165], [1.52, 1.034, 1.0095], [1.64, 1.017, 0.999], [1.76, 0.9985, 0.9855], [1.88, 0.976, 0.9735]];
export function black({ mid, TRIM }, sk) { if (mid) { sk.cut(CORNER, ZY, (x, y) => x > 0.66 && y > 0.9, TRIM); for (const o of [FOOT, ROOT]) sk.cut(o, ZY, (x, y) => x > 0.3 && y > 0.9, TRIM); } }

/** small things on the flank: the edge of the shelf, the cut behind the rear wheel, the fuel lid on the right, the little round sensors */
export function small({ c, line, bend, topY }) {
  const { m, hi, mid, lin, RUBBER, TRIM } = c, side = (p, wd, k = 5) => line(bend(p, k).map(([z, y]) => [y, z]), 0, 1, wd, RUBBER);
  if (mid) { const xOf = (z, y) => { let a = 0.2, b = 0.88; for (let i = 0; i < 18; i++) { const x = (a + b) / 2; if (topY(x, z) > y) a = x; else b = x; } return a; }, E = bend(TAILS.map(([z, u]) => [z, u]), hi ? 4 : 2), F = bend(TAILS.map(([z, , l]) => [z, l]), hi ? 4 : 2), X = E.map(([z, y], i) => [z, xOf(z, y), xOf(z, F[i][1])]);
    m.mirrorX(() => m.surf((i, v) => { const k = clamp(Math.floor(i), 0, X.length - 2), e = (j) => mix(X[k][j], X[k + 1][j], i - k), z = e(0), x = mix(e(1), e(2), v); return [x + 0.0012, topY(x, z) + 0.0018, z]; }, X.map((_, i) => i), lin(0, 1, hi ? 5 : 3), TRIM)); }
  if (!hi) return;
  side([[-1.084, 0.189], [-0.96, 0.227], [-0.84, 0.265], [-0.704, 0.2995]], (t) => 0.0022 + 0.006 * sin(PI * clamp(t, 0, 1)) ** 0.8, 10);
  line(bend([[0.906, -0.7295], [0.88, -0.7245], [0.848, -0.706], [0.812, -0.672], [0.788, -0.634]], 5), 1, 1, 0.003, RUBBER); // the door's front cut turns in towards the screen
  side([[1.543, 0.735], [1.62, 0.765], [1.72, 0.8], [1.8, 0.824]], 0.0018);
  for (const [z, y] of [[-1.842, 0.527], [1.862, 0.634]]) line(lin(0, TAU, 13).map((a) => [y + sin(a) * 0.0105, z + cos(a) * 0.0105]), 0, 1, 0.0018, RUBBER);
  m.surf((a, w) => { const r = 0.073 + (w - 0.5) * 0.0036, x = 0.775 + cos(a) * r, z = 1.672 + sin(a) * r; return [x, topY(x, z) + 0.0016, z]; }, lin(0, TAU, 37), [0, 1], RUBBER);
}

/** the mirror: a long shell, low in front and full behind, painted above and black below, on a flat black arm */
export function mirror({ m, hi, mid, lin, PAINT, TRIM, LENS }) {
  const z = (t) => mix(-0.425, -0.24, t), cut = (t) => mix(0.988, 1.004, t), hx = (t) => 0.098 * Math.sqrt(max(0, 1 - (1 - min(1, t / 0.8)) ** 2)) * (1 - 0.12 * max(0, t - 0.8) / 0.2), up = (t) => 0.067 * Math.sqrt(max(0, 1 - (1 - min(1, t / 0.72)) ** 2.2)) * (1 - 0.18 * (max(0, t - 0.72) / 0.28) ** 2), low = (t) => 0.043 * Math.sqrt(max(0, 1 - (1 - min(1, t / 0.6)) ** 2)), cx = (t) => 0.964 - 0.03 * (1 - t);
  const f = (t, a) => [cx(t) + hx(t) * cos(a) * (sin(a) < 0 ? 1 - 0.18 * sin(a) ** 2 : 1), cut(t) + (sin(a) > 0 ? up(t) : low(t)) * sin(a) + 0.006 * cos(a), z(t) + 0.036 * cos(a) * t], T = (hi ? [0.0002, 0.008, 0.03, 0.09, 0.18, 0.3, 0.45, 0.6, 0.75, 0.88, 1] : mid ? [0.004, 0.12, 0.4, 0.75, 1] : [0.004, 0.3, 1]), n = hi ? 11 : mid ? 7 : 4;
  m.mirrorX(() => { m.surf(f, T, lin(PI, 0, n), PAINT); m.surf(f, T, lin(0, -PI, n), TRIM);
    m.surf((a, r) => { const p = f(1, a); return [mix(cx(1), p[0], r), mix(cut(1), p[1], r), p[2] + 0.004 * (r - 1)]; }, lin(0, TAU, hi ? 21 : 9), [1, 0.9], TRIM); if (mid) m.surf((a, r) => { const p = f(1, a); return [mix(cx(1), p[0], r), mix(cut(1), p[1], r), p[2] - 0.0006]; }, lin(0, TAU, hi ? 21 : 9), [0.9, 0.01], LENS);
    if (mid) m.tube([[0.775, 0.945, -0.47, 0.05, 0.011], [0.85, 0.949, -0.43, 0.045, 0.008], [0.94, 0.958, -0.36, 0.045, 0.01]], TRIM, hi ? 6 : 2, hi ? 10 : 5); });
}

// half a spoke, in parts of the radius [out, across]: an arm runs straight from the fork to the rim
const RIB = [[0.3, 0.012], [0.45, 0.115], [0.6, 0.229], [0.75, 0.342], [0.893, 0.45]], TWIG = [[0.565, 0.196], [0.77, 0.205], [0.978, 0.211]];
/** the wheel: five spokes, each a wide Y, and each arm throws off one more: twenty ends at the rim */
export function split({ m, rr, h, q, lin, lathe, RIM, TRIM, RUBBER, METAL }) {
  const R = rr - 0.012, D = 0.046, fine = q > 0.5, best = q > 0.7, xAt = (r) => h - D + (D - 0.008) * ss(0.22, 1.02, r) - 0.002;
  const way = (P) => (t) => { const u = clamp(t, 0, 1) * (P.length - 1), i = min(P.length - 2, Math.floor(u)), f = u - i, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)); };
  /** a rib with a flat back and two slopes, and its walls behind it */
  const rib = (a0, s, P, wd, n, sink = 0) => { const w = way(P), f = (t, v) => { const p = w(t), e = w(min(1, t + 0.01)), g = w(max(0, t - 0.01)), l = hypot(e[0] - g[0], e[1] - g[1]), k = v * wd(t), o = (p[0] - ((e[1] - g[1]) / l) * k) * R, c = (p[1] + ((e[0] - g[0]) / l) * k) * R * s, r = hypot(o, c); return [xAt(r / R) - sink - 0.0075 * Math.abs(v), cos(a0) * o - sin(a0) * c, sin(a0) * o + cos(a0) * c]; }, T = lin(0, 1, n), V = fine ? [-1, -0.2, 0.2, 1] : [-1, 1];
    m.surf(f, T, s > 0 ? V : [...V].reverse(), RIM + 0.336); if (fine) for (const e of [-1, 1]) m.surf((t, z) => { const p = f(t, e); return [p[0] - 0.028 * z, p[1], p[2]]; }, T, [0, 1], RIM + 0.2); };
  for (let k = 0; k < 5; k++) { const a0 = (k / 5) * TAU;
    for (const s of [-1, 1]) { rib(a0, s, RIB, (t) => (0.036 - 0.008 * ss(0.1, 0.8, t) + 0.012 * ss(0.93, 1, t)), best ? 9 : fine ? 6 : 4); rib(a0, s, TWIG, (t) => 0.0245 + 0.01 * ss(0.88, 1, t) + 0.008 * (1 - ss(0, 0.2, t)), best ? 6 : 3, 0.0015); }
    // the stem: broad and solid, two ridges with a shallow valley between them, waisted half way
    const st = (t, v, z = 0) => { const o = mix(0.1, 0.385, t) * R, c = v * R * (0.066 + 0.03 * (1 - ss(0, 0.45, t)) + 0.012 * ss(0.6, 1, t)), b = Math.abs(v); return [xAt(o / R) - 0.0035 - 0.007 * hypot((b - 0.62) / 0.5, 0.15) - z, cos(a0) * o - sin(a0) * c, sin(a0) * o + cos(a0) * c]; }, T = lin(0, 1, fine ? 6 : 3);
    m.surf((t, v) => st(t, v), T, fine ? [-1, -0.62, -0.2, 0.2, 0.62, 1] : [-1, 1], RIM + 0.336); if (fine) for (const e of [-1, 1]) m.surf((t, z) => st(t, e, 0.024 * z), T, [0, 1], RIM + 0.2); }
  lathe([[h + 0.0055, rr + 0.006], [h + 0.007, rr + 0.001], [h + 0.001, rr - 0.007], [h - 0.012, rr - 0.015], [h - 0.03, rr - 0.019]], RIM);
  m.cyl(h - D - 0.024, 0, 0, 0.086, 0.09, 0.02, RIM + 0.25, 'x', fine ? 24 : 10); m.cyl(h - D + 0.002, 0, 0, 0.034, 0.038, 0.022, TRIM, 'x', fine ? 20 : 10);
  if (fine) m.cyl(h - 0.155, 0, 0, rr - 0.03, rr - 0.03, 0.01, RUBBER, 'x', 30); // no daylight between the disc and the rim
  if (best) for (let k = 0; k < 48; k++) { const a = (k / 48) * TAU, r = rr * [0.52, 0.7, 0.61][k % 3]; m.surf((i, j) => [h - 0.1042, cos(a) * r + i * 0.0034, sin(a) * r + j * 0.0034], [-1, 1], [1, -1], RUBBER); } // the holes drilled in it
  if (best) for (let k = 0; k < 5; k++) { const a = ((k + 0.5) / 5) * TAU; m.cyl(h - D - 0.008, cos(a) * 0.063, sin(a) * 0.063, 0.0095, 0.0105, 0.018, METAL, 'x', 8); }
}
split.bed = 3; split.round = 60; // the bed of the rim lies in the dark, and the rim is a finer circle
