// The helmets of the riders of light, worked out and not modelled: a closed form without a wobble, cut where a made thing is cut. Metres, the middle of the head is 0, 0, 0, forward is -z, up is +y.
// drop = a dome of dark mirror, one wide black glass from ear to ear with a rim round it, round pieces on the ears. visor = a tall egg, its whole face one black glass.
// shell = a file of its own (shell.js): plates in layers.
// The form is one curve all over (how sharply it bends never jumps, so no line it mirrors has a kink). Rim, ear pieces and hem are cut with a small broken edge that catches the light. Lines of light and joints are not laid on:
// cloth.js draws them from where a point lies on the helmet (aU), so they are as sharp as the picture allows and never crawl.
import { shell } from './shell.js';
const { sin, cos, abs, min, max, hypot, PI, sqrt, asin } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => min(b, max(a, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, RAD = PI / 180;
/** what a piece is made of (cloth.js, lid) */
export const PART = { MIRROR: 0, GLASS: 1, RIM: 2, PAD: 3, EAR: 4, SATIN: 5, FACE: 6, TRIM: 7 };

/** a form: H = height of the crown over the middle, L = from the middle down to the hem at the chin, nape = how much higher the hem is behind, W and D = half as wide and half as long at its fullest,
 *  side, front, back = how much of that is left at the hem, square = fuller than an oval between front and side, point = how much of that the chin gives back */
const FORMS = {
  drop: { H: 0.138, L: 0.133, nape: 0.026, W: 0.1175, D: 0.145, side: 0.69, front: 0.78, back: 0.61, square: 0.03, point: 0.07, E: 2.45, lip: 0.0085, jaw: 0.012 },
  visor: { H: 0.138, L: 0.133, nape: 0.05, W: 0.1025, D: 0.1425, side: 0.5, front: 0.76, back: 0.6, square: 0.015, point: 0.05, E: 2.3, lip: 0.006, jaw: 0.012 },
};
function formOf(F) {
  const { H, L, W, D, E } = F, q = 1 / E, l = q * (L / H) ** 2, slope = {}, low = (u, end) => { let s = slope[end]; if (!s) { s = 1 - end; for (let i = 0; i < 60; i++) { const h = s / (2 * l); s = (1 - end) / (sqrt(1 + h * h) - h); } slope[end] = s; } const h = s / (2 * l); return 1 - s * (sqrt(u * u + h * h) - h); }; // below the middle: the same bend as above to begin with, then ever straighter down to the hem, and never hollow
  /** at a height: [half width, half length, middle] */
  const at = (y) => { if (y >= 0) { const s = max(0, 1 - (y / H) ** 2) ** q; return [W * s, D * s, 0]; } const u = -y / L, f = D * low(u, F.front), b = D * low(u, F.back); return [W * low(u, F.side), (f + b) / 2, (b - f) / 2]; };
  const full = (X, Z, y) => { const u = max(0, -y / L); return (F.square - F.point * u * u * (1 - Z) * 0.5) * 4 * X * X * Z * Z; };
  /** a: round the head, 0 = ahead, to the right + */
  const place = (a, y) => { const [w, d, m] = at(y), X = sin(a), Z = -cos(a), r = 1 / (1 - full(X, Z, y)); return [X * r * w, y, m + Z * r * d]; };
  const G = (x, y, z) => { const yy = min(y, 0), [w, d, m] = at(yy), X = x / w, Z = (z - m) / d, p = X * X + Z * Z || 1e-12, r = sqrt(p) * (1 - full(X / sqrt(p), Z / sqrt(p), y) * min(1, p)); return r ** E + (y > 0 ? (y / H) ** 2 : 0); };
  const normal = ([x, y, z]) => { const e = 2e-4, n = [G(x + e, y, z) - G(x - e, y, z), G(x, y + e, z) - G(x, y - e, z), G(x, y, z + e) - G(x, y, z - e)], k = hypot(...n) || 1; return n.map((v) => v / k); };
  return { place, normal, H, L, lip: F.lip, hem: (a) => -L + F.nape * (1 - cos(a)) / 2 + F.jaw * sin(a) ** 2 };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); }, off = (p, n, h) => p.map((v, i) => v + n[i] * h);

/** the pieces in one list. grid(rows, columns, f(i, j) => [point, normal]) */
function sheet() {
  const P = [], N = [], S = [], I = [];
  const grid = (rows, cols, part, f) => { const b = P.length / 3; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const [p, n] = f(i, j); P.push(...p); N.push(...n); S.push(part); } const at = (k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]];
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) { const a = b + i * cols + j; for (const [q, r, s] of [[a, a + cols, a + 1], [a + 1, a + cols, a + cols + 1]]) { const A = at(q), B = at(r), C = at(s), x = cross(B.map((v, e) => v - A[e]), C.map((v, e) => v - A[e])), k = hypot(...x); if (k < 1e-10) continue; const m = [0, 1, 2].map((e) => N[q * 3 + e] + N[r * 3 + e] + N[s * 3 + e]); I.push(q, ...(x[0] * m[0] + x[1] * m[1] + x[2] * m[2] < 0 ? [s, r] : [r, s])); } } };
  /** a cut edge: an outline [out, up] taken along frames { p, o, u }, every flat of it with a normal of its own, on the left or the right of the way it runs */
  const cut = (L, frames, part, hand = 1) => { for (let k = 0; k < L.length - 1; k++) { const [a, b] = [L[k], L[k + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), x = (hand * (b[1] - a[1])) / l, y = (-hand * (b[0] - a[0])) / l; grid(2, frames.length, typeof part === 'function' ? part(k) : part, (i, j) => { const { p, o, u } = frames[j], q = L[k + i]; return [p.map((v, e) => v + o[e] * q[0] + u[e] * q[1]), o.map((v, e) => v * x + u[e] * y)]; }); } };
  return { grid, cut, done: () => ({ n: P.length / 3, P: new Float32Array(P), N: new Float32Array(N), slot: new Uint8Array(S), bones: null, share: null, uv: null, I: Uint32Array.from(I) }) };
}
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/** the ear pieces: where they sit and how big they are. cloth.js knows the same numbers */
export const EAR = { a: 97 * RAD, y: -0.002, r: 0.036, axis: (s) => unit([s, 0.03, 0.03]) };
/** the edges of the wide glass: upper, lower, by how far round one is (radians) */
export const GLASS = { top: (a) => mix(0.045, 0.029, ss(0, 1, min(1, abs(a) / EAR.a))), low: (a) => mix(-0.05, -0.031, ss(0, 1, min(1, abs(a) / EAR.a))) };

