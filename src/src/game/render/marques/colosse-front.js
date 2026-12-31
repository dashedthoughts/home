// COLOSSE: the front. An upright mouth that stands before the face, four square lights a side behind clear glass under a fold of the wing, and in each corner two openings, one
// above the other, with a bright blade between them. Places from photographs, depths by eye where the table says so. F = the kit of colosse.js. Metres, forward is -z.
import { ss, mix, clamp } from './tools.js';
import { wall, push, shrink, round } from './cage.js';
const { PI, cos, sin, abs, max, min, hypot } = Math, XY = [0, 1];
export const night = (T) => T.map(([a, b, d, s]) => [...[a, b, d].map((p) => [p[0], p[1], p[2], 0, -0.95, -0.3]), s === 3 ? 3.3 : s]);
/** the outer edge of the mouth, from the top in the middle down to the foot */
const RING = [[0, 0.589, -2.198], [0.064, 0.58, -2.196], [0.118, 0.558, -2.204], [0.154, 0.526, -2.222], [0.183, 0.481, -2.241], [0.197, 0.432, -2.253], [0.199, 0.378, -2.26], [0.19, 0.315, -2.264], [0.171, 0.247, -2.271], [0.153, 0.194, -2.281], [0.135, 0.166, -2.288], [0.1, 0.16, -2.292], [0.05, 0.165, -2.294], [0, 0.172, -2.295]];
const LAMP = [[0.458, 0.608], [0.592, 0.626], [0.766, 0.64], [0.867, 0.643], [0.886, 0.627], [0.882, 0.591], [0.836, 0.563], [0.719, 0.546], [0.615, 0.539], [0.517, 0.534]], EYES = [[0.56, 0.587, -1.934], [0.651, 0.594, -1.89], [0.742, 0.603, -1.862], [0.832, 0.611, -1.834]];
const UPPER = [[0.312, 0.283, 0.01], [0.345, 0.345, 0.02], [0.4, 0.372, 0.03], [0.6, 0.384, 0.05], [0.839, 0.38, 0.02], [0.868, 0.35, 0.02], [0.866, 0.294, 0.01], [0.651, 0.284], [0.4, 0.27]], LOWER = [[0.295, 0.2, 0.01], [0.31, 0.221], [0.386, 0.246], [0.651, 0.259], [0.875, 0.268, 0.01], [0.885, 0.21, 0.03], [0.8, 0.182, 0.05], [0.4, 0.178, 0.02]];
/** the upper edge of the black lip beside the mouth */
const lipY = (x) => (x < 0.2 ? 0.168 : x < 0.289 ? mix(0.168, 0.203, (x - 0.2) / 0.089) : mix(0.203, 0.241, (x - 0.289) / 0.097));
const glass = (x) => -2.005 + 0.22 * (x - 0.48) + 0.5 * (x - 0.48) ** 2;

