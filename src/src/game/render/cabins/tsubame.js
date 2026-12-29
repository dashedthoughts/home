// TSUBAME from the saddle. A racing superbike that somebody has kept tidy: a round rev counter and a small display on a slim carbon bracket, a top yoke cut from one
// block with the fork caps standing out of it, clip on bars with everything a thumb needs, a double bubble screen, mirrors on the fairing, and the
// tank with a grained grip on each shoulder. What turns with the bars is drawn round `piv`, in the bike's own axes, and laid into the stem at the end.
import { THREE, Parts, S, FEEL, CW, CH, area, mat4, on, lin, mix, ss, curve, fillet, rrect, disc, pane, panel, panels, panelGeo, spline, screen, disk } from './kit.js';
import { hand } from './hands.js';

const { CARPET: CUP, GLOSS, METAL, CARBON, BODY, STITCH, GLOVE, ARMOUR, LED, KNOB, RUBBER, HOT, SKIN, ACCENT, DARK, A: EDGE, B: GOLD } = S;
const PIV = [0, 1.075, -0.44], RAKE = 0.41, V = (...a) => new THREE.Vector3(...a);
const flat = (y = 0) => mat4(0, y, 0, -Math.PI / 2); // a plate that lies on the yoke: its x to the right, its y forward

// ---------------------------------------------------------------- the rider: race leathers. The arm is an oval that runs from the wrist to the elbow; both the glove and the sleeve are cut from it, with the same panels
const ANG = [...lin(58, 122, 7), 125.5, ...lin(136, 404, 19), 414.5], N = ANG.length, oval = () => ANG.map((d) => { const a = (d / 180) * Math.PI, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), 0.86), Math.sign(s) * Math.pow(Math.abs(s), 0.86), a]; });
/** what a strip of the arm is made of: the pale panel on top between two thin lines in the bike's colour, black leather round the rest */
const suit = (i) => (i < 6 ? S.SEAT : i === 6 || i === N - 1 ? STITCH : GLOVE);
/** the sleeve, in the arm's own space: z = 0 at the wrist, 1 at the elbow, 1 across = D.arm. The first fifth is all a rider sees of it, so that is where the work is */
export function sleeve() {
  const m = new Parts([0, 4, -0.6]), O = oval(), z = [0, 0.03, 0.045, ...lin(0.055, 0.125, 20), 0.14, ...lin(0.16, 0.3, 6), 0.5, 1];
  const wide = curve([[0, 0.84], [0.05, 0.9], [0.15, 1.02], [0.35, 1.2], [1, 1.5]]), rib = (q) => ss(0.05, 0.062, q) * ss(0.13, 0.118, q);
  m.loft(z.map((q) => O.map(([x, y, a]) => { const top = Math.max(0, Math.sin(a)), lace = Math.pow(1 - top, 0.4), // the pleats run round the outside and leave the panel alone
    fold = 0.034 * rib(q) * lace * Math.cos(((q - 0.055) / 0.07) * Math.PI * 2 * 4.5) + 0.022 * ss(0.13, 0.17, q) * ss(0.4, 0.2, q) * Math.sin(q * 95 + Math.cos(a) * 2.2 + 1) * lace, pan = a < 2.2 || a > 7.2 ? 0.03 : 0;
    const r = wide(q) * (1 + fold) + pan; return [x * r, y * r * 0.96, q]; })), (i) => (suit(i) === GLOVE ? S.SLEEVE : suit(i)), { loop: true, hard: 70, uv: (j, i) => [z[j] * 0.75, (i / N) * 0.27] });
  // the gauntlet turns with the arm, not with the bar: a strap round the wrist, then leather that opens over the sleeve to a hem with a real thickness. Here in metres, k = one of them in the arm's own space
  const R = 1 / 0.041, k = 1 / 0.747, ring = (d, x, y) => O.map((q) => [q[0] * x * R, q[1] * y * R, d * k]), skinUV = (d) => (j, i) => [d[j], (i / N) * 0.23];
  { const d = lin(0.012, 0.058, 8), w = curve([[0.012, 0.0352], [0.022, 0.0372], [0.044, 0.0405], [0.058, 0.0418]]), h = curve([[0.012, 0.0325], [0.022, 0.0352], [0.044, 0.0388], [0.058, 0.0402]]); m.loft(d.map((q) => ring(q, w(q), h(q))), suit, { loop: true, hard: 70, uv: skinUV(d) }); }
  m.loft([ring(0.0565, 0.0418, 0.0402), ring(0.057, 0.0434, 0.0418), ring(0.0585, 0.0442, 0.0426), ring(0.0605, 0.0436, 0.042), ring(0.0612, 0.042, 0.0404), ring(0.056, 0.036, 0.034)], RUBBER, { loop: true, hard: 70 });
  m.loft([ring(-0.0125, 0.03, 0.028), ring(-0.014, 0.0345, 0.0318), ring(-0.013, 0.0357, 0.0331), ring(0.0145, 0.0372, 0.0349), ring(0.0155, 0.0368, 0.0344), ring(0.0155, 0.035, 0.0325)], RUBBER, { loop: true, hard: 50 });
  { const T = new THREE.Matrix4().set(-R, 0, 0, 0, 0, 0, R, 0.0352 * R, 0, k, 0, 0.0005 * k, 0, 0, 0, 1); m.plate(on(T, 0, 0, 0.0014), rrect(0.034, 0.0165, 0.004, 3), 0.004, ARMOUR, { bevel: 0.0009 }); m.plate(on(T, 0, 0, 0.0018), rrect(0.022, 0.0028, 0.0012, 2), 0.001, STITCH, { bevel: 0.0003 }); } // the tab with its hard end
  return m.build();
}
// ---- the glove: the shared hand, its wrist brought in behind the bar, a hard shell on the knuckles, and a gauntlet of its own that runs down the arm
export function glove(m, M, elbow) {
  const first = m.i.length; // which of the triangles are this glove: a hand that strikes is not on the bar (cockpit.js, hand)
  const h = new Parts(); hand(h, new THREE.Matrix4()); { const I = []; for (let i = 0; i < h.i.length; i += 3) if (h.s[h.i[i]] === GLOVE) I.push(h.i[i], h.i[i + 1], h.i[i + 2]); h.i = I; } // its short cuff makes room for the long one
  const shell = (y, z, a, b, c) => h.ball(0.049, y, z, a, b, c, ARMOUR, 12, 7); shell(0.004, 0.012, 0.0075, 0.036, 0.0145); for (let k = 0; k < 3; k++) h.tube([[0.0572, 0.026 - k * 0.0212, 0.003, 0.0016, 0.0016], [0.0572, 0.026 - k * 0.0212, 0.021, 0.0016, 0.0016]], RUBBER, 2, 5);
  const k = 0.92; for (let i = 0; i < h.c; i++) { const z = h.p[i * 3 + 2], d = z - 0.02; if (d <= 0) continue; h.p[i * 3 + 1] += k * d; h.n[i * 3 + 2] -= k * h.n[i * 3 + 1]; const l = Math.hypot(h.n[i * 3], h.n[i * 3 + 1], h.n[i * 3 + 2]) || 1; for (let j = 0; j < 3; j++) h.n[i * 3 + j] /= l; }
  m.join(h, M); const W = V(0.088, -0.12 + k * 0.083, 0.103).applyMatrix4(M), A = V(0.054, -0.044 + k * 0.032, 0.052).applyMatrix4(M), out = elbow.clone().sub(W).normalize(), Q = (p, q, r) => [p.x, p.y, p.z, q, r];
  m.sweep([Q(A, 0.026, 0.0235), Q(A.clone().lerp(W, 0.45), 0.0312, 0.0275), Q(W.clone().addScaledVector(out, -0.012), 0.0322, 0.0292), Q(W.clone().addScaledVector(out, 0.008), 0.031, 0.028)], oval().map(([x, y]) => [x, y]), GLOVE, { n: 8, up: [0, 1, 0], cap: 0, hard: 70 }); // it ends inside the strap, which belongs to the arm (sleeve above)
  W.glove = [first, m.i.length]; return W;
}

