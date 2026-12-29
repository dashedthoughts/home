// FALCE V4 from the saddle. A wide black yoke with the fork legs standing ahead of the stem, gold and silver caps with a cable out of each, one flat screen with cut corners under a stepped hood,
// clip on bars that sweep back, long levers, an amber pot on the right, six cornered mirrors on thin stalks. Everything stands where it was measured (tools/review/FIGURES.md), in metres.
// The tank, the frame, the ears of the cowl are the bike's own (render/bikes/). What turns with the bars is drawn round `PIV`; the hands, the leathers and the gloves are everybody's (grips.js).
import { THREE, Parts, S, FEEL, CW, CH, mat4, on, lin, mix, ss, fillet, rrect, disc, inset, spline, pane, panels, panelGeo } from './kit.js';
import { sleeve, glove, LOOK } from './grips.js';
import { clockTime, degrees } from './saddle.js';
import { U } from '../lib.js';
import { screenAt } from '../bikes/falce-body.js';
import { stand } from '../bikes/falce.js';

const { SOFT, CARPET: CUP, GLOSS, METAL, SLEEVE, KNOB, RUBBER, HOT, SKIN, ACCENT, DARK, A: EDGE, B: GOLD } = S, V = (...a) => new THREE.Vector3(...a), { PI } = Math;
const PIV = [0, 0.902, -0.4104], RAKE = 0.4276, FX = 0.102, FZ = -0.036; // the stem at the yoke, 24.5 degrees, and the legs beside it and ahead of it
const flat = (x, y, z) => mat4(x, y, z, 0, 0, 0).multiply(mat4(0, 0, 0, -PI / 2)); // a plate that lies on the yoke: its x to the right, its y forward
const rel = (x, y, z) => [x, y - PIV[1], z - PIV[2]];

