// The helmets. One shell for everybody, sculpted in code, and a box of parts that go on it: a road, a race and a drift set of vents, fins, chins and visors.
// The graphics are not laid on top: every triangle of the shell is cut along the edge of the drawing and each side gets its own paint, so an edge is a clean line at any
// distance and nothing can flicker. Chrome is the metal of the wheels, a pearl fade is two paints that run into each other from point to point.
// Helmet metres: forward is -z, right is +x, up is +y, the middle of the head is 0, 0, 0. All angles in degrees. Drawings are ours.
import * as THREE from 'three';

const PAINT = 0, STRIPE = 1, TRIM = 2, RUBBER = 3, METAL = 4, CLOTH = 7, LENS = 9, CALIPER = 10, RIM = 13, LINE = 14, DARK = RUBBER + 0.3, CARBON = TRIM + 0.4, PALE = RIM + 0.36; // SLOT of vehicles.js
const RAD = Math.PI / 180, { sin, cos, abs, min, max, hypot, atan2, sqrt } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, bump = (x, w) => Math.exp(-((x / w) ** 2));
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

// ---------------------------------------------------------------- the shell
// up the head in degrees: height, how far it reaches to the front, to the back, to the side (mm)
const FORM = [[-78, -137, 78, 68, 54], [-62, -130, 121, 114, 84], [-52, -117, 151, 135, 100], [-40, -96, 167, 151, 110], [-25, -63, 168, 162, 118], [-10, -26, 158, 168, 123.5], [5, 11, 150, 169, 125], [20, 45, 142, 166, 121.5], [35, 76, 128, 155, 111.5], [50, 103, 104, 131, 91], [65, 121, 73, 94, 61.5], [80, 130, 30.5, 39, 25.5]]
  .map(([v, y, f, b, w]) => { const c = 1000 * cos(v * RAD); return [v, y / 1000, f / c, b / c, w / c]; }).concat([[90, 0.132, 0.175, 0.225, 0.147]]); FORM.unshift([-90, -0.144, ...FORM[0].slice(2)]);
const SLOPE = FORM.map((r, i) => r.map((_, k) => { const a = FORM[max(0, i - 1)], b = FORM[min(FORM.length - 1, i + 1)]; return (b[k] - a[k]) / (b[0] - a[0]); }));
const form = (v, k) => { let i = 0; while (i < FORM.length - 2 && v > FORM[i + 1][0]) i++; const a = FORM[i], b = FORM[i + 1], h = b[0] - a[0], t = clamp((v - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * SLOPE[i][k] + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * SLOPE[i + 1][k]; };
const line = (p) => (x) => { if (x <= p[0][0]) return p[0][1]; let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const t = clamp((x - p[i][0]) / (p[i + 1][0] - p[i][0]), 0, 1), d = (j) => (j <= 0 || j >= p.length - 1 ? 0 : (p[j + 1][1] - p[j - 1][1]) / (p[j + 1][0] - p[j - 1][0])), h = p[i + 1][0] - p[i][0]; return (2 * t ** 3 - 3 * t * t + 1) * p[i][1] + (t ** 3 - 2 * t * t + t) * h * d(i) + (3 * t * t - 2 * t ** 3) * p[i + 1][1] + (t ** 3 - t * t) * h * d(i + 1); };
/** the eye port: its upper and lower edge, round from the face to behind the ear */
const TOP = line([[0, 29.5], [30, 28.5], [58, 23.5], [80, 14], [98, 7.5]]), LOW = line([[0, -11.5], [30, -12], [55, -10.5], [78, -6], [98, -2]]), HEM = line([[0, -59], [50, -57], [100, -55], [140, -48], [180, -45]]), FLANK = line([[40, 44], [80, 33], [120, 25], [180, 22]]);
/** a point of the shell: u round the head from the face (0) to the nape (180, -180), v up, h = how far off the skin */
function skin(u, v, h = 0) {
  const cu = cos(u * RAD), su = sin(u * RAD), cv = cos(v * RAD), U = abs(u), jaw = ss(-15, -50, v) * max(0, cu);
  let x = form(v, 4) * cv * Math.sign(su) * abs(su) ** 0.93 * (1 - 0.12 * jaw), y = form(v, 1) - 0.004 * ss(-20, -60, v) * max(0, cu), z = -form(v, cu > 0 ? 2 : 3) * cv * Math.sign(cu) * abs(cu) ** 0.93;
  const nx = x / 0.0156, ny = y / 0.0169, nz = z / 0.0272, l = hypot(nx, ny, nz) || 1, over = atan2(sin(v * RAD), cv * cu) / RAD, back = over < -90 ? over + 360 : over, X = abs(x);
  let d = h + 0.0032 * (1 - ss(0.006, 0.05, X)) * ss(38, 62, back) * (1 - ss(145, 172, back)); // the crease from the brow over the crown: one low keel
  d += 0.0035 * (ss(-10, 8, v - FLANK(U)) - 1) * ss(48, 85, U) * (1 - ss(145, 172, U)) * ss(-4, 14, v); // the shoulder along the side: what lies below it is set back
  d += 0.004 * ss(-14, -27, v) * ss(-52, -42, v) * (1 - ss(42, 66, U)) - 0.007 * bump(U - 88, 24) * bump(v + 27, 13); // the chin bar stands out, the cheek behind it is cut away
  d += 0.003 * ss(-40, -47, v - 0) * ss(95, 130, U); // a rolled edge round the nape
  return [x + (nx / l) * d, y + (ny / l) * d, z + (nz / l) * d];
}
/** a direction from the middle of the head, as roll over the crown (0 = face, 90 = crown, 180 = nape) and how far out to the side */
const way = (a, s) => { const c = cos(s * RAD); return [sin(s * RAD), c * sin(a * RAD), -c * cos(a * RAD)]; }, round = (u, v) => { const c = cos(v * RAD); return [c * sin(u * RAD), sin(v * RAD), -c * cos(u * RAD)]; };
const on = (d, h = 0) => { const l = hypot(...d) || 1; const v = Math.asin(clamp(d[1] / l, -1, 1)) / RAD, u = atan2(d[0], -d[2]) / RAD; return { p: skin(u, v, h), d }; };

// ---------------------------------------------------------------- the drawing: everything is a field, above nought inside the shape, in degrees
/** where a direction lies on the flat sheets the drawings are made on: S from the side (forward -90, back 90, crown 90), B from behind and a little above, F from the front */
const sheet = (x, y, z) => { const l = hypot(x, y, z) || 1, t = Math.acos(clamp(z / l, -1, 1)) / RAD, r = hypot(x, y) || 1; return [(t * x) / r, (t * y) / r]; }, TIP = [sin(22 * RAD), cos(22 * RAD)];
function coords(d) { const [x, y, z] = d, l = hypot(x, y, z) || 1, X = abs(x); return { u: atan2(X, -z) / RAD, v: Math.asin(clamp(y / l, -1, 1)) / RAD, S: sheet(z, y, X), B: sheet(x, y * TIP[1] - z * TIP[0], z * TIP[1] + y * TIP[0]), x: x / l, y: y / l, z: z / l }; }
const smooth = (pts, k = 5) => { const out = [], n = pts.length; for (let i = 0; i < n - 1; i++) { const a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[min(n - 1, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k; out.push(b.map((_, m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - e[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + e[m]) * t ** 3))); } } out.push(pts[n - 1]); return out; };
/** a brush stroke along points [x, y, half width] on a sheet */
const stroke = (on, pts, k = 5) => { const p = k > 1 ? smooth(pts, k) : pts, n = p.length - 1, W = max(...p.map((a) => a[2])), x0 = min(...p.map((a) => a[0])) - W, x1 = max(...p.map((a) => a[0])) + W, y0 = min(...p.map((a) => a[1])) - W, y1 = max(...p.map((a) => a[1])) + W, G = new Float64Array(n * 7);
  for (let i = 0; i < n; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1]; G.set([a[0], a[1], a[2], dx, dy, b[2] - a[2], 1 / (dx * dx + dy * dy || 1)], i * 7); }
  const f = (q) => { const x = q[on][0], y = q[on][1], ox = max(0, x0 - x, x - x1), oy = max(0, y0 - y, y - y1), far = ox + oy; if (far > 12) return -far * 0.75; let best = -999; for (let i = 0; i < G.length; i += 7) { const px = x - G[i], py = y - G[i + 1], t = clamp((px * G[i + 3] + py * G[i + 4]) * G[i + 6], 0, 1), ex = px - G[i + 3] * t, ey = py - G[i + 4] * t, f = G[i + 2] + G[i + 5] * t - sqrt(ex * ex + ey * ey); if (f > best) best = f; } return best; }; f.ink = [{ on, p: pts, k, g: 0 }]; return f; };
/** a shape with corners */
const poly = (on, p) => (q) => { const [x, y] = q[on]; let d = 1e9, inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, ay] = p[i], [bx, by] = p[j], dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); d = min(d, hypot(x - ax - dx * t, y - ay - dy * t)); if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside; } return inside ? d : -d; };
const inks = (f, l) => { if (l.every((g) => g.ink)) f.ink = l.flatMap((g) => g.ink); return f; }; // a shape made of nothing but strokes knows them: it is laid on as ribbons (ink, below)
const any = (...f) => inks((q) => { let b = -99; for (const g of f) b = max(b, g(q)); return b; }, f), both = (...f) => (q) => { let b = 99; for (const g of f) b = min(b, g(q)); return b; }, grow = (f, d) => { const g = (q) => f(q) + d; if (f.ink) g.ink = f.ink.map((i) => ({ ...i, g: i.g + d })); return g; }, twin = (f) => { const g = (q) => f({ ...q, B: [abs(q.B[0]), q.B[1]] }); g.ink = f.ink.map((i) => ({ ...i, two: true })); return g; };
const under = (g) => (q) => g(q.u) - q.v, chin = under(line([[0, -30], [40, -27], [75, -33], [110, -40], [180, -30]]));
const fade = (a, b, from, to, key = (q) => q.v) => (q) => { const t = clamp((key(q) - from) / (to - from), 0, 1); return a + (b - a) * t; }; // two shades of one paint
const solid = (f) => (q) => f(q); // a stroke that is cut into the shell and not laid on it
/** pearl: one paint above, another below, and between the two the points of the shell mix them */
const pearl = (a, b, at, key = (q) => q.v) => (q) => (key(q) > at ? a : b);

