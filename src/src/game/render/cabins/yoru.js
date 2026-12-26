// YORU 90, a boxy coupe somebody has worked on in a rented garage. The driver's half is still the old hard plastic dash, square and upright, with a
// square hood over the dials. The other half is gone: raw sheet metal, a painted tube from side to side, a loom held with tape, a bottle in the footwell.
// A deep suede wheel with one yellow band, a tall gear lever close beside it with its rod in the open, the hydraulic handbrake next to that, switches in an alloy plate, small gauges up the pillar.
import { THREE, Parts, S, FEEL, area, mat4, on, lin, ss, mix, fillet, rrect, inset, disc, panel, panels, panelGeo, screen, glazing } from './kit.js';
import { chair, roomMirror, doorMirror, pillar, legs, pedals, rim } from './fittings.js';
import { hand } from './hands.js';
import { works } from './works.js';
import { SAY } from './dials.js';

const { SOFT, SUEDE, GLOSS, METAL, BODY, STITCH, LED, KNOB, LINING, RUBBER, SEAT, CARPET, ACCENT, DARK } = S;
const YELLOW = S.SKIN, SHEET = S.A, TAPE = S.B, RED = S.CARBON; // what this car calls the slots that are its own
const X = 0.36, DIALS = [0, 0, 640, 256], POD = 100, RADIO = [640, 100, 384, 126], CLOCK = [940, 0, 84, 34], WORDS = [640, 226, 384, 30]; // where things lie on the canvas