// ---------------------------------------------------------------- the yoke, in the stem's own axes
function yoke(w) {
  const arc = (cx, cy, r, a0, a1, n) => lin(a0, a1, n).map((a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r]), F = -FZ;
  // one casting: round each leg, back to the stem, and a tongue ahead that carries the lock
  const half = [...arc(FX, F, 0.0365, -1.95, 1.95, 14), [0.074, 0.056], [0.05, 0.06], [0.036, 0.082], [0.03, 0.1], [0.018, 0.109]], back = [[0.071, -0.004], [0.045, -0.021], [0.026, -0.031], [0.01, -0.0335]];
  const mir = (o) => o.map(([x, y]) => [-x, y]).reverse(), top = [...back.slice().reverse(), ...half, ...mir(half), ...mir(back.slice().reverse())];
  const hollow = (s) => { const o = fillet([[s * 0.031, 0.002], [s * 0.066, 0.017], [s * 0.069, 0.05], [s * 0.038, 0.047], [s * 0.029, 0.03]], 0.007, 3); return s > 0 ? o : o.reverse(); }, H = [hollow(1), hollow(-1)];
  w.plate(flat(0, 0, 0), top, 0.024, SOFT, { bevel: 0.0032, holes: H }); // the two shallow hollows between the stem and the legs
  for (const o of H) w.loft([o.map(([x, y]) => [x, y, 0]), inset(o, 0.0045).map(([x, y]) => [x, y, -0.0052])], SOFT, { loop: true, M: flat(0, 0, 0), hard: 60 }).face(flat(0, -0.0052, 0), inset(o, 0.0045), SOFT);
  // the nut on the stem: a bright wheel with ten holes and a deep hexagon
  { const N = flat(0, 0.0004, 0); w.turn(N, [[0.0262, 0, DARK], [0.0262, 0.0012, DARK], [0.0232, 0.0014, METAL], [0.0232, 0.0062], [0.0222, 0.0072], [0.0142, 0.0072], [0.0136, 0.0082], [0.0132, 0.0112], [0.0122, 0.0118]], METAL, { seg: 40 }); w.turn(N, [[0.0122, 0.0118], [0.0088, 0.0112], [0.0084, -0.004, DARK], [0.0001, -0.004, DARK]], METAL, { seg: 6, hard: 20 });
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * PI; w.turn(on(N, Math.cos(a) * 0.0184, Math.sin(a) * 0.0184, 0.0073), [[0.0019, 0], [0.0016, 0.0001], [0.0001, 0.0001]], DARK, { seg: 8 }); } }
  for (const s of [1, -1]) {
    const C = flat(s * FX, 0, FZ);
    // the cap: gold, three grooves, a bright ring with holes, a gold hexagon, and the boot the cable comes out of
    w.turn(C, [[0.0312, 0, DARK], [0.0312, 0.0008, DARK], [0.0296, 0.001, GOLD], [0.0296, 0.0042], [0.0286, 0.0046], [0.0286, 0.0056], [0.0296, 0.006], [0.0296, 0.0088], [0.0286, 0.0092], [0.0286, 0.0102], [0.0296, 0.0106], [0.0296, 0.0128], [0.0288, 0.0132, METAL], [0.0288, 0.0162, METAL], [0.0278, 0.0172, METAL], [0.0212, 0.0172, METAL], [0.0206, 0.0164, DARK]], GOLD, { seg: 44 });
    w.turn(C, [[0.0204, 0.0166], [0.0204, 0.0216], [0.0192, 0.023], [0.0138, 0.023], [0.0132, 0.0222, RUBBER], [0.0001, 0.0222, RUBBER]], GOLD, { seg: 6, hard: 20 });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * PI + 0.2; w.turn(on(C, Math.cos(a) * 0.0246, Math.sin(a) * 0.0246, 0.0173), [[0.0014, 0], [0.0012, 0.0001], [0.0001, 0.0001]], DARK, { seg: 7 }); }
    const way = spline([[s * FX, 0.021, FZ], [s * (FX - 0.001), 0.036, FZ - 0.001], [s * (FX - 0.003), 0.048, FZ - 0.009], [s * (FX - 0.007), 0.052, FZ - 0.024], [s * (FX - 0.007), 0.036, FZ - 0.048], [s * (FX - 0.01), 0.002, FZ - 0.06], [s * (FX - 0.02), -0.05, FZ - 0.058]]);
    w.tube(lin(0, 0.47, 26).map((t, i) => { const p = way(t), r = t < 0.06 ? 0.0125 : mix(0.0088, 0.0058, ss(0.08, 0.42, t)) + (i % 2 ? 0.0011 : -0.0004); return [...p, r, r]; }), RUBBER, 25, 9); w.tube(lin(0.45, 1, 9).map((t) => [...way(t), 0.0027, 0.0027]), RUBBER, 10, 6);
    // the leg under it: gold, a bright clamp round it that holds the bar, one bolt behind
    w.cyl(s * FX, -0.115, FZ, 0.0258, 0.0258, 0.19, GOLD, 'y', 28, false); w.turn(flat(s * FX, -0.05, FZ), [[0.0258, 0], [0.0345, 0.0012], [0.0358, 0.0026], [0.0358, 0.0205], [0.0345, 0.0222], [0.0258, 0.023]], METAL, { seg: 34 });
    w.plate(mat4(s * (FX - 0.008), -0.0385, FZ + 0.0405, 0, 0, 0), rrect(0.03, 0.021, 0.004, 3), 0.014, METAL, { bevel: 0.0012 }); w.bolt(mat4(s * (FX - 0.008), -0.0385, FZ + 0.0408), 0.0048, DARK); w.bolt(mat4(s * (FX + 0.002), -0.0125, FZ + 0.0368), 0.0042, DARK);
  }
  // the lock on the tongue, turned to the rider: a drum with a pale ring of marks, the key in it seen from its edge
  { const L = on(flat(0, -0.0096, -0.08), 0, 0, 0, 0.2); w.turn(L, [[0.0285, -0.006], [0.0262, 0.0075], [0.0252, 0.0125], [0.0235, 0.0142], [0.0226, 0.0142, DARK], [0.0222, 0.0134, DARK], [0.0122, 0.0134, DARK], [0.0116, 0.0144], [0.0085, 0.0148], [0.008, 0.0138, METAL], [0.0001, 0.0138, METAL]], SOFT, { seg: 40 });
    for (const [a, l] of [[-2.2, 0.005], [-1.6, 0.003], [-1.05, 0.005], [-0.5, 0.003], [0.05, 0.007], [0.62, 0.003]]) w.plate(on(L, Math.sin(a) * 0.0172, Math.cos(a) * 0.0172, 0.0138, 0, 0, -a), rrect(0.0013, l, 0.0004, 1), 0.0003, KNOB, { bevel: 0.0001 });
    w.plate(on(L, 0.0021, 0, 0.0232, 0, PI / 2), fillet([[-0.0086, -0.0105], [0.0072, -0.0092], [0.0086, 0.0058], [0.0042, 0.0098], [-0.0086, 0.0062]], 0.003, 3), 0.0042, RUBBER, { bevel: 0.0009 }); }
}