/** an opening: a soft edged slot [u, v, half width, half height, how square, turned by] on the shell */
const slot = ([u0, v0, w, h, p = 2.4, turn = 0]) => { const c = cos(turn * RAD), s = sin(turn * RAD); return (q) => { const x = q.u - u0, y = q.v - v0; return (1 - (abs((x * c + y * s) / w) ** p + abs((y * c - x * s) / h) ** p) ** (1 / p)) * h; }; };
/** a flame or a feather: a full body that runs out into a thin curved tail, all points on the side sheet */
const S = (pts, k = 5) => stroke('S', pts, k), B = (pts, k = 5) => stroke('B', pts, k);

// a look: open = its driver sits in the open and is cut more finely, which box of parts (kit), the mirror of the visor (a paint, its light at the chin and at the brow), the colours of shell, second fin, vents and of the thin edge
// along the fin, then the drawing (the lowest first; a 3 at the end = only close by). car = the same idea in few broad shapes for a car seen through its glass, far = for a dot in the distance
const LOOKS = {
  // the rider: a crane seen from above and behind. It lies on the back of the crown, neck bent, and its wings go out from the shoulders over the whole head down to the ears
  bike: () => { const arc = smooth([[13, 27], [21, 56], [38, 78], [62, 74], [78, 50], [82, 22]], 8), root = (t) => arc[Math.round(clamp(t, 0, 1) * (arc.length - 1))], both2 = (p) => twin(B(p, 4));
    const quills = [[0.1, 17, 5, 4.6], [0.24, 28, 5.5, 5.4], [0.38, 40, 9, 5.6], [0.52, 56, -12, 6.2], [0.66, 69, -20, 6.2], [0.8, 82, -26, 5.8], [0.95, 93, -40, 5]].map(([t, x, y, w]) => { const [a, b] = root(t), P = (k, d = 0) => [mix(a, x, k) + d, mix(b, y, k)]; return [both2([[...P(0), 2], [...P(0.45, 2.5), w * 0.86], [...P(0.8, 1.6), w], [x, y, 1.2]]), both2([[...P(0.42, 2.4), 0.3], [...P(0.93, 0.6), 0.5]])]; });
    const short = [[0.1, 20, 26, 4], [0.26, 30, 34, 5], [0.42, 45, 37, 5.2], [0.58, 60, 33, 5.2], [0.74, 72, 20, 5], [0.9, 82, 4, 4.4]].map(([t, x, y, w]) => { const [a, b] = root(t); return both2([[a, b, 2], [mix(a, x, 0.6) + 1.6, mix(b, y, 0.6), w], [x, y, 1.6]]); }), lead = twin(B(arc.filter((_, i) => i % 5 === 0).map(([x, y], i, A) => [x, y, mix(5, 1.6, i / A.length)]), 3));
    const body = B([[0, 0, 1], [0, 8, 7], [0, 19, 7.6], [0, 28, 3.4]], 4), neck = B([[0, 26, 3], [-4.5, 33, 2.7], [-4, 39, 2.5], [1, 43, 2.8]], 4), head = B([[0, 43, 3.6], [6, 43.5, 2.8]], 1), beak = B([[7, 43.6, 2], [23, 40, 0.4]], 1), cap = B([[-1, 45, 1.6], [4, 45.6, 1.4]], 1), tail = any(...[-7, 0, 7].map((x) => B([[x * 0.4, 9, 2.4], [x, -1, 2.6], [x * 1.5, -9, 0.5]], 3))), sweep = S([[-92, -21, 0.4], [-56, -30, 3.6], [-8, -36, 6.4], [38, -32, 5], [76, -16, 0.3]]), pin = S([[-60, -41, 0.3], [-8, -46, 1], [44, -40, 1], [84, -20, 0.2]]);
    const odd = (f, k) => f.filter((_, i) => i % 2 === k), rows = (f, slot, g = 1) => [[any(...odd(f, 1).map((x) => grow(x, g))), TRIM, 3], [any(...odd(f, 1)), slot, 3], [any(...odd(f, 0).map((x) => grow(x, g))), TRIM, 3], [any(...odd(f, 0)), slot, 3]], white = (q) => STRIPE + 0.004 + 0.17 * ss(4, 52, q.B[1]) * ss(10, 30, abs(q.B[0])), pearly = (q) => STRIPE + 0.004 + 0.16 * ss(-30, -42, q.v);
    return { kit: 'race', visor: [CALIPER, 0.285], base: fade(PAINT + 0.2, PAINT, -50, 10), fin: STRIPE, edge: STRIPE, vent: CARBON, art: [[any(tail, grow(sweep, 1.3), ...quills.map((f) => grow(f[0], 1.8))), TRIM, 3], [sweep, pearly], [pin, STRIPE, 3], ...rows(quills.map((f) => f[0]), white), [any(...quills.map((f) => f[1])), METAL, 3], ...rows(short, STRIPE), [any(grow(lead, 1), grow(any(body, neck, head, beak), 1.7)), TRIM, 3], [any(lead, body), STRIPE], [neck, TRIM, 3], [beak, PALE, 3], [head, STRIPE], [cap, CALIPER, 3]],
      car: [[any(...quills.map((f) => f[0])), STRIPE], [lead, STRIPE], [body, STRIPE], [sweep, STRIPE]], far: [[twin(B([[0, 14, 9], [34, 36, 22], [76, 14, 20]], 2)), STRIPE]] }; },
  // three sweeps from the brow that cross behind the ear
  wedge: () => ({ kit: 'race', visor: [METAL, 0.28], base: fade(PAINT + 0.16, PAINT, -40, 30), fin: STRIPE, vent: CARBON, art: [
    [S([[-100, 66, 13], [-40, 68, 13], [10, 52, 12], [48, 24, 10], [72, -8, 6], [84, -44, 1]]), TRIM], [S([[-100, 60, 5], [-38, 60, 6], [8, 44, 6.5], [40, 17, 5.5], [60, -10, 3.4], [68, -40, 0.2]]), STRIPE], [S([[-96, 72, 0.4], [-40, 75, 3], [16, 60, 3.4], [58, 28, 3], [86, -10, 0.2]]), RIM, 3],
    [S([[-92, -22, 10], [-60, -34, 12], [-10, -30, 9], [30, -12, 8], [66, 18, 8], [100, 40, 9]]), TRIM], [S([[-88, -28, 3], [-52, -36, 6.5], [-8, -31, 5.5], [30, -13, 4.6], [66, 17, 4.6], [100, 38, 5]]), STRIPE], [S([[-70, -20, 0.2], [-30, -24, 1.7], [12, -13, 1.9], [44, 8, 1.8], [80, 36, 0.3]]), CALIPER, 3]],
    car: [[S([[-100, 66, 13], [-38, 66, 15], [8, 50, 15], [44, 20, 12], [68, -30, 4]], 4), TRIM], [S([[-100, 64, 9], [-38, 64, 11], [8, 48, 11], [44, 18, 8], [68, -30, 1]], 4), STRIPE], [S([[-88, -28, 6], [-40, -34, 9], [20, -18, 7], [66, 17, 6], [100, 38, 6]], 4), STRIPE]], far: [[S([[-100, 64, 14], [-38, 64, 16], [8, 48, 16], [44, 18, 14], [68, -30, 6]], 2), STRIPE]] }),
  // lightning, torn open from the brow to the nape
  yoru: () => { const bolt = poly('S', [[-104, 52], [-26, 74], [-34, 50], [26, 62], [12, 34], [76, 44], [58, 16], [132, 8], [44, -8], [56, 17], [-2, 12], [16, 39], [-44, 27], [-34, 48]]), low = poly('S', [[-96, -52], [-68, -20], [-58, -33], [-8, -10], [-14, -25], [70, -14], [4, -52], [-2, -40], [-50, -58], [-46, -45]]), two = pearl(TRIM, PAINT, 28, (q) => q.S[1] + q.S[0] * 0.22);
    return { kit: 'drift', visor: [CALIPER, 0.285], base: two, fin: PAINT, vent: METAL, art: [[grow(bolt, 3.6), CALIPER], [grow(bolt, 1.4), TRIM, 3], [bolt, STRIPE], [grow(low, 2), TRIM, 3], [low, STRIPE]], car: [[bolt, STRIPE], [low, STRIPE]], far: [[grow(low, 3), STRIPE], [S([[-100, 56, 9], [0, 46, 14], [70, 28, 12]], 1), STRIPE]] }; },
  // flames blown back from the brow and the chin over a black shell, each with a tail of its own and one of them white hot
  vespera: () => { const lick = [[[-104, 60, 10], [-60, 72, 11], [-20, 72, 9], [18, 60, 6.5], [44, 57, 3.6], [74, 64, 0.1]], [[-100, 44, 8], [-58, 48, 10], [-14, 50, 10], [22, 36, 8.6], [54, 26, 5.4], [92, 36, 0.1]], [[-60, 40, 5], [-22, 34, 7], [8, 22, 6.4], [34, 9, 5.6], [62, 2, 3.6], [96, 10, 0.1]], [[-100, -22, 6], [-62, -24, 8], [-20, -22, 7.5], [16, -21, 6], [48, -18, 4], [84, -6, 0.1]], [[-70, -43, 2], [-50, -42, 7.4], [-12, -42, 7], [30, -42, 5.4], [62, -36, 3], [90, -24, 0.1]]].map((p) => S(p, 5));
    const all = any(...lick), core = any(S([[-90, 49, 0.4], [-52, 53, 4], [-12, 51, 5], [22, 36, 4], [52, 27, 2.2], [80, 31, 0.1]], 5), S([[-84, -25, 0.3], [-40, -27, 2.8], [10, -22, 3], [44, -18, 1.8], [70, -11, 0.1]], 4)), hot = any(S([[-60, 72, 0.3], [-20, 72, 3], [16, 60, 2], [44, 57, 0.1]], 4), S([[-20, 33, 0.2], [8, 22, 2.4], [34, 9, 2], [62, 2, 0.1]], 4));
    return { kit: 'road', visor: [CALIPER, 0.285], base: TRIM, fin: PAINT, vent: CARBON, art: [[grow(all, 1.7), CALIPER, 3], [all, PAINT], [core, PALE], [hot, CALIPER, 3]], car: [[any(...[0, 1, 3].map((i) => grow(lick[i], 2.5))), PAINT], [grow(core, 2.6), PALE]], far: [[S([[-100, 56, 14], [-20, 58, 17], [40, 40, 12], [80, 36, 2]], 2), PAINT]] }; },
  // a dragon: its head, big and pale, lies on the black cheek with the jaws open, horns and mane blow back from it, and the scaled body runs up behind the ear and over the crown
  tenrai: () => { const way = smooth([[70, 2, 8], [66, 26, 9.4], [44, 43, 9.4], [12, 50, 8.6], [-24, 51, 7.4], [-60, 47, 5.4], [-94, 42, 0.5]], 4), len = [0]; for (let i = 1; i < way.length; i++) len.push(len[i - 1] + hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
    const along = (q) => { if (q.D) return q.D; const [x, y] = q.S; let b = null; for (let i = 0; i < way.length - 1; i++) { const [ax, ay, aw] = way[i], [bx, by, bw] = way[i + 1], dx = bx - ax, dy = by - ay, l = hypot(dx, dy), t = clamp(((x - ax) * dx + (y - ay) * dy) / (l * l), 0, 1), px = x - ax - dx * t, py = y - ay - dy * t, w = aw + (bw - aw) * t, d = w - hypot(px, py); if (!b || d > b[0]) b = [d, len[i] + l * t, (dy * px - dx * py) / l, w]; } return (q.D = b); }; // how deep in the body, how far along it, how far off its middle, how thick it is there
    const body = (q) => along(q)[0], belly = (q) => { const [f, , k, w] = along(q); return min(f, -k - w * 0.42); }, scales = way.slice(1, -1).flatMap((c, i, A) => { const a = way[i], b = way[i + 2], l = hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, P = (k, f, w) => [c[0] + ty * k * c[2] + tx * f, c[1] - tx * k * c[2] + ty * f, w * c[2]]; return [S([P(-0.35, -3, 0.05), P(0, 1.6, 0.2), P(0.45, 2.2, 0.24), P(0.92, -2.4, 0.05)], 3)]; });
    const head = poly('S', [[-35, -20], [-30, -15.5], [-22, -15], [-14, -17], [-3, -13], [7, -9.5], [17, -5], [22, -9], [36, -1], [40, -7], [60, -5], [48, -12], [68, -17], [50, -20], [62, -31], [44, -27], [33, -26], [10, -24.5], [-10, -25], [-24, -27], [-33, -26.5]]), jaw = poly('S', [[33, -26], [22, -33], [6, -37], [-10, -39], [-20, -38], [-25, -35], [-27, -41], [-21, -46.5], [-4, -48.5], [16, -47], [34, -41], [40, -46], [44, -35], [54, -36], [46, -27]]), maw = poly('S', [[34, -25], [-28, -25], [-22, -40], [6, -39], [26, -34]]);
    const fang = (x, y, w, h) => S([[x, y, w], [x + w * 0.3, y + h * 0.6, w * 0.55], [x + w * 0.5, y + h, 0.05]], 3), teeth = any(fang(-28, -25, 2.4, -10), fang(-19, -25, 1.8, -6), fang(-11, -24.5, 1.8, -6), fang(-3, -24, 1.7, -5.5), fang(5, -24, 1.7, -5), fang(13, -24, 1.5, -4), fang(-16, -39, 2, 7), fang(-7, -39.5, 1.8, 5.5), fang(2, -38.5, 1.8, 5), fang(11, -36.5, 1.6, 4)), tongue = S([[20, -31, 2.4], [2, -33.5, 2.2], [-12, -32, 1.6], [-22, -33, 0.2]], 4);
    const horn = any(S([[24, -5, 4], [42, 7, 4], [64, 8, 3.2], [92, 22, 0.1]], 5), S([[36, -6, 3], [58, -3, 2.8], [90, -2, 0.1]], 4)), mane = any(...[[[48, -12, 7], [72, -14, 6], [106, -12, 0.1]], [[50, -22, 7], [74, -28, 6], [108, -30, 0.1]], [[42, -32, 6], [66, -42, 5], [98, -48, 0.1]]].map((p) => S(p, 4))), socket = S([[-3, -18.4, 0.8], [8, -15, 3.6], [19, -11, 0.5]], 4), eye = S([[2, -16.8, 0.4], [8, -15, 2.1], [14, -13, 0.4]], 3), ground = S([[-100, -36, 14], [-40, -34, 21], [20, -28, 30], [66, -2, 30], [100, 6, 26]], 4);
    return { kit: 'race', plate: false, tol: 3, visor: [CALIPER, 0.285], base: fade(PAINT + 0.12, PAINT, 0, 50), fin: PAINT, edge: PALE, vent: CARBON, art: [[grow(ground, 2), PALE, 3], [ground, TRIM], [grow(body, 2), TRIM], [belly, CALIPER, 3], [grow(mane, 1.2), PALE, 3], [mane, PAINT], [any(...[0, 1, 2].map((i) => S([[56, -13 - i * 11, 0.3], [72, -14.5 - i * 13.5, 1.9], [92, -13 - i * 16, 0.1]], 3))), CALIPER, 3], [grow(any(head, jaw), 1.5), TRIM], [maw, CALIPER], [jaw, PALE], [head, PALE], [any(...scales), PALE], [grow(horn, 1.2), TRIM], [horn, PALE], [tongue, PAINT, 3], [teeth, PALE, 3], [any(S([[-30, -19.6, 0.4], [-26, -19, 1.2], [-23, -20.6, 0.3]], 3), S([[-17, -20.5, 0.3], [-4, -19, 0.8], [2, -21.5, 0.2]], 3), S([[22, -12, 0.3], [34, -10, 1], [46, -12, 0.2]], 3), S([[20, -19, 0.3], [34, -18, 1], [48, -20, 0.2]], 3), S([[-14, -43, 0.3], [6, -42.5, 0.9], [26, -39, 0.2]], 3)), METAL, 3], [socket, TRIM], [eye, CALIPER]],
      car: [[poly('S', [[-110, -8], [0, -13], [34, 6], [112, 24], [112, -96], [-110, -96]]), TRIM], [solid(S([[66, 26, 8], [44, 43, 9], [12, 50, 8], [-60, 50, 5]], 3)), TRIM], [any(S([[56, -18, 8], [104, -14, 0.1]], 1), S([[50, -37, 7], [100, -42, 0.1]], 1)), PAINT], [S([[-27, -31, 5.5], [26, -28, 5]], 1), CALIPER], [any(S([[-34, -21, 4], [-10, -18, 5.5], [24, -13, 9], [54, -14, 7]], 2), S([[-24, -43, 3], [6, -42.5, 4.5], [42, -31, 8]], 2), S([[30, -4, 5], [58, 8, 4], [92, 22, 0.1]], 2)), PALE], [S([[-2, -18, 0.5], [9, -14.5, 3.4], [20, -11, 0.5]], 1), TRIM]], far: [[S([[-100, -36, 14], [-40, -34, 21], [20, -28, 30], [66, -2, 30], [100, 6, 26]], 2), TRIM], [S([[-34, -22, 5], [20, -16, 9], [60, -12, 9]], 1), PALE]] }; },
  // shooting stars: long tails that start at the brow and burn out at the nape
  ryusei: () => { const star = (x, y, r, L, dy, w) => { const ray = (dx, dy, w0) => S([[x - dx, y - dy, 0.05], [x - dx * 0.3, y - dy * 0.3, w0 * 0.62], [x, y, w0], [x + dx * 0.3, y + dy * 0.3, w0 * 0.62], [x + dx, y + dy, 0.05]], 3); return [any(ray(r * 1.5, 0, r * 0.38), ray(0, r * 1.05, r * 0.38), ray(r * 0.5, r * 0.5, r * 0.3), ray(r * 0.5, -r * 0.5, r * 0.3)), S([[x, y, w * 1.15], [x + L * 0.5, y + dy * 0.35, w], [x + L, y + dy, 0.1]], 4)]; };
    const all = [star(-34, 60, 13, 140, -34, 6), star(-6, 38, 11, 116, -34, 4.4), star(22, 9, 10, 92, -34, 3.8), star(-50, -31, 10, 100, 4, 4.6)], cars = [star(26, 38, 25, 90, -14, 11), star(-40, -34, 15, 120, 10, 7.5)];
    return { kit: 'race', visor: [METAL, 0.28], base: fade(PAINT, PAINT + 0.24, -30, 60, (q) => q.S[0]), fin: PAINT, vent: CARBON, art: [[any(...all.map((s) => grow(s[1], 3.4))), TRIM, 3], [any(...all.map((s) => s[1])), STRIPE], [any(...all.map((s) => grow(s[1], -2.6))), CALIPER, 3], [any(...all.map((s) => grow(s[0], 1.5))), TRIM, 3], [any(...all.map((s) => s[0])), STRIPE]],
      car: [[any(...cars.map((s) => grow(any(s[0], s[1]), 4))), TRIM], [any(...cars.map((s) => s[1])), STRIPE], [any(...cars.map((s) => s[0])), STRIPE]], far: [[S([[-70, 58, 13], [0, 56, 15], [90, 34, 8]], 2), STRIPE], [S([[-76, -34, 9], [0, -34, 11], [80, -26, 3]], 2), STRIPE]] }; },
  // broken ice, each piece its own shade
  skadi: () => { const P = [[[-108, 40], [-40, 46], [36, 84], [-20, 92], [-108, 92]], [[-108, 38], [-22, 36], [52, 66], [-34, 50]], [[-14, 34], [26, 26], [118, 34], [58, 64]], [[2, 20], [44, 2], [130, 28], [34, 26]], [[8, 10], [40, -10], [112, -4], [46, 0]], [[-100, -20], [-40, -20], [44, -12], [-30, -32]], [[-100, -24], [-34, -35], [34, -20], [-20, -50], [-100, -48]], [[-6, -40], [44, -14], [110, -10], [60, -34]], [[4, -46], [60, -37], [116, -18], [100, -70]]], tone = [PAINT, STRIPE, PALE, STRIPE, PAINT + 0.14, PALE, PAINT, STRIPE, RIM];
    return { kit: 'road', visor: [METAL, 0.28], base: TRIM, fin: PAINT, vent: METAL, art: [...P.map((p, i) => [poly('S', p), tone[i]]), [S([[-104, 39, 2.4], [-30, 42, 2.4], [44, 74, 0.2]], 1), CALIPER], [S([[0, 15, 2.2], [42, -4, 2.2], [122, 10, 0.2]], 1), CALIPER]],
      car: [[poly('S', [[-108, 46], [-40, 50], [40, 88], [-20, 100], [-108, 100]]), PAINT], [poly('S', [[-60, 38], [20, 24], [122, 26], [56, 66], [4, 58]]), PALE], [poly('S', [[-10, 36], [44, 22], [122, 24], [58, 44]]), STRIPE], [poly('S', [[-104, -20], [-20, -18], [120, 8], [70, -26], [-10, -48], [-104, -50]]), PALE], [poly('S', [[-60, -40], [20, -30], [112, -14], [60, -50], [0, -62]]), PAINT], [S([[-100, 40, 2], [-30, 42, 2.4], [40, 70, 0.3]], 1), CALIPER], [S([[2, 14, 0.4], [44, -4, 2.6], [118, 6, 0.3]], 1), CALIPER]], far: [[poly('S', [[-60, 30], [30, 14], [122, 20], [50, 70], [-10, 66]]), STRIPE], [poly('S', [[-104, -18], [20, -14], [110, 0], [70, -34], [-10, -56], [-104, -56]]), PAINT]] }; },
  // the wind over the sea: waves with a crest that curls
  aliseo: () => { const curl = (x, y, k, w) => S([[x + 70 * k, y - 26 * k, w * 1.5], [x + 40 * k, y - 20 * k, w * 1.6], [x + 14 * k, y - 4 * k, w * 1.25], [x - 4 * k, y + 14 * k, w], [x - 22 * k, y + 16 * k, w * 0.8], [x - 31 * k, y + 5 * k, w * 0.55], [x - 25 * k, y - 4 * k, w * 0.35], [x - 18 * k, y, 0.1]], 6);
    const w = [curl(-20, 54, 1.05, 6.4), curl(36, 32, 0.95, 5.6), curl(-34, -30, 0.7, 5), curl(20, -8, 0.8, 5)], roll = (x, y, k, w) => S([[x + 74 * k, y - 27 * k, w], [x + 40 * k, y - 20 * k, w * 1.5], [x + 14 * k, y - 4 * k, w * 1.3], [x - 6 * k, y + 13 * k, w * 1.1], [x - 26 * k, y + 13 * k, w * 0.9], [x - 38 * k, y + 1 * k, w * 0.2]], 5), open = [roll(-14, 50, 1.1, 8.6), roll(-24, -26, 0.86, 7)];
    return { kit: 'road', open: true, visor: [METAL, 0.28], base: fade(PAINT + 0.2, PAINT, -40, 40), fin: STRIPE, vent: CARBON, art: [[any(...w.map((f) => grow(f, 3.2))), TRIM, 3], [any(...w), STRIPE], [any(...w.map((f) => grow(f, -3.9))), PALE, 3], [S([[-100, 78, 0.5], [-30, 86, 2.4], [40, 74, 2.4], [96, 34, 0.3]]), CALIPER]],
      car: [[any(...open), STRIPE], [any(...open.map((f) => grow(f, -5.2))), PALE]], far: [[S([[-60, 66, 8], [-10, 52, 15], [40, 28, 15], [90, 20, 9]], 2), STRIPE], [S([[-60, -20, 6], [0, -32, 13], [80, -38, 10]], 2), STRIPE]] }; },
};

// ---------------------------------------------------------------- the knife: triangles cut along the edges of the drawing
class Sheets {
  constructor(level, K) { this.level = level; this.p = []; this.n = []; this.s = []; this.i = []; this.k = 0; this.mids = new Map(); this.tol = K.open ? 2 : (level > 2 && K.tol) || [0, 9, 3, 2][level]; this.deep = level === 2 && K.open ? 2 : level - 1; }
  point(p, n, d, b = 0) { return { p, n, d, b, q: null, f: [], id: null, k: this.k++ }; }
  half(A, B, t = 0.5) { const m = (a, b) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; return this.point(m(A.p, B.p), m(A.n, B.n), m(A.d, B.d), mix(A.b, B.b, t)); }
  val(P, L, k) { return (P.f[k] ??= L[k][0]((P.q ||= coords(P.d)), P)); }
  put(P, slot) { if (typeof slot === 'function') slot = slot((P.q ||= coords(P.d)), P); P.id ||= {}; let i = P.id[slot]; if (i == null) { i = P.id[slot] = this.s.length; this.p.push(...P.p); const l = hypot(...P.n) || 1; this.n.push(P.n[0] / l, P.n[1] / l, P.n[2] / l); this.s.push(slot); } return i; }
  tri(A, B, C, slot) { if (slot !== null) this.i.push(this.put(A, slot), this.put(B, slot), this.put(C, slot)); }
  /** act = the shapes that may touch this triangle, the topmost last; k = how many of them are still to be asked */
  cut(A, B, C, L, act, k, base) {
    if (!k) return this.tri(A, B, C, base); const l = act[k - 1], v = [this.val(A, L, l), this.val(B, L, l), this.val(C, L, l)], n = (v[0] >= 0) + (v[1] >= 0) + (v[2] >= 0);
    if (n === 3) return this.tri(A, B, C, L[l][1]); if (!n) return this.cut(A, B, C, L, act, k - 1, base);
    const P = [A, B, C], odd = v.findIndex((x) => (x >= 0) === (n === 1)), a = P[odd], b = P[(odd + 1) % 3], c = P[(odd + 2) % 3], va = v[odd], t1 = va / (va - v[(odd + 1) % 3]), t2 = va / (va - v[(odd + 2) % 3]), slot = L[l][1];
    if (n === 1 && t1 * t2 < 0.004) return this.cut(A, B, C, L, act, k - 1, base); if (n === 2 && t1 * t2 < 0.004) return this.tri(A, B, C, slot); // a crumb
    const ab = this.edge(a, b, t1, va, v[(odd + 1) % 3], L, l), ac = this.edge(a, c, t2, va, v[(odd + 2) % 3], L, l); ab.f[l] = ac.f[l] = 0; const one = (x, y, z) => this.tri(x, y, z, slot), rest = (x, y, z) => { this.cut(x, y, z, L, act, k - 1, base); };
    if (n === 1) { one(a, ab, ac); rest(ab, b, c); rest(ab, c, ac); } else { rest(a, ab, ac); one(ab, b, c); one(ab, c, ac); }
  }
  /** where the edge of shape k really crosses the line from A to B: a straight guess, then twice better */
  edge(A, B, t, fa, fb, L, k) { let a = 0, b = 1, P = this.half(A, B, t); for (let i = 0; i < 3; i++) { const f = L[k][0]((P.q ||= coords(P.d)), P); if (abs(f) < 0.12) break; if (f >= 0 === fa >= 0) { a = t; fa = f; } else { b = t; fb = f; } t = a + (b - a) * clamp(fa / (fa - fb), 0.12, 0.88); P = this.half(A, B, t); } return P; }
  mid(A, B) { const k = A.k < B.k ? A.k * 1e6 + B.k : B.k * 1e6 + A.k; let P = this.mids.get(k); if (!P) this.mids.set(k, (P = this.half(A, B))); return P; }
  /** a side of a triangle is halved only where the edge of a shape bends inside it */
  lay(A, B, C, L, all, base, deep = this.deep) {
    const far = (P, Q) => (abs(P.d[0] - Q.d[0]) + abs(P.d[1] - Q.d[1]) + abs(P.d[2] - Q.d[2])) * 48, D = max(far(A, B), far(B, C), far(C, A)), act = []; // no point in it is further than this from a corner
    for (let j = all.length - 1; j >= 0; j--) { const k = all[j], a = this.val(A, L, k), b = this.val(B, L, k), c = this.val(C, L, k); if (max(a, b, c) < -D) continue; act.unshift(k); if (min(a, b, c) > D) break; }
    if (deep > 0 && act.length) { const bend = (P, Q) => { const M = this.mid(P, Q); if (M.bend) return M; if (M.bend === false) return null; for (let j = act.length - 1; j >= 0; j--) { const k = act[j], a = this.val(P, L, k), b = this.val(Q, L, k), x = this.val(M, L, k), g = (max(a, b, x) - min(a, b, x)) * 0.35; if (min(a, b, x) > g + 0.2) break; if ((x >= 0 !== a >= 0 && x >= 0 !== b >= 0) || (max(a, b, x) >= -g && abs(x - (a + b) / 2) > this.tol)) { M.bend = true; return M; } } M.bend = false; return null; };
      const x = bend(A, B), y = bend(B, C), z = bend(C, A), go = (P, Q, R) => this.lay(P, Q, R, L, act, base, deep - 1);
      if (x && y && z) { go(A, x, z); go(x, B, y); go(z, y, C); go(x, y, z); return; } const two = (P, Q, R, p, q) => { /* p on PQ, q on QR */ go(p, Q, q); go(P, p, q); go(P, q, R); };
      if (x && y) return two(A, B, C, x, y); if (y && z) return two(B, C, A, y, z); if (z && x) return two(C, A, B, z, x); if (x) { go(A, x, C); go(x, B, C); return; } if (y) { go(B, y, A); go(y, C, A); return; } if (z) { go(C, z, B); go(z, A, B); return; } }
    this.cut(A, B, C, L, act, act.length, base);
  }
  /** a panel f(a, b) -> { p, d } over a grid, painted with a drawing (or in one colour) */
  panel(f, as, bs, base, L = [], drop = null, flip = 1) {
    const all = L.map((_, i) => i), ea = (as[as.length - 1] - as[0]) * 2e-3, eb = (bs[bs.length - 1] - bs[0]) * 2e-3, G = as.map((a) => bs.map((b) => { const o = f(a, b), A = f(a - ea, b).p, B = f(a + ea, b).p, C = f(a, b - eb).p, D = f(a, b + eb).p, x = B.map((v, i) => v - A[i]), y = D.map((v, i) => v - C[i]); let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const l = hypot(...n); n = l > 1e-12 ? n.map((v) => (v / l) * flip) : [...o.d]; return this.point(o.p, n, o.d, b); }));
    for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < bs.length - 1; j++) { const A = G[i][j], B = G[i + 1][j], C = G[i + 1][j + 1], D = G[i][j + 1]; if (drop && [A, B, C, D].every((P) => drop((P.q ||= coords(P.d))))) continue; const odd = hypot(...A.p.map((v, k) => v - C.p[k])) > hypot(...B.p.map((v, k) => v - D.p[k])); for (const T of odd ? [[A, B, D], [B, C, D]] : [[A, B, C], [A, C, D]]) this.lay(...T, L, all, base); }
  }
  /** a cord along points of the skin */
  cord(path, r, slot, n = 5, shut = false) { const N = path.length, at = (i) => path[shut ? (i + N) % N : clamp(i, 0, N - 1)], T = Math.PI * 2; const st = this.s.length;
    for (let i = 0; i < N + (shut ? 1 : 0); i++) { const c = at(i), a = at(i - 1).p, b = at(i + 1).p, t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), up = new THREE.Vector3(...c.d).normalize(), sd = new THREE.Vector3().crossVectors(t, up).normalize(); up.crossVectors(sd, t); const R = typeof r === 'function' ? r(i / (N - 1)) : r; for (let j = 0; j <= n; j++) { const x = cos((j / n) * T), y = sin((j / n) * T), v = sd.clone().multiplyScalar(x).addScaledVector(up, y); this.p.push(c.p[0] + v.x * R, c.p[1] + v.y * R, c.p[2] + v.z * R); this.n.push(v.x, v.y, v.z); this.s.push(slot); } }
    for (let i = 0; i < N - (shut ? 0 : 1); i++) for (let j = 0; j < n; j++) { const k = st + i * (n + 1) + j; this.i.push(k, k + n + 1, k + n + 2, k, k + n + 2, k + 1); } }
  geo(g, slot) { const P = g.attributes.position, N = g.attributes.normal, st = this.s.length; for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.s.push(slot); } for (const i of g.index.array) this.i.push(st + i); }
}

