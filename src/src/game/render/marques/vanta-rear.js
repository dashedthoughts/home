// VANTA GT from behind: a hook of red at each corner, smooth paint between them, a lip that turns up at the end of the deck, and a black lower half
// with the plate in the middle, one slanted oval pipe in each corner and a wide blade under it all. k = the tools vanta.js works with.
import { ss, mix, tag } from './tools.js';
import { round, wall } from './cage.js';

const { PI, sin, cos, abs, min } = Math, XY = [0, 1], XZ = [0, 2], REAR = (x, y, z) => z > 1.7;
export const HATCH = [[-0.2, 1.2], [0.462, 1.215, 0.06], [0.42, 1.8, 0.1], [0.345, 1.93, 0.13], [-0.2, 1.955]];
const FRAME = [[-0.2, 1.165], [0.492, 1.18, 0.07], [0.448, 1.815, 0.11], [0.362, 1.955, 0.14], [-0.2, 1.98]]; // black round the glass
const LAMP = [[0.6, 0.79, 0.03], [0.86, 0.783, 0.05], [0.9, 0.82, 0.03], [0.885, 0.868, 0.04], [0.72, 0.876, 0.02], [0.63, 0.868, 0.04]]; // the outer end of the hook, wrapped onto the wing
const UNDER = [[-0.2, 0.12], [0.86, 0.12], [0.838, 0.27, 0.04], [0.768, 0.53, 0.05], [0.69, 0.562, 0.04], [-0.2, 0.578]];

/** what is sawn and painted, before the skin is laid down */
export function rearCuts({ c, sk, half, n }) {
  const { hi, TRIM } = c; if (c.mid) sk.cut(round(FRAME, n), XZ, (x, y, z) => y > 0.9 && z > 0.9, TRIM);
  for (const [o, d, side] of [[LAMP, 0.014, 0.6], [UNDER, 0.035, 0.5]]) { const { out, rim } = sk.cut(round(o, n), XY, REAR), to = (e) => (p) => [p[0] - Math.max(0, p[3]) * e * side, p[1], p[2] - e]; if (hi) half.push(...wall(rim, to(d), TRIM)); { const f = to(hi ? d - 0.001 : 0), v = (p) => [...f(p), p[3], p[4], p[5]]; half.push(...out.map(([a, b, e]) => [v(a), v(b), v(e), TRIM])); } }
}