export function frontCut(F) {
  const { sk, half, pane, R, hi, some, move, S, lin, noseZ, PAINT, TRIM, RUBBER, METAL } = F, ahead = (x, y, z) => z < -1.6;
  sk.cut([[-0.2, 0.02], [0.2, 0.02], [0.2, 0.168], [-0.2, 0.168]], XY, ahead, TRIM); sk.cut([[0.2, 0.02], [0.99, 0.02], [0.99, 0.265], [0.9, 0.264], [0.651, 0.256], [0.386, 0.241], [0.289, 0.203], [0.2, 0.168]], XY, ahead, TRIM); // the lip, and everything under the blade
  // the face behind the mouth: open, and dark
  { const O = [...RING.map((p) => [p[0] * 0.935, mix(0.37, p[1], 0.965)]), [-0.2, 0.17], [-0.2, 0.575]].filter((p) => p[0] > 0.001 || p[0] < 0), { out, rim } = sk.cut(O, XY, ahead), deep = (p) => [p[0], p[1], p[2] + 0.2]; half.push(...night([...wall(rim, deep, RUBBER), ...move(out, deep, RUBBER)])); }
  const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const p = P[i], q = P[j]; if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) c = !c; } return c; };
  // the two openings in the corner: the paint turns in 1 cm, then a deep dark box
  for (const O of [UPPER, LOWER]) { const { out, rim } = sk.cut(R(O), XY, ahead), lip = (p) => [p[0], p[1], p[2] + 0.014], deep = (p) => [p[0] * 0.97, p[1], p[2] + 0.2]; half.push(...wall(rim, lip, O === UPPER ? PAINT : TRIM), ...wall(push(rim, lip), (p) => [p[0] * 0.985, p[1], p[2] + 0.07], TRIM), ...night(move(out, deep, RUBBER)));
    if (hi) { const top_ = O === UPPER ? 0.386 : 0.268, low = O === UPPER ? 0.27 : 0.178; for (const s of [-1, 1]) for (let k = -4; k < 26; k++) { const run = lin(low, top_, 9).map((y) => [0.31 + k * 0.024 + s * (y - low) * 0.8, y]).filter(([x, y]) => inside(R(O), x, y)); if (run.length > 1) S((i, h) => { const [x, y] = run[i]; return [x + 0.0016 * h, y, noseZ(x, y) + 0.06]; }, run.map((_, i) => i), [-1, 1], METAL, [0, 0.1, -1]); } } }
  // THE LAMP: the glass lies up to 4 cm under the fold of the wing; behind it a black bowl
  { const { out, rim } = sk.cut(R(LAMP), XY, ahead), to = (p) => [p[0], p[1], max(p[2] + 0.002, glass(p[0]))], deep = (p) => [p[0], mix(0.592, p[1], 0.94), max(p[2] + 0.03, glass(p[0]) + 0.13)]; half.push(...wall(rim, to, (hi ? TRIM : RUBBER)), ...wall(push(rim, to), deep, TRIM), ...night(move(out, deep, RUBBER))); if (some) pane.push(...move(out, to, METAL)); }
  // the hollow triangle between the lamp and the mouth, under the fold
  if (some) { const { out, rim } = sk.cut([[0.31, 0.601], [0.4575, 0.6085], [0.5165, 0.5335], [0.41, 0.562]], XY, ahead), deep = (p) => [p[0], p[1] - 0.004, p[2] + 0.13 * ss(0.3, 0.46, p[0])]; half.push(...wall(rim, deep, RUBBER), ...night(move(out, deep, RUBBER))); }
  void clamp; void shrink; void round;
}

