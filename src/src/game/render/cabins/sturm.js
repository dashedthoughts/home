// STURM V8, the northern hybrid. A broad pad of leather runs from door to door with a band of woven carbon under the glass; over the driver it lifts in one arch, and in the dark under
// the arch stand three round instruments, the middle one the largest. From the middle of the dash a steep ramp of carbon falls between the seats, with a pane of touch glass let
// into it and three knobs below the pane. No lever anywhere: the box is worked from the wheel. The two panels over your head lift out.
import { THREE, Parts, S, FEEL, skin, mat4, on, lin, ss, mix, clamp, spline, fillet, rrect, disc, inset, panel, panels, panelGeo, glazing, pane, screen, tall } from './kit.js';
import { chair, roomMirror, doorMirror, pillar, legs } from './fittings.js';
import { wheel, column, instruments, face, TOUCH } from './sturm-wheel.js';

const { SOFT, SUEDE, GLOSS, METAL, CARBON, STITCH, LED, LINING, RUBBER, HOT, SKIN, SEAT, CARPET, DARK, ACCENT } = S, SATIN = S.A, PALE = S.B;
const X = 0.335, abs = Math.abs;
/** the windscreen: the very sheet of the body outside (marques/sturm.js), read off it to 4 mm. u across -1..1, v up 0..1. HIGH = how high it lies: a row for each even power of u, along it the powers of v */
const foot = (x) => -1.0 + 0.275 * Math.min(1.1, abs(x) / 0.655) ** 2.6;
const HIGH = [[0.8515, 0.08, 0.2901, 0.0037, -0.1194], [-0.0816, -0.0868, 0.9797, -1.6788, 0.8454], [-0.0104, 1.1501, -2.7978, 2.5665, -0.9201], [0.0275, -0.7903, 1.5218, -1.0834, 0.294]];
const high = (u, v) => HIGH.reduceRight((a, r) => a * u * u + r.reduceRight((b, k) => b * v + k, 0), 0), WIDE = 0.676;
const SCREEN = (u, v) => { const x0 = u * WIDE; return [mix(x0, u * 0.582, v), high(u, v) - 0.004, mix(foot(x0), -0.406, v)]; }, sill = (x) => high(clamp(x / WIDE, -1.02, 1.02), 0) - 0.014; // and how high the dash begins under its foot

