// SKADI V8, its tail. The shared skin stops just behind the back wheel (E, the car's S.end); from there on everything is here: one sheet from the middle of the tail round the corner to E,
// painted above, dark below. In the paint a long capsule of red light blocks a side, high on the hips, with the deck dipping between them. Under a line that steps up in the middle
// a dark frame with two tiers of slots and a plate between them. Then a bumper in the same bare dark weave as the sweep along the flank, that stands out a little: a red slit at each corner, one outlet in the middle, wider at the top, and on
// either side of it a tall arch with two fins under it. Over it all a thin blade on two legs, and in front of that the window over the engine.
import { ss, mix, clamp, plate } from './tools.js';

const { PI } = Math, line = (P) => { // smooth through [x, value], never past them
  const n = P.length, h = [], d = [], t = []; for (let i = 0; i < n - 1; i++) { h[i] = P[i + 1][0] - P[i][0]; d[i] = (P[i + 1][1] - P[i][1]) / h[i]; }
  t[0] = d[0]; t[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) t[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return (z) => { if (z <= P[0][0]) return P[0][1]; if (z >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (z > P[i + 1][0]) i++; const s = (z - P[i][0]) / h[i], u = 1 - s; return P[i][1] * (1 + 2 * s) * u * u + h[i] * t[i] * s * u * u + P[i + 1][1] * s * s * (3 - 2 * s) - h[i] * t[i + 1] * s * s * u; };
};
export const E = 1.75;
const N = 3.4, Q0 = 0.7, QE = 1.08, ROLL = 0.05; // how square the corner is from above; up to Q0 the sheet is measured straight across the car, from there round the corner to QE
const back = line([[0.1, 2.02], [0.2, 2.052], [0.32, 2.082], [0.4, 2.076], [0.45, 2.068], [0.452, 2.034], [0.6, 2.024], [0.66, 2.01], [0.74, 1.978], [0.8, 1.94], [0.85, 1.905]]); // the tail from the side, on the middle line
const taper = line([[E, 0], [1.85, -0.017], [1.95, -0.044], [2.1, -0.105]]);
const WAIST = 0.45, seam = line([[0, 0.707], [0.462, 0.707], [0.49, 0.698], [0.58, 0.612], [0.612, 0.6], [2, 0.6]]); // where the bumper starts, and where the paint ends
const under = line([[0, 0.118], [0.116, 0.12], [0.128, 0.138], [0.198, 0.276], [0.232, 0.302], [0.4, 0.312], [0.545, 0.304], [0.6, 0.27], [0.652, 0.146], [0.672, 0.126], [2, 0.124]]); // the lower edge: down round the outlet, up over the arches
// the loop of light, seen from behind: a point inboard, a flat top that falls a little to a big round end outboard
const loop = (() => { let P = [[-0.015, 0.52], [0.165, 0.985], [0.5, 1.01], [0.84, 0.95], [0.985, 0.74], [1.005, 0.38], [0.94, 0.07], [0.78, 0], [0.18, 0]]; for (let k = 0; k < 2; k++) P = P.flatMap((a, i) => { const b = P[(i + 1) % P.length]; return [[mix(a[0], b[0], k ? 0.25 : 0.16), mix(a[1], b[1], k ? 0.25 : 0.16)], [mix(a[0], b[0], k ? 0.75 : 0.84), mix(a[1], b[1], k ? 0.75 : 0.84)]]; }); return P.map(([x, y]) => [x - 0.52, y - 0.5]); })();
const LQ = 0.734, LY = 0.711, LW = 0.375, LH = 0.124, SINK = 0.009;

export function rear(c) {
  const { m, Sd, deck, hi, mid, lin, lamps, hw } = c, { PAINT, TRIM, RUBBER, METAL, TAIL, LENS, RED, RIM } = c, CARBON = RUBBER + 0.36, L = hi ? 0.004 : 0.012;
  const top = line([[0, 0.742], [0.42, 0.745], [0.5, 0.764], [0.6, 0.8], [0.68, 0.809], [0.85, 0.806], [QE, c.ys(E)]]);
  /** the sheet: q metres round the tail from the middle, y the height, d = how far it stands off */
  const F = (q, y) => {
    const s = q < 0 ? -1 : 1; q = Math.min(Math.abs(q), QE); y = clamp(y, 0.05, top(q)); const fl = Sd(E, c.hAt(E, y))[0] , h = top(q) - y, bk = back(y) - ROLL * (h < ROLL ? 1 - Math.sqrt(1 - (1 - h / ROLL) ** 2) : 0), out = 0.032 * ss(0.12, 0.3, y) * (1 - ss(WAIST, WAIST + 0.002, y));
    const wide = (z) => fl + taper(z) + out * ss(E, 1.9, z); let f, g, z = bk;
    const round = (th) => { f = Math.cos(th) ** (2 / N); g = Math.sin(th) ** (2 / N); z = mix(E, bk, g); return f * wide(z); };
    const x = Math.min(q, Q0), th = () => Math.acos(clamp(f, 0, 1) ** (N / 2)); for (let i = 0; i < 5; i++) { f = Math.min(0.98, x / wide(z)); g = (1 - f ** N) ** (1 / N); z = mix(E, bk, g); }
    return [s * round(q > Q0 ? th() * (1 - (q - Q0) / (QE - Q0)) : th()), y, z];
  };
  const G = (q, y, d = 0) => { const p = F(q, y); if (!d) return p; const e = 0.004, a = F(q - e, y), b = F(q + e, y), u = F(q, Math.max(0.06, y - e)), v = F(q, y + e), A = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], B = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l = Math.hypot(...n) || 1; return [p[0] + (n[0] / l) * d, p[1] + (n[1] / l) * d, p[2] + (n[2] / l) * d]; };
  const range = (n) => Array.from({ length: n + 1 }, (_, i) => i), at = (P) => (i) => { const n = P.length, i0 = Math.floor(i + 1e-9), a = P[((i0 % n) + n) % n], b = P[((i0 + 1) % n + n) % n]; return [mix(a[0], b[0], i - i0), mix(a[1], b[1], i - i0)]; };
  const quad = (P, slot, d = 0, nq = 5, ny = 2) => m.surf((s, t) => G(mix(mix(P[0][0], P[1][0], s), mix(P[3][0], P[2][0], s), t), mix(mix(P[0][1], P[1][1], s), mix(P[3][1], P[2][1], s), t), d), lin(0, 1, hi ? nq : Math.max(2, Math.ceil(nq / 2))), lin(0, 1, ny), slot);
  const strip = (q0, q1, y0, y1, slot, d, nq, ny, qs) => m.surf((q, t) => G(q, mix(y0(q), y1(q), t), d), qs || lin(q0, q1, hi ? nq : Math.max(2, Math.ceil(nq * 0.5))), Array.isArray(ny) ? (hi ? ny : ny.filter((_, i) => i % 2 === 0 || i === ny.length - 1)) : lin(0, 1, ny), slot);
  const wall = (P, d0, d1, slot) => { const f = at(P); m.surf((i, k) => G(...f(i), mix(d0, d1, k)), range(P.length), [0, 1], slot); };

  // THE DECK behind E: from the last station of the shared deck back to the top edge of the tail
  const xs = deck(E, 1)[0], qs = hi ? [...lin(0, 0.42, 6), ...lin(0.46, 0.7, 9), ...lin(0.74, QE, 9)] : mid ? [0, 0.42, 0.5, 0.56, 0.62, 0.7, 0.8, 0.9, QE] : [0, 0.45, 0.62, 0.8, QE];
  m.mirrorX(() => {
    m.surf((q, t) => { const p = F(q, 9), w = clamp(p[0] / xs, 0, 1), a = deck(E, w); return [mix(a[0], p[0], t), mix(a[1], p[1], t * t * (2 - t) * 0.5 + t * 0.5), mix(a[2], p[2], t)]; }, qs, hi ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1], PAINT);
    // THE PAINT: a lip in the middle, and round the lamp as one ring from the loop out to the edges of the panel
    const vv = [0, 0.3, 0.5, 0.65, 0.78, 0.88, 0.95, 0.985, 1]; strip(0, 0.44, seam, top, PAINT, 0, 6, vv);
    const lamp = (r, w = 0) => loop.map(([x, y]) => [LQ + x * (LW * r) - Math.sign(x) * w * 0, LY + y * (LH * r)]), out = []; { const st = hi ? 10 : 4; for (let i = 0; i < st; i++) out.push([0.44, mix(seam(0.44), top(0.44), i / st)]); const n = hi ? 26 : 8; for (let i = 0; i < n; i++) { const q = mix(0.44, QE, i / n); out.push([q, top(q)]); } for (let i = 0; i < st; i++) out.push([QE, mix(top(QE), seam(QE), i / st)]); for (let i = 0; i < n; i++) { const q = mix(QE, 0.44, i / n); out.push([q, seam(q)]); } }
    const ang = (p) => Math.atan2((p[1] - LY) / LH, (p[0] - LQ) / LW), edge = (P, a) => { for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], A = [Math.cos(a) * LW, Math.sin(a) * LH], u = [p[0] - LQ, p[1] - LY], v = [q[0] - p[0], q[1] - p[1]], D = A[0] * -v[1] + A[1] * v[0]; if (Math.abs(D) < 1e-9) continue; const r = (u[0] * -v[1] + u[1] * v[0]) / D, s = (A[0] * u[1] - A[1] * u[0]) / D; if (r > 0 && s >= -1e-6 && s <= 1 + 1e-6) return [LQ + A[0] * r, LY + A[1] * r]; } return P[0]; };
    const hole = lamp(1), O = at(out), I = at(out.map((p) => edge(hole, ang(p)))); // every point of the outer edge, and the point of the loop that lies on the way to it
    m.surf((i, k) => { const a = I(i), b = O(i); return G(mix(a[0], b[0], k), mix(a[1], b[1], k), -SINK * (1 - ss(0, 0.34, k))); }, range(out.length), hi ? [0, 0.17, 0.36, 0.6, 0.8, 0.93, 1] : [0, 0.6, 1], PAINT);
    // THE LAMP, sunk a little into a soft hollow of the hip: a hairline of black, a broad ring of light blocks, and inside it a dark hollow with red ribs under one bright bar
    { const G0 = G, G1 = (q, y, d = 0) => G0(q, y, d - SINK), n = loop.length, A = at(lamp(1)), f = (i, r) => { const p = A(i), x = p[0] - LQ, y = p[1] - LY, l = Math.hypot(x / LW, y / LH); return [LQ + x - (x / LW / l) * r * 1.15, LY + y - (y / LH / l) * r]; };
      const ring = (r0, r1, d0, d1, slot) => m.surf((i, k) => G1(...f(i, mix(r0, r1, k)), mix(d0, d1, k)), range(n), [0, 1], slot), floor = (r, d) => m.surf((i, k) => { const p = f(i, r); return G1(mix(LQ, p[0], k), mix(LY, p[1], k), d); }, range(n), [0, 1], RUBBER);
      if (hi) ring(-0.001, 0.004, 0.0005, -0.007, RUBBER); ring(hi ? 0.004 : 0, 0.033, -0.007, -0.015, hi ? RED : TAIL); if (hi) { ring(0.033, 0.036, -0.015, -0.05, RUBBER); floor(0.036, -0.05); } else floor(0.033, -0.015);
      const seg = (P, slot, d, k = 2) => m.surf((s, t) => G1(mix(mix(P[0][0], P[1][0], s), mix(P[3][0], P[2][0], s), t), mix(mix(P[0][1], P[1][1], s), mix(P[3][1], P[2][1], s), t), d), lin(0, 1, k), [0, 1], slot);
      if (hi) { // thirty blocks of light, evenly round the ring
        const K = 30, P = Array.from({ length: n * 4 + 1 }, (_, i) => f(i / 4, 0.018)), D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = D[D.length - 1], I = (s) => { s = clamp(s, 0, T - 1e-6); let i = 0; while (D[i + 1] < s) i++; return (i + (s - D[i]) / (D[i + 1] - D[i] || 1)) / 4; };
        for (let k = 0; k < K; k++) m.surf((a, b) => G1(...f(I(((k + 0.09 + 0.82 * a) / K) * T), 0.0075 + 0.022 * b), -0.0045 - 0.006 * b - 0.003 * Math.max(Math.abs(2 * a - 1), Math.abs(2 * b - 1)) ** 4), [0, 0.5, 1], [0, 0.5, 1], TAIL);
        seg([[LQ - 0.12, LY + 0.004], [LQ + 0.11, LY + 0.002], [LQ + 0.11, LY + 0.009], [LQ - 0.12, LY + 0.011]], METAL, -0.026, 7);
        for (let k = 0; k < 13; k++) { const q = LQ - 0.112 + k * 0.0175; seg([[q, LY - 0.025], [q + 0.008, LY - 0.025], [q - 0.003, LY + 0.001], [q - 0.011, LY + 0.001]], RED, -0.034); seg([[q, LY + 0.013], [q + 0.005, LY + 0.013], [q + 0.015, LY + 0.028], [q + 0.01, LY + 0.028]], TRIM, -0.036); }
      } }
    { const p = G(LQ, LY, 0.02); lamps.tail.push(p); }

    // THE DARK FRAME: its slots are real holes with a wall round them and a black floor
    const d = 0, up = [[0.2, 0.589], [0.522, 0.589], [0.466, 0.674], [0.2, 0.674]], lo = [[0.2, 0.468], [0.895, 0.468], [0.83, 0.564], [0.2, 0.564]];
    const y = (v) => () => v, far = (yy) => mix(0.895, 0.83, clamp((yy - 0.468) / 0.096, 0, 1)), inn = (yy) => mix(0.522, 0.466, clamp((yy - 0.589) / 0.085, 0, 1));
    strip(0, QE, y(WAIST + 0.002), y(0.468), TRIM, d, 25, 2); strip(0.2, 0.83, y(0.564), y(0.589), TRIM, d, 12, 2); // under the slots, and between the two tiers
    quad([[0.165, 0.468], [0.2, 0.468], [0.2, 0.674], [0.165, 0.674]], TRIM, d, 2, 2); strip(0, 0.466, y(0.674), seam, TRIM, d, 8, 2);
    m.surf((yy, k) => G(mix(far(yy), QE, k), yy, d), [0.468, 0.5, 0.532, 0.564], lin(0, 1, hi ? 7 : 3), TRIM); strip(0.83, QE, y(0.564), y(0.6), TRIM, d, 7, 2);
    m.surf((yy, k) => { let a = 0.4, b = 1; for (let i = 0; i < 14; i++) { const h = (a + b) / 2; if (seam(h) > yy) a = h; else b = h; } const e = yy > 0.7 ? 0.48 : a; return G(mix(inn(yy), Math.max(e, inn(yy)), k), yy, d); }, [0.601, 0.612, 0.635, 0.66, 0.674, 0.69, 0.7065], [0, 1], TRIM); strip(0.505, 0.83, y(0.589), (q) => Math.min(0.602, seam(q)), TRIM, d, 7, 2);
    for (const P of [up, lo]) { const [a, b, e, g] = P, far1 = P === lo ? 11 : 7, R = P === lo ? 0.034 : 0.03, toward = (p, q, r) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [mix(p[0], q[0], r / l), mix(p[1], q[1], r / l)]; }, arc = (p, q0, q1) => { const A = toward(p, q0, R), B = toward(p, q1, R); return (hi ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1]).map((t) => [mix(mix(A[0], p[0], t), mix(p[0], B[0], t), t), mix(mix(A[1], p[1], t), mix(p[1], B[1], t), t)]); };
      const c0 = mid ? arc(b, a, e) : [b], c1 = mid ? arc(e, b, g) : [e], q0 = lin(0, 1, hi ? far1 : 4), along = [...q0.slice(0, -1).map((t) => [mix(a[0], c0[0][0], t), a[1]]), ...c0, ...c1, ...q0.slice(1).map((t) => [mix(c1[c1.length - 1][0], g[0], t), e[1]])];
      if (mid) for (const [p, C] of [[b, c0], [e, c1]]) { const f = at(C); m.surf((i, k) => { const v = f(Math.min(i, C.length - 1 - 1e-6)); return G(mix(p[0], v[0], k), mix(p[1], v[1], k)); }, range(C.length - 1), [0, 1], TRIM); } // its outer corners are round
      wall(along, 0, -0.1, RUBBER); m.surf((s, t) => G(mix(mix(a[0], b[0], s), mix(g[0], e[0], s), t), mix(a[1], e[1], t), mix(-0.1, -0.022, t)), q0, [0, 1], RUBBER); // black, hung so that it lies in its own shade
      if (hi) { const f = at(along), mx = (a[0] + b[0]) / 2, my = (a[1] + g[1]) / 2; m.surf((i, k) => { const p = f(i), dx = p[0] - mx, dy = (p[1] - my) * 5, l = Math.hypot(dx, dy) || 1; return G(p[0] + (dx / l) * 0.006 * k, p[1] + (dy / l) * 0.006 * k, 0.0035 * (1 - (2 * k - 1) ** 2)); }, range(along.length), [0, 0.5, 1], TRIM); } }

    // THE BUMPER, a finger further out than the frame; its lower edge rolls out over the arches
    const bq = hi ? [0, 0.06, 0.116, 0.128, 0.16, 0.198, 0.214, 0.232, 0.3, 0.4, 0.5, 0.545, 0.575, 0.6, 0.625, 0.652, 0.672, 0.72, 0.77, 0.82, 0.86, 0.9, 0.94, 0.98, 1.03, QE] : mid ? [0, 0.116, 0.198, 0.232, 0.4, 0.545, 0.6, 0.652, 0.75, 0.85, 0.95, QE] : [0, 0.12, 0.22, 0.56, 0.66, 0.85, QE];
    const lipD = (q, t) => 0.014 * Math.exp(-((t / 0.16) ** 2)) * ss(0.12, 0.2, q) * (1 - ss(0.62, 0.7, q)); m.surf((q, t) => G(q, mix(under(q), WAIST, t), lipD(q, t)), bq, hi ? [0, 0.06, 0.14, 0.26, 0.45, 0.72, 1] : [0, 0.2, 0.6, 1], CARBON);
    m.surf((q, k) => { const a = F(q, WAIST), b = F(q, WAIST + 0.0025); return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]; }, hi ? lin(0, QE, 20) : bq, [0, 1], RUBBER);
    // the floor behind the wheels: level in the middle and at the sides, rising into the two arches
    m.surf((q, t) => { const p = G(q, under(q), lipD(q, 0)), X = Math.min(p[0], hw(E) - 0.03); return [mix(X, p[0], t), mix(0.142, under(q), t * t * (3 - 2 * t)), mix(1.7, p[2], t)]; }, bq, hi ? [0, 0.3, 0.65, 1] : [0, 0.5, 1], RUBBER);
    if (mid) for (const x of [0.315, 0.47]) plate(c, m, x, [[1.8, 0.128], [2.035, 0.12], [2.05, 0.132], [2.05, 0.272], [2.035, 0.276], [1.9, 0.18]], 0.009, METAL); // two fins a side
    // the black corner of the floor, sweeping down and forward to the wheel
    { const hiY = line([[0.64, 0.186], [0.72, 0.205], [0.84, 0.232], [0.95, 0.268], [QE, 0.29]]); strip(0.64, QE, under, hiY, RUBBER, L, 14, 3, hi ? 0 : mid ? [0.64, 0.652, 0.75, 0.85, 0.95, QE] : [0.62, 0.66, 0.85, QE]); strip(0, 0.22, under, () => 0.297, RUBBER, L, 8, 2, hi ? 0 : [0, 0.12, 0.22]); strip(0, 0.152, () => 0.28, () => 0.35, RUBBER, L, 5, 2); }
    // a slit low at each corner: dark, both ends round, a red light along it
    { const slit = (q0, q1, h, slot, l) => m.surf((s, k) => { const q = mix(q0, q1, s), e = Math.min(1, Math.min(s, 1 - s) * (q1 - q0) / h), r = Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)); return G(q, mix(0.328, 0.366, (q - 0.65) / 0.27) + (2 * k - 1) * h * r, l); }, hi ? [0, 0.02, 0.05, 0.1, 0.25, 0.4, 0.55, 0.7, 0.9, 0.95, 0.98, 1] : [0, 0.08, 0.5, 0.92, 1], hi ? [0, 0.5, 1] : [0, 1], slot); slit(0.65, 0.92, 0.0235, RUBBER, L * 0.6); slit(0.672, 0.905, 0.0125, hi ? RED : TAIL, L * 0.6 + (hi ? 0.0025 : 0.008)); }
    if (mid) quad([[0.985, 0.392], [1.05, 0.392], [1.05, 0.41], [0.985, 0.41]], RED, L, 3); // and a small one in the flank
  });
  // the skin between the arch and E is dark below the same line
  m.mirrorX(() => m.surf((z, t) => { const y = mix(WAIST, 0.6, t), p = Sd(z, c.hAt(z, y)); return [p[0] + (z > E ? -0.003 : 0.0015 + 0.0015 * ss(0, 0.04, E - z)), y, p[2]]; }, [1.653, 1.67, 1.69, 1.705, 1.716, 1.7249, 1.728, 1.74, E, E + 0.007], lin(0, 1, hi ? 9 : 4), TRIM));
  m.mirrorX(() => m.surf((z, t) => { const y = mix(Math.max(c.low(z), 0.125), 0.291, t), p = Sd(z, c.hAt(z, y)); return [p[0] + (hi ? 0.0035 : 0.012), y, p[2]]; }, [1.653, 1.67, 1.69, 1.705, 1.716, 1.7249, 1.728, 1.74, E, E + 0.007], lin(0, 1, hi ? 5 : 2), RUBBER)); // and black again low down, on to the wheel
  m.mirrorX(() => m.surf((z, t) => { const y = mix(0.289, WAIST + 0.002, t), p = Sd(z, c.hAt(z, y)); return [p[0] + (hi ? 0.0025 : 0.012), y, p[2]]; }, [1.68, 1.69, 1.705, 1.716, 1.7249, 1.728, 1.74, E, E + 0.007], lin(0, 1, hi ? 5 : 2), CARBON)); // the bumper's own weave between the two
  // the plate between the slots, blank, in a shallow recess
  { const P = [[-0.165, 0.468], [0.165, 0.468], [0.165, 0.674], [-0.165, 0.674]]; wall(P, 0, -0.03, RUBBER); quad(P, RUBBER, -0.03, 3, 2); quad([[-0.15, 0.488], [0.15, 0.488], [0.15, 0.645], [-0.15, 0.645]], RIM, -0.012, 3, 2); }
  // THE OUTLET: one, wider at the top, in a polished frame with round corners, and dark a long way in
  { const trap = (w1, w0, y1, y0, r) => { const C = [[-w0, y0], [w0, y0], [w1, y1], [-w1, y1]], out = []; for (let i = 0; i < 4; i++) { const p = C[i], a = C[(i + 3) % 4], b = C[(i + 1) % 4], u = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) / l) * r, p[1] + ((q[1] - p[1]) / l) * r]; }, A = u(a), B = u(b); for (const t of hi ? [0, 0.25, 0.5, 0.75, 1] : [0, 1]) out.push([mix(mix(A[0], p[0], t), mix(p[0], B[0], t), t), mix(mix(A[1], p[1], t), mix(p[1], B[1], t), t)]); } return out; };
    const A = at(trap(0.182, 0.104, 0.362, 0.156, 0.03)), B = at(trap(0.138, 0.08, 0.334, 0.196, 0.024)), n = hi ? 20 : 8, z = F(0, 0.26)[2], K = [[0, -0.01], [0.04, 0.018], [0.25, 0.026], [0.8, 0.022], [1, 0.012]], zz = line(K);
    m.surf((i, k) => { const a = A(i), b = B(i); return [mix(a[0], b[0], k), mix(a[1], b[1], k), F(a[0], a[1])[2] * (1 - k) + z * k + zz(k)]; }, range(n), hi ? K.map((v) => v[0]) : [0, 0.1, 1], RIM);
    m.surf((i, k) => { const b = B(i), s = 1 - 0.08 * k; return [b[0] * s, 0.265 + (b[1] - 0.265) * s, z + 0.012 - 0.16 * k]; }, range(n), [0, 0.25, 1], METAL); m.surf((i, k) => { const b = B(i); return [b[0] * 0.92 * k, 0.265 + (b[1] - 0.265) * 0.92 * k, z - 0.146]; }, range(n), [0, 1], RUBBER); lamps.pipe.push([0, 0.25, z + 0.03]); }

  // THE BLADE: thin, nearly as wide as the car, level in the middle; its outer thirds step up and are turned to the air, with free round tips. Two flat legs lean back from the deck, pass through it and stand proud of its back edge
  const by = (x) => 0.85 + 0.044 * ss(0.46, 0.68, x) - 0.042 * ss(0.76, 0.9, x), z0 = line([[0, 1.81], [0.5, 1.79], [0.75, 1.73], [0.9, 1.7]]), z1 = line([[0, 2.092], [0.5, 2.085], [0.62, 2.04], [0.8, 1.95], [0.9, 1.86]]);
  const wing = (X, a) => { const x = Math.abs(X) / 0.9, t = 0.5 + 0.5 * Math.cos(a), tip = Math.sqrt(Math.max(0, 1 - x ** 20)), z = mix(z0(x * 0.9), z1(x * 0.9), 0.5 + (t - 0.5) * (0.3 + 0.7 * tip)), up = 0.0095 * Math.sin(a) * (0.15 + 0.85 * tip); return [X, by(x * 0.9) + up - 0.05 * t * (1 - t) + 0.045 * t * t, z]; }, split = (a) => mix(0.75, 0.64, 0.5 + 0.5 * Math.cos(a)), aa = lin(0, PI * 2, hi ? 18 : 8);
  m.surf((x, a) => wing(x * split(a), a), lin(-1, 1, hi ? 23 : mid ? 11 : 7), aa, PAINT); m.mirrorX(() => m.surf((x, a) => wing(mix(split(a), 0.9, x), a), hi ? [0, 0.2, 0.4, 0.6, 0.75, 0.86, 0.93, 0.97, 0.99, 1] : [0, 0.6, 1], aa, TRIM)); // its ends are black
  m.mirrorX(() => plate(c, m, 0.094, [[1.69, 0.735], [1.93, 0.725], [2.045, 0.872], [2.098, 0.932], [2.094, 0.952], [2.03, 0.94], [1.9, 0.85], [1.84, 0.785], [1.69, 0.768]], 0.024, RUBBER));
}

