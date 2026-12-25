// ALISEO V6: the wheel in the driver's hands and all he reads. A small wheel with a flat foot, carbon over the top with the shift lamps in it, black glass
// for thumbs either side of a leather shield, a red lever for the car's temper, and one spoke split in two below. Through it you look at a single bent sheet of
// glass under a soft arch, and in its middle at one yellow dial that starts at the foot and climbs round to ten. wheel() turns, column() and cluster() stand still.
import { THREE, Parts, S, area, disc, mat4, on, lin, ss, mix, clamp, fillet, rrect, inset, skin } from './kit.js';
import { SAY } from './dials.js';

const { GLOSS, METAL, CARBON, LED, KNOB, LINING, RUBBER, HOT, DARK, B } = S, BLUE = S.A, GOLD = S.ACCENT, MATT = S.ARMOUR;
/** where things lie on the canvas: the driver's glass, the passenger's strip, and the two touch panels under the vents beside the wheel */
export const FACE = [0, 0, 640, 200], SIDE = [648, 0, 376, 60], CLIMATE = [648, 124, 184, 54], LIGHTS = [836, 124, 184, 54];
const SW = 0.362, SH = SW * (FACE[3] / FACE[2]), BOW = 0.028, LAMPS = 9, TAU = Math.PI * 2;
const both = (h) => [...h, ...[...h].reverse().map(([x, ...q]) => [-x, ...q])];