export function frontIn(F) {
  const { sk, half, hi, some, fine, far, lin, S, line, lamps, noseZ, LENS, HEAD, DRL, RIM, TRIM, METAL, RUBBER, PAINT, BLUE } = F, FRONT = [0, 0.15, -1];
  let CORNER = 0.2;
  // THE MOUTH: a bright ring 2 cm wide, broader at the foot, that leans back; from it a skirt of paint runs back to the face
  { const at = (i) => { const L = RING.length, k = clamp(Math.floor(i), 0, L - 2), t = i - k, a = k ? RING[k - 1] : [-RING[1][0], RING[1][1], RING[1][2]], b = RING[k], c = RING[k + 1], e = k < L - 2 ? RING[k + 2] : c; return [0, 1, 2].map((d) => 0.5 * (2 * b[d] + (c[d] - a[d]) * t + (2 * a[d] - 5 * b[d] + 4 * c[d] - e[d]) * t * t + (3 * b[d] - a[d] - 3 * c[d] + e[d]) * t ** 3)); }, N = RING.length - 1, I = lin(0, N, hi ? 40 : some ? 14 : 8), w = (p) => mix(0.02, 0.034, ss(0.3, 0.18, p[1])), nrm = (i) => { const a = at(max(0, i - 0.6)), b = at(min(N, i + 0.6)), l = hypot(b[0] - a[0], b[1] - a[1]); return i === 0 ? [0, 1] : i === N ? [0, -1] : [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const row = (i, u, d) => { const p = at(i), n = nrm(i), k = w(p) * u; return [max(0, p[0] - n[0] * k), p[1] - n[1] * k, p[2] + d]; };
    const prof = hi ? [[0, 0.004], [0.12, 0], [0.5, -0.003], [0.88, 0], [1, 0.006], [1.02, 0.05]] : [[0, 0.002], [1, 0.002], [1, 0.05]]; S((i, k) => row(i, ...prof[k]), I, prof.map((_, k) => k), RIM + 0.2, FRONT);
    const I0 = [...I.filter((i) => i < 9.45), 9.5], I1 = [9.5, ...I.filter((i) => i > 9.55)]; const collar = (i, k, foot) => { const p = at(i), n = nrm(i), g = 0.1 * k, x = max(0, p[0] + n[0] * g), y = !foot ? max(p[1] + n[1] * g, min(p[1], lipY(x) + 0.001)) : max(p[1] + n[1] * g, min(p[1], 0.138)), z = noseZ(x, min(0.6, y)) + 0.003; return i < 0.001 || y > 0.6 ? [x, p[1] + (sk.at(1, 1, x, -2.148 + 0.02, 0.1)?.[1] - p[1] || 0.03) * k, mix(p[2], -2.128, k)] : [x, y, mix(p[2] + 0.004, max(p[2] + 0.004, z - 0.0045 * k), ss(-0.25, 1, k) * 1.09 - 0.09 * (1 - k))]; };
    for (const J of [I0, I1]) S((i, k) => collar(i, k, J === I1), J, hi ? [0, 0.2, 0.4, 0.6, 0.8, 1] : [0, 1], J === I0 ? PAINT : TRIM, [0.3, 0.2, -1]);
    // the bonnet's edge runs on over the collar to the corner of the ring
    if (hi) S((t, h) => { const p = collar(2.2 + 0.022 * h, t); return [p[0], p[1] + 0.0012, p[2] - 0.0012]; }, lin(0, 1, 9), [-1, 1], RUBBER, [0, 0.6, -0.8]); CORNER = collar(2.2, 1)[0];
    const Zm = (y) => mix(-2.268, -2.185, clamp((y - 0.17) / 0.4, 0, 1)); S((i, k) => { const p = row(i, 1.02, 0.05), y = mix(0.37, p[1], k); return [p[0] * k, y, Zm(y) + 0.055]; }, I, [0.01, 0.5, 1], RUBBER, FRONT);
    // the mesh: flat diamonds, 3 cm behind the ring
    if (fine) { const X = (y) => { for (let i = 0; i < N; i++) { const a = RING[i], b = RING[i + 1]; if (i > 1 && (a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) return mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])) - 0.021; } return 0; }, Z = (y) => Zm(y) + 0.02; for (const s of [-1, 1]) for (let k = -14; k < 22; k++) { const run = lin(0.205, 0.565, 15).map((y) => [k * 0.024 + s * (y - 0.38) * 0.55, y]).filter(([x, y]) => x > -0.0143 && x < X(y)); if (run.length > 1) S((i, h) => [max(0, run[i][0] + 0.0016 * h), run[i][1], Z(run[i][1])], run.map((_, i) => i), [-1, 1], METAL, FRONT); } } }
  // THE BLADE between the two openings: bright, it bends round the corner and ends at the wheel
  { const P = [[0.289, 0.218, -2.246], [0.33, 0.236, -2.186], [0.386, 0.257, -2.131], [0.5, 0.265, -2.072], [0.651, 0.271, -1.998], [0.8, 0.277, -1.935], [0.892, 0.2795, -1.887], [0.935, 0.279, -1.84], [0.96, 0.276, -1.795], [0.978, 0.271, -1.746]], I = lin(0, P.length - 1, far(28, 6)), at = (i) => { const k = clamp(Math.floor(i), 0, P.length - 2); return [0, 1, 2].map((d) => mix(P[k][d], P[k + 1][d], i - k)); };
    const o = (p) => (p[0] > 0.9 ? [0.007, 0] : [0.002, -0.006]), rows = [[0, 0.03], [0, 0], [-0.017, 0.001], [-0.019, 0.03]]; S((i, k) => { const p = at(i), [ox, oz] = o(p), [dy, dz] = rows[k], in_ = p[0] > 0.9; const zz = in_ ? p[2] : min(p[2], noseZ(p[0], p[1]) - 0.004); return [(in_ ? max(p[0], F.side(p[2], p[1])[0]) : p[0]) + ox - (in_ ? dz : 0), p[1] + dy, zz + oz + (in_ ? 0 : dz)]; }, I, [0, 1, 2, 3], RIM + 0.2, [0.4, 0, -1]); }
  // the splitter, a flat black blade under everything
  { const L = [[0, -2.302], [0.164, -2.29], [0.366, -2.232], [0.575, -2.155], [0.766, -2.015], [0.907, -1.925], [0.965, -1.87], [0.985, -1.78]], I = lin(0, L.length - 1, far(22, 7)); S((i, k) => { const j = clamp(Math.floor(i), 0, L.length - 2), t = i - j, x = mix(L[j][0], L[j + 1][0], t), z = mix(L[j][1], L[j + 1][1], t), y = mix(0.118, 0.15, ss(0.7, 0.98, x)); return [[x, y + 0.014, z + 0.05], [x, y + 0.012, z - 0.004], [x, y, z - 0.004], [x * 0.95, y, z + 0.2]][k]; }, I, [0, 1, 2, 3], TRIM, [0.2, 0.3, -1]); }
  // THE FOUR LIGHTS: a bright square frame with round corners, in it a square that is brighter; under each a short amber strip
  if (some) for (const [x, y, z] of EYES) { const sq = (r, a) => { const c = cos(a), s = sin(a), e = (abs(c) ** 5 + abs(s) ** 5) ** -0.2; return [x + c * e * r, y + s * e * r * 0.86]; }, lean = (px, py) => (px - x) * 0.42 + (py - y) * 0.25, A = lin(0, 2 * PI, far(33, 13)), ring = (r0, d0, r1, d1, s) => S((a, k) => { const [px, py] = sq(mix(r0, r1, k), a); return [px, py, z - 0.014 + lean(px, py) + mix(d0, d1, k)]; }, A, [0, 1], s, FRONT);
    ring(0.038, 0.04, 0.038, 0.002, TRIM); ring(0.038, 0.002, 0.0345, 0, TRIM); ring(0.0345, 0, 0.0295, 0.001, DRL); ring(0.0295, 0.001, 0.023, 0.026, METAL); ring(0.023, 0.026, 0.013, 0.02, LENS); ring(0.013, 0.02, 0, 0.017, HEAD); if (hi) S((u, k) => [x + u, y - 0.0385 + 0.003 * k, z + lean(x + u, y - 0.04) + 0.004], [-0.026, 0.026], [-1, 1], METAL, FRONT); }
  else S((x, y) => [x, y, glass(x) - 0.002], [0.5, 0.86], [0.57, 0.61], HEAD, FRONT);
  lamps.head.push([0.69, 0.6, -1.99]);
  if (hi) { line([[CORNER, -2.126], [0.268, -2.09], [0.315, -2.055], [0.37, -1.986], [0.488, -1.794], [0.611, -1.507], [0.706, -1.177]], 1, 1); line([[0.044, -1.557], [0.146, -1.578], [0.261, -1.603], [0.33, -1.558], [0.438, -1.478], [0.619, -1.269], [0.706, -1.163]], 1, 1, 0.003); }
  void PI; void BLUE; void RUBBER;
}
