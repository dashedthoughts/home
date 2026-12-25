// The face of VANTA: one very large mouth with a narrow top and thin level blades in it, a tall black fin at each corner that runs into a slot over the splitter,
// leaning lamps with three small brackets of light over one straight blade and two eyes under it, and a bonnet in one piece with two long creases.
// saw() opens the skin, fill() puts in what stands behind the openings. k = the tools vanta.js already has in its hands.
import { mix, ss } from './tools.js';
import { round, wall, push, sheet } from './cage.js';

const { PI, sin, cos, abs, min, max, hypot } = Math, TAU = PI * 2, XY = [0, 1], XZ = [0, 2], FRONT = (x, y, z) => z < -1.6;
// outlines seen from the front: x, y, how round the corner is
const MOUTH = [[-0.2, 0.272], [0.3, 0.279, 0.1], [0.58, 0.303, 0.06], [0.682, 0.352, 0.05], [0.692, 0.425, 0.05], [0.63, 0.492, 0.05], [0.375, 0.604, 0.035], [-0.2, 0.614]];
const FIN = [[0.7, 0.226, 0.02], [0.868, 0.226, 0.015], [0.873, 0.36, 0.05], [0.842, 0.482, 0.012], [0.812, 0.462, 0.03]], SLOT = [[-0.2, 0.2], [0.8, 0.2, 0.02], [0.852, 0.232, 0.01], [0.72, 0.25, 0.04], [0.4, 0.243, 0.1], [-0.2, 0.24]];
const EYE = [[0.64, 0.598, 0.03], [0.59, 0.624, 0.03], [0.564, 0.668, 0.03], [0.574, 0.716, 0.03], [0.665, 0.77, 0.05], [0.8, 0.817, 0.05], [0.864, 0.829, 0.02], [0.889, 0.808, 0.02], [0.88, 0.745, 0.05], [0.83, 0.67, 0.05], [0.74, 0.608, 0.05]];
const VENT = [[0.243, -1.69, 0.01], [0.272, -1.695, 0.01], [0.33, -1.165, 0.01], [0.303, -1.155, 0.01]];
/** how far out the mouth reaches at a height */
const reach = (y) => { let w = 0; MOUTH.forEach((p, i) => { const q = MOUTH[(i + 1) % MOUTH.length]; if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) w = max(w, p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1])); }); return w; };

export function saw({ c, sk, half, pane, n, seal, move }) {
  const { hi, mid, PAINT, TRIM, RUBBER, LENS } = c, back = (d) => (p) => [p[0], p[1], p[2] + d], down = (d) => (p) => [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d];
  { const { rim } = sk.cut(round(MOUTH, n), XY, FRONT); if (hi) half.push(...wall(rim, back(0.014), PAINT)); half.push(...wall(hi ? push(rim, back(0.014)) : rim, (p) => [p[0], p[1], -1.96], RUBBER)); }
  for (const [o, d] of [[SLOT, 0.05], [FIN, 0.075]]) { const { out, rim } = sk.cut(round(o, n), XY, FRONT); half.push(...wall(rim, back(d), RUBBER), ...move(out, back(d - 0.002), RUBBER)); }
  { const o = round(EYE, n); if (hi) seal(o, -1, 0.0055); const { out, rim } = sk.cut(o, XY, (x, y, z) => z < -1.4 && y > 0.55); if (hi) { half.push(...wall(rim, down(0.035), TRIM), ...move(out, down(0.034), TRIM)); pane.push(...move(out, down(0.002), LENS)); } else half.push(...move(out, down(0), LENS)); }
  if (mid) { const { out, rim } = sk.cut(round(VENT, n), XZ, (x, y, z) => y > 0.7 && z < -1), to = (d) => (p) => [p[0], p[1] - d, p[2]]; half.push(...wall(rim, to(0.03), RUBBER), ...move(out, to(0.029), RUBBER)); }
}