/** the top yoke with all that stands on it, round the stem at 0: a bike of another kind may have it too (saddle.js) */
export function yoke(w) {
  // ---- the top yoke, in the stem's own axes: one block, pockets milled into it, a pinch bolt at each fork
  const FX = 0.099, arc = (cx, r, a0, a1, n) => lin(a0, a1, n).map((a) => [cx + Math.cos(a) * r, Math.sin(a) * r]);
  const top = [...arc(FX, 0.034, -1.9, 1.9, 13), [0.05, 0.023], [0.028, 0.034], [-0.028, 0.034], [-0.05, 0.023], ...arc(-FX, 0.034, Math.PI - 1.9, Math.PI + 1.9, 13), [-0.052, -0.021], [-0.03, -0.031], [0.03, -0.031], [0.052, -0.021]];
  const pocket = [1, -1].map((s) => { const o = fillet([[s * 0.031, -0.018], [s * 0.061, -0.0125], [s * 0.061, 0.013], [s * 0.031, 0.0215]], 0.005, 3); return s > 0 ? o : o.reverse(); });
  w.plate(flat(0.009), top, 0.02, METAL, { bevel: 0.0018, holes: pocket }); for (const o of pocket) w.face(flat(0.0015), o, DARK);
  for (const s of [1, -1]) {
    const F = (y) => mat4(s * FX, y, 0, -Math.PI / 2);
    w.turn(F(0.009), [[0.0262, 0], [0.0262, 0.0005], [0.0252, 0.0012], [0.0246, 0.0012, GOLD], [0.0246, 0.0085, GOLD], [0.0238, 0.0095, GOLD], [0.0216, 0.0095, DARK], [0.0212, 0.0082, DARK], [0.0205, 0.0082, METAL], [0.0205, 0.0125, METAL], [0.0195, 0.0135, METAL], [0.0138, 0.0135, METAL], [0.0132, 0.0125, DARK], [0.0001, 0.0125, DARK]], METAL, { seg: 34 });
    w.turn(F(0.0215), [[0.0118, 0], [0.0118, 0.0075], [0.0108, 0.0086], [0.0062, 0.0086]], s > 0 ? HOT : ACCENT, { seg: 6, hard: 20 }); w.turn(F(0.0215), [[0.0062, 0.0086, METAL], [0.0058, 0.0072, METAL], [0.0001, 0.0072, METAL]], METAL, { seg: 16 }); w.plate(on(F(0.0288), 0, 0, 0, 0, 0, s * 0.5), rrect(0.0098, 0.0016, 0.0004, 1), 0.0006, RUBBER, { bevel: 0.0001 }); // preload on the hexagon, damping on the screw
    w.cyl(s * FX, -0.1, 0, 0.0245, 0.0245, 0.18, GOLD, 'y', 26, false); w.turn(mat4(s * FX, -0.03, 0, Math.PI / 2), [[0.0245, 0], [0.0272, 0.001], [0.0272, 0.006], [0.0245, 0.007]], DARK, { seg: 24 }); // the fork below it
    w.bolt(mat4(s * 0.0715, -0.001, 0.0265, 0, s * 0.3), 0.0044, DARK); w.plate(mat4(s * FX, -0.001, 0.0344), rrect(0.0014, 0.017, 0.0005, 1), 0.004, RUBBER, { bevel: 0.0002 });
  }
  w.turn(mat4(0, 0.009, 0, -Math.PI / 2), [[0.0205, 0], [0.0205, 0.0018], [0.0195, 0.0026], [0.017, 0.0026]], METAL, { seg: 28 }); w.turn(mat4(0, 0.0112, 0, -Math.PI / 2), [[0.0168, 0], [0.0168, 0.0088], [0.0156, 0.01], [0.0112, 0.01], [0.0106, 0.009]], DARK, { seg: 6, hard: 20 }); w.turn(mat4(0, 0.0112, 0, -Math.PI / 2), [[0.0106, 0.0098, METAL], [0.0098, 0.0092, METAL], [0.0092, 0.001, RUBBER], [0.0001, 0.001, RUBBER]], METAL, { seg: 20 });
  // the steering damper across the front of it
  { const a = mat4(0.012, 0.0, -0.052, 0, Math.PI / 2); w.turn(on(a, 0, 0, -0.062), [[0.0001, 0], [0.0085, 0], [0.0095, 0.001], [0.0095, 0.016], [0.0082, 0.018, GOLD], [0.0082, 0.092, GOLD], [0.0095, 0.094, DARK], [0.0095, 0.108, DARK], [0.0085, 0.109, DARK], [0.0001, 0.109, DARK]], DARK, { seg: 18 }); w.cyl(-0.07, 0.0, -0.052, 0.0034, 0.0034, 0.05, METAL, 'x', 10); }
}
/** what one end of a bar carries: grip, lever, perch, reservoir, switches, hoses. M = how the bar lies there (x up, y in towards the stem, z to the rider), up = its x */
export function controls(t, M, s, up, { cup = true, hose = (r) => [[s * 0.134, -0.024, -0.075, r, r], [s * 0.088, -0.036, -0.071, r, r], [s * 0.06, -0.08, -0.08, r, r], [s * 0.058, -0.17, -0.105, r, r]], loom = (r) => [[s * 0.085, -0.055, -0.056, r, r], [s * 0.058, -0.16, -0.056, r, r]] } = {}) {
    const at = (x, y, q) => V(x, y, q).applyMatrix4(M).toArray(), B = (y) => on(M, 0, y, 0, -Math.PI / 2); // B: turned about the bar, its z runs in
    t.turn(on(M, 0, -0.07, 0, -Math.PI / 2), [[0.0001, -0.022, METAL], [0.0118, -0.022, METAL], [0.0145, -0.0195, METAL], [0.0145, -0.008, METAL], [0.0118, -0.006, DARK], [0.0118, 0.0, DARK], [0.0186, 0.0005, RUBBER], [0.0186, 0.004, RUBBER], [0.0158, 0.005, SKIN], [0.0158, 0.128, SKIN], [0.0186, 0.129, RUBBER], [0.0186, 0.133, RUBBER], [0.0112, 0.134, METAL], [0.0112, 0.245, METAL]], METAL, { seg: 20 });
    t.turn(on(M, 0, 0.172, 0, -Math.PI / 2), [[0.0112, 0], [0.0165, 0.0008], [0.0172, 0.002], [0.0172, 0.024], [0.0165, 0.0252], [0.0112, 0.026]], METAL, { seg: 22 }); // its collar
    // the lever: a flat blade, cranked at the pivot, thick at the end so that it stops a finger
    const lever = [[0.013, 0.104, -0.03, 0.9, 1], [0.013, 0.088, -0.05, 1.1, 1.1], [0.012, 0.05, -0.0605, 1, 1], [0.009, 0, -0.0615, 0.95, 0.9], [0.006, -0.045, -0.0595, 0.9, 0.85], [0.005, -0.066, -0.0615, 1, 1], [0.005, -0.076, -0.064, 1.3, 1.35]].map((p) => [...at(p[0], p[1], p[2]), p[3], p[4]]);
    t.sweep(lever, fillet([[-0.0055, -0.0042], [0.0055, -0.0042], [0.0055, 0.0042], [-0.0055, 0.0042]], 0.0022, 2), METAL, { n: 20, up: up.toArray() });
    t.turn(on(M, 0.013, 0.093, -0.043, 0, Math.PI / 2), [[0.0075, -0.006], [0.0075, 0.0062], [0.0066, 0.007], [0.0036, 0.007], [0.0032, 0.0055], [0.0001, 0.0055]], DARK, { seg: 16 }); t.knob(on(M, 0.0125, 0.071, -0.0515, -Math.PI / 2 + 0.3), 0.0075, 0.006, { side: ACCENT, cap: ACCENT, mark: null, seg: 16 });
    // the perch and the master cylinder
    t.sweep([at(0.0, 0.112, 0.006), at(0.006, 0.108, -0.018), at(0.012, 0.101, -0.036)].map((p) => [...p, 1]), rrect(0.022, 0.017, 0.004, 2), DARK, { n: 6, up: up.toArray() }); t.turn(B(0.1), [[0.0112, 0], [0.0168, 0.0006], [0.0168, 0.0215], [0.0112, 0.022]], DARK, { seg: 20 });
    if (cup) { const c = [at(0.013, 0.098, -0.034), at(0.014, 0.124, -0.054), at(0.015, 0.142, -0.068)]; t.tube([[...c[0], 0.0085, 0.0085], [...c[1], 0.0095, 0.0095], [...c[2], 0.0085, 0.0085]], METAL, 5, 14); t.tube([[...c[2], 0.006, 0.006], [...at(0.0155, 0.147, -0.072), 0.0062, 0.0062], [...at(0.0155, 0.15, -0.074), 0.0002, 0.0002]], GOLD, 3, 10);
      // the braided hose, down through the middle between the forks; and the cup with its fluid, upright, on a stay of its own
      t.tube([[...at(0.0155, 0.146, -0.071), 0.0036, 0.0036], ...hose(0.0034)], METAL, 18, 8);
      const r = s > 0 ? 0.0195 : 0.0145, h = s > 0 ? 0.032 : 0.025, R = V(...c[1]).add(V(s * 0.002, 0.027, 0.012)), up3 = mat4(R.x, R.y, R.z, -Math.PI / 2 + 0.12);
      t.turn(up3, [[0.0001, 0, DARK], [r * 0.8, 0, DARK], [r * 0.94, 0.002, CUP], [r, 0.005, CUP], [r, h * 0.42, CUP], [r, h * 0.42 + 0.0002, GLOSS], [r, h - 0.009, GLOSS], [r * 1.1, h - 0.0085, DARK], [r * 1.1, h - 0.001, DARK], [r * 1.04, h, DARK], [r * 0.72, h, DARK], [r * 0.7, h - 0.0008, METAL], [0.0001, h - 0.0008, METAL]], DARK, { seg: 24 }); for (const q of [1, -1]) t.bolt(on(up3, q * r * 0.42, 0, h - 0.0008), 0.0026, DARK);
      t.tube([[R.x, R.y + 0.001, R.z, 0.0042, 0.0042], [R.x - s * 0.002, R.y - 0.012, R.z - 0.006, 0.004, 0.004], [...at(0.018, 0.112, -0.044), 0.004, 0.004]], RUBBER, 6, 8); }
    // the switches: a box round the bar with its face turned up to the eye
    { const K = on(M, 0, 0.081, 0, 0, 0.72), F = on(K, -0.002, 0, 0.0225); t.plate(F, fillet([[-0.0215, -0.0165], [0.0215, -0.0165], [0.0215, 0.0165], [-0.0215, 0.0165]], 0.0055, 3), 0.041, DARK, { bevel: 0.0026 }); t.plate(on(F, 0, 0, 0.0003), rrect(0.034, 0.024, 0.0035, 3), 0.001, GLOSS, { bevel: 0.0003 });
      const turn = s > 0 ? Math.PI / 2 : -Math.PI / 2, P = (a, b) => on(F, a, b, 0.0006, 0, 0, turn); // the keys stand upright for the rider
      if (s > 0) { t.key(P(0.0105, 0), 0.0165, 0.0085, { slot: HOT, out: 0.0042 }); t.key(P(0, 0), 0.018, 0.0075, { out: 0.0028, mark: KNOB }); t.turn(on(F, -0.0105, 0, 0.0004), [[0.0052, 0], [0.0052, 0.0026], [0.0044, 0.0032], [0.0001, 0.0032]], ACCENT, { seg: 16 }); }
      else { t.key(P(0.0112, 0), 0.0165, 0.007, { out: 0.0032, mark: LED }); t.key(P(0.0005, 0.0052), 0.0085, 0.009, { out: 0.0026, mark: KNOB }); t.key(P(0.0005, -0.0052), 0.0085, 0.009, { out: 0.0026, mark: KNOB }); t.turn(on(F, -0.0108, 0, 0.0004), [[0.0058, 0], [0.0058, 0.0014], [0.0038, 0.002], [0.0036, 0.0052], [0.0028, 0.006], [0.0001, 0.006]], METAL, { seg: 14 }); }
      t.tube([[...at(-0.012, 0.092, 0.006), 0.0042, 0.0042], [...at(-0.016, 0.15, -0.012), 0.004, 0.004], ...loom(0.004)], RUBBER, 14, 7); }
    // the bow that keeps another bike's bar out of the lever
    t.sweep([[-0.0, -0.085, 0.001], [0.001, -0.1, -0.02], [0.004, -0.1, -0.05], [0.006, -0.082, -0.077], [0.007, -0.05, -0.083]].map((p) => [...at(...p), 1]), fillet([[-0.0032, -0.0075], [0.0032, -0.0075], [0.0032, 0.0075], [-0.0032, 0.0075]], 0.0024, 2), CARBON, { n: 16, up: up.toArray(), cap: 0.002 });
}

