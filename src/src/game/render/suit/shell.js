// The second helmet of the riders of light, "the shell" (VISOR in the lobby): a long skull that runs down into a wedge, in layers. Glass and crown are one flowing black piece from the chin to the tail. Over its sides lies matt armour with hard corners, turning on
// a six-sided joint at the temple. Bright metal is let in along the edges of the armour, the crown has louvres, the tail a spoiler. Over the back lies a thick smoked outer layer with edges that glow, and in the depth under it a few slots of light.
// Every plate has a thickness, a round edge that catches the light, and a real gap to its neighbour. What each surface shows is in shell-light.js.
// Millimetres in here, metres outside. The middle of the head is 0, 0, 0. A place is [aside, up, forward]; the mesh has forward = -z, like everything else.
const { sin, cos, abs, min, max, hypot, PI, exp, atan2, floor } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => min(b, max(a, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], flip = (p) => [-p[0], p[1], p[2]];
const lin = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** what a piece is made of (shell-light.js). The numbers below belong to the other helmet (EDGE of helmet-edge.js); 24 is the last there is room for (read.js) */
export const MADE = { GLOSS: 17, MATT: 18, SMOKE: 19, EDGE: 20, METAL: 21, LAMP: 22, DARK: 23, BROKEN: 24 };

// ---------------------------------------------------------------- the form under all plates: an outline from the side, [forward, up], a bow across it, and a few planes melted into it that make the wedge
const OUT = [[118, -134], [141, -118], [141, -72], [135, -16], [117, 42], [83, 87], [28, 117], [-36, 124], [-94, 109], [-136, 76], [-154, 32], [-146, -14], [-124, -52], [-92, -82], [-38, -106], [44, -126]], HALF = 103, BOW = 2.35, SOFT = 16;
const PLANES = [[[0.9, -0.14, 0.41], 104], [[0.9, -0.43, 0], 106], [[0.68, 0.73, 0.02], 113], [[0.72, 0.02, -0.69], 121]].map(([n, d]) => unit(n).map((v) => v / d)); // the cheek, the jaw, the side of the crown, behind the ear
const RAD = (() => { const n = 720, T = new Float64Array(n), P = OUT.map(([f, u]) => [atan2(u, f), hypot(f, u)]).sort((a, b) => a[0] - b[0]), c = P.length, at = (k) => { const i = ((k % c) + c) % c; return [P[i][0] + floor(k / c) * 2 * PI, P[i][1]]; };
  for (let i = 0; i < n; i++) { const a = -PI + (i / n) * 2 * PI; let k = -1; while (at(k + 1)[0] <= a) k++; const [p, q, r, s] = [at(k - 1), at(k), at(k + 1), at(k + 2)], h = r[0] - q[0], u = (a - q[0]) / h, m1 = ((r[1] - p[1]) / (r[0] - p[0])) * h, m2 = ((s[1] - q[1]) / (s[0] - q[0])) * h, v = u * u, w = u * v; T[i] = q[1] * (2 * w - 3 * v + 1) + m1 * (w - 2 * v + u) + r[1] * (3 * v - 2 * w) + m2 * (w - v); }
  let A = T; for (let k = 0; k < 5; k++) { const Q = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = -9; j <= 9; j++) s += A[(i + j + n) % n]; Q[i] = s / 19; } A = Q; } /* made fair: no line it mirrors has a kink */
  return (a) => { const q = ((a + PI) / (2 * PI)) * n, i = floor(q), u = q - i; const [p, b, c2, d] = [A[(i + n - 1) % n], A[(i + n) % n], A[(i + 1) % n], A[(i + 2) % n]]; return b + 0.5 * u * (c2 - p + u * (2 * p - 5 * b + 4 * c2 - d + u * (3 * (b - c2) + d - p))); }; })();
