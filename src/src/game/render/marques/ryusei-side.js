// RYUSEI TT, its side: the sunken panel in the door. Its wheel and mirror are in ryusei-kit-side.js.
import { ss } from './tools.js';
import { round } from './cage.js';
const { min } = Math;

// z, y, how round: the sunken panel in the door, from behind the front wheel to where the hip stands out over it
const PANEL = [[-0.772, 0.638, 0.07], [-0.735, 0.5, 0.2], [-0.59, 0.243, 0.1], [0.2, 0.262, 0.1], [0.45, 0.335, 0.12], [0.6, 0.45, 0.1], [0.645, 0.606, 0.035]];
/** the panel: nearly flush in front, and at the back it dives in behind the hip: that is the side intake */
export function panel(c, sk, sideX, { half, wall, move }) {
  const { hi, mid, PAINT, TRIM } = c, x = (z, y) => min(sideX(z, y) - 0.012 - 0.012 * ss(-0.7, -0.3, z), 0.842 - 0.135 * ss(0.05, 0.6, z) + 0.05 * (0.6 - y)), floor = (p) => [x(p[2], p[1]), p[1], p[2] + 0.085 * ss(0.15, 0.6, p[2])], lip = (p) => { const f = floor(p), k = 0.4 + 0.6 * (1 - ss(0.2, 0.5, p[2])); return [0, 1, 2].map((i) => p[i] + (f[i] - p[i]) * k); }, { out, rim } = sk.cut(round(PANEL, hi ? 6 : mid ? 3 : 1), [2, 1], (q) => q > 0.5);
  const edge = rim.map(([p, q, n]) => [...[p, q].map((r) => Object.assign([...lip(r), 0, 0, 0], { to: floor(r) })), n]); // a rolled edge in paint, black behind it
  half.push(...wall(rim, lip, PAINT), ...wall(edge, (p) => p.to, TRIM), ...move(out, floor, TRIM));
  for (const o of [[[0.5, 0.52], [0.728, 0.54], [0.734, 0.64], [0.714, 0.76], [0.5, 0.76]], [[0.55, -0.64], [0.694, -0.6], [0.724, -0.47], [0.726, -0.34], [0.55, -0.34]]]) sk.cut(o, [0, 2], (a, b) => b > 0.8, TRIM); // black round the feet of the pillars
}
