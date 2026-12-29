// DIVA 4 from the saddle. A pale cast yoke, arched and cut into flat faces, with a bright ring of holes on the stem; caps in gold, silver and blue with a cable out of each; the lock ahead of it to the left;
// a steering damper lying across behind it; clocks in a silver frame that is a blunt point on the left and square on the right, with a row of lamps along its brow; black levers, a clear pot on either side,
// mirrors like petals in the paint. Everything stands where it was measured (tools/review/FIGURES.md), in metres. The tank, the frame and the cowl are the bike's own (render/bikes/).
// What turns with the bars is drawn round `PIV`; the hands, the leathers and the gloves are everybody's (grips.js).
import { THREE, Parts, S, FEEL, CW, CH, mat4, on, lin, curve, mix, ss, fillet, rrect, disc, inset, spline, pane, panels, panelGeo } from './kit.js';
import { sleeve, glove, LOOK } from './grips.js';
import { clockTime, degrees } from './saddle.js';
import { U } from '../lib.js';

const { SOFT, CARPET: CUP, GLOSS, METAL, CARBON: CAST, BODY, SLEEVE, KNOB, RUBBER, HOT, SKIN, DARK, A: BLUE, B: GOLD } = S, V = (...a) => new THREE.Vector3(...a), { PI, cos, sin } = Math;
const PIV = [0, 0.915, -0.4176], RAKE = 0.4102, FX = 0.105, FY = 0.034; // the stem at the yoke, 23.5 degrees, and the legs beside it and ahead of it
const flat = (x, y, z) => mat4(x, z, -y, 0, 0, 0).multiply(mat4(0, 0, 0, -PI / 2)); // what lies on the yoke: x to the right, y forward, z up
const YOKE = flat(0, 0, 0), SQ = (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]];

