// The edge: a helmet of the riders of light, built of plates. Metres, the middle of the head is 0, 0, 0, forward is -z, up is +y. Only the right half is told, the left is its mirror.
// A long skull that runs down into a wedge. One great smooth glass from the crown to a chin pushed forward; behind it matt plates that lap over each other, each with its own thickness and a broken edge, over a dark inner shell;
// a spoiler over a back that is cut off; and one thick band of light with hard corners, sunk between the plates: from the back over a ring at the temple, twice kinked, along the jaw to the chin.
const { max, min, hypot, PI, floor, sin, cos } = Math, mix = (a, b, t) => a + (b - a) * t;
const add = (p, n, h) => [p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, t) => a.map((v, e) => mix(v, b[e], t));
/** what a piece is made of (cloth.js, lid): matt plate, its broken edge, the dark inside, light, a wall and an edge that light falls on, the great glass, the small dark glass under it */
export const EDGE = { PAD: 3, TRIM: 7, MATT: 8, BEVEL: 9, INNER: 10, LIGHT: 11, WALL: 12, LIT: 13, GLASS: 14, UNDER: 15 };
const SIZE = [1.04, 1.06, 0.95]; // the lines below are drawn in millimetres; so much is the head bigger

const curve = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** a smooth line through points, u from 0 to 1; round: it goes over the middle of the head without a kink */
const thread = (pts, round) => { const n = pts.length - 1, at = (i) => (i < 0 ? (round ? [-pts[1][0], pts[1][1], pts[1][2]] : add(sub(pts[0], pts[1]), pts[0], 1)) : i > n ? add(sub(pts[n], pts[n - 1]), pts[n], 1) : pts[i]); return (u) => { const s = min(n - 1e-6, max(0, u * n)), i = floor(s), q = [at(i - 1), at(i), at(i + 1), at(i + 2)]; return q[1].map((_, e) => curve(q[0][e], q[1][e], q[2][e], q[3][e], s - i)); }; };
const table = (T) => (x) => { let i = 0; while (i < T.length - 2 && x > T[i + 1][0]) i++; const g = (k) => T[max(0, min(T.length - 1, k))], h = T[i + 1][0] - T[i][0], t = max(0, min(1, (x - T[i][0]) / h)), m = (k) => (g(k + 1)[1] - g(k - 1)[1]) / ((g(k + 1)[0] - g(k - 1)[0]) || 1), a = T[i][1], b = T[i + 1][1], p = m(i) * h, q = m(i + 1) * h; return a + p * t + (3 * (b - a) - 2 * p - q) * t * t + (2 * (a - b) + p + q) * t * t * t; };
/** half the width of the head: by the height, and how much of it is left farther ahead and behind */
const WIDE = table([[-122, 32], [-100, 52], [-70, 71], [-40, 88], [0, 101], [25, 103], [50, 97], [75, 78], [95, 55], [112, 26]]), LEFT = table([[-150, 0.36], [-120, 0.61], [-95, 0.76], [-70, 0.87], [-40, 0.95], [0, 0.985], [35, 1], [70, 0.955], [100, 0.85], [125, 0.68], [145, 0.48]]);
/** a point on the side of the head: along, up, and how far it stands out */
const side = (z, y, h = 0) => [WIDE(y) * LEFT(z) + h, y, z];

