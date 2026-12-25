// ALISEO V6: the wheel in the driver's hands and all he reads. A small wheel with a flat foot, carbon over the top with the shift lamps in it, black glass
// for thumbs either side of a leather shield, a red lever for the car's temper, and one spoke split in two below. Through it you look at a single bent sheet of
// glass under a soft arch, and in its middle at one yellow dial that starts at the foot and climbs round to ten. wheel() turns, column() and cluster() stand still.
import { THREE, S, area, mat4, on, lin, ss, mix, clamp, fillet, rrect, inset, skin } from './kit.js';
import { hand } from './hands.js';
import { SAY } from './dials.js';

const { SOFT, GLOSS, METAL, CARBON, LED, KNOB, LINING, RUBBER, HOT, DARK, B } = S, BLUE = S.A, GOLD = S.ACCENT, MATT = S.ARMOUR;
/** where things lie on the canvas: the driver's glass, the passenger's strip, the letters on the gate, and the two touch panels under the vents beside the wheel */
export const FACE = [0, 0, 640, 236], SIDE = [648, 0, 376, 60], GATE = [648, 72, 168, 40], CLIMATE = [648, 124, 184, 60], LIGHTS = [836, 124, 184, 60];
const SW = 0.362, SH = SW * (FACE[3] / FACE[2]), BOW = 0.028, LAMPS = 9, TAU = Math.PI * 2;
const both = (h) => [...h, ...[...h].reverse().map(([x, ...q]) => [-x, ...q])];

// ---------------------------------------------------------------- the glass and its arch
/** the upper edge of the glass: [x, y], 1 = half its width and its whole height. It falls from the middle in two soft shoulders */
const ARCH = fillet([[1.0, 0], [0.945, 0.4, 0.12], [0.8, 0.635, 0.12], [0.5, 0.89, 0.14], [0.27, 0.99, 0.1], [0, 1]], 0.1, 4, false), roofline = (u) => { const a = Math.abs(u); for (let i = 1; i < ARCH.length; i++) if (ARCH[i][0] <= a) { const [x0, y0] = ARCH[i - 1], [x1, y1] = ARCH[i]; return mix(y1, y0, (a - x1) / (x0 - x1 || 1)); } return 1; };
/** where the glass stands: in the window between the top of the rim and the boss, as this driver sees it. With a wheel set too low to look through, over it */
export function place(D) {
  const z = -0.452, c = Math.cos(D.tilt), s = Math.sin(D.tilt), r = D.rim * 0.95 - 0.014, y = D.wheel[1] + r * c, d = D.eye[2] - (D.wheel[2] - r * s), sight = D.eye[1] - ((D.eye[1] - y) / d) * (D.eye[2] - z), through = ss(0.635, 0.67, D.wheel[1]);
  return { x: D.wheel[0], y: mix(0.766, sight - 0.01 - SH / 2, through), z, M: mat4(D.wheel[0], mix(0.766, sight - 0.01 - SH / 2, through), z, mix(-0.2, -0.27, through)), w: SW, h: SH };
}
const bend = (x, y, z = 0) => [x, y, z + BOW * (x / (SW / 2)) ** 2];
export function cluster(m, scr, D) {
  const P = place(D), M = P.M, H = SW / 2, v = new THREE.Vector3(), lo = -SH / 2, us = [...lin(-1, -0.76, 7), ...lin(-0.66, 0.66, 13), ...lin(0.76, 1, 7)];
  // black glass from edge to edge, wider than the picture, and the picture on it
  m.loft(us.map((u) => [lo - 0.03 + 0.012 * u * u, lo + SH * roofline(u) + 0.004].map((y) => bend(u * (H + 0.004), y, -0.0016))), GLOSS, { M });
  { const [u0, v0, u1, v1] = area(...FACE), st = scr.p.length / 3, n = us.length; for (let j = 0; j < 2; j++) for (const u of us) { const x = u * H * 0.994, k = j * roofline(u) * 0.99; v.set(...bend(x, lo + SH * k)).applyMatrix4(M); scr.p.push(v.x, v.y, v.z); scr.u.push(mix(u0, u1, x / SW + 0.5), mix(v0, v1, k)); }
    for (let i = 1; i < n; i++) { const a = st + i; scr.i.push(a - 1, a, a + n, a - 1, a + n, a + n - 1); } }
  // the arch: leather drawn over a thin brow, its lip turned in towards the glass, its feet running out to both sides
  const way = both(ARCH.slice(0, -1).map(([x, y]) => [x, y])); way.splice(ARCH.length - 1, 0, [0, 1]); way.unshift([1.03, -0.24]); way.push([-1.03, -0.24]);
  // [how far out, how far up, z at the crown, slot of the strip that follows]
  const lip = [[0.001, 0.002, -0.004], [0.002, 0.004, 0.012], [0.004, 0.007, 0.032], [0.008, 0.012, 0.038], [0.014, 0.018, 0.037], [0.02, 0.024, 0.03], [0.023, 0.026, 0.012], [0.024, 0.024, -0.03], [0.02, 0.012, -0.09], [0.012, -0.02, -0.17]];
  const row = lip.map(([o, h, z]) => way.map(([x, y]) => { const k = ss(-0.1, 0.55, y), up = lo + SH * y + h * mix(0.35, 1, k), out = Math.sign(x) * o * mix(2.1, 1, k) * ss(0, 0.4, Math.abs(x)); return bend(x * H + out, up, z > 0 ? z * mix(0.3, 1, k) : z); }));
  m.loft(row, () => SOFT, { M, hard: 70 }); m.loft([0, 1].map((j) => row[j].map(([x, y, z]) => [x * 0.999, y - 0.0004, z])), GLOSS, { M, hard: 70 });
  { const f = skin(row.map((r) => r.map((p) => v.set(...p).applyMatrix4(M).toArray())), lip.map((_, i) => i)), n = way.length - 1; m.seam(m.trace(f, [[4.6, n * 0.04], [4.6, n * 0.3], [4.6, n * 0.5], [4.6, n * 0.7], [4.6, n * 0.96]], 44), SOFT, { two: false, w: 0.007 }); }
  return P;
}

