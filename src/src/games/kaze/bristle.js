// KAZE bristle: one huge loaded brushstroke, simulated. A flat brush of some two hundred bristles is dragged along a path;
// each bristle carries its own ink, touches the paper only where the hand presses hard enough, gives ink up as it goes, borrows
// a little from its neighbours, and lets go of the paper in long slits where it is dry and fast. The paper has a tooth: a thick
// film floods it, a thin one only catches the tops. One side of the brush is wetter and bleeds. No DOM here except in inkSheet().
//
//   strokeInk(o)  -> { w, h, a: Uint8 (how black), t: Uint8 (when the brush came by, 1..255) }
//      o.w, o.h     size in pixels · o.lines: [{ P(u) -> [x, y] px, W px, load, press(u), speed(u), wet: -1 | 0 | 1, split, pool, seed, from, to }]
//      o.drops      [[x, y, r, when 0..1], ...] a few round ones
//   inkSheet(o)     the same as a canvas that can be shown up to any moment: sheet.upto(0..1)
import { rng, clamp, lerp, hash, makeCanvas } from './brush.js';

const sm = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const TN = 256; let tooth = null, cloud = null;
function* tile(seed, oct) { // a square of soft noise that repeats, 0..1
  const out = new Float32Array(TN * TN); let tot = 0;
  for (const [n, a] of oct) { tot += a; const m = n + 1, q = new Float64Array(m * m); for (let r = 0; r < m; r++) for (let p = 0; p < m; p++) q[r * m + p] = hash(((r % n) * 997 + (p % n)) | 0, seed + n); // (every crossing of the net once)
    for (let y = 0; y < TN; y++) { if (y % 32 === 31) yield; const Y = y * n / TN, j = Y | 0, v = Y - j, V = v * v * (3 - 2 * v); for (let x = 0; x < TN; x++) { const X = x * n / TN, i = X | 0, u = X - i, U = u * u * (3 - 2 * u), k = j * m + i; out[y * TN + x] += a * lerp(lerp(q[k], q[k + 1], U), lerp(q[k + m], q[k + m + 1], U), V); } } }
  yield; let lo = 9, hi = -9; for (let i = 0; i < out.length; i++) { out[i] /= tot; if (out[i] < lo) lo = out[i]; if (out[i] > hi) hi = out[i]; } for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo); return out;
}
function* paper() { if (!tooth) tooth = yield* tile(11, [[128, 1], [64, 0.8], [32, 0.35]]); if (!cloud) cloud = yield* tile(23, [[4, 1], [9, 0.8], [21, 0.45], [47, 0.18]]); }
const mist = (x, y) => { x *= 0.5; y *= 0.5; const i = x | 0, j = y | 0, u = x - i, v = y - j, a = (j & 255) * TN, b = ((j + 1) & 255) * TN, p = i & 255, q = (i + 1) & 255; return (cloud[a + p] * (1 - u) + cloud[a + q] * u) * (1 - v) + (cloud[b + p] * (1 - u) + cloud[b + q] * u) * v; };
// noise stretched along the stroke: x runs with the brush, y across the bristles
const nz = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), q = (a, b) => hash(a * 131 + b * 7919, s); return lerp(lerp(q(i, j), q(i + 1, j), U), lerp(q(i, j + 1), q(i + 1, j + 1), U), V); };
// the same noise for many y at one x, asked again and again as x creeps on: the four numbers round each y are kept until x crosses into the next cell
class Comb {
  constructor(n, y, s) { this.n = n; this.s = s; this.at = NaN; this.j = new Float64Array(n); this.V = new Float64Array(n); this.q = new Float64Array(n * 4); for (let b = 0; b < n; b++) { const Y = y(b), j = Math.floor(Y), v = Y - j; this.j[b] = j; this.V[b] = v * v * (3 - 2 * v); } }
  go(x) { const i = Math.floor(x), u = x - i, { q, j, s, n } = this; this.U = u * u * (3 - 2 * u); if (i === this.at) return this.U; this.at = i; for (let b = 0, k = 0; b < n; b++, k += 4) { const J = j[b]; q[k] = hash(i * 131 + J * 7919, s); q[k + 1] = hash((i + 1) * 131 + J * 7919, s); q[k + 2] = hash(i * 131 + (J + 1) * 7919, s); q[k + 3] = hash((i + 1) * 131 + (J + 1) * 7919, s); } return this.U; }
}