function* build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.34, 0.5]), scr = panels(), mir = panels(), belt = D.base[0] + 0.022;
  yield;
  // ---- the dash. c, wd = the middle and half the width of the arch; open(x) = how far it stands open there, 0..1
  const c = 0.335, wd = 0.285, arch = (x) => Math.sqrt(clamp(1 - ((x - c) / wd) ** 2, 0, 1)), wrap = (x) => 0.05 * ss(0.5, 0.8, abs(x)) ** 1.4, xs = [-0.82, -0.74, -0.66, -0.55, -0.42, -0.28, -0.14, -0.03, ...lin(Math.PI, 0, 17).map((a) => c + Math.cos(a) * wd), 0.68, 0.74, 0.82];
  const lip = (x) => 0.668 + 0.128 * arch(x) ** 0.85, hump = (x) => 0.024 * Math.exp(-(((x - c) / 0.24) ** 4));
  const top = (x) => { const b = foot(x) + 0.012, z = wrap(x), e = lip(x); return fillet([[sill(x), b, 0], [mix(sill(x), 0.802, 0.4), b + 0.12, 0.02], [0.8 + hump(x) * 0.4, mix(b, -0.52, 0.6), 0.05], [0.792 + hump(x), -0.52 + z, 0.05], [Math.max(e + 0.03, 0.735), -0.468 + z, 0.03], [e + 0.004, -0.462 + z, 0.006], [e, -0.47 + z, 0]], 0.01, 4, false).map(([y, q]) => [x, y, q]); };
  const T = xs.map(top), pad = skin(T, xs), nT = T[0].length; m.loft(T, (i) => (i < 4 ? CARBON : SOFT), { hard: 60, uv: (j, i) => [xs[Math.min(j, xs.length - 1)], T[j % xs.length][i][2]] });
  // the pocket under the arch, the carbon under that, a pale lip of leather, and the dark below
  const floor_ = (x) => mix(0.664, 0.572, arch(x) ** 0.6), low = (x) => mix(0.612, 0.548, arch(x)), back = (x) => -0.47 + wrap(x) - 0.15 * arch(x) ** 0.7;
  m.loft(xs.map((x) => [[x, lip(x), -0.47 + wrap(x)], [x, lip(x) - 0.002, back(x)], [x, floor_(x) + 0.001, back(x)], [x, floor_(x), -0.468 + wrap(x)]]), LINING);
  m.loft(xs.map((x) => { const z = wrap(x), a = floor_(x), b = low(x); return fillet([[a, -0.468 + z, 0], [a - 0.002, -0.461 + z, 0.003], [(a + b) / 2, -0.455 + z, 0.02], [b, -0.462 + z, 0]], 0.003, 2, false).map(([y, q]) => [x, y, q]); }), CARBON, { hard: 60, uv: (j, i) => [xs[Math.min(j, xs.length - 1)], i * 0.008] });
  { const R = xs.map((x) => { const z = wrap(x), b = low(x); return fillet([[b, -0.463 + z, 0], [b - 0.001, -0.442 + z, 0.004], [b - 0.03, -0.438 + z, 0.01], [b - 0.045, -0.462 + z, 0.012], [b - 0.09, -0.52 + z, 0.03], [0.4, -0.72, 0]], 0.004, 3, false).map(([y, q]) => [x, y, q]); }); m.loft(R, (i) => (i < 9 ? PALE : DARK), { hard: 60 }); }
  m.loft(xs.map((x) => [0, 1].map((k) => [x, lip(x) + 0.0025 - k * 0.0035, -0.4595 + wrap(x) + k * 0.001])), METAL); // a bright thread along the edge
  { const s = nT - 9; m.seam(m.trace(pad, [[-0.76, s], [-0.3, s], [0, s]], 20), SOFT, { two: true, w: 0.011 }); m.seam(m.trace(pad, [[0.1, s], [0.34, s], [0.58, s]], 20), SOFT, { two: true, w: 0.011 }); }
  // slots that clear the glass: two long ones on the carbon and a third in front of them; the cover of the air bag
  const slot = (x0, x1, a, h, n) => { const at = (x) => a + h * 0; for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * h; m.band(m.trace(pad, lin(x0, x1, 6).map((x) => [x, at(x) + o]), 18), 0.0052, RUBBER, { lift: 0.0014 }); } m.gap(m.trace(pad, [[x0, a - h * n * 0.62], [x1, a - h * n * 0.62], [x1 + 0.012, a], [x1, a + h * n * 0.62], [x0, a + h * n * 0.62], [x0 - 0.012, a], [x0, a - h * n * 0.62]], 34), 0.003, { lift: 0.001 }); };
  slot(-0.52, -0.16, 0.52, 0.12, 3); slot(0.16, 0.52, 0.52, 0.12, 3); slot(-0.13, 0.12, 5.5, 0.13, 2);
  m.gap(m.trace(pad, [[-0.56, 7], [-0.2, 7], [-0.17, 9], [-0.2, 11.5], [-0.56, 11.5], [-0.59, 9], [-0.56, 7]], 46), 0.0016);
  yield;
  /** a vent beside the doors: eight corners, a bright ring, level blades and an upright one behind */
  for (const s of [-1, 1]) { const M = mat4(s * 0.668, 0.66, -0.392, -0.16, -s * 0.24), o = fillet([[-0.052, -0.05], [0.052, -0.05], [0.082, -0.024], [0.082, 0.024], [0.052, 0.05], [-0.052, 0.05], [-0.082, 0.024], [-0.082, -0.024]], 0.008, 3), h = inset(o, 0.011), R = (k, z) => h.map(([x, y]) => [x * k, y * k, z]);
    m.plate(M, o, 0.06, DARK, { bevel: 0.002, holes: [h] }); m.bezel(on(M, 0, 0, 0.003), inset(o, 0.0005), 0.0042, 0.006, METAL, { lip: 0.003, bevel: 0.0008 }); m.loft([R(1, -0.001), R(0.96, -0.034)], RUBBER, { loop: true, M }); m.face(M, R(0.96, 0).map(([x, y]) => [x, y]), RUBBER, { z: -0.034 });
    for (let k = -2; k <= 2; k++) { const y = k * 0.0145, a = 0.068 - Math.max(0, abs(y) - 0.02) * 1.1; m.loft([-a, a].map((x) => [[x, y - 0.0012, -0.004], [x, y + 0.0008, -0.004], [x, y + 0.005, -0.02], [x, y + 0.003, -0.02]]), DARK, { loop: true, M }); }
    m.plate(on(M, 0, 0, -0.001), rrect(0.03, 0.007, 0.002, 2), 0.006, GLOSS, { bevel: 0.001 }); m.plate(on(M, s * 0.056, 0, -0.001), rrect(0.006, 0.034, 0.002, 2), 0.004, GLOSS, { bevel: 0.0008 }); }
  { const M = mat4(0.6, 0.548, -0.412, -0.05, -0.12); m.plate(on(M, 0, 0, 0.004), disc(0.034, 32), 0.012, GLOSS, { bevel: 0.0014 }); m.turn(on(M, 0, 0, 0.004), [[0.0345, -0.003], [0.0345, 0.0008], [0.0328, 0.0012], [0.032, 0.0002]], METAL, { seg: 32 }); m.knob(on(M, 0, 0, 0.004), 0.0205, 0.012, { side: DARK, cap: DARK, mark: LED, seg: 18, turn: 0 }); m.plate(on(M, 0, 0, 0.0195), rrect(0.0075, 0.036, 0.003, 2), 0.006, DARK, { bevel: 0.0012 }); for (let k = 0; k < 7; k++) { const a = 0.9 + k * 0.33; m.face(on(M, Math.cos(a) * 0.0275, Math.sin(a) * 0.0275, 0.0045, 0, 0, a), rrect(0.0036, 0.0011, 0.0003, 1), LED); } } // the lamps
  instruments(m, scr, D); column(m, D);
  yield;
  // ---- the ramp: carbon along both edges, a satin plate between them, the glass in its upper half and three knobs in the lower
  const way = [[-0.56, 0.724], [-0.52, 0.716], [-0.485, 0.7], [-0.1, 0.452], [-0.05, 0.43], [0.02, 0.42], [0.55, 0.424]], ridge = (z) => { let i = 0; while (i < way.length - 2 && way[i + 1][0] < z) i++; return mix(way[i][1], way[i + 1][1], clamp((z - way[i][0]) / (way[i + 1][0] - way[i][0]), 0, 1)); }, half = (z) => mix(0.088, 0.108, ss(-0.5, 0, z)), prof = (z) => { const a = half(z), r = 0.007 * ss(-0.02, -0.12, z); return [[-a - 0.028, -0.3], [-a - 0.018, -0.05], [-a, -0.006], [-a + 0.003, 0], [-a + 0.018, r * 0.6], [-a + 0.021, -0.001], [a - 0.021, -0.001], [a - 0.018, r * 0.6], [a - 0.003, 0], [a, -0.006], [a + 0.018, -0.05], [a + 0.028, -0.3]].map(([x, y]) => [x, ridge(z) + y, z]); };
  const zs = [-0.56, -0.52, -0.485, -0.4, -0.3, -0.2, -0.1, -0.075, -0.05, -0.02, 0.02, 0.2, 0.55]; m.loft(zs.map(prof), (i) => (i === 0 || i === 10 ? DARK : i === 1 || i === 9 ? SOFT : i === 5 ? SATIN : CARBON), { hard: 30, uv: (j, i) => [zs[Math.min(j, zs.length - 1)], i * 0.02] });
  const L = Math.hypot(0.385, 0.248), ramp = (t, x = 0) => mat4(x, mix(0.452, 0.7, t), mix(-0.1, -0.485, t), -Math.PI / 2 + Math.atan2(0.248, 0.385)), W = 0.112, H = W * (TOUCH[3] / TOUCH[2]);
  screen(m, scr, on(ramp(0.665), 0, 0, 0.003), W, H, tall(...TOUCH), { t: 0.004, d: 0.004, r: 0.005, frame: GLOSS, rim: 0.001 }); m.plate(on(ramp(1.02), 0, 0, 0.002), rrect(0.075, 0.018, 0.006, 3), 0.003, CARBON, { bevel: 0.001 });
  for (const [t, r] of [[0.295, 0.0175], [0.185, 0.0105], [0.07, 0.0175]]) { const M = ramp(t); m.turn(on(M, 0, 0, 0.0005), [[r * 1.36, -0.002], [r * 1.34, 0.0018], [r * 1.2, 0.0024], [r * 1.12, 0.0006]], METAL, { seg: 24 }); m.knob(M, r, 0.013, { side: DARK, cap: METAL, mark: null, seg: 18 }); m.turn(on(M, 0, 0, 0.0128), [[r * 0.72, 0], [r * 0.6, 0.0012], [r * 0.3, 0.0018], [0.0001, 0.002]], GLOSS, { seg: 14 }); }
  { const M = mat4(0, ridge(0.06) + 0.001, 0.06, -Math.PI / 2); for (const k of [-1, 1]) m.key(on(M, k * 0.024, 0, 0), 0.04, 0.024, { slot: GLOSS, mark: LED, r: 0.004 }); m.face(on(M, 0, 0.03, 0.0006), [[-0.007, -0.0055], [0.007, -0.0055], [0, 0.0068]], HOT); } // two keys and the red triangle
  { const b = fillet([[-0.1, -0.14, 0], [-0.1, 0.028, 0.02], [-0.03, 0.036, 0.03], [0.03, 0.036, 0.03], [0.1, 0.028, 0.02], [0.1, -0.14, 0]], 0.01, 4, false), z_ = [0.11, 0.118, 0.14, 0.18, 0.3, 0.52], k = [0, 0.5, 0.86, 1, 1, 1], R = z_.map((z, j) => b.map(([x, y]) => [x * mix(0.75, 1, k[j]), 0.425 + (y < 0 ? y : y * k[j]), z])); m.loft(R, SKIN, { hard: 70 }); for (const s of [-1, 1]) m.seam(m.trace((x, z) => [x, 0.4606, z], [[s * 0.05, 0.2], [s * 0.05, 0.5]], 8), SKIN, { two: false, w: 0.008 }); } // the padded box between the seats
  for (const s of [-1, 1]) m.sweep([[s * 0.118, 0.58, -0.42, 1], [s * 0.135, 0.47, -0.24, 1.2], [s * 0.142, 0.4, -0.05, 1.2], [s * 0.138, 0.36, 0.14, 1]], fillet([[-0.012, -0.045], [0.012, -0.045], [0.014, 0.03], [0, 0.045], [-0.014, 0.03]], 0.008, 2), CARBON, { n: 12 }); // the carbon blade that runs beside it into the foot well
  yield;
  // ---- floor, sills, the end of the foot well
  const tub = fillet([[-0.83, 0.4, 0], [-0.7, 0.4, 0.014], [-0.665, 0.235, 0.03], [-0.17, 0.215, 0.03], [-0.13, 0.3, 0.03], [0.13, 0.3, 0.03], [0.17, 0.215, 0.03], [0.665, 0.235, 0.03], [0.7, 0.4, 0.014], [0.83, 0.4, 0]], 0.02, 3, false); m.loft([-0.76, -0.4, 0, 0.52].map((z) => tub.map(([x, y]) => [x, y, z])), (i) => (abs(tub[i][0]) > 0.69 ? CARBON : CARPET), { uv: (j, i) => [j * 0.4, i * 0.03] });
  m.surf((x, t) => [x, mix(0.2, 0.64, t), -0.76 + 0.03 * t], [-0.82, 0.82], [0, 1], CARPET); for (const s of [-1, 1]) m.plate(mat4(s * X, 0.236, -0.24, -Math.PI / 2), rrect(0.36, 0.42, 0.04, 2), 0.006, SUEDE, { bevel: 0.002 });
  for (const [dx, y, a, h] of [[-0.055, 0.3, 0.076, 0.05], [0.075, 0.29, 0.042, 0.1]]) { const M = mat4(X + dx, y, -0.57, -0.35); m.plate(M, rrect(a, h, 0.007, 2), 0.005, METAL, { bevel: 0.001 }); for (const p of [-1, 0, 1]) for (const q of h > a ? [-1.5, -0.5, 0.5, 1.5] : [-0.5, 0.5]) m.face(M, disc(0.0036, 6).map(([u, v]) => [u + p * a * 0.28, v + q * h * (h > a ? 0.21 : 0.44)]), RUBBER, { z: 0.0008 }); m.sweep([[X + dx, y, -0.576, 1], [X + dx, y + 0.17, -0.68, 1]], rrect(0.014, 0.01, 0.002, 1), RUBBER, { n: 3, up: [1, 0, 0], cap: 0 }); }
  // ---- the seats: thin shells of carbon, suede in the middle, leather round it. Yours is only drawn as far as you can see of it
  const seat = [[0.35, -0.13, 0.215, 0.02, 0.03], [0.392, -0.1, 0.24, 0.07, 0.06], [0.394, 0, 0.25, 0.12, 0.07], [0.378, 0.16, 0.25, 0.16, 0.07], [0.392, 0.32, 0.25, 0.18, 0.06], [0.53, 0.405, 0.246, 0.175, 0.05], [0.69, 0.445, 0.238, 0.13, 0.045], [0.82, 0.47, 0.2, 0.07, 0.04], [0.92, 0.485, 0.15, 0.035, 0.04], [1.0, 0.495, 0.13, 0.025, 0.035], [1.035, 0.5, 0.1, 0.01, 0.03]];
  chair(m, -X, seat, { mid: SUEDE, side: SKIN, shell: CARBON, n: 17 }); chair(m, X, seat, { mid: SUEDE, side: SKIN, shell: CARBON, to: 0.42, n: 9 });
  m.surf((x, y) => [x, y, 0.56], lin(-0.82, 0.82, 5), [0.3, 0.86], SUEDE); m.plate(mat4(0, 0.955, 0.5, 0.14), rrect(0.3, 0.12, 0.02, 3), 0.01, SOFT, { bevel: 0.003, holes: [rrect(0.262, 0.086, 0.012, 3)] }); // the wall behind, and the frame of the small window in it
  for (const s of [-1, 1]) m.loft([0.24, 0.34, 0.5, 0.66, 0.82].map((x) => [[s * x, 0.84, 0.545], [s * x, 0.98, 0.5], [s * Math.min(x, 0.52 + (x - 0.24) * 0.1), 1.07, 0.43]]), SUEDE);
  yield;
  // ---- the doors: the line of the dash carried on along the top, a satin bar and carbon under it, an arm rest that dips to the pull
  const yT = (z) => mix(0.672, 0.7, ss(-0.5, 0, z)), arm = (z) => mix(0.54, 0.575, ss(-0.5, -0.1, z)), door = (z) => { const t = yT(z), a = arm(z), o = 0.052 * ss(-0.5, -0.24, z); return fillet([[0.87, belt - 0.012], [0.845, belt + 0.002, 0.012], [0.79, belt - 0.004, 0.02], [0.772, belt - 0.05, 0.03], [0.776, t, 0.004], [0.779, t - 0.004, 0.002], [0.779, t - 0.045, 0.004], [0.79, a + 0.02, 0.01], [0.768 - o, a + 0.006, 0.014], [0.76 - o, a - 0.03, 0.014], [0.782, a - 0.062, 0.02], [0.775, 0.42, 0.02], [0.8, 0.39, 0]], 0.006, 3, false); };
  const zd = [-0.8, -0.62, -0.5, -0.42, -0.34, -0.24, -0.1, 0.1, 0.3, 0.56], d0 = door(0), kindD = (i) => { const y = (d0[i][1] + d0[i + 1][1]) / 2; return y > yT(0) - 0.003 ? SOFT : y > yT(0) - 0.047 && d0[i][0] > 0.776 ? CARBON : y > arm(0) - 0.05 ? SKIN : DARK; };
  for (const s of [-1, 1]) {
    const card = zd.map((z) => door(z).map(([x, y]) => [s * x, y, z])), f = skin(card, zd), find = (z, y) => { for (let i = 5; i < d0.length - 1; i++) if (f(z, i + 1)[1] <= y) return i + clamp((f(z, i)[1] - y) / (f(z, i)[1] - f(z, i + 1)[1] || 1), 0, 1); return 5; }, along = (y, a, b, n) => m.trace(f, lin(a, b, 6).map((z) => [z, find(z, y(z))]), n);
    m.loft(card, kindD, { hard: 45, uv: (j, i) => [zd[Math.min(j, zd.length - 1)], i * 0.01] }); m.seam(along(() => belt - 0.04, -0.7, 0.5, 16), SOFT, { two: true, w: 0.011 }); m.band(along((z) => yT(z) - 0.0465, -0.4, 0.5, 12), 0.003, METAL, { lift: 0.002 });
    { const o = (z, y, q) => { const p = f(z, find(z, y)); return [p[0] - s * q, p[1], p[2]]; }; m.sweep([[...o(-0.47, 0.65, -0.004), 0.8], [...o(-0.42, 0.648, 0.024), 1], [...o(-0.32, 0.632, 0.04), 1.05], [...o(-0.22, 0.612, 0.03), 1], [...o(-0.17, 0.602, -0.006), 0.8]], fillet([[-0.007, -0.013], [0.007, -0.013], [0.01, 0], [0.007, 0.013], [-0.007, 0.013], [-0.009, 0]], 0.005, 1), METAL, { n: 16, cap: 0 }); } // the pull
    { const p = f(-0.46, find(-0.46, 0.475)), M = mat4(p[0] - s * 0.004, 0.475, -0.46, 0, -s * Math.PI / 2 + s * 0.04); m.plate(M, disc(0.074, 32), 0.01, DARK, { bevel: 0.002 }); m.turn(M, [[0.0755, -0.004], [0.0755, 0.001], [0.0735, 0.0016], [0.0725, 0.0004]], METAL, { seg: 36 }); for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const x = (a + (b & 1) * 0.5) * 0.0122, y = b * 0.0106; if (Math.hypot(x, y) < 0.064) m.face(M, disc(0.0032, 5).map(([u, v]) => [u + x, v + y]), LINING, { z: 0.0006 }); } } // a loudspeaker
    { const M = mat4(s * 0.715, arm(-0.14) + 0.008, -0.14, -Math.PI / 2, 0, 0); m.plate(M, rrect(0.036, 0.1, 0.008, 3), 0.003, GLOSS, { bevel: 0.0008 }); for (const k of [-1, 0, 1]) m.key(on(M, 0, k * 0.028, 0.0002), 0.024, 0.02, { slot: DARK, mark: LED, r: 0.003 }); }
    doorMirror(m, mir, s, [0.945, 0.845, -0.47], 0.166, 0.094, [0.812, belt + 0.004, -0.6], { ry: 0.3, r: 0.034, arm: DARK, chord: 0.026, thick: 0.03, deep: 0.1 });
    m.loft(lin(0, 1, 6).map((t) => { const z = mix(-0.8, -0.44, t), h = 0.135 * Math.sin(Math.PI * clamp(t * 0.9 + 0.1, 0, 1)) ** 0.8 * (1 - t * 0.6); return [[s * 0.8, belt - 0.03, z], [s * 0.806, belt, z], [s * mix(0.8, 0.735, h / 0.135), belt + h, z]]; }), DARK, { hard: 60 }); // the black corner behind the mirror
    // the pillar of the screen, the rail over the side window, the post behind it
    pillar(m, lin(0, 1, 6).map((v) => { const p = SCREEN(s * 1.02, v); return [p[0], p[1] - (v ? 0 : 0.03), p[2] + 0.02]; }), 0.044, 0.05, SUEDE, { r: 0.012 });
    m.sweep([[s * 0.515, 1.074, -0.41, 1], [s * 0.543, 1.074, -0.2, 1], [s * 0.547, 1.07, 0.1, 1], [s * 0.536, 1.05, 0.42, 1.1]], rrect(0.05, 0.04, 0.012, 3), SUEDE, { n: 10, cap: 0 }); m.sweep([[s * 0.536, 1.05, 0.42, 1.1], [s * 0.66, 0.94, 0.45, 1.2], [s * 0.79, 0.81, 0.48, 1.4]], rrect(0.06, 0.05, 0.012, 3), SUEDE, { n: 7, up: [0, 0, 1], cap: 0 });
    m.sweep([[s * 0.53, 1.0, 0.44, 1], [s * 0.45, 0.86, 0.44, 1], [s * 0.36, 0.74, 0.43, 1]], rrect(0.002, 0.046, 0.0005, 1), DARK, { n: 7, up: [0, 0, 1], cap: 0 }); // the belt
  }
  yield;
  // ---- the rail over the glass, the visors folded to it, the mirror and its foot
  m.sweep(lin(-0.98, 0.98, 11).map((u) => { const p = SCREEN(u, 1); return [p[0], p[1] - 0.008, p[2] + 0.034, 1]; }), fillet([[-0.045, -0.014], [0.045, -0.014], [0.045, 0.012], [-0.045, 0.012]], 0.009, 3), SUEDE, { n: 17, cap: 0 });
  for (const s of [-1, 1]) m.plate(mat4(s * 0.285, 1.066, -0.37, Math.PI / 2 - 0.12), rrect(0.3, 0.085, 0.018, 3), 0.008, SUEDE, { bevel: 0.0025 });
  m.plate(mat4(0, 1.066, -0.352, Math.PI / 2 - 0.2), rrect(0.1, 0.07, 0.014, 3), 0.014, DARK, { bevel: 0.003 }); roomMirror(m, mir, mat4(0, 1.026, -0.4, 0.06, 0.38), 0.19, 0.05, [0, 1.064, -0.385], { r: 0.018, d: 0.022, frame: DARK, edge: 0.003 });
  legs(m, X, -0.055, { apart: 0.14 });
  yield;
  const helm = wheel(w, D); yield;
  // ---- the two panels over the seats, last, so that leaving them out is a shorter list and nothing more
  m.lid = m.i.length;
  { const at = (u, t) => [u * mix(0.525, 0.53, t), 1.12 - 0.034 * u * u - 0.014 * abs(u) ** 6 + 0.014 * Math.sin(Math.PI * t) - 0.02 * t, mix(-0.34, 0.44, t)]; m.loft(lin(0, 1, 6).map((t) => lin(-1, 1, 15).map((u) => at(u, t))), SUEDE); m.sweep([0, 0.35, 0.7, 1].map((t) => { const p = at(0, t); return [p[0], p[1] - 0.008, p[2], 1]; }), rrect(0.07, 0.018, 0.006, 3), DARK, { n: 7, cap: 0 }); for (const u of [-0.5, 0.5]) m.seam(m.trace(at, [[u, 0.08], [u, 0.92]], 9), SUEDE, { two: true }); }
  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 }); const helmG = w.build(); yield;
  const shell = m.build(); yield;
  const o = glazing(D, belt), front = pane((u, v) => SCREEN(u * 2 - 1, v), (u, v) => [SCREEN(u * 2 - 1, v)[0], v * o.slope], 27, 9);
  return { shell, lid: m.lid, wheel: helmG, screens: panelGeo(scr), mirrors: panelGeo(mir), wrists: helm.wrists, elbows: helm.elbows, ...o, glass: [front, o.glass[1]], dash: [X, 0.75, -0.44], arm: 0.044 };
}