// ---------------------------------------------------------------- what stands still behind the wheel: a dark cowl, and two tall blades of carbon
export function column(m, D) {
  const W = mat4(D.wheel[0], D.wheel[1], D.wheel[2], -D.tilt), P = place(D), R = D.rim, q = new THREE.Vector3(0, -0.008, -0.05).applyMatrix4(W), e = [P.y - SH / 2 - 0.06, P.z + 0.004];
  m.turn(on(W, 0, 0, -0.03), [[0.0001, -0.16], [0.034, -0.16], [0.04, -0.03], [0.034, -0.026], [0.03, -0.012], [0.0001, -0.012]], S.SUEDE, { seg: 18 });
  m.loft([[0, 0.1, 0.076], [0.12, 0.112, 0.084], [0.5, 0.15, 0.084], [0.85, 0.21, 0.076], [1.15, 0.24, 0.07]].map(([t, w, h]) => fillet([[-w / 2, -h / 2, 0.02], [w / 2, -h / 2, 0.02], [w * 0.36, h / 2, 0.03], [-w * 0.36, h / 2, 0.03]], 0.02, 3).map(([x, y]) => [D.wheel[0] + x, mix(q.y, e[0], t) + y, mix(q.z, e[1], t)])), S.SUEDE, { loop: true });
  // the blades: long sickles that follow the rim, a hand's length above the spoke and half of it below
  for (const s of [1, -1]) { const at = (a, r) => [Math.cos(a) * r * R, Math.sin(a) * r * R], o = fillet([[0.05, -0.012, 0.002], at(-0.12, 0.62), at(-0.36, 0.8), at(-0.56, 0.83), at(-0.6, 0.88), at(-0.3, 0.93), at(0, 0.95), at(0.35, 0.96), at(0.68, 0.97), at(0.9, 0.96), at(0.93, 0.9), at(0.7, 0.875), at(0.42, 0.84), at(0.18, 0.68), [0.05, 0.02, 0.002]].map(([x, y, r]) => [x * s, y, r]), 0.012, 2);
    if (s < 0) o.reverse(); m.plate(on(W, 0, 0, -0.034), o, 0.0042, CARBON, { bevel: 0.0013 }); const [tx, ty] = at(0.62, 0.9), T = on(W, s * tx, ty, -0.0334, 0, 0, s * 0.5); m.plate(T, rrect(0.0095, 0.002, 0.0006, 1), 0.0006, KNOB, { bevel: 0.0002 }); if (s > 0) m.plate(T, rrect(0.002, 0.0095, 0.0006, 1), 0.0006, KNOB, { bevel: 0.0002 }); }
}

