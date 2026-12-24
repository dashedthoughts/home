// The hill. One height field for the whole country: the roads and a few summits, rivers and lake beds are nailed down, and everything
// between them is stretched like a sheet until it lies evenly. So a slope is as steep as the road needs it to be and nothing floats.
// Pure numbers, no three.js: the test reads it too.
import { deepIn } from './tubes.js';
import { map, TUNNELS, SCENE } from '../../track/circuit.js';

const X0 = -1752, Z0 = -1296, CELL = 12, NX = 252, NZ = 308; // the country, west to east and north to south
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const inPoly = (poly, x, z) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > z) !== (d > z) && x < ((c - a) * (z - b)) / (d - b) + a) r = !r; } return r; };

// [x, z, height, radius]: where the country goes when no road tells it to
const HILLS = [[-190, 1010, 226, 60], [-190, 1240, 238, 70], [-170, 760, 176, 60], [-190, 520, 134, 50], [-330, 420, 142, 40], [-150, -40, 104, 40], [-420, 40, 112, 30], [-300, 200, 124, 40],
  [-1300, 1500, 250, 160], [-1420, 700, 214, 180], [-1500, -200, 170, 180], [-1150, -760, 128, 120], [-560, 1950, 262, 160], [-100, -1100, 60, 90]];
// the rivers, falling all the way: west valley, then under the dam and out to the plain
const RIVERS = [[[-760, 1420, 96], [-800, 1120, 66], [-740, 860, 48], [-790, 620, 34], [-930, 330, 22], [-960, 40, 14], [-930, -240, 8], [-800, -520, 4], [-560, -600, 1], [-380, -620, -4], [-120, -700, -22], [140, -760, -44], [480, -800, -66], [900, -820, -76]],
  [[130, 1500, 70], [330, 1330, 20], [420, 1050, -14], [330, 760, -26], [300, 420, -40], [330, 60, -56], [460, -260, -68], [820, -460, -76]]];
const HIGH = [[15, 11], [30, 19], [48, 26]]; // metres outside the edge, and up
export const LAKE = [[-628, -436], [-350, -436], [-338, -340], [-318, -250], [-392, -150], [-480, -120], [-560, -150], [-612, -240], [-640, -330]];

