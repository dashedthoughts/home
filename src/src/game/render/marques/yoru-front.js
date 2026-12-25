// The face of YORU 90: a round, closed nose, one deep wide mouth the paint rolls into, a duct at each corner with the turn lamp across its top (their outlines are in yoru-kit-front.js),
// and leaning lamp units, blunt at both ends, with three round lamps each that grow towards the middle of the car. k = the tools of the body it is sawn into (yoru.js).
import { mix, ss } from './tools.js';
import { round, shrink } from './cage.js';
import { MOUTH, THROAT, SCOOP, HOLE, cooler, duct, blades, vents } from './yoru-kit-front.js';

const XY = [0, 1], XZ = [0, 2], TAU = Math.PI * 2, { max, min, hypot, cos, sin, ceil, PI } = Math;
// the outline of a lamp unit seen from ahead: x, y, how round the corner is
const EYE = [[0.308, 0.603, 0.03], [0.312, 0.566, 0.022], [0.345, 0.551, 0.026], [0.44, 0.557, 0.05], [0.54, 0.566, 0.05], [0.64, 0.576, 0.03], [0.706, 0.581, 0.014], [0.6995, 0.634, 0.03], [0.662, 0.679, 0.04], [0.61, 0.695, 0.04], [0.52, 0.699, 0.05], [0.42, 0.694, 0.05], [0.358, 0.68, 0.04], [0.324, 0.65, 0.03]];
const EYES = [[0.417, 0.625, 0.056], [0.534, 0.625, 0.044], [0.632, 0.622, 0.037]]; // x, y, size