// ---------------------------------------------------------------- the yoke, in the stem's own axes
function yoke(w) {
  // one arched casting: a flat table in the middle, a slope on either side of it, then the eye round the leg. [x at the back edge, x at the front edge, back, front, height]
  const st = [[0.128, 0.132, 0.014, 0.05, -0.009], [0.112, 0.118, 0.002, 0.066, -0.0085], [0.086, 0.09, -0.0035, 0.066, -0.0075], [0.066, 0.075, -0.012, 0.061, -0.0062], [0.029, 0.051, -0.033, 0.0555, 0.007], [0.012, 0.02, -0.037, 0.054, 0.0072]], all = [...st, ...st.slice().reverse().map(([a, b, ...r]) => [-a, -b, ...r])];
  w.loft(all.map(([a, b, y0, y1, h], i) => { const t = -0.026 + 0.008 * (i > 2 && i < 9); return [[a, y0, t], [a, y0, h - 0.007], [mix(a, b, 0.08), y0 + 0.0065, h], [mix(a, b, 0.9), y1 - 0.0085, h], [b, y1, h - 0.0075], [b, y1, t]]; }), CAST, { M: YOKE, hard: 14 });
  for (const s of [1, -1]) { // the two ends of the casting, and the eyes
    w.turn(on(YOKE, s * FX, FY, 0), [[0.0305, -0.027], [0.0362, -0.0262], [0.0368, -0.025], [0.0368, -0.0105], [0.0352, -0.0082], [0.0308, -0.0074]], CAST, { seg: 30 });
    w.plate(mat4(s * 0.134, -0.017, -0.012, 0, s * 0.9, 0), rrect(0.02, 0.017, 0.003, 2), 0.016, CAST, { bevel: 0.0012 }); w.bolt(mat4(s * 0.1345, -0.017, -0.0115, 0, s * 0.9), 0.0042, DARK); // where it is pinched
    // the leg and its cap: gold, a silver plate with holes, a blue hexagon, the boot of the cable
    const C = on(YOKE, s * FX, FY, -0.0075); w.cyl(s * FX, -0.125, -FY, 0.0262, 0.0262, 0.2, GOLD, 'y', 30, false);
    w.turn(C, [[0.0312, 0, DARK], [0.0308, 0.0008, GOLD], [0.0312, 0.0012], [0.0312, 0.0052], [0.0304, 0.006], [0.0296, 0.006, DARK], [0.0296, 0.0068, METAL], [0.0302, 0.0074, METAL], [0.0302, 0.0118, METAL], [0.0292, 0.0128, METAL], [0.0212, 0.0128, METAL], [0.0206, 0.012, DARK], [0.019, 0.012, DARK]], GOLD, { seg: 30 });
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * PI + 0.2; w.turn(on(C, cos(a) * 0.0253, sin(a) * 0.0253, 0.0129), [[0.0014, 0], [0.0012, 0.0001], [0.0001, 0.0001]], DARK, { seg: 7 }); }
    w.turn(C, [[0.0206, 0.012], [0.0206, 0.0205], [0.0192, 0.0222], [0.0142, 0.0222], [0.0136, 0.0214, RUBBER], [0.0001, 0.0214, RUBBER]], BLUE, { seg: 6, hard: 20 }); w.turn(C, [[0.0192, 0.0222], [0.0146, 0.0232], [0.0136, 0.0228], [0.0132, 0.0214]], BLUE, { seg: 24 });
    const X = s * FX, way = spline([[X, 0.012, -FY], [X, 0.034, -FY], [X - s * 0.001, 0.05, -FY - 0.006], [X - s * 0.004, 0.056, -FY - 0.024], [X - s * 0.008, 0.044, -FY - 0.048], [X - s * 0.014, 0.012, -FY - 0.062], [X - s * 0.03, -0.045, -FY - 0.06]]);
    w.tube(lin(0, 0.34, 18).map((t, i) => { const p = way(t), r = t < 0.12 ? 0.0118 : mix(0.0092, 0.0062, ss(0.12, 0.3, t)) + (i % 2 ? 0.0008 : -0.0003); return [...p, r, r]; }), RUBBER, 17, 8); w.tube(lin(0.33, 1, 12).map((t) => [...way(t), 0.0034, 0.0034]), RUBBER, 14, 7);
    // the clamp of the bar round the leg, bright, two bolts in it
    w.turn(on(YOKE, s * FX, FY, -0.08), [[0.0262, 0], [0.0352, 0.0012], [0.0364, 0.0026], [0.0364, 0.0238], [0.0352, 0.0252], [0.0262, 0.026]], CAST, { seg: 26 }); w.plate(mat4(s * (FX - 0.012), -0.067, 0.0065, 0, -s * 0.15, 0), rrect(0.032, 0.023, 0.004, 3), 0.014, CAST, { bevel: 0.0012 }); for (const y of [-0.0725, -0.0615]) w.bolt(mat4(s * (FX - 0.014), y, 0.0068, 0, -s * 0.15), 0.0032, DARK);
  }
  // the ring on the stem: ten holes, a hub, a dark cut across it that runs on to the back edge, where the casting is pinched
  { const N = on(YOKE, 0, 0, 0.0073); w.turn(N, [[0.0248, 0, DARK], [0.0246, 0.0004, DARK], [0.0232, 0.0008, METAL], [0.0228, 0.0022], [0.0218, 0.0028], [0.0106, 0.0028], [0.01, 0.0022, DARK], [0.0096, 0.0016, CAST], [0.0001, 0.0016, CAST]], METAL, { seg: 32 });
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * PI + 0.31; w.turn(on(N, cos(a) * 0.0163, sin(a) * 0.0163, 0.0029), [[0.0024, 0], [0.0021, 0.0001], [0.0001, 0.0001]], DARK, { seg: 7 }); }
    w.plate(on(N, 0, 0, 0.0032, 0, 0, 0.72), rrect(0.0445, 0.0017, 0.0006, 1), 0.0014, DARK, { bevel: 0.0001 }); w.plate(on(YOKE, 0, -0.0305, 0.0075), rrect(0.0016, 0.013, 0.0004, 1), 0.0008, DARK, { bevel: 0.0001 }); w.plate(mat4(0, -0.0085, 0.0375), rrect(0.0016, 0.021, 0.0004, 1), 0.0008, DARK, { bevel: 0.0001 }); }
  // a tongue ahead, low down, that carries the lock, turned a little to the rider
  { w.plate(on(YOKE, 0, 0, -0.034), fillet([[-0.075, 0.05], [-0.086, 0.085], [-0.066, 0.112], [-0.036, 0.108], [-0.016, 0.084], [0.03, 0.074], [0.04, 0.05]], 0.012, 4).reverse(), 0.014, CAST, { bevel: 0.002 });
    const L = on(YOKE, -0.053, 0.083, -0.034, 0.12); w.turn(L, [[0.029, 0], [0.0284, 0.014], [0.0274, 0.0245], [0.0258, 0.0272], [0.0232, 0.028], [0.0122, 0.028, DARK], [0.0116, 0.0292], [0.0085, 0.0296], [0.008, 0.0288, METAL], [0.0001, 0.0288, METAL]], SOFT, { seg: 28 });
    for (const [a, l] of [[-2.5, 0.004], [-1.9, 0.0025], [-1.3, 0.004], [-0.65, 0.0025], [0, 0.0055], [0.65, 0.0025], [1.3, 0.004]]) w.plate(on(L, sin(a) * 0.0182, cos(a) * 0.0182, 0.0283, 0, 0, -a), rrect(0.0012, l, 0.0004, 1), 0.0003, KNOB, { bevel: 0.0001 });
    w.plate(on(L, 0.002, 0, 0.0392, 0, PI / 2, 0), fillet([[-0.01, -0.0085], [0.008, -0.0102], [0.0118, 0.003], [0.007, 0.0106], [-0.01, 0.0072]], 0.0032, 3), 0.0044, RUBBER, { bevel: 0.0009 }); }
  // the damper's body, clamped to the middle of the yoke; its rod is held by the frame (build)
  { const D = mat4(0, 0.014, 0.066, 0, PI / 2); w.turn(on(D, 0, 0, -0.082), [[0.0042, 0, DARK], [0.0105, 0, DARK], [0.0118, 0.0012, DARK], [0.0118, 0.028, DARK], [0.0108, 0.0292, DARK], [0.0104, 0.0296], [0.0104, 0.034], [0.0118, 0.035], [0.0118, 0.152], [0.0108, 0.1532], [0.0092, 0.1536, GOLD], [0.0092, 0.158, GOLD], [0.0042, 0.1586, DARK]], METAL, { seg: 20 });
    w.turn(on(D, 0, 0, 0.004), [[0.012, -0.0095], [0.0148, -0.0088], [0.0148, 0.0088], [0.012, 0.0095]], CAST, { seg: 18 }); w.sweep([[0.004, -0.003, 0.034, 1], [0.004, 0.003, 0.045, 0.9], [0.004, 0.011, 0.056, 0.9]], rrect(0.018, 0.012, 0.003, 2), CAST, { n: 6 }); w.bolt(on(YOKE, 0.004, -0.066, 0.0288), 0.0045, DARK);
    w.sweep([[-0.066, 0.018, 0.057, 1], [-0.078, 0.022, 0.05, 1], [-0.094, 0.004, 0.026, 1], [-0.1, -0.024, 0.014, 1]], disc(0.0038, 8), RUBBER, { n: 12, up: [0, 0, 1] }); } // the wire of its valve
}