/** the black spine: a long strip down the roof with round ends, a narrow bar of paint across it, slatted behind the door, then the window over the engine, narrow and round in front, flaring to two points at the back, and the hollows the legs stand in. off = the painted dome, lifted */
export function engine(c, off) {
  const { m, deck, hi, mid, lin } = c, { TRIM, RUBBER, LENS } = c, l = hi ? 0.0125 : 0.017;
  const on = (z, x, d) => { const side = x < 0 ? -1 : 1; x = Math.abs(x); let a = 0, b = PI / 2; for (let i = 0; i < 14; i++) { const h = (a + b) / 2; if (off(z, h, 0)[0] > x) a = h; else b = h; } const p = off(z, (a + b) / 2, d); p[0] = p[0] * side - 0.0004; return p; }, low = (x, z, d = 0.002) => { const a = on(Math.min(z, 1.87), x, l + d), b = deck(z, Math.abs(x) / deck(z, 1)[0]); return [x - 0.0004, Math.max(a[1], b[1] + 0.004 + d), z]; };
  const ws = line([[-0.4, 0.18], [0.45, 0.18], [0.65, 0.16], [0.86, 0.12]]), w = line([[0.9, 0.085], [0.96, 0.114], [1.07, 0.136], [1.25, 0.156], [1.42, 0.18], [1.52, 0.202]]);
  m.mirrorX(() => {
    for (const [a, b, e, f, n] of [[-0.463, 0.07, 0.172, 0, 13], [0.228, 0, 0.858, 0.06, 15]]) m.surf((t, u) => { const z = mix(a + b * u ** 4, e - f * u ** 3, t); return on(z, u * ws(z), l); }, lin(0, 1, hi ? n : 5), hi ? [0, 0.3, 0.6, 0.8, 0.92, 1] : [0, 0.6, 1], RUBBER);
    if (hi) { m.surf((t, u) => on(mix(-0.41 + 0.03 * u ** 4, 0.12, t), u * 0.135, l + 0.002), lin(0, 1, 9), [0, 0.5, 0.85, 1], TRIM); for (let k = 0; k < 11; k++) m.surf((u, e) => { const z = 0.3 + k * 0.044 + 0.024 * e; return on(z, u * (ws(z) - 0.025), l + 0.002 + 0.007 * e); }, lin(0, 1, 4), [0, 1], TRIM); }
    const zz = (t, u) => mix(0.893 + 0.05 * u ** 3, 1.5 - 0.02 * (1 - u * u), t);
    m.surf((t, u) => { const z = zz(t, u); return on(z, u * w(z), l); }, lin(0, 1, hi ? 12 : 5), hi ? [0, 0.35, 0.7, 0.9, 1] : [0, 0.6, 1], LENS); // the glass
    m.surf((t, u) => { const z = mix(0.942, 1.56, t); return low(w(z) + mix(-0.013, 0.012 + 0.012 * ss(1.35, 1.55, z), u), z, 0.004); }, lin(0, 1, hi ? 14 : 5), [0, 1], TRIM); m.surf((u, k) => on(zz(0, u) - 0.012 + 0.026 * k, u * (w(0.942) + 0.01), l + 0.004), lin(0, 1, hi ? 7 : 3), [0, 1], TRIM); // its frame
    if (hi) for (let k = 1; k < 6; k++) m.surf((u, e) => { const z = 0.95 + 0.095 * k + 0.012 * e; return on(z, u * (w(z) - 0.01), l + 0.003 + 0.004 * e); }, lin(0, 1, 4), [0, 1], TRIM);
    if (mid) { m.surf((u, t) => low(u * 0.202, mix(1.475, 1.535 + 0.045 * (1 - Math.abs(u) ** 2.5), t), 0.007), lin(0, 1, hi ? 9 : 4), [0, 0.5, 1], RUBBER); // its open back edge, a black crescent
      m.surf((t, u) => low(mix(0.107, mix(0.125, 0.236, t), u), mix(1.56, 1.735, t)), lin(0, 1, 5), [0, 0.5, 1], RUBBER); } // and a black hollow outboard of each leg
  });
}