// ---------------------------------------------------------------- the wheel. Local: z faces the driver, y is up
/** small signs, drawn as strokes on a field of 10 by 10 */
const SIGN = {
  arrow: [[[-4, 1.4], [0.4, 1.4], [0.4, 3.6], [4.6, 0], [0.4, -3.6], [0.4, -1.4], [-4, -1.4], [-4, 1.4]]], phone: [[[-3.4, 3.2], [-3.2, 0.2], [-0.2, -3], [3.2, -3.4]], [[-3.4, 3.2], [-1.6, 3.2]], [[3.2, -3.4], [3.2, -1.6]]], voice: [[[-3.6, -3], [-3.6, 1.6], [-1.4, 3.4], [0.8, 1.6], [0.8, -1]], [[2.2, 2.4], [3.4, 0.6], [2.2, -1.2]]],
  gauge: [[[-3.8, -2], [-3.4, 1.6], [0, 3.4], [3.4, 1.6], [3.8, -2]], [[0, -1], [2, 1.4]]], view: [[[-4, -2.6], [4, -2.6], [4, 2.6], [-4, 2.6], [-4, -2.6]], [[-1.6, 0], [1.8, 0]]], wash: [[[-4.2, 1.2], [0, 3.4], [4.2, 1.2]], [[-4.2, 1.2], [-1.4, -3], [1.4, -3], [4.2, 1.2]], [[0, -3], [1.8, 2]]],
  lamp: [[[-0.4, 3], [-0.4, -3], [2.4, -2], [3.4, 0], [2.4, 2], [-0.4, 3]], [[-4, 1.6], [-1.8, 2]], [[-4, -1], [-1.8, -0.6]]], ride: [[[-3, 4], [3, 4]], [[-2.2, 2.6], [2.2, 1.7]], [[-2.2, 0.5], [2.2, -0.4]], [[-2.2, -1.6], [2.2, -2.5]], [[-3, -4], [3, -4]]], start: [[[-4, 3], [4, 3]], [[-4, 0.6], [4, 0.6]], [[-2.2, -2.8], [2.2, -2.8], [2.2, -1.2], [-2.2, -1.2]]],
};
const sign = (w, M, name, k = 0.001, slot = LED, t = 0.95, flip = 1) => { for (const l of SIGN[name]) for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], [bx, by] = l[i], d = Math.hypot(bx - ax, by - ay) || 1, nx = (-(by - ay) / d) * t * 0.5, ny = ((bx - ax) / d) * t * 0.5; w.face(M, [[ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny], [ax + nx, ay + ny]].map(([x, y]) => [x * k * flip, y * k]), slot, { z: 0.00025, flip: false }); } };