// ---------------------------------------------------------------- the parts
/** a scoop on the skin: a closed body of one plain colour, a dark mouth that looks up and forward, a round lip, a slide on top. a0 a1 = from where to where over the crown, s = how far to the side */
function scoop(o, slot, { a0, a1, s, w, w1 = w * 0.3, H, lean = 0, na = 7, nk = 11, tab = METAL }) {
  const arch = (k) => max(0, 1 - abs(k) ** 3.4), at = (a, t, k, h) => on(way(a, s + lean * t + k * mix(w, w1, t ** 1.5)), h), f = (t, k) => at(mix(a0, a1, t), t, k, H * arch(k) * (1 - t * t) ** 0.8 - 0.001), hi = o.level > 2;
  o.panel(f, lin(0, 1, na).map((t) => t ** 1.2), lin(-1, 1, nk), slot);
  o.panel((t, k) => at(a0 + mix(0.6, -5.5 * (1 - abs(k) ** 4), t), 0, k * 0.97, mix(H * 0.9 * arch(k), 0.0014, t)), hi ? [0, 0.5, 1] : [0, 1], lin(-1, 1, nk), DARK); // the dark in it, from under the lip down to the skin
  if (!hi) return; o.panel((k, t) => at(a0 - 5.5 * (1 - abs(k) ** 4) - t * 1.2, 0, k * (1 + 0.05 * t), 0.0016 - 0.0012 * t), lin(-1, 1, nk), [0, 1], slot); // its sill
  o.cord(lin(-1, 1, 13).map((k) => at(a0, 0, k * 0.99, H * arch(k) - 0.0006)), 0.0013, slot, 5); if (tab != null) o.panel((t, k) => at(a0 + 3 + 7 * t, 0.15, k * 0.3, H + 0.0016 * ss(0, 0.2, t) * (1 - ss(0.8, 1, t))), [0, 0.2, 0.8, 1], [-1, 1], tab);
}
/** the fin's height above the skin in a direction; a hair below nought = under its edge */
const FINS = { race: { a0: 126, a1: 171, tip: 161, H: 0.0145, S: 50, drop: -12, slats: [0.34] }, drift: { a0: 126, a1: 174, tip: 162, H: 0.019, S: 52, notch: 0.45, drop: -13, slats: [0.34] }, road: { a0: 138, a1: 175, tip: 165, H: 0.011, S: 44, drop: -8 } };
const lift = ({ a0, tip, H, S, notch = 0, drop = 0 }, d) => { const s = Math.asin(clamp(d[0] / hypot(...d), -1, 1)) / RAD / S; if (abs(s) >= 1) return 0; let a = atan2(d[1], -d[2]) / RAD; if (a < -90) a += 360; const e = tip + drop * s * s, t = (a - a0) / (e - a0); if (t <= 0) return 0; if (t > 1) return a < e + 16 && H * (1 - s * s) > 0.004 ? -1e-6 : 0; return max(0, (H * (1 - s * s) ** 0.9 + 0.0006) * (1 - notch * bump(s, 0.3)) * t ** 1.5 + 0.0003 * (1 - t) + 0.0022 * t * (1 - t)); };
/** strokes of a drawing as ribbons on the shell: an edge is as smooth as its path, however thin. h = how far off the skin */
function ink(o, shape, slot, h, F, mouth) {
  const fine = o.level > 2;
  for (const { on: sheetOf, p: raw, k: bend, g, two } of shape.ink) {
    const far = max(...raw.slice(1).map((q, i) => hypot(q[0] - raw[i][0], q[1] - raw[i][1]))), many = Math.ceil(far / (fine ? 1.9 : 3)), p = bend > 1 ? smooth(raw, many) : raw.flatMap((q, i) => (i ? lin(0, 1, many + 1).slice(1).map((t) => q.map((v, j) => mix(raw[i - 1][j], v, t))) : [q]));
    const way = [], W = (q) => max(0.02, q[2] + g), first = p[0], last = p[p.length - 1], cap = (a, b, w, out) => { if (w < 0.6) return; const dx = a[0] - b[0], dy = a[1] - b[1], l = hypot(dx, dy) || 1; for (const e of fine ? [0.99, 0.8, 0.45] : [0.95]) out.push([a[0] + (dx / l) * w * e, a[1] + (dy / l) * w * e, w * sqrt(1 - e * e)]); };
    cap(first, p[1], W(first), way); let gone = 99; p.forEach((q, i) => { const e = i ? hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0; gone += e; if (gone > (fine ? 5 : 8.5) || i === p.length - 1) { way.push([q[0], q[1], W(q)]); gone = 0; } }); const tail = []; cap(last, p[p.length - 2], W(last), tail); way.push(...tail.reverse());
    const n = way.length; if (n < 2) continue; const wide = max(...way.map((q) => q[2])), bs = lin(-1, 1, 2 * max(1, Math.round(wide / (fine ? 3.3 : 5.5))) + (fine && wide < 1 ? 0 : 1)); const at = (x) => { const i = clamp(Math.floor(x), 0, n - 2), t = clamp(x - i, 0, 1); return [0, 1, 2].map((k) => mix(way[i][k], way[i + 1][k], t)); };
    const to = way.map((q, i) => { const a = way[max(0, i - 1)], b = way[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), side = (x) => { const i = clamp(Math.floor(x), 0, n - 2), t = clamp(x - i, 0, 1); return [mix(to[i][0], to[i + 1][0], t), mix(to[i][1], to[i + 1][1], t)]; };
    for (const m of sheetOf === 'S' || two ? [1, -1] : [1]) { const aim = (x, k) => { const c = at(x), v = side(x); let X = c[0] + v[0] * k * c[2], Y = c[1] + v[1] * k * c[2], t = hypot(X, Y) || 1e-6; const e = sheetOf === 'S' ? min(t, 90) : t, cs = cos(e * RAD), sn = sin(e * RAD) / t; let d = sheetOf === 'S' ? [cs * m, sn * Y, sn * X] : [sn * X * m, sn * Y * TIP[1] + cs * TIP[0], cs * TIP[1] - sn * Y * TIP[0]];
        let v0 = Math.asin(clamp(d[1], -1, 1)) / RAD, u0 = atan2(d[0], -d[2]) / RAD; const low = HEM(abs(u0)) + 1.5, [, mv, mw, mh, mp] = mouth, my = v0 - mv, r = (abs(u0 / mw) ** mp + abs(my / mh) ** mp) ** (1 / mp); if (r < 1.06 && r > 0.02) d = round((u0 / r) * 1.06, mv + (my / r) * 1.06); else if (v0 < low) d = round(u0, low); return d; };
      const f = (x, k) => { const d = aim(x, k), l = lift(F, d); const v = Math.asin(clamp(d[1], -1, 1)) / RAD, u = abs(atan2(d[0], -d[2]) / RAD), q = on(d, h + l - (u < 95 && ((v < TOP(u) + 2.2 && v > TOP(u) - 2) || (v > LOW(u) - 2.2 && v < LOW(u) + 2)) ? 0.0035 : 0)); /* it dives under the seal of the visor */ q.l = l; return q; }; let was = null; let run = []; const lay = () => { if (run.length > 1) o.panel(f, run, bs, slot, [], null, 1); run = []; };
      for (let i = 0; i < n; i++) { const L = bs.map((k) => f(i, k).l); const cut = (l, m) => abs(l - m) > 0.003 && (l < 0 || m < 0); if (was && L.some((l, j) => cut(l, was[j]))) lay(); was = L; if (L.some((l, j) => j && cut(l, L[j - 1]))) lay(); else run.push(i); } lay(); } // over the edge of the fin it breaks off and goes on below
  }
}
/** a slot that is laid on the shell as a dark floor in a round rim, with one blade across it: whatever is drawn under it, its inside is dark */
function gill(o, [u0, v0, w, h, p = 2.4, turn = 0], side, { n = 20, rim = TRIM, r = 0.0013, blade = CARBON } = {}) {
  const c = cos(turn * RAD), s = sin(turn * RAD), put = (x, y, d) => on(round(side * (u0 + x * c - y * s), v0 + x * s + y * c), d), at = (a, k, d) => put(Math.sign(cos(a)) * abs(cos(a)) ** (2 / p) * w * k, Math.sign(sin(a)) * abs(sin(a)) ** (2 / p) * h * k, d), T = lin(0, Math.PI * 2, n + 1);
  o.panel((a, t) => at(a, mix(1, 0.03, t), 0.0034), T, [0, 0.5, 1], DARK); o.cord(T.slice(0, -1).map((a) => at(a, 1, 0.003)), r, rim, 4, true);
  if (blade != null) o.panel((x, t) => put(x * w * 0.9, h * (mix(0.72, -0.12, t) - 0.55 * abs(x) ** 3 * (1 - t)), 0.0036 + 0.002 * t), lin(-1, 1, 6), [0, 1], blade);
}
/** what lies in an opening of the shell: a wall down from its edge, a floor and a thin rim. bars = slats across it, [height, slot] */
function pit(o, [u0, v0, w, h, p = 2.4, turn = 0], side, { deep = 0.009, rim = TRIM, r = 0.0014, n = 16, bars = [], bar = TRIM } = {}) {
  const c = cos(turn * RAD), s = sin(turn * RAD), at = (a, k, d) => { const x = Math.sign(cos(a)) * abs(cos(a)) ** (2 / p) * w * k, y = Math.sign(sin(a)) * abs(sin(a)) ** (2 / p) * h * k; return on(round(side * (u0 + x * c - y * s), v0 + x * s + y * c), d); }, turnAt = lin(0, Math.PI * 2, n + 1);
  o.panel((a, t) => at(a, mix(1.02, bars.length ? 0.9 : 0.03, t), mix(0.0004, -deep, t)), turnAt, [0, 1], DARK); if (bars.length) o.panel((a, t) => at(a, mix(0.9, 0.03, t), -deep), turnAt, [0, 1], DARK); o.cord(turnAt.slice(0, -1).map((a) => at(a, 1.02, 0)), r, rim, 5, true);
  for (const b of bars) { const W = w * (1 - abs(b) ** p) ** (1 / p); o.panel((x, t) => on(round(side * (u0 + x * W), v0 + b * h + t * h * 0.13), -0.0012 + 0.0022 * (1 - t * t)), lin(-1, 1, 11), [-1, 0, 1], bar); }
}
/** the fin along the back edge: a blade that grows out of the shoulders, a bright edge if the look has one, and under it a dark hollow with slats */
function fin(o, L, base, { a0, a1, tip, H, S, notch = 0, drop = 0, edge = null, slats = [] }) {
  const lv = o.level, k = lin(-1, 1, lv > 2 ? 19 : lv > 1 ? 9 : 5), T = (s) => [mix(tip, tip + drop, s * s), (H * (1 - s * s) ** 0.9 + 0.0006) * (1 - notch * bump(s, 0.3))], foot = (s) => mix(a1, tip + drop + 1.5, abs(s) ** 2.4);
  o.panel((t, s) => { const [ta, h] = T(s); return on(way(mix(a0, ta, t), s * S), 0.0003 * (1 - t) + (h + 0.0002) * t ** 1.5); }, lin(0, 1, lv > 2 ? 8 : 3), k, base, L);
  const lip = edge == null ? 0.72 : 0.8; o.panel((t, s) => { const [ta, h] = T(s); return on(way(mix(ta, ta + 1, t), s * S), mix(h, h * lip, t)); }, [0, 1], k, edge ?? base);
  o.panel((t, s) => { const [ta, h] = T(s); return on(way(mix(ta + 1, foot(s), t), s * S), mix(h * lip, 0.0006, t ** 0.6)); }, lin(0, 1, lv > 2 ? 4 : 2), k, DARK);
  for (const s0 of slats) for (const s of [-1, 1]) { const x = s * s0, [ta, h] = T(x), g = (t, j) => on(way(mix(ta + 1, foot(x) + 1, t), x * S + j * 1.3), mix(h * lip * 0.97, 0.002, t ** 0.8)); o.panel(g, lin(0, 1, 3), [-1, 1], CARBON); }
}

/** the openings of the three kits: mouth, brow, gills on the chin and outlets at the back */
const HOLES = { race: { mouth: [0, -34, 22, 6, 3], gills: [[40, -29.5, 11, 1.9, 2.3, -9], [43, -36.5, 9.5, 1.8, 2.3, -12]] }, drift: { mouth: [0, -34, 24, 7, 3.4], gills: [[37, -33, 2.4, 7, 2.4, -14], [46, -33.5, 2.2, 6, 2.4, -14]] }, road: { mouth: [0, -33.5, 18, 5, 2.8], gills: [[42, -32, 13, 2.3, 2.3, -11]] } };
const BROW = [0, 38.5, 15, 3, 2.8], BACK = [[150, -17, 12, 2.7, 2.6, -8]];
/** builds one, a part at a time: a generator, so that whoever has little time can come back for the rest */
function* build(name, level) {
  const K = (LOOKS[name] || LOOKS.wedge)(), o = new Sheets(level, K), hi = level > 2, mid = level > 1, race = K.kit === 'race', drift = K.kit === 'drift', hole = HOLES[K.kit];
  const port = (q) => q.u < 96 && q.v < TOP(q.u) - 1 && q.v > LOW(q.u) + 1, draw = hi ? K.art : mid ? K.car : K.far, cuts = hi ? [[slot(hole.mouth), null]] : mid ? [[slot([0, -34.5, hole.mouth[2] + 1, hole.mouth[3], 2.4]), RUBBER]] : [], strokes = mid ? draw.length - [...draw].reverse().findIndex((l) => !l[0].ink) : 99, laid = strokes > draw.length ? (mid ? 0 : 99) : strokes, art = [...draw.slice(0, laid), ...cuts, [(q) => HEM(q.u) - q.v, null]];
  // the shell itself. Its grid runs over the head from ear to ear, so the crease is a line of it, and it closes under the visor's pivots
  const out = hi ? [0, 9, 20, 32, 45, 59, 74, 90] : mid ? [0, 16, 34, 52, 70, 90] : [0, 28, 58, 90], side = [...out.slice(1).map((v) => -v).reverse(), ...out], turn = lin(-90, 270, hi ? 37 : mid ? 19 : 11);
  for (let i = 0; i < turn.length - 1; i += hi ? 4 : 99) { o.panel((a, s) => on(way(a, s)), turn.slice(i, hi ? i + 5 : undefined), side, K.base, art, (q) => port(q) || q.v < HEM(q.u) - 0.5); yield; }
  { const top = draw.slice(laid), step = min(0.0005, (top.length > 12 ? 0.0056 : 0.0034) / (top.length || 1)); for (let i = 0; i < top.length; i++) { ink(o, top[i][0], top[i][1], mid && !hi ? 0.0016 + 0.0009 * i : 0.0008 + step * i, FINS[K.kit], hole.mouth); if (hi && i % 3 === 2) yield; } }
  // the visor: a dark glass that stands a step proud of the shell in a gap of its own. Only its upper edge and its ends, where it turns away, carry the colour of the mirror
  const U = 97, V = (u, t) => mix(LOW(abs(u)), TOP(abs(u)), t), [mirror, m0] = K.visor, tint = (q, P) => (P.b > 0.9 || q.u > 86 ? mirror + m0 : P.b > 0.1 ? LENS : LENS + 0.36), glass = (u, t, h = 0.0036) => { const d = round(u, V(u, t)); return { p: skin(u, V(u, t), h * sqrt(max(0, 1 - (abs(u) / (U + 3)) ** 6)) + 0.0012), d }; }, us = [...lin(-U, -72, 4), ...lin(-60, 60, 15), ...lin(72, U, 4)];
  if (mid) o.panel((u, t) => glass(u, t), hi ? us : lin(-U, U, 11), hi ? [0, 0.12, 0.35, 0.58, 0.8, 1] : [0, 0.34, 0.72, 1], tint); else { o.panel((u, t) => glass(u, t, 0.005), lin(-U, U, 8), [0, 0.5, 1], tint); for (const e of [0, 1]) o.panel((u, t) => glass(u, e, mix(0.005, -0.009, t)), lin(-U, U, 8), [0, 1], RUBBER); } // far away its edge is a wall down into the shell, so there is no step
  if (hi) { // its edge, the gap in the dark, the seal, the slide that locks it and the tab to lift it
    for (const [a, b, c] of [[1, 1.035, 1.055], [0, -0.035, -0.055]]) { o.panel((u, t) => glass(u, t < 0.5 ? a : b, t < 0.5 ? 0.0036 : -0.0006), us, [0, 1], DARK); o.cord(us.map((u) => glass(u, c, -0.0002)), 0.0017, RUBBER, 5); }
    const knob = (u0, w, t0, t1, h, sl) => o.panel((x, t) => glass(u0 + x * w, mix(t0, t1, t) - 0.02 * x * x, t <= 0 || t >= 1 || abs(x) > 0.99 ? 0.0034 : h), [-1, -0.85, 0, 0.85, 1], [0, 0.2, 0.8, 1], sl); knob(0, 5.5, -0.07, 0.085, 0.0075, CARBON); knob(0, 2.2, -0.02, 0.045, 0.0086, METAL); knob(-38, 6, -0.02, 0.07, 0.0095, CARBON);
  } else if (mid) for (const [a, b] of [[1.0, 1.07], [0, -0.07]]) o.panel((u, t) => glass(u, mix(a, b, t), mix(0.0032, 0.0004, t)), lin(-U, U, 11), [0, 1], RUBBER);
  if (drift && mid) o.panel((u, t) => glass(u, mix(0.84, 0.99, t), hi ? 0.0042 : 0.0072), lin(-U * 0.86, U * 0.86, hi ? 19 : 9), [0, 1], K.strip ?? STRIPE); // a sun strip
  for (const s of [-1, 1]) { // the covers of the pivots: low, round, following the shell, with one fine groove; close to them the post for the tear offs
    const c = on(round(s * 93, 2.5), 0.002), N = lin(0, Math.PI * 2, hi ? 29 : 11), cap = (r0, r1, h0, h1, sl) => o.panel((a, t) => on(round(s * (93 + cos(a) * mix(r0, r1, t)), 2.5 + sin(a) * mix(r0, r1, t)), mix(h0, h1, t)), N, [0, 1], sl);
    if (!mid) { o.geo(new THREE.CircleGeometry(0.021, 6).rotateY(s * Math.PI / 2).translate(c.p[0] + s * 0.004, c.p[1], c.p[2]), TRIM); continue; }
    const skinny = K.pivot ?? CARBON; cap(9.4, 8.4, 0.0004, 0.0052, skinny); if (!hi) { cap(8.4, 0.02, 0.0052, 0.006, skinny); continue; } cap(8.4, 6.2, 0.0052, 0.0058, skinny); cap(6.2, 5.7, 0.0058, 0.0046, DARK); cap(5.7, 5.2, 0.0046, 0.006, METAL); cap(5.2, 0.02, 0.006, 0.0064, skinny);
    { const q = glass(s * 77, 0.5, 0.0045); o.geo(new THREE.CylinderGeometry(0.0021, 0.0024, 0.0026, 12).rotateZ(Math.PI / 2).rotateY(s * 0.28).translate(...q.p), METAL); }
  }
  if (!mid) { fin(o, [], K.base, { a0: 128, a1: 169, tip: 158, H: 0.013, S: 42, edge: K.edge }); o.panel((u, t) => on(round(u, mix(-58, -30, t)), -0.012), lin(-180, 180, 7), [0, 1], RUBBER); return done(o); }
  yield; // crown and back: road, race or drift
  const fine = hi ? {} : { na: 3, nk: 5 }, air = K.vent;
  if (race) {
    scoop(o, air, { a0: 70, a1: 112, s: 0, w: 9, w1: 3.5, H: 0.0105, ...fine }); for (const s of [-1, 1]) scoop(o, air, { a0: 75, a1: 118, s: s * 25, w: 7, w1: 1.5, H: 0.0095, lean: s * -3, ...fine, tab: null }); yield;
    
  } else if (drift) {
    for (const s of [-1, 1]) scoop(o, air, { a0: 68, a1: 122, s: s * 17, w: 8.5, w1: 3, H: 0.011, lean: s * 4, ...fine }); yield;
    
  } else {
    for (const s of [-1, 1]) scoop(o, air, { a0: 71, a1: 110, s: s * 19, w: 8.5, w1: 2, H: 0.009, lean: s * 2, ...fine }); yield;
    
  }
  fin(o, draw.slice(0, laid), K.base, { ...FINS[K.kit], edge: K.edge, ...(hi ? {} : { slats: [] }) }); yield; const strip = (u0, u1, v0, v1, h, sl, n = 7) => o.panel((u, t) => on(round(u, mix(v0, v1, t)), h * (t <= 0 || t >= 1 ? 0.4 : 1)), lin(u0, u1, hi ? n : 3), hi ? [0, 0.2, 0.8, 1] : [0, 1], sl);
  if (hi) { // the openings: brow with its slide, mouth with slats, gills, outlets
    gill(o, BROW, 1, { r: 0.0013, blade: null }); strip(-9, 9, 39.2, 42.4, 0.0042, CARBON, 7); strip(-2.4, 2.4, 39.6, 41.6, 0.0058, METAL, 3);
    pit(o, hole.mouth, 1, { deep: 0.012, r: 0.0017, n: 32, bars: [-0.42, 0.3], bar: CARBON }); if (drift) strip(-1.8, 1.8, -41, -27, 0.002, K.fin, 3); else strip(-4, 4, -36.6, -34.6, 0.0036, METAL, 3); yield;
    for (const s of [-1, 1]) { for (const g of hole.gills) gill(o, g, s); for (const g of BACK) gill(o, g, s);
      const w0 = hole.mouth[2] + 1, g = hole.gills[0], u1 = drift ? 32 : g[0] - g[2] * 0.7; o.panel((x, t) => on(round(s * mix(w0 - 1, u1, x), mix(hole.mouth[1] + 0.5, drift ? -33 : g[1] + 2, x) + (t - 0.5) * mix(3.4, 1.6, x)), 0.0024 + 0.0014 * sin(t * Math.PI)), lin(0, 1, 4), [0, 0.5, 1], CARBON); // the line that ties the mouth to the gills
      if (K.plate !== false) o.panel((x, t) => on(round(s * mix(61, 73, x), mix(-21.5, -16.5, t) + (x - 0.5) * 1.5), 0.0046), lin(0, 1, 5), [0, 1], K.fin === TRIM ? METAL : TRIM); if (K.plate !== false) for (const [a, b, e, l] of [[0.08, 0.5, 0.3, STRIPE], [0.08, 0.7, 0.72, STRIPE], [0.62, 0.93, 0.3, CALIPER]]) o.panel((x, t) => on(round(s * mix(61, 73, mix(a, b, x)), mix(-21.5, -16.5, e + (t - 0.5) * 0.2) + (mix(a, b, x) - 0.5) * 1.5), 0.005), [0, 0.5, 1], [0, 1], l); } // a small plate below the visor with three bars on it
    const ring = (n, h, dv) => lin(-180, 180, n + 1).slice(0, -1).map((u) => on(round(u, HEM(abs(u)) + dv), h)); o.cord(ring(40, -0.0005, 0.5), 0.0036, RUBBER, 5, true); for (const s of [-1, 1]) o.panel((t, k) => { const a = t * Math.PI / 2; return { p: [s * 0.078 * cos(a), -0.118 - 0.024 * sin(a), -0.02 - 0.035 * sin(a) + k * 0.011], d: [0, -1, 0] }; }, lin(0, 1, 7), [-1, 1], CARBON); o.geo(new THREE.TorusGeometry(0.0105, 0.0016, 5, 12).rotateX(1.3).translate(0.03, -0.1412, -0.05), METAL); // the strap under the chin
    o.cord(ring(18, -0.017, -3), 0.0135, CLOTH, 6, true); // the edge of the shell and the neck roll
  } else { strip(-12, 12, 36, 41, 0.0016, RUBBER); o.panel((u, t) => on(round(u, HEM(abs(u)) + mix(4, -1.4, t)), 0.0016), lin(-180, 180, 17), [0, 1], TRIM); }
  o.panel((u, t) => { const q = on(round(u, HEM(abs(u)) + 1), -0.004); return { p: [q.p[0] * t, q.p[1] + 0.012 * (1 - t), q.p[2] * t], d: [0, -1, 0] }; }, lin(-180, 180, hi ? 17 : 9), [0.02, 1], RUBBER);
  if (hi) o.panel((u, t) => on(round(u, HEM(abs(u)) + mix(4.6, 0, t)), mix(0.0002, 0.0022 + 0.0045 * bump(u, 60), t)), lin(-180, 180, 41), [0, 1], TRIM); // the lip along the lower edge, deeper under the chin
  return done(o);
}
const done = (o) => ({ p: Float32Array.from(o.p), n: Float32Array.from(o.n), s: o.s, i: o.i }), made = {}, fineness = (q) => (q > 0.8 ? 3 : q > 0.35 ? 2 : 1);

/** which one hangs in which garage */
export const HELMETS = Object.keys(LOOKS);
/** makes a helmet ready in small steps (yield* it from a build that has little time): after that helmet() only copies it */
export function* forge(look = 'bike', q = 1) { const level = fineness(q), key = look + level; if (!made[key]) { const g = build(look, level); let r = g.next(); while (!r.done) { yield; r = g.next(); } made[key] = r.value; } return made[key]; }
/** put a helmet into a mesh. place = { x, y, z: the middle of the head, size, yaw, pitch (radians, + looks up) }, look = whose, q = how fine: 1 close by, about 0.5 in a car, under 0.35 far away */
export function helmet(m, { x = 0, y = 0, z = 0, size = 1, yaw = 0, pitch = 0 } = {}, look = 'bike', q = 1) {
  const f = forge(look, q); let r = f.next(); while (!r.done) r = f.next();
  const H = r.value, g = new THREE.BufferGeometry(), st = m.s.length; g.setAttribute('position', new THREE.BufferAttribute(H.p.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(H.n.slice(), 3)); g.setIndex(H.i);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')), new THREE.Vector3(size, size, size))); m.geo(g, 0); for (let i = 0; i < H.s.length; i++) m.s[st + i] = H.s[i]; return m;
}