// ---------------------------------------------------------------- one end of the bars, in the bike's axes, counted from the stem
function bar(t, s) {
  const inw = V(-s * 0.863, 0.221, -0.454).normalize(), up = V(0, 1, 0.24); up.addScaledVector(inw, -up.dot(inw)).normalize(); const z = V().crossVectors(up, inw).multiplyScalar(s > 0 ? 1 : -1), M = new THREE.Matrix4().makeBasis(up, inw, z).setPosition(...rel(s * 0.3075, 0.8577, -0.3801)); // x up, y in along the bar, z to the rider
  const at = (x, y, q) => V(x, y, q).applyMatrix4(M).toArray(), Y = (y) => on(M, 0, y, 0, -PI / 2), tube = (p, slot, n, q = 9) => t.tube(p.map(([a, b, c, r]) => [...at(a, b, c), r, r]), slot, n, q);
  // a cone at the end, a rubber with rows of small teeth, a flange, the bare tube on to the clamp
  t.turn(Y(-0.08), [[0.0001, 0], [0.0088, 0], [0.0104, 0.0014], [0.0162, 0.026], [0.0162, 0.0305], [0.0142, 0.0312]], RUBBER, { seg: 22 }); t.turn(Y(-0.049), [[0.0142, 0], [0.0168, 0.0006], [0.0168, 0.003], [0.0156, 0.0038], [0.0156, 0.119], [0.0176, 0.1205], [0.0228, 0.1216], [0.0228, 0.1246], [0.0212, 0.126], [0.0112, 0.126]], SKIN, { seg: 24 });
  for (let k = 0; k < 9; k++) for (const a of [0.3, 1.35]) t.plate(on(on(M, 0, -0.04 + k * 0.0128, 0, 0, PI / 2 - a), 0, 0, 0.0162, 0, 0, k % 2 ? 0.6 : -0.6), rrect(0.0016, 0.0078, 0.0007, 1), 0.0012, RUBBER, { bevel: 0.0003 });
  t.turn(Y(0.077), [[0.0111, 0], [0.0111, 0.125]], RUBBER, { seg: 18 });
  // the lever: a round bright finger from the perch out to a ball, long, and further ahead on the left
  const B = s > 0 ? rel(0.366, 0.826, -0.452) : rel(-0.352, 0.828, -0.48), P = at(0.009, 0.132, -0.044), q = (k, a, b, c) => [mix(P[0], B[0], k) + a * s, mix(P[1], B[1], k) + b, mix(P[2], B[2], k) + c], L = [[...P, 1.25, 1.1], [...q(0.12, 0, 0.001, -0.012), 1.35, 1.15], [...q(0.34, 0, 0.001, -0.019), 1.1, 1], [...q(0.66, 0, -0.001, -0.014), 0.9, 0.9], [...q(0.9, 0, -0.001, -0.004), 0.72, 0.8], [...B, 0.7, 0.75]];
  t.sweep(L, fillet([[-0.0075, -0.0036], [0.0075, -0.0036], [0.0075, 0.0036], [-0.0075, 0.0036]], 0.0032, 3), METAL, { n: 26, up: up.toArray() }); t.ball(...B, 0.0088, 0.0088, 0.0088, METAL, 14, 10); { const e = q(0.93, 0, -0.001, -0.004), a = q(0.8, 0, -0.001, -0.008); t.tube([[...a, 0.0058, 0.0058], [...e, 0.0062, 0.0062]], METAL, 2, 10); }
  t.turn(on(M, 0.009, 0.128, -0.044, 0, PI / 2), [[0.0085, -0.0095], [0.0085, 0.0095], [0.0074, 0.0106], [0.0042, 0.0106], [0.0038, 0.0092], [0.0001, 0.0092]], DARK, { seg: 16 });
  // the perch round the bar, two bolts on its face
  t.turn(Y(0.128), [[0.0112, 0], [0.0168, 0.0006], [0.0176, 0.0018], [0.0176, 0.0192], [0.0168, 0.0204], [0.0112, 0.021]], s > 0 ? DARK : METAL, { seg: 22 }); t.sweep([at(0.0, 0.138, -0.008), at(0.005, 0.136, -0.026), at(0.009, 0.13, -0.044)].map((p) => [...p, 1]), rrect(0.02, 0.018, 0.004, 2), s > 0 ? DARK : METAL, { n: 6, up: up.toArray() }); for (const a of [0.0125, -0.0125]) t.bolt(on(M, a, 0.1385, 0.0172), 0.0033, s > 0 ? GOLD : DARK);

  // the switches: a box round the bar with its face turned up to the eye. On that face `a` runs away from you, `b` in along the bar
  const K = on(M, 0, s > 0 ? 0.101 : 0.104, 0, 0, 0.72), F = on(K, -0.002, 0, 0.0238), turn = (s * PI) / 2, Q = (a, b, r = 0) => on(F, a, b, 0.0004, 0, 0, turn + r);
  if (s < 0) {
    t.plate(F, fillet([[-0.026, -0.018], [-0.018, -0.0265], [0.019, -0.0265], [0.0275, -0.016], [0.0275, 0.0165], [0.02, 0.0245], [-0.019, 0.0245], [-0.026, 0.017]], 0.003, 2), 0.045, SOFT, { bevel: 0.0042 });
    t.plate(Q(0.002, 0), fillet([[-0.0185, -0.003], [-0.004, -0.0165], [0.0185, -0.0145], [0.0185, 0.004], [0.004, 0.0165], [-0.0185, 0.0145]], 0.005, 3), 0.0007, GLOSS, { bevel: 0.0004 }); // four keys in a tilted square, an arrow on three of them
    for (const [x, y, r] of [[-0.0082, 0.0072, 0], [0.0088, 0.0082, -PI / 2], [-0.0088, -0.0082, null], [0.0082, -0.0072, PI]]) { const k = on(Q(0.002, 0), x, y, 0.0006); t.plate(on(k, 0, 0, 0.0032), fillet([[-0.0068, -0.0052], [0.0055, -0.0062], [0.0068, 0.0052], [-0.0055, 0.0062]], 0.0022, 3), 0.0032, SOFT, { bevel: 0.0008 }); if (r == null) t.bezel(on(k, 0, 0, 0.0036), rrect(0.0052, 0.0062, 0.0006, 1), 0.0009, 0.0003, KNOB, { lip: 0.0002, bevel: 0.0001 }); else t.plate(on(k, 0, 0, 0.0035, 0, 0, r), [[-0.0022, -0.0015], [0.0022, -0.0015], [0, 0.0021]], 0.0002, KNOB, { bevel: 0.00005 }); }
    t.plate(on(Q(0.0262, -0.004), 0, 0, 0.006, -0.35), fillet([[-0.0035, -0.006], [0.0035, -0.006], [0.0048, 0.006], [-0.0048, 0.006]], 0.0015, 2), 0.009, DARK, { bevel: 0.001 }); // the tab on its far edge, the slide for the blinkers and the horn on the near one
    t.key(Q(-0.0212, 0.004), 0.018, 0.0072, { out: 0.0044, slot: DARK, mark: KNOB }); t.plate(on(Q(-0.0212, -0.0155), 0, 0, 0.003), disc(0.0046, 14), 0.003, RUBBER, { bevel: 0.0008 });
    // the cable of the clutch: a knurled bright wheel, then a black line over to the other side in front of the lock
    t.turn(Y(0.151), [[0.0112, 0], [0.015, 0.0006], [0.015, 0.0074], [0.0112, 0.008]], METAL, { seg: 18 }); { const A = at(0.012, 0.156, -0.037), D = V(0.42, 0.26, -0.87).normalize(), C = new THREE.Matrix4().makeTranslation(...A).multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), D))); t.turn(C, [[0.0001, -0.014], [0.0058, -0.014], [0.0058, 0.0], [0.0098, 0.0006], [0.0098, 0.0082], [0.0062, 0.009], [0.0058, 0.02], [0.0036, 0.021]], METAL, { seg: 18 }); for (let k = 0; k < 9; k++) t.plate(on(C, Math.cos((k / 9) * 2 * PI) * 0.0099, Math.sin((k / 9) * 2 * PI) * 0.0099, 0.0044, 0, 0, (k / 9) * 2 * PI + PI / 2), rrect(0.0016, 0.0074, 0.0004, 1), 0.001, DARK, { bevel: 0.0002 });
      const e = V(...A).addScaledVector(D, 0.021).toArray(); t.tube([[...e, 0.0032, 0.0032], [-0.125, 0.002, -0.106, 0.0032, 0.0032], [-0.085, -0.004, -0.126, 0.0032, 0.0032], [-0.03, -0.026, -0.13, 0.0032, 0.0032], [0.03, -0.05, -0.118, 0.0032, 0.0032], [0.07, -0.12, -0.08, 0.0032, 0.0032]], RUBBER, 20, 7); }
  } else {
    t.plate(F, fillet([[-0.0245, -0.013], [-0.016, -0.0215], [0.016, -0.0215], [0.0245, -0.013], [0.0245, 0.0135], [0.017, 0.021], [-0.017, 0.021], [-0.0245, 0.0135]], 0.005, 3), 0.044, SOFT, { bevel: 0.0038 });
    { const k = Q(0.0058, 0.001); t.face(k, rrect(0.0225, 0.0238, 0.0026, 2), RUBBER); for (const y of [1, -1]) t.plate(on(k, 0, y * 0.0056, 0.0038, -y * 0.2), rrect(0.0206, 0.0112, 0.0018, 2), 0.0048, HOT, { bevel: 0.0009 }); t.bezel(on(k, 0, -0.0062, 0.0044, 0.2), disc(0.0026, 12), 0.0006, 0.0002, KNOB, { lip: 0.0001, bevel: 0.0001 }); t.plate(on(k, 0, 0.0062, 0.0046, -0.2), rrect(0.0011, 0.0046, 0.0003, 1), 0.0002, KNOB, { bevel: 0.0001 }); } // the red one, a dip in its middle
    t.key(Q(-0.0168, 0.001), 0.0195, 0.0098, { out: 0.0034, slot: DARK, mark: KNOB });
    // the pump of the front brake, black and square, its hose, and the pot: a black lid over amber glass, on a stay of its own
    t.sweep([at(0.01, 0.12, -0.05), at(0.013, 0.146, -0.064), at(0.015, 0.17, -0.078)].map((p) => [...p, 1]), fillet([[-0.0105, -0.0095], [0.0105, -0.0095], [0.0105, 0.0095], [-0.0105, 0.0095]], 0.004, 3), DARK, { n: 8, up: up.toArray(), cap: 0.0025 }); t.turn(on(M, 0.0265, 0.146, -0.064, 0, PI / 2), [[0.0052, -0.004], [0.0052, 0.004], [0.0036, 0.0046], [0.0001, 0.0046]], GOLD, { seg: 6, hard: 20 });
    tube([[0.015, 0.168, -0.077, 0.0062], [0.0155, 0.178, -0.083, 0.0062], [0.0155, 0.181, -0.085, 0.004]], METAL, 4, 10); t.tube([[...at(0.0155, 0.18, -0.084), 0.0036, 0.0036], [0.098, 0.004, -0.1, 0.0036, 0.0036], [0.072, -0.03, -0.1, 0.0036, 0.0036], [0.06, -0.13, -0.09, 0.0036, 0.0036]], RUBBER, 16, 7);
    const R = rel(0.13, 0.9585, -0.4715), pot = mat4(R[0], R[1], R[2], -PI / 2 + 0.1); t.turn(pot, [[0.0001, 0], [0.015, 0], [0.0178, 0.0022], [0.0188, 0.006, CUP], [0.0195, 0.0265, CUP], [0.0195, 0.0268, DARK], [0.0228, 0.0275, DARK], [0.0228, 0.043, DARK], [0.0215, 0.046, DARK], [0.0165, 0.0468, DARK], [0.016, 0.0458, DARK], [0.0001, 0.0458, DARK]], DARK, { seg: 32 });
    for (let k = 0; k < 12; k++) { const a = (k / 12) * 2 * PI; t.plate(on(pot, Math.cos(a) * 0.0229, Math.sin(a) * 0.0229, 0.0352, PI / 2, 0, 0).multiply(mat4(0, 0, 0, 0, a + PI / 2)), rrect(0.0024, 0.013, 0.0006, 1), 0.001, DARK, { bevel: 0.0002 }); } t.plate(on(pot, 0, 0, 0.0464), rrect(0.02, 0.0044, 0.0018, 2), 0.001, DARK, { bevel: 0.0004 });
    t.sweep([[R[0] + 0.002, R[1] + 0.012, R[2] + 0.02], [R[0] + 0.012, R[1] - 0.004, R[2] + 0.022], at(0.017, 0.142, -0.014)].map((p) => [...p, 1]), rrect(0.012, 0.0036, 0.0012, 2), DARK, { n: 7, up: [0, 0, 1] }); t.tube([[R[0], R[1] + 0.001, R[2], 0.0048, 0.0048], [R[0] + 0.004, R[1] - 0.014, R[2] - 0.004, 0.0046, 0.0046], [...at(0.018, 0.152, -0.066), 0.0046, 0.0046]], RUBBER, 7, 8);
  }
  tube([[-0.012, 0.112, 0.004, 0.0046], [-0.016, 0.152, -0.008, 0.0042], [-0.022, 0.19, -0.016, 0.004]], RUBBER, 8, 7); // the loom, down past the leg
  const E = V(s * 0.41, 0.93, 0.02); return { wrist: glove(t, M, E.clone().sub(V(...PIV))), elbow: E };
}