// ---------------------------------------------------------------- one end of the bars, in the bike's axes, counted from the stem
function bar(t, s) {
  const inw = V(-s * 0.835, 0.196, -0.514).normalize(), up = V(0, 1, 0.24); up.addScaledVector(inw, -up.dot(inw)).normalize(); const z = V().crossVectors(up, inw).multiplyScalar(s > 0 ? 1 : -1), M = new THREE.Matrix4().makeBasis(up, inw, z).setPosition(s * 0.3, -0.089, 0.0576); // x up, y in along the bar, z to the rider
  const at = (x, y, q) => V(x, y, q).applyMatrix4(M).toArray(), Y = (y) => on(M, 0, y, 0, -PI / 2);
  // a black cone at the end, a rubber with a band of small teeth, a flange, the bare tube on to the clamp
  t.turn(Y(-0.082), [[0.0001, 0], [0.0086, 0], [0.0102, 0.0014], [0.0158, 0.027], [0.0158, 0.031], [0.0142, 0.0318]], SOFT, { seg: 22 }); t.turn(Y(-0.05), [[0.0142, 0], [0.0172, 0.0006], [0.0172, 0.003], [0.0158, 0.0038], [0.0156, 0.119], [0.0176, 0.1205], [0.0232, 0.1216], [0.0232, 0.1246], [0.0212, 0.126], [0.0112, 0.126]], SKIN, { seg: 24 });
  for (let k = 0; k < 9; k++) for (const a of [0.55, 1.25]) t.plate(on(on(M, 0, -0.04 + k * 0.0128, 0, 0, PI / 2 - a), 0, 0, 0.0162, 0, 0, PI / 4), SQ(0.0018, 0.0018), 0.0011, RUBBER, { bevel: 0.0004 });
  t.turn(Y(0.077), [[0.0111, 0], [0.0111, 0.125]], METAL, { seg: 18 });
  // the lever: a flat black finger, curved, with a small ball
  const B = [s * 0.366, -0.117, -0.0144], P = at(0.009, 0.132, -0.046), q = (k, a, b, c) => [mix(P[0], B[0], k) + a * s, mix(P[1], B[1], k) + b, mix(P[2], B[2], k) + c], L = [[...P, 1.2, 1.1], [...q(0.12, 0, 0.001, -0.014), 1.35, 1.15], [...q(0.32, 0, 0.001, -0.024), 1.1, 1], [...q(0.6, 0, -0.001, -0.021), 0.95, 0.9], [...q(0.86, 0, -0.001, -0.008), 0.8, 0.8], [...B, 0.7, 0.75]];
  t.sweep(L, fillet([[-0.0078, -0.0032], [0.0078, -0.0032], [0.0078, 0.0032], [-0.0078, 0.0032]], 0.0022, 2), DARK, { n: 15, up: up.toArray() }); t.ball(...B, 0.0082, 0.0082, 0.0082, DARK, 10, 7);
  t.turn(on(M, 0.009, 0.128, -0.046, 0, PI / 2), [[0.0085, -0.0095], [0.0085, 0.0095], [0.0074, 0.0106], [0.0042, 0.0106], [0.0038, 0.0092], [0.0001, 0.0092]], METAL, { seg: 16 }); t.knob(on(M, 0.009, 0.104, -0.056, -PI / 2 + 0.2), 0.0072, 0.006, { side: DARK, cap: DARK, mark: KNOB, seg: 11 });
  // the pump: a bright body beside the bar, two bolts on its perch, and the pot of its own, clear, upright on a stay
  t.turn(Y(0.126), [[0.0112, 0], [0.0168, 0.0006], [0.0176, 0.0018], [0.0176, 0.0192], [0.0168, 0.0204], [0.0112, 0.021]], CAST, { seg: 22 }); t.sweep([at(0.0, 0.137, -0.008), at(0.005, 0.135, -0.027), at(0.009, 0.13, -0.046)].map((p) => [...p, 1]), rrect(0.021, 0.018, 0.004, 1), CAST, { n: 4, up: up.toArray() }); for (const a of [0.0125, -0.0125]) t.bolt(on(M, a, 0.1365, 0.0172), 0.0033, METAL);
  t.sweep([at(0.01, 0.12, -0.052), at(0.013, 0.148, -0.066), at(0.015, 0.176, -0.082)].map((p) => [...p, 1]), fillet([[-0.0102, -0.0092], [0.0102, -0.0092], [0.0102, 0.0092], [-0.0102, 0.0092]], 0.0042, 2), CAST, { n: 4, up: up.toArray(), cap: 0.0025 }); t.turn(on(M, 0.0265, 0.15, -0.067, 0, PI / 2), [[0.0052, -0.004], [0.0052, 0.004], [0.0036, 0.0046], [0.0001, 0.0046]], METAL, { seg: 6, hard: 20 });
  const R = [s * 0.15, -0.002, -0.078], pot = mat4(R[0], R[1], R[2], -PI / 2 + 0.1); t.turn(pot, [[0.0001, 0], [0.017, 0, CUP], [0.0198, 0.0022, CUP], [0.0208, 0.006, CUP], [0.0214, 0.031, CUP], [0.0214, 0.0314, DARK], [0.0246, 0.032, DARK], [0.0246, 0.0425, DARK], [0.0232, 0.045, DARK], [0.0182, 0.0456, DARK], [0.0176, 0.0446, DARK], [0.0001, 0.0446, DARK]], CUP, { seg: 22 });
  for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * PI; t.plate(on(pot, cos(a) * 0.0247, sin(a) * 0.0247, 0.0372, PI / 2, 0, 0).multiply(mat4(0, 0, 0, 0, a + PI / 2)), SQ(0.0012, 0.0042), 0.001, DARK, { bevel: 0.0002 }); }
  t.sweep([[R[0], R[1] - 0.002, R[2] + 0.016], [R[0] + s * 0.012, R[1] - 0.016, R[2] + 0.02], at(0.018, 0.15, -0.052)].map((p) => [...p, 1]), rrect(0.011, 0.0036, 0.0012, 2), DARK, { n: 7, up: [0, 0, 1] }); t.tube([[R[0], R[1] + 0.001, R[2], 0.0048, 0.0048], [R[0] + s * 0.002, R[1] - 0.016, R[2] + 0.002, 0.0044, 0.0044], [...at(0.018, 0.158, -0.07), 0.0044, 0.0044]], RUBBER, 7, 8);
  t.tube([[...at(0.015, 0.174, -0.081), 0.0052, 0.0052], [...at(0.0155, 0.186, -0.088), 0.004, 0.004], [s * 0.1, -0.01, -0.12, 0.0036, 0.0036], [s * 0.07, -0.05, -0.108, 0.0036, 0.0036], [s * 0.055, -0.14, -0.08, 0.0036, 0.0036]], RUBBER, 12, 6);

  // the switches: a box round the bar with its face turned up to the eye. On that face `a` runs away from you, `b` in along the bar
  const K = on(M, 0, 0.1025, 0, 0, 0.72), F = on(K, -0.002, 0, 0.0238), turn = (s * PI) / 2, Q = (a, b, r = 0) => on(F, a, b, 0.0004, 0, 0, turn + r);
  t.plate(F, s < 0 ? fillet([[-0.0255, -0.016], [-0.016, -0.0245], [0.02, -0.0245], [0.029, -0.012], [0.029, 0.013], [0.02, 0.0225], [-0.018, 0.0225], [-0.0255, 0.015]], 0.004, 3) : fillet([[-0.0235, -0.0125], [-0.015, -0.0205], [0.018, -0.0205], [0.026, -0.012], [0.026, 0.013], [0.018, 0.02], [-0.016, 0.02], [-0.0235, 0.0125]], 0.005, 3), 0.045, SOFT, { bevel: 0.0042 });
  if (s < 0) {
    t.turn(Q(0.0155, 0.009), [[0.0088, 0, DARK], [0.0088, 0.0012, DARK], [0.0074, 0.0014], [0.0072, 0.0082], [0.0062, 0.0092], [0.0001, 0.0092]], HOT, { seg: 22 }); // a round red button under the thumb
    t.key(Q(0.0145, -0.0105), 0.0145, 0.0125, { out: 0.0032, slot: DARK }); for (const r of [1, -1]) t.plate(on(Q(0.0145, -0.0105), r * 0.0035, 0, 0.0035, 0, 0, -r * PI / 2), [[-0.0017, -0.0011], [0.0017, -0.0011], [0, 0.0016]], 0.0002, KNOB, { bevel: 0.00005 });
    t.key(Q(-0.0035, 0.003), 0.024, 0.0088, { out: 0.0052, slot: DARK, mark: HOT }); t.plate(on(Q(-0.0175, -0.0065), 0, 0, 0.0035), disc(0.0056, 16), 0.0035, RUBBER, { bevel: 0.0009 }); t.key(Q(-0.0165, 0.0085), 0.0125, 0.0078, { out: 0.0028, slot: DARK, mark: KNOB });
  } else {
    { const k = Q(0.0095, 0); t.face(k, rrect(0.0215, 0.0185, 0.0026, 2), RUBBER); for (const y of [1, -1]) t.plate(on(k, 0, y * 0.0043, 0.0036, -y * 0.22), rrect(0.0196, 0.0086, 0.0018, 2), 0.0046, HOT, { bevel: 0.0009 }); t.plate(on(k, 0, 0.0046, 0.0042, -0.22), rrect(0.001, 0.0038, 0.0003, 1), 0.0002, KNOB, { bevel: 0.0001 }); }
    t.key(Q(-0.0108, 0), 0.0185, 0.0105, { out: 0.0036, slot: DARK, mark: KNOB }); }
  t.tube([[...at(-0.012, 0.114, 0.004), 0.0046, 0.0046], [...at(-0.016, 0.152, -0.01), 0.0042, 0.0042], [...at(-0.026, 0.19, -0.02), 0.004, 0.004]], RUBBER, 8, 7); // the loom, down past the leg
  const E = V(s * 0.41, 0.93, 0.02); return { wrist: glove(t, M, E.clone().sub(V(...PIV))), elbow: E };
}