export function fill({ c, half, at, line, bend, turn, noseZ, glow }) {
  const { m, hi, mid, lin, PAINT, TRIM, RUBBER, METAL, HEAD, DRL } = c;
  // ---- the lamp: a straight blade from corner to corner, three brackets of light over it, two eyes in the dark bowl under it
  const bl = (x) => 0.69 + (x - 0.585) * 0.262;
  if (mid) {
    line([0.58, 0.65, 0.72, 0.79, 0.872].map((x) => [x, bl(x)]), 2, -1, 0.0062, METAL, hi ? -0.008 : 0.004);
    for (const [x, h] of [[0.648, 0.031], [0.72, 0.034], [0.79, 0.031]]) { const y = bl(x) + 0.018, u = hi ? -0.007 : 0.005; line([[x + 0.022, y + 0.0045], [x - 0.02, y - 0.006], [x - 0.015, y + h - 0.006], [x + 0.03, y + h + 0.008]], 2, -1, 0.0036, DRL, u); if (hi) line([[x - 0.003, y + h * 0.42], [x + 0.024, y + h * 0.42 + 0.007]], 2, -1, 0.0026, DRL, u); }
    if (hi) line(bend([[0.582, 0.68], [0.581, 0.662], [0.604, 0.63], [0.646, 0.612], [0.735, 0.622], [0.8, 0.662]], 5), 2, -1, 0.0045, METAL, -0.01);
    const lampP = (x, y, d) => { const o = at(2, -1, x, y); return [o[0] - o[3] * d, o[1] - o[4] * d, o[2] - o[5] * d]; };
    m.mirrorX(() => { for (const [x, y, r] of [[0.655, 0.656, 0.0265], [0.742, 0.676, 0.0265]]) { const p = lampP(x, y, hi ? 0.03 : 0), d = [0.18, 0.08, -1]; turn(m, p, d, [[r * 1.18, -0.006], [r * 1.14, 0.012], [r, 0.013], [r * 0.9, 0.004]], METAL, 26); turn(m, p, d, [[r * 0.9, 0.004], [r * 0.55, 0.011], [0.0006, 0.014]], HEAD, 22); } });
  } else glow([[0.6, 0.66], [0.72, 0.7], [0.85, 0.77]], 2, -1, 0.02, HEAD, 0.004);
  // ---- the mouth: seven thin level blades, bowed a little, over a black hole. The uprights stand behind and hardly show
  const N = mid ? 7 : 4, zf = (x, y) => noseZ(x, max(0.262, y)), bow = (q, x) => 0.022 * (1 - q) * (x / 0.69) ** 2 - 0.012 * q * (x / 0.5) ** 2;
  for (let i = 0; i < N; i++) { const q = (i + 0.6) / N, y0 = mix(0.276, 0.606, q); let w = reach(y0); for (let j = 0; j < 4; j++) w = reach(y0 + bow(q, w)); w -= 0.004;
    m.surf((t, a) => { const x = t * w, y = y0 + bow(q, x); return [x, y + 0.0048 * sin(a), zf(x, y) + 0.034 - 0.015 * cos(a)]; }, lin(-1, 1, hi ? 27 : 9), lin(TAU, 0, hi ? 9 : 4), METAL); }
  if (hi) m.mirrorX(() => { for (let i = 0; i < 6; i++) { const x = 0.055 + i * 0.112, y1 = x < 0.375 ? 0.605 : mix(0.604, 0.492, (x - 0.375) / 0.255), y0 = 0.274 + 0.04 * (x / 0.62) ** 2; m.surf((y, t) => [x + 0.003 * (1 - 2 * t), y, zf(x, y) + 0.058], lin(y0, y1, 5), [0, 1], TRIM); } });
  m.surf((x, t) => [x * 0.71, mix(0.26, 0.63, t), zf(x * 0.66, mix(0.29, 0.6, t)) + 0.1], lin(1, -1, 13), [0, 1], RUBBER);
  if (mid) m.box(0, 0.279, zf(0, 0.28) + 0.018, 0.115, 0.05, 0.05, TRIM); // the eye of the car's own brakes, low in the middle
  // ---- the bonnet: its front edge runs from lamp to lamp, its sides from the lamps back to the screen, and two long creases fan out over it
  if (!mid) return;
  const g0 = hi ? 0.0032 : 0.005, k = hi ? 6 : 2;
  line(bend([[0, -2.268], [0.2, -2.245], [0.4, -2.172], [0.575, -2.06]], k), 1, 1, g0, RUBBER); line(bend([[0.862, -1.565], [0.853, -1.4], [0.838, -1.15], [0.8, -0.9], [0.742, -0.7]], k), 1, 1, g0, RUBBER);
  if (hi) for (const [path, wd, up] of [[[[0.375, -2.2], [0.415, -1.95], [0.455, -1.6], [0.5, -1.25], [0.545, -0.9]], 0.05, 0.0065], [[[0.16, -2.24], [0.185, -1.9], [0.205, -1.5], [0.22, -1.2], [0.235, -0.96]], 0.03, 0.0035]]) {
    const P = bend(path, 6), L = P.length - 1, S = [-1, -0.5, -0.14, 0, 0.14, 0.5, 1], G = P.map(([x, z], i) => { const f = ss(0, 0.22, i / L) * (1 - ss(0.86, 1, i / L)); return S.map((s) => { const o = at(1, 1, x + s * wd, z), h = 0.0016 + up * f * (1 - abs(s)) ** 1.5; return o && [o[0], o[1] + h, o[2]]; }); }).filter((r) => r.every(Boolean));
    half.push(...sheet(G, PAINT, [0, 1, 0]));
  }
}
