// VEKTOR FIELD, what stands where. Numbers only: no picture, no page, so test/field.test.mjs can walk round in it. index.js makes the meshes.
//   solids  { poly: [[x, z]..], y0, y1, up (the outline at the top, if it is another one), c, kind }   kind: block, or rush: small, meant to stand close to the road and rush by
//   quads   { p: [4 points, counter-clockwise from outside], c, far, glow, kind }   what belongs to the road itself (its sides, its deck, its rail), and single sheets
//   lines   [p, q, width, colour, strength]                                          lamps  [x, y, z, size, colour]
//   floors  { poly, y, place } or { road: [s0, s1], a, b, place }                    black glass (road.js draws it)
// Every place has a random row of its own, so changing one moves nothing in another. Metres, y up. Nothing here moves.
import { sample } from '../../track/build.js';
import { corners } from '../../snap.js';

/** the slab outside a right angle. high = metres, rim = metres of the white edge, behind = metres past the barrier, on = seconds until it is all white */
export const SLAB = { high: 6, rim: 0.16, behind: 2.5, on: 0.08, white: 1.25, dark: 0.012 };

export const PLACES = ['axis', 'ring', 'bridge', 'gate', 'red', 'floor', 'hall', 'old'];
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const hex = (h, k = 1) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16)) * k);
const dice = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (a, b, t) => a + (b - a) * t;

// one dark stuff per kind, and the light of each place
const GLASS = [0.010, 0.017, 0.021], CONCRETE = [0.036, 0.043, 0.047], RED = [0.052, 0.0062, 0.004], EMBER = [0.02, 0.013, 0.012], BLUE = hex('#3f7dff', 0.05), PILLAR = [0.004, 0.004, 0.005];
export const LIGHT = { axis: hex('#bfe6ff'), ring: hex('#e6f5ff'), bridge: hex('#8fb4d0'), gate: hex('#ffb070'), red: hex('#ff4a30'), floor: hex('#f2f8ff'), hall: hex('#63ffb0'), old: hex('#5f93ff') };
const WHITE = hex('#f4faff'), CREAM = hex('#fff0e8');
export const PLATE = 39.5, LAKE = { x: -1263, z: 279, a: 430, b: 330, y: 3.96 }, SPIRE = { x: 0, z: -883, r: 34, top: 400 }, OLD = { x: 420, z0: 345, z1: 900, y: 19.5, cell: 40 }, TOWN = { box: [-2020, -820, -1170, 90], y: 3.9 };

/** an outline with the corners cut off, turned by h about its middle */
export const cut = (x, z, w, d, c, h = 0) => { const a = w / 2, b = d / 2, C = Math.cos(h), S = Math.sin(h); return (c ? [[-a + c, b], [a - c, b], [a, b - c], [a, -b + c], [a - c, -b], [-a + c, -b], [-a, -b + c], [-a, b - c]] : [[-a, b], [a, b], [a, -b], [-a, -b]]).map(([u, v]) => [x + C * u - S * v, z + S * u + C * v]); };
const ngon = (n, x, z, r, turn = 0) => Array.from({ length: n }, (_, k) => { const a = turn - (k / n) * Math.PI * 2; return [x + Math.sin(a) * r, z + Math.cos(a) * r]; }).reverse();
/** the lake: an octagon, longer one way */
export const shore = () => { const t = Math.SQRT2 - 1; return [[-t, 1], [t, 1], [1, t], [1, -t], [t, -1], [-t, -1], [-1, -t], [-1, t]].map(([u, v]) => [LAKE.x + u * LAKE.a, LAKE.z + v * LAKE.b]); };

const inside = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
const off = (P, x, z) => { if (inside(P, x, z)) return 0; let m = 1e9; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return m; };
/** how far an outline stays from the edge of the road, and how high the road is there: [metres, y]. Below zero: over it or in it */
export function clearing(main) {
  const o = {}, C = 80, at = new Map(); for (let s = 0; s < main.L; s += 3) { sample(main, s, o); const k = `${Math.floor(o.x / C)},${Math.floor(o.z / C)}`; if (!at.has(k)) at.set(k, []); at.get(k).push([o.x, o.z, o.wr, o.y, s]); }
  return (P, far = 60) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, m = far, y = 0, s = 0; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const R = far + 18;
    for (let i = Math.floor((x0 - R) / C); i <= Math.floor((x1 + R) / C); i++) for (let j = Math.floor((z0 - R) / C); j <= Math.floor((z1 + R) / C); j++) for (const q of at.get(`${i},${j}`) || []) { if (q[0] < x0 - R || q[0] > x1 + R || q[1] < z0 - R || q[1] > z1 + R) continue; const d = off(P, q[0], q[1]) - q[2]; if (d < m) { m = d; y = q[3]; s = q[4]; } }
    return [m, y, s]; };
}

