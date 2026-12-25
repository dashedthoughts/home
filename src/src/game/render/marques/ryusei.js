// RYUSEI TT, the small round one in its wide clothes: the cabin and the glass are the works' own, all else swells out from the doors: a long low nose with fixed lamps, a waist, broad
// hips, a tall smooth tail under a blade. Black runs from the mouth over the bonnet and the roof to the tail. The body is one skin (ryusei-form.js, cage.js) and every opening is sawn
// out of it. The face is in ryusei-front.js, the flank and the wheel in ryusei-side.js, the back in ryusei-rear.js.
import { ss, mix, clamp, GL } from './tools.js';
import { Skin, round, oval, shrink, wall, push, sheet, lay } from './cage.js';
import { cage, cowl } from './ryusei-form.js';
import { panel } from './ryusei-side.js';
import { mirror, marker, crest } from './ryusei-kit-side.js';
import { rear } from './ryusei-rear.js';
import { jets } from './ryusei-front.js';
import { saw, gaps, face, mouth } from './ryusei-kit-front.js';
import { saw as sawBack } from './ryusei-kit-rear.js';

const { PI, sin, cos, abs, min, max, hypot } = Math, TAU = PI * 2, ZF = -1.3325, ZR = 1.0925, RF = 0.323, RR = 0.325, AF = 0.347, AR = 0.352;
const ZY = [2, 1], XY = [0, 1], XZ = [0, 2], FRONT = (x, y, z) => z < -1.6, REAR = (x, y, z) => z > 1.6, TOP = (x, y) => y > 0.5;
// outlines. Side: z, y. Front and back: x, y. From above: x, z. The last number is how round the corner is
const SIDEBLACK = [[-0.5, 0.8385, 0.02], [0.6, 0.8543, 0.06], [0.69, 0.8879, 0.06], [0.682, 0.9717, 0.1], [0.6, 1.0999, 0.14], [0.46, 1.1641, 0.16], [0.16, 1.17, 0.2], [-0.03, 1.1345, 0.14]];
const SIDEGLASS = [[-0.42, 0.8504, 0.02], [0.5, 0.8642, 0.05], [0.572, 0.8879, 0.05], [0.566, 0.9717, 0.08], [0.51, 1.0802, 0.12], [0.41, 1.1384, 0.13], [0.16, 1.1443, 0.18], [-0.02, 1.1069, 0.12]];
const SCREEN = [[-0.1966, -0.863], ...[0, 0.14, 0.275, 0.393, 0.49, 0.57].map((x) => [x, cowl(x) - 0.008]), [0.6606, -0.594, 0.03], [0.637, -0.485], [0.5937, -0.352], [0.5465, -0.215], [0.5053, -0.108, 0.04], [-0.1966, -0.13]];
const HATCH = [[-0.1966, 0.752], [0.3932, 0.755, 0.1], [0.5308, 0.79, 0.1], [0.6213, 0.93, 0.1], [0.6291, 1.08, 0.12], [0.5898, 1.25, 0.12], [0.4964, 1.41, 0.12], [0.3539, 1.55, 0.12], [0.1573, 1.638, 0.08], [-0.1966, 1.65]];
// what is black: the cabin above the belt, seen from the side, and the hatch down to the tail, seen from above
const CABIN = [[-0.8, 0.836], [0.62, 0.858], [0.7, 0.868], [0.7, 1.4], [-0.8, 1.4]], DECK = [[-0.1966, 0.7], [0.712, 0.7], [0.706, 1.05], [0.672, 1.5], [0.61, 1.83], [0.57, 1.915], [0.45, 1.968], [0.3, 1.998], [0.15, 2.014], [-0.1966, 2.02]];