export function wheel(w, D) {
  const R = D.rim, U = R + 0.016, cap = (y, b, k) => { const h = clamp(0.5 + (0.5 * (b - y)) / k, 0, 1); return mix(b, y, h) - k * h * (1 - h); }; // U = the wheel's own ruler: half its width
  const line = (a) => { const c = Math.cos(a), q = Math.sin(a), y = q < 0 ? -cap(-q * R, R * 0.885, R * 0.17) : cap(q * R, R * 0.985, R * 0.05); return [c * R * (1 + 0.035 * ss(-0.45, -0.75, q) * ss(0.2, 0.7, Math.abs(c))), y]; };
  // its section, wide across and flatter towards you; how fat it is all round: full where the thumbs lie, slimmer over the crown and along the foot
  const sec = fillet([[-0.0158, -0.0095], [-0.002, -0.0165], [0.0148, -0.0105], [0.0158, 0.005], [0.004, 0.0148], [-0.0125, 0.0118]], 0.0095, 2), fat = (a) => { const q = Math.sin(a); return [mix(1, 0.84, ss(0.62, 0.86, q)) * mix(1, 0.88, ss(-0.5, -0.8, q)) + 0.13 * Math.exp(-(((q - 0.5) / 0.17) ** 2)) + 0.05 * Math.exp(-(((q + 0.42) / 0.17) ** 2)), 1 + 0.07 * Math.exp(-(((q - 0.5) / 0.17) ** 2))]; }, TOP = 0.86, LOW = 0.8, n = 84;
  const ring = (a, k = 0, grow = 0) => { const [x, y] = line(a), p = line(a - 0.01), q = line(a + 0.01), [f, e] = fat(a), g = 1 + grow / 0.015; let tx = q[0] - p[0], ty = q[1] - p[1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l; return sec.map(([u, v]) => [x + ty * u * f * g + tx * k, y - tx * u * f * g + ty * k, v * e * g]); };
  for (const [a, b, slot] of [[-LOW, TOP, SOFT], [TOP, Math.PI - TOP, CARBON], [Math.PI - TOP, Math.PI + LOW, SOFT], [Math.PI + LOW, TAU - LOW, CARBON]]) w.loft(lin(a, b, Math.round(((b - a) / TAU) * n) + 1).map((t) => ring(t)), slot, { loop: true, hard: 60 });
  for (const a of [TOP, Math.PI - TOP, -LOW, LOW - Math.PI]) w.loft([ring(a, -0.0013), ring(a, -0.0009, 0.0006), ring(a, 0.0009, 0.0006), ring(a, 0.0013)], METAL, { loop: true }); // a thread of metal where leather meets carbon
  { const as = lin(0, TAU, 121), f = skin(as.map((a) => { const r = ring(a, 0, 0.0003); return [...r, r[0]]; }), as), inner = sec.length - 2; for (const [a, b] of [[-LOW + 0.03, TOP - 0.03], [Math.PI - TOP + 0.03, Math.PI + LOW - 0.03]]) { const t0 = a < 0 ? a + TAU : a, parts = a < 0 ? [[t0, TAU - 0.001], [0.001, b]] : [[t0, b]]; for (const [p, q] of parts) w.seam(w.trace(f, [[p, inner + 0.5], [q, inner + 0.5]], Math.ceil((q - p) / 0.07)), SOFT, { two: false, w: 0.0062 }); } } // sewn along the inside

  // two arms of leather that grow out of the rim, and between them one plate of black glass
  for (const s of [-1, 1]) w.loft([[0.665, -0.07, 0.165, 0.0042], [0.7, -0.075, 0.172, 0.0072], [0.76, -0.085, 0.185, 0.009], [0.82, -0.11, 0.215, 0.0098], [0.87, -0.16, 0.265, 0.0098], [0.905, -0.24, 0.335, 0.0085], [0.93, -0.31, 0.4, 0.006]].map(([x, a, b, t]) => fillet([[a * U, -t - 0.002], [b * U, -t - 0.002], [b * U, t], [a * U, t]], 0.0085, 3).map(([y, z]) => [s * x * Math.sqrt(Math.max(0.2, 1 - Math.max(0, x - 0.86) * Math.abs(y / U) * 1.1)) * U, y, z])), MATT, { loop: true, hard: 55 });
  const half = [[0.2, -0.485, 0.01], [0.4, -0.47, 0.03], [0.485, -0.39, 0.02], [0.665, -0.2, 0.02], [0.7, -0.075, 0.01], [0.7, 0.165, 0.01], [0.64, 0.215, 0.012], [0.36, 0.27, 0.02], [0.2, 0.29, 0.01]].map(([x, y, r]) => [x * U, y * U, r]);
  w.plate(mat4(0, 0, 0.0025), fillet(both(half), 0.004, 3), 0.011, DARK, { bevel: 0.0016, top: GLOSS });
  { // the spoke below: two prongs and the air between them
    const o = fillet(both([[0.135, -0.83, 0.002], [0.115, -0.78, 0.012], [0.1, -0.66, 0.02], [0.125, -0.47, 0.006]]).map(([x, y, r]) => [x * U, y * U, r]), 0.006, 3), slot = fillet([[-0.036, -0.79], [0.036, -0.79], [0.032, -0.53], [-0.032, -0.53]].map(([x, y]) => [x * U, y * U]), 0.004, 3); w.plate(mat4(0, 0, 0.0065), o, 0.012, CARBON, { bevel: 0.0022, holes: [slot] }); }
  // the shield: leather over a cushion, broad at the shoulders, narrow at the foot
  const pad = fillet(both([[0.16, -0.31, 0.03], [0.29, -0.2, 0.05], [0.41, -0.02, 0.04], [0.4, 0.13, 0.03], [0.3, 0.255, 0.03]]).map(([x, y, r]) => [x * U, y * U, r]), 0.02, 4);
  w.loft([[1, 0], [1, 0.0085], [0.985, 0.0125], [0.95, 0.0155], [0.86, 0.0185], [0.66, 0.0215], [0.4, 0.0235], [0.02, 0.024]].map(([k, z]) => pad.map(([x, y]) => [x * k, y * k, z])), MATT, { loop: true, hard: 40 });
  // in the middle a round of yellow in a black ring, and on it nothing but our own three lines of wind
  { const M = mat4(0, 0, 0.0215); w.turn(M, [[0.0325, -0.002], [0.0325, 0.0022], [0.0315, 0.0034], [0.0255, 0.0038], [0.0238, 0.0026]], GLOSS, { seg: 32 }); w.turn(M, [[0.0238, 0.0026], [0.0232, 0.0034], [0.018, 0.0042], [0.01, 0.0047], [0.0001, 0.0048]], GOLD, { seg: 32 });
    for (const k of [-1, 0, 1]) w.sweep([[-0.0098 - k * 0.002, k * 0.0056 - 0.0026, 0.0046, 1], [-0.0026, k * 0.0056 + 0.0012, 0.0051, 1], [0.0044, k * 0.0056 - 0.0012, 0.0051, 1], [0.0116 - k * 0.002, k * 0.0056 + 0.0026, 0.0046, 1]].map((p) => [p[0], p[1], p[2] + 0.0215, p[3]]), rrect(0.0021, 0.001, 0.0003, 1), DARK, { n: 8, cap: 0 }); }

  const Z = 0.0025, at = (x, y, z = Z, r = 0) => mat4(x * U, y * U, z, 0, 0, r), cut = (M, o, slot = DARK, h = 0.0012) => { w.face(on(M, 0, 0, 0.0002), inset(o, -0.0007), RUBBER); w.plate(on(M, 0, 0, h), o, h, slot, { bevel: 0.0005 }); };
  for (const s of [-1, 1]) {
    // the arrows: two dark flaps on the shoulders, tipped back
    const f = fillet([[0.35, 0.255, 0.004], [0.385, 0.15, 0.004], [0.64, 0.14, 0.004], [0.62, 0.215, 0.006], [0.47, 0.262, 0.006]].map(([x, y, r]) => [(x - 0.5) * U * s, (y - 0.2) * U, r]), 0.004, 3); if (s < 0) f.reverse(); const M = on(at(s * 0.5, 0.2, 0.0085), 0, 0, 0, -0.16, s * 0.1); w.plate(M, f, 0.006, MATT, { bevel: 0.0012 }); sign(w, on(M, s * 0.002, -0.001, 0.0002), 'arrow', 0.001, LED, 0.85, s);
  }
  // left: voice, phone, cruise. right: a small touch pad with its cross, and two keys for the view
  for (const [x, y, k] of [[-0.6, 0.055, 'voice'], [-0.485, 0.075, 'phone'], [-0.61, -0.045, 'gauge'], [-0.49, -0.035, 'view'], [0.485, 0.06, 'gauge'], [0.485, -0.045, 'view']]) sign(w, at(x, y), k, 0.00098);
  { const o = rrect(0.034, 0.034, 0.004, 3), M = at(0.605, 0.008); cut(M, o, GLOSS, 0.0014); for (let i = -1; i <= 1; i += 2) { w.face(on(M, i * 0.0075, 0, 0.0017), rrect(0.0018, 0.0018, 0.0006, 1), LED); w.face(on(M, 0, i * 0.0075, 0.0017), rrect(0.0018, 0.0018, 0.0006, 1), LED); } w.face(on(M, 0, 0, 0.0017), rrect(0.0018, 0.0018, 0.0006, 1), LED); w.face(on(M, 0, 0, 0.0016), rrect(0.0004, 0.03, 0, 1), METAL); w.face(on(M, 0, 0, 0.0016), rrect(0.03, 0.0004, 0, 1), METAL); }
  // along the lower edges: a row of keys each side, laid on the slope
  for (const s of [-1, 1]) for (const [i, k] of ['wash', 'lamp', 'ride'].entries()) { if (s > 0 && i === 2) continue; const x = mix(0.605, 0.455, i / 2), y = mix(-0.155, -0.325, i / 2), M = at(s * x, y, Z, s * 0.82); cut(M, rrect(0.0185, 0.0165, 0.003, 2)); sign(w, on(M, 0, 0, 0.0013, 0, 0, -s * 0.82), s > 0 ? ['view', 'ride', 'gauge'][i] : k, 0.00082, s < 0 && i === 1 ? GOLD : LED); }
  { // the lever of tempers: red, in a ring that goes from blue over yellow to red
    const M = at(0.37, -0.285), a0 = 3.75, a1 = 0.75, g = 11, L = -0.42; w.turn(M, [[0.0152, 0], [0.0152, 0.002], [0.0142, 0.003], [0.0128, 0.003], [0.0124, 0.0012]], DARK, { seg: 24 }); for (let i = 0; i < g; i++) { const p = mix(a0, a1, i / g) - 0.03, q = mix(a0, a1, (i + 1) / g) + 0.03; w.face(M, [[p, 0.0172], [p, 0.0202], [q, 0.0202], [q, 0.0172]].reverse().map(([a, r]) => [Math.cos(a) * r, Math.sin(a) * r]).reverse(), i < 4 ? BLUE : i < 7 ? GOLD : HOT, { z: 0.0004 }); }
    w.turn(M, [[0.0118, 0.001], [0.0118, 0.0062], [0.0106, 0.0076], [0.0001, 0.0082]], B, { seg: 22 }); w.plate(on(M, 0, 0, 0.0142, 0, 0, L), fillet(both([[0.0034, -0.0135], [0.0044, 0], [0.0028, 0.0165]]), 0.002, 2), 0.0075, B, { bevel: 0.0011 }); w.plate(on(M, -Math.sin(L) * 0.0105, Math.cos(L) * 0.0105, 0.0144, 0, 0, L), rrect(0.0015, 0.0055, 0.0004, 1), 0.0004, KNOB, { bevel: 0.0001 });
    for (const [x, y] of [[0.205, -0.19], [0.215, -0.27], [0.235, -0.35], [0.5, -0.33]]) w.face(at(x, y - 0.015, Z + 0.0003), rrect(0.0052, 0.0013, 0.0003, 1), LED); }
  { const M = at(0, -0.4); w.plate(on(M, 0, 0, 0.001), rrect(0.03, 0.021, 0.004, 3), 0.001, GLOSS, { bevel: 0.0005 }); sign(w, on(M, 0, 0.0005, 0.0011), 'start', 0.00125, KNOB, 1.1); } // touch to start
  w.face(at(-0.3, -0.33, Z + 0.0003), [[-0.002, -0.0024], [0.0026, 0], [-0.002, 0.0024]], GOLD);

  // the lamps in the crown: a long dark window that runs out in two points
  const lampAt = (i) => { const a = Math.PI / 2 - (i - (LAMPS - 1) / 2) * 0.086, p = line(a), q = line(a + 0.01), o = line(a - 0.01); return mat4(p[0], p[1], 0.0151, -0.05, 0, Math.atan2(o[1] - q[1], o[0] - q[0])); };
  w.loft(lin(-1.5, LAMPS + 0.5, 19).map((i) => { const M = lampAt(i), k = Math.sqrt(Math.max(0, 1 - Math.abs((i - (LAMPS - 1) / 2) / (LAMPS / 2 + 1)) ** 3.2)); return [[-0.0064 * k, -0.0022], [-0.0058 * k, 0.0002], [0.0054 * k, 0.0002], [0.006 * k, -0.0028]].map(([y, z]) => new THREE.Vector3(0, y, z).applyMatrix4(M).toArray()); }), LINING, { hard: 30 });
  const first = w.c; for (let i = 0; i < LAMPS; i++) w.face(on(lampAt(i), 0, -0.0002, 0.0007), rrect(0.0124, 0.0056, 0.0014, 1), RUBBER); const each = (w.c - first) / LAMPS;
  const wrists = [1, -1].map((s) => { const g = 0.12, p = line(g), M = mat4(s * p[0], p[1], 0, 0, 0, s * g, s, 1, 1); hand(w, M, 0.0145); return new THREE.Vector3(0.08, -0.106, 0.094).applyMatrix4(M); }), elbows = [1, -1].map((s) => new THREE.Vector3(D.wheel[0] + s * 0.265, 0.5, 0.32));
  /** the lamps, left to right: white, then red, and all of them blue when it is time. slots = the built wheel's aS */
  const lamps = (slots) => { let was = '', clock = 0; return (_, b, dt) => { clock += dt; const v = clamp((b.rpm - 0.5) / 0.43, 0, 1), k = (b.shiftWin ?? 0) > 0.01 ? (Math.sin(clock * 40) > -0.2 ? 99 : 0) : Math.round(v * LAMPS), key = `${k}`; if (key === was) return; was = key;
    for (let i = 0; i < LAMPS; i++) { const s = k === 99 ? BLUE : i >= k ? RUBBER : i < 5 ? KNOB : HOT; for (let j = 0; j < each; j++) slots.array[first + i * each + j] = s; } slots.clearUpdateRanges(); slots.addUpdateRange(first, LAMPS * each); slots.needsUpdate = true; }; };
  return { wrists, elbows, lamps };
}

// ---------------------------------------------------------------- the picture. In the middle the yellow dial, nought at the foot, eight at the top, and in its open quarter
// the speed over the gear. Music on the left, the car and its tyres on the right, along the foot the engine's work in orange and the nitrous in green
const INK = '#f4f6fa', GREY = '#a3adbd', RED = '#ff3a34', AMBER = '#f0982a', GREEN = '#7fe04a', ICE = '#9fd0ff', DIM = 'rgba(255,255,255,.13)';
let ground = null; const paper = (g) => { if (ground?.g === g) return ground; const v = (x, y, w, h, a, b, flat) => { const q = flat ? g.createLinearGradient(x, y, x + w, y) : g.createLinearGradient(x, y, x, y + h); q.addColorStop(0, a); q.addColorStop(1, b); return q; }, gold = g.createRadialGradient(320, 106, 38, 320, 106, 100); gold.addColorStop(0, '#c98d12'); gold.addColorStop(0.45, '#eaad1f'); gold.addColorStop(1, '#f2b92c'); return (ground = { g, left: v(0, 40, 0, 150, '#10203c', '#234a80'), right: v(0, 40, 0, 150, '#141a2a', '#1d2d49'), gold }); };
const RPM = 8.6, turn = (k) => Math.PI / 2 + (k * Math.PI) / 8; // thousands -> where on the dial
export function face(ui, d) {
  const { g, T, box, arc, line } = ui, v = clamp(d.rpm, 0, 1.02) * RPM, now = ui.hot(d), cx = 320, cy = 106, R = 102, P = paper(g), poly = (p, col) => { g.fillStyle = col; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }, slab = (x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  box(0, 0, 1024, 256, '#05070c');
  const mark = (x, y, f, col = '#eaf0ff') => { g.save(); g.translate(x, y); g.strokeStyle = g.fillStyle = col; g.lineWidth = 2.2; g.beginPath(); f(); g.stroke(); g.restore(); }, fan = () => { for (let k = 0; k < 3; k++) { const a = k * 2.094; g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + 0.6) * 7, Math.sin(a + 0.6) * 7, Math.cos(a) * 8, Math.sin(a) * 8); } }, man = () => { g.moveTo(-3, -7); g.lineTo(-1, 4); g.lineTo(6, 4); g.moveTo(-8, -2); g.lineTo(-5, -2); }, lamp = () => { g.moveTo(1, -6); g.lineTo(1, 6); g.quadraticCurveTo(10, 0, 1, -6); for (const y of [-4, 0, 4]) { g.moveTo(-3, y); g.lineTo(-9, y + 1.5); } }, pane = () => { g.moveTo(-8, 5); g.lineTo(-5, -5); g.lineTo(5, -5); g.lineTo(8, 5); g.closePath(); g.moveTo(0, 3); g.lineTo(0, -3); };
  // the two wings beside the dial
  poly([[0, 196], [0, 128], [60, 76], [140, 44], [250, 30], [250, 196]], P.left); poly([[640, 196], [640, 128], [580, 76], [500, 44], [390, 30], [390, 196]], P.right); box(0, 46, 640, 2, '#05070c');
  g.strokeStyle = '#e0302c'; g.lineWidth = 3; g.beginPath(); g.moveTo(404, 52); g.lineTo(500, 52); g.lineTo(602, 98); g.lineTo(618, 190); g.lineTo(404, 190); g.stroke();
  // music
  g.strokeStyle = 'rgba(150,195,255,.3)'; g.lineWidth = 3; g.beginPath(); g.moveTo(30, 196); g.quadraticCurveTo(70, 140, 60, 80); g.moveTo(0, 150); g.lineTo(112, 104); g.lineTo(112, 60); g.stroke(); poly([[116, 52], [250, 30], [250, 196], [116, 196]], 'rgba(8,14,30,.5)');
  const L = d.levels; slab(118, 58, 88, 44, 4, 'rgba(120,160,220,.28)'); for (let i = 0; i < 13; i++) { const q = L ? L[Math.floor((i / 13) * L.length)] : 0, k = 3 + q * 30, x = 124 + i * 6; box(x, 98 - k, 4, k, L ? '#fff' : 'rgba(215,230,255,.55)'); }
  const x0 = 40, W = 172, out = ['']; g.font = `700 26px ${ui.F}`; for (const q of (d.track || 'Radio').split(' ')) { const t = out[out.length - 1] ? `${out[out.length - 1]} ${q}` : q; if (g.measureText(t).width > W && out[out.length - 1]) out.push(q); else out[out.length - 1] = t; }
  const two = out.length > 1; out.slice(0, 2).forEach((t, i) => T(t, x0 + 4, (two ? 120 : 130) + i * 25, 26, INK, 'left')); T(SAY[d.radio] || SAY.off, x0 + 4, two ? 173 : 160, 18.5, '#c3d3ea', 'left', 600);
  // the car from above, its four tyres in the colour of their warmth
  const warm = d.tyre > 0.85 ? '#ff5a3e' : d.tyre < 0.3 ? '#6aa8ff' : '#6fe07a', kx = 474, ky = 121; g.fillStyle = 'rgba(110,190,255,.22)'; g.strokeStyle = '#8cc8ff'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(kx - 12, ky - 50); g.quadraticCurveTo(kx, ky - 57, kx + 12, ky - 50); g.lineTo(kx + 19, ky - 28); g.lineTo(kx + 15, ky - 4); g.lineTo(kx + 20, ky + 22); g.lineTo(kx + 17, ky + 47); g.lineTo(kx - 17, ky + 47); g.lineTo(kx - 20, ky + 22); g.lineTo(kx - 15, ky - 4); g.lineTo(kx - 19, ky - 28); g.closePath(); g.fill(); g.stroke();
  poly([[kx - 13, ky - 14], [kx + 13, ky - 14], [kx + 11, ky + 2], [kx - 11, ky + 2]], '#8cc8ff'); slab(kx - 10, ky + 16, 20, 22, 4, 'rgba(140,200,255,.55)'); for (const [x, y] of [[-29, -44], [18, -44], [-31, 18], [20, 18]]) slab(kx + x, ky + y, 11, 27, 4, warm);
  T('TYRES', 518, 112, 21, '#d6deea', 'left', 600); T(d.tyre > 0.85 ? 'HOT' : d.tyre < 0.3 ? 'COLD' : 'GOOD', 518, 137, 27, warm, 'left', 700); box(518, 158, 78, 8, DIM); box(518, 158, 78 * clamp(d.tyre, 0, 1), 8, warm);
  // along the foot: a fine dark weave, two bars
  box(0, 196, 640, 60, '#0b0d13'); for (let i = 0; i < 74; i++) line(i * 8.4, 198, i * 8.4 + 14, 236, 0.8, 'rgba(255,255,255,.07)'); T('POWER', 26, 217, 18, AMBER, 'left', 700); box(82, 211, 76, 12, 'rgba(240,152,42,.2)'); box(82, 211, 76 * clamp(d.load, 0, 1), 12, AMBER);
  mark(186, 217, lamp, GREEN); mark(212, 217, () => { g.arc(0, 0, 8, 0, 7); g.moveTo(0, -4); g.lineTo(0, 1); g.moveTo(0, 3); g.lineTo(0, 4.6); }, d.rpm > 0.93 ? RED : 'rgba(255,190,80,.28)');
  T('NITROUS', 360, 217, 21, d.nosOn ? '#fff' : GREEN, 'left', 700); box(440, 209, 172, 16, 'rgba(127,224,74,.2)'); box(440, 209, 172 * clamp(d.nos, 0, 1), 16, d.nosOn ? '#fff' : GREEN);
  // the dial: a dark rim with a white hair round it, the yellow, the figures
  const disc_ = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }; disc_(R + 5, '#05070c'); arc(cx, cy, R + 1, 0, 7, 2.4, now || 'rgba(225,232,245,.8)'); disc_(R - 9, P.gold); disc_(43, '#0a0c11'); arc(cx, cy, 43, 0, 7, 2, '#5c430a');
  arc(cx, cy, R - 4.5, turn(8.5), turn(10), 7, RED); for (let i = 0; i <= 20; i++) { const a = turn(i / 2), c = Math.cos(a), s = Math.sin(a), big = i % 2 === 0; line(cx + c * (R - 9), cy + s * (R - 9), cx + c * (R - 1), cy + s * (R - 1), big ? 2.6 : 1.3, i > 16 ? '#fff' : INK); line(cx + c * (R - (big ? 17 : 13)), cy + s * (R - (big ? 17 : 13)), cx + c * (R - 9), cy + s * (R - 9), big ? 2.4 : 1.2, '#1a1206'); }
  for (let i = 1; i <= 10; i++) { const a = turn(i), r = 68, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; T(String(i), x, y + 1, 25, i > 8 ? '#c40d12' : '#130e05', 'center', 700); }
  // its open quarter
  g.fillStyle = '#0a0d14'; g.beginPath(); g.moveTo(cx + 2, cy - 26); g.lineTo(cx + 118, cy - 26); g.lineTo(cx + 112, cy + 84); g.lineTo(cx + 2, cy + 84); g.closePath(); g.fill(); g.lineWidth = 1.6; g.strokeStyle = 'rgba(210,222,240,.5)'; g.stroke();
  T(String(d.speed), cx + 109, cy + 5, 64, INK, 'right'); T(d.unit, cx + 108, cy + 44, 19, GREY, 'right', 600); box(cx + 6, cy + 32, 106, 1.4, 'rgba(210,222,240,.28)'); if (now) box(cx + 6, cy + 35, 46, 47, now); T(String(d.gear), cx + 29, cy + 60, 52, now ? '#05070c' : INK); T('GEAR', cx + 108, cy + 68, 16, GREY, 'right', 600);
  // the needle hangs straight down when nothing turns
  { const a = turn(v), c = Math.cos(a), s = Math.sin(a); line(cx + c * 6, cy + s * 6, cx + c * (R - 3), cy + s * (R - 3), 7.5, 'rgba(20,4,2,.75)', 'round'); line(cx + c * 6, cy + s * 6, cx + c * (R - 4), cy + s * (R - 4), 4.6, '#f01c1e', 'round'); disc_(8, '#14161c'); }

  // the passenger's strip: the same car, lying down
  const px = SIDE[0]; box(...SIDE, '#080b13'); box(px + 6, 6, 364, 48, '#0f1c33'); const n = 34; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, h = 8 + 20 * k * k, on_ = k * 10 <= v; box(px + 16 + i * 5.6, 48 - h, 3.8, h, on_ ? now || (k > 0.85 ? RED : '#f2b92c') : k > 0.85 ? 'rgba(255,52,48,.42)' : DIM); }
  T(String(d.gear), px + 232, 32, 44, now || '#f2b92c'); T(String(d.speed), px + 326, 32, 48, INK, 'right'); T(d.unit, px + 332, 40, 16, GREY, 'left', 600);
  // on the gate
  box(...GATE, '#23262c'); ['R', 'A', 'L'].forEach((k, i) => T(k, GATE[0] + 27 + i * 57, GATE[1] + 21, 34, (k === 'R' ? d.gear === 'R' : k === 'A' && d.gear !== 'R') ? '#fff' : '#9aa1ad', 'center', 700));
  // the touch panels under the vents: warmth and air on the one, lamps and mirrors on the other
  { const [x, y, w, h] = CLIMATE; box(x, y, w, h, '#06070a'); mark(x + 22, y + 20, man); mark(x + 54, y + 18, fan); mark(x + 86, y + 18, pane); T('AUTO', x + 118, y + 19, 15, AMBER); mark(x + 148, y + 18, fan); mark(x + 170, y + 20, man); const q = g.createLinearGradient(x + 30, 0, x + 154, 0); q.addColorStop(0, '#2a5cff'); q.addColorStop(1, '#ff2a2a'); box(x + 30, y + 43, 124, 3.4, q); for (const [a, c] of [[30, '#2a5cff'], [154, '#ff2a2a']]) { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(x + a, y + 44.7, 5, 0, 7); g.stroke(); } }
  { const [x, y, w, h] = LIGHTS; box(x, y, w, h, '#06070a'); mark(x + 24, y + 18, lamp); mark(x + 24, y + 43, lamp, '#8be04a'); mark(x + 54, y + 18, lamp); mark(x + 54, y + 43, pane); for (const [a, b] of [[92, 14], [92, 46], [76, 30], [108, 30]]) box(x + a - (b === 30 ? 1.2 : 6), y + b - (b === 30 ? 6 : 1.2), b === 30 ? 2.4 : 12, b === 30 ? 12 : 2.4, '#eaf0ff'); mark(x + 134, y + 18, pane); mark(x + 134, y + 43, pane); mark(x + 164, y + 30, lamp); }
}
