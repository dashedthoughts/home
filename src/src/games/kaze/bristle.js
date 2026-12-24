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
  for (const [n, a] of oct) { tot += a; for (let y = 0; y < TN; y++) { if (y % 32 === 31) yield; for (let x = 0; x < TN; x++) { const X = x * n / TN, Y = y * n / TN, i = X | 0, j = Y | 0, u = X - i, v = Y - j, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), q = (p, r) => hash(((r % n) * 997 + (p % n)) | 0, seed + n); out[y * TN + x] += a * lerp(lerp(q(i, j), q(i + 1, j), U), lerp(q(i, j + 1), q(i + 1, j + 1), U), V); } } }
  yield; let lo = 9, hi = -9; for (let i = 0; i < out.length; i++) { out[i] /= tot; if (out[i] < lo) lo = out[i]; if (out[i] > hi) hi = out[i]; } for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo); return out;
}
function* paper() { if (!tooth) tooth = yield* tile(11, [[128, 1], [64, 0.8], [32, 0.35]]); if (!cloud) cloud = yield* tile(23, [[4, 1], [9, 0.8], [21, 0.45], [47, 0.18]]); }
const mist = (x, y) => { x *= 0.5; y *= 0.5; const i = x | 0, j = y | 0, u = x - i, v = y - j, a = (j & 255) * TN, b = ((j + 1) & 255) * TN, p = i & 255, q = (i + 1) & 255; return (cloud[a + p] * (1 - u) + cloud[a + q] * u) * (1 - v) + (cloud[b + p] * (1 - u) + cloud[b + q] * u) * v; };
// noise stretched along the stroke: x runs with the brush, y across the bristles
const nz = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), q = (a, b) => hash(a * 131 + b * 7919, s); return lerp(lerp(q(i, j), q(i + 1, j), U), lerp(q(i, j + 1), q(i + 1, j + 1), U), V); };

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
    const Q = 2, rows = Math.ceil(S / Q) + 1, F = new Float32Array(rows * B), ds = Q * len / S, use = 1 / Math.max(300, len), k0 = len / 900;
    for (let r = 0; r < rows; r++) {
      const u = Math.min(1, r / (rows - 1)), p = L.press ? L.press(u) : 1, sp = L.speed ? L.speed(u) : 1, x = u * len;
      for (let b = 0; b < B; b++) {
        const v = b / (B - 1) * 2 - 1, dry = 1 - clamp(load[b] / 0.95, 0, 1), touch = sm(0, 0.16, p - tall[b]) * (x < stag[b] * (0.5 + Math.abs(v)) || u > ends[b] ? 0 : 1);
        // dry and fast, whole clumps of hair let go: long slits that open and close
        const g = 0.62 * nz(x * 0.0042 / k0 ** 0.4 + 31, b * 0.105 + 2, sd + 1) + 0.38 * nz(x * 0.013 + 7, b * 0.42, sd + 2), thr = (0.10 + 0.62 * dry + 0.2 * (sp - 0.6) + 0.13 * Math.abs(v)) * split, hold = sm(thr - 0.035, thr + 0.05, g) * (L.cleft ? sm(0, 0.05, Math.abs(v + 0.05 * Math.sin(u * 7 + sd)) - L.cleft(u)) : 1);
        const f = touch * hold * Math.pow(Math.max(0, load[b]), 0.8) * (0.55 + 0.6 * p) / (0.45 + 0.6 * sp); F[r * B + b] = f; load[b] = Math.max(0, load[b] - f * ds * use * (L.thirst ?? 0.95));
      }
      for (let b = 0; b < B; b++) next[b] = load[b] + 0.06 * (load[Math.max(0, b - 1)] + load[Math.min(B - 1, b + 1)] - 2 * load[b]); load.set(next); if (r % 24 === 23) yield;
    }
    yield;
    // onto the paper
    const from = L.from ?? 0, to = L.to ?? 1, W0 = L.W / 2, K = Math.ceil(L.W / 0.9);
    for (let i = 0; i <= S; i++) {
      const u = i / S, r = Math.min(rows - 1, i / Q), r0 = r | 0, r1 = Math.min(rows - 1, r0 + 1), rf = r - r0, p = L.press ? L.press(u) : 1, wd = W0 * (0.52 + 0.5 * Math.min(1.1, p)) * (L.fat ? L.fat(u) : 1), wet = L.damp ? L.damp(u) : 1 - 0.8 * u;
      for (let j = 0; j <= K; j++) {
        const q = j / K * (B - 1), b0 = q | 0, b1 = Math.min(B - 1, b0 + 1), bf = q - b0, v = q / (B - 1) * 2 - 1, x = px[i] + nx[i] * v * wd, y = py[i] + ny[i] * v * wd, X = x | 0, Y = y | 0; if (x < 0 || y < 0 || X >= w - 1 || Y >= h - 1) continue;
        const f = lerp(lerp(F[r0 * B + b0], F[r0 * B + b1], bf), lerp(F[r1 * B + b0], F[r1 * B + b1], bf), rf) * sm(1, 1 - Math.min(0.16, (4 + 7 * nz(i * 0.03, v < 0 ? 3 : 8, sd)) / wd), Math.abs(v)), n = Y * w + X, gx = x - X, gy = y - Y, w0 = (1 - gx) * (1 - gy), w1 = gx * (1 - gy), w2 = (1 - gx) * gy, w3 = gx * gy; film[n] += f * w0; cnt[n] += w0; film[n + 1] += f * w1; cnt[n + 1] += w1; film[n + w] += f * w2; cnt[n + w] += w2; film[n + w + 1] += f * w3; cnt[n + w + 1] += w3; if (f > 0.02) { const t = lerp(from, to, clamp(u + lag[b0], 0, 1)) + 0.001; for (let e = 0; e < 4; e++) { const m = n + (e & 1) + (e > 1 ? w : 0); if (!when[m] || t < when[m]) when[m] = t; if (L.red) C[m] = 1; } }
        if (f > 0.4) { const z = wet * (0.25 + 0.75 * sm(-0.2, 0.9, v * side)) * (side ? 1 : 0.5); if (z > wetA[n]) wetA[n] = z; } if (side) { const z = wet * sm(0.42, 1.0, v * side + (mist(x, y) - 0.5) * 0.7); for (let e = 0; e < 4; e++) { const m = n + (e & 1) + (e > 1 ? w : 0); if (z > thin[m]) thin[m] = z; } }
      }
      if (i % 24 === 23) yield;
    }
    // where two strokes cross, the wetter one is seen
    for (let n = 0; n < N; n++) { if (n % 160000 === 159999) yield; if (cnt[n] > 0.04) { const f = film[n] / cnt[n]; if (f > film0[n]) film0[n] = f; film[n] = cnt[n] = 0; } }
    if (L.pool) { // where the hand stops, the ink goes on: a soft black lake
      const [c0, c1] = L.P(L.pool.u ?? 1), R0 = L.pool.r, a0 = L.pool.a || 0, ca = Math.cos(a0), sa = Math.sin(a0), kx = L.pool.k || 1.9, m = Math.ceil(R0 * kx * 1.2);
      for (let y = Math.max(0, (c1 - m) | 0), k = 0; y < Math.min(h, c1 + m); y++) { if (++k % 40 === 0) yield; for (let x = Math.max(0, (c0 - m) | 0); x < Math.min(w, c0 + m); x++) { const dx = x - c0, dy = y - c1, X = (dx * ca + dy * sa) / kx, Y = -dx * sa + dy * ca, d = Math.hypot(X, Y) / R0 + 0.34 * (cloud[((y * 1.7 | 0) & 255) * TN + ((x * 1.7 | 0) & 255)] - 0.5) + 0.1 * (tooth[(y & 255) * TN + (x & 255)] - 0.5); if (d > 1.08) continue; const n = y * w + x, f = 1.4 * sm(1.05, 0.8, d), had = film0[n]; if (f > had) film0[n] = f; const t = lerp(from, to, 0.97); if (!when[n] || had < 0.3) when[n] = t; wetA[n] = Math.max(wetA[n], sm(1, 0.7, d)); } } }
  }
  for (const [cx, cy, r, t, red] of o.drops || []) { const m = Math.ceil(r * 1.5), s = hash((cx * 13 + cy * 7) | 0, 3) * 200; for (let y = Math.max(0, (cy - m) | 0); y < Math.min(h, cy + m); y++) for (let x = Math.max(0, (cx - m) | 0); x < Math.min(w, cx + m); x++) { const an = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy) / (r * (1 + 0.045 * Math.sin(an * 2 + s) + 0.02 * Math.sin(an * 5 + s * 2))), f = 1.3 * sm(1 + 0.8 / r, 1 - 0.8 / r, d); if (f <= 0) continue; const n = y * w + x; if (film0[n] < f) { film0[n] = f; when[n] = t; C[n] = red ? 1 : 0; } } }
  // the bleed: water carries the ink out past the wet side, in fingers
  const c4 = 4, bw = Math.ceil(w / c4), bh = Math.ceil(h / c4); let bl = new Float32Array(bw * bh), tb = new Float32Array(bw * bh), wt = new Float32Array(bw * bh);
  for (let y = 0; y < h; y++) { if (y % 200 === 199) yield; for (let x = 0; x < w; x++) { const n = y * w + x; if (wetA[n]) { const q = ((y / c4) | 0) * bw + ((x / c4) | 0); bl[q] += wetA[n] / 16; if (when[n] > wt[q]) wt[q] = when[n]; } } }
  const rad = Math.max(2, Math.round((o.bleed ?? 0.05) * Math.min(w, h) / c4)), box = (a, b, n, m, sx, sy) => { for (let j = 0; j < m; j++) { let s = 0; for (let i = -rad; i <= rad; i++) s += a[j * sy + clamp(i, 0, n - 1) * sx]; for (let i = 0; i < n; i++) { b[j * sy + i * sx] = s / (2 * rad + 1); s += a[j * sy + Math.min(n - 1, i + rad + 1) * sx] - a[j * sy + Math.max(0, i - rad) * sx]; } } };
  const mx = function* (a) { for (let k = 0; k < rad * 2; k++) { if (k % 4 === 3) yield; let ch = 0; for (let y = 1; y < bh - 1; y++) for (let x = 1; x < bw - 1; x++) { const n = y * bw + x; if (!a[n]) { const v = Math.max(a[n - 1], a[n + 1], a[n - bw], a[n + bw]); if (v) { tb[n] = v; ch = 1; } } } for (let n = 0; n < a.length; n++) if (tb[n]) { a[n] = tb[n]; tb[n] = 0; } if (!ch) break; } }; yield* mx(wt); yield;
  for (let k = 0; k < 2; k++) { box(bl, tb, bw, bh, 1, bw); box(tb, bl, bh, bw, bw, 1); yield; }
  for (let y = 0; y < h; y++) { if (y % 12 === 11) yield; for (let x = 0; x < w; x++) {
    const n = y * w + x, f = film0[n], tt = tooth[(y & 255) * TN + (x & 255)], cl = mist(x, y); let a = 0;
    if (f > 0.02) { const s = f * 1.5 - 0.12 - tt * 0.62; a = sm(0, 0.34, s) * (0.8 + 0.2 * sm(0.25, 0.9, f) - 0.1 * cl * (1 - sm(0.5, 1.1, f))) * (1 - 0.8 * thin[n]); }
    const X = Math.min(bw - 1.001, x / c4), Y = Math.min(bh - 1.001, y / c4), i = X | 0, j = Y | 0, u = X - i, v = Y - j, q = j * bw + i, z = lerp(lerp(bl[q], bl[q + 1], u), lerp(bl[q + bw] || 0, bl[q + bw + 1] || 0, u), v);
    if (z > 0.03) { const e = z * 1.9 - 0.4 * cl - 0.08 * tt, d = sm(0.0, 1.05, e) * 0.86; if (d > a) { a = a + (d - a) * 0.92; if (!when[n]) when[n] = Math.min(1, wt[q] + 0.02); } }
    if (a > 0.012) { A[n] = a * 255; T[n] = clamp(Math.round((when[n] || 1) * 254) + 1, 1, 255); }
  } }
  return { w, h, a: A, t: T, c: C };
}

const COL = [19, 16, 14], BLOOD = [168, 24, 26], ink32 = (c) => c[0] | (c[1] << 8) | (c[2] << 16);
export function inkSheet(o, K) { // K: already worked out by inkJob
  K = K || strokeInk(o); const c = makeCanvas(K.w, K.h), g = c.getContext('2d'), D = g.createImageData(K.w, K.h), P = D.data.buffer ? new Uint32Array(D.data.buffer) : [], ink = ink32(o.col || COL), blood = ink32(BLOOD), N = K.a.length;
  let at = -1; return { c, w: K.w, h: K.h, ink: K, free() { c.width = c.height = 0; }, upto(u, lo = 0) { const z = Math.round(u * 255), l = Math.round(lo * 255), key = z * 256 + l; if (key === at) return c; at = key; const { a, t, c: red } = K; for (let i = 0; i < N; i++) { const q = t[i]; P[i] = q && q <= z && q > l ? (red[i] ? blood : ink) | (a[i] << 24) : 0; } g.putImageData(D, 0, 0); return c; } };
}