// ---------- the loops that carry the weight. Each is a plain function of numbers and arrays, small enough that the browser compiles it once and keeps
// it; inside the generator below the whole job was one function, compiled and thrown away again some thirty times a visit ----------
const comb = (q, k, U, V) => { const a = q[k], b = q[k + 2]; const p = a + (q[k + 1] - a) * U; return p + (b + (q[k + 3] - b) * U - p) * V; };
// one step of the brush: what every hair leaves on the paper. (A hair that does not touch it leaves nothing, and keeps what it has)
// (cl: how wide the brush is split in the middle, NaN for one that is not)
function hairs(F, R0, B, load, tall, ends, stag, N1, N2, u, x, p, sp, split, cl, mid, give) {
  const q1 = N1.q, V1 = N1.V, U1 = N1.U, q2 = N2.q, V2 = N2.V, U2 = N2.U, P1 = 0.55 + 0.6 * p, P2 = 0.45 + 0.6 * sp, sp2 = 0.2 * (sp - 0.6);
  for (let b = 0; b < B; b++) {
    const z = (p - tall[b]) / 0.16; if (z <= 0 || u > ends[b]) continue; const v = b / (B - 1) * 2 - 1, av = Math.abs(v); if (x < stag[b] * (0.5 + av)) continue; const t0 = z > 1 ? 1 : z, touch = t0 * t0 * (3 - 2 * t0), dry = 1 - clamp(load[b] / 0.95, 0, 1);
    // dry and fast, whole clumps of hair let go: long slits that open and close
    const g = 0.62 * comb(q1, b * 4, U1, V1[b]) + 0.38 * comb(q2, b * 4, U2, V2[b]), thr = (0.10 + 0.62 * dry + sp2 + 0.13 * av) * split; let hold = sm(thr - 0.035, thr + 0.05, g); if (cl === cl) hold *= sm(0, 0.05, Math.abs(v + mid) - cl); if (!hold) continue;
    const f = touch * hold * Math.pow(Math.max(0, load[b]), 0.8) * P1 / P2; F[R0 + b] = f; load[b] = Math.max(0, load[b] - f * give);
  }
}
// each hair borrows a little from its neighbours
function even(load, next, B) { for (let b = 0; b < B; b++) next[b] = load[b] + 0.06 * (load[Math.max(0, b - 1)] + load[Math.min(B - 1, b + 1)] - 2 * load[b]); load.set(next); }
// one step of the brush onto the paper: m: { w, h, B, K, F, film, cnt, when, wetA, thin, C, jb, jf, jv, ja, lag, from, span, side, red }
function press(m, u, r0, r1, rf, wd, wet, xi, yi, nxi, nyi, eL, eR) {
  const { w, h, B, K, F, film, cnt, when, wetA, thin, C, jb, jf, jv, ja, lag, from, span, side, red } = m, A0 = r0 * B, A1 = r1 * B, W1 = w - 1, H1 = h - 1;
  for (let j = 0; j <= K; j++) {
    const v = jv[j], x = xi + nxi * v * wd, y = yi + nyi * v * wd, X = x | 0, Y = y | 0; if (x < 0 || y < 0 || X >= W1 || Y >= H1) continue;
    const b0 = jb[j], b1 = b0 + 1 < B ? b0 + 1 : B - 1, bf = jf[j], f00 = F[A0 + b0], f10 = F[A1 + b0], fa = f00 + (F[A0 + b1] - f00) * bf, fb = f10 + (F[A1 + b1] - f10) * bf; let e = (ja[j] - 1) / (v < 0 ? eL : eR); e = e < 0 ? 0 : e > 1 ? 1 : e;
    const f = (fa + (fb - fa) * rf) * (e * e * (3 - 2 * e)), n = Y * w + X, d = n + w, gx = x - X, gy = y - Y, w0 = (1 - gx) * (1 - gy), w1 = gx * (1 - gy), w2 = (1 - gx) * gy, w3 = gx * gy; film[n] += f * w0; cnt[n] += w0; film[n + 1] += f * w1; cnt[n + 1] += w1; film[d] += f * w2; cnt[d] += w2; film[d + 1] += f * w3; cnt[d + 1] += w3;
    if (f > 0.02) { const t = from + span * clamp(u + lag[b0], 0, 1) + 0.001; let o = when[n]; if (o === 0 || t < o) when[n] = t; o = when[n + 1]; if (o === 0 || t < o) when[n + 1] = t; o = when[d]; if (o === 0 || t < o) when[d] = t; o = when[d + 1]; if (o === 0 || t < o) when[d + 1] = t; if (red) C[n] = C[n + 1] = C[d] = C[d + 1] = 1; }
    const vs = v * side; if (f > 0.4) { const z = wet * (0.25 + 0.75 * sm(-0.2, 0.9, vs)) * (side !== 0 ? 1 : 0.5); if (z > wetA[n]) wetA[n] = z; }
    if (vs > 0.06) { const z = wet * sm(0.42, 1.0, vs + (mist(x, y) - 0.5) * 0.7); if (z > 0) { if (z > thin[n]) thin[n] = z; if (z > thin[n + 1]) thin[n + 1] = z; if (z > thin[d]) thin[d] = z; if (z > thin[d + 1]) thin[d + 1] = z; } } // (nearer the middle there is no water to thin it)
  }
}
// where two strokes cross, the wetter one is seen
function wetter(film0, film, cnt, n0, n1) { for (let n = n0; n < n1; n++) { const c = cnt[n]; if (c > 0.04) { const f = film[n] / c; if (f > film0[n]) film0[n] = f; film[n] = 0; cnt[n] = 0; } } }
function soak(wetA, when, bl, wt, w, bw, y0, y1) { for (let y = y0; y < y1; y++) for (let x = 0, n = y * w, R = (y >> 2) * bw; x < w; x++, n++) { const z = wetA[n]; if (z !== 0) { const q = R + (x >> 2); bl[q] += z / 16; if (when[n] > wt[q]) wt[q] = when[n]; } } }
// a running mean along one line of the coarse sheet
function mean(a, b, n, m, sx, sy, rad) { for (let j = 0; j < m; j++) { let s = 0; for (let i = -rad; i <= rad; i++) s += a[j * sy + clamp(i, 0, n - 1) * sx]; for (let i = 0; i < n; i++) { b[j * sy + i * sx] = s / (2 * rad + 1); s += a[j * sy + Math.min(n - 1, i + rad + 1) * sx] - a[j * sy + Math.max(0, i - rad) * sx]; } } }
// the time spreads to the empty cells round it, a ring at a time: after the first look only the neighbours of the last ring can change
const round4 = (a, n, bw) => Math.max(a[n - 1], a[n + 1], a[n - bw], a[n + bw]);
function rim(a, tb, bw, bh, ring) { let k = 0; for (let y = 1; y < bh - 1; y++) for (let x = 1; x < bw - 1; x++) { const n = y * bw + x; if (a[n] === 0) { const z = round4(a, n, bw); if (z !== 0) { tb[n] = z; ring[k++] = n; } } } return k; }
function spread(a, tb, bw, bh, ring, out, n) {
  for (let i = 0; i < n; i++) { const c = ring[i]; a[c] = tb[c]; tb[c] = 0; } let k = 0;
  for (let i = 0; i < n; i++) for (let s = 0; s < 4; s++) { const c = ring[i] + (s === 0 ? -1 : s === 1 ? 1 : s === 2 ? -bw : bw), x = c % bw; if (a[c] !== 0 || tb[c] !== 0 || x < 1 || x > bw - 2 || c < bw || c >= (bh - 1) * bw) continue; tb[c] = round4(a, c, bw); out[k++] = c; } return k;
}
// film and bleed become ink on the tooth of the paper. (Where neither is, the paper is bare: most of the sheet)
function dryUp(m, y0, y1) {
  const { w, bw, bh, film0, thin, when, wt, bl, wetC, A, T } = m;
  for (let y = y0; y < y1; y++) { const Y = Math.min(bh - 1.001, y / 4), j = Y | 0, v = Y - j, R0 = j * bw, tr = (y & 255) * TN; for (let x = 0, n = y * w; x < w; x++, n++) {
    const f = film0[n], q = R0 + Math.min(x >> 2, bw - 2), damp = wetC[q]; if (f <= 0.02 && damp === 0) continue; const tt = tooth[tr + (x & 255)], cl = mist(x, y); let a = 0;
    if (f > 0.02) { const s = f * 1.5 - 0.12 - tt * 0.62; a = sm(0, 0.34, s) * (0.8 + 0.2 * sm(0.25, 0.9, f) - 0.1 * cl * (1 - sm(0.5, 1.1, f))) * (1 - 0.8 * thin[n]); }
    if (damp !== 0) { const X = Math.min(bw - 1.001, x / 4), u = X - (X | 0), z = lerp(lerp(bl[q], bl[q + 1], u), lerp(bl[q + bw], bl[q + bw + 1], u), v);
      if (z > 0.03) { const e = z * 1.9 - 0.4 * cl - 0.08 * tt, d = sm(0.0, 1.05, e) * 0.86; if (d > a) { a = a + (d - a) * 0.92; if (when[n] === 0) when[n] = Math.min(1, wt[q] + 0.02); } } }
    if (a > 0.012) { A[n] = a * 255; const t = when[n]; T[n] = clamp(Math.round((t === 0 ? 1 : t) * 254) + 1, 1, 255); }
  } }
}
function count(T, from, i, e) { for (; i < e; i++) { const q = T[i]; if (q !== 0) from[q + 1]++; } }
function order(T, w, y0, y1, p, list, area) { for (let y = y0, i = y0 * w; y < y1; y++) for (let x = 0; x < w; x++, i++) { const q = T[i]; if (q === 0) continue; list[p[q]++] = i; const b = q * 4; if (x < area[b]) area[b] = x; if (y < area[b + 1]) area[b + 1] = y; if (x > area[b + 2]) area[b + 2] = x; area[b + 3] = y; } }