// ---------------------------------------------------------------- what stands still
// the clocks, seen from the saddle, millimetres from their middle: the silver frame and the glass in it
const FRAME = [[-102, -5], [-98, 10], [-82, 29], [-47, 44], [-3, 51], [45, 55], [77, 55], [94, 45], [103, 21], [103, -24], [95, -41], [80, -47], [-10, -54], [-25, -53], [-82, -36], [-99, -20]].reverse(), GLASS = [[-92, -5], [-88, 6], [-75, 20], [-46, 33], [-8, 40], [42, 44], [62, 44], [71, 37], [75, 14], [75, -33], [70, -38], [-12, -43], [-26, -42], [-78, -26], [-90, -16]].reverse();
const GX = -93, GW = 169, GY = 45, GH = 89, mm = (o) => o.map(([x, y]) => [x / 1000, y / 1000]), DASH = [-0.012, 0.956, -0.57], TILT = -0.5;
const LAMPS = 7, spot = (i) => [20 + (i % 4) * 34, 18 + Math.floor(i / 4) * 34]; // the lamps lie in the corner of the picture that the glass does not show
// the glass of a mirror, the right one: [x, y] in the bike's own metres, and how far back each point of it lies
const EYE = [[0.202, 1.009], [0.217, 1.036], [0.245, 1.054], [0.3, 1.06], [0.345, 1.058], [0.38, 1.043], [0.376, 1.021], [0.346, 0.992], [0.302, 0.967], [0.274, 0.964], [0.232, 0.978], [0.21, 0.993]], MX = 0.291, MY = 1.013, eyeZ = (x, y) => -0.556 + (x - MX) * 0.2 + (y - MY) * 0.16;
/** a point of the screen. u 0..1 from side to side, v 0..1 from its foot to its edge, which is high in the middle, dips, and runs down to the cowl */
const foot = [curve([[0, 0.933], [0.4, 0.947], [0.65, 0.976], [0.88, 1.01], [1, 1.036]]), curve([[0, -0.708], [0.4, -0.672], [0.65, -0.607], [0.88, -0.494], [1, -0.377]])], edge = [curve([[0, 1.1], [0.16, 1.0995], [0.4, 1.094], [0.6, 1.086], [0.88, 1.07], [1, 1.041]]), curve([[0, -0.537], [0.1, -0.535], [0.2, -0.526], [0.4, -0.488], [0.6, -0.451], [0.88, -0.405], [1, -0.372]])], wide = [curve([[0, 0], [0.4, 0.07], [0.65, 0.134], [0.88, 0.182], [1, 0.194]]), curve([[0, 0], [0.4, 0.075], [0.6, 0.114], [0.88, 0.172], [1, 0.191]])];
const screenAt = (u, v) => { const a = u * 2 - 1, k = Math.abs(a), b = v * (1 - v); return [Math.sign(a) * (mix(wide[0](k), wide[1](k), v) + 0.03 * b * k), mix(foot[0](k), edge[0](k), v) + 0.05 * b * (1 - 0.6 * k), mix(foot[1](k), edge[1](k), v) - 0.03 * b * (1 - k)]; };