function* build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.45, 0.35]), t = new Parts([0, 0.3, 0.62]), scr = panels(), mir = panels(), wrists = [], elbows = [];

  // ================================================================ what turns with the bars
  yield;
  yoke(w);

  yield;
  // ---- the bars, in the bike's axes (0 = the stem at the yoke): they leave the forks under the yoke, back and a little down
  for (const s of [1, -1]) {
    const inw = V(-s * 0.918, 0.115, -0.38).normalize(), up = V(0, 1, 0.24); up.addScaledVector(inw, -up.dot(inw)).normalize(); const z = V().crossVectors(up, inw).multiplyScalar(s > 0 ? 1 : -1), M = mat4(s * 0.29, -0.062, 0.062).multiply(new THREE.Matrix4().makeBasis(up, inw, z)); // along it: x up, y in towards the stem, z to the rider
    controls(t, M, s, up);
    const E = V(s * 0.53, 0.85, 0.44); elbows.push(E); wrists.push(glove(t, M, E.clone().sub(V(...PIV))));
  }
  const inStem = mat4(0, 0, 0, RAKE).invert(), base = w.i.length; w.join(t, inStem); for (const q of wrists) { q.applyMatrix4(inStem); q.glove = q.glove.map((i) => i + base); }

  // ================================================================ what stands still
  yield;
  // ---- the screen: a horseshoe on the nose, a second bubble rising out of the middle
  const k0 = 1.4, sn = (a) => Math.sin(a * k0) / Math.sin(k0), cs = (a) => (1 - Math.cos(a * k0)) / (1 - Math.cos(k0)), dome = (a) => Math.exp(-((a / 0.4) ** 4));
  const foot = (a) => [0.198 * sn(a), 1.004 - 0.042 * a * a, -0.845 + 0.29 * cs(a)], rim = (a) => [0.212 * sn(a), 1.222 - 0.15 * Math.pow(cs(a), 1.7) + 0.036 * dome(a), -0.63 + 0.05 * cs(a) - 0.012 * dome(a)];
  const glassAt = (a, v) => { const p = foot(a), q = rim(a), b = Math.sin(Math.PI * v), d = dome(a) * ss(0.12, 0.6, v); return [mix(p[0], q[0], v) * (1 + 0.05 * b), mix(p[1], q[1], v) + 0.028 * b + 0.006 * d * b, mix(p[2], q[2], v) - 0.02 * b * (1 - a * a)]; };
  const shield = pane((u, v) => glassAt(u * 2 - 1, v), (u, v) => [(u * 2 - 1) * 0.24, v * 0.34], 33, 11); { const q = shield.attributes.uv.array; for (let i = 0; i < q.length; i += 2) { q[i] = 0.03 + q[i] * 0.94; q[i + 1] = 0.04 + q[i + 1] * 0.93; } } // no painted border: the edge is cut and polished
  const edgeAt = (a, v) => { const p = glassAt(a, v), n = V(p[0], p[1] - 0.9, p[2] + 0.45).normalize(); return { p, n: n.toArray() }; }, skinOf = (v) => lin(-1, 1, 45).map((a) => edgeAt(a, v));
  m.piping([...lin(0.06, 0.78, 6).map((v) => edgeAt(-1, v)), edgeAt(-0.995, 0.92), edgeAt(-0.982, 0.985), ...skinOf(1).slice(1, -1), edgeAt(0.982, 0.985), edgeAt(0.995, 0.92), ...lin(0.78, 0.06, 6).map((v) => edgeAt(1, v))], 0.0025, EDGE, 6); m.band(skinOf(0.03), 0.016, RUBBER, { lift: 0.0016 }); // the polished edge, and the seal it stands in
  for (const a of [-0.86, -0.5, 0.5, 0.86]) { const p = glassAt(a, 0.09), n = V(p[0], 0.05, p[2] + 0.45).normalize(); m.turn(mat4(p[0], p[1], p[2], 0, Math.atan2(-n.x, -n.z)), [[0.007, -0.001], [0.007, 0.0012], [0.005, 0.0028], [0.0001, 0.0028]], DARK, { seg: 12 }); }

  yield;
  // ---- inside the fairing: a carbon panel down each side, the painted shoulder outside it, one lip between them
  const T = lin(0, 1, 20), sideLip = spline([[0.02, 1.012, -0.842], [0.112, 1.016, -0.808], [0.182, 1.024, -0.71], [0.224, 1.02, -0.612], [0.23, 0.968, -0.52], [0.222, 0.88, -0.4], [0.205, 0.79, -0.24]]), deep = spline([[0.02, 1.004, -0.8], [0.06, 1.0, -0.76], [0.1, 0.985, -0.69], [0.14, 0.95, -0.6], [0.152, 0.89, -0.5], [0.154, 0.81, -0.38], [0.14, 0.74, -0.24]]), out = spline([[0.02, 0.985, -0.88], [0.14, 0.976, -0.862], [0.234, 0.966, -0.745], [0.286, 0.936, -0.62], [0.302, 0.87, -0.5], [0.3, 0.77, -0.38], [0.28, 0.68, -0.24]]);
  for (const s of [1, -1]) { const X = (p) => [s * p[0], p[1], p[2]];
    m.loft(T.map((q) => { const a = X(sideLip(q)), b = X(deep(q)); return lin(0, 1, 6).map((k) => [mix(a[0], b[0], k), mix(a[1], b[1], k) - 0.018 * Math.sin(Math.PI * k), mix(a[2], b[2], k)]); }), CARBON);
    m.loft(T.map((q) => { const a = X(sideLip(q)), b = X(out(q)); return lin(0, 1, 7).map((k) => [mix(a[0], b[0], k) + s * 0.014 * Math.sin(Math.PI * k), mix(a[1], b[1], k) + 0.014 * Math.sin(Math.PI * k), mix(a[2], b[2], k)]); }), BODY, { hard: 80 });
    m.piping(T.map((q) => ({ p: X(sideLip(q)), n: [0, 1, 0] })), 0.0034, DARK, 6);
    for (const q of [0.34, 0.54]) { const a = X(sideLip(q)), b = X(deep(q)); m.bolt(mat4(mix(a[0], b[0], 0.3), mix(a[1], b[1], 0.3) - 0.0135, mix(a[2], b[2], 0.3), -Math.PI / 2 + 0.2, 0, s * 0.35), 0.0042, METAL); }
    // the mirror: a small wing on a flat stalk, on the shoulder
    m.sweep([[s * 0.226, 0.985, -0.705, 2.1, 2.2], [s * 0.262, 1.045, -0.684, 1.6, 1.7], [s * 0.302, 1.094, -0.655, 1.35, 1.5], [s * 0.35, 1.122, -0.626, 1.3, 1.5]], fillet([[-0.0125, -0.003], [0.0125, -0.0048], [0.0125, 0.0048], [-0.0125, 0.003]], 0.0028, 2), DARK, { n: 12, up: [0, 0, 1] });
    const o = fillet([[-0.068, -0.02], [0.05, -0.034], [0.088, -0.012], [0.082, 0.02], [0.045, 0.033], [-0.056, 0.027]], 0.012, 4).map(([x, y]) => [s * x, y]); if (s < 0) o.reverse(); const Q = mat4(s * 0.396, 1.142, -0.6, -0.12, -s * 0.2, s * 0.05), ring = (k, z, up = 0) => o.map(([x, y]) => [x * k + s * 0.012 * (1 - k), y * k + up, z]);
    m.loft([ring(1, 0), ring(1.05, -0.0015), ring(1.085, -0.006), ring(1.075, -0.014), ring(0.98, -0.027, 0.001), ring(0.8, -0.04, 0.003), ring(0.52, -0.05, 0.004), ring(0.02, -0.054, 0.004)], BODY, { loop: true, M: Q, hard: 80 }); m.bezel(on(Q, 0, 0, 0.0012), o.map(([x, y]) => [x * 1.022, y * 1.045]), 0.0056, 0.0045, DARK, { lip: 0.0036, bevel: 0.0009 });
    { const st = mir.p.length / 3, g = o.map(([x, y]) => [x * 0.965 + s * 0.0002, y * 0.945]), uv = s > 0 ? [0.56, 0.1, 0.96, 0.9] : [0.04, 0.1, 0.44, 0.9], v = V(); for (const [x, y] of [[s * 0.008, 0], ...g]) { v.set(x, y, -0.0015).applyMatrix4(Q); mir.p.push(v.x, v.y, v.z); mir.u.push(mix(uv[0], uv[2], (x + 0.09) / 0.18), mix(uv[1], uv[3], (y + 0.036) / 0.072)); } for (let i = 0; i < g.length; i++) mir.i.push(st, st + 1 + i, st + 1 + ((i + 1) % g.length)); }
  }
  // the floor of it, dark, from the nose back under the tank: looms and ducts live there
  m.loft(T.map((q) => { const [x, y, z] = deep(q), f = 0.02 + 0.13 * ss(0.05, 0.6, q); return [[-1, 0], [-0.97, 0.7], [-0.9, 1], [-0.45, 1.05], [0, 1.05], [0.45, 1.05], [0.9, 1], [0.97, 0.7], [1, 0]].map(([a, b]) => [a * x, y - b * f, z]); }), RUBBER);

  yield;
  // ---- the display on its bracket: one carbon plate, two legs down to the nose
  const G = mat4(0, 1.142, -0.578, -0.36), C = on(G, -0.062, 0.004, 0.004), R = 0.0615; screen(m, scr, on(G, 0.066, -0.002, 0.002), 0.104, 0.092, area(512, 0, 512, CH), { t: 0.003, d: 0.013, r: 0.005 });
  m.turn(C, [[0.05, -0.034, DARK], [R + 0.001, -0.026, DARK], [R + 0.0055, -0.004, DARK], [R + 0.0055, 0.002, METAL], [R + 0.0048, 0.0038, METAL], [R + 0.0018, 0.0042, METAL], [R + 0.0004, 0.0028, DARK], [R - 0.0002, -0.0004, DARK]], METAL, { seg: 56 }); disk(scr, C, R, area(0, 0, 512, CH));
  { const o = fillet([[-0.075, -0.098], [-0.05, -0.108], [0.05, -0.108], [0.075, -0.098], [0.1, -0.07], [0.148, -0.052], [0.152, 0.03], [0.132, 0.05], [-0.132, 0.05], [-0.152, 0.03], [-0.148, -0.052], [-0.1, -0.07]], 0.008, 3); m.plate(on(G, 0, 0, -0.013), o, 0.0045, CARBON, { bevel: 0.001 }); for (const s of [1, -1]) { m.bolt(on(G, s * 0.1425, -0.03, -0.0128), 0.0036, METAL); m.bolt(on(G, s * 0.1425, 0.02, -0.0128), 0.0036, METAL); m.bolt(on(G, s * 0.055, -0.094, -0.0128), 0.004, ACCENT); m.sweep([[s * 0.055, 1.055, -0.565], [s * 0.06, 1.04, -0.62], [s * 0.066, 1.0, -0.7]].map((p) => [...p, 1]), rrect(0.014, 0.006, 0.002, 2), DARK, { n: 7 }); } }

  yield;
  // ---- the frame: two beams from the headstock back round the tank
  for (const s of [1, -1]) m.sweep([[s * 0.03, 0.925, -0.49], [s * 0.066, 0.925, -0.43], [s * 0.118, 0.9, -0.35], [s * 0.176, 0.855, -0.25], [s * 0.205, 0.81, -0.1], [s * 0.2, 0.78, 0.05]].map((p) => [...p, 1]), fillet([[-0.011, -0.036], [0.011, -0.036], [0.013, 0.028], [0.007, 0.034], [-0.009, 0.034]], 0.004, 2), METAL, { n: 16 });
  m.turn(mat4(0, 0.945, -0.4965, -Math.PI / 2 + RAKE), [[0.036, -0.1], [0.036, 0.018], [0.034, 0.02, DARK], [0.031, 0.02, DARK], [0.03, 0.03, DARK], [0.024, 0.032, DARK], [0.02, 0.032, DARK], [0.02, 0.118, DARK]], METAL, { seg: 28 });
  yield;
  // ---- the tank: a ridge down the middle, hollows for the arms, a rubber grip with a grain on each shoulder
  const wide = curve([[-0.36, 0.05], [-0.31, 0.118], [-0.22, 0.16], [-0.1, 0.178], [0.05, 0.168], [0.24, 0.1]]), high = curve([[-0.36, 0.985], [-0.31, 1.018], [-0.22, 1.056], [-0.1, 1.082], [0.05, 1.075], [0.24, 0.98]]), tank = (z, a) => { const c = Math.sin(a), W = wide(z), H = high(z), k = Math.abs(c); return [W * Math.sign(c) * Math.pow(k, 0.86), H - 0.17 * Math.pow(k, 2.6) * (0.55 + 0.45 * k) - 0.05 * (1 - Math.cos(a)) * k * k + 0.007 * Math.exp(-((c / 0.2) ** 2)), z]; };
  m.surf((a, z) => tank(z, a), lin(-1.57, 1.57, 41), [-0.36, -0.352, -0.335, ...lin(-0.31, -0.06, 14), ...lin(-0.03, 0.24, 6)], BODY); m.surf((a, k) => { const p = tank(-0.36, a); return [p[0] * k, 0.9 + (p[1] - 0.9) * k, -0.36]; }, lin(-1.57, 1.57, 15), [0, 1], BODY);
  for (const s of [1, -1]) { // the pad: a raised skin with an edge, not a sticker
    const P = (z, a) => tank(z, s * a), n = (z, a) => { const p = P(z, a), q = P(z + 0.004, a), r = P(z, a + 0.02), u = V(q[0] - p[0], q[1] - p[1], q[2] - p[2]), v = V(r[0] - p[0], r[1] - p[1], r[2] - p[2]), k = u.cross(v).normalize(); return k.y < 0 ? k.negate() : k; }, lift = (z, a, h) => { const p = P(z, a), k = n(z, a); return [p[0] + k.x * h, p[1] + k.y * h, p[2] + k.z * h]; };
    m.loft(lin(-0.318, 0.12, 16).map((z) => { const a0 = 0.45 + 0.24 * ss(-0.18, -0.32, z), a1 = 1.38 - 0.12 * ss(-0.2, -0.3, z); return [lift(z, a0 - 0.02, 0.0006), lift(z, a0, 0.003), ...lin(a0 + 0.05, a1 - 0.05, 7).map((a) => lift(z, a, 0.0034)), lift(z, a1, 0.003), lift(z, a1 + 0.02, 0.0006)]; }), SKIN, { hard: 60 });
m.loft(lin(-0.24, 0.12, 20).map((z) => { const c = 0.45 + 0.24 * ss(-0.18, -0.32, z) - 0.085, w = 0.0095 * ss(-0.24, -0.17, z) + 0.0008; return [lift(z, c - w - 0.005, 0.0006), lift(z, c - w, 0.0022), lift(z, c + w, 0.0022), lift(z, c + w + 0.005, 0.0006)]; }), STITCH, { hard: 60 }); // one line in the bike's colour beside it
  }
  { const z = -0.148, C = mat4(0, high(z) + 0.0095, z, -Math.PI / 2 - 0.2); m.turn(C, [[0.036, -0.008], [0.036, 0.001], [0.0345, 0.0024], [0.0285, 0.0024], [0.0278, 0.0012, DARK], [0.0268, 0.0012, DARK], [0.0262, 0.0045, DARK], [0.025, 0.0056, DARK], [0.0168, 0.0056, DARK], [0.016, 0.0044, METAL], [0.0001, 0.0044, METAL]], METAL, { seg: 36 }); for (let k = 0; k < 6; k++) m.bolt(on(C, Math.cos(k * 1.047 + 0.5) * 0.0316, Math.sin(k * 1.047 + 0.5) * 0.0316, 0.0023), 0.0021, DARK); m.plate(on(C, 0, 0, 0.0066), rrect(0.024, 0.0075, 0.003, 3), 0.003, METAL, { bevel: 0.0008 }); }

  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 });
  yield;
  const shell = m.build(); yield;
  return { shell, wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, glass: [shield], smoke: 0.55, wipers: null, dash: [0, 1.16, -0.545], pivot: PIV, rake: RAKE, arm: 0.041, sleeve: sleeve(), slope: 0.34 };
}