/** 1 on the form, less inside it */
const G = ([X, u, f]) => { const x = abs(X), r = hypot(u, f), g = ((x / HALF) ** BOW + (r / (r > 1e-9 ? RAD(atan2(u, f)) : 1)) ** BOW) ** (1 / BOW); let s = g ** SOFT; for (const [a, b, c] of PLANES) { const v = a * x + b * u + c * f; if (v > 0.4) s += v ** SOFT; } return s ** (1 / SOFT); };
/** a place on the form, seen from the middle, h outside it */
const on = (p, h = 0) => { const k = 1 / G(p), l = hypot(p[0], p[1], p[2]); return p.map((v) => v * (k + h / l)); };
const out = (p) => { const e = 0.4, n = [0, 1, 2].map((k) => { const a = [...p], b = [...p]; a[k] += e; b[k] -= e; return G(a) - G(b); }); return unit(n); };
const root = (f) => { let a = 0, b = 260; for (let i = 0; i < 26; i++) { const c = (a + b) / 2; if (f(c) < 1) a = c; else b = c; } return max(a, 0.01); };
// four ways to point at a place on it: from the side, from above, from ahead and from behind
const S = (f, u) => [root((x) => G([x, u, f])), u, f], T = (x, f) => [x, root((u) => G([x, u, f])), f], F = (x, u) => [x, u, root((f) => G([x, u, f]))], B = (x, u) => [x, u, -root((f) => G([x, u, -f]))];
/** a line through places, run through from 0 to 1, a place at every equal step. hard = straight from one to the next, with a tight corner */
function line(P, hard) { const n = P.length - 1; return (t) => { const q = clamp(t, 0, 1) * n, i = min(n - 1, floor(q)), u = q - i, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(n, i + 2)]; if (hard) return lerp(b, c, u); const v = u * u, w = v * u, m1 = i ? add(c, a, -1).map((x) => x / 2) : add(c, b, -1), m2 = i < n - 1 ? add(d, b, -1).map((x) => x / 2) : add(c, b, -1); return [0, 1, 2].map((e) => b[e] * (2 * w - 3 * v + 1) + m1[e] * (w - 2 * v + u) + c[e] * (3 * v - 2 * w) + m2[e] * (w - v)); }; }

// ---------------------------------------------------------------- the mesh
function sheet() {
  const P = [], N = [], K = [], I = [], put = (p, n, k) => { P.push(p[0] / 1000, p[1] / 1000, -p[2] / 1000); N.push(n[0], n[1], -n[2]); K.push(k); return K.length - 1; };
  /** three corners, turned so that they look where their normals look */
  const tri = (a, b, c) => { const q = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], A = q(a), x = cross(add(q(b), A, -1), add(q(c), A, -1)); if (hypot(...x) < 1e-10) return; const m = [0, 1, 2].map((e) => N[a * 3 + e] + N[b * 3 + e] + N[c * 3 + e]); I.push(a, ...(dot(x, m) < 0 ? [c, b] : [b, c])); };
  const grid = (R, C, k, f) => { const id = []; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) id.push(put(...f(i, j), k)); for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = id[i * C + j], b = id[i * C + j + 1], c = id[(i + 1) * C + j], d = id[(i + 1) * C + j + 1]; tri(a, c, b); tri(b, c, d); } };
  return { grid, count: () => I.length / 3, done: () => ({ n: K.length, P: new Float32Array(P), N: new Float32Array(N), slot: new Uint8Array(K), U: Float32Array.from(P) /* where on it: shell-light.js draws by that */, bones: null, share: null, uv: null, I: Uint32Array.from(I) }) };
}
/** a plate between two lines low and top (the same number of places in both). off(s, t, place) = how far it stands off the form, push(s, t) = and which way it is drawn out besides. per = steps between two places, nt = steps across.
 *  r = its round edge, deep = how thick it is, turn = steps in the round, both = its twin on the other side too, lip = light in the wall along top.
 *  It gives back its own skin, and with that as host a smaller plate can be laid on it, on = { from, to (along it), t (how far across, a number or a way t(s)), w (half as wide, mm), n (corners it goes round + 1), cut (how slanting its ends are) }: it keeps the way and the corners of the big one */