function hem(m, F, n, q) { // the lower edge goes round into the inside, and a dark pad closes it to the neck
  const A = steps(-PI, PI, n), R = F.lip, base = A.map((a) => { const p = F.place(a, F.hem(a)), k = F.normal(p), t = unit([k[0], 0, k[2]]); return { p, k, t }; });
  const turn = steps(0, 1, q); m.grid(q + 1, n + 1, PART.TRIM, (i, j) => { const { p, t } = base[j], w = turn[i] * PI, c = off(p, t, -R); return [[c[0] + t[0] * R * cos(w), c[1] - R * sin(w), c[2] + t[2] * R * cos(w)], [t[0] * cos(w), -sin(w), t[2] * cos(w)]]; });
  m.grid(4, n + 1, PART.PAD, (i, j) => { const { p, t } = base[j], u = [0, 0.3, 0.7, 1][i], e = [sin(A[j]) * 0.056, p[1] + 0.05, 0.0 - cos(A[j]) * 0.056], q = off(p, t, -2 * R), s = u ** 1.5; return [[mix(q[0], e[0], u), mix(q[1], e[1], s), mix(q[2], e[2], u)], unit([-t[0] * 0.7, -0.7, -t[2] * 0.7])]; });
}
/** round pieces on the ears: a low drum with a broken edge, a groove for the ring of light, a lens in it */
function ears(m, F, n, g) {
  for (const s of [-1, 1]) { const p = F.place(s * EAR.a, EAR.y), x = EAR.axis(s), v = unit(cross(x, [1, 0, 0].map((_, e) => (e === 1 ? 1 : 0)))), u = cross(v, x), r = EAR.r, base = off(p, x, -0.013), T = 0.0195;
    m.cut([[r, 0], [r, T - 0.0016], [r - 0.0016, T], [r - 0.0068, T], [r - 0.0076, T - 0.0012], [r - 0.0142, T - 0.0012], [r - 0.015, T], [r - 0.0162, T]], steps(0, 2 * PI, n).map((w) => ({ p: base, o: u.map((q, e) => q * cos(w) + v[e] * sin(w)), u: x })), (k) => (k === 4 ? PART.EAR : PART.RIM)); const Q = 0.034, R = r - 0.0162; m.grid(g + 1, n + 1, PART.FACE, (i, j) => { const w = (j / n) * 2 * PI, q = R * (1 - i / g), h = T + sqrt(Q * Q - q * q) - sqrt(Q * Q - R * R); return [[0, 1, 2].map((e) => base[e] + x[e] * h + (u[e] * cos(w) + v[e] * sin(w)) * q), [0, 1, 2].map((e) => (x[e] * sqrt(Q * Q - q * q) + (u[e] * cos(w) + v[e] * sin(w)) * q) / Q)]; }); /* and a low lens of black glass in the middle */ }
}
/** frames along an edge of a glass: o = across it, away from the glass (s = 1 up, -1 down), u = off the skin */
const along = (F, A, edge, s) => A.map((a) => { const p = F.place(a, edge(a)), n = F.normal(p), d = 1e-3, t = unit(F.place(a + d, edge(a + d)).map((v, e) => v - F.place(a - d, edge(a - d))[e])), o = unit(cross(n, t)), k = Math.sign(o[1]) * s; return { p, u: n, o: o.map((v) => v * k) }; });
function drop(near) {
  const F = formOf(FORMS.drop), m = sheet(), E = EAR.a, nf = near ? 44 : 20, nb = near ? 32 : 12, front = steps(-E, E, nf), back = steps(E, 2 * PI - E, nb), all = [...front, ...back.slice(1)], wrap = (a) => (a > PI ? a - 2 * PI : a), skin = (a, y, h = 0) => { const p = F.place(a, y), n = F.normal(p); return [h ? off(p, n, h) : p, n]; }, top = (a) => GLASS.top(wrap(a)), low = (a) => GLASS.low(wrap(a));
  const up = near ? 22 : 9, down = near ? 14 : 5, band = near ? 12 : 4;
  m.grid(up + 1, all.length, PART.MIRROR, (i, j) => { const t0 = asin(top(all[j]) / F.H), y = F.H * sin(mix(t0, PI / 2, i / up)); return i === up ? [[0, F.H, 0], [0, 1, 0]] : skin(all[j], y); });
  m.grid(band + 1, back.length, PART.MIRROR, (i, j) => skin(back[j], mix(low(back[j]), top(back[j]), i / band)));
  m.grid(down + 1, all.length, PART.MIRROR, (i, j) => skin(all[j], mix(F.hem(all[j]), low(all[j]), i / down)));
  m.grid(band + 1, front.length, PART.GLASS, (i, j) => skin(front[j], mix(low(front[j]) - 0.001, top(front[j]) + 0.001, i / band), -0.0018));
  // the rim: 3.6 mm wide, a millimetre proud, broken on both sides
  const rim = [[-0.0002, -0.0024], [0, 0.0006], [0.0008, 0.0014], [0.0031, 0.0014], [0.0041, -0.0004]]; for (const [edge, s] of [[top, 1], [low, -1]]) m.cut(rim, along(F, front, edge, s), PART.RIM, -1);
  hem(m, F, near ? 64 : 24, near ? 6 : 3); ears(m, F, near ? 48 : 16, near ? 4 : 2); return m.done();
}
/** the edge of the tall glass, told as one runs round it from the nape side of the crown: how far back it reaches at a height (metres from the middle, + = behind) */
export const FACE = { back: (y) => 0.012 + 0.03 * ss(-0.02, 0.13, y) - 0.03 * ss(-0.02, -0.13, y) };
function visor(near) { // one skin all over, glass in front and shell behind, and the joint between them is a cut: the shell stands back from it by a hair
  const F = formOf(FORMS.visor), m = sheet(), rows = near ? 44 : 18, nf = near ? 40 : 20, nb = near ? 30 : 14, Y = (a, i) => { const t = i / rows, h = F.hem(a), w = Math.asin(clamp(h / 0.17, -1, 1)); const q = mix(w, PI / 2, t); return q >= 0 ? F.H * sin(q) : 0.17 * sin(q); };
  /** how far round the head the glass ends at a height */
  const end = (y) => { const z = FACE.back(y); let a = 0.02, b = PI - 0.02; for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (F.place(c, y)[2] < z) a = c; else b = c; } return (a + b) / 2; };
  const skin = (a, y, h = 0) => { const p = F.place(a, y), n = F.normal(p); return [h ? off(p, n, h) : p, n]; }, ends = Array.from({ length: rows + 1 }, (_, i) => { let e = PI / 2; for (let k = 0; k < 8; k++) e = end(Y(e, i)); return e; });
  m.grid(rows + 1, nf + 1, PART.FACE, (i, j) => { const a = mix(-ends[i], ends[i], j / nf); return i === rows ? [[0, F.H, 0], [0, 1, 0]] : skin(a, Y(a, i)); });
  m.grid(rows + 1, nb + 1, PART.SATIN, (i, j) => { const a = mix(ends[i], 2 * PI - ends[i], j / nb); return i === rows ? [[0, F.H, 0], [0, 1, 0]] : skin(a, Y(a, i)); });
  hem(m, F, near ? 64 : 24, near ? 6 : 3); return m.done();
}
const made = {}, MAKE = { drop, visor, shell };
export const LIDS = Object.keys(MAKE);
/** the helmet as a mesh: { n, P, N, slot, I }, slot = which part (PART) */
export const lidOf = (kind, near) => (made[`${kind} ${near}`] ||= (MAKE[kind] || drop)(near));
/** for a look at the bare form (tools) */
export const formsOf = () => Object.fromEntries(Object.entries(FORMS).map(([k, f]) => [k, formOf(f)]));