// ---------------------------------------------------------------- the panel: a round rev counter, and a small display beside it with the speed and the gear
const INK = '#dee1e6', GREY = '#97a0b2', DIM = 'rgba(255,255,255,.13)', RED = 0.86;
function face({ g, T, F, hot, clamp }, d) {
  const now = hot(d), box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  // the clock, 512 across: revs in thousands, a white scale on black, one red needle
  g.save(); g.scale(1, CH / 512); box(0, 0, 512, 512, '#07080b'); const X = 256, Y = 256, A = (k) => Math.PI * (0.75 + 1.5 * k), ring = (r, a, b, w, c) => { g.beginPath(); g.arc(X, Y, r, a, b); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }, ray = (k, r, q, w, c) => { const a = A(k), x = Math.cos(a), y = Math.sin(a); g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(X + x * r, Y + y * r); g.lineTo(X + x * q, Y + y * q); g.stroke(); };
  { const s = g.createRadialGradient(X, Y, 30, X, Y, 250); s.addColorStop(0, '#1a1d24'); s.addColorStop(1, '#08090c'); g.fillStyle = s; g.beginPath(); g.arc(X, Y, 250, 0, 7); g.fill(); }
  ring(236, A(RED), A(1), 18, '#d9262a'); for (let i = 0; i <= 80; i++) { const five = i % 5 === 0, red = i / 80 >= RED; ray(i / 80, five ? 204 : 218, 244, i % 10 === 0 ? 0 : five ? 6 : 2.6, red ? '#ffd9d6' : INK); }
  for (let i = 0; i <= 16; i += 2) { const a = A(i / 16); ray(i / 16, 196, 244, 9, i > 13 ? '#fff' : INK); T(String(i), X + Math.cos(a) * 158, Y + Math.sin(a) * 158, 54, i > 13 ? '#ff6a62' : INK, 'center', 700); }
  T('x1000 r/min', X, 372, 27, GREY, 'center', 600); { const q = now || '#2a2d35'; g.fillStyle = q; g.beginPath(); g.arc(X, 428, 19, 0, 7); g.fill(); } // the lamp that says change up
  { const a = A(clamp(d.rpm, 0, 1.02)), x = Math.cos(a), y = Math.sin(a); g.fillStyle = '#ff3b30'; g.beginPath(); g.moveTo(X - y * 9 - x * 52, Y + x * 9 - y * 52); g.lineTo(X + x * 226 - y * 2.4, Y + y * 226 + x * 2.4); g.lineTo(X + x * 226 + y * 2.4, Y + y * 226 - x * 2.4); g.lineTo(X + y * 9 - x * 52, Y - x * 9 - y * 52); g.fill(); g.fillStyle = '#17191f'; g.beginPath(); g.arc(X, Y, 34, 0, 7); g.fill(); ring(34, 0, 7, 4, '#5a606c'); }
  g.restore();
  // the small display beside it, 512 x 452
  g.save(); g.translate(512, 0); g.scale(1, CH / 452); box(0, 0, 512, 452, now === '#ff2a30' ? '#2a0709' : '#0a0f12');
  T(String(d.speed), 330, 116, 196, INK, 'right'); T(d.unit, 326, 218, 40, GREY, 'right', 600); box(360, 24, 4, 204, DIM); T(String(d.gear), 434, 112, 190, now || d.line); T('GEAR', 434, 218, 40, GREY, 'center', 600); box(24, 250, 464, 4, DIM);
  T('LEAN', 26, 290, 38, GREY, 'left', 600); T(`${Math.round((Math.abs(d.lean) * 180) / Math.PI)}°`, 232, 290, 50, INK, 'right'); { const n = new Date(); T(`${n.getHours()}:${String(n.getMinutes()).padStart(2, '0')}`, 488, 290, 50, INK, 'right'); }
  const row = (y, name, k, c) => { T(name, 26, y, 38, GREY, 'left', 600); box(200, y - 14, 288, 28, DIM); box(200, y - 14, 288 * clamp(k, 0, 1), 28, c); }; row(350, 'NITROUS', d.nos, d.nosOn ? '#fff' : '#45bdff'); row(408, 'TYRES', d.tyre, d.tyre > 0.85 ? '#ff5a4e' : '#9fe08c'); g.restore();
}