function* build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.34, 0.5]), scr = panels(), mir = panels(), [by, bz] = D.base, [hy, hz] = D.head, P2 = Math.PI / 2;
  const pipe = (pts, r, slot, n = 8, seg = 10) => m.sweep(pts.map((p) => [...p, 1]), disc(r, seg), slot, { n, hard: 70, up: [0.05, 0.1, 1], cap: 0.001 });
  const tape = (M, a, b, slot = TAPE) => m.plate(M, rrect(a, b, 0.0006, 1), 0.0006, slot, { bevel: 0.0002 });

  yield;
  // ---- the dash, driver's half: a shelf, a crisp edge, an upright face in two steps. Under the dials the shelf is cut out and the square hood sits in the hole
  const out = (x) => 0.035 * ss(0.6, 0.8, Math.abs(x)), face0 = (z) => [[0.8, z - 0.004, 0.003], [0.797, z - 0.016, 0.002], [0.79, z - 0.016, 0.002], [0.787, z - 0.002, 0.003], [0.7, z - 0.006, 0.008], [0.655, z - 0.034, 0.012], [0.6, z - 0.075, 0.02], [0.22, z - 0.09, 0]];
  const full = (x) => { const o = out(x), z = -0.4 + o; return fillet([[by - 0.006, bz - 0.006, 0], [0.886, -0.64, 0.02], [0.889, z - 0.008, 0.006], [0.874, z, 0.004], ...face0(z)], 0.01, 2, false).map(([y, q]) => [x, y, q]); };
  const low = (x) => fillet([[by - 0.006, bz - 0.006, 0], [0.886, -0.64, 0.02], [0.886, -0.56, 0.004], [0.801, -0.556, 0.004], ...face0(-0.4)], 0.01, 2, false).map(([y, q]) => [x, y, q]);
  m.loft(lin(-0.1, 0.19, 5).map(full), SOFT); m.loft(lin(0.19, 0.53, 4).map(low), SOFT); m.loft([0.53, 0.6, 0.65, 0.7, 0.75, 0.8].map(full), SOFT);
  // the other half: only the shelf is left, sawn off along its edge. Behind it the bare bulkhead with its pressed beads
  m.loft([-0.8, -0.74, -0.68, -0.6, -0.35, -0.1].map((x) => { const z = -0.4 + out(x); return fillet([[by - 0.006, bz - 0.006, 0], [0.886, -0.64, 0.02], [0.889, z - 0.008, 0.006], [0.874, z, 0.004], [0.852, z - 0.001, 0], [0.852, z - 0.005, 0], [0.876, z - 0.012, 0.004], [0.872, -0.64, 0]], 0.01, 2, false).map(([y, q]) => [x, y, q]); }), SOFT);
  const bead = (y, z) => [[y + 0.016, z, 0.003], [y + 0.008, z + 0.009, 0.004], [y - 0.008, z + 0.009, 0.004], [y - 0.016, z, 0.003]];
  m.loft([-0.8, -0.45, -0.1, 0.02].map((x) => fillet([[0.876, -0.645, 0], ...bead(0.835, -0.625), ...bead(0.76, -0.605), ...bead(0.685, -0.585), ...bead(0.61, -0.565), ...bead(0.53, -0.545), [0.44, -0.52, 0.03], [0.2, -0.36, 0]], 0.01, 2, false).map(([y, q]) => [x, y, q])), SHEET);
  // the tube across the car, with a gusset and its bolts
  pipe([[-0.79, 0.806, -0.5], [-0.4, 0.806, -0.5], [-0.04, 0.806, -0.5]], 0.0205, BODY, 3, 16); m.plate(mat4(-0.115, 0.81, -0.478, 0, 0.1), fillet([[-0.04, -0.045], [0.04, -0.045], [0.04, 0.034], [-0.012, 0.034]], 0.005, 2), 0.004, SHEET, { bevel: 0.0008 }); for (const [a, b] of [[-0.018, 0.0], [0.016, 0.02], [0.016, -0.03], [-0.026, -0.032]]) m.turn(mat4(-0.115 + a, 0.81 + b, -0.478 + 0.0004, 0, 0.1), [[0.0046, 0], [0.0044, 0.0024], [0.0001, 0.0026]], METAL, { seg: 6, hard: 20 });
  // the box that runs the engine, held by one strip of tape; the loom, wrapped where it was cut open
  { const M = mat4(-0.43, 0.708, -0.53, -0.1, 0.12); m.plate(M, rrect(0.15, 0.1, 0.005, 2), 0.035, SHEET, { bevel: 0.002 }); for (let k = 0; k < 7; k++) m.plate(on(M, -0.054 + k * 0.018, 0.012, 0.006), rrect(0.006, 0.062, 0.001, 1), 0.006, SHEET, { bevel: 0.0008 }); tape(on(M, 0.01, -0.034, 0.0012), 0.156, 0.02, YELLOW); }
  const loom = (d) => [[-0.76, 0.75 + d, -0.55], [-0.55, 0.79, -0.515 + d], [-0.36, 0.752 - d, -0.52], [-0.24, 0.768 - d, -0.49 + d], [-0.1, 0.715 - d * 1.5, -0.47], [0, 0.72, -0.45]];
  pipe(loom(0), 0.0085, RUBBER, 13, 7); pipe(loom(0.013), 0.0045, RED, 13, 5); pipe(loom(-0.012), 0.004, YELLOW, 13, 5);
  for (const [x, y, z, r] of [[-0.55, 0.79, -0.512, 0.1], [-0.3, 0.757, -0.505, 0.3], [-0.17, 0.744, -0.478, -0.5]]) m.turn(mat4(x, y, z, 0, P2, 0).multiply(mat4(0, 0, 0, r)), [[0.017, -0.016], [0.0185, -0.015], [0.0185, 0.015], [0.017, 0.016]], TAPE, { seg: 12 });
  // the bottle, standing in the footwell in two clamps, its line running off under the dash
  { const M = mat4(-0.41, 0.222, -0.2, -P2 - 0.42), r = 0.054; m.turn(M, [[0.0001, 0], [r * 0.8, 0], [r, 0.012], [r, 0.36], [r * 0.93, 0.385], [r * 0.7, 0.405], [r * 0.36, 0.415], [0.019, 0.42], [0.019, 0.43]], ACCENT, { seg: 20, hard: 40 });
    m.turn(on(M, 0, 0, 0.43), [[0.0165, 0], [0.0165, 0.006], [0.0125, 0.008], [0.0125, 0.034], [0.009, 0.037], [0.0001, 0.037]], METAL, { seg: 14 }); m.turn(on(M, 0, 0, 0.452, P2), [[0.006, 0], [0.006, 0.02], [0.016, 0.022], [0.018, 0.027], [0.018, 0.033], [0.015, 0.036], [0.0001, 0.036]].map((q) => q), RED, { seg: 12 });
    for (const z of [0.1, 0.32]) { m.turn(on(M, 0, 0, z), [[r + 0.0005, -0.011], [r + 0.0032, -0.0105], [r + 0.0032, 0.0105], [r + 0.0005, 0.011]], SHEET, { seg: 20 }); m.box(-0.41 + r + 0.008, 0.222 + z * Math.cos(0.42), -0.2 - z * Math.sin(0.42), 0.014, 0.016, 0.014, METAL, { rx: -0.42 }); }
    m.turn(on(M, 0, 0, 0.215), [[r + 0.0004, -0.045], [r + 0.001, -0.0445], [r + 0.001, 0.0445], [r + 0.0004, 0.045]], KNOB_OFF, { seg: 14 });
    pipe([[-0.41, 0.637, -0.375], [-0.365, 0.662, -0.4], [-0.29, 0.63, -0.45], [-0.17, 0.55, -0.5], [-0.12, 0.5, -0.52]], 0.0052, METAL, 10, 7); }

  yield;
  // ---- the dials: a square hood, a flat face with a screw in each corner, everything at right angles
  { const M = mat4(X, 0.872, -0.462, -0.17), W = 0.336, H = 0.15, o = rrect(W, H, 0.012, 3), at = (q, z, k = 1) => q.map(([x, y]) => [x, y, z + k * (0.03 * (y / H) + 0.026)]);
    m.loft([at(o, -0.11, 0), at(o, 0), at(inset(o, 0.0012), 0.0022), at(inset(o, 0.0065), 0.0022), at(inset(o, 0.0082), 0), at(inset(o, 0.012), -0.002, 0)], SOFT, { loop: true, M }); m.plate(on(M, 0, 0, -0.0022), inset(o, 0.011), 0.002, GLOSS); panel(scr, on(M, 0, -0.001, -0.0012), 0.3, 0.12, area(...DIALS)); for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) m.bolt(on(M, a * 0.1545, b * 0.0565, -0.002), 0.0024, METAL);
    tape(on(M, -0.118, H / 2 + 0.0005, 0.024, -P2 + 0.0), 0.046, 0.05); tape(on(M, -0.118, H / 2 - 0.0035, 0.0444, -0.18), 0.046, 0.0075); }
  // the column: a square shroud, a stalk on each side, the barrel for the key
  m.sweep([[X, 0.665, -0.46, 1.1], [X, 0.69, -0.3, 1.02], [X, 0.698, -0.235, 1]], fillet([[-0.041, -0.036], [0.041, -0.036], [0.036, 0.03], [-0.036, 0.03]], 0.006, 2), SOFT, { n: 4, cap: 0.003 });
  for (const s of [-1, 1]) m.sweep([[X + s * 0.036, 0.7, -0.262, 1], [X + s * 0.085, 0.712, -0.256, 1], [X + s * 0.13, 0.722, -0.246, 1.3], [X + s * 0.143, 0.725, -0.243, 1.3]], rrect(0.013, 0.008, 0.003, 2), DARK, { n: 6 });

  yield;
  // ---- the middle: one square block turned to the driver. The clock between two vents, the player, a plate of switches, what starts it
  const C = mat4(0.027, 0.767, -0.368, -0.07, 0.27); m.plate(C, rrect(0.236, 0.252, 0.008, 3), 0.11, SOFT, { bevel: 0.003 });
  screen(m, scr, on(C, 0, 0.094, 0.003), 0.072, 0.029, area(...CLOCK), { t: 0.003, d: 0.004, r: 0.002, frame: DARK }); for (const s of [-1, 1]) m.vent(on(C, s * 0.078, 0.094, 0.0045), 0.062, 0.042, { n: 4, r: 0.003, lean: 0.3 });
  { const M = on(C, 0, 0.03, 0.006); m.plate(M, rrect(0.222, 0.074, 0.004, 2), 0.008, DARK, { bevel: 0.0014 }); screen(m, scr, on(M, 0.022, 0.0, 0.002), 0.17, 0.0558, area(...RADIO), { t: 0.002, d: 0.003, r: 0.002, frame: METAL }); m.knob(on(M, -0.0885, 0.014, 0), 0.0135, 0.015, { side: METAL, cap: DARK, mark: KNOB, turn: 0.9, seg: 20 }); for (const k of [0, 1]) m.key(on(M, -0.0885, -0.0125 - k * 0.013, 0), 0.028, 0.0105, { slot: METAL, out: 0.002, r: 0.0015 }); }
  { const M = on(C, 0, -0.05, 0.004); m.plate(M, rrect(0.222, 0.07, 0.003, 2), 0.005, SHEET, { bevel: 0.0008 }); for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) m.turn(on(M, a * 0.105, b * 0.0295, 0), [[0.0032, 0], [0.003, 0.0014], [0.0001, 0.0016]], METAL, { seg: 8, hard: 20 }); panel(scr, on(M, 0, 0.0235, 0.0006), 0.19, 0.0148, area(...WORDS));
    for (let k = 0; k < 5; k++) { const Q = on(M, -0.076 + k * 0.038, -0.01, 0), up = k !== 3; m.toggle(Q, 0.022, { up: up ? 1 : -1, nut: DARK }); m.turn(on(Q, 0.0125, 0.015, 0), [[0.0032, 0], [0.0032, 0.0012], [0.0024, 0.002, up ? KNOB : RUBBER], [0.0001, 0.0026, up ? KNOB : RUBBER]], METAL, { seg: 10 });
      if (k === 1 || k === 4) { const q = fillet([[0, 0], [0.024, 0.004], [0.03, 0.012], [0.028, 0.017], [0.02, 0.012], [0, 0.006]], 0.002, 1); for (const s of [-1, 1]) m.plate(on(Q, s * 0.0085 + 0.0008, 0.019, 0.001).multiply(mat4(0, 0, 0, 0, P2, 0)).multiply(mat4(0, 0, 0, 0, 0, Math.PI)), q.map(([a, b]) => [a, b]), 0.0016, RED, { bevel: 0.0003 }); m.plate(on(Q, 0, 0.0165, 0.021, -0.5), rrect(0.0178, 0.018, 0.002, 2), 0.0016, RED, { bevel: 0.0004 }); } } } // two of them have a red guard, flipped up
  { const M = on(C, 0, -0.106, 0.0004); m.turn(on(M, 0.062, 0, 0), [[0.0165, 0], [0.0165, 0.004], [0.0145, 0.0055], [0.0125, 0.0055], [0.012, 0.003, RUBBER], [0.0116, 0.003, RUBBER], [0.0112, 0.0075, RED], [0.0095, 0.0085, RED], [0.0001, 0.0078, RED]], METAL, { seg: 16 }); for (const x of [-0.07, -0.026, 0.018]) m.knob(on(M, x, 0, 0), 0.0135, 0.014, { side: DARK, cap: DARK, mark: KNOB, turn: x * 14, seg: 13 }); }

  yield;
  // ---- the driver's corner: a square vent, a tape over the crack beside it, three small gauges up the pillar
  m.vent(mat4(0.655, 0.842, -0.3935, 0, -0.1), 0.115, 0.048, { n: 5, r: 0.003, lean: 0.3 });
  tape(mat4(0.625, 0.752, -0.3985, -0.05, 0, 0.5), 0.085, 0.02); tape(mat4(0.605, 0.746, -0.398, -0.05, 0, -0.35), 0.05, 0.02);
  const up = (s, t) => [s * mix(D.wb + 0.012, D.wt + 0.02, t), mix(by - 0.025, hy + 0.012, t), mix(bz + 0.02, hz + 0.02, t)];
  [0.215, 0.35, 0.485].forEach((t, k) => { const p = up(1, t), r = 0.0255, e = new THREE.Vector3(...D.eye).sub(new THREE.Vector3(...p)).normalize(), g = [p[0] - 0.055, p[1] + 0.002, p[2] + 0.034], M = mat4(...g, -Math.asin(e.y), Math.atan2(e.x, e.z)); m.sweep([[p[0] - 0.012, p[1], p[2] + 0.004, 1], [p[0] - 0.045, p[1] + 0.001, p[2] + 0.008, 1], [g[0] - e.x * 0.03, g[1] - e.y * 0.03, g[2] - e.z * 0.03, 1]], rrect(0.022, 0.0035, 0.001, 1), METAL, { n: 2, up: [0, 1, 0] }); for (const y of [-0.006, 0.006]) m.turn(mat4(p[0] - 0.0165, p[1] + y, p[2] + 0.006, 0, -P2 + 0.35), [[0.0034, 0], [0.0032, 0.0022], [0.0001, 0.0024]], DARK, { seg: 6 }); // clear of the post, each on an arm bolted to it
     m.turn(M, [[0.0001, -0.032], [r * 0.7, -0.032], [r * 1.08, -0.02], [r * 1.12, 0.006], [r * 1.08, 0.0075], [r * 1.02, 0.0075], [r, 0.004], [r * 0.99, -0.001]], DARK, { seg: 22 }); m.face(M, disc(r, 22), GLOSS, { z: -0.001 }); panel(scr, on(M, 0, 0, -0.0004), r * 1.96, r * 1.96, area(640 + k * POD, 0, POD, POD), 0, r * 0.97);
    if (k < 2) { const q = up(1, [0.35, 0.485][k]), at = (o, y) => [o[0] - 0.062, o[1] + y, o[2] + 0.006]; pipe([at(p, 0.02), [mix(p[0], q[0], 0.5) - 0.05, mix(p[1], q[1], 0.5), mix(p[2], q[2], 0.5) - 0.004], at(q, -0.02)], 0.003, RUBBER, 5, 6); } });

  yield;
  // ---- the tunnel: bare sheet, an alloy plate on it, and the two levers standing side by side on their towers. What moves is in works.js
  const T0 = 0.5, tun = (z) => fillet([[-0.135, 0.2], [-0.112, T0 - 0.03, 0.02], [-0.085, T0, 0.02], [0.105, T0, 0.02], [0.132, T0 - 0.03, 0.02], [0.155, 0.2]], 0.01, 3, false).map(([x, y]) => [x, y - 0.06 * ss(0.15, 0.7, z), z]); m.loft([-0.56, -0.3, 0.1, 0.3, 0.5, 0.9].map(tun), SHEET);
  m.plate(mat4(0.02, T0 + 0.004, -0.2, -P2), rrect(0.17, 0.36, 0.008, 3), 0.004, DARK, { bevel: 0.001 }); for (const a of [-1, 1]) for (const z of [-0.36, -0.04]) m.turn(mat4(0.02 + a * 0.073, T0 + 0.004, z, -P2), [[0.0046, 0], [0.0044, 0.0024], [0.0001, 0.0026]], METAL, { seg: 6, hard: 20 });
  const LP = [0.08, 0.59, -0.215], BP = [-0.03, 0.59, -0.205], RUN = [0.08, 0.575, -0.55], CYL = [-0.03, 0.556, -0.4];
  for (const [[x, y, z], w, slot] of [[LP, 0.021, SHEET], [BP, 0.0175, SHEET]]) { const h = y - T0 - 0.004; // a tower: two cheeks with a hole in each, a foot turned out and bolted down, a spacer between them, the pivot bolt through both
    for (const s of [-1, 1]) { const M = mat4(x + s * w, T0 + 0.004, z, 0, s * P2), o = fillet([[-0.046, 0], [0.046, 0], [0.018, h + 0.006, 0.012], [0.006, h + 0.017, 0.008], [-0.006, h + 0.017, 0.008], [-0.018, h + 0.006, 0.012]], 0.004, 3), hole = disc(0.0135, 12).map(([a, b]) => [a, b + h * 0.4]); m.plate(M, o, 0.004, slot, { bevel: 0.0008, holes: [hole] }); m.face(on(M, 0, 0, -0.004), inset(o, 0.0001), slot, { flip: true, holes: [hole] });
      m.plate(mat4(x + s * (w + 0.0065), T0 + 0.0075, z, -P2), rrect(0.017, 0.09, 0.003, 2), 0.0035, slot, { bevel: 0.0007 }); for (const q of [-1, 1]) m.turn(mat4(x + s * (w + 0.0075), T0 + 0.0075, z + q * 0.034, -P2), [[0.0044, 0], [0.0042, 0.0026], [0.0001, 0.0028]], METAL, { seg: 6, hard: 20 });
      m.turn(mat4(x + s * w, y, z, 0, s * P2), [[0.0095, 0], [0.0095, 0.0012], [0.0075, 0.0016], [0.0072, 0.006], [0.006, 0.0068], [0.0001, 0.0068]], METAL, { seg: 6, hard: 20 }); }
    for (const q of [-1, 1]) m.turn(mat4(x - w + 0.004, T0 + 0.022, z + q * 0.03, 0, P2), [[0.0052, 0], [0.0052, w * 2 - 0.008]], METAL, { seg: 10 }); }
  // the handbrake's cylinder lies ahead of it on a saddle, its little pot on top, a braided line away to the back wheels. The gear rod runs under the block of switches into a boot
  { const dir = new THREE.Vector3(CYL[0] - BP[0], CYL[1] - BP[1] - 0.034, CYL[2] - BP[2]).normalize(), Q = new THREE.Matrix4().compose(new THREE.Vector3(...CYL), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().negate()), new THREE.Vector3(1, 1, 1));
    m.turn(Q, [[0.0001, -0.012], [0.0065, -0.012], [0.0065, 0], [0.0125, 0.002], [0.0125, 0.082], [0.0155, 0.084], [0.0155, 0.092], [0.0118, 0.094, RED], [0.0118, 0.108, RED], [0.0085, 0.111, RUBBER], [0.0062, 0.111, RUBBER], [0.0062, 0.09, RUBBER], [0.0001, 0.09, RUBBER]], METAL, { seg: 18 });
    m.turn(on(Q, 0, 0.0115, 0.05, -P2), [[0.0075, 0], [0.0075, 0.007], [0.0145, 0.009], [0.0145, 0.036], [0.0158, 0.037, RED], [0.0158, 0.045, RED], [0.014, 0.047, RED], [0.0001, 0.047, RED]], TAPE, { seg: 18 });
    m.box(CYL[0], (CYL[1] + T0) / 2 - 0.004, CYL[2] + 0.088, 0.02, CYL[1] - T0 - 0.004, 0.012, SHEET); m.box(CYL[0], (CYL[1] + T0) / 2 - 0.006, CYL[2] + 0.016, 0.02, CYL[1] - T0 - 0.012, 0.012, SHEET);
    pipe([[CYL[0], CYL[1] - 0.001, CYL[2] - 0.01], [CYL[0] - 0.012, CYL[1] - 0.002, CYL[2] - 0.045], [-0.075, T0 + 0.03, CYL[2] - 0.06], [-0.1, T0 + 0.004, CYL[2] - 0.02], [-0.118, T0 - 0.03, CYL[2] + 0.06]], 0.0042, METAL, 12, 7);
    m.turn(mat4(RUN[0], RUN[1] - 0.001, RUN[2] + 0.012, 0.12), [[0.024, -0.02], [0.024, 0.004], [0.018, 0.012], [0.019, 0.018], [0.013, 0.025], [0.0135, 0.031], [0.0075, 0.038], [0.0052, 0.038]], RUBBER, { seg: 14, hard: 60 }); }
  const lever = new Parts([0, 0.4, 0.5]), gearRod = new Parts([0, 0.4, 0.5]), brake = new Parts([0, 0.4, 0.5]), pushRod = new Parts([0, 0.4, 0.5]), UP = mat4(0, 0, 0, -P2), SIDE = mat4(0, 0, 0, 0, P2);
  { // the gear lever: a boss on the bolt, a flat alloy stem, the pin that drives the rod, a long turned grip in yellow
    lever.turn(SIDE, [[0.0001, -0.0165], [0.0125, -0.0165], [0.0125, 0.0165], [0.0001, 0.0165]], METAL, { seg: 18 });
    lever.sweep([[0, 0.006, 0, 1.25], [0, 0.05, 0, 1.12], [0, 0.11, 0, 0.86]], rrect(0.0125, 0.02, 0.0035, 2), METAL, { n: 4, up: [0, 0, 1], cap: 0.0008 });
    lever.turn(on(SIDE, 0, 0.048, 0.007), [[0.0072, 0], [0.0072, 0.004], [0.004, 0.0045], [0.004, 0.017], [0.0065, 0.0172], [0.0065, 0.021], [0.0001, 0.0215]], METAL, { seg: 12 });
    lever.turn(on(UP, 0, 0, 0.104), [[0.0001, 0], [0.0115, 0], [0.0115, 0.008], [0.0088, 0.0085], [0.0088, 0.0125], [0.0142, 0.014, YELLOW], [0.0148, 0.0165, YELLOW], [0.0148, 0.03, YELLOW], [0.0138, 0.031, DARK], [0.0138, 0.0335, DARK], [0.0148, 0.0345, YELLOW], [0.0148, 0.119, YELLOW], [0.0162, 0.123, YELLOW], [0.0172, 0.129, YELLOW], [0.0168, 0.136, YELLOW], [0.0142, 0.1415, YELLOW], [0.0125, 0.1425, DARK], [0.0115, 0.1428, DARK], [0.0001, 0.1436, DARK]], METAL, { seg: 18, hard: 40 });
    // its rod, from the pin forward: an eye, a lock nut, a turnbuckle, a long tube
    gearRod.turn(on(SIDE, 0, 0, 0.0145), [[0.0056, -0.004], [0.0105, -0.004], [0.011, -0.003], [0.011, 0.003], [0.0105, 0.004], [0.0056, 0.004], [0.0056, -0.004]], METAL, { seg: 16 });
    gearRod.turn(mat4(0.0145, 0, 0, Math.PI), [[0.0001, 0.0095], [0.0036, 0.0095], [0.0036, 0.03], [0.0072, 0.0302, RED], [0.0072, 0.036, RED], [0.005, 0.0364], [0.0062, 0.038], [0.0062, 0.09], [0.005, 0.0915], [0.0046, 0.0915], [0.0046, 0.36], [0.0001, 0.36]], METAL, { seg: 10 }); }
  { // the handbrake: a drilled blade, a pin low down that pulls the cylinder's rod, a long suede grip between two collars
    const o = fillet([[-0.0135, -0.013, 0.012], [0.0135, -0.013, 0.012], [0.0155, 0.03], [0.0105, 0.124], [-0.0105, 0.124], [-0.0155, 0.03]], 0.004, 3), holes = [[0.058, 0.0074], [0.08, 0.0068], [0.1005, 0.0061]].map(([y, q]) => disc(q, 14).map(([a, b]) => [a, b + y]));
    brake.plate(mat4(0.0035, 0, 0, 0, P2), o, 0.007, METAL, { bevel: 0.0009, holes }); brake.face(mat4(-0.0035, 0, 0, 0, P2), inset(o, 0.0001), METAL, { flip: true, holes });
    for (const s of [-1, 1]) brake.turn(mat4(s * 0.0035, 0, 0, 0, s * P2), [[0.0105, 0], [0.0105, 0.0095], [0.0001, 0.0095]], METAL, { seg: 16 }); brake.turn(mat4(-0.0105, 0.034, 0, 0, P2), [[0.0001, 0], [0.0062, 0], [0.0062, 0.0025], [0.0038, 0.003], [0.0038, 0.018], [0.0062, 0.0182], [0.0062, 0.021], [0.0001, 0.021]], METAL, { seg: 12 });
    brake.turn(on(UP, 0, 0, 0.118), [[0.0001, 0], [0.0135, 0], [0.0165, 0.002], [0.0165, 0.008], [0.0145, 0.0095], [0.0145, 0.0105, SUEDE], [0.0148, 0.012, SUEDE], [0.0148, 0.122, SUEDE], [0.0145, 0.1235], [0.0168, 0.125, RED], [0.0175, 0.127, RED], [0.0175, 0.138, RED], [0.0155, 0.1405, RED], [0.0001, 0.141, RED]], METAL, { seg: 18 });
    // the fork on that pin, and the rod that slides out of the cylinder
    for (const s of [-1, 1]) pushRod.plate(mat4(s > 0 ? 0.0078 : -0.0053, 0, 0, 0, P2), fillet([[-0.0075, -0.0065, 0.006], [0.026, -0.0065], [0.026, 0.0065], [-0.0075, 0.0065, 0.006]], 0.002, 3), 0.0025, METAL, { bevel: 0.0005 }); pushRod.turn(mat4(0, 0, 0, Math.PI), [[0.0001, 0.0235], [0.0082, 0.0235], [0.0082, 0.029], [0.0055, 0.0295], [0.0036, 0.031], [0.0036, 0.125], [0.0001, 0.125]], METAL, { seg: 10 }); }

  yield;
  // ---- doors. Yours still has its old card, square and hard. The other one is a flat sheet with rivets and a strap to pull it shut
  const belt = by + 0.04, zs = [-0.66, -0.5, -0.36, -0.2, 0, 0.3, 0.7, 1.1];
  { const card = (z) => { const a = 0.056 * ss(-0.36, -0.3, z), b = 0.02; return fillet([[0.812, belt - 0.004], [0.803, belt, 0.003], [0.758, belt - 0.002, 0.006], [0.752, belt - 0.05, 0.006], [0.768, belt - 0.056, 0.004], [0.77, 0.705, 0.004], [0.77 - a, 0.698, 0.006], [0.768 - a, 0.655, 0.008], [0.77 - b * 0, 0.63, 0.006], [0.77, 0.46, 0.004], [0.758, 0.452, 0.004], [0.76, 0.2]], 0.006, 2, false).map(([x, y]) => [x, y, z]); }, rows = zs.map(card), c0 = rows[4];
    m.loft(rows, (i) => { const y = (c0[i][1] + c0[i + 1][1]) / 2; return (y > 0.71 && y < belt - 0.058) || (y > 0.465 && y < 0.625) ? CARPET : SOFT; });
    { const G = mat4(0.768, 0.56, -0.14, 0, -P2); m.turn(G, [[0.016, 0], [0.016, 0.006], [0.01, 0.01], [0.0001, 0.01]], DARK, { seg: 14 }); m.plate(on(G, 0.032, 0.01, 0.018, 0, 0, 0.3), rrect(0.085, 0.016, 0.006, 2), 0.006, METAL, { bevel: 0.0012 }); m.turn(on(G, 0.064, 0.02, 0.018), [[0.007, 0], [0.0095, 0.006], [0.0095, 0.022], [0.007, 0.026], [0.0001, 0.026]], DARK, { seg: 12 }); } // the winder
    m.sweep([[0.768, 0.8, -0.4, 1], [0.742, 0.798, -0.385, 1], [0.742, 0.79, -0.27, 1], [0.768, 0.788, -0.255, 1]], rrect(0.009, 0.018, 0.003, 1), DARK, { n: 8 }); m.turn(mat4(0.763, 0.36, -0.36, 0, -P2), [[0.072, 0], [0.072, 0.004], [0.068, 0.006], [0.063, 0.003], [0.0001, 0.006]], DARK, { seg: 10 }); }
  { const f = (z) => [[-0.812, belt - 0.004], [-0.803, belt, 0.003], [-0.772, belt, 0.003], [-0.768, belt - 0.02, 0.003], [-0.776, belt - 0.026, 0.002], [-0.778, 0.3, 0.004], [-0.765, 0.29, 0.004], [-0.765, 0.2]]; m.loft(zs.map((z) => fillet(f(z), 0.004, 2, false).map(([x, y]) => [x, y, z])), SHEET); for (let k = 0; k < 9; k++) for (const y of [belt - 0.045, 0.325]) m.turn(mat4(-0.777, y, -0.5 + k * 0.15, 0, P2), [[0.0055, 0], [0.004, 0.002], [0.0001, 0.0026]], METAL, { seg: 6, hard: 80 });
    m.sweep([[-0.776, 0.78, -0.2, 1], [-0.75, 0.755, -0.15, 1], [-0.75, 0.735, -0.06, 1], [-0.776, 0.74, 0, 1]], rrect(0.003, 0.026, 0.001, 1), ACCENT, { n: 8 }); }
  for (const s of [-1, 1]) {
    pillar(m, [[...up(s, 0), 1.2], [...up(s, 0.5), 1], [...up(s, 1), 1.1], [s * (D.wt + 0.035), hy + 0.036, hz + 0.3, 1.4]], 0.03, 0.04, s > 0 ? SOFT : BODY, { r: 0.003, n: 12 });
    m.sweep([[s * (D.wt + 0.034), hy + 0.034, hz + 0.2, 1], [s * (D.wt + 0.045), hy + 0.034, hz + 0.6, 1], [s * (D.wt + 0.045), hy + 0.01, hz + 1.3, 1]], rrect(0.042, 0.04, 0.005, 2), BODY, { n: 4 });
    doorMirror(m, mir, s, [0.8, by + 0.085, -1.16], 0.135, 0.082, [0.78, by - 0.07, -1.18], { ry: 0.12, r: 0.008, deep: 0.07, arm: RUBBER, chord: 0.014, thick: 0.01 });
  }
  yield;
  // ---- the cage behind you, padded where a head could meet it, bars down the empty side
  const hoop = 0.62; pipe([[-0.7, 0.2, hoop + 0.02], [-0.7, 0.8, hoop], [-0.655, 1.09, hoop], [-0.56, 1.185, hoop], [0, 1.2, hoop], [0.56, 1.185, hoop], [0.655, 1.09, hoop], [0.7, 0.8, hoop], [0.7, 0.2, hoop + 0.02]], 0.0205, BODY, 16, 7); pipe([[-0.69, 0.8, hoop], [0, 0.8, hoop], [0.69, 0.8, hoop]], 0.019, BODY, 2, 7);
  pipe([[-0.735, 0.34, -0.44], [-0.72, 0.52, 0.09], [-0.7, 0.74, hoop]], 0.019, BODY, 4, 8); pipe([[-0.733, 0.62, -0.44], [-0.715, 0.48, 0.09], [-0.7, 0.32, hoop]], 0.019, BODY, 4, 8); pipe([[0.735, 0.3, -0.44], [0.73, 0.31, 0.1], [0.7, 0.34, hoop]], 0.019, BODY, 3, 7);
  pipe([[-0.5, 1.193, hoop], [0, 1.2, hoop], [0.5, 1.193, hoop]], 0.034, RUBBER, 2, 8); for (const x of [-0.44, -0.15, 0.15, 0.44]) m.turn(mat4(x, 1.196, hoop, 0, P2), [[0.0345, -0.018], [0.0352, -0.017], [0.0352, 0.017], [0.0345, 0.018]], TAPE, { seg: 8 });

  yield;
  // ---- overhead: the lining is out, so you see the painted roof and its two cross members. One visor, and a small mirror as wide as they come
  const roofAt = (x, z) => hy + 0.024 * (1 - (x / (D.wt + 0.05)) ** 2) + 0.04 * ss(0, 0.2, z - hz) - 0.02 * ss(0.5, 1.3, z - hz), RW = D.wt + 0.045;
  m.loft([[-0.03, 0.014], [-0.014, 0], [0.012, 0], [0.034, 0.002], [0.05, 0.02], [0.14, 0.012], [0.3, 0.012], [0.306, -0.004], [0.35, -0.004], [0.356, 0.012], [0.7, 0.012], [0.706, -0.004], [0.75, -0.004], [0.756, 0.012], [1.3, 0.012]].map(([dz, dy]) => lin(-1, 1, 11).map((u) => [u * RW, roofAt(u * RW, hz + dz) + dy, hz + dz])), LINING);
  { const x = 0.35, M = mat4(x, roofAt(x, hz + 0.09) - 0.004, hz + 0.085, P2 - 0.2); m.plate(M, rrect(0.3, 0.12, 0.006, 3), 0.009, SOFT, { bevel: 0.002 }); m.plate(on(M, -0.09, 0, 0.0006), rrect(0.022, 0.12, 0.001, 1), 0.0006, RUBBER, { bevel: 0.0002 }); tape(on(M, 0.07, 0.012, 0.0008, 0, 0, 0.06), 0.075, 0.03, YELLOW); }
  const mx = 0.055, my = hy - 0.047, mz = hz - 0.13; roomMirror(m, mir, mat4(mx, my, mz, 0.08, 0.42), 0.198, 0.05, [0.04, hy + 0.006, hz - 0.02], { r: 0.004, d: 0.016, frame: DARK });

  yield;
  // ---- one seat, a bare floor, the legs, three pedals, the harness over the lap
  const seat = [[0.45, 0.02, 0.2, 0.05, 0.05], [0.47, 0.1, 0.225, 0.08, 0.07], [0.445, 0.3, 0.24, 0.1, 0.08], [0.46, 0.46, 0.24, 0.11, 0.07], [0.61, 0.575, 0.235, 0.11, 0.05], [0.8, 0.65, 0.235, 0.1, 0.045], [1.0, 0.7, 0.19, 0.045, 0.04]];
  chair(m, X, seat, { to: 0.38, n: 8, sew: false, side: SUEDE, shell: DARK });
  m.loft([-0.56, 0.0, 0.5, 1.2].map((z) => fillet([[-0.8, 0.2], ...[-0.66, -0.52, -0.38, -0.24].flatMap((x) => [[x - 0.03, 0.2, 0.004], [x - 0.018, 0.21, 0.005], [x + 0.018, 0.21, 0.005], [x + 0.03, 0.2, 0.004]]), [-0.13, 0.2]], 0.004, 1, false).map(([x, y]) => [x, y, z])), SHEET); m.surf((x, z) => [x, 0.2, z], [0.14, 0.8], lin(-0.5, 1.2, 4), RUBBER); m.surf((x, y) => [x, y, -0.485], [0.12, 0.8], [0.2, 0.62], RUBBER); m.plate(mat4(X, 0.208, -0.12, -P2), rrect(0.36, 0.44, 0.02, 3), 0.007, SHEET, { bevel: 0.002 });
  for (const s of [-1, 1]) pipe([[-0.36 + s * 0.18, 0.215, 0.1], [-0.36 + s * 0.18, 0.225, 0.3], [-0.36 + s * 0.18, 0.215, 0.5]], 0.011, DARK, 3, 8); // the rails the other seat ran on
  legs(m, X, 0.02, { apart: 0.142 }); pedals(m, X + 0.03, 0.31, -0.42); { const M = mat4(X - 0.12, 0.31, -0.42, -0.35); m.plate(M, rrect(0.05, 0.055, 0.008, 3), 0.006, METAL, { bevel: 0.001, holes: [-1, 1].map((k) => rrect(0.026, 0.006, 0.0028, 2).map(([a, b]) => [a, b + k * 0.012])) }); m.sweep([[X - 0.12, 0.31, -0.426, 1], [X - 0.12, 0.43, -0.48, 1]], rrect(0.012, 0.008, 0.002, 2), DARK, { n: 2, up: [1, 0, 0], cap: 0 }); }
  { const y = 0.555, z = 0.36; for (const s of [-1, 1]) m.sweep([[X + s * 0.03, y - 0.004, z, 1], [X + s * 0.1, y + 0.012, z + 0.002, 1], [X + s * 0.165, y - 0.004, z + 0.02, 1], [X + s * 0.215, y - 0.07, z + 0.05, 1]], rrect(0.0032, 0.048, 0.001, 1).map(([a, b]) => [b, a]), ACCENT, { n: 6 }); m.turn(mat4(X, y - 0.003, z, -P2 + 0.35), [[0.031, 0], [0.033, 0.003], [0.033, 0.014], [0.03, 0.017], [0.022, 0.0175], [0.021, 0.0155, RED], [0.0001, 0.0155, RED]], METAL, { seg: 14 }); m.sweep([[X, y - 0.006, z - 0.03, 1], [X, y - 0.05, z - 0.09, 1], [X, 0.47, z - 0.13, 1]], rrect(0.042, 0.0032, 0.001, 1), ACCENT, { n: 5 }); }
  m.surf((x, t) => [x * D.wb, by - 0.035 + 0.03 * t, bz - 0.05 + 0.05 * t], lin(-1, 1, 7), [0, 1], RUBBER); // where the wipers sleep

  yield;
  // ---- the wheel: round, thick, suede, and dished so deep that its boss sits a hand behind the rim. Local: z faces the driver, y is up the wheel
  const R = D.rim, r = 0.0148, deep = 0.078, mark = 0.085;
  rim(w, (a) => [Math.cos(a) * R, Math.sin(a) * R, 1], disc(r, 12), SUEDE, { n: 54, hard: 180 });
  const ring = (a, k) => disc(r, 12).map(([u, v]) => [Math.cos(a) * (R + u * k), Math.sin(a) * (R + u * k), v * k]); w.loft([ring(P2 - mark - 0.004, 1), ring(P2 - mark, 1.035), ...lin(-mark * 0.6, mark * 0.6, 4).map((q) => ring(P2 + q, 1.035)), ring(P2 + mark, 1.035), ring(P2 + mark + 0.004, 1)], YELLOW, { loop: true, hard: 60 }); // straight ahead
  { const inner = (a, k) => { const q = Math.PI * (1 - 0.18) + k * 0.12; return [Math.cos(a) * (R + Math.cos(q) * r), Math.sin(a) * (R + Math.cos(q) * r), Math.sin(q) * r]; }; for (const [a, b, n] of [[P2 + 0.11, Math.PI - 0.13, 18], [Math.PI + 0.13, Math.PI * 1.5 - 0.13, 18], [Math.PI * 1.5 + 0.13, Math.PI * 2 - 0.13, 18], [0.13, P2 - 0.11, 18]]) w.seam(w.trace(inner, [[a, 0], [b, 0]], n), SUEDE, { two: false, w: 0.008, lift: 0.0009 }); }
  const L = Math.hypot(R - 0.046, deep - 0.004), slope = Math.atan2(deep - 0.004, R - 0.046), o = fillet([[-0.012, -0.027], [0.02, -0.022], [L * 0.62, -0.0145], [L - 0.004, -0.021], [L - 0.004, 0.021], [L * 0.62, 0.0145], [0.02, 0.022], [-0.012, 0.027]], 0.012, 3), holes = [[0.034, 0.0095], [0.062, 0.008], [0.087, 0.0068], [0.109, 0.0056]].map(([x, q]) => disc(q, 14).map(([a, b]) => [a + x, b]));
  for (const a of [0, Math.PI, -P2]) { const M = mat4(0, 0, 0, 0, 0, a).multiply(mat4(0.046, 0, -deep, 0, -slope)); w.plate(M, o, 0.005, METAL, { bevel: 0.0012, top: DARK, holes }); }
  w.turn(mat4(0, 0, -deep), [[0.04, -0.05], [0.04, -0.034, DARK], [0.044, -0.033], [0.046, -0.031], [0.046, -0.012], [0.044, -0.01], [0.05, -0.006, DARK], [0.052, 0.0005, DARK], [0.051, 0.0032, DARK], [0.0315, 0.0032, DARK], [0.031, 0.007], [0.0295, 0.0085], [0.0275, 0.0085], [0.027, 0.0066, RUBBER], [0.024, 0.0095, GLOSS], [0.012, 0.0112, GLOSS], [0.0001, 0.0114, GLOSS]], RED, { seg: 30, hard: 34 });
  for (let k = 0; k < 6; k++) { const a = (k + 0.5) * (Math.PI / 3); w.bolt(mat4(Math.cos(a) * 0.041, Math.sin(a) * 0.041, -deep + 0.0032), 0.0044, METAL); }
  { const A = lin(0.75, Math.PI * 2 - 0.75, 14).map((a) => [Math.cos(a) * 0.0115, Math.sin(a) * 0.0115]), B = lin(Math.PI * 2 - 1.12, 1.12, 10).map((a) => [Math.cos(a) * 0.0088 + 0.0046, Math.sin(a) * 0.0088]); w.plate(mat4(0, 0, -deep + 0.0125, 0, 0, 0.5), [...A, ...B], 0.0016, YELLOW, { bevel: 0.0003 }); } // our own mark: a thin moon
  const grip = 0.2, onRim = (s) => mat4(s * Math.cos(grip) * R, Math.sin(grip) * R, 0, 0, 0, s * grip, s, 1, 1), wrists = [1, -1].map((s) => new THREE.Vector3(0.08, -0.106, 0.094).applyMatrix4(onRim(s))), elbows = [1, -1].map((s) => new THREE.Vector3(X + s * 0.29, 0.6, 0.3));

  hand(w, onRim(1), r); // the right hand is part of the wheel, it never lets go. The left one belongs to the levers as well
  const W = works({ eye: D.eye, R, r, grip, elbow: elbows[1], arm: 0.046, lever: { parts: lever, rod: gearRod, at: LP, lean: 0.2, swing: 0.19, hold: 0.176, pin: 0.048, yaw: 0.927, way: [-0.13, -0.034, 0.165], to: RUN }, brake: { parts: brake, rod: pushRod, at: BP, lean: -0.06, swing: 0.34, hold: 0.182, pin: 0.034, yaw: 0.861, way: [-0.146, 0.007, 0.225], to: CYL } });
  W.home(new THREE.Matrix4().compose(new THREE.Vector3(...D.wheel), new THREE.Quaternion().setFromEuler(new THREE.Euler(-D.tilt, 0, 0)), new THREE.Vector3(1, 1, 1)));

  yield;
  // ---- the charm: a small cloth pouch for luck on a red cord, a bell over it, two loose ends below
  const c = new Parts(); { c.tube([[0, 0, 0, 0.0009, 0.0009], [0, -0.03, 0, 0.0009, 0.0009]], RED, 2, 5); c.ball(0, -0.0335, 0, 0.0046, 0.0046, 0.0046, YELLOW, 12, 8); const q = fillet([[-0.0115, -0.031], [0.0115, -0.031], [0.0115, -0.006], [0.006, 0], [-0.006, 0], [-0.0115, -0.006]], 0.0015, 2), M = mat4(0, -0.04, 0.003); c.plate(M, q, 0.003, RED, { bevel: 0.001 }); c.plate(mat4(0, -0.04, -0.003, 0, Math.PI), q, 0.003, RED, { bevel: 0.001 }); c.plate(on(M, 0, -0.018, 0.0004), rrect(0.009, 0.018, 0.001, 1), 0.0006, TAPE, { bevel: 0.0002 }); c.box(0, -0.0455, 0, 0.0242, 0.0022, 0.0068, YELLOW);
    for (const s of [-1, 1]) { c.ball(s * 0.0045, -0.0425, 0.0045, 0.0045, 0.0028, 0.0014, YELLOW, 8, 6); c.tube([[s * 0.002, -0.071, 0, 0.0008, 0.0008], [s * 0.004, -0.08, 0, 0.0016, 0.0016], [s * 0.005, -0.094, 0, 0.0022, 0.0022]], YELLOW, 4, 6); } }
  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 });
  yield;
  const shell = m.build(); yield;
  return { shell, wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, ...glazing(D), dash: [X, 0.872, -0.43], arm: 0.046, loose: c.build(), works: W, charm: [mx + 0.012, my - 0.024, mz + 0.01] };
}
const KNOB_OFF = TAPE;