// ---------------------------------------------------------------- the glass and its arch
/** the upper edge of the glass: [x, y], 1 = half its width and its whole height. It falls from the middle in two soft shoulders */
const ARCH = fillet([[1.0, 0], [0.998, 0.3, 0.1], [0.93, 0.62, 0.14], [0.72, 0.835, 0.14], [0.4, 0.965, 0.14], [0, 1]], 0.1, 4, false), roofline = (u) => { const a = Math.abs(u); for (let i = 1; i < ARCH.length; i++) if (ARCH[i][0] <= a) { const [x0, y0] = ARCH[i - 1], [x1, y1] = ARCH[i]; return mix(y1, y0, (a - x1) / (x0 - x1 || 1)); } return 1; };
/** where the glass stands: in the window between the top of the rim and the boss, as this driver sees it. With a wheel set too low to look through, over it */
export function place(D) {
  const z = -0.452, c = Math.cos(D.tilt), s = Math.sin(D.tilt), r = D.rim * 0.95 - 0.014, y = D.wheel[1] + r * c, d = D.eye[2] - (D.wheel[2] - r * s), sight = D.eye[1] - ((D.eye[1] - y) / d) * (D.eye[2] - z), through = ss(0.635, 0.67, D.wheel[1]);
  // over the wheel it goes as high as the road allows: three degrees and a little under the foot of the windscreen
  const road = D.eye[1] - (D.eye[2] - z + 0.05) * Math.tan(Math.atan2(D.eye[1] - D.base[0], D.eye[2] - D.base[1]) - 0.046), over = road - 0.026 - SH / 2, at = mix(over, sight - 0.01 - SH / 2, through);
  return { x: D.wheel[0], y: at, z, M: mat4(D.wheel[0], at, z, mix(-0.2, -0.27, through)), w: SW, h: SH, top: at + SH / 2 + 0.0235 };
}
const bend = (x, y, z = 0) => [x, y, z + BOW * (x / (SW / 2)) ** 2];
export function cluster(m, scr, D) {
  const P = place(D), M = P.M, H = SW / 2, v = new THREE.Vector3(), lo = -SH / 2, us = [...lin(-1, -0.76, 7), ...lin(-0.66, 0.66, 13), ...lin(0.76, 1, 7)];
  // black glass from edge to edge, wider and deeper than the picture, its lower corners round, and cheeks of the same glass that reach over to the vents
  m.loft(us.map((u) => [lo - 0.05 + 0.02 * Math.abs(u) ** 9, lo, lo + SH * roofline(u) + 0.004].map((y) => bend(u * (H + 0.004), y, -0.0016))), GLOSS, { M });
  for (const s of [-1, 1]) m.loft([0.99, 1.05, 1.11].map((k, i) => [lo - 0.032 + i * 0.004, lo + SH * [0.46, 0.44, 0.42][i]].map((y) => bend(s * k * H, y, -0.006 - i * 0.016))), GLOSS, { M });
  { const [u0, v0, u1, v1] = area(...FACE), st = scr.p.length / 3, n = us.length; for (let j = 0; j < 2; j++) for (const u of us) { const x = u * H * 0.994, k = j * roofline(u) * 0.99; v.set(...bend(x, lo + SH * k)).applyMatrix4(M); scr.p.push(v.x, v.y, v.z); scr.u.push(mix(u0, u1, x / SW + 0.5), mix(v0, v1, k)); }
    for (let i = 1; i < n; i++) { const a = st + i; scr.i.push(a - 1, a, a + n, a - 1, a + n, a + n - 1); } }
  // the brow: a thin deep shell of leather. It lies low over the glass, spreads its shoulders into the tops of the vents, and its ends run out to a round tip at half the
  // height of the picture and hang there free
  const T0 = 0.4, half = [[0.985, T0 - 0.05], [0.992, T0], ...ARCH.filter((p) => p[1] > T0 + 0.05 && p[1] < 1)], line = [...half, [0, 1], ...[...half].reverse().map(([x, y]) => [-x, y])], pt = line.map(([x, y]) => [x * H, lo + SH * y]), n = line.length;
  const lip = [[0.001, -0.004], [0.0015, 0.018], [0.003, 0.033], [0.006, 0.037], [0.0095, 0.035], [0.0122, 0.028], [0.0145, 0.008], [0.014, -0.012]]; // [how far out, how far towards you]
  const row = lip.map(([o, z], j) => pt.map(([x, y], i) => { const a = pt[Math.max(0, i - 1)], b = pt[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, v0 = line[i][1], end = i === 0 || i === n - 1 ? 0.04 : i === 1 || i === n - 2 ? 0.45 : 1, k = ss(T0 - 0.05, 0.8, v0), w = end * mix(0.55, 1, k), wide = 1 + (j > 4 ? (j - 4) * 0.42 * ss(0.25, 0.75, Math.abs(line[i][0])) * k : 0); return bend(x + nx * o * w * wide, y + ny * o * w, z > 0 ? z * end * mix(0.3, 1, k) : z); }));
  m.loft(row, MATT, { M, hard: 70 }); m.loft([0, 1, 2].map((j) => row[j].map(([x, y, z]) => [x * 0.999, y - 0.0004, z])), GLOSS, { M, hard: 70 });
  { const f = skin(row.map((r) => r.map((p) => v.set(...p).applyMatrix4(M).toArray())), lip.map((_, i) => i)); m.seam(m.trace(f, [[4.6, 2], [4.6, n * 0.3], [4.6, n * 0.5], [4.6, n * 0.7], [4.6, n - 3]], 44), MATT, { two: false, w: 0.006 }); }
  const c0 = row[6].map((p) => v.set(...p).applyMatrix4(M).toArray()); P.crest = c0.filter((_, i) => line[i][1] > 0.6); return P;
}

// ---------------------------------------------------------------- what stands still behind the wheel: a dark cowl, and two tall blades of carbon
export function column(m, D) {
  const W = mat4(D.wheel[0], D.wheel[1], D.wheel[2], -D.tilt), P = place(D), R = D.rim, q = new THREE.Vector3(0, -0.008, -0.05).applyMatrix4(W), e = [Math.min(P.y - SH / 2 - 0.12, q.y + 0.02), P.z + 0.004];
  m.turn(on(W, 0, 0, -0.03), [[0.0001, -0.16], [0.034, -0.16], [0.04, -0.03], [0.034, -0.026], [0.03, -0.012], [0.0001, -0.012]], S.SUEDE, { seg: 18 });
  // the cowl: low and wide. Whoever drives sees one thin curved edge of it over the boss, so it runs just above the line from his eye over the shield
  const by_ = new THREE.Vector3(0, 0.345 * (R + 0.016), 0.02).applyMatrix4(W), over = (z) => D.eye[1] - ((D.eye[1] - by_.y) / (D.eye[2] - by_.z)) * (D.eye[2] - z);
  m.loft([[0, 0.16, 0.04, -0.012], [0.3, 0.22, 0.042, 0.006], [0.65, 0.29, 0.042, 0.014], [1, 0.33, 0.04, 0.012]].map(([t, w, h, up]) => { const z = mix(q.z, e[1] - 0.03, t), y = over(z) + up; return lin(-1, 1, 9).map((u) => [D.wheel[0] + (u * w) / 2, y - 0.03 * Math.abs(u) ** 2.6 - (Math.abs(u) === 1 ? h * 0.6 : 0), z]); }), S.SUEDE, { hard: 60 });
  // the blades: long sickles that follow the rim, a hand's length above the spoke and half of it below
  for (const s of [1, -1]) { const at = (a, r) => [Math.cos(a) * r * R, Math.sin(a) * r * R], o = fillet([[0.05, -0.012, 0.002], at(-0.12, 0.76), at(-0.32, 0.88), at(-0.56, 0.9), at(-0.58, 0.965), at(-0.2, 0.975), at(0.2, 0.985), at(0.62, 1.0), at(0.66, 0.925), at(0.4, 0.88), at(0.14, 0.78), [0.05, 0.014, 0.002]].map(([x, y, r]) => [x * s, y, r]), 0.01, 2);
    if (s < 0) o.reverse(); m.plate(on(W, 0, 0, -0.034), o, 0.0042, CARBON, { bevel: 0.0013 }); }
}

// ---------------------------------------------------------------- the wheel. Local: z faces the driver, y is up
/** small signs, drawn as strokes on a field of 10 by 10 */
const SIGN = {
  arrow: [[[-4, 1.4], [0.4, 1.4], [0.4, 3.6], [4.6, 0], [0.4, -3.6], [0.4, -1.4], [-4, -1.4], [-4, 1.4]]], phone: [[[-3.6, 1.6], [-3.9, 3.2], [-2.2, 3.9], [-1.4, 1.9], [-2.3, 1.1], [-1.2, -1], [1, -2.2], [1.8, -1.3], [3.8, -2.2], [3.1, -3.9], [1.4, -3.6], [-1.6, -1.8], [-3.6, 1.6]]],
  voice: [[[-1.3, 0], [-1.3, 3.4], [0, 4.2], [1.3, 3.4], [1.3, 0], [0, -0.8], [-1.3, 0]], [[-2.8, 0.4], [-2, -1.8], [0, -2.6], [2, -1.8], [2.8, 0.4]], [[0, -2.6], [0, -4.2]], [[-1.8, -4.2], [1.8, -4.2]]], menu: [[[-3.6, 2.6], [3.6, 2.6]], [[-3.6, 0], [3.6, 0]], [[-3.6, -2.6], [3.6, -2.6]]], back: [[[-1.4, 4], [-3.8, 1.8], [-1.4, -0.4]], [[-3.8, 1.8], [1.4, 1.8], [3.4, 0.4], [3.4, -1.8], [1.4, -3.4], [-2, -3.4]]],
  gauge: [[[3.51, -3.12], [3.98, -0.83], [3.10, 1.32], [1.17, 2.63], [-1.16, 2.63], [-3.10, 1.33], [-3.98, -0.83], [-3.51, -3.11]], [[0, -1.4], [2, 1.6]]], view: [[[-4, -2.6], [4, -2.6], [4, 2.6], [-4, 2.6], [-4, -2.6]], [[-1, -2.6], [-1, 2.6]]], wash: [[[-4.2, 1.6], [-2, 3], [2, 3], [4.2, 1.6], [2, -2.6], [-2, -2.6], [-4.2, 1.6]], [[0, -2.6], [2.4, 1.8]]],
  lamp: [[[-0.4, 3], [-0.4, -3], [2.4, -2], [3.4, 0], [2.4, 2], [-0.4, 3]], [[-4, 1.6], [-1.8, 2]], [[-4, -1], [-1.8, -0.6]]], ride: [[[-3, 4], [3, 4]], [[-2.2, 2.6], [2.2, 1.7]], [[-2.2, 0.5], [2.2, -0.4]], [[-2.2, -1.6], [2.2, -2.5]], [[-3, -4], [3, -4]]], start: [[[-4, 3], [4, 3]], [[-4, 0.6], [4, 0.6]], [[-2.2, -2.8], [2.2, -2.8], [2.2, -1.2], [-2.2, -1.2]]],
};
const sign = (w, M, name, k = 0.001, slot = LED, t = 0.72, flip = 1) => { for (const l of SIGN[name]) for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], [bx, by] = l[i], d = Math.hypot(bx - ax, by - ay) || 1, nx = (-(by - ay) / d) * t * 0.5, ny = ((bx - ax) / d) * t * 0.5; w.face(M, [[ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny], [ax + nx, ay + ny]].map(([x, y]) => [x * k * flip, y * k]), slot, { z: 0.00025, flip: false }); } };