export function strokeInk(o) { const J = inkJob(o); let k; do k = J.next(); while (!k.done); return k.value; }
// the same in small steps (a millisecond or two each), so that it can also be painted a little every frame while the fight is still going on
export function* inkJob(o) {
  yield* paper(); const { w, h } = o, N = w * h, film0 = new Float32Array(N), film = new Float32Array(N); yield; const cnt = new Float32Array(N), when = new Float32Array(N); yield; const wetA = new Float32Array(N), thin = new Float32Array(N); yield; const A = new Uint8ClampedArray(N), T = new Uint8Array(N), C = new Uint8Array(N); yield; // C: 1 where it is blood
  for (const L of o.lines) {
    // the path, in even steps
    const M = 320, raw = []; let len = 0; for (let i = 0; i <= M; i++) { const p = L.P(i / M); if (i) len += Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]); raw.push([p[0], p[1], len]); }
    const S = Math.max(24, Math.ceil(len / 0.72)), px = new Float32Array(S + 1), py = new Float32Array(S + 1), nx = new Float32Array(S + 1), ny = new Float32Array(S + 1);
    for (let i = 0, k = 0; i <= S; i++) { const d = len * i / S; while (k < M - 1 && raw[k + 1][2] < d) k++; const u = clamp((d - raw[k][2]) / Math.max(1e-6, raw[k + 1][2] - raw[k][2]), 0, 1); px[i] = lerp(raw[k][0], raw[k + 1][0], u); py[i] = lerp(raw[k][1], raw[k + 1][1], u); }
    { const r = 9; for (let i = 0; i <= S; i++) { const a = Math.max(0, i - r), b = Math.min(S, i + r), dx = px[b] - px[a], dy = py[b] - py[a], l = Math.hypot(dx, dy) || 1; nx[i] = -dy / l; ny[i] = dx / l; } }
    // the brush
    const B = 200, sd = (L.seed || 1) * 17 + 3, R = rng(sd * 7919), load = new Float32Array(B), full = new Float32Array(B), tall = new Float32Array(B), lag = new Float32Array(B), stag = new Float32Array(B), next = new Float32Array(B), ends = new Float32Array(B), side = L.wet || 0, split = L.split ?? 1;
    for (let b = 0; b < B; b++) { const v = b / (B - 1) * 2 - 1, e = Math.abs(v), clump = nz(b * 0.13, 1, sd); full[b] = load[b] = (L.load ?? 1) * (0.62 + 0.42 * clump + 0.3 * R()) * (1 - 0.22 * e * e) * (1 + 0.32 * side * v); tall[b] = 0.05 + 0.42 * Math.pow(e, 3.2) + 0.2 * nz(b * 0.3, 5, sd) + 0.1 * R(); lag[b] = (nz(b * 0.17, 9, sd) - 0.5) * 0.09 + (R() - 0.5) * 0.03; ends[b] = 1 - (L.frayed ?? 0.2) * (0.75 * nz(b * 0.16, 21, sd) + 0.35 * R() * R()); stag[b] = 16 * nz(b * 0.22, 13, sd) + 26 * Math.pow(R(), 5); }
    // march: one row of film for every couple of pixels of travel
    const Q = 2, rows = Math.ceil(S / Q) + 1, F = new Float32Array(rows * B), ds = Q * len / S, use = 1 / Math.max(300, len), k0 = len / 900, k4 = k0 ** 0.4, N1 = new Comb(B, (b) => b * 0.105 + 2, sd + 1), N2 = new Comb(B, (b) => b * 0.42, sd + 2);
    for (let r = 0; r < rows; r++) {
      const u = Math.min(1, r / (rows - 1)), p = L.press ? L.press(u) : 1, sp = L.speed ? L.speed(u) : 1, x = u * len, cl = L.cleft ? L.cleft(u) : NaN, mid = L.cleft ? 0.05 * Math.sin(u * 7 + sd) : 0; N1.go(x * 0.0042 / k4 + 31); N2.go(x * 0.013 + 7);
      hairs(F, r * B, B, load, tall, ends, stag, N1, N2, u, x, p, sp, split, cl, mid, ds * use * (L.thirst ?? 0.95));
      even(load, next, B); if (r % 24 === 23) yield;
    }
    yield;
    // onto the paper
    const from = L.from ?? 0, to = L.to ?? 1, W0 = L.W / 2, K = Math.ceil(L.W / 0.9);
    const jb = new Int32Array(K + 1), jf = new Float64Array(K + 1), jv = new Float64Array(K + 1), ja = new Float64Array(K + 1), M4 = { w, h, B, K, F, film, cnt, when, wetA, thin, C, jb, jf, jv, ja, lag, from, span: to - from, side, red: !!L.red }; // (what is the same for a hair all along the stroke)
    for (let j = 0; j <= K; j++) { const q = j / K * (B - 1); jb[j] = q | 0; jf[j] = q - (q | 0); jv[j] = q / (B - 1) * 2 - 1; ja[j] = Math.abs(jv[j]); }
    for (let i = 0; i <= S; i++) {
      const u = i / S, r = Math.min(rows - 1, i / Q), r0 = r | 0, r1 = Math.min(rows - 1, r0 + 1), rf = r - r0, p = L.press ? L.press(u) : 1, wd = W0 * (0.52 + 0.5 * Math.min(1.1, p)) * (L.fat ? L.fat(u) : 1), wet = L.damp ? L.damp(u) : 1 - 0.8 * u, xi = px[i], yi = py[i], nxi = nx[i], nyi = ny[i];
      const eL = 1 - Math.min(0.16, (4 + 7 * nz(i * 0.03, 3, sd)) / wd) - 1, eR = 1 - Math.min(0.16, (4 + 7 * nz(i * 0.03, 8, sd)) / wd) - 1; // how far in the edge of the stroke begins, on either side
      press(M4, u, r0, r1, rf, wd, wet, xi, yi, nxi, nyi, eL, eR);
      if (i % 24 === 23) yield;
    }
    for (let n = 0; n < N; n += 160000) { wetter(film0, film, cnt, n, Math.min(N, n + 160000)); yield; }
    if (L.pool) { // where the hand stops, the ink goes on: a soft black lake
      const [c0, c1] = L.P(L.pool.u ?? 1), R0 = L.pool.r, a0 = L.pool.a || 0, ca = Math.cos(a0), sa = Math.sin(a0), kx = L.pool.k || 1.9, m = Math.ceil(R0 * kx * 1.2);
      for (let y = Math.max(0, (c1 - m) | 0), k = 0; y < Math.min(h, c1 + m); y++) { if (++k % 40 === 0) yield; for (let x = Math.max(0, (c0 - m) | 0); x < Math.min(w, c0 + m); x++) { const dx = x - c0, dy = y - c1, X = (dx * ca + dy * sa) / kx, Y = -dx * sa + dy * ca, d = Math.hypot(X, Y) / R0 + 0.34 * (cloud[((y * 1.7 | 0) & 255) * TN + ((x * 1.7 | 0) & 255)] - 0.5) + 0.1 * (tooth[(y & 255) * TN + (x & 255)] - 0.5); if (d > 1.08) continue; const n = y * w + x, f = 1.4 * sm(1.05, 0.8, d), had = film0[n]; if (f > had) film0[n] = f; const t = lerp(from, to, 0.97); if (!when[n] || had < 0.3) when[n] = t; wetA[n] = Math.max(wetA[n], sm(1, 0.7, d)); } } }
  }
  for (const [cx, cy, r, t, red] of o.drops || []) { const m = Math.ceil(r * 1.5), s = hash((cx * 13 + cy * 7) | 0, 3) * 200; for (let y = Math.max(0, (cy - m) | 0); y < Math.min(h, cy + m); y++) for (let x = Math.max(0, (cx - m) | 0); x < Math.min(w, cx + m); x++) { const an = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy) / (r * (1 + 0.045 * Math.sin(an * 2 + s) + 0.02 * Math.sin(an * 5 + s * 2))), f = 1.3 * sm(1 + 0.8 / r, 1 - 0.8 / r, d); if (f <= 0) continue; const n = y * w + x; if (film0[n] < f) { film0[n] = f; when[n] = t; C[n] = red ? 1 : 0; } } }
  // the bleed: water carries the ink out past the wet side, in fingers
  const c4 = 4, bw = Math.ceil(w / c4), bh = Math.ceil(h / c4); let bl = new Float32Array(bw * bh), tb = new Float32Array(bw * bh), wt = new Float32Array(bw * bh);
  for (let y = 0; y < h; y += 200) { soak(wetA, when, bl, wt, w, bw, y, Math.min(h, y + 200)); yield; }
  const rad = Math.max(2, Math.round((o.bleed ?? 0.05) * Math.min(w, h) / c4));
  { let ring = new Int32Array(bw * bh), out = new Int32Array(bw * bh), k = rim(wt, tb, bw, bh, ring); for (let i = 0; i < rad * 2 && k; i++) { if (i % 4 === 3) yield; k = spread(wt, tb, bw, bh, ring, out, k); [ring, out] = [out, ring]; } tb.fill(0); yield; }
  for (let k = 0; k < 2; k++) { mean(bl, tb, bw, bh, 1, bw, rad); mean(tb, bl, bh, bw, bw, 1, rad); yield; }
  const wetC = new Uint8Array(bw * bh); for (let q = 0; q < wetC.length; q++) if (bl[q] > 0.029 || bl[q + 1] > 0.029 || bl[q + bw] > 0.029 || bl[q + bw + 1] > 0.029) wetC[q] = 1; // (where neither film nor bleed is, the paper is bare: most of the sheet)
  { const m = { w, bw, bh, film0, thin, when, wt, bl, wetC, A, T }; for (let y = 0; y < h; y += 12) { dryUp(m, y, Math.min(h, y + 12)); yield; } }
  // every dot in the order the brush came by (from[q]: where moment q begins in the list), and the part of the sheet that each moment touched
  const from = new Uint32Array(257), area = new Int32Array(1024); for (let i = 0; i < N; i += 160000) { count(T, from, i, Math.min(N, i + 160000)); yield; } for (let q = 2; q < 257; q++) from[q] += from[q - 1]; for (let q = 0; q < 256; q++) { area[q * 4] = w; area[q * 4 + 1] = h; area[q * 4 + 2] = area[q * 4 + 3] = -1; }
  const list = new Uint32Array(from[256]), p = from.slice(); for (let y = 0; y < h; y += 100) { order(T, w, y, Math.min(h, y + 100), p, list, area); yield; }
  return { w, h, a: A, t: T, c: C, from, area, list };
}