function plate(m, { low, top, hard, off, push, host, on: O, lip, r = 2, deep = 5, part = MADE.MATT, wall = MADE.DARK, edge = part === MADE.MATT ? MADE.BROKEN : part, both = false, per = 3, nt = 4, turn = 2 }) {
  const a = host || line(low, hard), b = host || line(top, hard), at = host ? (s, t) => { const q = mix(O.from, O.to, s) + (O.cut || 0) * (t - 0.5), [p, u, w] = host(q); const v = (O.t.call ? O.t(q) : O.t) + ((t - 0.5) * 2 * O.w) / w, z = host(q, v); return add(z[0], z[1], typeof off === 'number' ? off : off(s, t)); } : (s, t) => { const c = lerp(a(s), b(s), t), p = on(c, typeof off === 'number' ? off : off(s, t, on(c))); return push ? add(p, push(s, t)) : p; }, e = 2e-3;
  const nor = (s, t) => { const s0 = max(0, s - e), s1 = min(1, s + e), t0 = max(0, t - 0.01), t1 = min(1, t + 0.01), n = cross(add(at(s1, t), at(s0, t), -1), add(at(s, t1), at(s, t0), -1)); return unit(dot(n, at(s, t)) < 0 ? n.map((v) => -v) : n); };
  const X = (host ? O.n || 1 : low.length - 1) * per, Y = nt, g = lin(0, 1, Y).map((t) => lin(0, 1, X).map((s) => [at(s, t), nor(s, t)]));
  // round the outline once: the round edge and the wall hang on the outermost points. An outer corner is walked round in steps, an inner one is mitred
  const way = [], rim = []; for (let j = 0; j < X; j++) way.push([0, j]); for (let i = 0; i < Y; i++) way.push([i, X]); for (let j = X; j > 0; j--) way.push([Y, j]); for (let i = Y; i > 0; i--) way.push([i, 0]);
  const n = way.length, mid = g[0][1][0], inn = add(g[1][1][0], mid, -1), sg = dot(cross(add(g[0][2][0], g[0][0][0], -1), g[0][1][1]), inn) < 0 ? 1 : -1;
  way.forEach(([i, j], k) => { const [p, u] = g[i][j], q0 = g[way[(k + n - 1) % n][0]][way[(k + n - 1) % n][1]][0], q1 = g[way[(k + 1) % n][0]][way[(k + 1) % n][1]][0], o = (d) => { const c = cross(d, u); return hypot(...c) < 1e-5 ? null : unit(c.map((v) => v * sg)); }; let A = o(add(p, q0, -1)), C = o(add(q1, p, -1)); A ||= C || [0, 0, 0]; C ||= A; const h = dot(A, C), outer = dot(cross(A, C), u) * sg < 0;
    if (h > 0.9 || !outer) rim.push([p, u, add(A, C).map((v) => v / max(0.6, 1 + h)), i === Y && j > per / 2 && j < X - per / 2]); else for (const t of turn > 1 && h < 0.5 ? [0, 0.5, 1] : [0, 1]) rim.push([p, u, unit(lerp(A, C, t))]); }); rim.push(rim[0]);
  if (lip) { const C = rim.filter((q) => q[3]); m.grid(2, C.length, MADE.LAMP, (i, j) => { const [p, u, o] = C[j]; return [add(add(p, o, r + 0.5), u, -r - 0.8 - i * (deep - 3)), unit(o)]; }); }
  for (const f of both ? [false, true] : [false]) { const z = (p, n) => (f ? [flip(p), flip(n)] : [p, n]); m.grid(Y + 1, X + 1, part, (i, j) => z(...g[i][j])); m.grid(turn + 1, rim.length, edge, (i, j) => { const [p, u, o] = rim[j], w = (i / turn) * PI / 2; return z(add(add(p, o, r * sin(w)), u, r * (cos(w) - 1)), unit(add(o.map((v) => v * sin(w)), u, cos(w)))); }); m.grid(2, rim.length, wall, (i, j) => { const [p, u, o] = rim[j]; return z(add(add(p, o, r - i * 0.5), u, -r - i * deep), unit(o)); }); }
  return (s, t) => (t === undefined ? [null, null, hypot(...add(at(s, 1), at(s, 0), -1))] : [at(s, t), nor(s, t)]);
}

// ---------------------------------------------------------------- the pieces
const mirror = (P) => [...P.slice(1).reverse().map(flip), ...P]; // a line told from the middle outwards, for both sides
export const JOINT = { f: -14, u: 22, r: 25 };
/** where the armour of the jaw ends above, from the chin back */
const JAW = [[118, -104], [84, -84], [58, -52], [26, -40], [2, -14]].map(([f, u]) => S(f, u));

