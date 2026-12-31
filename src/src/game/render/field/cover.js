// The cloth over the white machine in the lobby: dark, heavy and matt. It lies on what is highest and hangs to the floor in a few deep folds; you guess a long low back, two round ends, the hump of the glass, and no more.
//   const c = cover({ low })  c.group (origin on the floor between the wheels, y up, the nose at -z) · c.line(0..1) the light under its hem, .1 while it waits, 1 just before it falls
//   c.fall(0..1) in 1.6 s, evenly, from the first to the last (the pull has its own beginning and end) it is drawn off over the tail, and stays behind the machine as flat silk. While it leaves, the light under the hem goes to the floor
//   under the machine and stays there, as strong as line() says: line(0) puts that out too · c.update(dt) the light breathes · c.dispose()
// It is a real cloth, but only once: while it is built it is cut to the machine like a tailor would, hung over its outline in threads, and then somebody pulls at its back edge. What it does is kept as a row of pictures (points and the ways
// they look) and from then on the card alone goes from one to the next. No thread is worked out while anybody looks.
// Its threads run like those of a spider: from the middle line of the back outwards and down (spokes), and round it (rings). So it has no corners, where a square cloth would crumple, and its folds hang along the spokes.
// Reads: lib.js, stuff.js. The outline (HULL) was measured on bikes/vektor-white.js: if that machine changes its shape, measure it again.
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { free } from './stuff.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, bell = (x) => Math.exp(-x * x);
// half its width in centimetres (one letter, base 36), a step of 5 cm: from left to right nose to tail (z -1.3 .. 1.3), from above downwards y 1.0 .. 0.35. A dot: nothing there. Every width holds for all that is below it, for cloth never goes under anything
const HULL = '.....................................................|.................bccddeeeeedddca.....................|.............acdeefghhhhhhhhhhgggffeec9...877........|...........cdefghiijkkkkkllllkkkkkkklllkgggf8........|.........cdeghijkllmmnnnnoooooooooppponkhggg8........|.......bdfghjklmmnooppqqqqrrrrrrrrrqponkhgggb8873....|......cefhijkmnnoqqqrssstttttttttsrqponkjjihg88887...|.....stttttsnopqrrsttuuvvvvwwvuttsrqponmmlllkc88887..|...rtttttttttrrstuuvvwwxxxxwwvuttsrqponmmmllkc888885.|..qttttuuuttttsuvvwxxyyyyxxwwvuttsrqponmmmllkc888888.|..tttuuuuuuuttsuwxyzzzyyyxxwwvuttsrqponmmmllkc8888881|.rttuuuuuuuuutsuwxzzzzyyyxxwwvuttsrqponmmmllkc8888885|.sttuuuuuuuuutsuwxzzzzyyyxxwwvuttsrqponmmmllkc8888886|.tttuuuuuuuuutsuwxzzzzyyyxxwwvuttsrqponmmmllkc8888886'.split('|');
const D = 0.05, NZ = 69, NY = 29, ZA = -1.7; // the same as a field with room round it: how wide the machine is at (y, z), below zero = that far from its outline
function outline() {
  const W = new Float64Array(NZ * NY), at = (i, j) => { const r = HULL[Math.max(0, HULL.length - (j - 6))], c = j > 20 ? '.' : (r || HULL[HULL.length - 1])[i - 8] ?? '.'; return c === '.' ? -1 : parseInt(c, 36) / 100; }, on = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NZ; i++) { const w = (W[j * NZ + i] = at(i, j)); if (w >= 0) on.push([i, j]); }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NZ; i++) if (W[j * NZ + i] < 0) { let d = 1e9; for (const [a, b] of on) d = Math.min(d, (a - i) ** 2 + (b - j) ** 2); W[j * NZ + i] = 0.02 - Math.sqrt(d) * D * 1.4; }
  const S = W.slice(); for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NZ - 1; i++) { let s = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) s += S[(j + b) * NZ + i + a] * (2 - Math.abs(a)) * (2 - Math.abs(b)); W[j * NZ + i] = Math.max(S[j * NZ + i], s / 16); } // its corners a little rounder, never smaller
  return W;
}

// the folds, by hand: [where along the hem, 0 = left of the middle, going over the nose to the right and back over the tail, in turns] , how far out, half how wide (m), from how far up it begins (0 the back .. 1 the hem), how far it slants (m)
const FOLDS = [[0.02, 0.17, 0.13, 0.12, 0.22], [0.075, 0.07, 0.06, 0.6, 0.05], [0.135, 0.18, 0.11, 0.10, -0.24], [0.205, 0.07, 0.08, 0.5, -0.06], [0.262, 0.07, 0.13, 0.45, 0.0], [0.325, 0.14, 0.10, 0.2, 0.16], [0.375, 0.05, 0.05, 0.66, 0.03],
  [0.43, 0.19, 0.13, 0.08, 0.26], [0.505, 0.08, 0.07, 0.5, -0.04], [0.555, 0.16, 0.10, 0.2, -0.22], [0.64, 0.17, 0.11, 0.1, -0.2], [0.695, 0.06, 0.06, 0.6, 0], [0.755, 0.10, 0.14, 0.35, 0.02], [0.825, 0.07, 0.07, 0.55, 0.08], [0.88, 0.18, 0.11, 0.1, 0.24], [0.945, 0.08, 0.07, 0.55, -0.05]];