// ---------------------------------------------------------------- what stands still
// the glass of a mirror, seen from the saddle: [x, y] of the right one, and how far back each point of it lies
const EYE = [[0.268, 1.033], [0.289, 1.071], [0.384, 1.0795], [0.404, 1.055], [0.392, 1.0], [0.352, 0.987]], eyeZ = (x, y) => -0.578 + (x - 0.335) * 0.11 + (y - 1.035) * 0.19;
// the display: cut corners, more of them gone below
const GLASS = [[-0.069, -0.052], [0.069, -0.052], [0.088, -0.027], [0.088, 0.037], [0.077, 0.052], [-0.077, 0.052], [-0.088, 0.037], [-0.088, -0.027]], TILT = -0.507, DASH = [0, 0.953, -0.5455];

function* build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.4, 0.45]), t = new Parts([0, 0.35, 0.5]), scr = panels(), mir = panels(), wrists = [], elbows = [], inStem = mat4(0, 0, 0, RAKE).invert();
  yield; yoke(w);
  for (const s of [1, -1]) { yield; const o = bar(t, s); wrists.push(o.wrist.applyMatrix4(inStem)); elbows.push(o.elbow); } const base = w.i.length; w.join(t, inStem); for (const q of wrists) q.glove = q.glove.map((i) => i + base);

  yield;
  // ---- the display, its frame, the stepped hood over it, and the two arms that hold it
  { const G = mat4(...DASH, TILT), o = fillet(GLASS, 0.0035, 3), v = V(), st = scr.p.length / 3; for (const [x, y] of [[0, 0], ...o]) { v.set(x, y, 0.0002).applyMatrix4(G); scr.p.push(v.x, v.y, v.z); scr.u.push((x + 0.088) / 0.176, (y + 0.052) / 0.104); } for (let i = 0; i < o.length; i++) scr.i.push(st, st + 1 + i, st + 1 + ((i + 1) % o.length));
    m.plate(on(G, 0, 0, -0.0006), o, 0.004, GLOSS, { bevel: 0.0004 }); m.bezel(on(G, 0, 0, 0.0016), inset(o, -0.0034), 0.0036, 0.024, SOFT, { lip: 0.002, bevel: 0.0009 }); m.plate(on(G, 0, 0, -0.018), inset(o, 0.006), 0.012, RUBBER, { bevel: 0.003 });
    const hood = fillet([[-0.0945, -0.012], [-0.0945, 0.04], [-0.082, 0.0585], [-0.06, 0.0625], [-0.049, 0.0735], [0.049, 0.0735], [0.06, 0.0625], [0.082, 0.0585], [0.0945, 0.04], [0.0945, -0.012]], 0.003, 2, false), n = hood.length, W = (k) => ss(0, 0.12, k) * ss(1, 0.88, k), row = (z, g, f = 0) => hood.map(([x, y], i) => { const k = i / (n - 1); return [x * (1 - g / 0.09), y - g, z + f * W(k)]; });
    m.loft([row(-0.036, 0), row(0.004, 0, 0.016), row(0.0052, 0.0008, 0.0165), row(0.0052, 0.0026, 0.0165), row(0.004, 0.0034, 0.0155), row(-0.036, 0.0036)], SOFT, { M: G, hard: 30 });
    for (const s of [1, -1]) { m.sweep([[s * 0.088, 0.962, -0.562], [s * 0.112, 0.972, -0.572], [s * 0.142, 0.982, -0.585]].map((p) => [...p, 1]), rrect(0.016, 0.005, 0.0015, 2), SOFT, { n: 6, up: [0, 0, 1] }); m.turn(mat4(s * 0.116, 0.974, -0.569, -0.35, s * 0.2), [[0.0085, -0.004], [0.0085, 0.0014], [0.007, 0.003], [0.0001, 0.0036]], SOFT, { seg: 18 }); }
    m.tube([[0.03, 0.925, -0.565, 0.006, 0.006], [0.05, 0.895, -0.57, 0.0055, 0.0055], [0.06, 0.84, -0.57, 0.0055, 0.0055]], RUBBER, 8, 7); }

  yield;
  // ---- the mirrors: a flat six cornered shell on a thin blade that comes out of the cowl ahead of the screen
  for (const s of [1, -1]) {
    let o = fillet(EYE.slice().reverse(), 0.009, 4); const cx = 0.338, cy = 1.034, X = (x, y, d) => [s * x, y, eyeZ(x, y) - d]; if (s < 0) o = o.slice().reverse();
    const ring = (k, d, dx = 0, dy = 0) => o.map(([x, y]) => X(cx + (x - cx) * k + dx, cy + (y - cy) * k + dy, d));
    m.loft([ring(0.955, 0.0035), ring(0.958, 0.0), ring(0.985, -0.0022), ring(1.03, -0.0022), ring(1.058, 0.002), ring(1.062, 0.014), ring(1.0, 0.04, 0, -0.002), ring(0.8, 0.072, 0, -0.005), ring(0.48, 0.1, -0.002, -0.01), ring(0.02, 0.112, -0.004, -0.014)], (i) => SOFT, { loop: true, hard: 70 });
    { const st = mir.p.length / 3, mid = s > 0 ? 0.76 : 0.24, put = (x, y) => { mir.p.push(...X(x, y, 0.0028)); mir.u.push(mid + (s * (x - cx)) * 2.9, 0.5 + (y - cy) * 8.4); }; put(cx, cy); for (const [x, y] of o) put(cx + (x - cx) * 0.96, cy + (y - cy) * 0.96); for (let i = 0; i < o.length; i++) mir.i.push(st, st + 1 + i, st + 1 + ((i + 1) % o.length)); }
    m.sweep([[s * 0.15, 0.888, -0.7, 1.5, 1.2], [s * 0.19, 0.93, -0.682, 1.15, 1], [s * 0.24, 0.972, -0.662, 1, 1], [s * 0.284, 1.0, -0.644, 1.05, 1.1], [s * 0.318, 1.016, -0.634, 1.3, 1.5]], fillet([[-0.0125, -0.0022], [0.011, -0.0046], [0.0125, 0], [0.011, 0.0046], [-0.0125, 0.0022]], 0.002, 2), SOFT, { n: 16, up: [0, 0, 1] });
  }
  yield;
  const knees = {}; for (const s of [1, -1]) { const a = m.i.length; m.tube([[0.12, 0.93, 0.45, 0.1, 0.1], [0.21, 0.865, 0.2, 0.085, 0.09], [0.258, 0.79, 0.045, 0.066, 0.07], [0.238, 0.61, 0.19, 0.06, 0.06]].map(([x, ...r]) => [s * x, ...r]), SLEEVE, 14, 12); knees[s] = [a, m.i.length]; } // the rider's knees

  const shield = pane((u, v) => { const [x, y, z] = screenAt(u, v); return [x, y + stand(z), z]; }, (u, v) => [(u * 2 - 1) * 0.16, v * 0.3], 33, 11); { const q = shield.attributes.uv.array; for (let i = 0; i < q.length; i += 2) { q[i] = 0.03 + q[i] * 0.94; q[i + 1] = 0.04 + q[i + 1] * 0.93; } }
  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 }); yield;
  const shell = m.build(); yield;
  return { shell, wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, knees, glass: [shield], smoke: 0.25, wipers: null, dash: [0, 0.975, -0.52], pivot: PIV, rake: RAKE, arm: 0.041, sleeve: sleeve(), slope: 0.3 };
}