function sheet() {
  const P = [], N = [], S = [], U = [], I = [];
  const half = (rows, cols, part, f, k) => { const b = P.length / 3; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const [p, n, w = 99] = f(i, j), q = unit(n.map((v, e) => v / SIZE[e])); P.push((k * p[0] * SIZE[0]) / 1000, (p[1] * SIZE[1]) / 1000, (p[2] * SIZE[2]) / 1000); N.push(q[0] * k, q[1], q[2]); S.push(part); U.push(w, 0, 0); }
    const at = (q) => P.slice(q * 3, q * 3 + 3), no = (q) => N.slice(q * 3, q * 3 + 3); for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) { const a = b + i * cols + j; for (const [q, r, s] of [[a, a + cols, a + 1], [a + 1, a + cols, a + cols + 1]]) { const A = at(q), x = cross(sub(at(r), A), sub(at(s), A)); if (hypot(...x) < 1e-9) continue; I.push(q, ...(dot(x, no(q)) + dot(x, no(r)) + dot(x, no(s)) < 0 ? [s, r] : [r, s])); } } };
  return { grid: (rows, cols, part, f) => { half(rows, cols, part, f, 1); half(rows, cols, part, f, -1); }, done: () => ({ n: P.length / 3, P: new Float32Array(P), N: new Float32Array(N), U: new Float32Array(U), slot: new Uint8Array(S), bones: null, share: null, uv: null, I: Uint32Array.from(I) }) };
}
const outward = (x, p) => (dot(x, [p[0], p[1], p[2] * 0.6]) < 0 ? x.map((v) => -v) : x);
/** the edge all round a plate: a broken corner that catches the light, and the wall down to the inner shell. ring: { p, x: off the plate, o: away from its middle, on: light falls on it } */
function rimOf(m, ring, c, T) { for (let q = 0; q < ring.length - 1; q++) { const F = [ring[q], ring[q + 1]], on = F[1].on && F[0].on; m.grid(2, 2, on ? EDGE.LIT : EDGE.BEVEL, (i, j) => { const { p, x, o } = F[j]; return [i ? add(add(p, o, c), x, -c) : p, unit(add(o, x, 1))]; }); m.grid(2, 2, on ? EDGE.WALL : EDGE.INNER, (i, j) => { const { p, x, o } = F[j]; return [add(add(p, o, c), x, -c - i * T), o]; }); } }
/** a plate of flat fields: a net of points, every mesh of it a field, a broken edge between two fields. lit: sides that light falls on (0 first row, 1 last column, 2 last row, 3 first column); half: the first column lies on the middle of the head */
function plate(m, net, { c = 1.6, T = 8, lit = [], half = false, part = EDGE.MATT, fold = true, bend = 0.955, dome = 0 } = {}) {
  const R = net.length - 1, C = net[0].length - 1, F = [];
  for (let i = 0; i < R; i++) { F.push([]); for (let j = 0; j < C; j++) { const q = [net[i][j], net[i][j + 1], net[i + 1][j + 1], net[i + 1][j]], x = outward(unit(cross(sub(q[2], q[0]), sub(q[3], q[1]))), lerp(q[0], q[2], 0.5)), at = (u, v) => lerp(lerp(q[0], q[1], u), lerp(q[3], q[2], u), v), w = hypot(...sub(at(1, 0.5), at(0, 0.5))), h = hypot(...sub(at(0.5, 1), at(0.5, 0))), a = min(0.35, c / w), b = min(0.35, c / h), a0 = half && j === 0 ? 0 : a;
    F[i].push({ x, k: [at(a0, b), at(1 - a, b), at(1 - a, 1 - b), at(a0, 1 - b)], d: [0, 1, 2, 3].map((e) => min(99, lit.includes(0) && i === 0 ? (e < 2 ? 0 : h) : 99, lit.includes(2) && i === R - 1 ? (e > 1 ? 0 : h) : 99)) }); } }
  const mid = net.flat().reduce((a, p) => add(a, p, 1 / net.flat().length), [0, 0, 0]);
  // where two fields hardly bend they are one calm surface; only a real bend is a crease
  const calm = (x, y) => dot(x, y) > bend, soft = (i, j, di, dj) => { const x = F[i][j].x; let q = x; for (const [a, b] of [[di, 0], [0, dj], [di, dj]]) { const y = F[i + a]?.[j + b]?.x || (half && j + b < 0 ? [-F[i + a]?.[0]?.x[0], F[i + a]?.[0]?.x[1], F[i + a]?.[0]?.x[2]] : null); if (y && y[1] === y[1] && calm(x, y)) q = add(q, y, 1); } return unit(q); };
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const f = F[i][j]; f.y = [soft(i, j, -1, -1), soft(i, j, -1, 1), soft(i, j, 1, 1), soft(i, j, 1, -1)].map((y, e) => (dome ? unit(add(y, sub(f.k[e], mid), dome / 50)) : y)); m.grid(2, 2, part, (s, t) => { const q = s ? (t ? 2 : 3) : t ? 1 : 0; return [f.k[q], f.y[q], f.d[q]]; }); }
  const strip = (f, a, g, b) => { const even = !fold || calm(f.x, g.x), x = unit(add(f.x, g.x, 1)); m.grid(2, 2, even ? part : EDGE.BEVEL, (s, t) => { const [h, q] = s ? [g, b[t]] : [f, a[t]]; return [h.k[q], even ? h.y[q] : x, h.d[q]]; }); };
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const f = F[i][j], r = F[i][j + 1], d = F[i + 1]?.[j], e = F[i + 1]?.[j + 1]; if (r) strip(f, [1, 2], r, [0, 3]); if (d) strip(f, [3, 2], d, [0, 1]); if (e) m.grid(2, 2, fold && !(calm(f.x, r.x) && calm(f.x, d.x) && calm(e.x, r.x) && calm(e.x, d.x)) ? EDGE.BEVEL : part, (s, t) => { const [h, q] = s ? (t ? [e, 0] : [d, 1]) : t ? [r, 3] : [f, 2]; return [h.k[q], h.y[q], h.d[q]]; }); }
  const ring = [], put = (f, a, b, s) => { const t = sub(b, a), o0 = unit(cross(t, f.x)), mid = lerp(f.k[0], f.k[2], 0.5), o = dot(o0, sub(a, mid)) < 0 ? o0.map((v) => -v) : o0; for (const p of [a, b]) ring.push({ p, x: f.x, o, on: lit.includes(s) }); };
  for (let j = 0; j < C; j++) put(F[0][j], F[0][j].k[0], F[0][j].k[1], 0); for (let i = 0; i < R; i++) put(F[i][C - 1], F[i][C - 1].k[1], F[i][C - 1].k[2], 1); for (let j = C - 1; j >= 0; j--) put(F[R - 1][j], F[R - 1][j].k[2], F[R - 1][j].k[3], 2); if (!half) { for (let i = R - 1; i >= 0; i--) put(F[i][0], F[i][0].k[3], F[i][0].k[0], 3); ring.push(ring[0]); }
  rimOf(m, ring, c, T);
}
/** a smooth shell through lines that run side by side, the first of them on the middle of the head */
function shell(m, lines, { n, w, part, c = 1.2, T = 4 }) {
  const L = lines.map((l) => thread(l)), at = (u, v) => thread(L.map((l) => l(u)), true)(v), d = 4e-3, nor = (u, v) => outward(unit(cross(sub(at(min(1, u + d), v), at(max(0, u - d), v)), sub(at(u, v + d > 1 ? v : v + d), at(u, v + d > 1 ? v - d : v - d < 0 ? 0 : v - d)))), at(u, v)), U = (i) => mix(0.006, 0.994, i / n), V = (j) => (j / w) * 0.985;
  m.grid(n + 1, w + 1, part, (i, j) => { const p = at(U(i), V(j)), x = nor(U(i), V(j)); return [p, j ? x : unit([0, x[1], x[2]])]; });
  const ring = [], put = (u, v, a, b) => { const p = at(u, v), x = nor(u, v), t = sub(p, at(a, b)); ring.push({ p, x, o: unit(add(t, x, -dot(t, x))) }); }; for (let j = 0; j <= w; j++) put(U(0), V(j), U(0) + 0.02, V(j)); for (let i = 0; i <= n; i++) put(U(i), V(w), U(i), V(w) - 0.02); for (let j = w; j >= 0; j--) put(U(n), V(j), U(n) - 0.02, V(j)); rimOf(m, ring, c, T);
}
/** the band of light: points with a width, the corners hard */
function band(m, pts, low) { const E = pts.map(({ p, w }, i) => { const a = pts[max(0, i - 1)].p, b = pts[min(pts.length - 1, i + 1)].p, x = outward(pts[i].x || unit(cross(sub(b, a), [1, 0, 0]).map((_, e) => (e ? (side(p[2], p[1])[0] - side(p[2] + (e === 2 ? 4 : 0), p[1] + (e === 1 ? 4 : 0))[0]) / 4 : 1))), p), f = (s, t) => { const v = sub(t, s); return hypot(...v) < 1e-6 ? null : unit(cross(x, unit(v))); }, g = f(a, p), h = f(p, b), o = unit(add(g || h, h || g, 1)), k = w / 2 / max(0.45, dot(o, g || h)); return { l: add(add(p, o, k), x, -low), r: add(add(p, o, -k), x, -low), x }; });
  for (let i = 0; i < E.length - 1; i++) m.grid(2, 2, EDGE.LIGHT, (s, t) => { const e = E[i + t]; return [s ? e.l : e.r, e.x, s ? 1 : -1]; }); }