// ---------------------------------------------------------------- the face: printed white lines on black, a real needle for the revs, and everything that counts in lit green bars
const LIT = '#b9ffc4', GLOW = '#5dff86', INK = '#e6efe2', GREY = '#8fa096', OFF = 'rgba(120,255,150,.075)', SEG = [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f];
/** one figure of seven bars. x, y = its top left corner. -1 = none lit */
function figure(g, x, y, w, h, t, n, col) {
  const s = n < 0 ? 0 : SEG[n], m = h / 2, k = t / 2, e = t * 0.12, lie = (a, b) => [[a + k + e, b], [a + k * 2 + e, b - k], [a + w - k * 2 - e, b - k], [a + w - k - e, b], [a + w - k * 2 - e, b + k], [a + k * 2 + e, b + k]], stand = (a, b) => [[a, b + k + e], [a + k, b + k * 2 + e], [a + k, b + m - k * 2 - e], [a, b + m - k - e], [a - k, b + m - k * 2 - e], [a - k, b + k * 2 + e]];
  [lie(x, y + k), stand(x + k, y + k * 0.5), stand(x + w - k, y + k * 0.5), lie(x, y + m), stand(x + k, y + m - k * 0.5), stand(x + w - k, y + m - k * 0.5), lie(x, y + h - k)].forEach((p, i) => { g.fillStyle = (s >> i) & 1 ? col : OFF; g.beginPath(); for (const q of p) g.lineTo(q[0] + (y + h - q[1]) * 0.07, q[1]); g.fill(); });
}
const digits = (g, x, y, w, h, t, gap, n, len, col) => { const s = String(n); for (let i = 0; i < len; i++) { const c = s[s.length - len + i]; figure(g, x + i * (w + gap), y, w, h, t, c == null ? -1 : +c, col); } };
function face(ui, d) {
  const { g, T, arc, box, line, needle, hot, clamp } = ui, v = clamp(d.rpm, 0, 1.02), now = hot(d), blue = now && now !== '#ff2a30'; box(0, 0, 1024, 256, '#060807');
  const frame = (x, y, w, h, col = 'rgba(230,239,226,.34)') => { g.strokeStyle = col; g.lineWidth = 2.5; g.strokeRect(x, y, w, h); };
  if (now) box(0, 0, 640, 256, blue ? '#082430' : '#2b0708');
  // the gear in its window, the bottle and the tyres under it
  frame(12, 12, 168, 128); T('GEAR', 24, 32, 20, GREY, 'left', 600); T(String(d.gear), 104, 84, 124, now || LIT, 'center', 700);
  const bar = (y, name, k, col) => { T(name, 14, y, 23, INK, 'left', 600); for (let i = 0; i < 9; i++) box(14 + i * 18.6, y + 15, 14.6, 17, i / 9 < k - 0.02 ? col : OFF); };
  bar(164, 'NITROUS', d.nos, d.nosOn ? '#ffffff' : '#62cdff'); bar(214, 'TYRES', d.tyre, d.tyre > 0.85 ? '#ff5146' : d.tyre < 0.3 ? '#7db4ff' : GLOW);
  // the revs: a round dial, the red part marked by hand with tape
  const cx = 312, cy = 132, r = 116, a0 = Math.PI * 0.75, sp = Math.PI * 1.5; g.fillStyle = '#0a0d0c'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); arc(cx, cy, r - 1, 0, 7, 2.5, now || 'rgba(230,239,226,.34)'); arc(cx, cy, r - 11, a0 + sp * 0.88, a0 + sp, 13, '#ff3a30');
  for (let i = 0; i <= 32; i++) { const a = a0 + (sp * i) / 32, big = i % 4 === 0, c = Math.cos(a), s = Math.sin(a); line(cx + c * (r - 6), cy + s * (r - 6), cx + c * (r - (big ? 25 : 15)), cy + s * (r - (big ? 25 : 15)), big ? 4.5 : 2, INK); if (big) T(String(i / 4), cx + c * (r - 41), cy + s * (r - 41), 30, i > 27 ? '#ff6a5e' : INK, 'center', 700); }
  T('x1000 r/min', cx, cy + 82, 17, GREY, 'center', 600); needle(cx, cy, r - 14, a0 + sp * v, '#ff6a1f', 7, 24); g.fillStyle = '#1b201d'; g.beginPath(); g.arc(cx, cy, 19, 0, 7); g.fill(); arc(cx, cy, 19, 0, 7, 2, '#39403b');
  // the lamps that say when, and the speed as big as the window allows
  for (let i = 0; i < 6; i++) { const on = blue || v > 0.62 + i * 0.055; box(438 + i * 32.6, 14, 27, 22, on ? (blue ? '#7fdcff' : i < 2 ? GLOW : i < 4 ? '#ffc23c' : '#ff3a30') : 'rgba(255,255,255,.08)'); }
  frame(436, 46, 194, 158); digits(g, 440, 62, 51, 124, 13, 9, d.speed, 3, LIT); T(d.unit, 630, 230, 34, INK, 'right', 700); if (now) T('SHIFT', 438, 230, 34, now, 'left', 700);
  // the three small ones up the pillar
  [['NOS', d.nos, 2, '#62cdff'], ['TYRE', d.tyre, 0.85, GLOW], ['TURBO', d.load, 0.9, GLOW]].forEach(([n, k, red], i) => { const x = 690 + i * POD, y = 50, q = 48; arc(x, y, q - 5, a0, a0 + sp, 3, INK); if (red < 1) arc(x, y, q - 7, a0 + sp * red, a0 + sp, 8, '#ff3a30'); for (let j = 0; j <= 8; j++) { const a = a0 + (sp * j) / 8; line(x + Math.cos(a) * (q - 4), y + Math.sin(a) * (q - 4), x + Math.cos(a) * (q - 15), y + Math.sin(a) * (q - 15), j % 4 ? 2.5 : 5, INK); } T(n, x, y + 30, 20, LIT, 'center', 700); needle(x, y, q - 11, a0 + sp * clamp(k, 0, 1), '#ff6a1f', 5.5, 9); g.fillStyle = '#2a302c'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); });
  // the clock tells the time where you are
  { const [x, y] = CLOCK, t = new Date(), h = t.getHours(), n = t.getMinutes(); box(...CLOCK, '#02120a'); if (h > 9) figure(g, x + 7, y + 6, 13, 23, 4, (h / 10) | 0, GLOW); figure(g, x + 24, y + 6, 13, 23, 4, h % 10, GLOW); if (d.t % 1 < 0.6) { box(x + 42, y + 11, 4, 4, GLOW); box(x + 41, y + 20, 4, 4, GLOW); } figure(g, x + 49, y + 6, 13, 23, 4, (n / 10) | 0, GLOW); figure(g, x + 66, y + 6, 13, 23, 4, n % 10, GLOW); }
  // the player: the name, what it is doing, and the bars dancing
  { const [x, y, W, H] = RADIO; box(x, y, W, H, '#03110d'); const name = d.track || 'Radio'; g.font = `700 50px ${ui.F}`; const k = Math.min(1, (W - 28) / g.measureText(name).width); T(name, x + 14, y + 32, 50 * k, LIT, 'left', 700); const lv = d.levels, cols = 14, x1 = x + 214; T(SAY[d.radio] || SAY.off, x + 14, y + 96, 24, '#7fd9a0', 'left', 600);
    for (let i = 0; i < cols; i++) { const q = lv ? lv[Math.floor((i / cols) * lv.length)] : 0, n = Math.max(1, Math.round(q * 8)); for (let j = 0; j < 8; j++) box(x1 + i * 11.4, y + 113 - j * 7, 9, 5, j < n ? (j > 6 ? '#ff7a3c' : j > 4 ? '#ffd24a' : GLOW) : OFF); } }
  { const [x, y, W, H] = WORDS; box(x, y, W, H, '#17191a'); ['FAN', 'PUMP', 'LAMP', 'HORN', 'ARM'].forEach((q, i) => T(q, x + W * (0.1 + i * 0.2), y + 16, 25, '#aeb8ae', 'center', 700)); }
}

