// RYUSEI TT, the back of its wide clothes, sawn into the skin: a slim smoked lamp at each corner, a scoop round each corner behind the wheel, low lights in the bumper and a black floor
// whose upper edge swings up round the number like a gull's wing.
import { ss, mix, plate } from './tools.js';
import { round } from './cage.js';
const XY = [0, 1], ZY = [2, 1], BACK = (x, y, z) => z > 1.6, SCOOP = 'scoop';
// x, y, how round: the lamp, longer above than below
const LAMP = [[0.546, 0.785, 0.02], [0.615, 0.694, 0.05], [0.8, 0.68, 0.03], [0.858, 0.706, 0.03], [0.87, 0.774, 0.012]];
// the scoop: its foot and its roof, where its front edge stands, and its inner edge on the tail
const Y0 = 0.262, Y1 = 0.59, front = (y) => mix(1.655, 1.735, (y - Y0) / (Y1 - Y0)), inner = (y) => mix(0.782, 0.768, (y - Y0) / (Y1 - Y0));
// the black floor: its upper edge from the middle out, and how deep it lies
const gull = (x) => 0.386 + 0.142 * (1 - ss(0.13, 0.47, x)), sunk = (y) => 0.026 + 0.085 * (1 - ss(0.19, 0.32, y)), STEPS = [0.13, 0.18, 0.22, 0.26, 0.3, 0.34, 0.38, 0.42, 0.47, 0.6];
export const floorZ = (tailZ, x, y) => tailZ(x, y) - sunk(y);

export function saw(c, sk, { half, pane, wall, move }) {
  const { hi, mid, PAINT, TRIM, RUBBER, LENS } = c, n = hi ? 5 : mid ? 2 : 1;
  { const back = (d) => (p) => [p[0] - Math.max(0, p[3]) * d, p[1] - 0.001, p[2] - Math.max(0, p[5]) * d], { out, rim } = sk.cut(round(LAMP, n), XY, BACK); half.push(...wall(rim, back(0.034), TRIM), ...move(out, back(0.032), TRIM)); if (hi) pane.push(...move(out, back(0.001), LENS)); }
  // the floor, in convex strips: only its outer edge gets a wall
  { const to = (p) => [p[0], p[1], p[2] - sunk(p[1])], xs = mid ? STEPS : [0.13, 0.3, 0.47, 0.6]; let a = -0.1966, all = [], edge = [];
    for (const b of xs) { const r = sk.cut([[a, 0.05], [b, 0.05], [b, gull(b)], [a, gull(Math.max(0, a))]], XY, (x, y, z) => z > 1.85); all.push(...r.out); edge.push(...r.rim.filter((e) => Math.abs(e[2][1]) > 0.02)); a = b; }
    const r = sk.cut([[a, 0.05], [0.672, 0.05], [0.652, 0.33], [0.645, 0.356], [0.63, 0.375], [a, 0.386]], XY, (x, y, z) => z > 1.8); all.push(...r.out); edge.push(...r.rim.filter((e) => Math.abs(e[2][1]) > 0.02 || e[0][0] > 0.61)); half.push(...wall(edge, to, PAINT), ...move(all, to, TRIM)); }
  // the scoop goes round the corner: first its side is marked, then what is marked and lies outside its inner edge comes out
  sk.cut([[front(Y0), Y0], [2.4, Y0], [2.4, Y1], [front(Y1), Y1]], ZY, (x, y, z) => x > 0.6 && z > 1.5, SCOOP); sk.cut([[inner(Y0), Y0 - 0.02], [1.2, Y0 - 0.02], [1.2, Y1 + 0.02], [inner(Y1), Y1 + 0.02]], XY, (x, y, z, t) => t[3] === SCOOP); for (const t of sk.t) if (t[3] === SCOOP) t[3] = PAINT;
}