/** the ring at the temple: a low drum, the light in a groove, a dark lens */
function ringAt(m, z, y, r, n) { const p = side(z, y, 1), x = unit([1, 0.06, 0.03]), v = unit(cross(x, [0, 0, 1])), u = cross(v, x), L = [[r, 0], [r, 7], [r - 1.4, 8.4], [r - 4.2, 8.4], [r - 4.2, 6.2], [r - 9.4, 6.2], [r - 9.4, 8.4], [r - 11, 8.8], [0, 9.4]], K = [EDGE.INNER, EDGE.BEVEL, EDGE.MATT, EDGE.WALL, EDGE.LIGHT, EDGE.WALL, EDGE.BEVEL, EDGE.UNDER];
  for (let k = 0; k < K.length; k++) { const a = L[k], b = L[k + 1], l = hypot(b[0] - a[0], b[1] - a[1]), o = (b[1] - a[1]) / l, h = (a[0] - b[0]) / l; m.grid(2, n + 1, K[k], (i, j) => { const w = (j / n) * 2 * PI, e = add(u.map((q) => q * cos(w)), v, sin(w)), q = i ? b : a; return [add(add(p, e, q[0]), x, q[1]), unit(add(e.map((s) => s * o), x, h)), k === 4 ? i * 2 - 1 : 99]; }); } }