function* build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.4, 0.45]), t = new Parts([0, 0.35, 0.5]), scr = panels(), mir = panels(), wrists = [], elbows = [], inStem = mat4(0, 0, 0, RAKE).invert();
  yield; yoke(w);
  for (const s of [1, -1]) { yield; const o = bar(t, s); wrists.push(o.wrist.applyMatrix4(inStem)); elbows.push(o.elbow); } const base = w.i.length; w.join(t, inStem); for (const q of wrists) q.glove = q.glove.map((i) => i + base);

  yield;
  // ---- the clocks
  { const G = mat4(...DASH, TILT).scale(V(0.9, 0.9, 0.9)), o = fillet(mm(GLASS), 0.003, 2), v = V(), st = scr.p.length / 3, uv = (x, y) => scr.u.push((x * 1000 - GX) / GW, 1 - (GY - y * 1000) / GH); for (const [x, y] of [[0, 0], ...o]) { v.set(x, y, 0.0002).applyMatrix4(G); scr.p.push(v.x, v.y, v.z); uv(x, y); } for (let i = 0; i < o.length; i++) scr.i.push(st, st + 1 + i, st + 1 + ((i + 1) % o.length));
    m.plate(on(G, 0, 0, -0.0006), o, 0.004, GLOSS, { bevel: 0.0004 });
    // the frame: a broad flat silver face that falls away to the outside, a dark lip round the glass
    const F = fillet(mm(FRAME), 0.004, 2), near = (a) => { let b = null, d = 9; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length], ux = q[0] - p[0], uy = q[1] - p[1], k = Math.max(0, Math.min(1, ((a[0] - p[0]) * ux + (a[1] - p[1]) * uy) / (ux * ux + uy * uy || 1))), x = p[0] + ux * k, y = p[1] + uy * k, e = Math.hypot(a[0] - x, a[1] - y); if (e < d) { d = e; b = [x, y, d]; } } return b; }, N = F.map(near), step = (g, z) => F.map((a, i) => { const [x, y, d] = N[i], k = Math.min(1, g / d); return [x + (a[0] - x) * k, y + (a[1] - y) * k, z]; }), out = (k, z) => F.map(([x, y]) => [x * k, y * k, z]);
    m.loft([step(0, 0.0004), step(0.0018, 0.0026)], RUBBER, { loop: true, M: G }); m.loft([step(0.0018, 0.0026), step(0.0032, 0.0044), step(0.0125, 0.0046), out(0.985, 0.0025), out(1, -0.0025), out(1, -0.017), out(0.965, -0.021)].map((r) => r), CAST, { loop: true, M: G, hard: 24 }); m.plate(on(G, 0, 0, -0.018), F.map(([x, y]) => [x * 0.97, y * 0.97]), 0.02, SOFT, { bevel: 0.004 });
    // the dark brow with its lamps
    const brow = curve([[-88, 23], [-70, 35.5], [-46, 44.5], [-3, 51.5], [42, 55]]), xs = lin(-88, 40, 18), T = (x) => { const a = (brow(Math.min(41, x + 1)) - brow(Math.max(-87.5, x - 1))) / 2, l = Math.hypot(1, a); return [-a / l, 1 / l]; }, rowAt = (g, z) => xs.map((x, i) => { const [a, b] = T(x), e = Math.min(1, i / 2, (17 - i) / 2) ** 0.5; return [(x + a * g * e) / 1000, (brow(x) + b * g * e) / 1000, z]; });
    m.loft([rowAt(-5.4, 0.002), rowAt(-4.9, 0.0062), rowAt(5.2, 0.0062), rowAt(6.6, 0.0045), rowAt(6.8, -0.018)], SOFT, { M: G, hard: 30 });
    for (let i = 0; i < LAMPS; i++) { const x = -78 + i * 16.4, [a, b] = T(x), cx = (x + a * 0.2) / 1000, cy = (brow(x) + b * 0.2) / 1000; m.bezel(on(G, cx, cy, 0.0074), disc(0.0034, 8), 0.0007, 0.001, GLOSS, { lip: 0.0004, bevel: 0.0002 }); const n = scr.p.length / 3, [X, Y] = spot(i); for (const [p, q] of [[0, 0], ...disc(1, 10)]) { v.set(cx + p * 0.0028, cy + q * 0.0028, 0.0076).applyMatrix4(G); scr.p.push(v.x, v.y, v.z); scr.u.push((X + p * 12) / W, 1 - (Y + q * 12) / H); } for (let k = 0; k < 10; k++) scr.i.push(n, n + 1 + k, n + 1 + ((k + 1) % 10)); }
    // the keys on its right shoulder: a dark six sided field, two red strokes in it, a rib between them
    { const k = on(G, 0.0905, 0.006, 0.0052, 0, 0.12); m.plate(k, fillet([[-0.0098, -0.031], [0.0075, -0.028], [0.0118, -0.012], [0.0118, 0.016], [0.0055, 0.03], [-0.0076, 0.031], [-0.0105, 0.014]], 0.002, 2), 0.004, SOFT, { bevel: 0.001 }); m.plate(on(k, -0.001, 0, 0.002), rrect(0.0052, 0.03, 0.0022, 2), 0.003, RUBBER, { bevel: 0.0008 }); for (const s of [1, -1]) { m.plate(on(k, 0.0008, s * 0.0215, 0.0006, 0, 0, s * -0.3), rrect(0.0016, 0.0092, 0.0005, 1), 0.0004, HOT, { bevel: 0.0001 }); m.plate(on(k, -0.0012, s * 0.0195, 0.0006, 0, 0, s * 0.6), rrect(0.0014, 0.005, 0.0005, 1), 0.0004, HOT, { bevel: 0.0001 }); } }
    m.sweep([[0.04, 0.905, -0.572, 1], [0.042, 0.87, -0.585, 1], [0.04, 0.81, -0.605, 1]], rrect(0.016, 0.006, 0.0015, 1), CAST, { n: 3, up: [0, 0, 1] }); m.sweep([[-0.06, 0.908, -0.572, 1], [-0.062, 0.87, -0.585, 1], [-0.06, 0.81, -0.605, 1]], rrect(0.016, 0.006, 0.0015, 1), CAST, { n: 3, up: [0, 0, 1] }); m.tube([[0.02, 0.895, -0.585, 0.007, 0.007], [0.035, 0.855, -0.595, 0.0062, 0.0062], [0.05, 0.8, -0.6, 0.0062, 0.0062]], RUBBER, 8, 7); }

  yield;
  // ---- the rod of the damper and the two red ears of the frame that hold it
  { const p = V(0, 0.014, 0.066).applyMatrix4(mat4(0, 0, 0, RAKE)).add(V(...PIV)); m.cyl(0, p.y, p.z, 0.0041, 0.0041, 0.268, METAL, 'x', 12); for (const s of [1, -1]) { m.turn(mat4(s * 0.134, p.y, p.z, -PI / 2 + 0.3), [[0.0001, -0.0085], [0.0088, -0.0085], [0.0098, -0.007], [0.0098, 0.007], [0.0088, 0.0085], [0.0052, 0.0085], [0.0048, 0.007, DARK], [0.0001, 0.007, DARK]], METAL, { seg: 18 }); m.sweep([[s * 0.134, p.y - 0.008, p.z, 1], [s * 0.133, p.y - 0.03, p.z - 0.002, 1.15], [s * 0.128, p.y - 0.062, p.z - 0.008, 1.3]], rrect(0.016, 0.012, 0.003, 1), HOT, { n: 4, up: [0, 0, 1] }); } }

  yield;
  // ---- the mirrors: a petal in the paint, its tip up and out, on a short neck that grows out of the cowl
  for (const s of [1, -1]) {
    let o = fillet(EYE.slice().reverse(), 0.012, 2); const X = (x, y, d) => [s * x, y, eyeZ(x, y) - d * 0.8]; if (s < 0) o = o.slice().reverse();
    const ring = (k, d, dx = 0, dy = 0) => o.map(([x, y]) => X(MX + (x - MX) * k + dx, MY + (y - MY) * k + dy, d));
    m.loft([ring(0.93, 0.003), ring(0.935, 0.0), ring(0.965, -0.0016)], RUBBER, { loop: true, hard: 70 }); m.loft([ring(0.965, -0.0016), ring(1.02, -0.0028), ring(1.058, 0.001), ring(1.062, 0.014), ring(0.88, 0.054, -0.004, -0.002), ring(0.62, 0.076, -0.012, -0.006), ring(0.3, 0.09, -0.022, -0.01), ring(0.02, 0.094, -0.028, -0.012)], BODY, { loop: true, hard: 70 });
    { const st = mir.p.length / 3, mid = s > 0 ? 0.76 : 0.24, put = (x, y) => { mir.p.push(...X(x, y, 0.0024)); mir.u.push(mid + (s * (x - MX)) * 2.4, 0.5 + (y - MY) * 8.6); }; put(MX, MY); for (const [x, y] of o) put(MX + (x - MX) * 0.94, MY + (y - MY) * 0.94); for (let i = 0; i < o.length; i++) mir.i.push(st, st + 1 + i, st + 1 + ((i + 1) % o.length)); }
    m.sweep([[s * 0.184, 0.922, -0.628, 1.15, 1.1], [s * 0.2, 0.95, -0.622, 0.85, 0.9], [s * 0.226, 0.98, -0.616, 0.8, 0.8], [s * 0.262, 1.0, -0.61, 1, 1]], fillet([[-0.026, -0.004], [0.02, -0.009], [0.026, 0], [0.02, 0.009], [-0.026, 0.004]], 0.004, 2), BODY, { n: 8, up: [0, 0, 1], hard: 60 });
  }
  yield;
  const knees = {}; for (const s of [1, -1]) { const a = m.i.length; m.tube([[0.12, 0.93, 0.45, 0.1, 0.1], [0.215, 0.865, 0.2, 0.085, 0.09], [0.262, 0.79, 0.045, 0.066, 0.07], [0.238, 0.61, 0.19, 0.06, 0.06]].map(([x, ...r]) => [s * x, ...r]), SLEEVE, 10, 10); knees[s] = [a, m.i.length]; } // the rider's knees

  const shield = pane((u, v) => screenAt(u, v), (u, v) => [(u * 2 - 1) * 0.18, v * 0.3], 33, 11); { const q = shield.attributes.uv.array; for (let i = 0; i < q.length; i += 2) { q[i] = 0.03 + q[i] * 0.94; q[i + 1] = 0.04 + q[i + 1] * 0.93; } }
  m.tube(lin(0, 1, 25).map((u) => [...screenAt(u, 1), 0.0017, 0.0024]), GLOSS, 24, 5); // the rounded edge of the screen
  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 }); yield;
  const shell = m.build(); yield;
  return { shell, wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, knees, glass: [shield], smoke: 0.16, wipers: null, dash: [-0.012, 0.975, -0.545], pivot: PIV, rake: RAKE, arm: 0.041, sleeve: sleeve(), slope: 0.3 };
}