/** in steps: it takes a fifth of a second in all */
export function* makeLand() {
  const N = NX * NZ, H = new Float64Array(N), fix = new Uint8Array(N), at0 = (i, j) => j * NX + i, all = map.paths; // with the link roads, once the map has them
  // every road that lies open to the sky, one point every four metres: x, z, height, half widths left and right, the way it looks
  const R = [], roofed = [];
  all.forEach((p, pi) => { const holes = pi ? p.TUN || [] : TUNNELS.filter((t) => t !== SCENE.gallery); for (let i = 0; i <= p.n; i += 2) { const s = i * p.ds, q = [p.X[i], p.Z[i], p.Y[i], p.WL[i], p.WR[i], Math.cos(p.H[i]), Math.sin(p.H[i]), pi, s]; (holes.some((t) => s > t[0] + 3 && s < t[1] - 3) ? roofed : R).push(q); } });
  yield; const Q = 60, cells = new Map(), key = (x, z) => Math.floor(x / Q) * 4096 + Math.floor(z / Q);
  for (const q of R) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = key(q[0] + a * Q, q[1] + b * Q); let c = cells.get(k); if (!c) cells.set(k, (c = [])); c.push(q); }
  yield; const NONE = [], hit = { d: 0, y: 0, q: null };
  /** the nearest road edge: hit.d metres outside it (60 or more = far), hit.y its height */
  const gap = (q, x, z) => { const dx = x - q[0], dz = z - q[1], c = dx * q[5] + dz * q[6], a = Math.max(0, Math.abs(dx * q[6] - dz * q[5]) - 2.2); return a > 0 ? Math.sqrt(a * a + c * c) - (c > 0 ? q[4] : q[3]) : Math.abs(c) - (c > 0 ? q[4] : q[3]); }; // metres outside its edge
  const near = (x, z, skip = null) => { let d = 60, y = 0, w = null; for (const q of cells.get(key(x, z)) || NONE) { if (skip && q[7] === skip[7] && Math.abs(q[8] - skip[8]) < 34) continue; const e = gap(q, x, z); if (e < d) { d = e; y = q[2]; w = q; } } hit.d = d; hit.y = y; hit.q = w; return hit; };
  const out = (x, z) => near(x, z).d;
  /** the lowest road within r metres, or null */
  const low = (x, z, r) => { let y = null; for (const q of cells.get(key(x, z)) || NONE) if (gap(q, x, z) < r && (y == null || q[2] < y)) y = q[2]; return y; };
  /** metres outside the nearest road that is not this one (a number in paths) */
  const other = (x, z, pi) => { let d = 60; for (const q of cells.get(key(x, z)) || NONE) if (q[7] !== pi) { const e = gap(q, x, z); if (e < d) d = e; } return d; };

  const nail = (x, z, y) => { const i = Math.round((x - X0) / CELL), j = Math.round((z - Z0) / CELL); if (i > 0 && j > 0 && i < NX - 1 && j < NZ - 1) { const k = at0(i, j); if (fix[k] !== 2) { H[k] = y; fix[k] = 1; } } };
  const disc = (x, z, y, r) => { for (let a = -r; a <= r; a += CELL) for (let b = -r; b <= r; b += CELL) { const d = (a * a + b * b) / (r * r); if (d <= 1) nail(x + a, z + b, y - d * r * 0.16); } };
  // the edges: the plain in the east, high ground everywhere else
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = at0(i, j), x = X0 + i * CELL, z = Z0 + j * CELL, e = smooth(-900, 700, x + z * 0.12); H[k] = 60; if (!i || !j || i === NX - 1 || j === NZ - 1 || x > 1010) { fix[k] = 2; H[k] = -78 * e + (1 - e) * (150 + 60 * smooth(-600, 1600, z)); } }
  const line = (poly, f) => { for (let n = 1; n < poly.length; n++) { const [ax, az, ay] = poly[n - 1], [bx, bz, by] = poly[n], m = Math.ceil(Math.hypot(bx - ax, bz - az) / 8); for (let i = 0; i <= m; i++) f(ax + ((bx - ax) * i) / m, az + ((bz - az) * i) / m, ay + ((by - ay) * i) / m); } };
  const relax = function* (n) { for (let it = 0; it < n; it++) { if (it % 6 === 5) yield; for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = at0(i, j); if (!fix[k]) H[k] += 1.85 * ((H[k - 1] + H[k + 1] + H[k - NX] + H[k + NX]) / 4 - H[k]); } } };
  const wall = SCENE.dam, beds = () => { for (let x = -648; x < -300; x += CELL / 2) for (let z = -430; z < -110; z += CELL / 2) if (inPoly(LAKE, x, z) && out(x, z) > 9) nail(x, z, wall.water - 7); };
  yield; for (const h of HILLS) disc(...h); for (const r of RIVERS) line(r, nail);
  for (const q of roofed) if (!deepIn(all[q[7]], q[8])) nail(q[0], q[1], q[2] + 17); // not where a link tunnel lies far down: that would dig a pit in the hill above it
  yield; beds(); yield; for (const q of R) nail(q[0], q[1], q[2] - 1);
  yield* relax(420);
  // now it is known which side of each road the hill is on. Push a shoulder up there and cut the other side away, unless another road is in the way
  const bil = (x, z) => { const u = Math.max(0, Math.min(NX - 1.001, (x - X0) / CELL)), v = Math.max(0, Math.min(NZ - 1.001, (z - Z0) / CELL)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = at0(i, j); return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + NX] * (1 - a) + H[k + NX + 1] * a) * b; };
  const shoulder = []; let turn = 0; yield;
  for (const q of R) { if (turn++ % 300 === 299) yield; const dam = !q[7] && q[8] > wall.from - 20 && q[8] < wall.to + 16; if (dam) continue; for (const sd of [-1, 1]) { const w = sd < 0 ? q[3] : q[4], e = sd * (w + 15), x = q[0] + q[5] * e, z = q[1] + q[6] * e, h = bil(q[0] + q[5] * sd * (w + 34), q[1] + q[6] * sd * (w + 34)) - q[2]; if (near(x, z, q).d < 24 || out(x, z) < 12 || inPoly(LAKE, x, z)) continue; shoulder.push([x, z, q[2] + (h > 1 ? Math.max(9, h * 0.62) : Math.min(-8, h * 0.62))]); } }
  // where the map says which side the hill is on, it is: a shoulder close by and a spur rising behind it, so the bend goes round something
  for (const [from, to, side] of SCENE.hill || []) for (const q of R) if (!q[7] && q[8] > from && q[8] < to) for (const sd of side ? [side] : [-1, 1]) for (const [d, up] of HIGH) {
    const w = sd < 0 ? q[3] : q[4], e = sd * (w + d), x = q[0] + q[5] * e, z = q[1] + q[6] * e, end = smooth(0, 26, Math.min(q[8] - from, to - q[8])); if (near(x, z, q).d < 20 || out(x, z) < d * 0.8 || inPoly(LAKE, x, z)) continue; shoulder.push([x, z, q[2] + up * (0.45 + 0.55 * end)]); }
  yield; for (const s of shoulder) nail(...s);
  yield* relax(160);

  const h2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
  const rough = (x, z) => (vn(x / 74, z / 74) - 0.5) * 15 + (vn(x / 27 + 9, z / 27) - 0.5) * 6;
  /** height of the ground. Beside a road it may rise no faster than a cutting and fall no faster than a bank, so every road lies on a ledge of
   *  its own and the ground meets its edge. Behind the dam wall there is only the lake; over a tunnel there is the hill */
  const EYE = SCENE.view;
  const PADS = SCENE.pads || []; // level ground cut for a house or a lay-by
  const onDam = (q) => !q[7] && q[8] > wall.from - 6 && q[8] < wall.to + 6;
  const at = (x, z) => {
    const list = cells.get(key(x, z)); let y = bil(x, z); if (!list) return y + rough(x, z);
    let d = 60, lo = -1e9, hi = 1e9; for (const q of list) { const e = gap(q, x, z); if (e < d) d = e; if (e < 44) { const up = q[2] - 0.12 + Math.max(0, e - 0.9) * 2.5; if (up < hi) hi = up; if (!onDam(q)) { const dn = q[2] - 0.12 - Math.max(0, e - 1.5) * 1.05; if (dn > lo) lo = dn; } } }
    y = Math.min(hi, Math.max(lo, y + rough(x, z) * smooth(6, 52, d)));
    for (const p of PADS) { const e = Math.hypot(x - p.x, z - p.z) - p.r; if (e < 9) { const f = smooth(9, 0, e); y = Math.min(hi, y * (1 - f) + (p.y + (p.g || 0) * ((x - p.x) * Math.sin(p.h) - (z - p.z) * Math.cos(p.h)) - (p.low || 0.1)) * f); } }
    { const dx = x - EYE.x, dz = z - EYE.z, d = Math.hypot(dx, dz); if (d < 900 && d > 9) { const c = (dx * Math.sin(EYE.h) - dz * Math.cos(EYE.h)) / d; if (c > 0.72) { const cap = EYE.y - 1.5 - d * 0.1; if (y > cap) { const f = smooth(0.72, 0.8, c); y = Math.max(lo, y + (cap - y) * f); } } } } // the ground falls away in front of the lay-by, or there would be nothing to look out over
    return y;
  };
  /** is there a road in a tunnel here, and how high does it lie? [height, metres outside its walls, the link it belongs to if it lies deep in one] of the nearest, or null */
  const under = (x, z) => { let d = 9, y = null, w = null; for (const q of roofed) { if (Math.abs(q[0] - x) > 16 || Math.abs(q[1] - z) > 16) continue; const e = gap(q, x, z); if (e < d) { d = e; y = q[2]; w = q; } } return y == null ? null : [y, d, deepIn(all[w[7]], w[8]) ? w[7] : 0]; };
  /** steepness, as rise over run */
  const slope = (x, z) => Math.hypot(at(x + 4, z) - at(x - 4, z), at(x, z + 4) - at(x, z - 4)) / 8;
  return { at, out, near, other, low, under, slope, open: R, box: [X0, Z0, X0 + (NX - 1) * CELL, Z0 + (NZ - 1) * CELL], lake: (x, z) => inPoly(LAKE, x, z), map };
}