const lerp3 = ([a, b, c, d], u, v) => { const on = (q, h) => side(q[0], q[1], h); return lerp(lerp(on(a, 5), on(b, 5), u), lerp(on(c, 7), on(d, 7), u), v); };
function cell(m, p, r) { const x = unit([1, 0.05, 0.12]), v = unit(cross(x, [0, 0, 1])), u = cross(v, x), at = (j, q, h) => { const w = (j / 6 + 1 / 12) * 2 * PI; return add(add(p, add(u.map((e) => e * cos(w)), v, sin(w)), q), x, h); }; m.grid(2, 7, EDGE.BEVEL, (i, j) => [at(j, i ? r * 0.8 : r, i ? 1.3 : 0.5), x]); m.grid(2, 7, EDGE.LIGHT, (i, j) => [at(j, i ? 0 : r * 0.78, 1.0), x, 0.72]); }

export function edge(near) {
  const m = sheet(), S = side, on = (l, h) => l.map(([z, y, k = 0]) => S(z, y, h + k));
  // the great glass, and the piece of it that turns under the chin
  shell(m, [[[0, 121, 4], [0, 112, -58], [0, 84, -106], [0, 36, -141], [0, -18, -160], [0, -72, -167]], [[32, 117, 5], [36, 106, -55], [39, 80, -98], [38, 34, -128], [33, -17, -146], [25, -66, -156]], on([[8, 92], [-40, 84], [-74, 58], [-96, 22], [-114, -18], [-128, -56]], 5)], { n: near ? 26 : 8, w: near ? 14 : 4, part: EDGE.GLASS });
  plate(m, [[[0, -75, -166], [25, -69, -155], S(-128, -59, 5)], [[0, -121, -134], [20, -118, -129], S(-114, -104, 1)]], { half: true, part: EDGE.GLASS, T: 5 });
  // the dark glass under it, at the side
  plate(m, [on([[8, 95], [-50, 85], [-97, 32], [-115, -12]], 0), on([[4, 52], [-34, 30], [-58, 4], [-86, -20]], -1)], { part: EDGE.UNDER, T: 3, fold: false, bend: -1, dome: 0.45 });
  // the skull: four lines from the glass to the back
  plate(m, [[[0, 114, -4], [30, 113, -2], S(2, 82, 4), S(6, 59, 4)], [[0, 117, 62], [27, 114, 62], S(58, 80, 6), S(56, 57, 4)], [[0, 90, 138], [22, 87, 137], [56, 66, 130], S(122, 52, 3)]], { half: true, lit: [2], bend: 0.9 });
  // the spoiler
  plate(m, [[[0, 120, 46], [15, 118, 52]], [[0, 117, 104], [30, 108, 106]], [[0, 106, 160], [46, 90, 149]]], { half: true, T: 7, c: near ? 2 : 3, lit: [2] });
  // the temple: ahead of the band under the glass, and over the ring
  plate(m, [on([[-16, 54], [-38, 28], [-61, 2], [-88, -23], [-115, -38]], 3), on([[13, 9], [-17, -8], [-40, -34], [-92, -51], [-117, -73]], 6)], { lit: [2] });
  plate(m, [on([[-10, 57], [20, 53], [62, 52], [102, 49]], 4), on([[8, 25], [20, 36], [48, 32], [82, 33]], 6)], { lit: [2] });
  // under the band: the jaw, cut under, and behind the ear
  plate(m, [on([[28, -8], [2, -13], [-26, -27], [-51, -54], [-98, -68], [-116, -92]], 5), on([[28, -36], [-2, -42], [-28, -55], [-54, -74], [-95, -84], [-112, -99]], 8), on([[28, -64], [-2, -72], [-28, -80], [-56, -90], [-90, -99], [-107, -107]], -2)], { lit: [0] });
  plate(m, [on([[50, 9], [82, 13], [112, 36]], 5), on([[42, -30], [80, -24], [110, -12]], 7), on([[34, -66], [68, -71], [92, -72]], -1)], { lit: [0] });
  // the back
  plate(m, [[[0, 60, 139], [33, 53, 132], [64, 36, 119]], [[0, 8, 145], [34, 4, 135], [70, -10, 113]], [[0, -74, 106], [30, -73, 101], [58, -72, 92]]], { half: true, lit: [0] });
  // the light
  const at = (z, y, w) => ({ p: S(z, y, 1), w }), back = (p, w) => ({ p, w, x: unit([p[0] * 0.5, 14, 60]) });
  band(m, [back([0, 71, 136], 12), back([35, 64, 129], 12), at(114, 45, 11), at(84, 23, 11), at(46, 20, 11)], 0);
  band(m, [at(20, 5, 11), at(-7, -10, 12), at(-33, -30, 13), at(-46, -44, 14), at(-95, -60, 12), at(-116, -82, 7)], 0);
  ringAt(m, 30, 13, 18, near ? 40 : 10);
  // the one technical field: seven six-sided cells behind the ear, light on their floor
  if (near) for (const [a, b] of [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1], [0, 2], [1, 2]]) cell(m, lerp3([[46, 1, 0], [82, 4, 0], [44, -28, 0], [80, -22, 0]], 0.2 + a * 0.26, 0.24 + b * 0.27), 3.9);
  // the inner shell, and the pad that closes it to the neck
  const Y = [[-68, -124, 88], [-20, -115, 112], [40, -70, 116], [70, -44, 116]], Z = near ? [0, 0, 0.2, 0.4, 0.6, 0.8, 1, 1] : [0, 0, 0.5, 1, 1]; m.grid(Y.length, Z.length, EDGE.INNER, (i, j) => { const [y, a, b] = Y[i], z = mix(a, b, Z[j]), p = S(z, y, -7), end = j === 0 || j === Z.length - 1; return [end ? [0, y, z] : p, unit([end ? 0.3 : 1, y / 200, z / 160])]; });
  m.grid(3, near ? 15 : 9, EDGE.TRIM, (i, j) => { const a = (PI * j) / (near ? 14 : 8), q = [71, 74, 69][i]; return [[sin(a) * q, [-54, -84, -108][i] + 8 * (1 + cos(a)), 32 - cos(a) * q], unit([sin(a), [0.3, 0, -0.4][i], -cos(a)])]; }); // a collar, that closes the head to the suit
  const hem = [[0, -118, -126], [13, -114, -122], S(-107, -103, -4), S(-56, -87, -5), S(-2, -69, -5), S(34, -63, -5), S(68, -68, -4), [57, -69, 90], [30, -70, 99], [0, -71, 103]]; m.grid(2, hem.length, EDGE.PAD, (i, j) => { const h = hem[j], a = PI * (j / (hem.length - 1)); return [i ? [sin(a) * 54, h[1] * 0.6, -cos(a) * 56] : h, [0, -1, 0]]; });
  return m.done();
}