export function pieces(c, { at, tailZ }) {
  const PI = Math.PI, { m, g, hi, mid, lin, lamps, PAINT, TRIM, RUBBER, TAIL, RIM, LENS } = c, far = (a, b) => (hi ? a : b), X = (y, z) => at(0, 1, y, z, 0.03)?.[0] ?? inner(y), xi = (y, z) => inner(y) - 0.05 * (1 - ss(1.72, 2.02, z));
  const leaf = (u, v, d, k = 1) => { const x = mix(0.42, 0.662, u), h = 0.025 * k * Math.max(0, 1 - Math.abs(2 * u - 1) ** 7) ** 0.5, y = 0.478 + 0.004 * u + v * h; return [x, y, tailZ(x, y) + d]; };
  const mark = (d) => (t, v) => { const z = mix(1.505, 1.645, t), y = 0.2 + v * 0.02 * Math.max(0, 1 - Math.abs(2 * t - 1) ** 6) ** 0.5, p = at(0, 1, y, z); return [(p ? p[0] : 0.95) + d, y, z]; };
  m.mirrorX(() => {
    // inside the scoop: foot, roof, the wall towards the middle, a soft edge in front, and the dark behind it
    const end = (y) => tailZ(inner(y), y);
    for (const y of [Y0, Y1]) m.surf((t, k) => { const z = mix(front(y) - 0.092, end(y), 1 - Math.max(0, 1 - t) ** 2.4), a = xi(y, z); return [mix(a, Math.max(a, X(y, z) - (z < front(y) ? 0.012 : 0)), k), y, z]; }, lin(0, 1, far(18, 7)), [0, 1], PAINT);
    for (const s of [0, 1]) m.surf((t, a) => { const y = s ? Y1 : Y0, z = mix(front(y), end(y) - 0.02, 1 - Math.max(0, 1 - t) ** 2.4), w = 0.013 * (1 - ss(0.9, 1, t)); return [X(y, z) - 0.013 + 0.0145 * Math.sin(a), y + (s ? -1 : 1) * w * (1 - Math.cos(a)) * 0.5, z]; }, lin(0, 1, far(18, 7)), s ? lin(PI, 0, far(7, 4)) : lin(0, PI, far(7, 4)), PAINT); // its lips are thick and round
    m.surf((t, h) => { const y = mix(Y0, Y1, h), z = mix(front(y) - 0.092, end(y), t); return [xi(y, z), y, z]; }, lin(0, 1, far(10, 4)), lin(0, 1, far(4, 2)), PAINT);
    m.surf((t, h) => { const y = mix(Y0, Y1, h), z = front(y), a = t * PI / 2; return [X(y, z) - 0.03 * (1 - Math.cos(a)), y, z - 0.085 * Math.sin(a) * t]; }, lin(0, 1, far(8, 3)), lin(0, 1, far(4, 2)), PAINT);
    m.surf((t, h) => { const y = mix(Y0, Y1, h); return [mix(xi(y, 1.7) - 0.01, 0.822, t), y, front(y) - 0.088 + 0.1 * (1 - t) ** 2]; }, lin(0, 1, far(7, 3)), [0, 1], PAINT); // the inner corner is rounded
    m.surf((x, h) => { const y = mix(Y0, Y1, h), z = front(y) - 0.09; return [mix(0.68, X(y, z) - 0.014, x), y, z]; }, [0, 1], [0, 1], RUBBER);
    // the low lights: red outside, clear inside, in a dark leaf
    if (mid) { m.surf((u, v) => leaf(u, v, 0.002), lin(0, 1, far(19, 9)), [-1, 0, 1], TRIM); m.surf((u, v) => leaf(u, v, 0.006, 0.72), lin(0.5, 0.965, far(12, 5)), [-1, 0, 1], TAIL); m.surf((u, v) => leaf(u, v, 0.006, 0.72), lin(0.035, 0.48, far(11, 4)), [-1, 0, 1], RIM); }
    // the red mark low behind the wheel
    if (mid) m.surf(mark(0.002), lin(0, 1, far(13, 5)), [-1, 0, 1], TAIL);
    // the outer ends of the floor stand on as fins
    plate(c, m, 0.655, [[1.7, 0.178], [2.02, 0.172], [2.06, 0.19], [2.055, 0.26], [1.95, 0.27], [1.7, 0.21]], 0.01, RUBBER);
    // deep behind the smoked glass a thin red bar
    const deep = (x, y, d) => { const p = at(2, 1, x, y, 0.03) || at(0, 1, y, 1.9) || [x, y, 2, 0, 0, 1]; return [p[0] - Math.max(0, p[3]) * d, y, p[2] - Math.max(0, p[5]) * d]; };
    for (const [a, b, y, h] of [[0.64, 0.835, 0.732, 0.006]]) m.surf((u, v) => { const x = mix(a, b, u); return deep(x, y - 0.004 * u + v * h, 0.03); }, lin(0, 1, far(12, 5)), [-1, 0, 1], TAIL);
    lamps.tail.push([0.71, 0.736, tailZ(0.71, 0.736)]);
  });
  if (hi) g.mirrorX(() => { g.surf(mark(0.006), lin(0, 1, 13), [-1, 0, 1], LENS); }); // smoked glass over the mark
  // a flat black blade under the number
  if (mid) for (const h of [0, 0.01]) m.surf((x, k) => [x * 0.42, 0.222 + h, mix(1.93, 2.075 - 0.03 * x * x, k)], lin(-1, 1, 7), [0, 1], RUBBER);
}
