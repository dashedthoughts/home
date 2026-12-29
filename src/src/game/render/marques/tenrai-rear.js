import { clamp, ss, mix, tag } from './tools.js';
import { flow, outline, smax, smin } from './skin.js';
import { bow, lowAt, HEAD, EDGE } from './tenrai-wing.js';

// TENRAI HX, the tail under its lip: two black mouths behind fine mesh, a dark band of carbon right across the car that stands further back than the lip above it,
// one post in the body's colour down the middle, two pipes a side far out in the corners, and between them the tunnels of the floor.
// Metres seen from behind: x from the middle, y above the road. e = what the body lends: Q(x) = where on the plan it is that wide, off(p, d, y) = a point d metres inside the plan there.
const { sin, cos, PI, max, min, hypot, floor } = Math;
const pick = (l, k) => { const i = clamp(floor(k), 0, l.length - 2); return mix(l[i], l[i + 1], k - i); };
/** the last hand's breadth of the deck: one even bow from lamp to lamp, not a wave. R = a row of the body's heights */
export const settle = (R, z) => { if (z > 2.03) { const k = ss(2.03, 2.29, z); R[0] += 0.006 * k; R[1] += 0.005 * k; R[2] += 0.007 * k; R[3] += 0.002 * k; R[4] += 0.002 * k; } return R; };
/** the opening of the tail, from behind: [x, y]. Narrow over the band, wide under it, round about the pipes */
export const MAW = outline([[-0.1, 0.664], [0.5, 0.664], [0.632, 0.662, 0.02], [0.69, 0.55, 0.012], [0.724, 0.54, 0.02], [0.815, 0.4, 0.06], [0.842, 0.29, 0.06], [0.8, 0.24, 0.05], [0.64, 0.232, 0.02], [0.6, 0.1], [-0.1, 0.1]]);
/** the black frame over the engine, from above: [x, z]. Straight sides; its glass; and the dark well round the glass */
export const ENGINE = outline([[-0.1, 0.4], [0.47, 0.4], [0.474, 0.69], [0.44, 0.738], [0.334, 1.134], [0.191, 1.654], [0.146, 1.849, 0.03], [0.1, 1.94, 0.05], [0.045, 1.967], [-0.1, 1.968]]);
export const REAR = outline([[-0.1, 0.906], [0.178, 0.906], [0.256, 0.99], [0.159, 1.53], [0.159, 1.62], [0.158, 1.68], [0.113, 1.886, 0.03], [0.05, 1.927], [-0.1, 1.928]]);
export const WELL = outline([[-0.1, 0.745], [0.324, 0.745], [0.282, 0.975], [0.18, 1.5], [0.164, 1.63], [-0.1, 1.64]]);
/** the mouth on each hip, from above: a ramp that starts at a point and goes down to a black hole looking forward. scoopEnd = where on it the dark begins */
export const SCOOP = outline([[0.647, 1.7], ...flow([[0.662, 1.5], [0.7, 1.32], [0.78, 1.14], [0.868, 1.02]], 8), ...flow([[0.89, 1.03], [0.902, 1.17], [0.897, 1.35], [0.872, 1.49]], 6)]);
export const scoopEnd = (x) => 1.49 + 0.93 * (0.872 - x) - 0.075, scoopDeep = (q) => smin(smin(0.09 * ss(1.02, 1.5, q[2]), smax(0.006, 1.6 * (0.9 - q[0]), 0.02), 0.03), smax(0.01, q[1] - 0.757, 0.03), 0.03);
export function rear(c, { Q, off, at, body, net, height }) {
  const { m, hi, mid, lin, lamps } = c, { PAINT, TRIM, RUBBER, METAL, TAIL: GLOW, LENS, RED } = c, n = (a, b) => (hi ? a : b), on = (x, y, d) => off(Q(max(0.0005, x)), d, y), zAt = (x) => at(Q(max(0.0005, x))).z;
  const brim = (x) => lowAt(min(x, 0.66)) - 0.005 - 0.009 * min(1, x / 0.66) ** 2, seg = [0, 1], quad = (f, a, b, slot) => m.surf(f, a, b, slot);
  m.mirrorX(() => {
    // ---- the dark behind it all, a roof over it, and the mesh a hand's breadth inside
    const X = (a, b, k) => lin(a, b, k);
    quad((x, y) => on(x, mix(0.5, brim(x), y), 0.1), X(0, 0.8, n(12, 6)), seg, RUBBER); quad((x, y) => on(x, mix(0.6, 0.74, y), 0.1), X(0.69, 0.8, 3), seg, RUBBER); quad((x, y) => on(x, mix(0.12, 0.5, y), 0.17), X(0, 0.84, n(12, 6)), seg, RUBBER);
    if (hi) net(Q, 0.066, 0.7, 0.53, 0.675, 0.066, (x) => lowAt(min(x, 0.66)) - 0.009);
    // ---- the bay of the wing: the underside of the deck, a wall in front, a floor that falls away from the mesh, and two sides. Black, so a slot is black and the raised wing stands over a dark hole
    const front = (x) => mix(1.95, 1.89, ss(0.22, 0.32, x)), XB = X(0, 0.664, n(12, 6));
    quad((x, k) => { const e = zAt(x), z = mix(e - bow(x, e) - 0.004, front(x), k); return [x, body(x, z) - EDGE - 0.0015, z]; }, XB, n([0, 0.3, 0.65, 1], [0, 0.5, 1]), RUBBER);
    quad((x, k) => [x, mix(0.45, body(x, front(x)) - EDGE, k), front(x)], XB, seg, RUBBER); quad((x, k) => { const q = on(x, 0.6, 0.1); return [q[0], pick([brim(q[0]), 0.455, 0.45], k * 2), mix(q[2], front(q[0]), k)]; }, XB, [0, 0.5, 1], RUBBER);
    quad((z, k) => [0.664, mix(0.45, body(0.664, z) - EDGE, k), z], [1.89, 2.0, 2.1], seg, RUBBER);
    // ---- a thin rim in the paint along the top of the mesh, that shows when the wing is up
    if (mid) quad((x, k) => on(x, lowAt(x) - mix(0.0035, 0.015, k), 0.088), X(0.05, 0.655, n(12, 6)), seg, PAINT + 0.2);
    // ---- the band: its face leans out over the road, its ends run into the cut of the bumper. A sharp upper edge, a shelf behind it, a soft lower edge
    const xe = (y) => mix(0.812, 0.722, ss(0.4, 0.545, y)), row = [[0.1, 0.549], [0.012, 0.546], [0.002, 0.541], [-0.004, 0.532], [-0.03, 0.452], [-0.037, 0.424], [-0.034, 0.41], [-0.018, 0.4], [0.1, 0.39]], D = row.map((r) => r[0]), Y = row.map((r) => r[1]);
    const band = (u, k, out = 0) => { const y = pick(Y, k), x = u * xe(y), d = pick(D, k), t = ss(0.72, 1, u); return on(x, y, mix(d, max(d, 0.03), t * t) - out); }, U = [...X(0, 0.7, n(7, 4)), ...X(0.7, 1, n(6, 3)).slice(1)];
    const CARBON = RUBBER + 0.33; quad((u, k) => band(u, k), U, [0, 1], RUBBER); quad((u, k) => band(u, k), U, hi ? [1, 2, 3] : [1, 3], TRIM); quad((u, k) => band(u, k), U, hi ? [3, 3.5, 4, 5] : [3, 5], CARBON); quad((u, k) => band(u, k), U, hi ? [5, 6, 7] : [5, 7], TRIM); quad((u, k) => band(u, k), U, [7, 8], RUBBER);
    { // a narrow red reflector let into the band on each side
      const f = (x, k, o) => { const y = mix(0.434, 0.458, k); let a = 3, b = 6; for (let i = 0; i < 14; i++) { const q = (a + b) / 2; if (pick(Y, q) > y) a = q; else b = q; } return band(x / xe(y), a, o); };
      if (mid) quad((x, k) => f(mix(0.33, 0.53, x), mix(-0.16, 1.16, k), 0.0012), X(0, 1, n(5, 3)), seg, RUBBER); quad((x, k) => f(mix(0.334, 0.526, x), k, 0.0026), X(0, 1, n(5, 3)), seg, RED + 0.1); }
    // ---- the pocket of the pipes: walls that run in from the cut of the body to a plate
    { const f = (x, y, d) => on(x, y, d); quad((x, y) => f(mix(0.575, 0.85, x), mix(0.215, 0.41, y), 0.075), X(0, 1, n(5, 3)), seg, RUBBER);
      for (const [x, y] of [[0.762, 0.322], [0.651, 0.322]]) { const z = zAt(x) + 0.028, N = n(26, 10), R = 0.0535, T = lin(0, PI * 2, N + 1), turn = (r, d, slot, K) => quad((a, k) => [x + cos(a) * pick(r, k), y + sin(a) * pick(r, k), z + pick(d, k)], T, K, slot);
        turn([R - 0.004, R], [-0.13, -0.004], METAL + 0.13, seg); turn([R, R - 0.0025, R - 0.0055, R - 0.007], [-0.004, 0, -0.001, -0.007], METAL, hi ? [0, 1, 2, 3] : [0, 3]); turn([R - 0.007, R - 0.01], [-0.007, -0.075], METAL + 0.26, seg); quad((a, r) => [x + cos(a) * r, y + sin(a) * r, z - 0.074], T, [0.0005, R - 0.009], RUBBER); lamps.pipe.push([x, y, z + 0.012]); } }
    // ---- the floor: a great carbon frame a side, the mouth of a tunnel that comes up from under the car
    { const zE = (x) => zAt(x) + 0.032, arc = (p, q, r, k) => X(0, 1, k).map((t) => [(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * q[0] + t * t * r[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * q[1] + t * t * r[1]]);
      const pts = [[0.186, 0.142], ...arc([0.186, 0.35], [0.186, 0.388], [0.224, 0.388], n(5, 2)), ...arc([0.5, 0.388], [0.53, 0.388], [0.542, 0.35], n(5, 2)), [0.612, 0.142]], N = pts.length, I = pts.map((_, i) => i);
      const side = pts.map((_, i) => { const a = pts[max(0, i - 1)], b = pts[min(N - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
      const F = (i, d, back) => { const u = clamp(floor(i), 0, N - 2), t = i - u, a = pts[u], b = pts[u + 1], p = side[u], q = side[u + 1], x = mix(a[0] + p[0] * d, b[0] + q[0] * d, t), y = mix(a[1] + p[1] * d, b[1] + q[1] * d, t); return [x, max(0.142, y), zE(x) - back - 0.1 * (0.4 - y)]; };
      const face = [[0, 0.24, 0, 0.004, RUBBER], [0.003, 0, 0.026, 0.004, RUBBER + 0.33], [0.026, 0.004, 0.034, 0.03, TRIM], [0.034, 0.03, 0.038, 0.2, RUBBER]]; for (const [d0, b0, d1, b1, slot] of mid ? face : [face[0], [0.003, 0, 0.034, 0.004, TRIM], face[3]]) quad((i, k) => F(i, mix(d0, d1, k), mix(b0, b1, k)), I, seg, slot);
      const xo = (y) => mix(0.6, 0.52, (y - 0.142) / 0.21), up = (t) => mix(0.13, 0.36, max(0, t) ** 1.3); quad((t, x) => { const y = up(t), q = mix(0.2, xo(min(y, 0.35)), x); return [q, y, mix(1.62, zE(q) - 0.06, t)]; }, X(0, 1, n(8, 4)), X(0, 1, n(4, 3)), RUBBER); quad((x, t) => { const q = mix(0.19, 0.6, x); return [q, 0.143, mix(zE(q) - 0.06, 1.62, t)]; }, seg, seg, RUBBER); // the tunnel's own roof, carbon in the shade
      // the flap at the bottom of the mouth: a dark blade from side to side with a bare metal strip along the middle of it
      const lip = (x, y0, y1, d0, d1, k) => [x, mix(y0, y1, k), zE(x) - mix(d0, d1, k)]; quad((x, k) => lip(mix(0.19, 0.597, x), 0.142, 0.158, 0.028, 0.03, k), X(0, 1, n(5, 3)), seg, TRIM); quad((x, k) => lip(mix(0.2, mix(0.592, 0.572, k), x), 0.158, 0.212, 0.03, 0.085, k), X(0, 1, n(5, 3)), seg, TRIM);
      quad((x, k) => { const q = lip(mix(0.222, 0.44, x), 0.166, 0.194, 0.038, 0.067, k); q[1] += 0.002; q[2] += 0.002; return q; }, X(0, 1, n(4, 2)), seg, METAL + 0.2);
      if (mid) for (const [x, y1, th] of hi ? [[0.21, 0.222, 0.005], [0.33, 0.34, 0.006], [0.455, 0.34, 0.006]] : [[0.33, 0.34, 0.006], [0.455, 0.34, 0.006]]) { const top = (t) => mix(0.15, y1, t), back = (t) => mix(0.05, 0.1, t); for (const s of [-1, 1]) quad((t, k) => [x + s * th / 2, mix(0.144, y1, t), zE(x) - mix(back(t), 0.42, k)], seg, seg, RUBBER); quad((k, t) => [x + (k - 0.5) * th, top(t), zE(x) - back(t)], seg, seg, RUBBER + 0.33); } // upright fins that stand in the tunnel
      if (mid) for (const x of hi ? [0.16, 0.3, 0.43, 0.56] : [0.16, 0.56]) { const y = (t) => 0.106 + 0.03 * ss(0.55, 1, t), z = (t) => mix(1.68, zE(x) - 0.05, t); for (const s of [-1, 1]) quad((t, k) => [x + s * 0.003, mix(y(t), 0.146, k), z(t)], X(0, 1, 3), seg, RUBBER); quad((t, k) => [x + (k - 0.5) * 0.006, y(t), z(t)], X(0, 1, 3), seg, TRIM); } // and their blades under the floor
      quad((x, k) => { const q = mix(0.6, 0.86, x); return [q, mix(0.15, 0.2, k), mix(1.88, zAt(q) - 0.02, k)]; }, X(0, 1, n(5, 3)), seg, RUBBER);
      if (hi) for (const [a, b] of [[[0.17, 0.362], [0.06, 0.29]], [[0.17, 0.2], [0.06, 0.27]]]) m.tube([[a[0], a[1], 2.2, 0.0055, 0.0055], [b[0], b[1], 2.27, 0.0055, 0.0055]], METAL + 0.1, 2, 6); } // two thin stays a side brace the post
  });
  // ---- the post: a round head under the lip, drawn in towards the band, on through it behind the plate, and a slim foot with the small lamp of the F-cars in it
  { const deepAt = (k) => pick([0.003, 0.003, 0.003, 0.003, 0.003, 0.004, 0.05, 0.1, 0.15, 0.15], min(k, 8)), line = [...HEAD, [0.59, 0.079, 2.318], [0.55, 0.075, 2.327], [0.538, 0.073, 2.318], [0.45, 0.066, 2.318], [0.425, 0.0635, 2.336], [0.36, 0.058, 2.34], [0.3, 0.0585, 2.342], [0.215, 0.0625, 2.342], [0.186, 0.058, 2.341], [0.177, 0.047, 2.336]];
    const L = line.map((_, i) => i).filter((i) => hi || i % 2 === 0 || i === 7), g = (k, j) => { const i = clamp(floor(k), 0, line.length - 2); return mix(line[i][j] || 0, line[i + 1][j] || 0, k - i); }, r = 0.009, f = (u, k) => { const w = g(k, 1), a = clamp(Math.abs(u), 0, 1), s = u < 0 ? -1 : 1, R = min(r, w * 0.6), x = a <= 0.6 ? (a / 0.6) * (w - R) : w - R + R * sin(((a - 0.6) / 0.4) * PI / 2), dz = a <= 0.6 ? 0 : R * (1 - cos(((a - 0.6) / 0.4) * PI / 2)); return [s * x, g(k, 0), g(k, 2) - dz - 0.011 * (x / (w + 0.02)) ** 2 - g(k, 3) * ss(0.045, max(0.046, w), x)]; };
    m.surf(f, n([-1, -0.87, -0.73, -0.6, -0.45, -0.28, 0, 0.28, 0.45, 0.6, 0.73, 0.87, 1], [-1, -0.6, -0.25, 0.25, 0.6, 1]), L, PAINT); for (const s of [-1, 1]) m.surf((d, k) => { const q = f(s, k); return [q[0], q[1], q[2] - deepAt(k) * d]; }, s < 0 ? [1, 0] : [0, 1], L, PAINT); m.surf((x, d) => [x * 0.047, 0.177, 2.327 - 0.14 * d], [-1, 1], seg, PAINT);
    // the lamp: a smoked glass in a black frame, small red cells behind it that burn when the lamps do
    const y0 = 0.272, w = 0.0385, h = 0.0635, z = 2.3445, box = (x0, y1, sx, sy, d, slot) => m.surf((x, y) => [x0 + x * sx, y1 + y * sy, z + d], [-1, 1], [-1, 1], slot); const o = (a) => { const C = cos(a), S = sin(a), e = (C ** 8 + S ** 8) ** -0.125; return [C * e, S * e]; }, T = lin(0, PI * 2, n(25, 9));
    m.surf((a, k) => { const q = o(a), e = pick([0.0045, 0.003, 0], k); return [q[0] * (w + e), y0 + q[1] * (h + e), z + pick([-0.004, 0.002, 0.0025], k)]; }, T, n([0, 1, 2], [0, 2]), TRIM); m.surf((a, k) => { const q = o(a); return [q[0] * w * k, y0 + q[1] * h * k, z + 0.0005]; }, T, [0.001, 1], LENS);
    if (mid) for (let j = 0; j < n(8, 4); j++) for (let i = 0; i < n(4, 2); i++) { const N = n(4, 2), M = n(8, 4); box((i - (N - 1) / 2) * (0.066 / N), y0 + (j - (M - 1) / 2) * (0.116 / M), 0.02 / N, 0.035 / M, 0.0012, GLOW + 0.12); } }
  tag(c, [0, 0.489, 2.329], 1, 'TNR-01', 0.44, 0.092, 0.011);
}