export function front(c, k) {
  const { m, g, hi, mid, lin, lamps, PAINT, TRIM, RUBBER, METAL, HEAD, DRL, LENS, RIM, BLUE: AMBER } = c, { sk, half, pane, at, line, turn, noseZ, move } = k, FRONT = (x, y, z) => z < -1.5;
  /** every triangle turned so that its front is the side its light comes from */
  const turned = (T) => T.map((t) => { const [a, b, d, s] = t, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; return (u[1] * v[2] - u[2] * v[1]) * (a[3] + b[3] + d[3]) + (u[2] * v[0] - u[0] * v[2]) * (a[4] + b[4] + d[4]) + (u[0] * v[1] - u[1] * v[0]) * (a[5] + b[5] + d[5]) < 0 ? [a, d, b, s] : t; });
  /** two outlines cut into the same steps, so that point i of the one belongs to point i of the other */
  const pair = (A, B, open, step = hi ? 0.022 : 0.07) => { const a = round(A, hi ? 5 : 2), b = round(B, hi ? 5 : 2), P = [], Q = [], n = a.length; for (let i = 0; i < n - (open ? 1 : 0); i++) { const j = (i + 1) % n, s = max(1, ceil(hypot(a[j][0] - a[i][0], a[j][1] - a[i][1]) / step)); for (let e = 0; e < s; e++) { const t = e / s; P.push([mix(a[i][0], a[j][0], t), mix(a[i][1], a[j][1], t)]); Q.push([mix(b[i][0], b[j][0], t), mix(b[i][1], b[j][1], t)]); } } if (open) { P.push(a[n - 1]); Q.push(b[n - 1]); } return [P, Q]; };
  /** rings of points as one smooth sheet. first = the light on the first ring, so that it goes on from the skin without a line */
  const loft = (G, closed, slot, first) => { const h = G.length, w = G[0].length, J = (j) => (closed ? (j + w) % w : max(0, min(w - 1, j))), V = G.map((r, i) => r.map((p, j) => { if (!i && first) { const f = at(2, -1, p[0], p[1]); if (f) return [...p, f[3], f[4], f[5]]; }
      const a = G[max(0, i - 1)][j], b = G[min(h - 1, i + 1)][j], d = r[J(j - 1)], e = r[J(j + 1)], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - d[0], e[1] - d[1], e[2] - d[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (!p[0]) n[0] = 0; const l = hypot(...n) || 1; return [...p, n[0] / l, n[1] / l, n[2] / l]; }));
    let s = 0; for (const r of V.slice(1)) for (const p of r) s += p[5]; if (s > 0) V.forEach((r, i) => { if (i || !first) for (const p of r) { p[3] *= -1; p[4] *= -1; p[5] *= -1; } });
    for (let i = 0; i < h - 1; i++) for (let j = 0; j < w - (closed ? 0 : 1); j++) { const q = J(j + 1); half.push(...turned([[V[i][j], V[i + 1][j], V[i + 1][q], slot], [V[i][j], V[i + 1][q], V[i][q], slot]])); } };
  /** the paint turning inwards from outline P to outline Q over a depth: it leaves the skin flat and ends straight in */
  const roll = (P, Q, depth, n) => lin(0, 1, n).map((t) => P.map((p, j) => { const a = t * PI * 0.5, w = ss(0.04, 0.08, hypot(Q[j][0] - p[0], Q[j][1] - p[1])), e = t ? mix(sin(a), t, w) : -0.03, x = p[0] ? mix(p[0], Q[j][0], e) : 0, y = mix(p[1], Q[j][1], e); return [x, y, noseZ(x, y) + depth(x, y) * (1 - cos(a)) + (t ? 0 : 0.0006)]; })); // it begins a hair under the skin, so no light shows through the seam
  const back = (r, d, cx, cy, end = 0) => r.map((p) => [mix(p[0], cx, end), mix(p[1], cy, end), p[2] + d]);

  // ---- the mouth: the paint rolls into it, black behind, fine bars across
  { const [P, Q] = pair(MOUTH, THROAT, 1); sk.cut(P.map(([x, y]) => [x || -0.2, y]), XY, FRONT); const G = roll(P, Q, () => 0.05, hi ? 7 : 3), e = G[G.length - 1]; { const n = G.length, a = Math.ceil(n * 0.55); loft(G.slice(0, a), 0, PAINT, 1); loft(G.slice(a - 1, a + 1), 0, PAINT + 0.16); loft(G.slice(a), 0, PAINT + 0.27); } loft([e, e.map((p) => [p[0], p[1], -1.95])], 0, RUBBER + 0.05);
    m.box(0, 0.37, -1.96, 1.0, 0.2, 0.02, RUBBER + 0.05);
    cooler(c); }
  // ---- the hollow at the corner: deep outside, a ramp running out towards the mouth
  { const [P, Q] = pair(SCOOP, HOLE), deep = (x) => mix(0.05, 0.07, ss(0.6, 0.7, x)), G = lin(0, 1, hi ? 11 : 4).map((t) => P.map((p, j) => { const e = t || -0.03, x = mix(p[0], Q[j][0], e), y = mix(p[1], Q[j][1], e); return [x, y, noseZ(x, y) + (t ? deep(x) * ss(0, 1, t) : 0.0006)]; })), e = G[G.length - 1], cx = 0.67, cy = 0.34; sk.cut(P, XY, FRONT); { const n = G.length - 1, q = [0, 0.55, 0.7, 0.82, 0.92, 1].map((t) => Math.round(t * n)); [0, 0.07, 0.14, 0.21, 0.28].forEach((s, i) => { if (q[i + 1] > q[i]) loft(G.slice(q[i], q[i + 1] + 1), 1, PAINT + s, i === 0); }); } loft([e, back(e, 0.05, cx, cy)], 1, RUBBER + 0.05); loft([back(e, 0.05, cx, cy), back(e, 0.05, cx, cy, 0.98)], 1, RUBBER + 0.05); if (mid) duct(c, k);
    // the turn lamp: a slim round ended glass with upright ribs, in a thin black frame
    m.mirrorX(() => { const cx = 0.667, cy = 0.462, L = 0.07, H = 0.0215, h = (x, g = 0) => { const u = max(0, Math.abs(x - cx) - (L - H)); return Math.sqrt(max(0, (H + g) ** 2 - u * u)); }, xs = (g) => { const a = lin(0, PI / 2, hi ? 7 : 3).map((t) => L - H + (H + g) * sin(t) * 0.9999); return [...a.map((x) => cx - x).reverse(), ...a.map((x) => cx + x)]; };
      m.surf((x, t) => { const y = cy + cos(t) * h(x); return [x, y, noseZ(x, y) + 0.026 - 0.014 * sin(t) * min(1, h(x) / H)]; }, xs(0), lin(0, PI, hi ? 9 : 3), RIM); m.ball(cx + 0.012, cy, noseZ(cx + 0.012, cy) + 0.016, 0.026, 0.013, 0.008, AMBER + 0.1, 12, 7); g.surf((x, t) => { const y = cy + cos(t) * h(x); return [x, y, noseZ(x, y) + 0.018 - 0.014 * sin(t) * min(1, h(x) / H)]; }, xs(0), lin(0, PI, hi ? 9 : 3), METAL);
      m.surf((x, t) => { const y = cy + t * h(x, 0.0025); return [x, y, noseZ(x, y) + 0.027]; }, xs(0.0025), [-1, 0, 1], TRIM);
      if (hi) for (const x of lin(cx - 0.055, cx + 0.055, 18)) m.surf((u, t) => { const y = cy + cos(t) * h(x) * 0.95; return [x + u * 0.0006, y, noseZ(x, y) + 0.0185 - 0.014 * sin(t)]; }, [-1, 1], lin(0.15, PI - 0.15, 6), RIM + 0.05); }); }
  // ---- the lamp units: a dark house with three bright bowls, open in front, as deep as the lamps in it need
  const eyes = EYES.map(([x, y, r]) => { const p = at(2, -1, x, y), d = [p[3] * 0.35, p[4] * 0.45, -1], l = hypot(...d), n = d.map((v) => v / l); let z = -9; for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU, X = cos(a) * r * 1.04, Y = sin(a) * r * 1.04; z = max(z, noseZ(x + X, y + Y) + 0.02 + (X * n[0] + Y * n[1]) / n[2]); } return [[x, y, z], n, r]; });
  { const o = round(EYE, hi ? 4 : 1); if (hi) { const E = []; shrink(o, -0.002).forEach((p, i, a) => { const b = a[(i + 1) % a.length], n = ceil(hypot(b[0] - p[0], b[1] - p[1]) / 0.03); for (let j = 0; j < n; j++) E.push([mix(p[0], b[0], j / n), mix(p[1], b[1], j / n)]); }); E.push(E[0], E[1]); line(E, 2, -1, 0.0025, RUBBER + 0.2); } const { out } = sk.cut(o, XY, (X, Y, Z) => Z < -1.35); pane.push(...move(out, (p) => [p[0] - p[3] * 0.002, p[1] - p[4] * 0.002, p[2] - p[5] * 0.002], METAL)); const zb = (x, y) => { const i = x < EYES[1][0] ? 0 : 1, a = eyes[i], b = eyes[i + 1], f = (e) => e[0][2] - ((x - e[0][0]) * e[1][0] + (y - e[0][1]) * e[1][1]) / e[1][2]; return mix(f(a), f(b), ss(EYES[i][0], EYES[i + 1][0], x)) + 0.05; };
    const [P, Q] = pair(EYE, EYE.map(([x, y, r]) => [mix(x, 0.52, 0.3), mix(y, 0.625, 0.9995), r * 0.1])); // the house: from the edge of the glass it falls in steeply, then lies behind the lamps
    loft((hi ? [0, 0.06, 0.12, 0.2, 0.4, 0.7, 1] : [0, 0.2, 1]).map((t) => P.map((p, j) => { const x = mix(p[0], Q[j][0], t), y = mix(p[1], Q[j][1], t), z = noseZ(x, y); return [x, y, mix(z + (t ? 0.004 : 0), max(z + 0.014, zb(x, y)), ss(0, 0.2, t))]; })), 1, METAL + 0.24); }
  m.mirrorX(() => { eyes.forEach(([p, d, r], i) => { const o = p.map((v, j) => v - d[j] * 0.026);
      turn(m, o, d, [[r * 1.06, -0.04], [r * 1.03, 0.018]], METAL + 0.27, 32); turn(m, o, d, [[r * 1.03, 0.018], [r * 1.005, 0.0245], [r * 0.96, 0.0255], [r * 0.915, 0.019]], RIM, 34); // the fine bright ring
      if (i === 0) { turn(m, o, d, [[r * 0.915, 0.019], [r * 0.8, 0.002], [r * 0.56, -0.012], [r * 0.2, -0.02], [0.0005, -0.021]], RIM + 0.1, 32); turn(m, o, d, [[r * 0.17, -0.02], [r * 0.16, 0.002], [r * 0.08, 0.007], [0.0005, 0.008]], HEAD + 0.29, 18); } // a wide chrome bowl with its bulb in it
      else if (i === 1) { turn(m, o, d, [[r * 0.915, 0.019], [r * 0.84, 0.006], [r * 0.8, 0.0]], METAL + 0.2, 28); turn(m, o, d, [[r * 0.82, 0.002], [r * 0.7, 0.012], [r * 0.45, 0.02], [r * 0.2, 0.0235], [0.0005, 0.024]], LENS, 28); }
      else { turn(m, o, d, [[r * 0.915, 0.019], [r * 0.74, 0.004], [r * 0.4, -0.01], [0.0005, -0.014]], METAL + 0.22, 28); turn(m, o, d, [[r * 0.24, -0.012], [r * 0.2, 0.0], [0.0005, 0.004]], DRL + 0.29, 16); } });
    lamps.head.push([0.52, 0.631, noseZ(0.52, 0.631)]); });
  // ---- the side lamp, round the corner ahead of the wheel
  if (mid) m.mirrorX(() => { const cz = -1.762, cy = 0.493, L = 0.056, H = 0.0175; for (const [g, up, slot] of [[0.001, 0.001, PAINT + 0.29], [0, 0.005, AMBER + 0.13]]) m.surf((u, t) => { const z = cz + u * (L + g), h = (H + g) * Math.sqrt(max(0, 1 - Math.abs(u) ** 5)), y = cy + t * h + 0.05 * (z - cz), p = at(0, 1, y, z); return [(p ? p[0] : 0.85) + up * (1 - t * t * 0.8) * (1 - u ** 6), y, z]; }, lin(-1, 1, hi ? 17 : 5), hi ? [-1, -0.6, 0, 0.6, 1] : [-1, 0, 1], slot); });
  // ---- the bonnet: its front edge runs from lamp to lamp; under the lamp the bumper meets the wing
  if (hi) { line(lin(0.319, 0.0005, 24).map((x) => [x, 0.651 + 0.003 * (x / 0.33) ** 2]), 2, -1, 0.0015); const x0 = 0.714, x1 = at(0, 1, 0.578, -1.92)?.[0] ?? 0.78; line(lin(x0, x1, 6).map((x) => [x, mix(0.578, 0.58, (x - x0) / (x1 - x0))]), 2, -1, 0.0015); line(lin(0, 1, 9).map((t) => [mix(0.58, 0.584, t), mix(-1.922, -1.65, t)]), 0, 1, 0.0015); }
  // ---- the foot of the screen: the bonnet ends in a bow, behind it a black tray with the wipers, on the bonnet two small jets
  if (mid) { sk.cut(round([[-0.2, -0.792], [0.3, -0.772, 0.2], [0.6, -0.7, 0.1], [0.7, -0.648, 0.02], [0.722, -0.58], [-0.2, -0.58]], hi ? 5 : 2), XZ, (x, y, z) => y > 0.8 && z < -0.5, RUBBER);
    if (hi) { m.mirrorX(() => { const p = at(1, 1, 0.285, -1.0); if (p) m.ball(p[0], p[1] + 0.001, p[2], 0.009, 0.005, 0.012, RUBBER, 10, 6); });
      for (const [a, b] of [[[0.6, -0.665], [0.06, -0.69]], [[-0.02, -0.73], [-0.57, -0.625]]]) { const f = (t, up) => { const x = mix(a[0], b[0], t), z = mix(a[1], b[1], t) - 0.035 * sin(t * PI) * (b[0] < 0 ? 0.6 : 1), q = at(1, 1, Math.abs(x), z); return [x, (q ? q[1] : 0.9) + up, z]; }; m.tube(lin(0, 1, 7).map((t) => [...f(t, 0.014), 0.005, 0.006]), TRIM, 14, 6); m.ball(...f(0, 0.01), 0.018, 0.014, 0.018, TRIM, 10, 6); } } }
  // ---- the kit: splitter and canards, the vents in the bonnet
  blades(c, k); vents(c, k);
}