/** a gloved right hand closed round the rim. The rim runs along y through the origin, +x is outside, +z faces you. The fingers go over the outside and away behind it, and the
 *  thumb lies across it on the arm of the spoke. The cuff is where every cabin's cuff is, so the sleeves fit */
function fist(w, M) {
  const { GLOVE } = S, h = new Parts();
  h.tube([[0.07, -0.088, 0.078, 0.021, 0.026], [0.06, -0.058, 0.056, 0.021, 0.031], [0.049, -0.026, 0.037, 0.02, 0.0365], [0.041, -0.002, 0.021, 0.0175, 0.0405], [0.037, 0.004, 0.008, 0.0145, 0.0395], [0.034, 0.004, -0.002, 0.008, 0.035]], GLOVE, 11, 14, 0.8);
  h.ball(0.034, -0.02, 0.036, 0.0195, 0.027, 0.0165, GLOVE, 9, 6); // the heel of the thumb
  for (let k = 0; k < 4; k++) { const y = 0.0365 - k * 0.0212, q = [0.0104, 0.011, 0.0106, 0.0092][k], o = [0, 0.0025, 0.0015, -0.003][k]; // knuckle, first joint, and round the back of the rim
    h.tube([[0.037 + o, y - 0.002, 0.018, q * 0.9, q], [0.0385 + o, y, 0.006, q * 1.16, q * 1.08], [0.0355 + o, y + 0.001, -0.008, q * 1.02, q], [0.028, y + 0.002, -0.0215, q * 1.08, q * 1.03], [0.01, y + 0.002, -0.0285, q * 0.96, q * 0.97], [-0.008, y + 0.001, -0.027, q * 0.94, q * 0.95], [-0.0215, y, -0.0205, q * 0.8, q * 0.86], [-0.0275, y, -0.016, 0.0004, 0.0004]], GLOVE, 12, 8); }
  h.tube([[0.05, -0.036, 0.043, 0.019, 0.019], [0.037, -0.013, 0.0395, 0.0178, 0.017], [0.023, 0.0025, 0.0345, 0.0142, 0.0134], [0.0095, 0.011, 0.0295, 0.0131, 0.0126], [-0.004, 0.0162, 0.0252, 0.0119, 0.011], [-0.0155, 0.0195, 0.0222, 0.0112, 0.01], [-0.0235, 0.0215, 0.0205, 0.0086, 0.0076], [-0.0272, 0.0225, 0.0198, 0.0004, 0.0004]], GLOVE, 14, 10);
  h.tube([[0.063, -0.073, 0.067, 0.0262, 0.0302], [0.066, -0.08, 0.072, 0.0272, 0.0315], [0.078, -0.104, 0.091, 0.029, 0.034]], RUBBER, 5, 14, 0.85); h.tube([[0.0685, -0.0855, 0.0762, 0.0292, 0.0335], [0.0715, -0.0915, 0.0808, 0.0295, 0.034]], S.STITCH, 3, 14, 0.85);
  w.join(h, M);
}