export default {
  look: (p) => { const own = p.line || '#b7dc2a'; return { // black and stone grey leather, acid green in the needle and the thread
    dash: '#e9eef6', mood: ['#e8eeff', 0.7, 0.62, -0.42], thread: new THREE.Color(own).multiplyScalar(0.34),
    slots: { [S.GLOVE]: ['#16181d', 0.05, 0.8, FEEL.PLAIN], [SOFT]: ['#1b1d21', 0.07, 0.74, FEEL.LEATHER], [SUEDE]: ['#212226', 0.04, 0.96, FEEL.SUEDE], [GLOSS]: ['#060709', 0.08, 0.18, FEEL.PLAIN], [SKIN]: ['#25272c', 0.07, 0.72, FEEL.LEATHER], [SEAT]: ['#24262b', 0.08, 0.9, FEEL.PERF], [STITCH]: [new THREE.Color(own).multiplyScalar(0.4), 0.1, 0.8, 0], [S.ARMOUR]: ['#7d838c', 0.5, 0.38, FEEL.PLAIN], [ACCENT]: ['#b4dc1e', 0.2, 0.4, FEEL.PLAIN],
      [SATIN]: ['#34383f', 0.5, 0.36, FEEL.BRUSHED], [PALE]: ['#4a4e55', 0.08, 0.7, FEEL.LEATHER], [METAL]: ['#565c65', 0.6, 0.3, FEEL.BRUSHED], [DARK]: ['#101216', 0.05, 0.56, FEEL.PLAIN], [CARBON]: ['#1d2025', 0.14, 0.3, FEEL.WEAVE], [CARPET]: ['#17181b', 0.05, 1, FEEL.CARPET], [RUBBER]: ['#08080a', 0.03, 0.7, FEEL.PLAIN], [LINING]: ['#050507', 0.05, 0.5, 0], [LED]: ['#eef3ff', 0, 1, 0, 0.5], [HOT]: ['#e01b1b', 0.1, 0.5, 0, 0.3] },
  }; }, build, face,
};