export const LOOK = (p) => { const line = p.line || '#8ff2ff', dim = (c, k) => new THREE.Color(c).multiplyScalar(k); return { dash: '#d6e4ff', thread: '#8d939e',
    slots: { [CUP]: ['#b5772a', 0.6, 0.18, FEEL.PLAIN], [METAL]: ['#7d8188', 0.95, 0.3, FEEL.BRUSHED], [GOLD]: ['#b98a3c', 1, 0.24, FEEL.PLAIN], [EDGE]: ['#8692a2', 1, 0.2, FEEL.PLAIN], [CARBON]: ['#292b31', 0.7, 0.18, FEEL.WEAVE], [DARK]: ['#1f2025', 0.6, 0.36, FEEL.PLAIN], [HOT]: ['#c4161c', 0.6, 0.3, FEEL.PLAIN], [SKIN]: ['#1b1c20', 0.3, 0.7, FEEL.LEATHER],
      [GLOVE]: ['#2a2b31', 0.32, 0.55, FEEL.LEATHER], [S.SLEEVE]: ['#26272d', 0.34, 0.55, FEEL.LEATHER], [S.SEAT]: ['#77787e', 0.3, 0.5, FEEL.LEATHER], [ARMOUR]: ['#3a3d45', 0.8, 0.24, FEEL.PLAIN], [STITCH]: [dim(line, 0.62), 0.2, 0.6, 0], [ACCENT]: [dim(line, 0.6), 0.9, 0.26, 0], [LED]: [line, 0, 1, 0, 0.7] } }; };
export default { look: LOOK, build, face };