const WHEELS = [[-0.9, 0.34, 0.35], [0.9, 0.39, 0.39]]; // where it lies tight over them and a round edge shows through: z, y, radius
const SPINE = 0.7, SIDE = 20, END = 29, A = 2 * (SIDE + END), K = 16; // the middle line runs from -SPINE to SPINE; so many spokes along a side and round an end, and so many rings
const TIME = 1.6, FRAMES = 25, COLS = 5; // so long it falls, so many pictures of it, laid side by side in one sheet

/** one more point for a line stretched over all the points before it: those that lie below it are left out */
const over = (L, q) => { while (L.length > 1) { const a = L[L.length - 2], b = L[L.length - 1]; if ((b[1] - a[1]) * (q[0] - a[0]) > (q[1] - a[1]) * (b[0] - a[0])) break; L.pop(); } L.push(q); };
// how it lies on the floor in the end, long folds across the way it slid: [where along it, 0 = its middle, below that the side of the machine (m), how high, half how wide, how far it winds, how often, from where, how askew]
const HEAPS = [[-1.60, 0.10, 0.11, 0.07, 3.1, 0.4, 0.10], [-1.22, 0.16, 0.12, 0.10, 2.2, 2.2, -0.16], [-0.80, 0.09, 0.09, 0.13, 2.6, 4.0, 0.20], [-0.22, 0.14, 0.14, 0.18, 1.9, 5.2, -0.32], [0.62, 0.08, 0.12, 0.20, 1.7, 1.1, 0.36], [1.35, 0.06, 0.13, 0.16, 2.1, 3.0, -0.25]];
/** how high the cloth stands off the floor at the place (x, z) of the piece laid flat. wide: a coarse cloth can only make wide folds */
const heap = (x, z, wide) => { let y = 0; for (const [at, up, w, wind, often, from, askew] of HEAPS) { const d = (z - at - askew * x - wind * Math.sin(x * often + from)) / (w * wide); y += up * (0.55 + 0.45 * Math.sin(x * often * 0.8 + from * 3)) * bell(d > 0 ? d * 1.25 : d * 0.9); } return y; };
/** the cloth of threads. Gives back the pictures, each a list of A * K points, and what keeps a point out of the machine */
function* weave(gap) {
  const W = outline(), wide = (y, z) => { const i = clamp((z - ZA) / D, 0, NZ - 1.001), j = clamp(y / D, 0, NY - 1.001), a = i | 0, b = j | 0, u = i - a, v = j - b, k = b * NZ + a; return (W[k] * (1 - u) + W[k + 1] * u) * (1 - v) + (W[k + NZ] * (1 - u) + W[k + NZ + 1] * u) * v; };
  const N = A * K, id = (k, j) => k * A + ((j + A) % A), P = new Float64Array(N * 3), Q = new Float64Array(N * 3), T = new Float64Array(N * 3), F = new Float64Array(N * 3), hem = new Float64Array(A), out = [], same = new Int32Array(N);
  // ---- which way every spoke goes, and where it begins: up the left side, round the nose, down the right, round the tail
  const O = [], DIR = []; for (let j = 0; j < A; j++) { let s = j, o, a; if (s < SIDE) { o = SPINE - (2 * SPINE * s) / SIDE; a = Math.PI; } else if ((s -= SIDE) < END) { o = -SPINE; a = Math.PI + (Math.PI * s) / END; } else if ((s -= END) < SIDE) { o = -SPINE + (2 * SPINE * s) / SIDE; a = 0; } else { s -= SIDE; o = SPINE; a = (Math.PI * s) / END; } O.push(o); DIR.push([Math.cos(a), Math.sin(a)]); }
  // ---- the cut: a tent stretched over the machine without a single fold. Along every spoke the tightest line over whatever stands there, down to a hand above the floor, more here and less there
  const top = []; yield; for (let i = 0; i < 26; i++) { if (i % 3 === 2) yield; const R = [], E = []; for (let q = 0; q < 151; q++) { const z = q * 0.02 - 1.5; let y = 1.12; while (y > 0 && wide(y, z) < i * 0.02) y -= 0.01; R.push([q, y]); } // it hangs taut from one high place to the next and does not dip between them
    for (const q of R) { if (q[1] <= 0.3) continue; over(E, q); } for (let e = 0; e + 1 < E.length; e++) for (let q = E[e][0]; q < E[e + 1][0]; q++) R[q][1] = Math.max(R[q][1], mix(E[e][1], E[e + 1][1], (q - E[e][0]) / (E[e + 1][0] - E[e][0]))); top.push(R.map((q) => q[1])); }
  const high = (x, z) => { const i = Math.abs(x) / 0.02, q = clamp((z + 1.5) / 0.02, 0, 149.99), a = Math.min(i | 0, 24), b = q | 0; return i > 25 ? 0 : mix(mix(top[a][b], top[a][b + 1], q - b), mix(top[a + 1][b], top[a + 1][b + 1], q - b), i - a); };
  for (let j = 0; j < A; j++) {
    const [dx, dz] = DIR[j], L = [], t = (j / A) * Math.PI * 2; hem[j] = 0.024 + 0.010 * Math.sin(t * 3 + 1) + 0.008 * Math.sin(t * 7 + 4); let end = 0;
    for (let r = 0; r < 1; r += 0.02) { const y = high(dx * r, O[j] + dz * r); if (y <= 0.02) break; end = r; over(L, [r, y + gap]); }
    let foot = 0.3; while (foot < 1 && Math.abs((dx * foot) / 0.46) ** 2.7 + Math.abs((O[j] + dz * foot) / 1.42) ** 2.7 < 1) foot += 0.005; foot = Math.max(foot, end + gap + 0.03); L.push([mix(end + gap + 0.01, foot, 0.25), Math.min(0.40, L[L.length - 1][1] - 0.02)], [foot, hem[j]]); /* its hem goes round everything in one easy curve */ const l = [0]; for (let i = 1; i < L.length; i++) l.push(l[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    for (let k = 0, i = 0; k < K; k++) { const s = (k / (K - 1)) * l[l.length - 1]; while (i < L.length - 2 && l[i + 1] < s) i++; const u = clamp((s - l[i]) / Math.max(1e-6, l[i + 1] - l[i]), 0, 1), r = mix(L[i][0], L[i + 1][0], u); T.set([dx * r, mix(L[i][1], L[i + 1][1], u), O[j] + dz * r], id(k, j) * 3); }
  }
  for (let s = 0; s < 3; s++) { const S = T.slice(); for (let k = 1; k < K; k++) for (let j = 0; j < A; j++) for (let c = 0; c < 3; c++) T[id(k, j) * 3 + c] = (S[id(k, j - 1) * 3 + c] + 2 * S[id(k, j) * 3 + c] + S[id(k, j + 1) * 3 + c]) / 4; }
  /** small creases out of it, times over: every point goes half way to the middle of its neighbours */
  const calm = (R, times) => { for (let s = 0; s < times; s++) { const S = R.slice(); for (let k = 1; k < K; k++) for (let j = 0; j < A; j++) for (let c = 0; c < 3; c++) { const o = id(k, j) * 3 + c, round = S[id(k, j - 1) * 3 + c] + S[id(k, j + 1) * 3 + c]; R[o] = k < K - 1 ? S[o] / 2 + (round + S[id(k - 1, j) * 3 + c] + S[id(k + 1, j) * 3 + c]) / 8 : S[o] * 0.7 + round * 0.15; } } };
  calm(T, 5);
  // the first ring is the middle line itself: the two sides share its points, and all the spokes of an end the last of them
  for (let j = 0; j < A; j++) { let to = j; if (j >= SIDE && j < SIDE + END) to = SIDE; else if (j >= SIDE + END) to = j >= SIDE * 2 + END ? 0 : SIDE - (j - SIDE - END); same[j] = to; } for (let k = A; k < N; k++) same[k] = k;
  for (let j = 0; j < A; j++) for (let c = 0; c < 3; c++) T[j * 3 + c] = T[same[j] * 3 + c];
  // ---- sewn in: the folds. Each goes out from the tent and slants away from the high places; between them the cloth is drawn in a little
  const arc = [0]; for (let j = 1; j <= A; j++) { const a = id(K - 1, j - 1) * 3, b = id(K - 1, j) * 3; arc.push(arc[j - 1] + Math.hypot(T[a] - T[b], T[a + 2] - T[b + 2])); } const ROUND = arc[A];
  P.set(T); for (let k = 1; k < K; k++) for (let j = 0; j < A; j++) { const s = k / (K - 1), o = id(k, j) * 3; let d = 0; for (const [at, far, w, from, slant] of FOLDS) { let x = arc[j] - at * ROUND - slant * (1 - s) * -1; x -= Math.round(x / ROUND) * ROUND; const up = ease((s - from) / (1 - from)); if (up > 0) d += far * up * bell(x / (w * (0.7 + 0.45 * s))); } let disc = 0; for (const [z, y, r] of WHEELS) disc = Math.max(disc, ease((r + 0.05 - Math.hypot(T[o + 2] - z, T[o + 1] - y)) / 0.11) * ease(Math.abs(DIR[j][0]) * 2 - 0.6)); d = mix(d - 0.022 * ease((s - 0.4) / 0.6), 0.045 + d * 0.45, disc); P[o] += DIR[j][0] * d; P[o + 2] += DIR[j][1] * d; }
  for (let k = 0; k < K; k++) for (let j = 0; j < A; j++) { const r = (k / (K - 1)) * 1.28, o = id(k, j) * 3; F[o] = DIR[j][0] * r; F[o + 2] = O[j] + DIR[j][1] * r; } // and the piece it would be if it lay flat
  // ---- the threads: how long each is as it hangs, and how long it will be when it may lie flat
  const I = [], J = [], L = [], E = [], S = [], far = (R, a, b) => Math.hypot(R[a * 3] - R[b * 3], R[a * 3 + 1] - R[b * 3 + 1], R[a * 3 + 2] - R[b * 3 + 2]), tie = (a, b, s) => { a = same[a]; b = same[b]; if (a === b) return; const l = far(P, a, b); if (l < 1e-5) return; I.push(a); J.push(b); L.push(l); E.push(mix(far(T, a, b), Math.max(far(F, a, b), far(T, a, b) * 0.9), 0.75)); S.push(s); };
  for (let k = 0; k < K; k++) for (let j = 0; j < A; j++) { if (k + 1 < K) { tie(id(k, j), id(k + 1, j), 1); tie(id(k, j), id(k + 1, j + 1), 0.25); tie(id(k, j + 1), id(k + 1, j), 0.25); } if (k || j < SIDE) tie(id(k, j), id(k, j + 1), 1); if (k + 2 < K) tie(id(k, j), id(k + 2, j), 0.1); if (k > 1) tie(id(k, j), id(k, j + 2), 0.15); if (k > 3) tie(id(k, j), id(k, j + 4), 0.12); }
  const C = I.length, hold = new Uint8Array(N), way = new Float64Array(N), scale = new Float64Array(A).fill(1);
  /** out of the machine again, by the shortest way. grip: how much of its sliding it loses there */
  const lay = (o, off, grip, R) => { const y = R[o + 1], z = R[o + 2]; if (z < -1.6 || z > 1.6 || y > 1.3) return; const x = R[o], w = wide(y, z), ax = Math.abs(x); if (ax - w > off * 8) return; const wy = (wide(y + 0.02, z) - wide(y - 0.02, z)) / 0.04, wz = (wide(y, z + 0.02) - wide(y, z - 0.02)) / 0.04, l = Math.sqrt(1 + wy * wy + wz * wz), d = off - (ax - w) / l; if (d <= 0) return;
    const nx = (x < 0 ? -1 : 1) / l, ny = -wy / l, nz = -wz / l; R[o] += nx * d; R[o + 1] += ny * d; R[o + 2] += nz * d; if (!grip) return; const vx = R[o] - Q[o], vy = R[o + 1] - Q[o + 1], vz = R[o + 2] - Q[o + 2], vn = vx * nx + vy * ny + vz * nz, tx = vx - nx * vn, ty = vy - ny * vn, tz = vz - nz * vn, t = Math.min(1, (grip * d) / (Math.sqrt(tx * tx + ty * ty + tz * tz) || 1e-6)); R[o] -= tx * t; R[o + 1] -= ty * t; R[o + 2] -= tz * t; };
  const step = (h, { drag, lift = drag, grip, floor, heavy = 1, limp = 0, tail = null, firm = 1 }) => {
    const e = Math.exp(-drag * h), rise = Math.exp(-lift * h), g = 9.81 * h * h;
    for (let k = 0, o = 0; k < N; k++, o += 3) { if (same[k] !== k) continue; if (hold[k]) { Q[o] = P[o]; Q[o + 1] = P[o + 1]; Q[o + 2] = P[o + 2]; tail(k, o); continue; } for (let c = 0; c < 3; c++) { const d = P[o + c] - Q[o + c], v = d * (c === 1 && d > 0 ? rise : e); Q[o + c] = P[o + c]; P[o + c] += v; } P[o + 1] -= g * heavy; }
    for (let again = 0; again < firm; again++) for (let c = 0; c < C; c++) { if (again && S[c] < 1) continue; const p = I[c], q = J[c], a = p * 3, b = q * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, wa = hold[p] ? 0 : 1, wb = hold[q] ? 0 : 1, w = wa + wb; if (!w) continue; const f = ((S[c] < 0.2 ? S[c] * (1 - limp) : S[c]) * (d - L[c])) / d / w; P[a] += x * f * wa; P[a + 1] += y * f * wa; P[a + 2] += z * f * wa; P[b] -= x * f * wb; P[b + 1] -= y * f * wb; P[b + 2] -= z * f * wb; }
    for (let k = 0, o = 0; k < N; k++, o += 3) { if (same[k] !== k) continue; lay(o, gap, grip, P); if (P[o + 1] < 0.01) { const t = Math.min(1, (floor * (0.01 - P[o + 1])) / (Math.hypot(P[o] - Q[o], P[o + 2] - Q[o + 2]) || 1e-6)); P[o + 1] = 0.01; if (!hold[k]) { P[o] -= (P[o] - Q[o]) * t; P[o + 2] -= (P[o + 2] - Q[o + 2]) * t; } } }
  }, keep = (up = 0) => { for (let j = 0; j < A; j++) for (let c = 0; c < 3; c++) P[j * 3 + c] = P[same[j] * 3 + c]; const R = P.slice(); if (out.length) calm(R, 2 + Math.round(2 * up)); out.push(R); };
  // ---- let hang, until it is still. Threads give a little under the weight: whatever sinks below its cut is taken up again, spoke by spoke
  const spoke = []; for (let c = 0; c < C; c++) if (S[c] === 1 && J[c] === I[c] + A) spoke.push(c); const flat = F.slice(); Q.set(P); F.set(P);
  for (let s = 0; s < 110; s++) { if (s % 6 === 5) yield; step(1 / 240, { drag: 6, grip: 0.4, floor: 0.2 }); if (s > 10) for (const c of spoke) { const j = I[c] % A, d = clamp(hem[j] - P[id(K - 1, j) * 3 + 1], -0.02, 0.02); L[c] *= 1 - d * 0.02; } }
  for (let o = 0; o < N * 3; o++) P[o] = P[o] - F[o]; calm(P, 6); for (let o = 0; o < N * 3; o++) P[o] = F[o] + P[o] * 0.45; for (let o = 0; o < N * 3; o += 3) lay(o, gap, 0, P); // its weight softens the cut, no more
  Q.set(P); keep();
  // ---- and pulled: a wide stretch of the back edge goes, its middle a little behind the rest, everything else has to follow
  const per = 24, h = TIME / (FRAMES - 1) / per, from = P.slice(), go = (t) => 3.3 * (t < 0.86 ? (t / 0.86) ** 2 * (1.9 - 0.9 * (t / 0.86)) : 1), L0 = Float64Array.from(L); let now = 0;
  for (let j = 0; j < A; j++) { const a = Math.atan2(DIR[j][0], DIR[j][1]), k = id(K - 1, j); if (DIR[j][1] > 0.35) { hold[k] = 1; way[k] = 1 - 0.09 * bell(a / 0.5); } }
  const tail = (k, o) => { const s = go(now) * way[k], w = ease(s / 1.6); P[o] = from[o] * (1 + 1.1 * w); P[o + 1] = from[o + 1] * (1 - w) + 0.012 * w + 0.10 * bell((s - 0.5) / 0.45) * (1 - w * 0.5); P[o + 2] = from[o + 2] + s; };
  for (let f = 1; f < FRAMES; f++) { for (let s = 0; s < per; s++) { if (s % 4 === 3) yield; now = (f - 1 + (s + 1) / per) / (FRAMES - 1); const u = ease((now - 0.35) / 0.45); if (s % 8 === 0) for (let c = 0; c < C; c++) L[c] = mix(L0[c], E[c], u); /* what was sewn to the machine gives way, or it could never lie flat */ step(h, { drag: now > 0.86 ? 4 : 2, lift: 14, grip: 0.05, floor: 0.4, heavy: 2.5 + 2 * u, limp: u, firm: 3, tail }); } keep(ease((now - 0.42) / 0.45)); }
  return { out, lay, flat };
}

/** twice as fine, on a curve through the old points: round the rings, that close, and along the spokes, that end */
function finer(P) {
  const a = A * 2, k = K * 2 - 1, R = new Float64Array(a * k * 3), p = (i, j, c) => P[(i * A + ((j + A) % A)) * 3 + c], r = (i, j, c) => R[(i * a + j) * 3 + c];
  for (let i = 0; i < K; i++) for (let j = 0; j < a; j++) for (let c = 0; c < 3; c++) { const h = j >> 1; R[(i * 2 * a + j) * 3 + c] = j % 2 === 0 ? p(i, h, c) : (9 * (p(i, h, c) + p(i, h + 1, c)) - p(i, h - 1, c) - p(i, h + 2, c)) / 16; }
  for (let i = 1; i < k; i += 2) for (let j = 0; j < a; j++) for (let c = 0; c < 3; c++) R[(i * a + j) * 3 + c] = i === 1 ? (3 * r(0, j, c) + 6 * r(2, j, c) - r(4, j, c)) / 8 : i === k - 2 ? (3 * r(k - 1, j, c) + 6 * r(k - 3, j, c) - r(k - 5, j, c)) / 8 : (9 * (r(i - 1, j, c) + r(i + 1, j, c)) - r(i - 3, j, c) - r(i + 3, j, c)) / 16;
  return R;
}

/** the pictures on two sheets for the card: where every point is, which way it looks and how deep in a fold it lies */
function* sheets(low) {
  const { out, lay, flat } = yield* weave(low ? 0.05 : 0.042 /* how far it keeps off the machine: wider squares cut corners */), a = low ? A : A * 2, k = low ? K : K * 2 - 1, n = a * k, w = a * COLS, h = k * Math.ceil(FRAMES / COLS), spot = new Float32Array(w * h * 4), look = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat, at = (i, j) => clamp(i, 0, k - 1) * a + ((j + a) % a), ix = [], edge = []; let first;
  // which points of the first ring are one and the same, and the triangles: those that would have no width are left out
  const m = low ? 1 : 2, one = (j) => (j >= SIDE * m && j <= (SIDE + END) * m ? SIDE * m : j > (SIDE * 2 + END) * m || j === 0 ? 0 : j > (SIDE + END) * m ? (SIDE * 2 + END) * m - j : j), id = (i, j) => (i ? at(i, j) : one((j + a) % a));
  for (let i = 0; i + 1 < k; i++) for (let j = 0; j < a; j++) { const p = id(i, j), q = id(i, j + 1), r = id(i + 1, j + 1), s = id(i + 1, j), odd = (i + j) % 2; for (const t of odd ? [[p, s, q], [q, s, r]] : [[p, s, r], [p, r, q]]) if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) ix.push(t[0], t[2], t[1]); }
  const lie = low ? flat : finer(flat), rise = Float64Array.from({ length: n }, (_, o) => heap(lie[o * 3], lie[o * 3 + 2], low ? 1.5 : 1.1) * (0.12 + 0.88 * ease((1 - Math.floor(o / a) / (k - 1)) * 3.5))), N = new Float64Array(n * 3), M = new Float64Array(n * 3), dip = new Float64Array(n), soft = new Float64Array(n), r = low ? 1 : 2;
  for (const [f, S] of out.entries()) { yield;
    const P = low ? S : finer(S), t = f / (FRAMES - 1), up = ease((t - 0.45) / 0.5), sink = 1 - 0.65 * ease((t - 0.62) / 0.38) /* the air goes out from under it */; if (up) for (let o = 0; o < n; o++) { const y = P[o * 3 + 1], g = up * rise[o] * Math.exp(-Math.max(0, y - 0.03) / 0.10) * ease((P[o * 3 + 2] - 1.3) / 0.3); P[o * 3 + 1] = mix(y, y * sink, ease((P[o * 3 + 2] - 1.3) / 0.3)) + g + 0.012 * up * ease(0.5 - lie[o * 3] * 2.5) /* one half lies on the other */; P[o * 3] *= 1 - 0.6 * g; } for (let o = 0; o < P.length; o += 3) { lay(o, low ? 0.046 : 0.038, 0, P); P[o + 1] = Math.max(P[o + 1], 0.006); } first ||= P; N.fill(0);
    for (let t = 0; t < ix.length; t += 3) { const p = ix[t] * 3, q = ix[t + 1] * 3, r = ix[t + 2] * 3, ux = P[q] - P[p], uy = P[q + 1] - P[p + 1], uz = P[q + 2] - P[p + 2], vx = P[r] - P[p], vy = P[r + 1] - P[p + 1], vz = P[r + 2] - P[p + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const o of [p, q, r]) { N[o] += x; N[o + 1] += y; N[o + 2] += z; } }
    const unit = (V, o) => { const l = Math.sqrt(V[o] ** 2 + V[o + 1] ** 2 + V[o + 2] ** 2); if (l < 1e-12) { V[o] = V[o + 2] = 0; V[o + 1] = 1; } else for (let c = 0; c < 3; c++) V[o + c] /= l; };
    for (let o = 0; o < N.length; o += 3) unit(N, o); for (let j = 0; j < a; j++) for (let c = 0; c < 3; c++) N[j * 3 + c] = N[one(j) * 3 + c];
    for (let i = 0; i < k; i++) for (let j = 0; j < a; j++) { const o = at(i, j) * 3; for (let c = 0; c < 3; c++) M[o + c] = 4 * N[o + c] + N[at(i, j - 1) * 3 + c] + N[at(i, j + 1) * 3 + c] + N[at(i - 1, j) * 3 + c] + N[at(i + 1, j) * 3 + c]; unit(M, o); } N.set(M); for (let i = 1; i < k; i++) for (let j = 0; j < a; j++) { const o = at(i, j) * 3; for (let c = 0; c < 3; c++) M[o + c] = 3 * N[o + c] + N[at(i, j - 1) * 3 + c] + N[at(i, j + 1) * 3 + c] + N[at(i - 1, j) * 3 + c] + N[at(i + 1, j) * 3 + c]; unit(M, o); }
    for (let i = 0; i < k; i++) for (let j = 0; j < a; j++) { const o = at(i, j) * 3; let s = 0; for (const [u, v] of [[0, r], [0, -r], [0, 2 * r], [0, -2 * r], [r, 0], [-r, 0], [r, r], [-r, r], [r, -r], [-r, -r]]) { const q = at(i + u, j + v) * 3; s += (P[q] - P[o]) * M[o] + (P[q + 1] - P[o + 1]) * M[o + 1] + (P[q + 2] - P[o + 2]) * M[o + 2]; } dip[o / 3] = s / 10 / 0.04; }
    for (let g = 0; g < 2; g++) { soft.set(dip); for (let i = 0; i < k; i++) for (let j = 0; j < a; j++) dip[at(i, j)] = (2 * soft[at(i, j)] + soft[at(i, j - 1)] + soft[at(i, j + 1)] + 2 * soft[at(i - 1, j)] + 2 * soft[at(i + 1, j)]) / 8; }
    const X = (f % COLS) * a, Y = Math.floor(f / COLS) * k, zs = [];
    for (let i = 0; i < k; i++) for (let j = 0; j < a; j++) { const o = at(i, j) * 3, t = ((Y + i) * w + X + j) * 4; zs.push(P[o + 2]); for (let c = 0; c < 3; c++) { spot[t + c] = P[o + c]; look[t + c] = half(M[o + c]); } spot[t + 3] = 1; look[t + 3] = half(clamp(dip[o / 3], -2, 2)); }
    zs.sort((p, q) => p - q); edge.push(zs[Math.floor(zs.length * 0.03)]); // so far back it has left the machine
  }
  yield;
  const tex = (d, type) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, type); t.needsUpdate = true; return t; };
  return { a, k, first, edge, ix, tF: yield* pool(first, a, k), tP: tex(spot, THREE.FloatType), tN: tex(look, THREE.HalfFloatType) };
}