/** the vent on top of each hip: three sides, the straight one inboard, the outer one a bow, slats lying across it. over = the skin seen from above */
export function hips(c, over) {
  const { m, hi, lin } = c, { TRIM, RUBBER } = c, o = line([[1.16, 0.7], [1.24, 0.785], [1.36, 0.85], [1.5, 0.872], [1.6, 0.835], [1.66, 0.78], [1.72, 0.665]]), i = (z) => mix(0.683, 0.645, (z - 1.16) / 0.56), P = (z, k, d) => { const p = over(c, z, mix(i(z), o(z), k)); return [p[0], p[1] + d, p[2]]; };
  m.mirrorX(() => { m.surf((s, k) => P(mix(1.16, 1.72, s), k, hi ? 0.004 : 0.014), hi ? [0, 0.05, 0.12, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.88, 0.94, 1] : [0, 0.15, 0.4, 0.7, 0.88, 1], lin(0, 1, hi ? 6 : 3), RUBBER);
    if (hi) for (let n = 0; n < 8; n++) m.surf((k, e) => { const z = 1.225 + n * 0.056 + 0.05 * (0.5 - k) + 0.026 * e; return P(clamp(z, 1.17, 1.71), k, 0.005 + 0.008 * e); }, lin(0.04, 0.96, 5), [0, 1], TRIM); });
}