// ---------------------------------------------------------------- the display: 1024 by 605. The picture in the middle, the warning lamps in the black on either side of it
const W = 1024, H = 605, X0 = 150, X1 = 874, Y0 = 40, Y1 = 556, RED = 13 / 13.6; // the red starts at 13,000
const DAY = { paper: '#a3a9ae', ink: '#07090c', grey: '#343b45', dim: '#868d94', band: '#4b6379', tile: '#8b9299' }, NIGHT = { paper: '#0b0e13', ink: '#f3f5f7', grey: '#98a3b3', dim: '#262c36', band: '#6f8cab', tile: '#1b212b' };
/** the revs run up the left side, round a corner and along the top: k 0..1 -> [x, y, how it runs] */
const way = (k) => { const A = [196, 372], B = [286, 178], C = [846, 178], l0 = Math.hypot(B[0] - A[0], B[1] - A[1]), l1 = C[0] - B[0], q = k * (l0 + l1); if (q < l0) { const f = q / l0; return [mix(A[0], B[0], f), mix(A[1], B[1], f)]; } return [B[0] + q - l0, B[1]]; };
function face({ g, T, hot, clamp }, d) {
  g.save(); g.scale(CW / W, CH / H); const now = hot(d), P = U.uDay.value > 0.5 ? DAY : NIGHT, poly = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, slant = (x, y, w, h, c, k = 0.42) => poly([[x + h * k, y], [x + w + h * k, y], [x + w, y + h], [x, y + h]], c);
  box(0, 0, W, H, '#04060a'); box(X0, Y0, X1 - X0, Y1 - Y0, P.paper);
  // the band of the revs, as thick as it is quick
  const strip = (a, b, c) => { const n = Math.max(2, Math.ceil((b - a) * 40)), up = [], lo = []; for (let i = 0; i <= n; i++) { const k = mix(a, b, i / n), [x, y] = way(k), w = 26 + 34 * k, side = clamp((k - 0.2) / 0.12, 0, 1); up.push([x - w * (1 - side) * 0.9, y - w * side - 10 * (1 - side)]); lo.unshift([x, y]); } poly([...up, ...lo], c); };
  strip(0, 1, P.dim); strip(RED, 1, '#e5202b'); strip(0, clamp(d.rpm, 0.01, 1), now || (d.rpm > RED ? '#e5202b' : P.band)); g.lineWidth = 5; g.strokeStyle = P.ink; g.beginPath(); for (let i = 0; i <= 30; i++) { const [x, y] = way(i / 30); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  for (let i = 2; i <= 13; i++) { const [x, y] = way(i / 13.6), low = i < 4; box(x - 2, y - (low ? 4 : 44), low ? 18 : 4, low ? 5 : 44, P.ink); if (i % 2 === 0 || i === 13) T(String(i), low ? x + 34 : x, low ? y + 2 : y - 66, 42, i > 12 ? '#e5202b' : P.ink, 'center', 700); }
  T(String(d.speed), 640, 288, 190, P.ink, 'right'); T(d.unit, 634, 392, 48, P.grey, 'right', 600); T('x1000', 304, 206, 26, P.grey, 'left', 600);
  slant(664, 214, 176, 206, now || '#d9202a', 0.2); T(String(d.gear), 772, 322, 200, '#fff');
  // below: two tiles on each side of the lock, which stands in front of the middle
  const tile = (x, y, w, name, k, c) => { slant(x, y, w, 52, P.tile, 0.2); g.save(); g.beginPath(); g.rect(x, y - 2, 12 + w * clamp(k, 0, 1), 56); g.clip(); slant(x, y, w, 52, c, 0.2); g.restore(); T(name, x + w / 2 + 5, y + 28, 42, P.ink, 'center', 700); };
  tile(162, 432, 214, 'NITROUS', d.nos, d.nosOn ? '#ffffff' : '#49a9f2'); tile(162, 494, 150, 'TYRES', d.tyre, d.tyre > 0.85 ? '#ff5a4e' : '#7fce78'); tile(642, 432, 214, `LEAN ${degrees(d)}\u00b0`, Math.abs(d.lean || 0) / 1.1, d.line); T(clockTime(), 852, 522, 46, P.ink, 'right', 700);
  // a slanted flag at the top: what the right hand is doing
  slant(404, Y0, 214, 46, d.brake > 0.05 ? '#e5202b' : d.throttle > 0.05 ? '#d9202a' : P.grey, -0.4); T(d.brake > 0.05 ? 'BRAKE' : d.throttle > 0.05 ? 'DRIVE' : 'COAST', 503, 65, 38, '#fff', 'center', 700);
  // the hand, thin, in the corner above: how far the throttle is open, or the brake
  { const b = d.brake > 0.05; box(168, 58, 150, 16, P.tile); box(168, 58, 150 * clamp(b ? d.brake : d.throttle, 0, 1), 16, b ? '#e5202b' : P.band); }
  // the lamps in the glass: dark until there is something to say
  const lamp = (x, y, on, c, f) => { g.strokeStyle = g.fillStyle = on ? c : '#161b24'; g.lineWidth = 6; g.beginPath(); f(x, y); g.stroke(); }, ringed = (x, y) => { g.arc(x, y, 24, 0, 7); };
  lamp(76, 200, d.brake > 0.6, '#ff9d1c', (x, y) => { ringed(x, y); g.moveTo(x, y - 12); g.lineTo(x, y + 3); g.moveTo(x, y + 10); g.lineTo(x, y + 13); }); lamp(76, 330, d.tyre > 0.85, '#ff9d1c', (x, y) => { g.arc(x, y - 4, 22, 2.2, 7.2); g.moveTo(x - 20, y + 24); g.lineTo(x + 20, y + 24); });
  lamp(948, 160, !!now, '#ff3a30', (x, y) => { g.moveTo(x, y - 26); g.lineTo(x + 26, y + 20); g.lineTo(x - 26, y + 20); g.closePath(); }); lamp(948, 270, true, '#28d07a', (x, y) => { g.arc(x + 4, y, 20, -1.57, 1.57); g.closePath(); for (const k of [-12, 0, 12]) { g.moveTo(x - 8, y + k); g.lineTo(x - 28, y + k + 5); } }); lamp(948, 380, d.nosOn, '#49a9f2', (x, y) => { g.moveTo(x, y - 28); g.quadraticCurveTo(x + 26, y + 4, x, y + 26); g.quadraticCurveTo(x - 26, y + 4, x, y - 28); });
  if (now) box(452, 8, 120, 20, now); g.restore();
}

const look = (p, D) => { const l = LOOK(p, D); return { ...l, slots: { ...l.slots, [SOFT]: ['#1b1c20', 0.3, 0.52, FEEL.PLAIN], [METAL]: ['#a3a7ad', 0.95, 0.27, FEEL.BRUSHED], [GOLD]: ['#c08a2e', 1, 0.22, FEEL.PLAIN], [DARK]: ['#15161a', 0.55, 0.34, FEEL.PLAIN], [CUP]: ['#a9660f', 0.6, 0.16, FEEL.PLAIN] } }; };
export default { look, build, face };