// ---------------------------------------------------------------- the display: one plate of liquid crystal. Grey by day, blue light behind it at night; everything on it leans
const W = 1024, H = 540, TOP = 15, RED = 13.5, DAY = { paper: '#aab6be', low: '#97a5ae', ink: '#171c22', dim: '#8b99a3', soft: '#46525c' }, NIGHT = { paper: '#2196f3', low: '#1377da', ink: '#010a1c', dim: '#167cd4', soft: '#0a3f7e' };
const px = ([x, y]) => [((x - GX) / GW) * W, ((GY - y) / GH) * H];
/** the scale runs from the point on the left up along the brow: k 0..1 -> [x, y, the way inwards x, y] */
const SCALE = (() => { const f = spline([[-80, -21], [-84, -9], [-78, 5], [-62, 17], [-38, 27.5], [-6, 34], [26, 37], [57, 38.5]].map(px)), P = lin(0, 1, 241).map(f), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return (k) => { const l = Math.max(0, Math.min(1, k)) * L[240]; let i = 1; while (i < 240 && L[i] < l) i++; const e = (l - L[i - 1]) / (L[i] - L[i - 1]), a = P[i - 1], b = P[i], x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); return [x, y, -dy / d, dx / d]; }; })();
function face({ g, T, hot, clamp }, d) {
  g.save(); g.scale(CW / W, CH / H); const now = hot(d), P = U.uDay.value > 0.5 ? DAY : NIGHT, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, LEAN = 0.2, slant = (s, x, y, size, c, al = 'left', wt = 600) => { g.save(); g.transform(1, 0, -LEAN, 1, x, y); T(s, 0, 0, size, c, al, wt); g.restore(); }, line = (p, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  { const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, P.paper); f.addColorStop(1, P.low); g.fillStyle = f; g.fillRect(0, 0, W, H); } if (now) { g.globalAlpha = 0.45; box(0, 0, W, H, now); g.globalAlpha = 1; }
  // the revs: a comb of short teeth all the way round, dark as far as the engine turns, the last of it for the red
  const n = 75, at = (d.rpm * RED) / TOP; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, [x, y, a, b] = SCALE(k), lit = k < at, red = k > 13 / TOP, l0 = 34, l1 = 34 + 34 + 20 * ss(0.3, 0.9, k); line([[x + a * l0, y + b * l0], [x + a * l1, y + b * l1]], 7.5, lit ? (red ? '#c01018' : P.ink) : red ? (P === DAY ? '#b48a90' : '#5a5fb4') : P.dim); }
  for (let i = 1; i <= TOP; i++) { const [x, y, a, b] = SCALE(i / TOP); line([[x + a * 24, y + b * 24], [x + a * 33, y + b * 33]], 5, P.ink); if (i !== 15) slant(String(i), x + a * 4, y + b * 4 + 2, 31, i > 12 ? '#c01018' : P.ink, 'center', 700); }
  line(lin(0.03, 1, 40).map((k) => { const [x, y, a, b] = SCALE(k), l = 76 + 22 * ss(0.3, 0.9, k); return [x + a * l, y + b * l]; }), 4, P.ink);
  // the speed, large, on the right; the gear in a slanted flag and in words on the left
  slant(String(d.speed), 768, 222, 204, P.ink, 'right', 700); slant(d.unit, 790, 268, 56, P.ink, 'left', 600);
  g.fillStyle = P.ink; g.beginPath(); g.moveTo(312, 170); g.lineTo(398, 170); g.lineTo(378, 268); g.lineTo(292, 268); g.closePath(); g.fill(); slant(String(d.gear), 344, 222, 108, now || P.paper, 'center', 700); slant('GEAR', 330, 291, 34, P.ink, 'center', 700);
  line([[176, 318], [956, 312]], 4, P.ink);
  // three lines below it, as on the real one: here the bottle, the tyres, the lean
  const row = (y, name, k, c, say) => { slant(name, 330, y, 42, P.ink, 'left', 600); const x = 560, l = 26; for (let i = 0; i < 9; i++) { g.fillStyle = i < Math.round(clamp(k, 0, 1) * 9) ? c : P.dim; g.beginPath(); g.moveTo(x + i * l + 6, y - 15); g.lineTo(x + i * l + 25, y - 15); g.lineTo(x + i * l + 19, y + 15); g.lineTo(x + i * l, y + 15); g.closePath(); g.fill(); } slant(say, 950, y + 1, 42, P.ink, 'right', 700); };
  row(350, 'NITROUS', d.nos, d.nosOn ? '#ffffff' : P.ink, String(Math.round(clamp(d.nos, 0, 1) * 100))); row(396, 'TYRES', d.tyre, d.tyre > 0.85 ? '#c01018' : P.ink, d.tyre > 0.85 ? 'SLIP' : 'OK'); row(442, 'LEAN', Math.abs(d.lean || 0) / 1.1, P.ink, `${degrees(d)}\u00b0`);
  // the foot of the plate: the hand on the left, the clock on the right
  { const b = d.brake > 0.05, k = clamp(b ? d.brake : d.throttle, 0, 1); slant(b ? 'BRAKE' : 'GAS', 176, 352, 34, b ? '#c01018' : P.soft, 'left', 700); for (let i = 0; i < 6; i++) { g.fillStyle = i < Math.round(k * 6) ? (b ? '#c01018' : P.ink) : P.dim; g.fillRect(170 + i * 21, 412 - i * 6, 15, 12 + i * 6); } } slant(clockTime(), 940, 494, 42, P.ink, 'right', 700);
  // the lamps along the brow
  box(0, 0, 146, 70, '#07080a'); [['#2fe06a', d.throttle < 0.02 && d.speed < 2], ['#2fe06a', true], ['#4fa0ff', d.nosOn], ['#ff3a2c', d.tyre > 0.85], ['#ff3a2c', d.brake > 0.6], ['#ff9d1c', d.rpm > 0.9], ['#ff3a2c', !!now]].forEach(([c, lit], i) => { const [x, y] = spot(i); g.fillStyle = lit ? c : '#20120f'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); });
  g.restore();
}

const look = (p, D) => { const l = LOOK(p, D); return { ...l, slots: { ...l.slots, [SOFT]: ['#1a1b1e', 0.3, 0.5, FEEL.PLAIN], [CAST]: ['#868b91', 0.6, 0.4, FEEL.PLAIN], [METAL]: ['#a2a7ad', 0.96, 0.24, FEEL.BRUSHED], [GOLD]: ['#bf8a30', 1, 0.24, FEEL.PLAIN], [BLUE]: ['#1f5f8c', 0.9, 0.26, FEEL.PLAIN], [DARK]: ['#101113', 0.2, 0.42, FEEL.PLAIN], [CUP]: ['#d9cf8e', 0.15, 0.14, FEEL.PLAIN], [HOT]: ['#cf1f18', 0.35, 0.3, FEEL.PLAIN] } }; };
export default { look, build, face };