export function wheel(w, D) {
  const R = D.rim, U = R + 0.016, cap = (y, b, k) => { const h = clamp(0.5 + (0.5 * (b - y)) / k, 0, 1); return mix(b, y, h) - k * h * (1 - h); }; // U = the wheel's own ruler: half its width
  const line = (a) => { const c = Math.cos(a), q = Math.sin(a), y = q < 0 ? -cap(-q * R, R * 0.885, R * 0.17) : cap(q * R, R * 0.985, R * 0.05); return [c * R * (1 + 0.035 * ss(-0.45, -0.75, q) * ss(0.2, 0.7, Math.abs(c))), y]; };
  // its section, wide across and flatter towards you; how fat it is all round: full where the thumbs lie, slimmer over the crown and along the foot
  const sec = fillet([[-0.0158, -0.0095], [-0.002, -0.0165], [0.0148, -0.0105], [0.0158, 0.005], [0.004, 0.0148], [-0.0125, 0.0118]], 0.0095, 2), fat = (a) => { const q = Math.sin(a); return [mix(1, 0.84, ss(0.62, 0.86, q)) * mix(1, 0.88, ss(-0.5, -0.8, q)) + 0.13 * Math.exp(-(((q - 0.5) / 0.17) ** 2)) + 0.05 * Math.exp(-(((q + 0.42) / 0.17) ** 2)), 1 + 0.07 * Math.exp(-(((q - 0.5) / 0.17) ** 2))]; }, TOP = 0.86, LOW = 0.8, n = 84;
  const ring = (a, k = 0, grow = 0) => { const [x, y] = line(a), p = line(a - 0.01), q = line(a + 0.01), [f, e] = fat(a), g = 1 + grow / 0.015; let tx = q[0] - p[0], ty = q[1] - p[1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l; return sec.map(([u, v]) => [x + ty * u * f * g + tx * k, y - tx * u * f * g + ty * k, v * e * g]); };
  for (const [a, b, slot] of [[-LOW, TOP, MATT], [TOP, Math.PI - TOP, CARBON], [Math.PI - TOP, Math.PI + LOW, MATT], [Math.PI + LOW, TAU - LOW, CARBON]]) w.loft(lin(a, b, Math.round(((b - a) / TAU) * n) + 1).map((t) => ring(t)), slot, { loop: true, hard: 60 });
  for (const a of [TOP, Math.PI - TOP, -LOW, LOW - Math.PI]) w.loft([ring(a, -0.0007, 0.0002), ring(a, 0.0007, 0.0002)], RUBBER, { loop: true }); // a fine dark seam where leather meets carbon
  { const as = lin(0, TAU, 121), f = skin(as.map((a) => { const r = ring(a, 0, 0.0003); return [...r, r[0]]; }), as), inner = sec.length - 2; for (const [a, b] of [[-LOW + 0.03, TOP - 0.03], [Math.PI - TOP + 0.03, Math.PI + LOW - 0.03]]) { const t0 = a < 0 ? a + TAU : a, parts = a < 0 ? [[t0, TAU - 0.001], [0.001, b]] : [[t0, b]]; for (const [p, q] of parts) w.seam(w.trace(f, [[p, inner + 0.5], [q, inner + 0.5]], Math.ceil((q - p) / 0.07)), MATT, { two: false, w: 0.0062 }); } } // sewn along the inside

  // two arms of leather that grow out of the rim, and between them one plate of black glass
  for (const s of [-1, 1]) w.loft([[0.765, -0.09, 0.185, 0.0022], [0.785, -0.095, 0.192, 0.0058], [0.82, -0.115, 0.215, 0.0084], [0.87, -0.16, 0.265, 0.0098], [0.905, -0.24, 0.335, 0.0085], [0.93, -0.31, 0.4, 0.006]].map(([x, a, b, t]) => fillet([[a * U, -t - 0.002], [b * U, -t - 0.002], [b * U, t], [a * U, t]], 0.0085, 3).map(([y, z]) => [s * x * Math.sqrt(Math.max(0.2, 1 - Math.max(0, x - 0.86) * Math.abs(y / U) * 1.1)) * U, y, z])), MATT, { loop: true, hard: 55 });
  const half = [[0.2, -0.53, 0.01], [0.38, -0.51, 0.03], [0.485, -0.39, 0.02], [0.69, -0.2, 0.03], [0.775, -0.09, 0.012], [0.775, 0.17, 0.012], [0.69, 0.225, 0.02], [0.36, 0.25, 0.02], [0.2, 0.26, 0.01]].map(([x, y, r]) => [x * U, y * U, r]);
  w.plate(mat4(0, 0, 0.0025), fillet(both(half), 0.004, 3), 0.011, LINING, { bevel: 0.0016 });
  // the spoke below: two slim prongs that come out from under the black plate, stand apart round a long slot, and spread into the leather of the foot
  for (const s of [-1, 1]) w.loft([[-0.45, 0.05, 0.1, -0.004], [-0.53, 0.05, 0.1, 0.0005], [-0.62, 0.047, 0.097, 0.0045], [-0.7, 0.046, 0.1, 0.0085], [-0.745, 0.04, 0.115, 0.0125], [-0.785, 0.012, 0.15, 0.0152], [-0.83, 0.0, 0.17, 0.0142], [-0.865, 0.0, 0.17, 0.008]].map(([y, a, b, z]) => fillet([[a, -0.008], [b, -0.008], [b, z], [a, z]].map(([x, q]) => [x * U, q]), 0.0024, 2).map(([x, q]) => [s * x, y * U, q])), METAL, { loop: true, hard: 50 });
  // the shield: leather over a cushion, broad at the shoulders, narrow at the foot
  const pad = fillet(both([[0.13, -0.4, 0.04], [0.285, -0.31, 0.07], [0.425, -0.06, 0.08], [0.425, 0.12, 0.07], [0.335, 0.295, 0.05], [0.14, 0.345, 0.05]]).map(([x, y, r]) => [x * U, y * U, r]), 0.02, 3);
  w.loft([[1, 0], [1, 0.009], [0.988, 0.0145], [0.955, 0.0195], [0.87, 0.0255], [0.68, 0.0315], [0.42, 0.035], [0.02, 0.0362]].map(([k, z]) => pad.map(([x, y]) => [x * k, y * k, z])), MATT, { loop: true, hard: 40 });
  // in the middle a round of plain yellow in a wide black ring
  { const M = mat4(0, 0, 0.0332); w.turn(M, [[0.0335, -0.002], [0.0335, 0.0024], [0.032, 0.0038], [0.0262, 0.0042], [0.0243, 0.0028]], GLOSS, { seg: 30 }); w.turn(M, [[0.0243, 0.0028], [0.0236, 0.0036], [0.018, 0.0045], [0.0001, 0.0051]], GOLD, { seg: 30 }); }

  const Z = 0.0025, at = (x, y, z = Z, r = 0) => mat4(x * U, y * U, z, 0, 0, r), cut = (M, o, slot = DARK, h = 0.0012) => { w.face(on(M, 0, 0, 0.0002), inset(o, -0.0007), RUBBER); w.plate(on(M, 0, 0, h), o, h, slot, { bevel: 0.0005 }); };
  for (const s of [-1, 1]) {
    // the arrows: two small black tabs that stand up behind the shoulders of the shield, over the edge of the glass
    const f = fillet([[-0.075, 0.045, 0.004], [-0.055, -0.035, 0.004], [0.1, -0.05, 0.004], [0.085, 0.02, 0.006], [0.0, 0.05, 0.006]].map(([x, y, r]) => [x * U * s, y * U, r]), 0.004, 2); if (s < 0) f.reverse(); const M = on(at(s * 0.47, 0.285, 0.0085), 0, 0, 0, -0.42, s * 0.12, s * 0.06); w.plate(M, f, 0.01, LINING, { bevel: 0.0011 }); sign(w, on(M, s * 0.0025, -0.0005, 0.0002), 'arrow', 0.00085, LED, 0.85, s);
  }
  // left: voice, phone, cruise. right: a small touch pad with its cross, and two keys for the view
  for (const [x, y, k] of [[-0.655, 0.07, 'voice'], [-0.535, 0.09, 'phone'], [-0.66, -0.04, 'gauge'], [-0.535, -0.03, 'menu'], [0.53, 0.085, 'view'], [0.53, -0.03, 'back']]) sign(w, at(x, y), k, 0.0008);
  { const o = rrect(0.029, 0.034, 0.003, 3), M = at(0.668, 0.022); cut(M, o, GLOSS, 0.0014); for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) w.face(on(M, x * 0.0088, y * 0.0098, 0.0017, 0, 0, Math.atan2(-x, y)), [[-0.0019, -0.0008], [0.0019, -0.0008], [0, 0.0015]], LED); for (const q of [0, 1]) w.face(on(M, 0, 0, 0.0016, 0, 0, q * Math.PI / 2), rrect(0.0075, 0.0005, 0.0001, 1), LED); }
  // along the lower edges: a row of keys each side, laid on the slope
  for (const s of [-1, 1]) for (const [i, k] of ['wash', 'lamp', 'ride'].entries()) { if (s > 0 && i === 2) continue; const x = mix(0.61, 0.475, i / 2), y = mix(-0.165, -0.335, i / 2), M = at(s * x, y, Z, s * 0.82); cut(M, rrect(0.0175, 0.0155, 0.003, 2), GLOSS); sign(w, on(M, 0, 0, 0.0013, 0, 0, -s * 0.82), s > 0 ? ['wash', 'ride', 'gauge'][i] : k, 0.00072, s < 0 && i === 1 ? GOLD : LED); }
  { // the lever of tempers: red, in a ring that goes from blue over yellow to red
    const M = at(0.385, -0.335), a0 = 4.0, a1 = 1.3, g = 9, L = -0.5; w.turn(M, [[0.0132, 0], [0.0132, 0.0024], [0.0122, 0.0036], [0.0085, 0.0036], [0.008, 0.0022], [0.0001, 0.0022]], GLOSS, { seg: 22 }); for (let i = 0; i < g; i++) { const p = mix(a0, a1, i / g), q = mix(a0, a1, (i + 1) / g); w.face(M, [[p, 0.0148], [p, 0.0166], [q, 0.0166], [q, 0.0148]].map(([a, r]) => [Math.cos(a) * r, Math.sin(a) * r]), i < 3 ? BLUE : i < 6 ? GOLD : HOT, { z: 0.0004 }); }
    w.plate(on(M, 0, 0, 0.0122, 0, 0, L), fillet(both([[0.0024, -0.0125], [0.0042, -0.004], [0.0036, 0.006], [0.002, 0.0145]]), 0.002, 2), 0.01, B, { bevel: 0.0014 }); w.face(on(M, -Math.sin(L) * 0.0095, Math.cos(L) * 0.0095, 0.0124, 0, 0, L), rrect(0.0011, 0.0045, 0.0003, 1), KNOB); // a long grip across a dark round
    for (const [x, y, k] of [[0.27, -0.375, 'wash'], [0.33, -0.455, 'ride'], [0.495, -0.235, 'gauge']]) sign(w, at(x, y), k, 0.00068, LED, 0.75); }
  { const M = at(0, -0.462); sign(w, on(M, 0, 0, 0.0002), 'start', 0.00105, KNOB, 1.1); } // touch to start
  w.face(at(-0.3, -0.33, Z + 0.0003), [[-0.002, -0.0024], [0.0026, 0], [-0.002, 0.0024]], GOLD);

  // the lamps in the crown: a long dark window that runs out in two points
  const lampAt = (i) => { const a = Math.PI / 2 - (i - (LAMPS - 1) / 2) * 0.086, p = line(a), q = line(a + 0.01), o = line(a - 0.01); return mat4(p[0], p[1], 0.0151, -0.05, 0, Math.atan2(o[1] - q[1], o[0] - q[0])); };
  w.loft(lin(-1.5, LAMPS + 0.5, 19).map((i) => { const M = lampAt(i), k = Math.sqrt(Math.max(0, 1 - Math.abs((i - (LAMPS - 1) / 2) / (LAMPS / 2 + 1)) ** 3.2)); return [[-0.0064 * k, -0.0022], [-0.0058 * k, 0.0002], [0.0054 * k, 0.0002], [0.006 * k, -0.0028]].map(([y, z]) => new THREE.Vector3(0, y, z).applyMatrix4(M).toArray()); }), LINING, { hard: 30 });
  const first = w.c; for (let i = 0; i < LAMPS; i++) w.face(on(lampAt(i), 0, -0.0002, 0.0007), disc(0.00235, 9), RUBBER); const each = (w.c - first) / LAMPS;
  const wrists = [1, -1].map((s) => { const g = 0.12, p = line(g), M = mat4(s * p[0], p[1], 0, 0, 0, s * g, s, 1, 1); fist(w, M); return new THREE.Vector3(0.08, -0.106, 0.094).applyMatrix4(M); }), elbows = [1, -1].map((s) => new THREE.Vector3(D.wheel[0] + s * 0.3, 0.44, 0.62));
  /** the lamps, from both ends to the middle: yellow, then red, and all of them blue when it is time. slots = the built wheel's aS */
  const lamps = (slots) => { let was = '', clock = 0; return (_, b, dt) => { clock += dt; const v = clamp((b.rpm - 0.5) / 0.43, 0, 1), k = (b.shiftWin ?? 0) > 0.01 ? (Math.sin(clock * 40) > -0.2 ? 99 : 0) : Math.round(v * LAMPS), key = `${k}`; if (key === was) return; was = key;
    for (let i = 0; i < LAMPS; i++) { const o = Math.min(i, LAMPS - 1 - i), s = k === 99 ? BLUE : o * 2 >= k ? RUBBER : o < 2 ? GOLD : HOT; for (let j = 0; j < each; j++) slots.array[first + i * each + j] = s; } slots.clearUpdateRanges(); slots.addUpdateRange(first, LAMPS * each); slots.needsUpdate = true; }; };
  return { wrists, elbows, lamps };
}