function core(m, near) { // black, under everything: from the crown down to the hem, and in to the neck
  const c = near ? 36 : 12, r = near ? 11 : 4, A = lin(0, 2 * PI, c), hem = A.map((a) => { const k = (1 - cos(a)) / 2; return [sin(a) * 84, mix(-128, -74, k), cos(a) * mix(104, 104, k)]; }), at = (i, j) => on(lerp(hem[j], [0, 120, -10], 1 - cos((i / r) * PI / 2)), -14);
  m.grid(r + 1, c + 1, MADE.DARK, (i, j) => { const p = at(i, j); return [p, out(p)]; }); m.grid(3, c + 1, MADE.DARK, (i, j) => { const p = at(0, j), u = [0, 0.35, 1][i], q = lerp(p, [sin(A[j]) * 56, p[1] + 50, cos(A[j]) * 56], u); q[1] = mix(p[1], p[1] + 50, u ** 1.8); return [q, unit([-sin(A[j]) * 0.5, -0.85, -cos(A[j]) * 0.5])]; });
}
function joint(m, near) { // six-sided, in steps: a ring of metal, a groove with a ring of light, a core of metal with a hole
  const { f, u, r } = JOINT, c = S(f, u), x = unit([1, 0.12, -0.05]), v = unit(cross(x, [0, 0, 1])), w = cross(v, x), base = add(c, x, -4), M = MADE, L = [[r, 0, 0], [r, 13.7, M.DARK], [r - 1.8, 15.4, M.METAL], [r - 5.6, 15.4, M.METAL], [r - 6.2, 12.6, M.DARK], [r - 11.6, 12.6, M.LAMP], [r - 12, 14.4, M.DARK], [r - 13.4, 15.8, M.METAL], [r - 18, 15.8, M.METAL], [r - 19, 11, M.DARK], [0.01, 11, M.DARK]].filter((_, k) => near || ![2, 6].includes(k));
  for (const s of [1, -1]) for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], l = hypot(b[0] - a[0], b[1] - a[1]), no = (b[1] - a[1]) / l, nx = -(b[0] - a[0]) / l; for (let q = 0; q < 6; q++) { const t = (q + 0.5) * PI / 3, d = [cos(t), sin(t)], nd = add(v.map((e) => e * d[0]), w, d[1]); m.grid(2, 2, b[2], (i, j) => { const e = (q + j) * PI / 3, o = add(v.map((h) => h * cos(e)), w, sin(e)), y = i ? b : a, p = add(add(base, o, y[0]), x, y[1]), n = add(nd.map((h) => h * no), x, nx); return s > 0 ? [p, n] : [flip(p), flip(n)]; }); } }
}
/** the whole helmet: { n, P, N, slot, I } like the others of lid.js */
export function shell(near) {
  const m = sheet(), k = (a, b) => (near ? a : b), M = MADE, turn = k(2, 1), size = {}, was = (n) => { size[n] = m.count() - (size.all || 0); size.all = m.count(); }; core(m, near); was('core');
  // the glass: from the chin to the forehead. Its sides go under the armour
  plate(m, { low: mirror([F(0, -114), F(26, -112), F(44, -106), S(74, -92)]), top: mirror([F(0, 62), F(30, 72), S(64, 74), S(32, 52)]), off: -2.5, part: M.GLOSS, turn: 1, r: 1, deep: 2, per: k(5, 3), nt: k(16, 5) }); was('glass');
  // the crown, just as black, a step higher than the glass: it comes down over the forehead in a point, and a low keel runs along it
  const crown = plate(m, { hard: true, low: mirror([F(0, 40), F(17, 52), F(48, 61), S(44, 48)]), top: mirror([T(0, -110), T(24, -108), T(54, -102), S(-92, 62)]), off: (s, t, p) => 1.5 + 3.5 * ss(36, 12, abs(p[0]) - 6 * t), part: M.GLOSS, turn, r: 1.8, deep: 5, per: k(5, 2), nt: k(14, 9) }); was('crown');
  // the armour of the jaw, round the chin from joint to joint: narrow in front, with a prow
  const jaw = plate(m, { hard: true, low: mirror([[0, -131, 113], [23, -128, 111], S(102, -110), S(56, -100), S(12, -88), S(-18, -76), S(-42, -46)]), top: mirror([F(0, -96), F(22, -103), JAW[0], JAW[1], JAW[2], JAW[3], S(-24, -8)]), off: (s, t, p) => { const c = 1 - abs(2 * s - 1); return 4 + 5 * exp(-(((t - 0.6) / 0.3) ** 2)) * ss(0, 0.5, c) + 8 * ss(30, 21, abs(p[0])) * ss(60, 90, p[2]) * (0.35 + 0.65 * ss(0, 0.55, t)); }, per: k(3, 1), nt: k(8, 2), turn, deep: 8 }); was('jaw');
  // the armour over the temple: from the glass back over the joint, with a crease along it
  const temple = plate(m, { hard: true, low: [S(70, -42), S(38, -28), S(14, -5), S(-42, 0)], top: [S(47, 38), S(22, 57), S(-20, 64), S(-60, 58)], off: (s, t) => 3.5 + 5 * exp(-(((t - 0.72) / 0.22) ** 2)), per: k(4, 2), nt: k(9, 2), turn, deep: 7, both: true }); was('temple');
  // three louvres on each side of the crown: blades that lie in the flow of it and lift behind, dark under the edge
  if (near) for (let i = 0; i < 3; i++) plate(m, { host: crown, on: { from: 0.735, to: 0.86, t: 0.27 + i * 0.105, w: 6.5, n: 1, cut: 0.02 }, off: (s, t) => 0.5 + 3.6 * t, r: 0.8, deep: 4, part: M.MATT, wall: M.DARK, per: 3, nt: 2, turn: 1, both: true }); was('louvres');
  // the outer layer over the back: thick, smoked, off the skull by a finger's width, its lower edge cut in hard steps
  plate(m, { hard: true, low: mirror([B(0, -38), B(36, -40), B(66, -42), S(-86, -46), S(-54, -40), S(-44, -8)]), top: mirror([B(0, 74), B(34, 74), B(66, 72), S(-98, 70), S(-76, 66), S(-58, 56)]), off: (s, t, p) => 8 + 4 * exp(-(((abs(p[0]) - 46 - 0.12 * p[1]) / 13) ** 2)), part: M.SMOKE, edge: M.EDGE, wall: M.EDGE, r: 2.4, deep: 4, per: k(4, 2), nt: k(9, 4), turn }); was('smoke');
  // the spoiler: a lip across the tail, drawn out behind. In the face of it lies a band of light: that is what one sees of him from behind
  plate(m, { lip: true, hard: true, low: mirror([T(0, -100), T(40, -98), T(66, -84), S(-62, 72)]), top: mirror([B(0, 82), B(40, 80), B(70, 74), S(-86, 62)]), off: (s, t) => 4 + 6 * t, push: (s, t) => { const c = 1 - abs(2 * s - 1); return [0, 10 * t * t * ss(0, 0.5, c), -26 * t * t * ss(0, 0.4, c)]; }, deep: 9, per: k(4, 2), nt: k(6, 2), turn }); was('spoiler');
  // metal, let in along the edges: it goes round every corner the armour goes round. from and to count from the left end of the jaw, and from the front of the temple
  const strip = (host, on, part, off, w) => plate(m, { host, on: { w, ...on }, off, part, r: 0.7, deep: 2.5, per: k(3, 1), nt: 1, turn: 1, both: true });
  strip(jaw, { from: 8 / 12, to: 11.4 / 12, t: 0.34, n: 4, cut: 0.02 }, M.METAL, k(0.9, 2), 3.4); strip(temple, { from: 0.1, to: 0.74, t: 0.86, n: 2, cut: -0.04 }, M.METAL, k(0.9, 2), 2.8); was('metal');
  // light: one thick band with hard corners from the joint down along the edge of the glass
  strip(temple, { from: 0.045, to: 0.56, t: (s) => 0.44 - 1.05 * max(0, 1 / 3 - s) - 0.2 * max(0, s - 1 / 3), n: 2, cut: -0.03 }, M.LAMP, k(0.5, 3.4), 4.6); was('lamp');
  joint(m, near); was('joint'); shell.size = size; return m.done();
}