const BOX = [1.35, 2.15], TX = 108, TZ = 172; // the light on the floor: half its size in metres, and the points of its drawing
/** the floor as the light under the hem sees it: r how far from the lamp (m, below zero inside) · g how strong it is there · b the pool it throws · a the pool under the machine alone */
function* pool(first, a, k) {
  const n = a / 2, H = [], o0 = (k - 1) * a, d = new Uint16Array(TX * TZ * 4), half = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < n; j++) { let x = 0, y = 0, z = 0, s = 0; for (let i = -4; i < 5; i++) { const g = bell(i / 2.6), o = (o0 + ((j * 2 + i + a) % a)) * 3; x += first[o] * g; z += first[o + 2] * g; y += first[o + 1] * g; s += g; } H.push([x / s, z / s, 0, y / s]); } // a thin lamp cannot follow every fold: it runs softer than the hem
  for (let j = 0; j < n; j++) { const p = H[(j + n - 1) % n], q = H[(j + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = (j / n) * Math.PI * 2; H[j][2] = l / 2; H[j].push((q[1] - p[1]) / l, -(q[0] - p[0]) / l, clamp((H[j][3] - 0.006) / 0.045, 0.12, 1) * (0.75 + 0.25 * Math.sin(t * 5 + 2))); }
  const turn = H[0][0] * H[0][4] + H[0][1] * H[0][5] > 0 ? 1 : -1;
  for (let v = 0; v < TZ; v++) for (let u = 0; u < TX; u++) { if (!u && v % 16 === 0) yield; const x = ((u + 0.5) / TX * 2 - 1) * BOX[0], z = ((v + 0.5) / TZ * 2 - 1) * BOX[1]; let best = 1e9, bj = 0, sum = 0; for (let j = 0; j < n; j++) { const h = H[j], q = (x - h[0]) ** 2 + (z - h[1]) ** 2; sum += (h[6] * h[2]) / (q + 0.006); if (q < best) { best = q; bj = j; } }
    let g = 0, gw = 0, near = 0, nw = 0; for (let i = -2; i < 3; i++) { const h = H[(bj + i + n) % n], q = (x - h[0]) ** 2 + (z - h[1]) ** 2, e = Math.exp(-(q - best) / 0.004); g += h[6] * e; gw += e; near += ((x - h[0]) * h[4] + (z - h[1]) * h[5]) * turn * e; nw += e; } near /= nw; const side = near > 0 ? 1 : -1, r = Math.max(Math.abs(near), Math.sqrt(best) - 0.035) * side, t = (v * TX + u) * 4;
    const under = Math.hypot(x / 0.30, Math.max(0, Math.abs(z) - 0.75) / 0.42); d[t] = half(r); d[t + 1] = half(g / gw); d[t + 2] = half(sum); d[t + 3] = half(1 / (1 + 1.6 * under ** 3)); }
  const t = new THREE.DataTexture(d, TX, TZ, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// a point of the cloth at this moment, on a curve through four pictures
const MOVE = /* glsl */ `uniform highp sampler2D tP, tN; uniform float uFall; uniform vec2 uGrid;
  ivec2 cell(vec2 g, float f){ f = clamp(f, 0., ${FRAMES - 1}.); return ivec2(int(mod(f + .5, ${COLS}.)) * int(uGrid.x) + int(g.x + .5), int((f + .5) / ${COLS}.) * int(uGrid.y) + int(g.y + .5)); }
  vec3 spot(vec2 g){ float t = uFall * ${FRAMES - 1}., f = min(floor(t), ${FRAMES - 2}.), u = t - f; vec3 a = texelFetch(tP, cell(g, f - 1.), 0).xyz, b = texelFetch(tP, cell(g, f), 0).xyz, c = texelFetch(tP, cell(g, f + 1.), 0).xyz, d = texelFetch(tP, cell(g, f + 2.), 0).xyz; return b + .5 * u * (c - a + u * (2. * a - 5. * b + 4. * c - d + u * (3. * (b - c) + d - a))); }
  vec4 look(vec2 g){ float t = uFall * ${FRAMES - 1}., f = min(floor(t), ${FRAMES - 2}.); return mix(texelFetch(tN, cell(g, f), 0), texelFetch(tN, cell(g, f + 1.), 0), t - f); }`;

/** all of it that takes time, in slices of a few milliseconds: run it ahead with next() until it is done, and give what it returns to cover() as `sewn` */
export const sew = (low = false) => sheets(low);
const whole = (work) => { let r = work.next(); while (!r.done) r = work.next(); return r.value; };
export function cover({ low = false, sewn = null } = {}) {
  const { a, k, first, edge, ix, tP, tN, tF } = sewn || whole(sheets(low)), group = new THREE.Group(), around = new THREE.Sphere(new THREE.Vector3(0, 0.4, 2), 5.5); group.name = 'cover';
  const own = { tP: { value: tP }, tN: { value: tN }, tF: { value: tF }, uFall: { value: 0 }, uEdge: { value: -2 }, uLine: { value: 0.1 }, uGrid: { value: new THREE.Vector2(a, k) }, uLit: { value: new THREE.Color('#dcecff') }, uCool: { value: new THREE.Color('#86b4e6') }, uHaze: { value: 0.6 } };
  const g = new THREE.BufferGeometry(), G = new Float32Array(a * k * 2); for (let i = 0; i < a * k; i++) { G[i * 2] = i % a; G[i * 2 + 1] = Math.floor(i / a); }
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(first), 3)); g.setAttribute('aG', new THREE.BufferAttribute(G, 2)); g.setIndex(ix); g.boundingSphere = around;
  const cloth = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, ...own },
    vertexShader: /* glsl */ `attribute vec2 aG; varying vec3 vP, vN, vK; ${MOVE}
      void main(){ vec3 p = spot(aG); p.y = max(p.y, .006); vec4 l = look(aG); vK = vec3(l.w, p.y, p.z); vN = mat3(modelMatrix) * l.xyz; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `${COMMON}
      varying vec3 vP, vN, vK; uniform vec3 uLit; uniform float uLine, uHaze, uFall;
      // a long narrow lamp far off, that stands along the way a: how much of it comes back off cloth that looks along n. w: how wide the weave smears it
      float strip(vec3 r, vec3 across, vec3 to, float w){ float d = dot(r, across) / w; return exp(-d * d) * smoothstep(-.15, .55, dot(r, to)); }
      void main(){
        vec3 V = cameraPosition - vP; V /= max(length(V), .01); float l = length(vN); vec3 n = l > 1e-4 ? vN / l : vec3(0., 1., 0.); float in_ = gl_FrontFacing ? 0. : 1.; if (in_ > .5) n = -n;
        float dip = (in_ > .5 ? -1. : 1.) * vK.x, open = clamp(1. - .85 * max(0., dip), .1, 1.), nv = clamp(dot(n, V), 0., 1.), y = max(0., vK.y); vec3 r = reflect(-V, n);
        // nearly black: a little soft light from above, and what tells the folds is where the lamps of the room lie on them: a long one over the back, two upright behind the tail, and low down a ring of them all round, for the silk on the floor
        vec3 sky = mix(uFog, uFogTop, .5 + .5 * n.y), col = vec3(.011, .012, .0135) * open * (sky * 3. + vec3(.62, .8, 1.) * (.16 + 1.1 * sq(max(0., .25 + .75 * n.y))));
        float F = .35 + 1.6 * spow(1. - nv, 3.), s = strip(r, normalize(vec3(1., 0., .1)), vec3(0., 1., 0.), .30) + (.95 * strip(r, vec3(.83, 0., -.55), vec3(.55, .0, .83), .32) + .5 * strip(r, vec3(.83, 0., .55), vec3(-.55, 0., .83), .32)) * mix(1., smoothstep(.18, .5, r.y), smoothstep(.55, .92, n.y)) + .5 * exp(-sq((r.y - .62) / .24)) * smoothstep(.45, .8, n.y) * smoothstep(.6, .2, y);
        col += vec3(.72, .86, 1.) * (.07 * s * F * open + .07 * spow(1. - nv, 4.) * smoothstep(.0, .7, n.y) * smoothstep(.05, .5, y) * open);
        col *= .35 + .65 * smoothstep(0., .55, y + .5 * smoothstep(.4, .8, uFall)); // towards the black floor less comes back
        // the light under the hem runs up the hollows of the folds and the inside of the cloth, and is gone at the height of a knee
        float on = uLine * (1. - smoothstep(.02, .2, uFall)); col += uLit * on * ((.010 + .03 * max(0., .1 - n.y)) * exp(-y / .06) + .05 * clamp(dip, 0., 1.2) * exp(-y / .2) + in_ * .10 * exp(-y / .10));
        col += uLit * uLine * in_ * .07 * exp(-y / .28) * smoothstep(.04, .3, uFall) * smoothstep(1.7, 1.1, abs(vK.z)); // and when it lifts, the light under the machine shines into it
        gl_FragColor = vec4(landmark(col, vP, uHaze), 1.); }` })); cloth.name = 'cloth'; group.add(cloth);
  // ---- the light on the floor: one sheet with a drawing on it. The lamp stands a hand's breadth behind the hem, so you see of it what the cloth lets through, and before the cloth only what it throws on the glass
  const e = new THREE.PlaneGeometry(BOX[0] * 2, BOX[1] * 2).rotateX(-Math.PI / 2).translate(0, 0.005, 0), glow = new THREE.Mesh(e, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 /* so near the floor that from afar the card could not tell them apart */, blending: THREE.AdditiveBlending, uniforms: { ...U, ...own },
    vertexShader: 'varying vec3 vP; varying vec2 vS; void main(){ vS = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `${COMMON} varying vec3 vP; varying vec2 vS; uniform sampler2D tF; uniform vec3 uLit, uCool; uniform float uLine, uHaze, uFall, uEdge;
      void main(){ vec4 t = texture2D(tF, vS / vec2(${(BOX[0] * 2).toFixed(2)}, ${(BOX[1] * 2).toFixed(2)}) + .5); vec2 b = smoothstep(vec2(1.), vec2(.72), abs(vS) / vec2(${BOX[0].toFixed(2)}, ${BOX[1].toFixed(2)})); float rim = b.x * b.y;
        float d = t.r + .045, px = max(fwidth(d), 1e-4), core = smoothstep(.010 + px, .003, abs(d)) * min(1., .016 / px), on = 1. - smoothstep(.02, .2, uFall);
        vec3 c = (uLit * core * t.g * 1.3 + mix(uCool, uLit, smoothstep(.12, 0., t.r)) * (.0045 * t.b * t.b * .02 + .006 * t.b)) * on;
        c += mix(uCool, uLit, t.a) * t.a * t.a * .22 * smoothstep(uEdge + 1.7, uEdge + .2, vS.y) * smoothstep(.02, .24, uFall); // the cloth is off: the light has gone under the machine
        float D = length(cameraPosition - vP), f = 1. - exp(-sq(uFogD * D) - uFogD * D * .35); gl_FragColor = vec4(c * uLine * rim * (1. - f * uHaze), 1.); }` })); glow.name = 'hem'; glow.renderOrder = 1; group.add(glow);
  let lit = 0.1, tide = 0; const shine = () => { own.uLine.value = lit * (1 + 0.12 * (1 - lit) * Math.sin(tide * 0.9)); };
  return {
    group, line(v) { lit = clamp(v, 0, 1); shine(); }, update(dt) { tide = (tide + dt) % (Math.PI * 20 / 0.9); shine(); }, // while it waits the light breathes, very little
    fall(v) { const t = clamp(v, 0, 1), f = Math.min(t * (FRAMES - 1), FRAMES - 1.001), i = f | 0; own.uFall.value = t; own.uEdge.value = mix(edge[i], edge[i + 1], f - i); },
    dispose() { free(group); tP.dispose(); tN.dispose(); tF.dispose(); },
  };
}