function* body(c) {
  const { THREE, m, g, hi, mid, lin, lamps, driver, PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, CLOTH, DRL, LENS, RIM } = c, sk = yield* Skin.make(...cage(), hi ? 2 : 1, hi ? 0.992 : mid ? 0.95 : 0.85), half = [], pane = [], name = [], far = (a, b) => (hi ? a : b);
  const at = (w, sg, a, b, near) => sk.at(w, sg, a, b, near), sideX = (z, y) => at(0, 1, y, z)?.[0] ?? 0.86, topY = (x, z) => at(1, 1, abs(x), z)?.[1] ?? 0.85, noseZ = (x, y) => at(2, -1, abs(x), y)?.[2] ?? -2, tailZ = (x, y) => at(2, 1, abs(x), y)?.[2] ?? 2;
  const move = (T, f, slot) => { const M = new Map(), k = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...f(p), p[3], p[4], p[5]])); return r; }; return T.map(([a, b, d, s]) => [k(a), k(b), k(d), slot ?? s]); }, sink = (d) => (p) => [p[0] - p[3] * d, p[1] - p[4] * d, p[2] - p[5] * d], by = (x, y, z) => (p) => [p[0] + x, p[1] + y, p[2] + z];
  const zy = (p) => p.map(([z, y]) => [y, z]), along = (o, step) => { const E = []; o.forEach((p, i) => { const b = o[(i + 1) % o.length], k = Math.ceil(hypot(b[0] - p[0], b[1] - p[1]) / step); for (let j = 0; j < k; j++) E.push([mix(p[0], b[0], j / k), mix(p[1], b[1], j / k)]); }); return E; };
  const bend = (pts, k = far(6, 3)) => { const o = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, p0 = pts[max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[min(pts.length - 1, i + 2)]; o.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3))); } o.push(pts[pts.length - 1]); return o; };
  /** a panel gap: a fine dark line that lies on the skin along a path. w = the axis it is pushed onto, sg = from which side */
  const line = (pts, w, sg, wd = 0.0026, slot = RUBBER, up = 0.0022) => { const L = pts.length, Q = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(L - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; return [-1, 1].map((s) => { const o = at(w, sg, p[0] + nx * wd * s, p[1] + ny * wd * s); return o && [o[0] + o[3] * up, o[1] + o[4] * up, o[2] + o[5] * up, o[3], o[4], o[5]]; }); }); for (let i = 0; i < L - 1; i++) { const [a, b] = Q[i], [d, e] = Q[i + 1]; if (a && b && d && e) half.push([a, b, e, slot], [a, e, d, slot]); } };
  /** a turned part: rings [radius, how far out] about a point, looking along d */
  const turn = (p, d, prof, slot, seg = 24) => { const l = hypot(...d), z = d.map((v) => v / l), a = abs(z[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = [a[1] * z[2] - a[2] * z[1], a[2] * z[0] - a[0] * z[2], a[0] * z[1] - a[1] * z[0]], lx = hypot(...x); for (let i = 0; i < 3; i++) x[i] /= lx; const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], N = prof.length;
    return m.surf((i, t) => { const k = clamp(Math.floor(i), 0, N - 2), f = i - k, r = mix(prof[k][0], prof[k + 1][0], f), h = mix(prof[k][1], prof[k + 1][1], f); return [0, 1, 2].map((j) => p[j] + z[j] * h + (x[j] * cos(t) + y[j] * sin(t)) * r); }, prof.map((_, i) => i + (i === N - 1 ? -0.002 : i ? 0 : 0.002)), lin(0, TAU, hi ? seg : max(7, Math.round(seg * 0.4))), slot); };
  const rod = (pts, r, slot, seg = 6) => m.tube(pts.map((p) => [...p, r, r]), slot, mid ? max(2, (pts.length - 1) * far(3, 2)) : 2, far(seg, 5)), R = (o, n = 5) => round(o, hi ? n : mid ? 2 : 1);

  // ---------------------------------------------------------------- colour and gaps, sawn or laid into the skin
  saw(c, sk, { half, pane, move, sink, noseZ, sideX });
  sk.cut(CABIN, ZY, () => true, TRIM); sk.cut(DECK, XZ, (x, y) => y > 0.7, TRIM);
  if (hi) {
    line(zy(bend([[-0.49, 0.803], [-0.508, 0.78], [-0.513, 0.73], [-0.505, 0.625]])), 0, 1); line(zy(bend([[0.612, 0.6], [0.642, 0.7], [0.66, 0.79], [0.668, 0.854]])), 0, 1); // the door, down to its panel
    gaps(c, { line, bend }); // the bonnet and the nose
    line(bend([[0, 0.7], [0.3932, 0.704], [0.521, 0.745], [0.6144, 0.86], [0.6606, 1], [0.6783, 1.15], [0.6665, 1.4], [0.6409, 1.62], [0.6095, 1.84]], 7), 1, 1); // the hatch
  }
  yield;
  // ---------------------------------------------------------------- glass, set in black: the pillars between are paint, and thin
  // our own name across the top of the screen, between two rows of slashes
  if (hi) { const up = (x, z) => { const o = at(1, 1, abs(x), z); return o && [x, o[1] + o[4] * 0.006, o[2] + o[5] * 0.006, 0, o[4], o[5]]; }, bar = (a, b, w) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w], q = [up(a[0] + n[0], a[1] + n[1]), up(a[0] - n[0], a[1] - n[1]), up(b[0] - n[0], b[1] - n[1]), up(b[0] + n[0], b[1] + n[1])]; if (q.every(Boolean)) name.push([q[0], q[1], q[2], RIM], [q[0], q[2], q[3], RIM]); };
    [...'RYUSEI'].forEach((ch, i) => GL[ch].split(' ').forEach((s) => { const [a, b, e, f] = [...s].map(Number), X = (u, v) => 0.198 - i * 0.072 - u * 0.022 - v * 0.004, Z = (v) => -0.2 + (v - 1) * 0.026; bar([X(a, b), Z(b)], [X(e, f), Z(f)], 0.0042); }));
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s * (0.262 + i * 0.026); bar([x + 0.008, -0.228], [x - 0.008, -0.172], 0.0065 - i * 0.0007); } }
  const window_ = (black, glass, ax, may) => { if (black) sk.cut(R(black), ax, may, TRIM); const { out, rim } = sk.cut(R(glass), ax, may); pane.push(...move(out, sink(0.004), LENS)); if (hi) half.push(...wall(rim, sink(0.02), TRIM)); };
  window_(SIDEBLACK, SIDEGLASS, ZY, (x, y) => x > 0.42 && y > 0.833); window_(SCREEN, [...SCREEN.slice(0, 7).map(([x, z]) => [x * 0.985, z + 0.062]), [0.6321, -0.52, 0.03], [0.6095, -0.475], [0.5662, -0.352], [0.519, -0.222], [0.4738, -0.135, 0.05], [-0.1966, -0.158]], XZ, (x, y, z) => y > 0.785 && z < 0); window_(HATCH, shrink(HATCH.map((p) => p.slice(0, 2)), 0.034).map(([x, z], i) => [x, z, HATCH[i][2]]), XZ, (x, y, z) => y > 0.785 && z > 0.6); yield;
  // ---------------------------------------------------------------- the wheels' openings, each with a rolled lip
  for (const [z, r, A] of [[ZF, RF, AF], [ZR, RR, AR]]) { const { rim } = sk.cut(oval(z, r + 0.008, A, A, 0, hi ? 84 : mid ? 26 : 16), ZY, (x) => x > 0.45), lip = (p) => [p[0] - 0.014, p[1], p[2]], n = (p) => [0.7, ((r - p[1]) / A) * 0.7, ((z - p[2]) / A) * 0.7]; half.push(...wall(rim, lip, PAINT, n), ...wall(push(rim, lip), (p) => [0.585, p[1], p[2]], RUBBER)); }
  // ---------------------------------------------------------------- the sides (the front is sawn in ryusei-kit-front.js)
  panel(c, sk, sideX, { half, wall, move });
  sawBack(c, sk, { half, pane, wall, move }); // the back: lamps, scoops, the black floor
  yield; lay(m, sk.t); lay(m, half.splice(0)); lay(m, name, false); lay(g, pane); yield;

  // ---------------------------------------------------------------- under it: the wells, the floor, what closes the mouth
  m.mirrorX(() => { for (const [z, r, A] of [[ZF, RF, AF], [ZR, RR, AR]]) m.surf((t, k) => { const a = mix(-0.35, PI + 0.35, t), q = (A + 0.012) * k; return [0.586, r + 0.008 + sin(a) * q, z + cos(a) * q]; }, lin(0, 1, far(17, 9)), [0, 1], RUBBER); });
  { const w = [[-2.02, 0.45], [-1.9, 0.68], [-1.72, 0.76], [-1.7, 0.587], [-0.97, 0.587], [-0.96, 0.785], [0.72, 0.785], [0.73, 0.587], [1.46, 0.587], [1.47, 0.78], [1.62, 0.76]], y = (z) => 0.172 + 0.075 * ss(1.4, 1.62, z); m.surf((i, x) => { const k = clamp(Math.floor(i), 0, w.length - 2), f = clamp(i - k, 0, 1), z = mix(w[k][0], w[k + 1][0], f); return [x * mix(w[k][1], w[k + 1][1], f), y(z), z]; }, w.map((_, i) => i), [-1, 1], RUBBER); }
  m.surf((x, t) => [x, mix(0.12, 0.44, t), -1.798], [-0.8, 0.8], [0, 1], RUBBER);
  mouth(c, { noseZ, lin, far }); crest(c, noseZ, 0.525, -1);
  yield;

  // ---------------------------------------------------------------- the lamps
  m.mirrorX(() => {
    face(c, { turn, noseZ });
    lamps.head.push([0.65, 0.56, noseZ(0.65, 0.56) - 0.01]);
  });
  yield;

  // ---------------------------------------------------------------- the back: lights, number, pipes, wing
  rear(c, { at, turn, tailZ, topY, line, rod }); lay(m, half.splice(0));
  yield;

  // ---------------------------------------------------------------- along the sides
  m.mirrorX(() => {
    // ahead of the screen
    jets(c, topY);
    mirror(c); marker(c, at);
    if (hi) {
      m.box(0.676, 0.937, 0.622, 0.012, 0.075, 0.028, RUBBER, { rz: 0.45, rx: -0.3 }); } // the handle hides behind the glass
  });
  if (hi) for (const [a, b] of [[0.6, 0.02], [0.06, -0.52]]) m.tube(lin(0, 1, 7).map((t) => { const x = mix(a, b, t), p = at(1, 1, abs(x), cowl(x) + 0.035 + 0.05 * sin(PI * t * 0.8)) || [x, 0.86, -0.8, 0, 1, 0]; return [x, p[1] + 0.012, p[2] - 0.004, 0.005, 0.006]; }), RUBBER, 10, 5); // wipers
  yield;

  // ---------------------------------------------------------------- through the glass: two seats, a dash, somebody at the wheel
  if (mid) {
    m.box(0, 0.6, 0.35, 1.16, 0.02, 2.1, RUBBER); m.box(0, 0.598, 0.05, 1.42, 0.02, 1.3, RUBBER); m.surf((x, t) => { const z = mix(cowl(x) + 0.05, max(-0.52, cowl(x) + 0.12), t); return [x * 0.98, topY(x, cowl(x) + 0.05) - 0.022 - 0.02 * t, z]; }, lin(-0.66, 0.66, far(15, 7)), lin(0, 1, 3), CLOTH); m.surf((x, t) => [x, mix(0.805, 0.6, t), -0.52 + 0.05 * t], [-0.68, 0.68], [0, 1], CLOTH);
    m.surf((x, t) => { const z = mix(-0.08, 0.72, t); return [x, topY(x, z) - 0.022, z]; }, lin(-0.47, 0.47, 9), lin(0, 1, 5), CLOTH); m.surf((x, t) => [x * mix(1, 0.8, t), mix(0.82, 0.8, t), mix(0.72, 1.56, t)], [-0.62, 0.62], [0, 1], CLOTH); m.surf((x, t) => [x, mix(0.6, 0.82, t), 0.72], [-0.62, 0.62], [0, 1], CLOTH); m.mirrorX(() => m.surf((z, t) => [mix(0.725, 0.68, t), mix(0.85, 0.6, t), z], [-0.5, 0.7], [0, 1], CLOTH));
    const st = 0.36; for (const x of [-st, st]) m.tube([[x, 0.62, 0.0, 0.22, 0.07], [x, 0.63, 0.32, 0.23, 0.09], [x, 0.72, 0.47, 0.23, 0.08], [x, 0.92, 0.54, 0.19, 0.07], [x, 1.02, 0.565, 0.12, 0.055], [x, 1.07, 0.575, 0.1, 0.045], [x, 1.1, 0.58, 0.02, 0.02]], CLOTH, far(13, 7), far(10, 7), 0.7);
    m.geo(new THREE.TorusGeometry(0.17, 0.016, 6, far(22, 10)).rotateX(-0.42).translate(st, 0.87, -0.2), RUBBER); if (hi) m.box(st, 0.87, -0.2, 0.3, 0.03, 0.015, TRIM, { rx: -0.42 });
    if (driver) { m.tube([[st, 0.66, 0.34, 0.2, 0.12], [st, 0.84, 0.37, 0.215, 0.12], [st, 0.95, 0.37, 0.09, 0.08]], CLOTH, 6, 8); m.ball(st, 1.045, 0.34, 0.118, 0.125, 0.14, TRIM, 14, 10); m.ball(st, 1.05, 0.31, 0.106, 0.064, 0.122, LENS, 14, 8); m.tube([[0.18, 0.86, 0.34, 0.05, 0.05], [0.16, 0.76, 0.1, 0.042, 0.042], [0.24, 0.9, -0.16, 0.034, 0.034]], CLOTH, 5, 6); m.tube([[0.54, 0.86, 0.34, 0.05, 0.05], [0.57, 0.76, 0.1, 0.042, 0.042], [0.48, 0.9, -0.16, 0.034, 0.034]], CLOTH, 5, 6); }
  } else m.box(0, 0.8, 0.3, 1.36, 0.02, 2.0, CLOTH);
}

export const ryusei = {
  L: 4.35, wr: RF, wrR: RR, zf: ZF, zr: ZR, tw: 0.25, twR: 0.305, arch: AF, archR: AR, sill: 0.112, wheel: 'star', poke: [-0.011, -0.014], camber: [0.025, 0.02], amber: true,
  hw: [[-2.175, 0.7], [ZF, 0.936], [0.1, 0.892], [ZR, 0.99], [2.175, 0.8]], body,
  seat: { eye: [0.36, 1.045, 0.35], tip: 0.12, base: [0.865, -0.77], head: [1.165, 0.0], wb: 0.74, wt: 0.6, wheel: [0.36, 0.69, -0.13], tilt: 0.38, rim: 0.178, dy: 0.1, style: 'box', cut: -0.76, roof: 1, sq: 0.55, hood: 1.12 },
};