const COL = [19, 16, 14], BLOOD = [168, 24, 26], ink32 = (c) => c[0] | (c[1] << 8) | (c[2] << 16);
export function inkSheet(o, K) { // K: already worked out by inkJob
  K = K || strokeInk(o); const c = makeCanvas(K.w, K.h), g = c.getContext('2d'), D = g.createImageData(K.w, K.h), P = D.data.buffer ? new Uint32Array(D.data.buffer) : [], ink = ink32(o.col || COL), blood = ink32(BLOOD);
  const { a, t, c: red, from, area, list } = K, w = K.w; let L0 = 0, Z0 = 0;
  return { c, w, h: K.h, ink: K, free() { c.width = c.height = 0; }, upto(u, lo = 0) {
    const z = Math.round(u * 255), l = Math.round(lo * 255); if (z === Z0 && l === L0) return c; // a picture on: only what was painted since the last one is laid down
    let x0 = w, y0 = K.h, x1 = -1, y1 = -1;
    for (let q = 1; q < 256; q++) { const on = q <= z && q > l; if (on === (q <= Z0 && q > L0) || from[q] === from[q + 1]) continue; const b = q * 4; if (area[b] < x0) x0 = area[b]; if (area[b + 1] < y0) y0 = area[b + 1]; if (area[b + 2] > x1) x1 = area[b + 2]; if (area[b + 3] > y1) y1 = area[b + 3]; for (let k = from[q], e = from[q + 1]; k < e; k++) { const i = list[k]; P[i] = on ? (red[i] ? blood : ink) | (a[i] << 24) : 0; } }
    Z0 = z; L0 = l; if (x1 >= 0) g.putImageData(D, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1); return c; } };
}