/** what is laid on it */
export function rearParts({ c, at, line, bend, turn, topY, tailZ }) {
  const { m, hi, mid, lin, lamps, PAINT, TRIM, RUBBER, METAL, TAIL } = c, way = (p) => bend(p, hi ? 6 : 2), up = hi ? 0.004 : 0.006;
  // ---- the hook: a short arm on top, round the outer end, a long thin blade back towards the middle
  const HOOK = [[0.43, 0.869], [0.56, 0.866], [0.7, 0.861], [0.8, 0.857], [0.862, 0.843], [0.876, 0.822], [0.848, 0.802], [0.76, 0.796], [0.62, 0.79], [0.46, 0.785], [0.31, 0.781]];
  if (mid) { line(way([[0.42, 0.869], [0.56, 0.866], [0.72, 0.861]]), 2, 1, 0.01, TRIM, 0.002); line(way([[0.72, 0.795], [0.6, 0.789], [0.46, 0.784], [0.285, 0.78]]), 2, 1, (t) => 0.0125 - 0.006 * t, TRIM, 0.002); }
  line(way(HOOK), 2, 1, mid ? (t) => 0.0035 + 0.0055 * ss(0.18, 0.45, t) * (1 - ss(0.62, 0.85, t)) : 0.012, TAIL, up);
  lamps.tail.push([0.74, 0.82, tailZ(0.74, 0.82)]);
  // ---- the end of the deck turns up into a lip, with a thin dark slot in front of it
  const zE = (x) => 2.082 + 0.236 * (1 - (x / 0.652) ** 2), top = (x, z) => topY(x, z);
  if (mid) { const f = (x, t) => { const a = abs(x), e = 1 - ss(0.4, 0.63, a), z = zE(a), y0 = top(a, z - 0.075) + 0.0015, y1 = top(a, z - 0.006) + 0.003 + 0.011 * e; if (t <= 2) { const q = t / 2; return [x, mix(y0, y1, q) + (q > 0 && q < 1 ? -0.0015 * e : 0), z - 0.075 + (0.083 + 0.014 * e) * q]; } if (t <= 3) return [x, y1 - 0.009, z + 0.006 + 0.013 * e]; return [x, y1 - 0.034, z - 0.012]; };
    m.surf(f, lin(0.63, -0.63, hi ? 33 : 13), [4, 3, 2, 1, 0], PAINT); }
  // ---- shut lines: the lid runs from the glass to the lamps and is closed off by a crease across the bumper
  if (mid) { const g = hi ? 0.003 : 0.005, L = (p, w, d = g, s = RUBBER, u) => line(way(p), w, 1, d, s, u);
    L([[0, zE(0) - 0.08], [0.25, zE(0.25) - 0.08], [0.44, zE(0.44) - 0.08], [0.6, zE(0.6) - 0.08]], 1, hi ? 0.0045 : 0.006);
    L([[0.6, zE(0.6) - 0.08], [0.6, 1.9], [0.53, 1.76]], 1); L([[0.62, 0.775], [0.605, 0.72], [0.56, 0.688], [0.45, 0.676], [0.25, 0.67], [0, 0.668]], 2); L([[0.72, 0.6], [0.78, 0.622], [0.83, 0.65], [0.87, 0.69]], 2); }
  // ---- the black half: red reflectors, the plate, a pocket and a pipe in each corner
  if (mid) { line([[0.56, 0.532], [0.62, 0.531], [0.69, 0.528]], 2, 1, 0.0085, TAIL, hi ? -0.02 : 0.004); tag(c, [0, 0.45, tailZ(0, 0.45) - 0.008], 1, 'RL 077', 0.46, 0.11);
    m.mirrorX(() => { const px = 0.635, py = 0.395, z = tailZ(px, py), T = -0.3, oval = (r, d) => (a) => { const u = cos(a) * r * 1.42, v = sin(a) * r; return [px + u * cos(T) - v * sin(T), py + u * sin(T) + v * cos(T), z + d - 0.35 * u]; }, ring = (P, slot) => m.surf((i, a) => { const j = Math.max(0, min(P.length - 2, Math.floor(i))), q = i - j; return oval(mix(P[j][0], P[j + 1][0], q), mix(P[j][1], P[j + 1][1], q))(a); }, P.map((_, i) => i), lin(0, PI * 2, hi ? 27 : 11), slot);
      ring([[0.05, -0.11], [0.05, 0.004], [0.0525, 0.012], [0.05, 0.016], [0.044, 0.012], [0.042, -0.02]], METAL); ring([[0.042, -0.02], [0.038, -0.08], [0.0005, -0.08]], RUBBER);
      if (hi) for (const s of [0.075, 0.135]) { const e = (t) => [mix(0.3, 0.74, t), py + s * (1 - 0.55 * t) * 0.9]; line(way([e(0), e(0.5), e(1)]), 2, 1, 0.004, RUBBER, -0.02); } // the pocket's folds
    }); lamps.pipe.push([-0.635, 0.395, tailZ(0.635, 0.395) + 0.02], [0.635, 0.395, tailZ(0.635, 0.395) + 0.02]); }
  // ---- the blade under it: level in the middle, rising to the corners like open wings
  if (mid) { const yB = (a) => 0.222 + 0.075 * ss(0.42, 0.82, a), zB = (a) => 2.13 + 0.226 * (1 - (a / 0.71) ** 2) - 0.03 * (1 - ss(0.5, 0.8, a)) - 0.0, f = (x, t) => { const a = abs(x), y = yB(a), z = zB(a); return t < 1 ? [x, y + 0.022, z - 0.2] : t < 2 ? [x, y + 0.014, z] : t < 3 ? [x, y, z + 0.004] : [x, y - 0.004, z - 0.2]; };
    m.surf(f, lin(0.8, -0.8, hi ? 31 : 11), [3, 2, 1, 0], TRIM); }
}