// ---------------------------------------------------------------- the picture. In the middle the yellow dial, nought at the foot, eight at the top, and in its open quarter
// the speed over the gear. Music on the left, the car and its tyres on the right, along the foot the engine's work in orange and the nitrous in green
const INK = '#f4f6fa', GREY = '#a3adbd', RED = '#ff3a34', AMBER = '#f0982a', GREEN = '#7fe04a', ICE = '#9fd0ff', DIM = 'rgba(255,255,255,.13)';
let ground = null; const paper = (g) => { if (ground?.g === g) return ground; const v = (x, y, w, h, a, b, flat) => { const q = flat ? g.createLinearGradient(x, y, x + w, y) : g.createLinearGradient(x, y, x, y + h); q.addColorStop(0, a); q.addColorStop(1, b); return q; }, gold = g.createRadialGradient(320, 87, 32, 320, 87, 82); gold.addColorStop(0, '#c98d12'); gold.addColorStop(0.45, '#eaad1f'); gold.addColorStop(1, '#f2b92c'); return (ground = { g, map: v(0, 30, 0, 135, '#15233f', '#1d3f73'), card: v(110, 0, 120, 0, '#0c1628', '#1c3357', true), right: v(0, 30, 0, 130, '#111a2c', '#1d2f4d'), gold }); };
const RPM = 8.6, turn = (k) => Math.PI / 2 + (k * Math.PI) / 8; // thousands -> where on the dial
export function face(ui, d) {
  const { g, T, box, arc, line } = ui, v = clamp(d.rpm, 0, 1.02) * RPM, now = ui.hot(d), cx = 320, cy = 87, R = 82, P = paper(g), poly = (p, col) => { g.fillStyle = col; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }, slab = (x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  box(0, 0, 1024, 256, '#05070c');
  const mark = (x, y, f, col = '#eaf0ff', k = 1) => { g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = g.fillStyle = col; g.lineWidth = 2.2; g.beginPath(); f(); g.stroke(); g.restore(); }, fan = () => { for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; g.moveTo(0, 0); g.bezierCurveTo(Math.cos(a) * 9, Math.sin(a) * 9, Math.cos(a + 0.9) * 11, Math.sin(a + 0.9) * 11, Math.cos(a + 1.1) * 3, Math.sin(a + 1.1) * 3); } }, man = () => { g.roundRect(-6.5, -8, 4, 11, 2); g.roundRect(-5, 3, 12, 4, 2); }, air = () => { for (const y of [-4, 0, 4]) { g.moveTo(-8, y); g.quadraticCurveTo(-4, y - 3, 0, y); g.quadraticCurveTo(4, y + 3, 8, y); } }, side_ = () => { g.moveTo(-7, -4); g.lineTo(5, -5); g.quadraticCurveTo(8, 0, 5, 4); g.lineTo(-5, 4); g.closePath(); g.moveTo(3, 4); g.lineTo(7, 7); }, fog = () => { g.moveTo(-1, -6); g.lineTo(-1, 6); g.quadraticCurveTo(-10, 0, -1, -6); for (const y of [-4, 0, 4]) { g.moveTo(3, y); g.lineTo(9, y + 1.5); } g.moveTo(6, -6); g.lineTo(6, 7); }, park = () => { g.moveTo(-3, 6); g.lineTo(-3, -6); g.lineTo(2, -6); g.quadraticCurveTo(6, -3, 2, 0); g.lineTo(-3, 0); }, bulb = () => { g.arc(0, -1, 5, 2.4, 7); g.moveTo(-2, 5); g.lineTo(2, 5); }, lamp = () => { g.moveTo(1, -6); g.lineTo(1, 6); g.quadraticCurveTo(10, 0, 1, -6); for (const y of [-4, 0, 4]) { g.moveTo(-3, y); g.lineTo(-9, y + 1.5); } }, pane = () => { g.moveTo(-8, 5); g.lineTo(-5, -5); g.lineTo(5, -5); g.lineTo(8, 5); g.closePath(); g.moveTo(0, 3); g.lineTo(0, -3); };
  // two cards to the left of the dial, their edges round it like rings in water: outside a map, inside it the music. One wide card to the right
  g.save(); g.beginPath(); g.rect(0, 24, 640, 140); g.clip(); g.fillStyle = P.map; g.fillRect(0, 24, 320, 140);
  g.strokeStyle = 'rgba(190,220,255,.42)'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-4, 142); g.lineTo(44, 118); g.lineTo(58, 78); g.lineTo(112, 58); g.moveTo(44, 118); g.lineTo(118, 134); g.moveTo(58, 78); g.lineTo(30, 40); g.stroke(); g.lineWidth = 0.8; g.beginPath(); g.moveTo(24, 160); g.lineTo(30, 126); g.moveTo(96, 63); g.lineTo(100, 130); g.moveTo(44, 60); g.lineTo(96, 34); g.moveTo(10, 100); g.lineTo(52, 98); g.moveTo(74, 170); g.lineTo(84, 70); g.lineTo(80, 30); g.moveTo(88, 98); g.lineTo(118, 92); g.stroke(); poly([[70, 146], [78, 128], [86, 146], [78, 141]], '#ff3a34');
  const ringed = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(cx + 18, cy + 6, r, 0, 7); g.fill(); }; g.save(); g.beginPath(); g.rect(0, 0, 320, 200); g.clip(); ringed(224, '#05070c'); ringed(220, P.card); g.restore();
  poly([[330, 24], [640, 24], [640, 164], [330, 164]], P.right); g.restore();
  g.strokeStyle = '#d92a28'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(396, 32); g.lineTo(512, 32); g.lineTo(596, 62); g.lineTo(615, 150); g.lineTo(406, 150); g.stroke();
  // the music's own card, in small type
  const L = d.levels; slab(150, 38, 46, 34, 3, 'rgba(120,160,220,.26)'); for (let i = 0; i < 9; i++) { const q = L ? L[Math.floor((i / 9) * L.length)] : 0, k = 3 + q * 24; box(154.5 + i * 4.4, 68 - k, 2.4, k, L ? '#fff' : 'rgba(215,230,255,.6)'); }
  const wrap = (t, w, size, weight) => { const o = ['']; g.font = `${weight} ${size}px ${ui.F}`; for (const q of t.split(' ')) { const n = o[o.length - 1] ? `${o[o.length - 1]} ${q}` : q; if (g.measureText(n).width > w && o[o.length - 1]) o.push(q); else o[o.length - 1] = n; } return o.slice(0, 2); };
  { const a = wrap(d.track || 'Radio', 112, 16.5, 600), b = wrap(SAY[d.radio] || SAY.off, 108, 14, 500); let y = a.length + b.length > 3 ? 87 : 91; for (const t of a) { T(t, 173, y, 16.5, INK, 'center', 600); y += 16; } y += 1; for (const t of b) { T(t, 173, y, 14, '#b4c6e0', 'center', 500); y += 14; } }
  // the car from above, its four tyres in the colour of their warmth
  const warm = d.tyre > 0.85 ? '#ff5a3e' : d.tyre < 0.3 ? '#6aa8ff' : '#6fe07a', kx = 462, ky = 98; g.save(); g.translate(kx, ky); g.scale(0.94, 0.94); g.translate(-kx, -ky); g.fillStyle = 'rgba(110,190,255,.14)'; g.strokeStyle = '#8cc8ff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(kx - 12, ky - 50); g.quadraticCurveTo(kx, ky - 57, kx + 12, ky - 50); g.lineTo(kx + 19, ky - 28); g.lineTo(kx + 15, ky - 4); g.lineTo(kx + 20, ky + 22); g.lineTo(kx + 17, ky + 47); g.lineTo(kx - 17, ky + 47); g.lineTo(kx - 20, ky + 22); g.lineTo(kx - 15, ky - 4); g.lineTo(kx - 19, ky - 28); g.closePath(); g.fill(); g.stroke();
  g.lineWidth = 1; g.beginPath(); for (const p of [[[-12, -14], [12, -14], [10, 0], [-10, 0], [-12, -14]], [[-9, 14], [9, 14], [11, 26], [-11, 26], [-9, 14]], [[-13, -44], [-9, -20]], [[13, -44], [9, -20]], [[-18, 34], [18, 34]], [[-24, -30], [24, -30]], [[-24, 32], [24, 32]], [[0, -30], [0, -14]]]) p.forEach(([x, y], i) => (i ? g.lineTo(kx + x, ky + y) : g.moveTo(kx + x, ky + y))); g.stroke(); for (const [x, y] of [[-28, -43], [21, -43], [-30, 19], [22, 19]]) slab(kx + x, ky + y, 7, 25, 3, warm); g.restore();
  T('TYRES', 510, 78, 15.5, '#c3d3ea', 'left', 500); T(d.tyre > 0.85 ? 'HOT' : d.tyre < 0.3 ? 'COLD' : 'GOOD', 510, 100, 23, warm, 'left', 600); box(510, 119, 80, 4, DIM); box(510, 119, 80 * clamp(d.tyre, 0, 1), 4, warm);
  // along the foot: a fine dark weave, two slim bars. It lies as high as it can, clear of the rim, and keeps to the two ends
  box(0, 156, 640, 44, '#090b10'); for (let i = 0; i < 74; i++) line(i * 8.4, 158, i * 8.4 + 10, 188, 0.8, 'rgba(255,255,255,.06)'); line(0, 157, 640, 157, 1, 'rgba(160,190,230,.25)'); T('POWER', 16, 171, 16, AMBER, 'left', 600); box(66, 167, 92, 7, 'rgba(240,152,42,.2)'); box(66, 167, 92 * clamp(d.load, 0, 1), 7, AMBER);
  mark(180, 171, lamp, GREEN, 0.75); mark(204, 171, () => { g.arc(0, 0, 8, 0, 7); g.moveTo(0, -4); g.lineTo(0, 1); g.moveTo(0, 3); g.lineTo(0, 4.6); }, d.rpm > 0.93 ? RED : 'rgba(255,190,80,.28)', 0.75);
  T('NITROUS', 428, 171, 18, d.nosOn ? '#fff' : GREEN, 'left', 600); box(496, 165, 130, 11, 'rgba(127,224,74,.2)'); box(496, 165, 130 * clamp(d.nos, 0, 1), 11, d.nosOn ? '#fff' : GREEN);
  // the dial, a whole round: a dark rim, a fine ring of ticks, the yellow, thin figures, nought at the foot
  const disc_ = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }; disc_(R + 10, '#05070c'); arc(cx, cy, R + 1, 0, 7, 1.8, now || 'rgba(225,232,245,.8)'); disc_(R - 7, P.gold); disc_(35, '#0a0c11'); arc(cx, cy, 35, 0, 7, 1.6, '#5c430a');
  arc(cx, cy, R - 3.5, turn(8.5), turn(10), 5.5, RED); for (let i = 0; i <= 50; i++) { const a = turn(i / 5), c = Math.cos(a), s = Math.sin(a), big = i % 5 === 0; line(cx + c * (R - 6.5), cy + s * (R - 6.5), cx + c * R, cy + s * R, big ? 2.2 : 0.9, INK); if (big) line(cx + c * (R - 13), cy + s * (R - 13), cx + c * (R - 7), cy + s * (R - 7), 2, '#1a1206'); }
  for (let i = 0; i <= 10; i++) { const a = turn(i), r = 55.5; T(String(i), cx + Math.cos(a) * r, cy + Math.sin(a) * r + 1, 19, i > 8 ? '#c40d12' : '#130e05', 'center', 500); }
  // its open quarter: a dark window that stays inside the ring
  g.save(); g.beginPath(); g.arc(cx, cy, R - 7.5, 0, 7); g.clip(); g.fillStyle = '#0a0d14'; g.beginPath(); g.moveTo(cx - 9, cy - 21); g.lineTo(cx + 90, cy - 21); g.lineTo(cx + 90, cy + 90); g.lineTo(cx + 9, cy + 90); g.lineTo(cx + 9, cy + 34); g.lineTo(cx - 9, cy + 20); g.closePath(); g.fill(); if (now) box(cx + 10, cy + 28, 34, 44, now); g.restore(); arc(cx, cy, R - 7.5, turn(9.33), turn(15.7), 1.4, 'rgba(210,222,240,.55)'); line(cx - 9, cy - 21, cx + 71, cy - 21, 1.4, 'rgba(210,222,240,.55)');
  T(String(d.speed), cx + 67, cy - 3, 37, INK, 'right', 500); T(d.unit, cx + 66, cy + 17, 11.5, GREY, 'right', 500); line(cx + 10, cy + 26, cx + 64, cy + 26, 1, 'rgba(210,222,240,.3)'); T(String(d.gear), cx + 27, cy + 48, 37, now ? '#05070c' : INK, 'center', 600);
  // the needle hangs straight down when nothing turns
  { const a = turn(v), c = Math.cos(a), s = Math.sin(a), r0 = 34; line(cx + c * r0, cy + s * r0, cx + c * (R - 2), cy + s * (R - 2), 3.4, 'rgba(20,4,2,.6)', 'round'); line(cx + c * r0, cy + s * r0, cx + c * (R - 2.5), cy + s * (R - 2.5), 2, '#f01c1e', 'round'); }

  // the passenger's strip: the same car, lying down
  const px = SIDE[0]; box(...SIDE, '#06080e'); const n = 34; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, h = 8 + 20 * k * k, on_ = k * 10 <= v; box(px + 16 + i * 5.6, 48 - h, 3.8, h, on_ ? now || (k > 0.85 ? RED : '#f2b92c') : k > 0.85 ? 'rgba(255,52,48,.42)' : DIM); }
  T(String(d.gear), px + 232, 32, 40, now || '#f2b92c', 'center', 600); T(String(d.speed), px + 322, 32, 42, INK, 'right', 600); T(d.unit, px + 328, 40, 16, GREY, 'left', 600);
  // the touch panels under the vents: warmth and air on the one, lamps and mirrors on the other. Small white signs afloat on one black glass
  { const [x, y, w, h] = CLIMATE, k = 0.5; box(x - 2, y - 2, w + 2, h + 4, '#050609'); [man, fan, pane].forEach((f, i) => mark(x + 60 + i * 15, y + 19, f, undefined, k)); T('AUTO', x + 107, y + 19.5, 7.5, AMBER, 'center', 500); [air, fan, man].forEach((f, i) => mark(x + 122 + i * 14, y + 19, f, undefined, k)); const q = g.createLinearGradient(x + 64, 0, x + 134, 0); q.addColorStop(0, '#2a5cff'); q.addColorStop(1, '#ff2a2a'); box(x + 64, y + 33.4, 70, 1.3, q); for (const [a, c] of [[64, '#2a5cff'], [134, '#ff2a2a']]) { g.strokeStyle = c; g.lineWidth = 1.4; g.beginPath(); g.arc(x + a, y + 34, 2.4, 0, 7); g.stroke(); } }
  { const [x, y, w, h] = LIGHTS, k = 0.5; box(x - 2, y - 2, w + 4, h + 4, '#050609'); mark(x + 58, y + 20, fog, undefined, k); mark(x + 58, y + 34, lamp, '#8be04a', k); mark(x + 75, y + 20, bulb, undefined, k); mark(x + 75, y + 34, park, undefined, k); for (const [a, b] of [[97, 18], [97, 36], [88, 27], [106, 27]]) box(x + a - (b === 27 ? 0.5 : 3), y + b - (b === 27 ? 3 : 0.5), b === 27 ? 1 : 6, b === 27 ? 6 : 1, '#eaf0ff'); mark(x + 119, y + 20, side_, undefined, k); mark(x + 119, y + 34, pane, undefined, k); mark(x + 138, y + 27, man, undefined, k); }
}