export default {
  look: (p) => ({
    dash: '#a9ffba', mood: ['#5dff86', 0.0, 0.8, -0.4], thread: '#c9a21c',
    slots: {
      [SOFT]: ['#2a2c2f', 0.42, 0.52, FEEL.LEATHER], [SUEDE]: ['#262629', 0.1, 0.95, FEEL.SUEDE], [DARK]: ['#1b1d20', 0.55, 0.36, FEEL.PLAIN], [METAL]: ['#a2a6ac', 0.9, 0.28, FEEL.PLAIN], [SHEET]: ['#8b9096', 0.75, 0.42, FEEL.BRUSHED], [TAPE]: ['#a9aaa4', 0.3, 0.55, FEEL.PLAIN],
      [YELLOW]: ['#e8b400', 0.2, 0.6, FEEL.PLAIN], [RED]: ['#b3141b', 0.6, 0.3, FEEL.PLAIN], [SEAT]: ['#33343a', 0.1, 0.95, FEEL.SUEDE], [CARPET]: ['#3a3c42', 0.08, 0.95, FEEL.CARPET], [ACCENT]: [new THREE.Color(p.line || '#8ff2ff').multiplyScalar(0.45), 0.35, 0.45, 0],
      [LINING]: [new THREE.Color(p.body).multiplyScalar(0.3).add(new THREE.Color('#0c0d0f')), 0.3, 0.45, 0], [KNOB]: ['#7dff9a', 0, 1, 0, 0.75], [LED]: ['#5dff86', 0, 1, 0, 0.5],
    },
  }), build, face,
};