export const fieldPlan = (M) => { const g = planning(M); let r; do r = g.next(); while (!r.done); return r.value; };
/** the same in small pieces: while somebody looks at the lobby, no piece may be longer than a picture */
export function* planning(M) {
  const { main, at, LAP_LENGTH: L, GAP } = M, parts = Object.fromEntries(PLACES.map((id) => [id, { id, solids: [], quads: [], lines: [], lamps: [], floors: [] }])), room = clearing(main), wrap = (s) => ((s % L) + L) % L;
  const road = (s) => sample(main, wrap(s), {}), spot = (o, x, y = 0, f = 0) => [o.x + Math.cos(o.h) * x + Math.sin(o.h) * f, o.y - Math.sin(o.cam) * x + y, o.z + Math.sin(o.h) * x - Math.cos(o.h) * f], placeAt = (s) => main.D[Math.min(main.n, Math.round(wrap(s) / main.ds))];
  const solid = (p, poly, y0, y1, c, o = {}) => { const q = { poly, y0, y1, c, kind: 'block', ...o }; parts[p].solids.push(q); return q; }, quad = (p, a, b, c, d, col, o = {}) => parts[p].quads.push({ p: [a, b, c, d], c: col, far: col, glow: 0, kind: 'road', ...o }), line = (p, a, b, w, c, k = 1) => parts[p].lines.push([a, b, w, c, k]);
  const run = (p, P, w, c, k, shut = false) => { for (let i = 1; i < P.length; i++) line(p, P[i - 1], P[i], w, c, k); if (shut) line(p, P[P.length - 1], P[0], w, c, k); };
  /** the light on a block: along the edges of its roof from corner a to corner b, and down at the end of it, to where it stops */
  const crown = (p, poly, y, a, b, down, w, c, k, out = 0.12) => { const n = poly.length, mx = poly.reduce((q, v) => q + v[0], 0) / n, mz = poly.reduce((q, v) => q + v[1], 0) / n, P = []; for (let i = a; i <= b; i++) { const v = poly[((i % n) + n) % n], l = Math.hypot(v[0] - mx, v[1] - mz); P.push([v[0] + ((v[0] - mx) / l) * out, y + 0.05, v[1] + ((v[1] - mz) / l) * out]); } run(p, P, w, c, k); if (down) { const e = P[P.length - 1]; line(p, e, [e[0], y - down, e[2]], w, c, k); } };

  yield;
  // ---------------------------------------------------------------- along the whole lap: stations close enough together for every bend
  const S = []; for (let s = 0; s < L;) { S.push(s); const o = road(s), k = Math.max(Math.abs(o.k), Math.abs(road(s + 6).k)); let d = Math.min(12, Math.max(2.5, 0.07 / Math.max(k, 1e-4))); for (const e of [GAP.from, GAP.to, at.ramp.s0, 24, L]) if (s < e - 0.01 && s + d > e - 1.2) d = e - s; s += d; }
  const gone = (s) => s > GAP.from - 0.01 && s < GAP.to - 0.01, H = (id) => (id === 'floor' ? 0.25 : 0.62), red = LIGHT.red;
  for (let i = 0; i < S.length; i++) {
    if (i % 60 === 59) yield; const s = S[i], e = i + 1 < S.length ? S[i + 1] : L; if (gone(s)) continue; const id = placeAt((s + e) / 2), a = road(s), b = road(e - 1e-6), h = H(id), dark = id === 'red' ? RED : id === 'old' ? BLUE : GLASS, c = LIGHT[id];
    for (const k of [-1, 1]) { // the rail: a hand of black glass with the light lying on it
      const wa = k < 0 ? a.wl : a.wr, wb = k < 0 ? b.wl : b.wr, F = (o, w, x, y) => spot(o, k * (w + x), y), I = [F(a, wa, 0.39, -0.3), F(b, wb, 0.39, -0.3), F(b, wb, 0.39, h), F(a, wa, 0.39, h)], O = [F(b, wb, 0.55, -0.9), F(a, wa, 0.55, -0.9), F(a, wa, 0.55, h), F(b, wb, 0.55, h)], turn = (q) => (k < 0 ? [q[1], q[0], q[3], q[2]] : q);
      for (const q of [I, O, [I[3], I[2], O[3], O[2]]]) quad(id, ...turn(q), dark);
      const open = id === 'red' && !(a.k * k < -0.004); /* outside a bend it never breaks */ if (open) continue; line(id, F(a, wa, 0.47, h + 0.02), F(b, wb, 0.47, h + 0.02), 0.075, c, id === 'bridge' ? 1.2 : 1.25);
    }
  }
  // in the red town the light on the rail comes in strokes: nine metres on, four off
  for (let s = at.r1.s0; s < at.re.s1; s += 13) for (const k of [-1, 1]) { const a = road(s), b = road(s + 9), c = road(s + 4.5); if (c.k * k < -0.004 || a.k * k < -0.004) continue; const P = [a, c, b].map((o) => spot(o, k * ((k < 0 ? o.wl : o.wr) + 0.47), 0.64)); run('red', P, 0.09, red, 1.1); }
  /** the sides of the road, down to what it stands on. floor(x, z) = how high that is; nothing where it already lies there */
  const sides = (p, from, to, floor, c, rim = 0) => { for (let i = 0; i < S.length; i++) { const s = S[i], e = i + 1 < S.length ? S[i + 1] : L; if (e <= from || s >= to) continue; const a = road(s), b = road(e - 1e-6);
    for (const k of [-1, 1]) { const A = spot(a, k * ((k < 0 ? a.wl : a.wr) + 0.6)), B = spot(b, k * ((k < 0 ? b.wl : b.wr) + 0.6)), fa = floor(A[0], A[2]), fb = floor(B[0], B[2]); if (Math.max(A[1] - fa, B[1] - fb) < 0.02) continue; const q = [[A[0], Math.min(fa, A[1]), A[2]], [B[0], Math.min(fb, B[1]), B[2]], [B[0], B[1] - 0.04, B[2]], [A[0], A[1] - 0.04, A[2]]]; quad(p, ...(k > 0 ? q : [q[1], q[0], q[3], q[2]]).map((v) => v), c); if (rim) line(p, [q[0][0], q[0][1] + 0.05, q[0][2]], [q[1][0], q[1][1] + 0.05, q[1][2]], 0.1, LIGHT[p], rim); } } };
  /** a deck that hangs there by itself: 1.6 deep, 19 wide */
  const deck = (p, from, to, c, half = 9.5, deep = 1.6) => { for (let i = 0; i < S.length; i++) { const s = S[i], e = i + 1 < S.length ? S[i + 1] : L; if (e <= from + 0.01 || s >= to - 0.01 || gone(s)) continue; const a = road(s), b = road(e - 1e-6), T = (o, k, y) => { const w = Math.max(half, o.wr + 0.6); return spot(o, k * w, y); };
    for (const k of [-1, 1]) { const q = [T(a, k, -deep), T(b, k, -deep), T(b, k, -0.05), T(a, k, -0.05)], t = [T(a, k, -0.05), T(b, k, -0.05), spot(b, k * b.wr, -0.05), spot(a, k * a.wr, -0.05)]; quad(p, ...(k > 0 ? q : [q[1], q[0], q[3], q[2]]), c); quad(p, ...(k > 0 ? t : [t[1], t[0], t[3], t[2]]), c); }
    quad(p, T(a, -1, -deep), T(b, -1, -deep), T(b, 1, -deep), T(a, 1, -deep), c); } };

  yield;
  // ---------------------------------------------------------------- 1. the axis. Whatever stands on the right stands on the left, to the metre
  const steps = Array.from({ length: 5 }, (_, k) => { const z1 = 345 - 69 * k, z0 = z1 - 69; return { z0, z1, y: road(at.oc.s0 + (737 - z1)).y - 0.5 }; });
  const ground = (x, z) => { if (z > 345) return OLD.y; if (z > 0) return steps[Math.min(4, Math.floor((345 - z) / 69))].y; return PLATE; };
  {
    const r = dice(41), c = LIGHT.axis, W = 620, own = (z) => (z > 200 ? 'old' : 'axis');
    for (const [i, t] of steps.entries()) { const p = own(t.z0), low = i ? steps[i - 1].y : OLD.y; parts.axis.floors.push({ poly: cut(0, (t.z0 + t.z1) / 2, W * 2, 69, 0), y: t.y, place: 0 }); for (const k of [-1, 1]) { const x0 = k < 0 ? -W : 11.6, x1 = k < 0 ? -11.6 : W; quad('axis', [x0, low - 0.2, t.z1], [x1, low - 0.2, t.z1], [x1, t.y, t.z1], [x0, t.y, t.z1], GLASS); line(p, [x0, t.y + 0.04, t.z1], [x1, t.y + 0.04, t.z1], 0.14, c, 0.75); } }
    parts.axis.floors.push({ poly: cut(0, -310, W * 2, 620, 0), y: PLATE, place: 0 }); sides('axis', at.axis0.s0 - 145, L, ground, CONCRETE); sides('axis', 0, 620, ground, CONCRETE);
    const high = [34, 52, 46, 70, 60, 88, 76, 104];
    for (let row = 0; row < 13; row++) for (let i = 0; i < 8; i++) {
      const x = 58 + 70 * i, z = 278 - 74 * row, w = r() < 0.5 ? 58 : 44, d = r() < 0.5 ? 58 : 36, q = [6, 14, 20][(r() * 3) | 0], tier = r() < 0.5, lift = r(), lit = r(), y0 = ground(x, z - d / 2), hgt = high[i] * (0.92 + 0.16 * lift), stone = row % 3 === 2; // one throw of the dice for both sides
      const P = [-1, 1].map((k) => { const A = cut(x, z, w, d, Math.min(q, w * 0.36, d * 0.36)); return k > 0 ? A : A.map(([a, b]) => [-a, b]).reverse(); }), top = y0 + hgt; if (P.some((A) => room(A)[0] < 9)) continue;
      for (const [n, A] of P.entries()) { const k = n ? 1 : -1; solid('axis', A, Math.min(y0, ground(x, z + d / 2)) - 0.5, top, stone ? CONCRETE : GLASS); const B = tier && A.map(([a, b]) => [mix(k * x, a, 0.62), mix(z, b, 0.62)]); if (B) solid('axis', B, top, top + hgt * 0.34, stone ? CONCRETE : GLASS);
        // light: the first column all of them, further out every third. It runs along the roof on the side of the road, turns with the cut corners, and comes down one edge
        if (i === 0 || lit < 0.34) { const E = k > 0 ? [[x - w / 2, z + d / 2 - q], [x - w / 2 + q, z + d / 2]] : [], a = nearest(A, k * (x - w / 2), z - d / 2), b = nearest(A, k * (x - w / 2), z + d / 2), e = E.length, seq = path(A, a, b); void e; const Y = top + 0.05, O = seq.map(([u, v]) => [u - k * 0.1, Y, v + 0.1]); run('axis', O, i ? 0.16 : 0.24, c, i ? 0.7 : 1.15); const f = O[O.length - 1]; line('axis', f, [f[0], i ? mix(top, y0, 0.55) : y0 + 0.1, f[2]], i ? 0.16 : 0.24, c, i ? 0.7 : 1.15); if (B && i === 0) { const j = path(B, nearest(B, k * (x - w * 0.31), z - d * 0.31), nearest(B, k * (x - w * 0.31), z + d * 0.31)).map(([u, v]) => [u - k * 0.1, top + hgt * 0.34 + 0.05, v + 0.1]); run('axis', j, 0.16, c, 0.8); } }
      }
    }
    // what rushes by
    for (let s = at.axis0.s0; s < L + 612; s += 12) { const o = road(s), y = ground(o.x + 14, o.z) - 0.2, big = Math.round((s - at.axis0.s0) / 12) % 6 === 3; for (const k of [-1, 1]) { const x = k * (o.wr + 3.2); solid('axis', cut(o.x + x, o.z, 0.5, 1.1, 0), y, o.y + 2.4, GLASS, { kind: 'rush' }); line('axis', [o.x + x - k * 0.27, o.y + 0.1, o.z + 0.57], [o.x + x - k * 0.27, o.y + 2.4, o.z + 0.57], 0.07, c, 0.55);
      if (big) { const X = k * (o.wr + 7); solid('axis', cut(o.x + X, o.z - 6, 3, 3, 0.8), y, o.y + 26, CONCRETE, { kind: 'rush' }); line('axis', [o.x + X, o.y + 1, o.z - 4.45], [o.x + X, o.y + 26, o.z - 4.45], 0.22, WHITE, 1.2); } } }
    // the start: two white lines and a bar
    { const o = road(0); for (const k of [-1, 1]) { solid('axis', cut(k * 13.2, 0, 0.7, 0.7, 0), PLATE - 0.2, o.y + 9.2, GLASS, { kind: 'rush' }); line('axis', [k * 12.8, o.y, 0.4], [k * 12.8, o.y + 9, 0.4], 0.16, WHITE, 1.5); } solid('axis', cut(0, 0, 27.1, 0.7, 0), o.y + 9.2, o.y + 9.9, GLASS, { kind: 'over' }); line('axis', [-12.8, o.y + 9.15, 0.4], [12.8, o.y + 9.15, 0.4], 0.16, WHITE, 1.5); }
  }

  yield;
  // ---------------------------------------------------------------- 2. the spire, and the rings of blocks round it
  {
    const r = dice(83), { x: X, z: Z, r: R, top } = SPIRE, c = LIGHT.ring, hexa = (q) => ngon(6, X, Z, q, Math.PI / 6);
    parts.ring.floors.push({ poly: [[-300, -620], [620, -620], [620, -1480], [-300, -1480]], y: PLATE, place: 1 });
    for (const [a, b] of [[[-300, -1480], [-300, -620]], [[-620, -620], [-620, 0]], [[-300, -620], [-620, -620]]]) { const q = [[a[0], -40, a[1]], [b[0], -40, b[1]], [b[0], PLATE, b[1]], [a[0], PLATE, a[1]]]; quad('ring', ...q, GLASS); line('ring', q[3], q[2], 0.3, c, 0.7); } // where the plate ends: a cliff with a lit edge
    sides('ring', 620, 1590, (x) => (x < -300 ? 1e4 : PLATE), CONCRETE);
    const y1 = 130, m = mix(R, 9, (y1 - PLATE) / (top - PLATE)); solid('ring', hexa(R), PLATE, y1, CONCRETE, { up: hexa(m), kind: 'spire' }); solid('ring', hexa(m), y1, top, CONCRETE, { up: hexa(9), kind: 'spire' });
    for (let k = 0; k < 6; k++) { // a fin at each corner, and a seam of light in the middle of each side: one of them looks straight down the axis
      const a = Math.PI / 6 + (k * Math.PI) / 3, u = [Math.sin(a), Math.cos(a)], v = [u[1], -u[0]], at_ = (d, w) => [X + u[0] * d + v[0] * w, Z + u[1] * d + v[1] * w], fin = (d0, d1, w) => [at_(d0, -w), at_(d1, -w), at_(d1, w), at_(d0, w)]; solid('ring', fin(R - 3, R + 13, 1.6), PLATE, 250, CONCRETE, { up: fin(14, 20.5, 0.8), kind: 'spire' });
      const e = Math.PI / 3 * k, f = Math.cos(Math.PI / 6), S0 = [X + Math.sin(e) * (R * f + 0.15), PLATE, Z + Math.cos(e) * (R * f + 0.15)], S1 = [X + Math.sin(e) * (9 * f + 0.15), top, Z + Math.cos(e) * (9 * f + 0.15)]; line('ring', S0, S1, k ? 0.6 : 1.5, WHITE, k ? 1.4 : 1.9);
      line('ring', [...at_(R + 13.1, 0)].flatMap((q, i) => (i ? [PLATE, q] : [q])), [...at_(20.6, 0)].flatMap((q, i) => (i ? [250, q] : [q])), 0.3, c, 0.9);
    }
    line('ring', [X, top, Z], [X, 900, Z], 7, WHITE, 0.16); line('ring', [X, top, Z], [X, 900, Z], 1.6, WHITE, 1.5); // the shaft: it stands in the sky from anywhere on the lap
    for (const [q, n, w, d, high] of [[60, 12, 24, 30, 70], [108, 20, 24, 30, 44], [228, 25, 40, 46, 40], [300, 33, 40, 46, 64], [380, 42, 40, 46, 90], [470, 52, 40, 46, 120]]) for (let k = 0; k < n; k++) {
      const a = ((k + 0.5) / n) * Math.PI * 2, x = X + Math.sin(a) * q, z = Z + Math.cos(a) * q, u = r(), t = r(), A = cut(x, z, w, d, Math.min(w, d) * (0.14 + 0.14 * r()), Math.PI - a), hgt = PLATE + high * (0.8 + 0.4 * u);
      if ((q > 228 && x < -300) || x < -270 || (z > Z && A.some((v) => Math.abs(v[0]) < 30)) || (z > -640) || room(A)[0] < 9) continue; solid('ring', A, PLATE - 0.3, hgt, k % 3 === 1 ? CONCRETE : GLASS);
      if (q < 120 || t < 0.42) { const I = [...A.keys()].sort((i, j) => (A[i][0] - X) ** 2 + (A[i][1] - Z) ** 2 - (A[j][0] - X) ** 2 - (A[j][1] - Z) ** 2), G = q > 170 ? path(A, I[0], I[1]) : path(A, I[7], I[6]), O = G.map(([gx, gz]) => { const l = Math.hypot(gx - x, gz - z); return [gx + ((gx - x) / l) * 0.12, hgt + 0.05, gz + ((gz - z) / l) * 0.12]; }); run('ring', O, 0.24, c, 0.95); const f = O[O.length - 1]; line('ring', f, [f[0], mix(PLATE, hgt, q < 120 ? 0.02 : 0.4), f[2]], 0.24, c, 0.95); }
    }
    for (let s = 624; s < 1580; s += 12) { const o = road(s); if (o.x < -298) break; for (const k of [-1, 1]) { const p = spot(o, k * (o.wr + 3.2)), foot = PLATE - 0.2; solid('ring', cut(p[0], p[2], 0.5, 1.1, 0, o.h), foot, p[1] + 2.4, GLASS, { kind: 'rush' }); const q = spot(o, k * (o.wr + 2.93), 0, -0.57); line('ring', [q[0], q[1] + 0.1, q[2]], [q[0], q[1] + 2.4, q[2]], 0.07, c, 0.55); } }
  }

  yield;
  // ---------------------------------------------------------------- 3. the bridge: a black deck over nothing, and a hundred metres of it that are not there
  {
    const c = LIGHT.bridge; deck('bridge', 1590, at.land.s1, GLASS);
    for (let s = 1608; s < at.land.s1; s += 12) { if (s > GAP.from - 4 && s < GAP.to + 4) continue; const o = road(s); for (const k of [-1, 1]) { const p = spot(o, k * (o.wr + 0.62), 0.2); solid('bridge', cut(p[0], p[2], 0.2, 0.5, 0, o.h), p[1] - 1.2, p[1] + 0.5, GLASS, { kind: 'rush' }); line('bridge', spot(o, k * (o.wr + 0.38), 0.12), spot(o, k * (o.wr + 0.38), 0.52), 0.1, c, 0.35); } }
    for (const [s, k0] of [[GAP.from, 1], [GAP.to, -1]]) { const o = road(s), w = 9.5, E = (x, y) => spot(o, x, y); quad('bridge', ...(k0 > 0 ? [E(w, -1.6), E(-w, -1.6), E(-w, -0.02), E(w, -0.02)] : [E(-w, -1.6), E(w, -1.6), E(w, -0.02), E(-w, -0.02)]), GLASS); // the cut: white all along, and two masts that show it from far off
      line('bridge', E(-w, 0.03), E(w, 0.03), 0.3, WHITE, 1.9); line('bridge', E(-w, -1.62), E(w, -1.62), 0.14, WHITE, 1); for (const k of [-1, 1]) { const p = E(k * 10.4, 0); solid('bridge', cut(p[0], p[2], 0.8, 0.8, 0, o.h), p[1] - 7, p[1] + 13, GLASS, { kind: 'rush' }); line('bridge', E(k * 9.95, -7), E(k * 9.95, 13), 0.24, WHITE, 1.7); } }
    for (let i = 1; i < 5; i++) { const o = road(GAP.from - 30 + i * 6), n = 1.2 + i * 1.5; for (const k of [-1, 1]) line('bridge', spot(o, k * 7.4, 0.03), spot(o, k * (7.4 - n), 0.03), 0.12, WHITE, 0.4 + 0.2 * i); } // the ramp draws together towards its edge
  }

  yield;
  // ---------------------------------------------------------------- 4. the wall of fire, square across the road: one plain sheet for now, and a gate of black pillars
  const wall = at.gate.s0 + 4, W0 = road(wall), beyond = (x, z) => (x - W0.x) * Math.sin(W0.h) - (z - W0.z) * Math.cos(W0.h); // metres past the curtain
  {
    deck('gate', at.land.s1, wall, GLASS); const E = (x, y, f = 0) => { const p = spot(W0, x, 0, f); return [p[0], y, p[2]]; }, y = W0.y, lo = -60, hi = 150, foot = hex('#ff6a1a', 0.17), up = hex('#ff3a14', 0.012), F = (x0, x1, y0, y1) => { const t = (v) => { const k = Math.max(0, Math.min(1, (v - (y - 30)) / (hi - y + 30))); return foot.map((q, i) => mix(q, up[i], k ** 0.55)); }; quad('gate', E(x0, y0), E(x1, y0), E(x1, y1), E(x0, y1), t(y0), { top: t(y1), glow: 0.03, kind: 'sheet' }); };
    for (let k = 0; k < 11; k++) for (const [a, b] of [[-330, -14], [14, 330]]) F(a, b, mix(lo, hi, k / 11), mix(lo, hi, (k + 1) / 11)); F(-14, 14, lo, y - 1.7); for (let k = 0; k < 5; k++) F(-14, 14, mix(y + 16, hi, k / 5), mix(y + 16, hi, (k + 1) / 5));
    for (const k of [-1, 1]) { const p = E(k * 17, 0); solid('gate', cut(p[0], p[2], 6, 14, 1.2, W0.h), y - 60, y + 58, PILLAR, { kind: 'gate' }); for (const f of [-7.1, 7.1]) line('gate', E(k * 13.9, y - 2, f), E(k * 13.9, y + 16, f), 0.3, CREAM, 1.9); } { const p = E(0, 0); solid('gate', cut(p[0], p[2], 34, 10, 0, W0.h), y + 16, y + 21, PILLAR, { kind: 'over' }); for (const f of [-5.1, 5.1]) line('gate', E(-13.9, y + 15.95, f), E(13.9, y + 15.95, f), 0.3, CREAM, 1.9); }
    for (let s = at.fall.s0; s < at.gate.s1; s += 12) { const o = road(s); for (const k of [-1, 1]) line('gate', spot(o, k * (o.wr + 0.38), 0.1), spot(o, k * (o.wr + 0.38), 0.54), 0.12, LIGHT.gate, 0.45); }
  }

  yield;
  // ---------------------------------------------------------------- 5. the red town: no two blocks alike
  const sliders = [];
  {
    const r = dice(7), c = LIGHT.red, [x0, z0, x1, z1] = TOWN.box, y = TOWN.y, taken = [], C = W0.x * Math.sin(W0.h) - W0.z * Math.cos(W0.h) + 1, side = (q) => q[0] * Math.sin(W0.h) - q[1] * Math.cos(W0.h) - C, box = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], P = []; // the floor begins behind the curtain
    for (let i = 0; i < 4; i++) { const a = box[i], b = box[(i + 1) % 4], u = side(a), v = side(b); if (u >= 0) P.push(a); if (u * v < 0) { const t = u / (u - v); P.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); } } parts.red.floors.push({ poly: P, y, place: 4 });
    sides('red', wall, at.f1.s0 + 60, () => y, RED);
    for (const [s, side_, slant] of [[3000, 1, 22], [3000, -1, 22], [3340, -1, 0], [3430, 1, 0]]) { // the first two come out and shut half of the road (deeds.js): their front leads into the gap
      const o = road(s), w = 26, q = spot(o, side_ * (o.wr + 1.1 + w / 2)), B4 = cut(q[0], q[2], w, 34, 0, o.h), P2 = (x, f) => { const p = spot(o, side_ * x, 0, f); return [p[0], p[2]]; }, in_ = o.wr + 1.1, A = !slant ? B4 : side_ > 0 ? [P2(in_ + 8, -17), B4[1], B4[2], B4[3], P2(in_, slant - 17)] : [B4[0], P2(in_ + 8, -17), P2(in_, slant - 17), B4[2], B4[3]], hgt = o.y + 34; sliders.push({ s, side: side_, half: o.wr, w, len: 34, y0: y, y1: hgt }); taken.push([A, 0]); solid('red', A, y, hgt, RED, { kind: 'slider' }); for (const f of [slant - 17, 17]) line('red', spot(o, side_ * (o.wr + 1), 0.4, f), spot(o, side_ * (o.wr + 1), hgt - o.y, f), 0.3, CREAM, 1.7); line('red', spot(o, side_ * (o.wr + 1), 34, slant - 17), spot(o, side_ * (o.wr + 1), 34, 17), 0.3, CREAM, 1.7); }
    const gap = (A, B) => { let m = 1e9; for (const v of A) m = Math.min(m, off(B, v[0], v[1])); for (const v of B) m = Math.min(m, off(A, v[0], v[1])); return m; };
    for (let t = 0, n = 0; t < 560; t++) {
      const x = mix(x0, x1, r()), z = mix(z0, z1, r()), w = [30, 46, 70, 110][(r() * 4) | 0], d = [26, 40, 64, 120][(r() * 4) | 0], big = r(), A = cut(x, z, w, d, 0), slab = r() < 0.2, W = slab ? cut(x, z, w + 12, d + 12, 0) : A;
      if (A.some((v) => side(v) < 40 || v[0] < x0 || v[0] > x1 || v[1] < z0 || v[1] > z1) || W.some((v) => inside(shore(), v[0], v[1])) || taken.some(([B, k]) => gap(A, B) < 7 + (slab ? 6 : 0) + k)) continue; const [near, ry] = room(W, 120); if (near < 9) continue;
      let hgt = y + [44, 62, 88, 120, 150][(big * 5) | 0] * (0.9 + 0.2 * r()); if (near < 40) hgt = Math.max(hgt, ry + 12 + 20 * r()); taken.push([A, slab ? 6 : 0]); n++; const stone = n % 6 === 0; solid('red', A, y - 0.3, hgt, stone ? EMBER : RED); if (slab) { const u = mix(ry + 8, hgt - 6, r()); if (u > y + 12 && u < hgt - 4) solid('red', W, u, u + 3.2, stone ? RED : EMBER); }
      for (let k = 0; k < 4; k++) { const a = A[k], b = A[(k + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, m = 1 + ((r() * 3) | 0), at_ = (u, h) => [mix(a[0], b[0], u / l) + nx * 0.12, h, mix(a[1], b[1], u / l) + nz * 0.12]; // strokes: one to three on a side, up or across, and one in ten nearly white
        for (let i = 0; i < m; i++) { const len = Math.min(4 + 14 * r(), l - 6), up = r() < 0.6, u = 3 + r() * (l - 6 - (up ? 0 : len)), base = near < 60 ? Math.max(y + 3, ry - 4) : y + 6, h = mix(base, hgt - (up ? len : 0) - 3, r() * (near < 60 ? 0.7 : 1)), col = r() < 0.1 ? CREAM : c; if (len < 3 || h < y + 1) continue; line('red', at_(u, h), up ? at_(u, h + len) : at_(u + len, h), 0.35, col, 1.25); } }
    }
    for (const k of [-1, 1]) for (let s = at.r1.s0 - 40, g = 0; s < at.re.s1; s += g) { g = 6 + 13 * r() ** 1.35; const o = road(s), x = o.wr + 2.5 + 3.5 * r(), h = 0.8 + 2.7 * r(), q = spot(o, k * x), A = cut(q[0], q[2], 0.45, 1.4 + r(), 0, o.h); if (taken.some(([B]) => off(B, q[0], q[2]) < 1.5)) continue; solid('red', A, Math.min(y, q[1]), q[1] + h, r() < 0.2 ? EMBER : RED, { kind: 'rush' }); if (r() < 0.3) { const e = spot(o, k * (x - 0.26), 0, -0.8); line('red', [e[0], e[1] + h * 0.35, e[2]], [e[0], e[1] + h, e[2]], 0.09, c, 0.7); } }
  }

  yield;
  // ---------------------------------------------------------------- 6. the black floor: a lake of glass with a lit rim, round lamps along it all the same distance apart, and nothing on it
  {
    const P = shore(), c = LIGHT.floor, near = (x, z) => { const A = [[x - 0.5, z - 0.5], [x + 0.5, z - 0.5], [x + 0.5, z + 0.5], [x - 0.5, z + 0.5]]; return room(A)[0]; }; parts.floor.floors.push({ poly: P, y: LAKE.y, place: 5 }); sides('floor', at.f1.s0 + 60, at.f1.s1, () => LAKE.y, GLASS);
    for (let k = 0; k < 8; k++) { const a = P[k], b = P[(k + 1) % 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 4), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out = [-u[1], u[0]], p = (i, y, o = 0) => [mix(a[0], b[0], i / n) + out[0] * o, y, mix(a[1], b[1], i / n) + out[1] * o]; let from = -1;
      const close = (to) => { if (from < 0) return; const y = LAKE.y; quad('floor', p(to, y - 3), p(from, y - 3), p(from, y + 1.2), p(to, y + 1.2), GLASS); quad('floor', p(from, y - 3, 0.6), p(to, y - 3, 0.6), p(to, y + 1.2, 0.6), p(from, y + 1.2, 0.6), GLASS); quad('floor', p(from, y + 1.2), p(from, y + 1.2, 0.6), p(to, y + 1.2, 0.6), p(to, y + 1.2), GLASS); line('floor', p(from, y + 1.24, 0.1), p(to, y + 1.24, 0.1), 0.3, c, 1.35); from = -1; };
      for (let i = 0; i <= n; i++) { const q = p(i, 0), ok = near(q[0], q[2]) > 2.2; if (ok && from < 0) from = i; if (!ok) close(i - 1); } close(n); const m = Math.round(l / 24); for (let i = 0; i < m; i++) { const j = ((i + 0.5) / m) * n, q = p(j, LAKE.y + 2.6, 0.3); if (near(q[0], q[2]) > 3) parts.floor.lamps.push([q[0], q[1], q[2], 5, WHITE]); } }
  }

  yield;
  // ---------------------------------------------------------------- 7. the hall: pointed ribs one behind the other, and light that falls between them
  const drops = [];
  {
    const r = dice(19), c = LIGHT.hall, N = 52, first = at.hall.s0 + 7, F = 0.5, prof = [...Array(9).keys()].map((i) => { const u = 1 - (1 - i / 8) ** 1.25; return [1 - u, (1 - (1 - u) ** 1.35) ** 0.62]; }); let s = first;
    parts.hall.floors.push({ road: [4716, first + (N - 1) * 12], a: 0, b: 66, place: 6 }); sides('hall', at.hall.s0 - 40, at.old.s0, (x, z) => { const o = nearestY(main, x, z); return o - F; }, GLASS);
    for (let i = 0; i < N; i++, s = first + i * 12) {
      const o = road(s), t = i / (N - 1), a = 52 + 14 * Math.sin(Math.PI * t), h = 46 + 10 * Math.sin(Math.PI * t), T = 0.7; let was = null;
      for (const k of [-1, 1]) { was = null; for (const [u, v] of prof) { const x = k * a * u, y = h * v - F, now = [x, y]; if (was) { const dx = now[0] - was[0], dy = now[1] - was[1], l = Math.hypot(dx, dy), nx = (-dy / l) * T, ny = (dx / l) * T, p = (q, e, f) => { const g = spot(o, q[0] + nx * e, 0, f); return [g[0], o.y + q[1] + ny * e, g[2]]; }, out = k < 0 ? 1 : -1, B = (e, f) => [p(was, e, f), p(now, e, f)];
          const [ia, ib] = B(-out, -T), [ja, jb] = B(-out, T), [oa, ob] = B(out, -T), [qa, qb] = B(out, T); for (const q of [[ja, jb, ib, ia], [oa, ob, qb, qa], [ia, ib, ob, oa], [qa, qb, jb, ja]]) quad('hall', ...(k < 0 ? q : [q[1], q[0], q[3], q[2]]), CONCRETE, { kind: 'rib' }); const [la, lb] = B(-out * 1.05, -T * 1.02); line('hall', la, lb, 0.26, c, 1.3); } was = now; } }
      for (const k of [-1, 1]) { const q = spot(o, k * (o.wr + 4.5), 0); solid('hall', cut(q[0], q[2], 1.2, 1.2, 0, o.h), q[1] - F, q[1] + 18, GLASS, { kind: 'rush' }); const e = spot(o, k * (o.wr + 4.5), 0, -0.63); line('hall', [e[0], e[1] - F, e[2]], [e[0], e[1] + 18, e[2]], 0.08, c, 0.3); }
      if (i < N - 1) for (let j = 0; j < 6; j++) { const f = road(s + 2 + 8 * r()), k = j % 2 ? 1 : -1, x = k * (f.wr + 7 + (a - f.wr - 12) * r() ** 1.2), top = h * (1 - (Math.abs(x) / a) ** 1.35) ** 0.62 - 1.5, g = spot(f, x); drops.push([[g[0], f.y + Math.min(top, 40), g[2]], [g[0], f.y - F, g[2]], r()]); }
    }
  }
  const beads = []; for (let i = 0; i < 24; i++) { const s = mix(4716, 5280, i / 23), x = 4.6 * Math.sin((i / 23) * Math.PI * 3.2); beads.push({ s, x }); const o = road(s); line('hall', spot(o, x, 0.5), spot(o, x, 1.7), 0.16, WHITE, 1.6); } // one soft curve of larger drops over the road, to be taken

  yield;
  // ---------------------------------------------------------------- 8. the old plain: squares, right angles, nothing else
  {
    const r = dice(1982), c = LIGHT.old, B = OLD.cell, y = OLD.y, W = OLD.x, midZ = (OLD.z0 + OLD.z1) / 2, set = [], open = (A) => set.every((q) => Math.abs(q[0] - A[0]) > 41 || Math.abs(q[1] - A[1]) > 41), put = (x, z, h) => { const A = cut(x, z, B, B, 0), top = y + h; set.push([x, z]); solid('old', A, y - 0.3, top, BLUE); run('old', A.map(([u, v]) => [u, top + 0.05, v]), 0.4, c, 1.2, true); for (const v of A) line('old', [v[0], y, v[1]], [v[0], top, v[1]], 0.4, c, 1.2); };
    parts.old.floors.push({ poly: cut(0, midZ, W * 2, OLD.z1 - OLD.z0, 0), y, place: 7 }); const E = cut(0, midZ, W * 2, OLD.z1 - OLD.z0, 0); for (let i = 0; i < 4; i++) { const a = E[i], b = E[(i + 1) % 4]; quad('old', [a[0], y - 40, a[1]], [b[0], y - 40, b[1]], [b[0], y, b[1]], [a[0], y, a[1]], BLUE); line('old', [a[0], y + 0.05, a[1]], [b[0], y + 0.05, b[1]], 0.5, c, 1); }
    sides('old', at.old.s0, at.axis0.s0 - 145, ground, BLUE, 0.7);
    // ten of them close to the road, two on every straight, left and right in turn
    let n = 0; for (const [id, u] of [['old', 0.35], ['old', 0.9], ['oa', 0.3], ['oa', 0.72], ['ob', 0.25], ['ob', 0.74], ['oc', 0.14], ['oc', 0.34], ['oc', 0.54], ['oc', 0.66]]) for (const k of n % 2 ? [1, -1] : [-1, 1]) { const o = road(mix(at[id].s0, at[id].s1, u)), q = spot(o, k * (o.wr + 12 + B / 2)), A = cut(q[0], q[2], B, B, 0); if (room(A)[0] < 11.5 || !open([q[0], q[2]]) || q[2] < OLD.z0 + 21 || q[2] > OLD.z1 - 21 || Math.abs(q[0]) > W - 20) continue; put(q[0], q[2], [16, 8, 24, 8, 16][n % 5]); n++; break; }
    const cells = []; for (let i = 0; i < 21; i++) for (let j = 0; j < 13; j++) cells.push([-W + B / 2 + i * B, OLD.z0 + B / 2 + j * B, r()]); for (const [x, z] of cells.sort((a, b) => a[2] - b[2])) { if (set.length >= 34) break; if (room(cut(x, z, B, B, 0))[0] < 30 || !open([x, z])) continue; put(x, z, [8, 16, 24, 40][(r() * 4) | 0]); }
    for (let s = at.old.s0 + 10; s < at.axis0.s0; s += 20) { const o = road(s); if (Math.abs(o.k) > 0.004 || (s > at.o1.s0 - 8 && s < at.o1.s1 + 8) || o.z < OLD.z0 + 3) continue; for (const k of [-1, 1]) { const q = spot(o, k * (o.wr + 5)), A = cut(q[0], q[2], 2, 2, 0); if (room(A)[0] < 3.5) continue; solid('old', A, Math.min(ground(q[0], q[2]), q[1]) - 0.1, q[1] + 1.6, BLUE, { kind: 'rush' }); run('old', A.map(([u, v]) => [u, q[1] + 1.65, v]), 0.09, c, 0.8, true); } }
    // the slab outside each right angle: old.js draws these three, slab.js says when they are white and how large they are
    for (const q of corners().filter((v) => M.SNAPS.some((w) => Math.abs(w.s - v.s) < 1))) { const t = q.w + 1 + SLAB.behind + 0.6, f = q.fa, w = q.w + 1, mx = q.P[0] + f[0] * t, mz = q.P[1] + f[1] * t; solid('old', [[-w, -0.6], [w, -0.6], [w, 0.6], [-w, 0.6]].map(([a, b]) => [mx - f[1] * a + f[0] * b, mz + f[0] * a + f[1] * b]), y - 0.3, road(q.s).y + SLAB.high, BLUE, { kind: 'rush' }); }
  }
  return { parts, sliders, beads, drops, wall: { s: wall, ...W0 }, ground };

  function nearest(A, x, z) { let b = 0, m = 1e18; A.forEach((v, i) => { const d = (v[0] - x) ** 2 + (v[1] - z) ** 2; if (d < m) { m = d; b = i; } }); return b; }
  /** the corners from a to b, the shorter way round */
  function path(A, a, b) { const n = A.length, f = (((b - a) % n) + n) % n, k = f <= n - f ? 1 : -1, P = [A[a]]; for (let i = a; i !== b;) { i = (i + k + n) % n; P.push(A[i]); } return P; }
  function nearestY(p, x, z) { let m = 1e18, y = 0; const i0 = Math.floor(4600 / p.ds), i1 = Math.ceil(5400 / p.ds); for (let i = i0; i < i1; i++) { const d = (p.X[i] - x) ** 2 + (p.Z[i] - z) ** 2; if (d < m) { m = d; y = p.Y[i]; } } return y; }
}
